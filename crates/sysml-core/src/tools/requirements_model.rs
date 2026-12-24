//! The requirements model of the agent tools: ports of `src/requirements/relations.ts`,
//! `queries.ts`, `document-model.ts`, `document-markdown.ts` and `matrix.ts` (with
//! `matrix-shape.ts`). The projections are computed from the [`Project`], never stored.

use super::planning_values::{
    artifacts_of, effective_status, own_attribute_values, planned, shown_status, ArtifactInfo,
    PlanIndex, Planned,
};
use crate::edit::{unescape_terminator, Doc, Project};
use crate::model_api::documentation;
use crate::resolve::Resolver;
use crate::workspace::Eid;
use serde_json::{json, Value};
use std::collections::{HashMap, HashSet};

// ---- small text helpers (the regular expressions of the TypeScript code) ----------------

fn is_word(c: char) -> bool {
    c.is_ascii_alphanumeric() || c == '_'
}

/// `s` starts with the whole word `w`: the rest after it.
fn word<'a>(s: &'a str, w: &str) -> Option<&'a str> {
    let rest = s.strip_prefix(w)?;
    (!rest.chars().next().is_some_and(is_word)).then_some(rest)
}

/// A name `[A-Za-z_]\w*` at the start.
pub(super) fn ident(s: &str) -> Option<(&str, &str)> {
    let first = s.chars().next()?;
    if !(first.is_ascii_alphabetic() || first == '_') {
        return None;
    }
    let end = s.find(|c: char| !is_word(c)).unwrap_or(s.len());
    Some((&s[..end], &s[end..]))
}

// ---- the model view -------------------------------------------------------------------------

pub(super) struct Cx<'a> {
    pub p: &'a Project,
    pub r: Resolver<'a>,
    docs: HashMap<u32, &'a Doc>,
}

