//! Validation (design D130): syntax errors, unresolved names and the specification rules,
//! ported from `src/diagnostics/problems.ts`, `src/agent-tools/unresolved.ts` and
//! `src/diagnostics/spec-rules.ts`. Same severities, messages and ranges as the TypeScript
//! validator; the `code` is the specification rule id, `unresolved-name` or `syntax-error`.

use crate::model::names::{is_plain_qualified, is_simple_name, split_qualified, unquote_name};
use crate::model::{Direction, Element, Position};
use crate::parser::ParseError;
use crate::resolve::Resolver;
use crate::workspace::{Eid, Workspace};
use std::collections::HashSet;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Severity {
    Error,
    Warning,
}

impl Severity {
    pub fn as_str(self) -> &'static str {
        match self {
            Severity::Error => "error",
            Severity::Warning => "warning",
        }
    }
}

/// A problem in one document. Lines and columns are 0-based (columns in UTF-16 units); the end
/// is exclusive.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Diagnostic {
    pub code: String,
    pub severity: Severity,
    pub message: String,
    pub start: Position,
    pub end: Position,
    /// The element a specification rule concerns (qualified name, or `kind@line`).
    pub element: Option<String>,
}

pub const UNRESOLVED_CODE: &str = "unresolved-name";
pub const SYNTAX_CODE: &str = "syntax-error";

/// Byte offset to line and UTF-16 column.
struct Lines<'a> {
    text: &'a str,
    starts: Vec<usize>,
}

impl<'a> Lines<'a> {
    fn new(text: &'a str) -> Lines<'a> {
        let mut starts = vec![0];
        starts.extend(text.match_indices('\n').map(|(i, _)| i + 1));
        Lines { text, starts }
    }

    fn pos(&self, off: usize) -> Position {
        let off = off.min(self.text.len());
        let line = self.starts.partition_point(|&s| s <= off) - 1;
        let mut start = self.starts[line];
        while !self.text.is_char_boundary(start) {
            start += 1;
        }
        let mut o = off;
        while !self.text.is_char_boundary(o) {
            o -= 1;
        }
        Position {
            line: line as u32,
            column: self.text[start..o].encode_utf16().count() as u32,
        }
    }
}

/// Validate the workspace document `uri`: syntax errors only when there are any, else
/// unresolved names, then the specification rules. A library document yields no
/// specification diagnostics.
pub fn validate_document(
    ws: &Workspace,
    uri: &str,
    text: &str,
    errors: &[ParseError],
) -> Vec<Diagnostic> {
    let lines = Lines::new(text);
    let mut out = Vec::new();
    if !errors.is_empty() {
        for e in errors {
            let p = lines.pos(e.offset);
            out.push(Diagnostic {
                code: SYNTAX_CODE.to_string(),
                severity: Severity::Error,
                message: e.message.clone(),
                start: p,
                end: Position {
                    line: p.line,
                    column: p.column + 1,
                },
                element: None,
            });
        }
        return out;
    }
    let Some(doc) = ws.slot_of(uri) else {
        return out;
    };
    let v = Validator {
        ws,
        r: Resolver::new(ws),
        lines: &lines,
        text,
        declared: declared_names(ws),
    };
    v.unresolved(doc, &mut out);
    if !ws.is_library_doc(doc) {
        v.spec_rules(doc, &mut out);
    }
    out
}

/// Every name and short name declared in any document (library included).
fn declared_names(ws: &Workspace) -> HashSet<String> {
    let mut names: HashSet<String> = ws.library().declared_names().clone();
    for (_, d) in ws.workspace_docs() {
        for e in &d.tree.elements {
            if let Some(n) = &e.name {
                names.insert(n.clone());
            }
            if let Some(n) = &e.short_name {
                names.insert(n.clone());
            }
        }
    }
    names
}

struct Validator<'a> {
    ws: &'a Workspace,
    r: Resolver<'a>,
    lines: &'a Lines<'a>,
    text: &'a str,
    declared: HashSet<String>,
}

fn utf16_len(s: &str) -> u32 {
    s.encode_utf16().count() as u32
}

fn is_word(b: Option<&u8>) -> bool {
    b.is_some_and(|c| c.is_ascii_alphanumeric() || *c == b'_')
}

