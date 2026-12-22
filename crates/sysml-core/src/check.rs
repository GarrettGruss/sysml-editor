//! `check` (D159, D160): the problem list an agent reads after it wrote SysML text. It is
//! `validate` (syntax errors, unresolved names, the specification rules) plus the editor rule that
//! a usage must not change a feature it inherits from its definition, plus, on request, the
//! DoDAF plan gaps, each problem with a fix hint. Also the ID report of the reconciler (D161).

use crate::edit::{Doc, Project};
use crate::ids::Sidecar;
use crate::model::Visibility;
use crate::resolve::Resolver;
use crate::tools::{self, ToolContext};
use crate::validate::{validate_document_with, Severity, SYNTAX_CODE, UNRESOLVED_CODE};
use crate::workspace::Eid;
use serde_json::{json, Value};
use std::collections::BTreeMap;

/// Code of the inherited-feature rule.
pub const INHERITED_CODE: &str = "inherited-feature";

/// One problem. Lines and columns are 0-based (columns in UTF-16 units).
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Problem {
    pub file: String,
    pub line: u32,
    pub column: u32,
    pub end_line: u32,
    pub end_column: u32,
    pub severity: Severity,
    pub code: String,
    pub message: String,
    pub hint: String,
}

impl Problem {
    /// The `Diagnostic` of the CLI envelope, with the fix hint.
    pub fn to_json(&self) -> Value {
        json!({
            "file": self.file,
            "range": {
                "start": {"line": self.line, "character": self.column},
                "end": {"line": self.end_line, "character": self.end_column},
            },
            "severity": self.severity.as_str(),
            "code": self.code,
            "message": self.message,
            "hint": self.hint,
        })
    }

    /// `path:line:col severity code message (hint: ...)`, 1-based.
    pub fn to_line(&self) -> String {
        format!(
            "{}:{}:{} {} {} {} (hint: {})",
            self.file,
            self.line + 1,
            self.column + 1,
            self.severity.as_str(),
            self.code,
            self.message,
            self.hint
        )
    }
}

/// The fix for an unresolved `#Tag`/`@Tag` (#709): most are DoDAF tags without the import.
const TAG_HINT: &str = "import the package that defines the tag (DoDAF tags: `private import DoDAF::*;`, library via `sysml tool sysml_dodaf_generate --args '{\"addLibrary\":true}'`)";

fn hint_for(code: &str) -> &'static str {
    match code {
        SYNTAX_CODE => "fix the syntax at this position (a missing ';', '}' or keyword is the usual cause); other problems of this file show once it parses",
        UNRESOLVED_CODE => "declare the name, import its package (`import Pkg::*;`) or correct the spelling; `sysml query --name '<pattern>'` finds elements",
        "validateMultiplicityBounds" => "write the lower bound at or below the upper bound",
        "validateFeatureTypingType" => "type a feature by a definition of its kind (an attribute by an attribute def or data type, a part by a part def)",
        "validateFeatureDirectionConjugation" => "drop the `~` or type the port by a port definition",
        "validateConnectorEnds" => "give the connector two ends: `connect a to b;`",
        "validateRedefinitionComplete" => "redefine a feature the supertypes declare, or remove the redefinition",
        "validateRedefinitionDirectionConformance" => "give the redefining feature the direction of the redefined one",
        "validateRedefinitionMultiplicityConformance" => "narrow the multiplicity to within the redefined feature's",
        "validateRedefinitionFeaturingTypes" => "redefine a feature the owner inherits from its own supertypes",
        "validateSubsettingMultiplicityConformance" => "lower the multiplicity to within the subsetted feature's",
        _ => "see the message; the rule id is in brackets",
    }
}

fn utf16(s: &str) -> u32 {
    s.encode_utf16().count() as u32
}

/// 0-based line and UTF-16 column of a byte offset.
fn pos_of(text: &str, off: usize) -> (u32, u32) {
    let mut o = off.min(text.len());
    while !text.is_char_boundary(o) {
        o -= 1;
    }
    let before = &text[..o];
    (
        before.matches('\n').count() as u32,
        utf16(before.rsplit('\n').next().unwrap_or("")),
    )
}