impl<'a> Cx<'a> {
    pub fn new(p: &'a Project) -> Cx<'a> {
        Cx {
            p,
            r: Resolver::new(&p.ws),
            docs: p.docs.iter().map(|d| (d.slot, d)).collect(),
        }
    }

    pub fn el(&self, e: Eid) -> &crate::model::Element {
        self.p.ws.el(e)
    }

    pub fn members(&self, e: Eid) -> Vec<Eid> {
        self.p.ws.members(e).collect()
    }

    pub fn owner(&self, e: Eid) -> Option<Eid> {
        self.p.ws.owner(e)
    }

    pub fn text(&self, e: Eid) -> &str {
        let el = self.el(e);
        self.docs
            .get(&e.doc)
            .and_then(|d| d.text.get(el.span.start..el.span.end))
            .unwrap_or("")
    }

    pub fn qn(&self, e: Eid) -> Option<&str> {
        self.el(e).qualified_name.as_deref()
    }

    pub fn resolve(&self, name: &str, from: Eid) -> Option<Eid> {
        self.r.resolve(name, from)
    }

    pub fn documentation(&self, e: Eid) -> Option<String> {
        let d = self.docs.get(&e.doc)?;
        documentation(&d.tree, &d.text, e.el as usize)
    }

    pub fn is_req(&self, e: Eid) -> bool {
        matches!(self.el(e).kind.as_str(), "requirement" | "requirement def")
    }

    pub fn is_pkg(&self, e: Eid) -> bool {
        matches!(self.el(e).kind.as_str(), "package" | "library package")
    }

    fn is_read_only(&self, doc: u32) -> bool {
        self.p.ws.is_library_doc(doc)
    }

    /// The roots of the loaded, non-library documents in order.
    pub(super) fn roots(&self) -> Vec<Eid> {
        self.p
            .docs
            .iter()
            .filter(|d| !self.is_read_only(d.slot))
            .flat_map(|d| self.p.ws.doc_roots(d.slot).collect::<Vec<_>>())
            .collect()
    }

    pub(super) fn walk(&self, e: Eid, f: &mut dyn FnMut(Eid)) {
        f(e);
        for m in self.members(e) {
            self.walk(m, f);
        }
    }

    pub(super) fn walk_all(&self, f: &mut dyn FnMut(Eid)) {
        for r in self.roots() {
            self.walk(r, f);
        }
    }
}

// ---- relations.ts -------------------------------------------------------------------------

fn is_verify_statement(k: &str) -> bool {
    k == "verify" || k == "verify requirement"
}

fn verified_requirement(cx: &Cx, e: Eid) -> Option<Eid> {
    let el = cx.el(e);
    let r = if el.kind == "verify requirement" {
        el.type_names.first()
    } else {
        el.ends.first()
    }?;
    cx.resolve(r, cx.owner(e)?)
}

/// `^(?:assert\s+)?not\b`
fn is_negated_satisfy(cx: &Cx, e: Eid) -> bool {
    let t = cx.text(e);
    let t = match word(t, "assert") {
        Some(rest) if rest.starts_with(char::is_whitespace) => rest.trim_start(),
        _ => t,
    };
    word(t, "not").is_some()
}

struct SatisfyParts {
    requirement: Option<Eid>,
    by: String,
    by_element: Option<Eid>,
}

fn satisfy_parts(cx: &Cx, e: Eid) -> Option<SatisfyParts> {
    let el = cx.el(e);
    let owner = cx.owner(e)?;
    if el.kind != "satisfy" {
        return None;
    }
    let nested = !el.type_names.is_empty();
    let req_ref = if nested {
        el.type_names.first()
    } else {
        el.ends.first()
    }?;
    let by_ref = if nested {
        el.ends.first()
    } else {
        el.ends.get(1)
    };
    let requirement = cx.resolve(req_ref, owner);
    let Some(by_ref) = by_ref else {
        let o = cx.el(owner);
        return Some(SatisfyParts {
            requirement,
            by: o
                .qualified_name
                .clone()
                .or_else(|| o.name.clone())
                .unwrap_or_default(),
            by_element: Some(owner),
        });
    };
    Some(SatisfyParts {
        requirement,
        by: by_ref.clone(),
        by_element: cx.resolve(by_ref, owner),
    })
}

#[derive(Clone, Copy, PartialEq, Eq)]
enum Form {
    Hash,
    Metadata,
    Typed,
}

fn is_derivation_type(cx: &Cx, e: Eid, name: &str, depth: usize) -> bool {
    let from = if depth == 0 {
        cx.owner(e).unwrap_or(e)
    } else {
        e
    };
    let Some(def) = cx.resolve(name, from) else {
        let n: String = name.split_whitespace().collect();
        return matches!(
            n.as_str(),
            "Derivation"
                | "RequirementDerivation::Derivation"
                | "DerivationConnections::Derivation"
        );
    };
    if cx.qn(def) == Some("DerivationConnections::Derivation") {
        return true;
    }
    if depth >= 6 {
        return false;
    }
    let d = cx.el(def);
    d.type_names
        .iter()
        .chain(&d.specializes)
        .any(|n| is_derivation_type(cx, def, n, depth + 1))
}

/// `^(?:@|metadata\b)\s*(?:RequirementDerivation\s*::\s*)?DerivationMetadata\b`
fn is_derivation_metadata(t: &str) -> bool {
    let rest = if let Some(r) = t.strip_prefix('@') {
        r
    } else if let Some(r) = word(t, "metadata") {
        r
    } else {
        return false;
    };
    let mut rest = rest.trim_start();
    if let Some(r) = rest.strip_prefix("RequirementDerivation") {
        let r = r.trim_start();
        if let Some(r) = r.strip_prefix("::") {
            rest = r.trim_start();
        }
    }
    word(rest, "DerivationMetadata").is_some()
}

fn derivation_form(cx: &Cx, e: Eid) -> Option<Form> {
    let el = cx.el(e);
    if el.kind != "connection" {
        return None;
    }
    let t = cx.text(e);
    if t.strip_prefix('#')
        .is_some_and(|r| word(r.trim_start(), "derivation").is_some())
    {
        return Some(Form::Hash);
    }
    if cx
        .members(e)
        .iter()
        .any(|&m| cx.el(m).kind == "metadata" && is_derivation_metadata(cx.text(m)))
    {
        return Some(Form::Metadata);
    }
    if el
        .type_names
        .iter()
        .chain(&el.specializes)
        .any(|n| is_derivation_type(cx, e, n, 0))
    {
        return Some(Form::Typed);
    }
    None
}

#[derive(PartialEq, Clone, Copy)]
enum Role {
    Original,
    Derived,
}

/// `^end\s+#?\s*<w>\b`
fn end_role_word(t: &str, w: &str) -> bool {
    let Some(rest) = t.strip_prefix("end") else {
        return false;
    };
    if !rest.starts_with(char::is_whitespace) {
        return false;
    }
    let rest = rest.trim_start();
    let rest = rest.strip_prefix('#').unwrap_or(rest).trim_start();
    word(rest, w).is_some()
}

/// `#\s*<w>\b` anywhere.
fn has_hash_word(t: &str, w: &str) -> bool {
    t.match_indices('#')
        .any(|(i, _)| word(t[i + 1..].trim_start(), w).is_some())
}

fn role_of(cx: &Cx, conn: Eid, end: Eid) -> Option<Role> {
    let t = cx.text(end);
    if end_role_word(t, "original") {
        return Some(Role::Original);
    }
    if end_role_word(t, "derive") {
        return Some(Role::Derived);
    }
    let el = cx.el(end);
    let name = el.name.clone().or_else(|| {
        // `^end\s+('(?:[^']|\\.)*'|[A-Za-z_]\w*)\s*(?:::>|:|;)`
        let rest = t.strip_prefix("end")?;
        if !rest.starts_with(char::is_whitespace) {
            return None;
        }
        let rest = rest.trim_start();
        let (n, after) = if let Some(q) = rest.strip_prefix('\'') {
            let mut chars = q.char_indices();
            let mut close = None;
            while let Some((i, c)) = chars.next() {
                if c == '\\' {
                    chars.next();
                } else if c == '\'' {
                    close = Some(i);
                    break;
                }
            }
            let i = close?;
            (q[..i].to_string(), &q[i + 1..])
        } else {
            let (n, after) = ident(rest)?;
            (n.to_string(), after)
        };
        let after = after.trim_start();
        (after.starts_with("::>") || after.starts_with(':') || after.starts_with(';')).then_some(n)
    })?;
    for ty in &cx.el(conn).type_names {
        let Some(def) = cx.resolve(ty, conn) else {
            continue;
        };
        let Some(m) = cx
            .members(def)
            .into_iter()
            .find(|&x| cx.el(x).name.as_deref() == Some(name.as_str()))
        else {
            continue;
        };
        let mt = cx.text(m);
        if has_hash_word(mt, "original") {
            return Some(Role::Original);
        }
        if has_hash_word(mt, "derive") {
            return Some(Role::Derived);
        }
    }
    None
}

struct DerivationEnd {
    reference: String,
    target: Option<Eid>,
}

struct Derivation {
    form: Form,
    original: Option<DerivationEnd>,
    derived: Vec<DerivationEnd>,
}

fn derivation_of(cx: &Cx, conn: Eid) -> Option<Derivation> {
    let form = derivation_form(cx, conn)?;
    let mut out = Derivation {
        form,
        original: None,
        derived: Vec::new(),
    };
    let scope = cx.owner(conn).unwrap_or(conn);
    for end in cx.members(conn) {
        let el = cx.el(end);
        if !(el.kind == "extended" || el.kind == "end") || el.references.is_empty() {
            continue;
        }
        let Some(role) = role_of(cx, conn, end) else {
            continue;
        };
        let reference = el.references[0].clone();
        let target = cx.resolve(&reference, scope);
        let d = DerivationEnd { reference, target };
        if role == Role::Original {
            out.original = Some(d);
        } else {
            out.derived.push(d);
        }
    }
    Some(out)
}

fn verification_case_of(cx: &Cx, e: Eid) -> Option<Eid> {
    let mut o = cx.owner(e);
    while let Some(x) = o {
        if matches!(cx.el(x).kind.as_str(), "verification" | "verification def") {
            return Some(x);
        }
        o = cx.owner(x);
    }
    None
}

// ---- queries.ts -----------------------------------------------------------------------------

struct SatisfyRel {
    statement: Eid,
    by: String,
    by_element: Option<Eid>,
    negated: bool,
}
struct VerifyRel {
    statement: Eid,
    verifier: Eid,
}
struct DerivationRel {
    other: Option<Eid>,
    other_ref: String,
}

#[derive(Default)]
pub(super) struct Relations {
    pub(super) plan: PlanIndex,
    satisfy: HashMap<Eid, Vec<SatisfyRel>>,
    verify: HashMap<Eid, Vec<VerifyRel>>,
    derived_from: HashMap<Eid, Vec<DerivationRel>>,
    derives: HashMap<Eid, Vec<DerivationRel>>,
}

pub(super) fn build_relations(cx: &Cx) -> Relations {
    let mut rel = Relations {
        plan: PlanIndex::new(cx),
        ..Relations::default()
    };
    let mut all: Vec<Eid> = Vec::new();
    cx.walk_all(&mut |e| all.push(e));
    for &e in &all {
        let kind = cx.el(e).kind.as_str();
        if kind == "satisfy" {
            if let Some(p) = satisfy_parts(cx, e) {
                if let Some(req) = p.requirement.filter(|&r| cx.is_req(r)) {
                    rel.satisfy.entry(req).or_default().push(SatisfyRel {
                        statement: e,
                        by: p.by,
                        by_element: p.by_element,
                        negated: is_negated_satisfy(cx, e),
                    });
                }
            }
        } else if is_verify_statement(kind) {
            let r = verified_requirement(cx, e);
            let v = verification_case_of(cx, e);
            if let (Some(r), Some(v)) = (r, v) {
                if cx.is_req(r) {
                    rel.verify.entry(r).or_default().push(VerifyRel {
                        statement: e,
                        verifier: v,
                    });
                }
            }
        }
    }
    for &e in &all {
        let Some(d) = derivation_of(cx, e) else {
            continue;
        };
        let o = d.original.as_ref().and_then(|o| o.target);
        let _ = d.form;
        for x in &d.derived {
            if let Some(t) = x.target.filter(|&t| cx.is_req(t)) {
                rel.derived_from.entry(t).or_default().push(DerivationRel {
                    other: o,
                    other_ref: d
                        .original
                        .as_ref()
                        .map(|o| o.reference.clone())
                        .unwrap_or_default(),
                });
            }
            if let Some(o) = o.filter(|&o| cx.is_req(o)) {
                rel.derives.entry(o).or_default().push(DerivationRel {
                    other: x.target,
                    other_ref: x.reference.clone(),
                });
            }
        }
    }
    rel
}

struct RequirementInfo {
    kind: String,
    qualified_name: String,
    short_name: Option<String>,
    name: Option<String>,
    text: String,
    satisfied_by: Vec<(String, Option<Eid>)>,
    verified_by: Vec<Eid>,
    derived_from: Vec<(Option<Eid>, String)>,
    derives: Vec<(Option<Eid>, String)>,
}

fn describe_requirement(cx: &Cx, e: Eid, rel: &Relations) -> RequirementInfo {
    let el = cx.el(e);
    RequirementInfo {
        kind: el.kind.clone(),
        qualified_name: el
            .qualified_name
            .clone()
            .or_else(|| el.name.clone())
            .unwrap_or_default(),
        short_name: el.short_name.clone(),
        name: el.name.clone(),
        text: unescape_terminator(&cx.documentation(e).unwrap_or_default()),
        satisfied_by: rel
            .satisfy
            .get(&e)
            .map(|v| {
                v.iter()
                    .filter(|s| !s.negated)
                    .map(|s| (s.by.clone(), s.by_element))
                    .collect()
            })
            .unwrap_or_default(),
        verified_by: rel
            .verify
            .get(&e)
            .map(|v| v.iter().map(|x| x.verifier).collect())
            .unwrap_or_default(),
        derived_from: rel
            .derived_from
            .get(&e)
            .map(|v| v.iter().map(|d| (d.other, d.other_ref.clone())).collect())
            .unwrap_or_default(),
        derives: rel
            .derives
            .get(&e)
            .map(|v| v.iter().map(|d| (d.other, d.other_ref.clone())).collect())
            .unwrap_or_default(),
    }
}

// ---- document-model.ts ----------------------------------------------------------------------

struct Annotation {
    name: String,
    values: Vec<(String, String)>,
}

pub(super) fn unquote_string(s: &str) -> String {
    let mut out = String::new();
    let mut it = s.chars();
    while let Some(c) = it.next() {
        if c == '\\' {
            match it.next() {
                Some('n') => out.push('\n'),
                Some(x) => out.push(x),
                None => out.push('\\'),
            }
        } else {
            out.push(c);
        }
    }
    out
}

/// `([A-Za-z_]\w*)\s*=\s*"((?:[^"\\]|\\.)*)"` over `src`, every match.
fn string_values(src: &str) -> Vec<(String, String)> {
    let mut out = Vec::new();
    let mut i = 0;
    while i < src.len() {
        let rest = &src[i..];
        let Some(c) = rest.chars().next() else { break };
        if c.is_ascii_alphabetic() || c == '_' {
            if let Some((name, after)) = ident(rest) {
                let a = after.trim_start();
                if let Some(a) = a.strip_prefix('=') {
                    let a = a.trim_start();
                    if let Some(body) = a.strip_prefix('"') {
                        let mut it = body.char_indices();
                        let mut close = None;
                        while let Some((j, ch)) = it.next() {
                            if ch == '\\' {
                                it.next();
                            } else if ch == '"' {
                                close = Some(j);
                                break;
                            }
                        }
                        if let Some(j) = close {
                            out.push((name.to_string(), unquote_string(&body[..j])));
                            let consumed = src.len() - body[j + 1..].len();
                            i = consumed;
                            continue;
                        }
                    }
                }
            }
        }
        i += c.len_utf8();
    }
    out
}

fn annotations_of(cx: &Cx, pkg: Eid) -> Vec<Annotation> {
    let mut out = Vec::new();
    for m in cx.members(pkg) {
        if cx.el(m).kind != "metadata" {
            continue;
        }
        let src = cx.text(m);
        // `^@\s*([A-Za-z_]\w*(?:\s*::\s*[A-Za-z_]\w*)*)`
        let Some(rest) = src.strip_prefix('@') else {
            continue;
        };
        let Some((first, mut after)) = ident(rest.trim_start()) else {
            continue;
        };
        let mut name = first.to_string();
        loop {
            let a = after.trim_start();
            let Some(a) = a.strip_prefix("::") else { break };
            let Some((seg, next)) = ident(a.trim_start()) else {
                break;
            };
            name = seg.to_string();
            after = next;
        }
        out.push(Annotation {
            name,
            values: string_values(src),
        });
    }
    out
}

fn is_appendix(cx: &Cx, pkg: Eid) -> bool {
    annotations_of(cx, pkg).iter().any(|a| a.name == "Appendix")
}

fn letter(i: usize) -> String {
    let mut s = String::new();
    let mut n = i as i64;
    while n >= 0 {
        s.insert(0, (b'A' + (n % 26) as u8) as char);
        n = n / 26 - 1;
    }
    s
}

/// Numbers in source order, one counter over sections (packages) and requirements; the
/// appendices of the root are lettered.
fn numbered(cx: &Cx, members: &[Eid], prefix: &str, root: bool) -> HashMap<Eid, String> {
    let mut nums = HashMap::new();
    let (mut n, mut app) = (0, 0);
    for &m in members {
        if root && cx.is_pkg(m) && is_appendix(cx, m) {
            nums.insert(m, letter(app));
            app += 1;
        } else if cx.is_req(m) || cx.is_pkg(m) {
            n += 1;
            nums.insert(
                m,
                if prefix.is_empty() {
                    n.to_string()
                } else {
                    format!("{prefix}.{n}")
                },
            );
        }
    }
    nums
}

/// A verification case that stands inside a requirement (D274): shown below it, not under
/// "Verified by".
struct Scenario {
    qualified_name: String,
    id: Option<String>,
    name: Option<String>,
    text: String,
    methods: Vec<&'static str>,
    /// `path` and `symbol` of the `@CodeRef` the case names (read as text; the core does not know
    /// the physical library).
    test: Option<(String, Option<String>)>,
    /// The word shown for its status: only when it differs from its requirement's (D260).
    status: Option<String>,
    /// Its own reasons.
    planned: Planned,
}

fn scenarios_of(cx: &Cx, req: Eid, plan: &PlanIndex) -> Vec<Scenario> {
    let of_req = effective_status(cx, plan, req);
    cx.members(req)
        .into_iter()
        .filter(|&m| cx.el(m).kind == "verification")
        .map(|m| {
            let el = cx.el(m);
            let test = cx
                .members(m)
                .into_iter()
                .filter(|&x| cx.el(x).kind == "metadata")
                .find_map(|x| {
                    let t = cx.text(x);
                    crate::alloc_record::code_ref_field(t, "path")
                        .map(|p| (p, crate::alloc_record::code_ref_field(t, "symbol")))
                });
            Scenario {
                qualified_name: el
                    .qualified_name
                    .clone()
                    .or_else(|| el.name.clone())
                    .unwrap_or_default(),
                id: el.short_name.clone(),
                name: el.name.clone(),
                text: unescape_terminator(&cx.documentation(m).unwrap_or_default()),
                methods: verification_methods_of(cx, m),
                test,
                status: shown_status(
                    effective_status(cx, plan, m).as_deref(),
                    of_req.as_deref(),
                    false,
                ),
                planned: planned(cx, plan, m),
            }
        })
        .collect()
}

struct Item {
    info: RequirementInfo,
    /// The word shown for its status, its own or the nearest owner's (as in the matrix).
    status: Option<String>,
    planned: Planned,
    /// The values that it gives itself to the attributes its types declare, in column order.
    attributes: Vec<(String, String)>,
    artifacts: Vec<ArtifactInfo>,
    scenarios: Vec<Scenario>,
    number: String,
    children: Vec<Item>,
    satisfied_by: Vec<String>,
    verified_by: Vec<String>,
    derived_from: Vec<String>,
    derives: Vec<String>,
}

enum Block {
    Paragraph(String),
    Item(Box<Item>),
    Elements(Vec<(String, String)>),
}

struct Section {
    qualified_name: String,
    heading: String,
    level: usize,
    number: String,
    appendix: bool,
    blocks: Vec<Block>,
    children: Vec<Section>,
}

fn label(cx: &Cx, e: Option<Eid>, fallback: &str) -> String {
    match e {
        Some(e) => {
            let el = cx.el(e);
            let l = [el.short_name.as_deref(), el.name.as_deref()]
                .iter()
                .flatten()
                .filter(|s| !s.is_empty())
                .copied()
                .collect::<Vec<_>>()
                .join(" ");
            if l.is_empty() {
                fallback.to_string()
            } else {
                l
            }
        }
        None => fallback.to_string(),
    }
}

fn items_of(cx: &Cx, owner: Eid, rel: &Relations, nums: &HashMap<Eid, String>) -> Vec<Item> {
    let mut out = Vec::new();
    for m in cx.members(owner) {
        if !cx.is_req(m) {
            continue;
        }
        let info = describe_requirement(cx, m, rel);
        let number = nums.get(&m).cloned().unwrap_or_default();
        let sub = numbered(cx, &cx.members(m), &number, false);
        let chain = requirement_chain(cx, m);
        let own = own_attribute_values(cx, m);
        out.push(Item {
            status: shown_status(
                effective_status(cx, &rel.plan, m).as_deref(),
                cx.owner(m)
                    .and_then(|o| effective_status(cx, &rel.plan, o))
                    .as_deref(),
                true,
            ),
            planned: planned(cx, &rel.plan, m),
            attributes: declared_attributes(cx, &chain, m)
                .into_iter()
                .filter_map(|a| own.iter().find(|(k, _)| *k == a).cloned())
                .collect(),
            artifacts: artifacts_of(cx, &rel.plan, m),
            children: items_of(cx, m, rel, &sub),
            number,
            satisfied_by: info
                .satisfied_by
                .iter()
                .map(|(by, el)| label(cx, *el, by))
                .collect(),
            scenarios: scenarios_of(cx, m, &rel.plan),
            verified_by: info
                .verified_by
                .iter()
                // A case inside the requirement is shown as a scenario, not named again.
                .filter(|v| cx.owner(**v) != Some(m))
                .map(|v| {
                    cx.el(*v)
                        .name
                        .clone()
                        .unwrap_or_else(|| "verification".into())
                })
                .collect(),
            derived_from: info
                .derived_from
                .iter()
                .map(|(o, r)| label(cx, *o, r))
                .collect(),
            derives: info.derives.iter().map(|(o, r)| label(cx, *o, r)).collect(),
            info,
        });
    }
    out
}

const EXCLUDED_FROM_LISTING: [&str; 7] = [
    "import", "expose", "metadata", "comment", "doc", "satisfy", "verify",
];

fn blocks_of(cx: &Cx, pkg: Eid, rel: &Relations, nums: &HashMap<Eid, String>) -> Vec<Block> {
    let mut blocks = Vec::new();
    let mut listing: Vec<(String, String)> = Vec::new();
    let mut queue: Option<std::collections::VecDeque<Item>> = None;
    for m in cx.members(pkg) {
        let el = cx.el(m);
        if el.kind == "doc" || el.kind == "comment" {
            blocks.push(Block::Paragraph(unescape_terminator(
                &cx.documentation(m).unwrap_or_default(),
            )));
        } else if cx.is_req(m) {
            let q = queue.get_or_insert_with(|| items_of(cx, pkg, rel, nums).into());
            if let Some(item) = q.pop_front() {
                blocks.push(Block::Item(Box::new(item)));
            }
        } else if cx.is_pkg(m)
            || EXCLUDED_FROM_LISTING.contains(&el.kind.as_str())
            || derivation_of(cx, m).is_some()
        {
            continue;
        } else {
            listing.push((
                el.kind.clone(),
                el.name
                    .clone()
                    .or_else(|| el.short_name.clone())
                    .unwrap_or_else(|| "(unnamed)".into()),
            ));
        }
    }
    if !listing.is_empty() {
        blocks.push(Block::Elements(listing));
    }
    blocks
}

fn section_of(
    cx: &Cx,
    pkg: Eid,
    level: usize,
    number: &str,
    appendix: bool,
    rel: &Relations,
) -> Section {
    let members = cx.members(pkg);
    let nums = numbered(cx, &members, number, false);
    let el = cx.el(pkg);
    Section {
        qualified_name: el
            .qualified_name
            .clone()
            .or_else(|| el.name.clone())
            .unwrap_or_default(),
        heading: el
            .name
            .clone()
            .or_else(|| el.short_name.clone())
            .unwrap_or_else(|| "(unnamed)".into()),
        level,
        number: number.to_string(),
        appendix,
        blocks: blocks_of(cx, pkg, rel, &nums),
        children: members
            .iter()
            .filter(|&&m| cx.is_pkg(m))
            .map(|&c| section_of(cx, c, level + 1, &nums[&c], appendix, rel))
            .collect(),
    }
}

fn section_label(s: &Section) -> String {
    if s.appendix && !s.number.contains('.') {
        format!("Appendix {} {}", s.number, s.heading)
    } else {
        format!("{} {}", s.number, s.heading)
    }
}

// ---- document-markdown.ts -------------------------------------------------------------------

const DOCUMENT_CHAR_CAP: usize = 60000;

fn safe(s: &str) -> String {
    s.replace("<!--", "&lt;!--").replace("-->", "--&gt;")
}
fn marker(qn: &str) -> String {
    if qn.is_empty() {
        return String::new();
    }
    format!("<!-- qn: {} -->", safe(qn))
}
fn one_line(s: &str) -> String {
    safe(s.split_whitespace().collect::<Vec<_>>().join(" ").trim())
}

fn block_lines(b: &Block, out: &mut Vec<String>) {
    match b {
        Block::Paragraph(t) => {
            out.push(safe(t));
            out.push(String::new());
        }
        Block::Elements(items) => {
            out.push(format!(
                "Model elements: {}",
                items
                    .iter()
                    .map(|(k, n)| format!("{k} {}", one_line(n)))
                    .collect::<Vec<_>>()
                    .join(", ")
            ));
            out.push(String::new());
        }
        Block::Item(it) => item_lines(it, out),
    }
}

/// A scenario as a list entry: number and name, text, method and test.
fn scenario_lines(sc: &Scenario, out: &mut Vec<String>) {
    let head = [sc.id.as_deref(), sc.name.as_deref()]
        .iter()
        .flatten()
        .copied()
        .collect::<Vec<_>>()
        .join(" ");
    let head = if head.is_empty() {
        "(unnamed scenario)".to_string()
    } else {
        head
    };
    out.push(format!(
        "- **{}**{} {}",
        one_line(&head),
        sc.status
            .as_ref()
            .map_or(String::new(), |s| format!(" ({})", one_line(s))),
        marker(&sc.qualified_name)
    ));
    for l in safe(&sc.text).lines().filter(|l| !l.trim().is_empty()) {
        out.push(format!("  {}", l.trim()));
    }
    for (label, texts) in [
        ("Rationale", &sc.planned.rationale),
        ("Issue", &sc.planned.issue),
    ] {
        for t in texts {
            out.push(format!("  {label}: {}", one_line(t)));
        }
    }
    let method = if sc.methods.is_empty() {
        "none".to_string()
    } else {
        sc.methods.join(", ")
    };
    let mut ev = format!("  Method: {method}");
    if let Some((path, symbol)) = &sc.test {
        ev.push_str(&format!("; test: {}", one_line(path)));
        if let Some(s) = symbol {
            ev.push_str(&format!(" {}", one_line(s)));
        }
    }
    out.push(ev);
}

/// A requirement, then the requirements it owns, depth first; the number carries the nesting.
fn item_lines(it: &Item, out: &mut Vec<String>) {
    {
        {
            let i = &it.info;
            let head_name = [i.short_name.as_deref(), i.name.as_deref()]
                .iter()
                .flatten()
                .copied()
                .collect::<Vec<_>>()
                .join(" ");
            let head_name = if head_name.is_empty() {
                "(unnamed requirement)".to_string()
            } else {
                head_name
            };
            out.push(
                format!(
                    "{}**{}** ({}{}) {}",
                    if it.number.is_empty() {
                        String::new()
                    } else {
                        format!("{} ", it.number)
                    },
                    one_line(&head_name),
                    i.kind,
                    it.status
                        .as_ref()
                        .map_or(String::new(), |s| format!(", {}", one_line(s))),
                    marker(&i.qualified_name)
                )
                .trim_end()
                .to_string(),
            );
            out.push(String::new());
            if !i.text.is_empty() {
                out.push(safe(&i.text));
                out.push(String::new());
            }
            let reasons: Vec<String> = it
                .planned
                .rationale
                .iter()
                .map(|t| format!("- Rationale: {}", one_line(t)))
                .chain(
                    it.planned
                        .issue
                        .iter()
                        .map(|t| format!("- Issue: {}", one_line(t))),
                )
                .chain(
                    it.attributes
                        .iter()
                        .map(|(k, v)| format!("- {}: {}", one_line(k), one_line(v))),
                )
                .collect();
            let rel = [
                ("Satisfied by", &it.satisfied_by),
                ("Verified by", &it.verified_by),
                ("Derived from", &it.derived_from),
                ("Derives", &it.derives),
            ];
            out.extend(reasons.iter().cloned());
            for (l, names) in &rel {
                if !names.is_empty() {
                    out.push(format!(
                        "- {l}: {}",
                        names
                            .iter()
                            .map(|n| one_line(n))
                            .collect::<Vec<_>>()
                            .join(", ")
                    ));
                }
            }
            if !reasons.is_empty() || rel.iter().any(|(_, n)| !n.is_empty()) {
                out.push(String::new());
            }
            if !it.artifacts.is_empty() {
                out.push("Artifacts:".into());
                out.push(String::new());
                for a in &it.artifacts {
                    let status = a
                        .status
                        .as_ref()
                        .and_then(|s| shown_status(Some(s), None, true))
                        .map_or(String::new(), |s| format!(", {}", one_line(&s)));
                    out.push(format!(
                        "- **{}** ({}{}) {} {}",
                        one_line(&a.name),
                        one_line(&a.role),
                        status,
                        one_line(&a.path),
                        marker(&a.qualified_name)
                    ));
                }
                out.push(String::new());
            }
            if !it.scenarios.is_empty() {
                out.push("Scenarios:".into());
                out.push(String::new());
                for sc in &it.scenarios {
                    scenario_lines(sc, out);
                }
                out.push(String::new());
            }
            for c in &it.children {
                item_lines(c, out);
            }
        }
    }
}

fn section_lines(s: &Section, out: &mut Vec<String>) {
    out.push(
        format!(
            "{} {} {}",
            "#".repeat((s.level + 1).min(6)),
            one_line(&section_label(s)),
            marker(&s.qualified_name)
        )
        .trim_end()
        .to_string(),
    );
    out.push(String::new());
    for b in &s.blocks {
        block_lines(b, out);
    }
    for c in &s.children {
        section_lines(c, out);
    }
}

fn toc(sections: &[Section], out: &mut Vec<String>) {
    for s in sections {
        out.push(format!(
            "{}- {}",
            "  ".repeat(s.level - 1),
            one_line(&section_label(s))
        ));
        toc(&s.children, out);
    }
}

/// The package as a Markdown specification document, cut at the agent reply cap
/// (`documentToMarkdown(buildDocumentModel(..))`).
pub(super) fn document_markdown(cx: &Cx, root: Eid) -> String {
    let text = document_markdown_full(cx, root);
    if text.chars().count() <= DOCUMENT_CHAR_CAP {
        return text;
    }
    let mut text: String = text.chars().take(DOCUMENT_CHAR_CAP).collect();
    if let Some(i) = text.rfind('\n') {
        text.truncate(i + 1);
    } else {
        text.clear();
    }
    format!("{text}\n[Truncated at {DOCUMENT_CHAR_CAP} characters. Request a nested package (its qualified name is in the <!-- qn: --> marker of its heading) to read the rest.]\n")
}

/// The export of a package (#687): the whole document, or with `matrix` the whole verification
/// matrix, never truncated, under a line naming the source package and the generation time.
pub(super) fn export_markdown(
    cx: &Cx,
    root: Eid,
    qn: &str,
    matrix: bool,
    generated: &str,
) -> String {
    let body = if matrix {
        let m = build_matrix(cx, root);
        let attrs = m.attribute_columns.clone();
        matrix_markdown(&m.rows, &attrs)
    } else {
        document_markdown_full(cx, root)
    };
    format!(
        "_Exported from package `{}` on {generated}. A snapshot: regenerate it to refresh._\n\n{body}",
        safe(qn).replace('`', "'")
    )
}

fn document_markdown_full(cx: &Cx, root: Eid) -> String {
    let rel = build_relations(cx);
    let ann = annotations_of(cx, root)
        .into_iter()
        .find(|a| a.name == "DocumentRoot");
    let get = |k: &str| {
        ann.as_ref().and_then(|a| {
            a.values
                .iter()
                .find(|(n, _)| n == k)
                .map(|(_, v)| v.clone())
        })
    };
    let el = cx.el(root);
    let title = get("title")
        .or_else(|| el.name.clone())
        .unwrap_or_else(|| "Untitled".into());
    let version = get("version");
    let members = cx.members(root);
    let nested: Vec<Eid> = members.iter().copied().filter(|&m| cx.is_pkg(m)).collect();
    let root_nums = numbered(cx, &members, "", true);
    let sections: Vec<Section> = nested
        .iter()
        .filter(|&&p| !is_appendix(cx, p))
        .map(|&p| section_of(cx, p, 1, &root_nums[&p], false, &rel))
        .collect();
    let appendices: Vec<Section> = nested
        .iter()
        .filter(|&&p| is_appendix(cx, p))
        .map(|&p| section_of(cx, p, 1, &root_nums[&p], true, &rel))
        .collect();
    let root_blocks = blocks_of(cx, root, &rel, &root_nums);
    let qn = el
        .qualified_name
        .clone()
        .or_else(|| el.name.clone())
        .unwrap_or_default();

    let mut out: Vec<String> = vec![
        format!("# {} {}", one_line(&title), marker(&qn)),
        String::new(),
    ];
    if let Some(v) = version.filter(|v| !v.is_empty()) {
        out.push(format!("Version {}", one_line(&v)));
        out.push(String::new());
    }
    let mut toc_lines = Vec::new();
    toc(&sections, &mut toc_lines);
    toc(&appendices, &mut toc_lines);
    if !toc_lines.is_empty() {
        out.push("## Table of contents".into());
        out.push(String::new());
        out.extend(toc_lines);
        out.push(String::new());
    }
    for b in &root_blocks {
        block_lines(b, &mut out);
    }
    for s in sections.iter().chain(&appendices) {
        section_lines(s, &mut out);
    }
    let mut text = out.join("\n");
    while text.contains("\n\n\n") {
        text = text.replace("\n\n\n", "\n\n");
    }
    format!("{}\n", text.trim_end())
}

// ---- matrix.ts ------------------------------------------------------------------------------

const METHODS: [&str; 4] = ["inspect", "analyze", "demo", "test"];

#[derive(Clone)]
struct Link {
    label: String,
    qn: Option<String>,
    statement_key: Option<String>,
    via: Option<String>,
}

impl Link {
    fn json(&self) -> Value {
        let mut m = serde_json::Map::new();
        m.insert("label".into(), json!(self.label));
        if let Some(q) = &self.qn {
            m.insert("qn".into(), json!(q));
        }
        if let Some(k) = &self.statement_key {
            m.insert("statementKey".into(), json!(k));
        }
        if let Some(v) = &self.via {
            m.insert("via".into(), json!(v));
        }
        Value::Object(m)
    }
}

struct Row {
    section: bool,
    number: String,
    depth: usize,
    qn: String,
    id: String,
    name: String,
    satisfied_by: Vec<Link>,
    usages: Option<(usize, usize)>,
    methods: Vec<&'static str>,
    verified_by: Vec<Link>,
    status: Option<&'static str>,
    /// The attribute columns' values (column order); a column without a value is absent.
    attributes: Vec<(String, String)>,
    editable: bool,
}

impl Row {
    /// The attribute values as an object in column order, only those in `only` when given.
    fn attributes_json(&self, only: Option<&[String]>) -> Value {
        let mut o = serde_json::Map::new();
        match only {
            Some(cols) => {
                for c in cols {
                    if let Some((k, v)) = self.attributes.iter().find(|(k, _)| k == c) {
                        o.insert(k.clone(), json!(v));
                    }
                }
            }
            None => {
                for (k, v) in &self.attributes {
                    o.insert(k.clone(), json!(v));
                }
            }
        }
        Value::Object(o)
    }

