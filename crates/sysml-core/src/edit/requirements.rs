//! Edit plans of the requirements editor (port of `src/edit/requirements.ts` and
//! `src/requirements/relations.ts`): verify, derivation (and their removal), removing satisfy,
//! document sections and paragraphs. Moving members is in `move_member.rs`.

use super::comment::{escape_terminator, new_comment_decl, trim_blank_lines};
use super::decl::attached_start;
use super::delete::delete_edit;
use super::insert::name_clash;
use super::refs::{enclosing_package, insert_with_imports, reference_text, ImportNeed, RefText};
use super::rename::check_resolution_preserved;
use super::tagging;
use super::text::*;
use super::{
    refuse, requirement_parts, Doc, Op, PlanResult, Position, Project, Refused, SidecarChange,
    TextEdit,
};
use crate::model::names::quote_name;
use crate::model::Element;
use crate::resolve::Resolver;
use crate::workspace::Eid;
use std::collections::HashMap;

const DERIVATION_IMPORT: &str = "private import RequirementDerivation::*;";
const ANNOTATIONS_IMPORT: &str = "private import DocumentAnnotations::*;";
const DERIVATION_TYPE: &str = "DerivationConnections::Derivation";

// ---------------------------------------------------------------------------- relations

pub(super) fn is_requirement(e: &Element) -> bool {
    matches!(e.kind.as_str(), "requirement" | "requirement def")
}

fn is_verification_case(e: &Element) -> bool {
    matches!(e.kind.as_str(), "verification" | "verification def")
}

/// `verify <req>;` or `verify requirement [name] : <Req>;`.
fn is_verify_statement(e: &Element) -> bool {
    matches!(e.kind.as_str(), "verify" | "verify requirement")
}

/// The source text of an element (empty for library elements, whose text is not kept).
fn text_of(p: &Project, e: Eid) -> &str {
    match p.doc_of(e) {
        Some(d) => {
            let s = &p.el(e).span;
            d.text.get(s.start..s.end).unwrap_or("")
        }
        None => "",
    }
}

fn is_word_char(c: char) -> bool {
    c.is_alphanumeric() || c == '_'
}

/// Whether `s` starts with `word` as a whole word.
fn starts_with_word(s: &str, word: &str) -> bool {
    s.strip_prefix(word)
        .is_some_and(|r| !r.chars().next().is_some_and(is_word_char))
}

/// Whether `s` contains `#` followed by optional whitespace and the whole word `word`.
fn has_hash_word(s: &str, word: &str) -> bool {
    s.match_indices('#')
        .any(|(i, _)| starts_with_word(s[i + 1..].trim_start(), word))
}

/// The requirement a verify statement names: by reference (`verify r;`) or by the type of an
/// anonymous usage (`verify requirement : R;`).
fn verified_requirement(p: &Project, e: Eid) -> Option<Eid> {
    let el = p.el(e);
    let r = if el.kind == "verify requirement" {
        el.type_names.first()
    } else {
        el.ends.first()
    }?;
    Resolver::new(&p.ws).resolve(r, p.ws.owner(e)?)
}

#[derive(Clone, Copy, PartialEq, Eq)]
enum DerivationForm {
    Hash,
    Metadata,
    Typed,
}

/// Whether `e` (or something it specializes, up to a few levels) is the library `Derivation`.
fn is_derivation_type(p: &Project, e: Eid, name: &str, depth: usize) -> bool {
    let from = if depth == 0 {
        p.ws.owner(e).unwrap_or(e)
    } else {
        e
    };
    let Some(def) = Resolver::new(&p.ws).resolve(name, from) else {
        let n: String = name.split_whitespace().collect();
        let base = n
            .strip_prefix("RequirementDerivation::")
            .or_else(|| n.strip_prefix("DerivationConnections::"))
            .unwrap_or(&n);
        return base == "Derivation";
    };
    let de = p.el(def);
    if de.qualified_name.as_deref() == Some(DERIVATION_TYPE) {
        return true;
    }
    if depth >= 6 {
        return false;
    }
    de.type_names
        .iter()
        .chain(de.specializes.iter())
        .any(|n| is_derivation_type(p, def, n, depth + 1))
}

/// Whether the text starts like `@DerivationMetadata` or `metadata RequirementDerivation::DerivationMetadata`.
fn is_derivation_metadata_text(t: &str) -> bool {
    let rest = if let Some(r) = t.strip_prefix('@') {
        r
    } else if starts_with_word(t, "metadata") {
        &t["metadata".len()..]
    } else {
        return false;
    };
    let rest = rest.trim_start();
    let rest = match rest.strip_prefix("RequirementDerivation") {
        Some(r) => match r.trim_start().strip_prefix("::") {
            Some(r2) => r2.trim_start(),
            None => rest,
        },
        None => rest,
    };
    starts_with_word(rest, "DerivationMetadata")
}