fn syntax_problems(d: &Doc, out: &mut Vec<Problem>) {
    let parsed = crate::parser::parse_with(
        &d.text,
        crate::parser::Dialect::from_extension(d.uri.rsplit('.').next().unwrap_or("")),
    );
    let mut offsets: Vec<(usize, String)> = parsed
        .errors
        .iter()
        .map(|e| (e.offset, e.message.clone()))
        .collect();
    if offsets.is_empty() && parsed.error_node_count() > 0 {
        // Error nodes without a parser error: point at the first one.
        use crate::syntax_kind::SyntaxKind;
        let at = parsed
            .cst
            .root()
            .descendants()
            .into_iter()
            .find(|n| n.kind() == SyntaxKind::ErrorNode)
            .map_or(0, |n| n.start());
        offsets.push((at, "unexpected input".into()));
    }
    for (off, message) in offsets {
        let (line, column) = pos_of(&d.text, off);
        out.push(Problem {
            file: d.file.clone(),
            line,
            column,
            end_line: line,
            end_column: column + 1,
            severity: Severity::Error,
            code: SYNTAX_CODE.into(),
            message,
            hint: hint_for(SYNTAX_CODE).into(),
        });
    }
}

fn is_named_feature(p: &Project, m: Eid) -> bool {
    let e = p.el(m);
    e.is_usage && e.name.is_some() && e.kind != "import" && e.kind != "expose" && e.ends.len() < 2
}

/// The editor rule: a usage declares a feature with the name of one it already inherits from its
/// definition (a change to the inherited feature, not a redefinition). Returns the declaring
/// definition of the inherited feature.
fn inherited_shadow(p: &Project, r: &Resolver, owner: Eid, m: Eid) -> Option<Eid> {
    let me = p.el(m);
    let name = me.name.as_deref()?;
    if !me.redefines.is_empty() || me.name_implicit || !is_named_feature(p, m) {
        return None;
    }
    // As the resolver's `inherited_members`: private features and library supertypes are not inherited.
    let named = |x: Eid| {
        x != m
            && is_named_feature(p, x)
            && p.el(x).visibility != Some(Visibility::Private)
            && p.el(x).name.as_deref() == Some(name)
    };
    for sup in r.supertypes_of(owner) {
        if p.ws.is_library(sup) {
            continue;
        }
        if let Some(d) = p.ws.members(sup).find(|x| named(*x)) {
            return p.ws.owner(d);
        }
        if let Some(i) = r
            .inherited_members(sup)
            .into_iter()
            .find(|i| named(i.member))
        {
            return Some(i.declared_in);
        }
    }
    None
}

fn walk_inherited(p: &Project, r: &Resolver, d: &Doc, el: Eid, out: &mut Vec<Problem>) {
    let owner = p.el(el);
    if owner.is_usage && owner.kind != "unknown" {
        for m in p.ws.members(el) {
            if let Some(def) = inherited_shadow(p, r, el, m) {
                let me = p.el(m);
                let s = me.name_span.unwrap_or(me.span);
                let def_qn = p.el(def).qualified_name.clone().unwrap_or_default();
                let name = me.name.clone().unwrap_or_default();
                let owner_qn = owner.qualified_name.clone().unwrap_or_default();
                out.push(Problem {
                    file: d.file.clone(),
                    line: s.start_pos.line,
                    column: s.start_pos.column,
                    end_line: s.end_pos.line,
                    end_column: s.end_pos.column,
                    severity: Severity::Error,
                    code: INHERITED_CODE.into(),
                    message: format!(
                        "'{owner_qn}' inherits '{name}' from '{def_qn}'; a usage cannot change an inherited feature [{INHERITED_CODE}]"
                    ),
                    hint: format!(
                        "change '{name}' in its definition '{def_qn}', or redefine it in the usage with `:>> {name};` (sysml tool sysml_redefine_feature)"
                    ),
                });
            }
        }
    }
    for m in p.ws.members(el) {
        walk_inherited(p, r, d, m, out);
    }
}

/// The comparison class of a member for `duplicate-name`: two members clash only when they are of
/// the same class (KerML `isDistinguishableFrom` also lets unrelated metaclasses share a name; when
/// in doubt there is no warning). Definitions and packages share one class, directed parameters
/// another (so `in x` and `out x` clash), other usages their kind. Unnamed members, imports,
/// aliases, redefinitions and derived names are never compared.
fn duplicate_class(p: &Project, m: Eid) -> Option<String> {
    let me = p.el(m);
    if me.name.is_none() && me.short_name.is_none() {
        return None;
    }
    if me.name_implicit
        || !me.redefines.is_empty()
        || me.alias_for.is_some()
        || me.import_info.is_some()
        || matches!(me.kind.as_str(), "import" | "expose" | "alias" | "unknown")
    {
        return None;
    }
    if me.is_definition || me.kind.ends_with("package") {
        Some("def".into())
    } else if me.is_usage && me.ends.len() < 2 {
        Some(if me.direction.is_some() {
            "param".into()
        } else {
            me.kind.clone()
        })
    } else {
        None
    }
}