/// Offset of `name` as a whole token within [from, to).
fn find_token(text: &str, name: &str, from: usize, to: usize) -> Option<usize> {
    let b = text.as_bytes();
    let mut search = from.min(text.len());
    while let Some(rel) = text.get(search..).and_then(|t| t.find(name)) {
        let i = search + rel;
        if i + name.len() > to {
            return None;
        }
        let before = if i == 0 { None } else { b.get(i - 1) };
        if !is_word(before) && before != Some(&b':') && !is_word(b.get(i + name.len())) {
            return Some(i);
        }
        search = i + 1;
        while !text.is_char_boundary(search) {
            search += 1;
        }
    }
    None
}

impl Validator<'_> {
    fn el(&self, id: Eid) -> &Element {
        self.ws.el(id)
    }

    // ------------------------------------------------------------ unresolved names

    fn unresolved(&self, doc: u32, out: &mut Vec<Diagnostic>) {
        for root in self.ws.doc_roots(doc) {
            self.walk_unresolved(root, out);
        }
        let mut refs = Vec::new();
        for root in self.ws.doc_roots(doc) {
            self.walk_expression_refs(root, &mut refs);
        }
        for (name, off) in refs {
            let p = self.lines.pos(off);
            out.push(Diagnostic {
                code: UNRESOLVED_CODE.to_string(),
                severity: Severity::Warning,
                message: format!(
                    "Unresolved name '{name}' in expression: no element with that name is visible here"
                ),
                start: p,
                end: Position {
                    line: p.line,
                    column: p.column + utf16_len(&name),
                },
                element: None,
            });
        }
    }

    #[allow(clippy::too_many_arguments)]
    fn check(
        &self,
        id: Eid,
        name: &str,
        what: &str,
        from: Eid,
        start: usize,
        end: usize,
        out: &mut Vec<Diagnostic>,
    ) {
        if !is_plain_qualified(name) || self.r.resolve(name, from).is_some() {
            return;
        }
        if self.may_be_inherited(name, id, false) {
            return;
        }
        let e = self.el(id);
        let off = find_token(self.text, name, start, end)
            .unwrap_or_else(|| e.name_span.map_or(e.span.start, |s| s.start));
        let p = self.lines.pos(off);
        out.push(Diagnostic {
            code: UNRESOLVED_CODE.to_string(),
            severity: Severity::Warning,
            message: format!(
                "Unresolved {what} '{name}': no element with that name is visible here"
            ),
            start: p,
            end: Position {
                line: p.line,
                column: p.column + utf16_len(name),
            },
            element: None,
        });
    }

    fn walk_unresolved(&self, id: Eid, out: &mut Vec<Diagnostic>) {
        let e = self.el(id);
        let start = e.name_span.map_or(e.span.start, |s| s.end);
        let end = e.body_span.map_or(e.span.end, |s| s.start);
        let scope = self.ws.owner(id).unwrap_or(id);
        if let (true, Some(info)) = (e.kind == "import", e.import_info.as_ref()) {
            let t = info.target.clone();
            self.check(
                id,
                &t,
                "import target",
                scope,
                e.span.start,
                e.span.end,
                out,
            );
        } else if e.kind != "expose" && e.kind != "alias" {
            if e.is_usage {
                for t in &e.type_names {
                    self.check(id, t, "type", scope, start, end, out);
                }
            }
            if e.is_definition {
                for s in &e.specializes {
                    self.check(id, s, "supertype", scope, start, end, out);
                }
            }
        }
        for m in self.ws.members(id) {
            self.walk_unresolved(m, out);
        }
    }

    fn walk_expression_refs(&self, id: Eid, out: &mut Vec<(String, usize)>) {
        let e = self.el(id);
        for r in &e.expression_refs {
            let first = split_qualified(&r.name)
                .into_iter()
                .next()
                .unwrap_or_default();
            let first = unquote_name(&first);
            if self.declared.contains(&first) {
                continue;
            }
            if self.in_scope_names(id, &first) {
                continue;
            }
            if self.r.resolve(&r.name, id).is_some() {
                continue;
            }
            if self.may_be_inherited(&r.name, id, true) {
                continue;
            }
            out.push((r.name.clone(), r.span.start));
        }
        for m in self.ws.members(id) {
            self.walk_expression_refs(m, out);
        }
    }

    fn in_scope_names(&self, id: Eid, name: &str) -> bool {
        let mut cur = Some(id);
        while let Some(c) = cur {
            if self.el(c).scope_names.iter().any(|n| n == name) {
                return true;
            }
            cur = self.ws.owner(c);
        }
        false
    }

    /// True when `name` could be a member inherited by an enclosing element through typing or
    /// specialization. Conservative: an enclosing supertype that cannot itself be resolved (or
    /// is not a plain name) means "could be", so nothing is reported.
    fn may_be_inherited(&self, name: &str, el: Eid, include_self: bool) -> bool {
        let first = split_qualified(name).into_iter().next().unwrap_or_default();
        let mut seen: HashSet<Eid> = HashSet::new();
        let mut scope = if include_self {
            Some(el)
        } else {
            self.ws.owner(el)
        };
        while let Some(s) = scope {
            if self.supers_may_declare(s, &first, &mut seen) {
                return true;
            }
            scope = self.ws.owner(s);
        }
        false
    }

    fn declares(&self, t: Eid, first: &str, seen: &mut HashSet<Eid>) -> bool {
        if !seen.insert(t) {
            return false;
        }
        if self.ws.members(t).any(|m| {
            let e = self.el(m);
            e.kind != "import"
                && (e.name.as_deref() == Some(first) || e.short_name.as_deref() == Some(first))
        }) {
            return true;
        }
        self.supers_may_declare(t, first, seen)
    }

    fn supers_may_declare(&self, e: Eid, first: &str, seen: &mut HashSet<Eid>) -> bool {
        let el = self.el(e);
        let texts: Vec<String> = el
            .type_names
            .iter()
            .chain(&el.specializes)
            .chain(&el.subsets)
            .chain(&el.redefines)
            .cloned()
            .collect();
        for s in texts {
            if !is_plain_qualified(&s) {
                return true;
            }
            let targets = self.r.resolve_all(&s, self.ws.owner(e).unwrap_or(e));
            if targets.is_empty() {
                return true;
            }
            if targets.iter().any(|t| self.declares(*t, first, seen)) {
                return true;
            }
        }
        false
    }

    // ------------------------------------------------------------ specification rules

    fn report(&self, out: &mut Vec<Diagnostic>, rule: &str, id: Eid, message: String) {
        let e = self.el(id);
        let s = e.name_span.unwrap_or(e.span);
        out.push(Diagnostic {
            code: rule.to_string(),
            severity: Severity::Error,
            message: format!("{message} [{rule}]"),
            start: s.start_pos,
            end: s.end_pos,
            element: Some(
                e.qualified_name
                    .clone()
                    .unwrap_or_else(|| format!("{}@{}", e.kind, e.span.start_pos.line + 1)),
            ),
        });
    }

    fn spec_rules(&self, doc: u32, out: &mut Vec<Diagnostic>) {
        for root in self.ws.doc_roots(doc) {
            self.walk_spec(root, out);
        }
    }

    fn closure(&self, el: Eid) -> (HashSet<Eid>, bool) {
        let mut all = HashSet::from([el]);
        let mut complete = true;
        self.closure_visit(el, 0, &mut all, &mut complete);
        (all, complete)
    }

    fn closure_visit(&self, e: Eid, depth: u32, all: &mut HashSet<Eid>, complete: &mut bool) {
        if depth > 32 {
            return;
        }
        let x = self.el(e);
        let texts: HashSet<&String> = x
            .type_names
            .iter()
            .chain(&x.specializes)
            .chain(&x.subsets)
            .collect();
        let found = self.r.supertypes_of(e);
        if found.len() < texts.len() {
            *complete = false;
        }
        for s in found {
            if all.insert(s) {
                self.closure_visit(s, depth + 1, all, complete);
            }
        }
    }

    fn target(&self, el: Eid, name: &str) -> Target {
        if !is_simple_name(name) {
            return self.r.resolve(name, el).map_or(Target::Unknown, Target::El);
        }
        let Some(owner) = self.ws.owner(el) else {
            return Target::Unknown;
        };
        let n = unquote_name(name);
        let named = |m: Eid| {
            let e = self.el(m);
            m != el && (e.name.as_deref() == Some(&n) || e.short_name.as_deref() == Some(&n))
        };
        for sup in self.r.supertypes_of(owner) {
            if let Some(d) = self.ws.members(sup).find(|m| named(*m)) {
                return Target::El(d);
            }
            if let Some(i) = self
                .r
                .inherited_members(sup)
                .into_iter()
                .find(|i| named(i.member))
            {
                return Target::El(i.member);
            }
        }
        if self.closure(owner).1 {
            Target::None
        } else {
            Target::Unknown
        }
    }

    fn walk_spec(&self, id: Eid, out: &mut Vec<Diagnostic>) {
        let el = self.el(id);
        if el.kind == "unknown" {
            return;
        }
        let owner = self.ws.owner(id);
        let is_feature = el.is_usage && el.kind != "import" && el.kind != "expose";
        let label = el.name.clone().unwrap_or_else(|| el.kind.clone());

        // validateMultiplicityBounds
        let mb = bounds(el.multiplicity.as_deref());
        if let Some(b) = mb {
            if b.0 > b.1 {
                self.report(
                    out,
                    "validateMultiplicityBounds",
                    id,
                    format!(
                        "Multiplicity {} has a lower bound above its upper bound",
                        el.multiplicity.as_deref().unwrap_or("")
                    ),
                );
            }
        }

        // validateFeatureTypingType
        if is_feature && FEATURE_KINDS_WITH_DEF.contains(&el.kind.as_str()) {
            for t in &el.type_names {
                let ty = if is_simple_name(t) || t.contains("::") {
                    self.r.resolve(t, owner.unwrap_or(id))
                } else {
                    None
                };
                if let Some(ty) = ty {
                    let te = self.el(ty);
                    if te.is_usage && !te.is_definition && ty != id && te.kind != "unknown" {
                        self.report(
                            out,
                            "validateFeatureTypingType",
                            id,
                            format!(
                                "'{label}' is typed by '{t}', which is a {} usage; a feature is typed by a definition",
                                te.kind
                            ),
                        );
                    }
                }
            }
        }

        // validateFeatureDirectionConjugation
        if is_feature {
            for (i, c) in el.type_conjugated.iter().enumerate() {
                if !*c {
                    continue;
                }
                let ty = self.r.resolve(&el.type_names[i], owner.unwrap_or(id));
                let bad_type = ty.is_some_and(|t| {
                    let k = self.el(t).kind.as_str();
                    k != "port def" && k != "unknown"
                });
                if NOT_PORT.contains(&el.kind.as_str()) || (el.kind == "port" && bad_type) {
                    self.report(
                        out,
                        "validateFeatureDirectionConjugation",
                        id,
                        format!(
                            "Conjugated typing '~{}' is only valid for a port typed by a port definition",
                            el.type_names[i]
                        ),
                    );
                }
            }
        }

        // validateConnectorEnds
        if matches!(el.kind.as_str(), "connect" | "bind" | "binding") && el.ends.len() == 1 {
            self.report(
                out,
                "validateConnectorEnds",
                id,
                format!("A {} connector needs two ends, it has one", el.kind),
            );
        }

        // redefinition and subsetting
        if let Some(owner) = owner {
            if is_feature && (!el.redefines.is_empty() || !el.subsets.is_empty()) {
                let mut incomplete = false;
                for r in &el.redefines {
                    if !is_simple_name(r) {
                        continue;
                    }
                    if matches!(self.target(id, r), Target::None)
                        && !self.declared.contains(&unquote_name(r))
                    {
                        incomplete = true;
                        self.report(
                            out,
                            "validateRedefinitionComplete",
                            id,
                            format!(
                                "Incomplete redefinition: '{}' redefines '{r}', but no feature with that name exists. Complete the redefinition or remove it",
                                el.name.as_deref().unwrap_or(r)
                            ),
                        );
                    }
                }
                if !incomplete {
                    let oe = self.el(owner);
                    let conjugated_owner = oe.type_conjugated.iter().any(|c| *c);
                    let own = mb;
                    let owner_closure = self.closure(owner);
                    let nm = el.name.as_deref();
                    for r in &el.redefines {
                        let Target::El(t) = self.target(id, r) else {
                            continue;
                        };
                        let te = self.el(t);
                        if let (Some(d), Some(td)) = (el.direction, te.direction) {
                            if d != td && !conjugated_owner {
                                self.report(
                                    out,
                                    "validateRedefinitionDirectionConformance",
                                    id,
                                    format!(
                                        "'{}' is {} but redefines '{r}', which is {}",
                                        nm.unwrap_or(r),
                                        dir(d),
                                        dir(td)
                                    ),
                                );
                            }
                        }
                        let tb = bounds(te.multiplicity.as_deref());
                        if let (Some(o), Some(t2)) = (own, tb) {
                            if o.0 < t2.0 || o.1 > t2.1 {
                                self.report(
                                    out,
                                    "validateRedefinitionMultiplicityConformance",
                                    id,
                                    format!(
                                        "Multiplicity {} of '{}' is not within {} of the redefined '{r}'",
                                        el.multiplicity.as_deref().unwrap_or(""),
                                        nm.unwrap_or(r),
                                        te.multiplicity.as_deref().unwrap_or("")
                                    ),
                                );
                            }
                        }
                        if !is_simple_name(r) {
                            if let Some(town) = self.ws.owner(t) {
                                if owner_closure.1
                                    && oe.is_definition
                                    && self.el(town).is_definition
                                    && !owner_closure.0.contains(&town)
                                {
                                    let tn = self.el(town);
                                    self.report(
                                        out,
                                        "validateRedefinitionFeaturingTypes",
                                        id,
                                        format!(
                                            "'{}' redefines a feature of '{}', which '{}' does not specialize",
                                            nm.unwrap_or(r),
                                            tn.name.as_deref().unwrap_or(&tn.kind),
                                            oe.name.as_deref().unwrap_or(&oe.kind)
                                        ),
                                    );
                                }
                            }
                        }
                    }
                    for s in &el.subsets {
                        let t = if is_simple_name(s) {
                            self.target(id, s)
                        } else {
                            Target::Unknown
                        };
                        let Target::El(t) = t else { continue };
                        let te = self.el(t);
                        let tb = bounds(te.multiplicity.as_deref());
                        if let (Some(o), Some(t2)) = (own, tb) {
                            if o.1 > t2.1 {
                                self.report(
                                    out,
                                    "validateSubsettingMultiplicityConformance",
                                    id,
                                    format!(
                                        "Multiplicity {} of '{}' exceeds {} of the subsetted '{s}'",
                                        el.multiplicity.as_deref().unwrap_or(""),
                                        nm.unwrap_or(s),
                                        te.multiplicity.as_deref().unwrap_or("")
                                    ),
                                );
                            }
                        }
                    }
                }
            }
        }
        for m in self.ws.members(id) {
            self.walk_spec(m, out);
        }
    }
}