    fn json(&self) -> Value {
        let mut m = serde_json::Map::new();
        m.insert(
            "kind".into(),
            json!(if self.section {
                "section"
            } else {
                "requirement"
            }),
        );
        m.insert("number".into(), json!(self.number));
        m.insert("depth".into(), json!(self.depth));
        m.insert("qn".into(), json!(self.qn));
        m.insert("id".into(), json!(self.id));
        m.insert("name".into(), json!(self.name));
        m.insert(
            "satisfiedBy".into(),
            Value::Array(self.satisfied_by.iter().map(Link::json).collect()),
        );
        if let Some((s, t)) = self.usages {
            m.insert("usages".into(), json!({ "satisfied": s, "total": t }));
        }
        m.insert("methods".into(), json!(self.methods));
        m.insert(
            "verifiedBy".into(),
            Value::Array(self.verified_by.iter().map(Link::json).collect()),
        );
        if let Some(s) = self.status {
            m.insert("status".into(), json!(s));
        }
        if !self.attributes.is_empty() {
            m.insert("attributes".into(), self.attributes_json(None));
        }
        m.insert("editable".into(), json!(self.editable));
        Value::Object(m)
    }
}

// ---- matrix-attributes.ts -------------------------------------------------------------------

/// The index of the quote that closes the string starting at `i` (the end when it never closes).
pub(super) fn skip_quoted(s: &[char], i: usize) -> usize {
    let q = s[i];
    let mut j = i + 1;
    while j < s.len() {
        if s[j] == '\\' {
            j += 1;
        } else if s[j] == q {
            return j;
        }
        j += 1;
    }
    s.len()
}

/// The index of the last character of the comment starting at `i`, when one starts there.
pub(super) fn skip_comment(s: &[char], i: usize) -> Option<usize> {
    if s[i] != '/' {
        return None;
    }
    match s.get(i + 1) {
        Some('/') => Some(
            s[i..]
                .iter()
                .position(|&c| c == '\n')
                .map_or(s.len(), |p| i + p),
        ),
        Some('*') => {
            let mut j = i + 2;
            while j + 1 < s.len() {
                if s[j] == '*' && s[j + 1] == '/' {
                    return Some(j + 1);
                }
                j += 1;
            }
            Some(s.len())
        }
        _ => None,
    }
}

/// The text of a feature's value (`attribute x : T = 5;`, `attribute :>> x = "a";`): comments
/// dropped, white space outside strings collapsed, a single string literal unquoted. `None` when the
/// declaration has no value.
fn feature_value_text(decl: &str) -> Option<String> {
    feature_value(decl).map(|(v, _)| v)
}

/// [`feature_value_text`], and whether the value is a single string literal.
pub(super) fn feature_value(decl: &str) -> Option<(String, bool)> {
    let s: Vec<char> = decl.chars().collect();
    let mut depth: i64 = 0;
    let mut at: Option<usize> = None;
    let mut i = 0;
    while i < s.len() && at.is_none() {
        let c = s[i];
        if let Some(e) = skip_comment(&s, i) {
            i = e;
        } else if c == '"' || c == '\'' {
            i = skip_quoted(&s, i);
        } else if c == '(' || c == '[' {
            depth += 1;
        } else if c == ')' || c == ']' {
            depth -= 1;
        } else if (c == '{' || c == ';') && depth == 0 {
            return None;
        } else if depth == 0
            && c == 'd'
            && s[i..].starts_with(&['d', 'e', 'f', 'a', 'u', 'l', 't'])
            && !(i > 0 && (s[i - 1].is_alphanumeric() || s[i - 1] == '_'))
            && !s
                .get(i + 7)
                .is_some_and(|x| x.is_alphanumeric() || *x == '_')
        {
            // `default 3` and `default = 3`: the value starts after the keyword and an optional `=`.
            let mut j = i + 7;
            while j < s.len() && s[j].is_whitespace() {
                j += 1;
            }
            at = Some(
                if s.get(j) == Some(&'=')
                    && s.get(j + 1) != Some(&'=')
                    && s.get(j + 1) != Some(&'>')
                {
                    j
                } else {
                    i + 6
                },
            );
        } else if c == '='
            && depth == 0
            && !(i > 0 && "=!<>".contains(s[i - 1]))
            && s.get(i + 1) != Some(&'=')
            && s.get(i + 1) != Some(&'>')
        {
            at = Some(i);
        }
        i += 1;
    }
    let at = at?;
    let mut out = String::new();
    let mut space = false;
    depth = 0;
    let mut i = at + 1;
    while i < s.len() {
        let c = s[i];
        if let Some(e) = skip_comment(&s, i) {
            i = e;
            space = true;
        } else if c == '"' || c == '\'' {
            let end = skip_quoted(&s, i);
            if space && !out.is_empty() {
                out.push(' ');
            }
            space = false;
            out.extend(&s[i..=end.min(s.len() - 1)]);
            i = end;
        } else if (c == ';' || c == '{') && depth == 0 {
            break;
        } else if c.is_whitespace() {
            space = true;
        } else {
            if c == '(' || c == '[' {
                depth += 1;
            } else if c == ')' || c == ']' {
                depth -= 1;
            }
            if space && !out.is_empty() {
                out.push(' ');
            }
            space = false;
            out.push(c);
        }
        i += 1;
    }
    if let Some(body) = out.strip_prefix('"').and_then(|r| r.strip_suffix('"')) {
        // A single literal: no unescaped quote inside.
        let mut it = body.chars();
        let mut single = true;
        while let Some(c) = it.next() {
            if c == '\\' {
                it.next();
            } else if c == '"' {
                single = false;
                break;
            }
        }
        if single && !out.is_empty() && out.len() >= 2 {
            return Some((unquote_string(body), true));
        }
    }
    Some((out, false))
}

pub(super) fn is_attribute(cx: &Cx, m: Eid) -> bool {
    let el = cx.el(m);
    el.kind == "attribute" && el.name.is_some()
}

/// An attribute, or the unkeyworded redefinition of one (`:>> status = x;` is a `ref` that
/// redefines it).
pub(super) fn is_value_feature(cx: &Cx, m: Eid) -> bool {
    let el = cx.el(m);
    is_attribute(cx, m) || (el.kind == "ref" && el.name.is_some() && !el.redefines.is_empty())
}

/// The requirement definitions `e` is typed by or specializes, nearest first (each once).
/// Standard library definitions are not walked.
fn requirement_chain(cx: &Cx, e: Eid) -> Vec<Eid> {
    let mut out: Vec<Eid> = Vec::new();
    let mut seen: HashSet<Eid> = HashSet::from([e]);
    let mut level = vec![e];
    let mut depth = 0;
    while !level.is_empty() && depth < 20 {
        let mut next = Vec::new();
        for &x in &level {
            let el = cx.el(x);
            for n in el.type_names.iter().chain(el.specializes.iter()) {
                let Some(def) = cx.resolve(n, cx.owner(x).unwrap_or(x)) else {
                    continue;
                };
                if seen.contains(&def) || !cx.is_req(def) || cx.is_read_only(def.doc) {
                    continue;
                }
                seen.insert(def);
                out.push(def);
                next.push(def);
            }
        }
        level = next;
        depth += 1;
    }
    out
}

/// The attribute names a requirement contributes as columns: declared (not redefined) on its
/// definitions, most general first, then its own when it is a definition.
fn declared_attributes(cx: &Cx, chain: &[Eid], e: Eid) -> Vec<String> {
    let mut names: Vec<String> = Vec::new();
    let mut sources: Vec<Eid> = chain.iter().rev().copied().collect();
    if cx.el(e).is_definition {
        sources.push(e);
    }
    for d in sources {
        for m in cx.members(d) {
            if is_attribute(cx, m) && cx.el(m).redefines.is_empty() {
                let n = cx.el(m).name.clone().unwrap_or_default();
                if !names.contains(&n) {
                    names.push(n);
                }
            }
        }
    }
    names
}

/// The value of attribute `name` for requirement `e`: its own, else the nearest definition's.
fn attribute_value(cx: &Cx, e: Eid, chain: &[Eid], name: &str) -> Option<String> {
    for d in std::iter::once(e).chain(chain.iter().copied()) {
        for m in cx.members(d) {
            if !is_value_feature(cx, m) || cx.el(m).name.as_deref() != Some(name) {
                continue;
            }
            if let Some(v) = feature_value_text(cx.text(m)) {
                if !v.is_empty() {
                    return Some(v);
                }
            }
        }
    }
    None
}

/// The columns to show: all of `available` when `requested` is omitted, else exactly `requested`,
/// in that order. An unknown name is an error that lists the attributes that exist.
fn select_attributes(
    available: &[String],
    requested: Option<Vec<String>>,
) -> Result<Vec<String>, String> {
    let Some(req) = requested else {
        return Ok(available.to_vec());
    };
    let unknown: Vec<&String> = req.iter().filter(|a| !available.contains(a)).collect();
    if !unknown.is_empty() {
        return Err(format!(
            "Unknown attribute column{}: {}. {}",
            if unknown.len() == 1 { "" } else { "s" },
            unknown
                .iter()
                .map(|s| s.as_str())
                .collect::<Vec<_>>()
                .join(", "),
            if available.is_empty() {
                "The requirements declare no attributes.".to_string()
            } else {
                format!("Available: {}.", available.join(", "))
            }
        ));
    }
    let mut out: Vec<String> = Vec::new();
    for a in req {
        if !out.contains(&a) {
            out.push(a);
        }
    }
    Ok(out)
}

fn key_of(cx: &Cx, e: Eid) -> String {
    format!("{}#{}", cx.p.ws.uri(e.doc), cx.el(e).span.start)
}

/// Source text without comments and string literals.
fn code(t: &str) -> String {
    // block comments
    let mut a = String::new();
    let mut rest = t;
    while let Some(i) = rest.find("/*") {
        a.push_str(&rest[..i]);
        match rest[i + 2..].find("*/") {
            Some(j) => {
                a.push(' ');
                rest = &rest[i + 2 + j + 2..];
            }
            None => {
                rest = &rest[i..];
                break;
            }
        }
    }
    a.push_str(rest);
    // line comments
    let mut b = String::new();
    for (n, line) in a.split('\n').enumerate() {
        if n > 0 {
            b.push('\n');
        }
        match line.find("//") {
            Some(i) => {
                b.push_str(&line[..i]);
                b.push(' ');
            }
            None => b.push_str(line),
        }
    }
    // strings
    let mut out = String::new();
    let mut it = b.char_indices().peekable();
    while let Some((i, c)) = it.next() {
        if c == '"' {
            let mut close = None;
            let mut j = b[i + 1..].char_indices();
            while let Some((k, ch)) = j.next() {
                if ch == '\\' {
                    j.next();
                } else if ch == '"' {
                    close = Some(i + 1 + k);
                    break;
                }
            }
            if let Some(end) = close {
                out.push_str("\"\"");
                while it.peek().is_some_and(|(p, _)| *p <= end) {
                    it.next();
                }
                continue;
            }
        }
        out.push(c);
    }
    out
}

fn is_method_type(cx: &Cx, m: Eid, reference: &str, seen: &mut HashSet<Eid>) -> bool {
    let last = |s: &str| {
        s.replace('\'', "")
            .rsplit("::")
            .next()
            .unwrap_or("")
            .to_string()
    };
    let Some(def) = cx.resolve(reference, m) else {
        return last(reference) == "VerificationMethod";
    };
    fn walk(cx: &Cx, d: Eid, seen: &mut HashSet<Eid>) -> bool {
        if !seen.insert(d) {
            return false;
        }
        if cx.qn(d) == Some("VerificationCases::VerificationMethod") {
            return true;
        }
        let el = cx.el(d);
        if let Some(alias) = &el.alias_for {
            return match cx.resolve(alias, cx.owner(d).unwrap_or(d)) {
                Some(t) => walk(cx, t, seen),
                None => {
                    alias.replace('\'', "").rsplit("::").next().unwrap_or("")
                        == "VerificationMethod"
                }
            };
        }
        el.specializes.iter().chain(&el.type_names).any(|n| {
            cx.resolve(n, cx.owner(d).unwrap_or(d))
                .is_some_and(|next| walk(cx, next, seen))
        })
    }
    walk(cx, def, seen)
}

fn type_ref(s: &str) -> Option<&str> {
    // `[A-Za-z_'][\w':]*`
    let first = s.chars().next()?;
    if !(first.is_ascii_alphabetic() || first == '_' || first == '\'') {
        return None;
    }
    let end = s
        .find(|c: char| !(is_word(c) || c == '\'' || c == ':'))
        .unwrap_or(s.len());
    Some(&s[..end])
}

/// `^(?:@|metadata\b)\s*` rest.
fn after_metadata_head(t: &str) -> Option<&str> {
    if let Some(r) = t.strip_prefix('@') {
        Some(r.trim_start())
    } else {
        word(t, "metadata").map(str::trim_start)
    }
}

fn verification_methods_of(cx: &Cx, verifier: Eid) -> Vec<&'static str> {
    let mut found: HashSet<&'static str> = HashSet::new();
    let mut seen: HashSet<Eid> = HashSet::new();
    fn read(cx: &Cx, e: Eid, seen: &mut HashSet<Eid>, found: &mut HashSet<&'static str>) {
        if !seen.insert(e) {
            return;
        }
        for m in cx.members(e) {
            if cx.el(m).kind != "metadata" {
                continue;
            }
            let t = code(cx.text(m));
            let Some(rest) = after_metadata_head(&t) else {
                continue;
            };
            let head = type_ref(rest);
            // named: `(?:'...'|ident)\s*:\s*TYPE`
            let named = {
                let after = if let Some(q) = rest.strip_prefix('\'') {
                    let mut it = q.char_indices();
                    let mut close = None;
                    while let Some((i, c)) = it.next() {
                        if c == '\\' {
                            it.next();
                        } else if c == '\'' {
                            close = Some(i);
                            break;
                        }
                    }
                    close.map(|i| &q[i + 1..])
                } else {
                    ident(rest).map(|(_, a)| a)
                };
                after
                    .map(str::trim_start)
                    .and_then(|a| a.strip_prefix(':'))
                    .map(str::trim_start)
                    .and_then(type_ref)
            };
            let Some(reference) = named.or(head) else {
                continue;
            };
            if !is_method_type(cx, m, reference, &mut HashSet::new()) {
                continue;
            }
            // `\bkind\b`
            let mut at = None;
            let mut pos = 0;
            while pos < t.len() {
                let rem = &t[pos..];
                let Some(c) = rem.chars().next() else { break };
                if is_word(c) {
                    let end = rem.find(|c: char| !is_word(c)).unwrap_or(rem.len());
                    if &rem[..end] == "kind" {
                        at = Some(pos);
                        break;
                    }
                    pos += end;
                } else {
                    pos += c.len_utf8();
                }
            }
            let Some(at) = at else { continue };
            let stmt = t[at..].split(';').next().unwrap_or("");
            for tok in stmt.split(|c: char| !is_word(c)) {
                if let Some(m) = METHODS.iter().find(|x| **x == tok) {
                    found.insert(m);
                }
            }
        }
        let el = cx.el(e);
        for n in el.type_names.iter().chain(&el.specializes) {
            if let Some(def) = cx.resolve(n, cx.owner(e).unwrap_or(e)) {
                read(cx, def, seen, found);
            }
        }
    }
    read(cx, verifier, &mut seen, &mut found);
    METHODS
        .iter()
        .copied()
        .filter(|m| found.contains(m))
        .collect()
}