/// The form of a derivation connection, or None when `e` is not one.
fn derivation_form(p: &Project, e: Eid) -> Option<DerivationForm> {
    let el = p.el(e);
    if el.kind != "connection" {
        return None;
    }
    let t = text_of(p, e);
    if t.strip_prefix('#')
        .is_some_and(|r| starts_with_word(r.trim_start(), "derivation"))
    {
        return Some(DerivationForm::Hash);
    }
    if p.ws
        .members(e)
        .any(|m| p.el(m).kind == "metadata" && is_derivation_metadata_text(text_of(p, m)))
    {
        return Some(DerivationForm::Metadata);
    }
    if el
        .type_names
        .iter()
        .chain(el.specializes.iter())
        .any(|n| is_derivation_type(p, e, n, 0))
    {
        return Some(DerivationForm::Typed);
    }
    None
}

#[derive(PartialEq, Eq)]
enum Role {
    Original,
    Derived,
}

/// The role of an end: from its own `#original` / `#derive`, else from the same-named end of the
/// connection's definition.
fn role_of(p: &Project, conn: Eid, end: Eid) -> Option<Role> {
    let t = text_of(p, end);
    if let Some(r) = t.strip_prefix("end") {
        if r.starts_with(char::is_whitespace) {
            let r = r.trim_start();
            let r = r.strip_prefix('#').unwrap_or(r).trim_start();
            if starts_with_word(r, "original") {
                return Some(Role::Original);
            }
            if starts_with_word(r, "derive") {
                return Some(Role::Derived);
            }
        }
    }
    let name = p.el(end).name.clone().or_else(|| written_end_name(t))?;
    for ty in &p.el(conn).type_names {
        let Some(def) = Resolver::new(&p.ws).resolve(ty, conn) else {
            continue;
        };
        let Some(m) =
            p.ws.members(def)
                .find(|&x| p.el(x).name.as_deref() == Some(&name))
        else {
            continue;
        };
        let mt = text_of(p, m);
        if has_hash_word(mt, "original") {
            return Some(Role::Original);
        }
        if has_hash_word(mt, "derive") {
            return Some(Role::Derived);
        }
    }
    None
}

/// The name of an `end name ::> x` / `end name : T` / `end name;` written in `t`.
fn written_end_name(t: &str) -> Option<String> {
    let r = t.strip_prefix("end")?;
    if !r.starts_with(char::is_whitespace) {
        return None;
    }
    let r = r.trim_start();
    let name: String = if let Some(q) = r.strip_prefix('\'') {
        let mut out = String::from("'");
        let mut it = q.chars();
        loop {
            match it.next()? {
                '\\' => {
                    out.push('\\');
                    out.push(it.next()?);
                }
                '\'' => {
                    out.push('\'');
                    break;
                }
                c => out.push(c),
            }
        }
        out
    } else {
        let n: String = r.chars().take_while(|&c| is_word_char(c)).collect();
        if n.is_empty() || n.chars().next().is_some_and(|c| c.is_ascii_digit()) {
            return None;
        }
        n
    };
    let after = r[name.len()..].trim_start();
    if !(after.starts_with("::>") || after.starts_with(':') || after.starts_with(';')) {
        return None;
    }
    Some(name.trim_matches('\'').to_string())
}

struct DerivationEnd {
    end: Eid,
    target: Option<Eid>,
}

struct Derivation {
    form: DerivationForm,
    original: Option<DerivationEnd>,
    derived: Vec<DerivationEnd>,
}

/// The original and derived requirements of a derivation connection.
fn derivation_of(p: &Project, conn: Eid) -> Option<Derivation> {
    let form = derivation_form(p, conn)?;
    let mut out = Derivation {
        form,
        original: None,
        derived: Vec::new(),
    };
    let scope = p.ws.owner(conn).unwrap_or(conn);
    for end in p.ws.members(conn) {
        let e = p.el(end);
        if !matches!(e.kind.as_str(), "extended" | "end") || e.references.is_empty() {
            continue;
        }
        let Some(role) = role_of(p, conn, end) else {
            continue;
        };
        let target = Resolver::new(&p.ws).resolve(&e.references[0], scope);
        let d = DerivationEnd { end, target };
        if role == Role::Original {
            out.original = Some(d);
        } else {
            out.derived.push(d);
        }
    }
    Some(out)
}

// ---------------------------------------------------------------------------- helpers

/// The edited texts of a set of edits (without any validation).
pub(super) fn apply_texts(
    p: &Project,
    edits: &[TextEdit],
) -> Result<HashMap<String, String>, Refused> {
    let mut texts = HashMap::new();
    for e in edits {
        if texts.contains_key(&e.uri) {
            continue;
        }
        let Some(doc) = p.doc_by_uri(&e.uri) else {
            return refuse(format!(
                "{} is not loaded, so the edit cannot be checked.",
                super::file_name(&e.uri)
            ));
        };
        let group: Vec<&TextEdit> = edits.iter().filter(|x| x.uri == e.uri).collect();
        match apply_edits(&doc.text, &group) {
            Ok(t) => {
                texts.insert(e.uri.clone(), t);
            }
            Err(m) => {
                return refuse(format!(
                    "The planned edits for {} conflict ({m}); nothing was changed.",
                    super::file_name(&e.uri)
                ))
            }
        }
    }
    Ok(texts)
}