/// Two members of one element with the same name or short name (same comparison class): later
/// references resolve to one of them silently (KerML requires owned memberships to be
/// distinguishable). One problem per duplicate, at the later declaration; linear in the members.
fn walk_duplicates(p: &Project, d: &Doc, el: Eid, out: &mut Vec<Problem>) {
    let mut first: std::collections::HashMap<(String, String), Eid> =
        std::collections::HashMap::new();
    for m in p.ws.members(el) {
        let me = p.el(m);
        if let Some(class) = duplicate_class(p, m) {
            let mut dup: Option<(String, Eid)> = None;
            for n in [&me.name, &me.short_name].into_iter().flatten() {
                match first.get(&(class.clone(), n.clone())) {
                    Some(&f) if f != m => {
                        if dup.is_none() {
                            dup = Some((n.clone(), f));
                        }
                    }
                    _ => {
                        first.insert((class.clone(), n.clone()), m);
                    }
                }
            }
            if let Some((n, f)) = dup {
                let fe = p.el(f);
                let s = me.name_span.unwrap_or(me.span);
                let owner = p.el(el).qualified_name.clone().unwrap_or_default();
                let fix = if class == "param" {
                    "rename one of them, or declare one parameter `inout` if it is both `in` and `out`"
                } else if class == "def" {
                    "rename or remove one of the definitions"
                } else {
                    "rename or remove one of the members"
                };
                out.push(Problem {
                    file: d.file.clone(),
                    line: s.start_pos.line,
                    column: s.start_pos.column,
                    end_line: s.end_pos.line,
                    end_column: s.end_pos.column,
                    severity: Severity::Warning,
                    code: "duplicate-name".into(),
                    message: format!(
                        "'{n}' is already declared in '{owner}' at line {}; references to the name resolve to only one of them; this is line {}",
                        fe.span.start_pos.line + 1,
                        me.span.start_pos.line + 1
                    ),
                    hint: fix.into(),
                });
            }
        }
        walk_duplicates(p, d, m, out);
    }
}

/// The problems of the files `only` (workspace-relative paths; all files when `None`), checked in
/// the context of the whole project. The list is sorted by file and position.
pub fn check_project(p: &Project, only: Option<&[String]>, dodaf: bool) -> Vec<Problem> {
    let r = Resolver::new(&p.ws);
    let mut docs: Vec<&Doc> = p
        .docs
        .iter()
        .filter(|d| only.is_none_or(|o| o.contains(&d.file)))
        .collect();
    docs.sort_by(|a, b| a.file.cmp(&b.file));
    let mut out = Vec::new();
    for d in docs {
        let before = out.len();
        syntax_problems(d, &mut out);
        if out.len() > before {
            continue;
        }
        for x in validate_document_with(&p.ws, &r, &d.uri, &d.text, &[]) {
            out.push(Problem {
                file: d.file.clone(),
                line: x.start.line,
                column: x.start.column,
                end_line: x.end.line,
                end_column: x.end.column,
                severity: x.severity,
                hint: if x.message.starts_with("Unresolved metadata tag") {
                    TAG_HINT.into()
                } else {
                    hint_for(&x.code).into()
                },
                code: x.code,
                message: x.message,
            });
        }
        for root in p.ws.doc_roots(d.slot) {
            walk_inherited(p, &r, d, root, &mut out);
            walk_duplicates(p, d, root, &mut out);
        }
    }
    split_duplicates(p, only, &mut out);
    shadow_problems(p, only, &mut out);
    if dodaf {
        dodaf_problems(p, only, &mut out);
    }
    out.sort_by(|a, b| {
        (&a.file, a.line, a.column, &a.code).cmp(&(&b.file, b.line, b.column, &b.code))
    });
    out
}