#[derive(Clone, Default)]
struct Sat {
    links: Vec<Link>,
    usages: Option<(usize, usize)>,
}

/// The usages of each requirement definition, and the requirements that are `open` (own status, else
/// the nearest owner's).
#[derive(Default)]
struct Usages {
    of: HashMap<Eid, Vec<Eid>>,
    open: HashSet<Eid>,
}

impl Usages {
    /// The usages or children that count for a definition or parent: an open one is not true yet, so
    /// it neither satisfies it nor leaves it partly satisfied (D267).
    fn counted(&self, all: &[Eid]) -> Vec<Eid> {
        all.iter()
            .copied()
            .filter(|e| !self.open.contains(e))
            .collect()
    }

    /// How many count; all of them when every one is open, so that the row says `0 of n`.
    fn total(&self, all: &[Eid]) -> usize {
        match self.counted(all).len() {
            0 => all.len(),
            n => n,
        }
    }
}

fn via(links: &[Link], by_label: &str) -> Vec<Link> {
    links
        .iter()
        .map(|l| Link {
            label: l.label.clone(),
            qn: l.qn.clone(),
            statement_key: None,
            via: Some(l.via.clone().unwrap_or_else(|| by_label.to_string())),
        })
        .collect()
}

fn has_requirement(cx: &Cx, p: Eid) -> bool {
    cx.members(p)
        .iter()
        .any(|&m| cx.is_req(m) || (cx.is_pkg(m) && has_requirement(cx, m)))
}