/// Whether names of the library package `lib` (an element named `probe`) are visible from
/// `owner` through an import.
fn visible_from(p: &Project, owner: Eid, lib: &str, probe: &str) -> bool {
    let prefix = format!("{lib}::");
    if Resolver::new(&p.ws)
        .resolve_all(probe, owner)
        .iter()
        .any(|&e| {
            p.el(e)
                .qualified_name
                .as_deref()
                .is_some_and(|q| q.starts_with(&prefix))
        })
    {
        return true;
    }
    let mut o = Some(owner);
    while let Some(x) = o {
        if p.ws.members(x).any(|m| {
            let e = p.el(m);
            e.kind == "import"
                && e.import_info.as_ref().is_some_and(|i| {
                    i.wildcard && i.target.split_whitespace().collect::<String>() == lib
                })
        }) {
            return true;
        }
        o = p.ws.owner(x);
    }
    false
}

/// Names of features that verification cases and derivation connections inherit from the
/// library: a bare reference with such a name would resolve to the inherited feature.
const INHERITED_NAMES: &[&str] = &[
    "subject",
    "objective",
    "verdict",
    "actors",
    "stakeholders",
    "assumedConstraints",
    "requiredConstraints",
    "constraintChecks",
    "text",
    "result",
    "original",
    "derive",
    "derived",
    "source",
    "target",
    "ends",
    "self",
    "this",
    "that",
    "verifiedRequirements",
];

/// A reference to `target` for use inside a verification case or derivation connection;
/// qualified when its simple name collides with an inherited feature.
fn inner_reference(p: &Project, target: Eid, owner: Eid) -> Result<RefText, Refused> {
    let r = reference_text(p, target, owner)?;
    let bare = r.text.strip_prefix('\'').unwrap_or(&r.text);
    let bare = bare.strip_suffix('\'').unwrap_or(bare);
    if !INHERITED_NAMES.contains(&bare) {
        return Ok(r);
    }
    let Some(qn) = p.el(target).qualified_name.clone() else {
        return refuse(format!("{} has a name that collides with a feature inherited by verification cases and derivations, and it cannot be qualified.", p.describe(target)));
    };
    for t in [qn.clone(), format!("$::{qn}")] {
        if Resolver::new(&p.ws).resolve(&t, owner) == Some(target) {
            return Ok(RefText {
                text: t,
                need: None,
            });
        }
    }
    refuse(format!("{} has a name that collides with a feature inherited by verification cases and derivations, and it cannot be referred to by a qualified name from here.", p.describe(target)))
}

/// Finds the scope a reference is resolved from, in the edited model.
type ScopeFinder<'a> = Box<dyn Fn(&Project) -> Option<Eid> + 'a>;

/// What a plan writes: the text of a reference and where (a scope located in the edited model)
/// it must resolve to `target`.
struct WrittenRef<'a> {
    text: String,
    target: Eid,
    scope: ScopeFinder<'a>,
}

/// Every reference written by the plan resolves, in the edited model, to the intended element.
fn check_written(
    p: &Project,
    texts: &HashMap<String, String>,
    written: &[WrittenRef],
) -> Result<(), Refused> {
    if written.is_empty() {
        return Ok(());
    }
    let edited = p.with_texts(texts);
    for w in written {
        let Some(scope) = (w.scope)(&edited) else {
            return refuse("The written reference could not be located after the edit, so it cannot be checked; nothing was changed.");
        };
        let got = Resolver::new(&edited.ws).resolve(&w.text, scope);
        let ok = got.is_some_and(|g| edited.el(g).qualified_name == p.el(w.target).qualified_name);
        if !ok {
            return refuse(format!(
                "The reference '{}' would not resolve to {} (it resolves to {}); nothing was changed.",
                w.text,
                p.describe(w.target),
                got.map_or("nothing".to_string(), |g| edited.describe(g))
            ));
        }
    }
    Ok(())
}

/// The edited-model counterpart of `el` (same qualified name and kind, in the same file).
fn edited_counterpart(edited: &Project, p: &Project, el: Eid) -> Option<Eid> {
    let qn = p.el(el).qualified_name.as_deref()?;
    let kind = &p.el(el).kind;
    let uri = p.ws.uri(el.doc);
    let cands = edited.ws.with_qualified_name(qn);
    cands
        .iter()
        .copied()
        .find(|&x| edited.ws.uri(x.doc) == uri && edited.el(x).kind == *kind)
        .or_else(|| cands.iter().copied().find(|&x| edited.el(x).kind == *kind))
}