/// A definition with the name of a definition of the same package in another file (packages are
/// often split across files; within one file `walk_duplicates` reports it).
fn split_duplicates(p: &Project, only: Option<&[String]>, out: &mut Vec<Problem>) {
    let mut docs: Vec<&Doc> = p.docs.iter().collect();
    docs.sort_by(|a, b| a.file.cmp(&b.file));
    // (package, name) -> (file, line) of the first definition.
    let mut first: std::collections::HashMap<(String, String), (String, u32)> =
        std::collections::HashMap::new();
    fn walk(
        p: &Project,
        d: &Doc,
        el: Eid,
        report: bool,
        first: &mut std::collections::HashMap<(String, String), (String, u32)>,
        seen_here: &mut std::collections::HashSet<(String, String)>,
        out: &mut Vec<Problem>,
    ) {
        let owner = p.el(el);
        let pkg = owner
            .kind
            .ends_with("package")
            .then(|| owner.qualified_name.clone())
            .flatten();
        for m in p.ws.members(el) {
            let me = p.el(m);
            if let (Some(pkg), true, Some(n)) = (&pkg, me.is_definition, &me.name) {
                let key = (pkg.clone(), n.clone());
                if seen_here.insert(key.clone()) {
                    match first.get(&key) {
                        Some((f, line)) if report && *f != d.file => {
                            let s = me.name_span.unwrap_or(me.span);
                            out.push(Problem {
                                file: d.file.clone(),
                                line: s.start_pos.line,
                                column: s.start_pos.column,
                                end_line: s.end_pos.line,
                                end_column: s.end_pos.column,
                                severity: Severity::Warning,
                                code: "duplicate-name".into(),
                                message: format!(
                                    "'{n}' is already defined in '{pkg}' in {f} at line {}; references to the name resolve to only one of them",
                                    line + 1
                                ),
                                hint: "rename or remove one of the definitions".into(),
                            });
                        }
                        Some(_) => {}
                        None => {
                            first.insert(key, (d.file.clone(), me.span.start_pos.line));
                        }
                    }
                }
            }
            walk(p, d, m, report, first, seen_here, out);
        }
    }
    for d in docs {
        let report = only.is_none_or(|o| o.contains(&d.file));
        let mut seen_here = std::collections::HashSet::new();
        for root in p.ws.doc_roots(d.slot) {
            walk(p, d, root, report, &mut first, &mut seen_here, out);
        }
    }
}

/// A workspace package with the name of a dependency package makes the names of both ambiguous.
fn shadow_problems(p: &Project, only: Option<&[String]>, out: &mut Vec<Problem>) {
    let mut dep_roots: Vec<(String, String)> = Vec::new();
    for f in &p.dependencies {
        let Some(slot) = p.ws.slot_of(&f.uri) else {
            continue;
        };
        for r in p.ws.doc_roots(slot) {
            let e = p.el(r);
            if e.kind == "package" {
                if let Some(n) = &e.name {
                    dep_roots.push((n.clone(), f.file.clone()));
                }
            }
        }
    }
    if dep_roots.is_empty() {
        return;
    }
    for d in &p.docs {
        if only.is_some_and(|o| !o.contains(&d.file)) {
            continue;
        }
        for r in p.ws.doc_roots(d.slot) {
            let e = p.el(r);
            let Some(n) = &e.name else { continue };
            if e.kind != "package" {
                continue;
            }
            if let Some((_, from)) = dep_roots.iter().find(|(dn, _)| dn == n) {
                let s = e.name_span.unwrap_or(e.span);
                out.push(Problem {
                    file: d.file.clone(),
                    line: s.start_pos.line,
                    column: s.start_pos.column,
                    end_line: s.end_pos.line,
                    end_column: s.end_pos.column,
                    severity: Severity::Warning,
                    code: "dependency-shadowed".into(),
                    message: format!(
                        "package '{n}' has the name of a package of the dependency file '{from}', so names from both are ambiguous"
                    ),
                    hint: "rename or remove the workspace package, or remove the dependency from sysml.toml".into(),
                });
            }
        }
    }
}

type Pos = (String, u32, u32, u32, u32);