enum Target {
    El(Eid),
    None,
    Unknown,
}

fn dir(d: Direction) -> &'static str {
    d.as_str()
}

const FEATURE_KINDS_WITH_DEF: &[&str] = &[
    "part",
    "item",
    "attribute",
    "port",
    "action",
    "state",
    "calc",
    "constraint",
    "requirement",
    "connection",
    "interface",
    "allocation",
    "view",
    "viewpoint",
    "rendering",
    "metadata",
    "occurrence",
    "enum",
    "analysis",
    "verification",
    "use case",
    "concern",
    "flow",
];
const NOT_PORT: &[&str] = &[
    "part",
    "item",
    "attribute",
    "action",
    "state",
    "calc",
    "constraint",
    "requirement",
];

/// `[n]`, `[n..m]`, `[*]`, `[n..*]` as (lower, upper); `*` upper is infinity.
fn bounds(m: Option<&str>) -> Option<(f64, f64)> {
    let inner = m?.strip_prefix('[')?.strip_suffix(']')?;
    let val = |s: &str| -> Option<f64> {
        if s == "*" {
            Some(f64::INFINITY)
        } else if !s.is_empty() && s.bytes().all(|b| b.is_ascii_digit()) {
            s.parse().ok()
        } else {
            None
        }
    };
    match inner.split_once("..") {
        None => {
            let a = val(inner)?;
            Some(if a.is_infinite() { (0.0, a) } else { (a, a) })
        }
        Some((l, u)) => {
            let a = val(l)?;
            Some((if a.is_infinite() { 0.0 } else { a }, val(u)?))
        }
    }
}