/// Validate, require that every existing name keeps resolving, check the written references and
/// wrap the edits in a plan.
fn finish(
    p: &Project,
    edits: Vec<TextEdit>,
    description: String,
    affected: &[Eid],
    sidecar: Vec<SidecarChange>,
    written: &[WrittenRef],
) -> PlanResult {
    let texts = p.validate(&edits)?;
    check_resolution_preserved(p, &edits, &texts, None)?;
    check_written(p, &texts, written)?;
    let mut plan = p.finish(edits, affected, description)?;
    plan.sidecar = sidecar;
    Ok(plan)
}

fn id_str(p: &Project, e: Eid) -> String {
    p.id_of(e).unwrap_or_default().to_string()
}

/// The start of the keyword (`verify`) that introduces `el`; the model's range begins after it.
fn keyword_start(doc: &Doc, id: usize, kw: &str) -> usize {
    let start = doc.tree.elements[id].span.start;
    let toks: Vec<_> = doc
        .toks
        .iter()
        .filter(|t| is_code(t) && t.end <= start)
        .collect();
    for t in toks.iter().rev().take(8) {
        if t.text(&doc.text) == kw {
            return t.start;
        }
    }
    start
}

fn delete_statement(p: &Project, el: Eid, kw: Option<&str>, description: String) -> PlanResult {
    let doc = p.check_element(el)?;
    let id = el.el as usize;
    let start = kw.map(|k| keyword_start(doc, id, k));
    let edit = match start {
        Some(s) if s != doc.tree.elements[id].span.start => {
            // The model's range of some statements leaves out the leading keyword: delete from the keyword.
            let mut tree = doc.tree.clone();
            tree.elements[id].span.start = s;
            let shim = Doc {
                uri: doc.uri.clone(),
                file: doc.file.clone(),
                text: doc.text.clone(),
                toks: doc.toks.clone(),
                tree,
                errors: 0,
                slot: doc.slot,
                ids: Vec::new(),
            };
            delete_edit(&shim, id)?
        }
        _ => delete_edit(doc, id)?,
    };
    let mut plan = p.finish(vec![edit], &[el], description)?;
    plan.sidecar
        .push(SidecarChange::Remove { id: id_str(p, el) });
    Ok(plan)
}

// ---------------------------------------------------------------------------- verify

/// Where a verification goes: an existing verification case, or a new one.
pub(super) enum VerifyTo {
    Case(Eid),
    Create { name: String, owner: Option<Eid> },
}

/// The statement that verifies `requirement`: `verify r;` for a usage, `verify requirement : R;`
/// for a definition.
fn verify_statement(p: &Project, requirement: Eid, r: &str) -> String {
    if p.el(requirement).kind == "requirement def" {
        format!("verify requirement : {r};")
    } else {
        format!("verify {r};")
    }
}