struct Matrix {
    rows: Vec<Row>,
    summary: Value,
    /// Attributes declared on the requirements' definitions, in declaration order.
    attribute_columns: Vec<String>,
}

/// The requirement definitions a requirement usage is typed by.
fn usage_definitions(cx: &Cx, e: Eid) -> Vec<Eid> {
    let scope = cx.owner(e).unwrap_or(e);
    cx.el(e)
        .type_names
        .iter()
        .filter_map(|n| cx.resolve(n, scope))
        .filter(|&d| cx.is_req(d))
        .collect()
}

/// Whether a requirement usage claims more or something else than its definition: it redefines or
/// subsets another requirement, or adds a constraint, a concern, a nested requirement, an attribute
/// value or text of its own. Its verification is then not that of its definition.
fn has_own_claim(cx: &Cx, e: Eid) -> bool {
    let el = cx.el(e);
    !el.redefines.is_empty()
        || !el.subsets.is_empty()
        || cx.members(e).into_iter().any(|m| {
            matches!(
                cx.el(m).kind.as_str(),
                "doc"
                    | "constraint"
                    | "require constraint"
                    | "require"
                    | "assume constraint"
                    | "assume"
                    | "frame concern"
                    | "frame"
            ) || cx.is_req(m)
                || is_value_feature(cx, m)
        })
}