fn dodaf_problems(p: &Project, only: Option<&[String]>, out: &mut Vec<Problem>) {
    let lib =
        p.ws.with_qualified_name("DoDAF")
            .iter()
            .any(|e| p.el(*e).kind == "package");
    // The architecture roots: the top-level packages of the workspace files other than the library.
    let mut roots: Vec<(&Doc, Eid)> = Vec::new();
    for d in &p.docs {
        if d.file == "DoDAF.sysml" {
            continue;
        }
        for r in p.ws.doc_roots(d.slot) {
            let e = p.el(r);
            if e.kind == "package" && e.qualified_name.as_deref() != Some("DoDAF") {
                roots.push((d, r));
            }
        }
    }
    roots.sort_by(|a, b| a.0.file.cmp(&b.0.file));
    let at = |d: &Doc, e: Eid| -> Pos {
        let el = p.el(e);
        let s = el.name_span.unwrap_or(el.span);
        (
            d.file.clone(),
            s.start_pos.line,
            s.start_pos.column,
            s.end_pos.line,
            s.end_pos.column,
        )
    };
    let mk = |pos: Pos, code: String, message: String, hint: String| Problem {
        file: pos.0,
        line: pos.1,
        column: pos.2,
        end_line: pos.3,
        end_column: pos.4,
        severity: Severity::Warning,
        code,
        message,
        hint,
    };
    let in_scope = |f: &str| only.is_none_or(|o| o.iter().any(|x| x == f));
    if !lib {
        if let Some((d, r)) = roots.first() {
            if in_scope(&d.file) {
                out.push(mk(
                    at(d, *r),
                    "dodaf.library-missing".into(),
                    "the DoDAF library package is not in the model, so no DoDAF tag resolves".into(),
                    "add it with `sysml tool sysml_dodaf_generate --args '{\"addLibrary\":true}'`, then tag elements".into(),
                ));
            }
        }
        return;
    }
    let ctx = ToolContext {
        project: p,
        trusted: true,
    };
    // Only the architectures the DoDAF tags select are checked; with no tagged root, all are (#856).
    let tagged: Vec<bool> = roots
        .iter()
        .map(|(_, r)| tools::dodaf_tagged(p, *r))
        .collect();
    let any_tagged = tagged.iter().any(|t| *t);
    for (i, (d, r)) in roots.into_iter().enumerate() {
        if (any_tagged && !tagged[i]) || !in_scope(&d.file) {
            continue;
        }
        let Some(qn) = p.el(r).qualified_name.clone() else {
            continue;
        };
        let o = tools::call(
            &ctx,
            "sysml_dodaf_generate",
            &json!({"root": qn, "plan": true}),
        );
        let Some(v) = o.result.structured() else {
            continue;
        };
        for g in v["gaps"].as_array().into_iter().flatten() {
            let view = g["view"].as_str().unwrap_or("");
            let pos = g["element"]
                .as_str()
                .and_then(|e| p.ws.with_qualified_name(e).first().copied())
                .and_then(|e| p.doc_of(e).map(|d| at(d, e)))
                .unwrap_or_else(|| at(d, r));
            out.push(mk(
                pos,
                format!("dodaf.{}", view.to_lowercase()),
                format!("{view}: {}", g["message"].as_str().unwrap_or("")),
                "tag or document the element as the sysml-dodaf skill describes, or leave the view empty on purpose and report it".into(),
            ));
        }
        let missing: BTreeMap<String, Vec<String>> = v["missing"]
            .as_object()
            .into_iter()
            .flatten()
            .map(|(k, x)| {
                (
                    k.clone(),
                    x.as_array()
                        .into_iter()
                        .flatten()
                        .filter_map(|s| s.as_str().map(String::from))
                        .collect(),
                )
            })
            .collect();
        for (view, tags) in missing {
            let list = tags
                .iter()
                .map(|t| format!("#{t}"))
                .collect::<Vec<_>>()
                .join(", ");
            out.push(mk(
                at(d, r),
                format!("dodaf.{}", view.to_lowercase()),
                format!("{view}: no element tagged {list} under '{qn}'"),
                format!("tag the elements that belong in {view} (`#Tag part x;`), see the DoDAF tag cheat-sheet of the sysml-dodaf skill"),
            ));
        }
    }
}

/// Code of the layout drift report (D239).
pub const FORMAT_DRIFT_CODE: &str = "format-drift";