pub(super) fn plan_verify(p: &Project, requirement: Eid, to: &VerifyTo) -> PlanResult {
    let req = p.el(requirement);
    if !is_requirement(req) {
        return refuse(format!(
            "{} is a {}, not a requirement.",
            p.describe(requirement),
            req.kind
        ));
    }
    // A requirement of a dependency is only referred to; the place the statement goes is checked below.
    if p.ws.is_library(requirement) || p.doc_of(requirement).is_some() {
        p.check_element(requirement)?;
    }
    match to {
        VerifyTo::Create { name, owner } => {
            let name = name.trim();
            if name.is_empty() || name.contains(['\r', '\n']) {
                return refuse("Name the new verification case with a single line of text.");
            }
            let Some(owner) = owner.or_else(|| enclosing_package(p, requirement)) else {
                return refuse("The requirement is not inside a package; choose where the verification case goes.");
            };
            if let Some(clash) = name_clash(p, Some(owner), &[Some(name)], None) {
                return refuse(clash);
            }
            let r = inner_reference(p, requirement, owner)?;
            let owner_doc = p.check_element(owner)?;
            let (eol, unit) = (
                detect_eol(&owner_doc.text),
                detect_indent_unit(&owner_doc.text),
            );
            let decl = [
                format!("verification {} {{", quote_name(name)),
                format!("{unit}objective {{"),
                format!("{unit}{unit}{}", verify_statement(p, requirement, &r.text)),
                format!("{unit}}}"),
                "}".to_string(),
            ]
            .join(eol);
            let needs: Vec<ImportNeed> = r.need.iter().cloned().collect();
            let edits = insert_with_imports(p, owner, &[decl], &needs, &Position::End, None)?;
            let case_qn = p
                .el(owner)
                .qualified_name
                .as_ref()
                .map(|q| format!("{q}::{}", quote_name(name)));
            let mut written: Vec<WrittenRef> = Vec::new();
            if let Some(cq) = case_qn {
                written.push(WrittenRef {
                    text: r.text.clone(),
                    target: requirement,
                    scope: Box::new(move |ed: &Project| {
                        let cs = ed
                            .ws
                            .with_qualified_name(&cq)
                            .into_iter()
                            .find(|&x| ed.el(x).kind == "verification")?;
                        ed.ws.members(cs).find(|&m| ed.el(m).kind == "objective")
                    }),
                });
            }
            finish(
                p,
                edits,
                format!(
                    "Verify {} in a new verification case {name}",
                    p.describe(requirement)
                ),
                &[owner, requirement],
                vec![SidecarChange::Create {
                    owner: id_str(p, owner),
                    kind: "verification".into(),
                    name: Some(name.to_string()),
                }],
                &written,
            )
        }
        VerifyTo::Case(case) => {
            let case = *case;
            if !is_verification_case(p.el(case)) {
                return refuse(format!(
                    "{} is a {}, not a verification case.",
                    p.describe(case),
                    p.el(case).kind
                ));
            }
            let case_doc = p.check_element(case)?;
            let (eol, unit) = (
                detect_eol(&case_doc.text),
                detect_indent_unit(&case_doc.text),
            );
            let objective = p.ws.members(case).find(|&m| p.el(m).kind == "objective");
            let scope = objective.unwrap_or(case);
            let existing = objective.is_some_and(|o| {
                p.ws.members(o).any(|m| {
                    is_verify_statement(p.el(m)) && verified_requirement(p, m) == Some(requirement)
                })
            });
            if existing {
                return refuse(format!(
                    "{} already verifies {}.",
                    p.describe(case),
                    p.describe(requirement)
                ));
            }
            let r = inner_reference(p, requirement, scope)?;
            let needs: Vec<ImportNeed> = r.need.iter().cloned().collect();
            let stmt = verify_statement(p, requirement, &r.text);
            let edits = match objective {
                Some(o) => insert_with_imports(p, o, &[stmt], &needs, &Position::End, None)?,
                None => {
                    let decl = [
                        "objective {".to_string(),
                        format!("{unit}{stmt}"),
                        "}".into(),
                    ]
                    .join(eol);
                    insert_with_imports(p, case, &[decl], &needs, &Position::End, None)?
                }
            };
            let written = [WrittenRef {
                text: r.text.clone(),
                target: requirement,
                scope: Box::new(move |ed: &Project| {
                    let cs = edited_counterpart(ed, p, case)?;
                    Some(
                        ed.ws
                            .members(cs)
                            .find(|&m| ed.el(m).kind == "objective")
                            .unwrap_or(cs),
                    )
                }),
            }];
            finish(
                p,
                edits,
                format!("{} verifies {}", p.describe(case), p.describe(requirement)),
                &[case, requirement],
                vec![SidecarChange::Create {
                    owner: id_str(p, scope),
                    kind: if p.el(requirement).kind == "requirement def" {
                        "verify requirement"
                    } else {
                        "verify"
                    }
                    .into(),
                    name: None,
                }],
                &written,
            )
        }
    }
}

pub(super) fn plan_remove_verify(p: &Project, verify: Eid) -> PlanResult {
    let e = p.el(verify);
    if !is_verify_statement(e) {
        return refuse(format!("{} is not a verify statement.", p.describe(verify)));
    }
    delete_statement(
        p,
        verify,
        Some("verify"),
        format!(
            "Remove verification of {}",
            e.ends.first().map_or("a requirement", String::as_str)
        ),
    )
}

pub(super) fn plan_remove_satisfy(p: &Project, satisfy: Eid) -> PlanResult {
    let e = p.el(satisfy);
    if e.kind != "satisfy" {
        return refuse(format!(
            "{} is not a satisfy statement.",
            p.describe(satisfy)
        ));
    }
    delete_statement(
        p,
        satisfy,
        None,
        format!("Remove satisfy {}", e.ends.join(" by ")),
    )
}

// ---------------------------------------------------------------------------- derivation

fn connection_index(p: &Project, owner: Eid, conn: Eid) -> usize {
    p.ws.members(owner)
        .filter(|&m| p.el(m).kind == "connection")
        .position(|m| m == conn)
        .unwrap_or(0)
}

fn nth_connection(ed: &Project, owner: Eid, n: usize) -> Option<Eid> {
    ed.ws
        .members(owner)
        .filter(|&m| ed.el(m).kind == "connection")
        .nth(n)
}