fn build_matrix(cx: &Cx, scope: Eid) -> Matrix {
    let rel = build_relations(cx);
    let mut usages_of = Usages::default();
    cx.walk_all(&mut |e| {
        let el = cx.el(e);
        if cx.is_req(e) && effective_status(cx, &rel.plan, e).as_deref() == Some("open") {
            usages_of.open.insert(e);
        }
        if el.kind == "requirement" {
            for n in &el.type_names {
                if let Some(def) = cx.resolve(n, cx.owner(e).unwrap_or(e)) {
                    if cx.is_req(def) {
                        usages_of.of.entry(def).or_default().push(e);
                    }
                }
            }
        }
    });
    let own_satisfy = |e: Eid| -> Vec<Link> {
        rel.satisfy
            .get(&e)
            .map(|v| {
                v.iter()
                    .filter(|s| !s.negated)
                    .map(|s| Link {
                        label: label(cx, s.by_element, &s.by),
                        qn: s
                            .by_element
                            .and_then(|b| cx.qn(b))
                            .filter(|q| !q.is_empty())
                            .map(String::from),
                        statement_key: Some(key_of(cx, s.statement)),
                        via: None,
                    })
                    .collect()
            })
            .unwrap_or_default()
    };
    let by_label = |e: Eid| label(cx, Some(e), cx.el(e).name.as_deref().unwrap_or(""));
    let mut sat_memo: HashMap<Eid, Sat> = HashMap::new();
    fn satisfy_of(
        cx: &Cx,
        e: Eid,
        depth: usize,
        usages_of: &Usages,
        own: &dyn Fn(Eid) -> Vec<Link>,
        by_label: &dyn Fn(Eid) -> String,
        memo: &mut HashMap<Eid, Sat>,
    ) -> Sat {
        if let Some(h) = memo.get(&e) {
            return h.clone();
        }
        let mut r = Sat::default();
        let o = own(e);
        let usages = usages_of.of.get(&e).cloned().unwrap_or_default();
        if !o.is_empty() {
            r = Sat {
                links: o,
                usages: None,
            };
        } else if !usages.is_empty() && depth < 20 {
            let mut links = Vec::new();
            let mut ok = 0;
            for u in usages_of.counted(&usages) {
                let s = satisfy_of(cx, u, depth + 1, usages_of, own, by_label, memo);
                if !s.links.is_empty() {
                    ok += 1;
                    links.extend(via(&s.links, &by_label(u)));
                }
            }
            r = Sat {
                links,
                usages: Some((ok, usages_of.total(&usages))),
            };
        } else if let Some(owner) = cx.owner(e).filter(|&o| cx.is_req(o) && depth < 20) {
            let p = satisfy_of(cx, owner, depth + 1, usages_of, own, by_label, memo);
            r = Sat {
                links: via(&p.links, &by_label(owner)),
                usages: p.usages,
            };
        }
        memo.insert(e, r.clone());
        r
    }
    let verify_own = |e: Eid| -> Vec<Link> {
        let mut seen: HashSet<Eid> = HashSet::new();
        let mut out = Vec::new();
        for v in rel.verify.get(&e).map(Vec::as_slice).unwrap_or(&[]) {
            if !seen.insert(v.verifier) {
                continue;
            }
            let el = cx.el(v.verifier);
            out.push(Link {
                label: el
                    .name
                    .clone()
                    .or_else(|| el.qualified_name.clone())
                    .unwrap_or_else(|| "verification".into()),
                qn: el.qualified_name.clone().filter(|q| !q.is_empty()),
                statement_key: Some(key_of(cx, v.statement)),
                via: None,
            });
        }
        out
    };
    fn verify_of(
        cx: &Cx,
        e: Eid,
        depth: usize,
        rel: &Relations,
        own: &dyn Fn(Eid) -> Vec<Link>,
        by_label: &dyn Fn(Eid) -> String,
    ) -> (Vec<Link>, Vec<Eid>, Eid) {
        let o = rel.verify.get(&e).map(Vec::as_slice).unwrap_or(&[]);
        if !o.is_empty() {
            let mut vs: Vec<Eid> = Vec::new();
            for v in o {
                if !vs.contains(&v.verifier) {
                    vs.push(v.verifier);
                }
            }
            return (own(e), vs, e);
        }
        // A usage counts the verification of its definition, like `satisfy`, unless it says
        // something of its own: then it is a different claim (#1054).
        if cx.el(e).kind == "requirement" && depth < 20 && !has_own_claim(cx, e) {
            for def in usage_definitions(cx, e) {
                let (links, vs, from) = verify_of(cx, def, depth + 1, rel, own, by_label);
                if !vs.is_empty() {
                    return (via(&links, &by_label(def)), vs, from);
                }
            }
        }
        if let Some(owner) = cx.owner(e).filter(|&x| cx.is_req(x) && depth < 20) {
            let (links, vs, from) = verify_of(cx, owner, depth + 1, rel, own, by_label);
            return (via(&links, &by_label(owner)), vs, from);
        }
        (Vec::new(), Vec::new(), e)
    }
    let mut method_cache: HashMap<Eid, Vec<&'static str>> = HashMap::new();

    let mut rows: Vec<Row> = Vec::new();
    // A package declared in several files lists the members of every declaration.
    let decls: Vec<Eid> = match cx.qn(scope) {
        Some(q) => {
            let kind = cx.el(scope).kind.clone();
            let mut d: Vec<Eid> =
                cx.p.ws
                    .with_qualified_name(q)
                    .into_iter()
                    .filter(|&x| x == scope || cx.el(x).kind == kind)
                    .collect();
            if !d.contains(&scope) {
                d.insert(0, scope);
            }
            d
        }
        None => vec![scope],
    };
    let root_members: Vec<Eid> = decls.iter().flat_map(|&d| cx.members(d)).collect();

    /// A parent with no satisfaction of its own: what its child requirements (and theirs, when
    /// they have none) are satisfied by, each link once, with how many children are satisfied.
    fn roll_up(
        cx: &Cx,
        e: Eid,
        depth: usize,
        usages_of: &Usages,
        own: &dyn Fn(Eid) -> Vec<Link>,
        by_label: &dyn Fn(Eid) -> String,
        memo: &mut HashMap<Eid, Sat>,
    ) -> Sat {
        let kids: Vec<Eid> = cx
            .members(e)
            .into_iter()
            .filter(|&k| cx.is_req(k))
            .collect();
        let mut links: Vec<Link> = Vec::new();
        let mut ok = 0;
        for k in usages_of.counted(&kids) {
            // A child counts as satisfied however it is: own link, usages, or its own children.
            let mut l = satisfy_of(cx, k, 0, usages_of, own, by_label, memo).links;
            if l.is_empty() && depth < 20 {
                l = roll_up(cx, k, depth + 1, usages_of, own, by_label, memo).links;
            }
            if !l.is_empty() {
                ok += 1;
            }
            for x in l {
                if !links.iter().any(|y| y.label == x.label && y.qn == x.qn) {
                    links.push(Link {
                        label: x.label,
                        qn: x.qn,
                        statement_key: None,
                        via: Some("children".into()),
                    });
                }
            }
        }
        if ok > 0 {
            Sat {
                links,
                usages: Some((ok, usages_of.total(&kids))),
            }
        } else {
            Sat::default()
        }
    }

    struct W<'x, 'a> {
        cx: &'x Cx<'a>,
        usages_of: &'x Usages,
        own_sat: &'x dyn Fn(Eid) -> Vec<Link>,
        by_label: &'x dyn Fn(Eid) -> String,
        sat_memo: &'x mut HashMap<Eid, Sat>,
        rel: &'x Relations,
        verify_own: &'x dyn Fn(Eid) -> Vec<Link>,
        method_cache: &'x mut HashMap<Eid, Vec<&'static str>>,
        rows: &'x mut Vec<Row>,
        attr_cols: &'x mut Vec<String>,
        /// Requirement rows (index in `rows`), their element and definition chain.
        reqs: &'x mut Vec<(usize, Eid, Vec<Eid>)>,
    }
    fn walk(w: &mut W, members: &[Eid], prefix: &str, depth: usize, root: bool) {
        let cx = w.cx;
        let nums = numbered(cx, members, prefix, root);
        for &m in members {
            if !cx.is_req(m) && !(cx.is_pkg(m) && has_requirement(cx, m)) {
                continue;
            }
            let number = nums.get(&m).cloned().unwrap_or_default();
            let el = cx.el(m);
            let editable = !cx.is_read_only(m.doc);
            if cx.is_req(m) {
                let mut sat = satisfy_of(cx, m, 0, w.usages_of, w.own_sat, w.by_label, w.sat_memo);
                if sat.links.is_empty() && sat.usages.is_none() {
                    sat = roll_up(cx, m, 0, w.usages_of, w.own_sat, w.by_label, w.sat_memo);
                }
                let (vlinks, verifiers, from) =
                    verify_of(cx, m, 0, w.rel, w.verify_own, w.by_label);
                let mut methods: HashSet<&'static str> = HashSet::new();
                for v in &verifiers {
                    let ms = w
                        .method_cache
                        .entry(*v)
                        .or_insert_with(|| verification_methods_of(cx, *v))
                        .clone();
                    methods.extend(ms);
                }
                // A case inside the requirement is a scenario that has to hold, so each of them
                // needs a method (D274); so do those of the owner whose verification is counted
                // here. Of the cases elsewhere one with a method is enough.
                let mut no_method = methods.is_empty();
                for r in [m, from] {
                    for c in cx.members(r) {
                        if !no_method && cx.el(c).kind == "verification" {
                            no_method = w
                                .method_cache
                                .entry(c)
                                .or_insert_with(|| verification_methods_of(cx, c))
                                .is_empty();
                        }
                    }
                }
                let full = !sat.links.is_empty() && sat.usages.is_none_or(|(s, t)| s == t);
                // A requirement that is `open` (its own StatusInfo, else the nearest owner's)
                // is not true yet: neither covered nor a gap (D267).
                let open = w.usages_of.open.contains(&m);
                let status = if open {
                    "open"
                } else if sat.links.is_empty() {
                    "not satisfied"
                } else if !full {
                    "partly satisfied"
                } else if vlinks.is_empty() {
                    "no verification"
                } else if no_method {
                    "no method"
                } else {
                    "covered"
                };
                let chain = requirement_chain(cx, m);
                for a in declared_attributes(cx, &chain, m) {
                    if !w.attr_cols.contains(&a) {
                        w.attr_cols.push(a);
                    }
                }
                w.reqs.push((w.rows.len(), m, chain));
                w.rows.push(Row {
                    section: false,
                    number: number.clone(),
                    depth,
                    qn: el
                        .qualified_name
                        .clone()
                        .or_else(|| el.name.clone())
                        .unwrap_or_default(),
                    id: el.short_name.clone().unwrap_or_default(),
                    name: el.name.clone().unwrap_or_default(),
                    satisfied_by: sat.links,
                    usages: sat.usages,
                    methods: METHODS
                        .iter()
                        .copied()
                        .filter(|x| methods.contains(x))
                        .collect(),
                    verified_by: vlinks,
                    status: Some(status),
                    attributes: Vec::new(),
                    editable,
                });
                let kids = cx.members(m);
                walk(w, &kids, &number, depth + 1, false);
            } else {
                w.rows.push(Row {
                    section: true,
                    number: number.clone(),
                    depth,
                    qn: el
                        .qualified_name
                        .clone()
                        .or_else(|| el.name.clone())
                        .unwrap_or_default(),
                    id: String::new(),
                    name: el.name.clone().unwrap_or_default(),
                    satisfied_by: Vec::new(),
                    usages: None,
                    methods: Vec::new(),
                    verified_by: Vec::new(),
                    status: None,
                    attributes: Vec::new(),
                    editable,
                });
                let kids = cx.members(m);
                walk(w, &kids, &number, depth + 1, false);
            }
        }
    }
    let mut attr_cols: Vec<String> = Vec::new();
    let mut reqs: Vec<(usize, Eid, Vec<Eid>)> = Vec::new();
    let mut w = W {
        cx,
        usages_of: &usages_of,
        own_sat: &own_satisfy,
        by_label: &by_label,
        sat_memo: &mut sat_memo,
        rel: &rel,
        verify_own: &verify_own,
        method_cache: &mut method_cache,
        rows: &mut rows,
        attr_cols: &mut attr_cols,
        reqs: &mut reqs,
    };
    walk(&mut w, &root_members, "", 0, true);
    for (i, e, chain) in &reqs {
        rows[*i].attributes = attr_cols
            .iter()
            .filter_map(|a| attribute_value(cx, *e, chain, a).map(|v| (a.clone(), v)))
            .collect();
    }
    let summary = summarize(&rows);
    Matrix {
        rows,
        summary,
        attribute_columns: attr_cols,
    }
}