/// `format-drift` on line 1 of each document `sysml fmt` would change (D239). A document with
/// syntax errors, or one the formatter refuses, has none. `only` limits the documents.
pub fn format_drift(
    p: &Project,
    only: Option<&[String]>,
    cfg: &crate::manifest::FormatConfig,
) -> Vec<Problem> {
    use crate::manifest::FormatCheck;
    let severity = match cfg.check {
        FormatCheck::Off => return Vec::new(),
        FormatCheck::Hint => Severity::Hint,
        FormatCheck::Warn => Severity::Warning,
        FormatCheck::Error => Severity::Error,
    };
    let opts = crate::format::FormatOptions::from_config(cfg);
    let mut out = Vec::new();
    for d in &p.docs {
        if d.errors > 0 || only.is_some_and(|o| !o.contains(&d.file)) {
            continue;
        }
        let dialect =
            crate::parser::Dialect::from_extension(d.uri.rsplit('.').next().unwrap_or(""));
        if let Ok(new) = crate::format::format_text(&d.text, dialect, &opts) {
            if new != d.text {
                out.push(Problem {
                    file: d.file.clone(),
                    line: 0,
                    column: 0,
                    end_line: 0,
                    end_column: 0,
                    severity,
                    code: FORMAT_DRIFT_CODE.into(),
                    message: "layout differs from `sysml fmt`".into(),
                    hint: format!("run `sysml fmt {}`", d.file),
                });
            }
        }
    }
    out
}

/// `true` when any problem is an error.
pub fn has_errors(problems: &[Problem]) -> bool {
    problems.iter().any(|p| p.severity == Severity::Error)
}

/// What the reconciler did to the IDs of one `check` (D161).
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct IdReport {
    pub kept: usize,
    pub added: usize,
    pub orphaned: usize,
    /// Probable renames done in text: (file, old name, new name).
    pub probable_renames: Vec<(String, String, String)>,
}

impl IdReport {
    pub fn to_json(&self) -> Value {
        json!({
            "kept": self.kept,
            "added": self.added,
            "orphaned": self.orphaned,
            "probableRenames": self.probable_renames.iter().map(|(f, o, n)| json!({"file": f, "from": o, "to": n})).collect::<Vec<_>>(),
        })
    }
}

/// Compare the sidecar before and after a reconcile. A kept ID whose name changed, and an
/// orphaned element whose content hash equals exactly one added element of the same file, are
/// probable renames (`sysml rename` is the way to rename: it rewrites references and keeps the
/// ID). This function only reports; it never moves an ID.
pub fn id_report(prev: &Sidecar, next: &Sidecar) -> IdReport {
    let mut rep = IdReport::default();
    let mut added = Vec::new();
    let mut orphans = Vec::new();
    for (id, e) in &next.elements {
        match prev.elements.get(id) {
            Some(old) => {
                rep.kept += 1;
                if old.kind == e.kind && old.name() != e.name() && !old.name().is_empty() {
                    rep.probable_renames.push((
                        e.file.clone(),
                        old.name().to_string(),
                        e.name().to_string(),
                    ));
                }
            }
            None => {
                rep.added += 1;
                added.push(e);
            }
        }
    }
    for (id, e) in &prev.elements {
        if !next.elements.contains_key(id) {
            rep.orphaned += 1;
            orphans.push(e);
        }
    }
    for o in orphans {
        let same: Vec<_> = added
            .iter()
            .filter(|a| a.file == o.file && a.kind == o.kind && a.content_hash == o.content_hash)
            .collect();
        if same.len() == 1 && !o.name().is_empty() && same[0].name() != o.name() {
            rep.probable_renames.push((
                o.file.clone(),
                o.name().to_string(),
                same[0].name().to_string(),
            ));
        }
    }
    rep.probable_renames.sort();
    rep.probable_renames.dedup();
    rep
}

/// The probable renames as warnings, positioned at the new name.
pub fn rename_problems(p: &Project, rep: &IdReport) -> Vec<Problem> {
    let mut out = Vec::new();
    for (file, old, new) in &rep.probable_renames {
        let Some(d) = p.docs.iter().find(|d| &d.file == file) else {
            continue;
        };
        let Some(e) = d
            .tree
            .elements
            .iter()
            .find(|e| e.name.as_deref() == Some(new.as_str()))
        else {
            continue;
        };
        let s = e.name_span.unwrap_or(e.span);
        out.push(Problem {
            file: file.clone(),
            line: s.start_pos.line,
            column: s.start_pos.column,
            end_line: s.end_pos.line,
            end_column: s.end_pos.column,
            severity: Severity::Warning,
            code: "probable-rename".into(),
            message: format!("'{old}' looks renamed to '{new}' in the text, so references and diagrams that name it may be stale"),
            hint: format!("use `sysml rename --qualified-name <owner>::{old} {new}` to rename with references and keep the ID"),
        });
    }
    out
}