/// `#derivation connection { end #original ::> o; end #derive ::> d; }` in `owner` (default: the
/// package owning the first derived requirement), plus the import of `RequirementDerivation`
/// when its names are not visible there. When the owner already has a derivation connection from
/// the same original, the derived requirements are added to it as `end #derive` members.
pub(super) fn plan_derivation(
    p: &Project,
    original: Eid,
    derived: &[Eid],
    owner: Option<Eid>,
) -> PlanResult {
    if derived.is_empty() {
        return refuse("Choose at least one derived requirement.");
    }
    for &r in std::iter::once(&original).chain(derived.iter()) {
        let e = p.el(r);
        if !is_requirement(e) {
            return refuse(format!(
                "{} is a {}, not a requirement.",
                p.describe(r),
                e.kind
            ));
        }
        if e.kind == "requirement def" {
            return refuse(format!("{} is a requirement definition. A derivation connects requirement usages; derive between usages of the definitions instead.", p.describe(r)));
        }
    }
    if derived.contains(&original) {
        return refuse("A requirement cannot be derived from itself.");
    }
    for (i, d) in derived.iter().enumerate() {
        if derived[..i].contains(d) {
            return refuse("A requirement is listed twice as derived.");
        }
    }
    let Some(target) = owner.or_else(|| enclosing_package(p, derived[0])) else {
        return refuse(
            "The derived requirement is not inside a package; choose where the derivation goes.",
        );
    };
    let doc = p.check_element(target)?;
    let eol = detect_eol(&doc.text);
    let unit = detect_indent_unit(&doc.text);
    let mut refs: Vec<String> = Vec::new();
    let mut needs: Vec<ImportNeed> = Vec::new();
    let mut written: Vec<WrittenRef> = Vec::new();
    let describe_all = || {
        format!(
            "{} derived from {}",
            derived
                .iter()
                .map(|&d| p.describe(d))
                .collect::<Vec<_>>()
                .join(", "),
            p.describe(original)
        )
    };

    // An existing `#derivation connection` from the same original in the chosen owner takes more derived ends.
    let existing = p.ws.members(target).find(|&m| {
        derivation_form(p, m) == Some(DerivationForm::Hash)
            && derivation_of(p, m)
                .and_then(|d| d.original)
                .and_then(|o| o.target)
                == Some(original)
    });
    if let Some(existing) = existing {
        let d = derivation_of(p, existing).expect("derivation");
        if let Some(&dup) = derived
            .iter()
            .find(|&&x| d.derived.iter().any(|e| e.target == Some(x)))
        {
            return refuse(format!(
                "{} is already derived from {} by a derivation in {}.",
                p.describe(dup),
                p.describe(original),
                p.describe(target)
            ));
        }
        let mut lines: Vec<String> = Vec::new();
        for &r in derived {
            let t = inner_reference(p, r, existing)?;
            needs.extend(t.need.clone());
            lines.push(format!("end #derive ::> {};", t.text));
            refs.push(t.text);
        }
        let edits = insert_with_imports(p, existing, &lines, &needs, &Position::End, None)?;
        let idx = connection_index(p, target, existing);
        for (i, t) in refs.iter().enumerate() {
            written.push(WrittenRef {
                text: t.clone(),
                target: derived[i],
                scope: Box::new(move |ed: &Project| {
                    let tg = edited_counterpart(ed, p, target)?;
                    nth_connection(ed, tg, idx)
                }),
            });
        }
        let sidecar = derived
            .iter()
            .map(|_| SidecarChange::Create {
                owner: id_str(p, existing),
                kind: "end".into(),
                name: None,
            })
            .collect();
        let mut affected = vec![target, existing, original];
        affected.extend(derived.iter().copied());
        return finish(p, edits, describe_all(), &affected, sidecar, &written);
    }

    for &r in std::iter::once(&original).chain(derived.iter()) {
        let t = inner_reference(p, r, target)?;
        needs.extend(t.need);
        refs.push(t.text);
    }
    if let Some(pkg) = enclosing_package(p, target) {
        if !visible_from(p, target, "RequirementDerivation", "derivation") {
            needs.push(ImportNeed {
                pkg,
                text: DERIVATION_IMPORT.into(),
            });
        }
    }
    let mut decl_lines = vec![
        "#derivation connection {".to_string(),
        format!("{unit}end #original ::> {};", refs[0]),
    ];
    decl_lines.extend(
        refs[1..]
            .iter()
            .map(|x| format!("{unit}end #derive ::> {x};")),
    );
    decl_lines.push("}".into());
    let decl = decl_lines.join(eol);
    let edits = insert_with_imports(p, target, &[decl], &needs, &Position::End, None)?;
    let before =
        p.ws.members(target)
            .filter(|&m| p.el(m).kind == "connection")
            .count();
    let all: Vec<Eid> = std::iter::once(original)
        .chain(derived.iter().copied())
        .collect();
    for (i, &r) in all.iter().enumerate() {
        written.push(WrittenRef {
            text: refs[i].clone(),
            target: r,
            scope: Box::new(move |ed: &Project| {
                let tg = edited_counterpart(ed, p, target)?;
                nth_connection(ed, tg, before)
            }),
        });
    }
    let mut affected = vec![target];
    affected.extend(all.iter().copied());
    finish(
        p,
        edits,
        describe_all(),
        &affected,
        vec![SidecarChange::Create {
            owner: id_str(p, target),
            kind: "connection".into(),
            name: None,
        }],
        &written,
    )
}