fn summarize(rows: &[Row]) -> Value {
    let reqs: Vec<&Row> = rows.iter().filter(|r| !r.section).collect();
    let count = |s: &str| reqs.iter().filter(|r| r.status == Some(s)).count();
    let covered = count("covered");
    let open = count("open");
    let counted = reqs.len() - open;
    let pct = if counted == 0 {
        0
    } else {
        ((covered as f64 / counted as f64) * 100.0).round() as usize
    };
    json!({
        "total": reqs.len(),
        "covered": covered,
        "noVerification": count("no verification"),
        "noMethod": count("no method"),
        "open": open,
        "notSatisfied": count("not satisfied"),
        "partlySatisfied": count("partly satisfied"),
        "percentCovered": pct,
    })
}

const COLUMNS: [&str; 7] = [
    "Number",
    "Id",
    "Name",
    "Satisfied by",
    "Verification method",
    "Verified by",
    "Status",
];

/// "1 of 2 usages"; "1 of 2 child requirements" when rolled up from the children (every link
/// via "children").
fn usages_text(s: usize, t: usize, links: &[Link]) -> String {
    let noun = if !links.is_empty() && links.iter().all(|l| l.via.as_deref() == Some("children")) {
        "child requirement"
    } else {
        "usage"
    };
    format!("{s} of {t} {noun}{}", if t == 1 { "" } else { "s" })
}