/// Remove a derived requirement from a derivation connection (the whole connection when it is
/// the last one, or when `derived` is omitted). Removing one end of a hand-written form is
/// refused: its ends are required by the definition.
pub(super) fn plan_remove_derivation(
    p: &Project,
    connection: Eid,
    derived: Option<Eid>,
) -> PlanResult {
    let Some(d) = derivation_of(p, connection) else {
        return refuse(format!(
            "{} is not a derivation connection.",
            p.describe(connection)
        ));
    };
    let end = derived.and_then(|x| d.derived.iter().find(|e| e.target == Some(x)));
    if let (Some(x), None) = (derived, end) {
        return refuse(format!(
            "{} is not derived by this connection.",
            p.describe(x)
        ));
    }
    let (Some(x), Some(end)) = (derived, end) else {
        return delete_statement(p, connection, None, "Remove a derivation".into());
    };
    if d.derived.len() <= 1 {
        return delete_statement(p, connection, None, "Remove a derivation".into());
    }
    if d.form != DerivationForm::Hash {
        return refuse("This derivation is written by hand (metadata or a typed connection), so one derived requirement cannot be removed safely; remove the whole derivation or edit the text.");
    }
    delete_statement(
        p,
        end.end,
        None,
        format!("Remove {} from a derivation", p.describe(x)),
    )
}

// ---------------------------------------------------------------------------- document sections and paragraphs

/// Where an insertion goes so that it lands just above `r` (and above the comments attached to
/// it): after the member before those comments, or at the start. `skip` is a member being moved.
pub(super) enum PositionBefore {
    /// Already directly after `skip`.
    Same,
    After(Eid),
    Start,
}

pub(super) fn position_before(p: &Project, r: Eid, skip: Option<Eid>) -> Option<PositionBefore> {
    let owner = p.ws.owner(r)?;
    let sibs: Vec<Eid> = p.ws.members(owner).collect();
    let i = sibs.iter().position(|&m| m == r)?;
    if i > 0 && skip.is_some() && Some(sibs[i - 1]) == skip {
        return Some(PositionBefore::Same);
    }
    let doc = p.doc_of(r)?;
    let at = attached_start(doc, r.el as usize);
    let prev = sibs[..i]
        .iter()
        .rev()
        .find(|&&m| Some(m) != skip && p.el(m).span.end <= at);
    Some(match prev {
        Some(&m) => PositionBefore::After(m),
        None => PositionBefore::Start,
    })
}

/// Add a package that renders as a section, or (with `appendix`) as an appendix annotated
/// `@Appendix`, after a sibling or at the end.
pub(super) fn plan_add_section(
    p: &Project,
    parent: Eid,
    name: &str,
    appendix: bool,
    after: Option<Eid>,
    before: Option<Eid>,
) -> PlanResult {
    let doc = p.check_element(parent)?;
    let n = name.trim();
    if n.is_empty() || n.contains(['\r', '\n']) {
        return refuse("The heading must be a single line of text and not empty.");
    }
    if let Some(clash) = name_clash(p, Some(parent), &[Some(n)], None) {
        return refuse(clash);
    }
    let unit = detect_indent_unit(&doc.text);
    let eol = detect_eol(&doc.text);
    let mut needs: Vec<ImportNeed> = Vec::new();
    let mut decl = format!("package {};", quote_name(n));
    if appendix {
        decl = [
            format!("package {} {{", quote_name(n)),
            format!("{unit}@Appendix;"),
            "}".to_string(),
        ]
        .join(eol);
        if let Some(pkg) = enclosing_package(p, parent) {
            if !visible_from(p, parent, "DocumentAnnotations", "Appendix") {
                needs.push(ImportNeed {
                    pkg,
                    text: ANNOTATIONS_IMPORT.into(),
                });
            }
        }
    }
    if after.is_some() && before.is_some() {
        return refuse("Give either the section it goes after or the one it goes above, not both.");
    }
    let mut position = if after.is_some() {
        Position::After(String::new())
    } else {
        Position::End
    };
    let mut after_el = after.filter(|a| a.doc == parent.doc).map(|a| a.el as usize);
    if let Some(b) = before {
        let pb = if p.ws.owner(b) == Some(parent) {
            position_before(p, b, None)
        } else {
            None
        };
        match pb {
            None | Some(PositionBefore::Same) => {
                return refuse("The section the new one should go above is no longer in that parent; nothing was changed.");
            }
            Some(PositionBefore::Start) => position = Position::Start,
            Some(PositionBefore::After(m)) => {
                position = Position::After(String::new());
                after_el = Some(m.el as usize);
            }
        }
    }
    let edits = insert_with_imports(p, parent, &[decl], &needs, &position, after_el)?;
    finish(
        p,
        edits,
        format!(
            "Add {} {n} to {}",
            if appendix { "appendix" } else { "section" },
            p.describe(parent)
        ),
        &[parent],
        vec![SidecarChange::Create {
            owner: id_str(p, parent),
            kind: "package".into(),
            name: Some(n.to_string()),
        }],
        &[],
    )
}