fn names(l: &[Link]) -> String {
    l.iter()
        .map(|x| match &x.via {
            Some(v) => format!("{} (via {v})", x.label),
            None => x.label.clone(),
        })
        .collect::<Vec<_>>()
        .join("; ")
}

fn row_cells(r: &Row, attributes: &[String]) -> Vec<String> {
    let sat = [
        names(&r.satisfied_by),
        r.usages
            .map(|(s, t)| format!("[{}]", usages_text(s, t, &r.satisfied_by)))
            .unwrap_or_default(),
    ]
    .into_iter()
    .filter(|x| !x.is_empty())
    .collect::<Vec<_>>()
    .join(" ");
    let mut cells = vec![
        r.number.clone(),
        r.id.clone(),
        r.name.clone(),
        sat,
        r.methods.join(", "),
        names(&r.verified_by),
        r.status.unwrap_or("").to_string(),
    ];
    for a in attributes {
        cells.push(
            r.attributes
                .iter()
                .find(|(k, _)| k == a)
                .map(|(_, v)| v.clone())
                .unwrap_or_default(),
        );
    }
    cells
}

fn header(attributes: &[String]) -> Vec<String> {
    COLUMNS
        .iter()
        .map(|c| c.to_string())
        .chain(attributes.iter().map(|a| {
            // An attribute named like a fixed column (`status`) would read as a second one.
            if COLUMNS.iter().any(|c| c.eq_ignore_ascii_case(a)) {
                format!("{a} (attribute)")
            } else {
                a.clone()
            }
        }))
        .collect()
}

fn csv_field(raw: &str) -> String {
    let s = if raw.starts_with(['=', '+', '-', '@', '\t', '\r']) {
        format!("'{raw}")
    } else {
        raw.to_string()
    };
    if s.contains(['"', ',', '\r', '\n']) {
        format!("\"{}\"", s.replace('"', "\"\""))
    } else {
        s
    }
}

fn matrix_csv(rows: &[Row], attributes: &[String]) -> String {
    let mut lines = vec![header(attributes)
        .iter()
        .map(|c| csv_field(c))
        .collect::<Vec<_>>()
        .join(",")];
    for r in rows {
        lines.push(
            row_cells(r, attributes)
                .iter()
                .map(|c| csv_field(c))
                .collect::<Vec<_>>()
                .join(","),
        );
    }
    lines.join("\r\n") + "\r\n"
}

fn md_cell(s: &str) -> String {
    let t = s.replace('\\', "\\\\").replace('|', "\\|");
    let mut out = String::new();
    let mut in_break = false;
    for c in t.chars() {
        if c == '\r' || c == '\n' {
            if !in_break {
                out.push(' ');
            }
            in_break = true;
        } else {
            in_break = false;
            out.push(c);
        }
    }
    out
}

fn matrix_markdown(rows: &[Row], attributes: &[String]) -> String {
    let line = |cells: Vec<String>| {
        format!(
            "| {} |",
            cells
                .iter()
                .map(|c| md_cell(c))
                .collect::<Vec<_>>()
                .join(" | ")
        )
    };
    let mut lines = vec![
        line(header(attributes)),
        line(
            header(attributes)
                .iter()
                .map(|_| "---".to_string())
                .collect(),
        ),
    ];
    for r in rows {
        lines.push(line(row_cells(r, attributes)));
    }
    lines.join("\n") + "\n"
}

const MATRIX_ROW_CAP: usize = 1000;

/// The `sysml_read_verification_matrix` result text.
pub(super) fn matrix_text(
    cx: &Cx,
    pkg: Eid,
    qn: &str,
    format: &str,
    requested: Option<Vec<String>>,
) -> Result<String, String> {
    let m = build_matrix(cx, pkg);
    let attrs = select_attributes(&m.attribute_columns, requested)?;
    let total = m.rows.len();
    let rows = &m.rows[..total.min(MATRIX_ROW_CAP)];
    let note = if total > rows.len() {
        format!("\ntruncated: showing {} of {} rows\n", rows.len(), total)
    } else {
        String::new()
    };
    Ok(match format {
        "markdown" => matrix_markdown(rows, &attrs) + &note,
        "csv" => matrix_csv(rows, &attrs) + &note.replace('\n', "\r\n"),
        _ => {
            let mut o = serde_json::Map::new();
            o.insert("package".into(), json!(qn));
            o.insert("columns".into(), json!(header(&attrs)));
            if !m.attribute_columns.is_empty() {
                o.insert("attributeColumns".into(), json!(m.attribute_columns));
            }
            o.insert("summary".into(), m.summary);
            if total > rows.len() {
                o.insert("truncated".into(), json!(true));
            }
            let rows_json: Vec<Value> = rows
                .iter()
                .map(|r| {
                    let mut v = r.json();
                    if let Value::Object(m) = &mut v {
                        let kept = r.attributes_json(Some(&attrs));
                        match kept.as_object() {
                            Some(k) if !k.is_empty() => {
                                m.insert("attributes".into(), kept);
                            }
                            _ => {
                                m.remove("attributes");
                            }
                        }
                    }
                    v
                })
                .collect();
            o.insert("rows".into(), Value::Array(rows_json));
            serde_json::to_string_pretty(&Value::Object(o)).unwrap_or_default()
        }
    })
}