/// Add a paragraph: a `doc` when the package has none (documentation comes first), else a `comment`.
pub(super) fn plan_add_paragraph(
    p: &Project,
    pkg: Eid,
    body: &str,
    after: Option<Eid>,
) -> PlanResult {
    let doc = p.check_element(pkg)?;
    let clean = trim_blank_lines(body);
    if clean.trim().is_empty() {
        return refuse("The paragraph is empty.");
    }
    let members: Vec<Eid> = p.ws.members(pkg).collect();
    let has_doc = members.iter().any(|&m| p.el(m).kind == "doc");
    let eol = detect_eol(&doc.text);
    let kw = if has_doc { "comment" } else { "doc" };
    let decl = new_comment_decl(kw, &escape_terminator(&clean), eol, "");
    let last = after.or_else(|| {
        if has_doc {
            members
                .iter()
                .rev()
                .copied()
                .find(|&m| matches!(p.el(m).kind.as_str(), "doc" | "comment"))
        } else {
            members
                .iter()
                .rev()
                .copied()
                .find(|&m| p.el(m).kind == "import")
        }
    });
    let (position, after_el) = match last {
        Some(l) => (
            Position::After(String::new()),
            (l.doc == pkg.doc).then_some(l.el as usize),
        ),
        None => (Position::Start, None),
    };
    let edits = insert_with_imports(p, pkg, &[decl], &[], &position, after_el)?;
    let mut plan = p.finish(
        edits,
        &[pkg],
        format!("Add a paragraph to {}", p.describe(pkg)),
    )?;
    plan.sidecar.push(SidecarChange::Create {
        owner: id_str(p, pkg),
        kind: kw.into(),
        name: None,
    });
    Ok(plan)
}

// ---------------------------------------------------------------------------- dispatch

/// Plan the tagging, requirement-part and requirements-editor operations.
pub(super) fn dispatch(p: &Project, op: &Op) -> PlanResult {
    let by_id = |id: &str| {
        p.eid_of_id(id).ok_or_else(|| Refused {
            refused: format!("No element has the ID {id}; refresh and try again."),
        })
    };
    let opt = |id: &Option<String>| id.as_deref().map(by_id).transpose();
    match op {
        Op::AddMetadata { id, specs } => tagging::plan_add_metadata(p, by_id(id)?, specs, &[]),
        Op::WithMetadata {
            base,
            owner,
            keyword,
            specs,
        } => {
            let planned = p.plan(base)?;
            tagging::plan_with_metadata(p, by_id(owner)?, planned, keyword, specs)
        }
        Op::RemoveMetadata { id, names } => tagging::plan_remove_metadata(p, by_id(id)?, names),
        Op::SetValue { id, value } => tagging::plan_set_value(p, by_id(id)?, value.as_ref()),
        Op::AddRequirementConstraint {
            id,
            which,
            name,
            expression,
        } => requirement_parts::plan_add_requirement_constraint(
            p,
            by_id(id)?,
            which,
            name.as_deref(),
            expression.as_deref(),
        ),
        Op::AddStakeholder {
            id,
            part_usage,
            name,
        } => requirement_parts::plan_add_stakeholder(
            p,
            by_id(id)?,
            by_id(part_usage)?,
            name.as_deref(),
        ),
        Op::AddFramedConcern { id, name, concern } => requirement_parts::plan_add_framed_concern(
            p,
            by_id(id)?,
            name.as_deref(),
            opt(concern)?,
        ),
        Op::Verify {
            requirement,
            to,
            create,
            owner,
        } => {
            let to = match (to, create) {
                (Some(t), _) => VerifyTo::Case(by_id(t)?),
                (None, Some(name)) => VerifyTo::Create {
                    name: name.clone(),
                    owner: opt(owner)?,
                },
                _ => return refuse("Give the verification case or the name of a new one."),
            };
            plan_verify(p, by_id(requirement)?, &to)
        }
        Op::RemoveVerify { id } => plan_remove_verify(p, by_id(id)?),
        Op::RemoveSatisfy { id } => plan_remove_satisfy(p, by_id(id)?),
        Op::Derivation {
            original,
            derived,
            owner,
        } => {
            let ds = derived
                .iter()
                .map(|d| by_id(d))
                .collect::<Result<Vec<_>, _>>()?;
            plan_derivation(p, by_id(original)?, &ds, opt(owner)?)
        }
        Op::RemoveDerivation { id, derived } => {
            plan_remove_derivation(p, by_id(id)?, opt(derived)?)
        }
        Op::AddSection {
            parent,
            name,
            appendix,
            after,
            before,
        } => plan_add_section(
            p,
            by_id(parent)?,
            name,
            appendix.unwrap_or(false),
            opt(after)?,
            opt(before)?,
        ),
        Op::AddParagraph { id, body, after } => {
            plan_add_paragraph(p, by_id(id)?, body, opt(after)?)
        }
        _ => unreachable!("not a requirements operation"),
    }
}
