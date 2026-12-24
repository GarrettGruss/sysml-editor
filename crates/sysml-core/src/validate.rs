//! Validation (design D130): syntax errors, unresolved names and the specification rules,
//! ported from `src/diagnostics/problems.ts`, `src/agent-tools/unresolved.ts` and
//! `src/diagnostics/spec-rules.ts`. Same severities, messages and ranges as the TypeScript
//! validator; the `code` is the specification rule id, `unresolved-name` or `syntax-error`.

use crate::model::names::{is_plain_qualified, is_simple_name, split_qualified, unquote_name};
use crate::model::{Direction, Element, Position};
use crate::parser::ParseError;
use crate::resolve::Resolver;
use crate::workspace::{Eid, Workspace};
use std::collections::{HashMap, HashSet};

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Severity {
    Error,
    Warning,
    /// Reported but never counted as a warning (`format-drift`, D239).
    Hint,
}

impl Severity {
    pub fn as_str(self) -> &'static str {
        match self {
            Severity::Error => "error",
            Severity::Warning => "warning",
            Severity::Hint => "hint",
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
/// Two members of one element with the same name (KerML `validateNamespaceDistinguishibility`).
pub const DUPLICATE_CODE: &str = "duplicate-name";

/// The kinds of usage a kind specializes directly in the SysML metamodel, as far as it matters for
/// names. A kind that is not listed conforms only to itself.
fn super_kinds(kind: &str) -> &'static [&'static str] {
    match kind {
        "enum" => &["attribute"],
        "item" | "port" | "action" | "constraint" | "event" | "event occurrence" => &["occurrence"],
        "part" => &["item"],
        "connection" | "view" | "rendering" => &["part"],
        "interface" | "allocation" => &["connection"],
        "state" | "calc" | "perform" | "perform action" | "flow" | "send" | "accept" | "assign"
        | "terminate" | "if" | "while" | "fork" | "join" | "decide" | "merge" | "transition" => {
            &["action"]
        }
        "message" | "succession flow" => &["flow"],
        "exhibit" | "exhibit state" => &["state", "perform"],
        "analysis" | "verification" | "use case" => &["case"],
        "case" => &["calc"],
        "include" | "include use case" => &["use case", "perform"],
        "requirement" | "assert" | "assert constraint" => &["constraint"],
        "concern" | "viewpoint" | "satisfy" => &["requirement"],
        _ => &[],
    }
}

fn kind_conforms(kind: &str, to: &str) -> bool {
    kind == to || super_kinds(kind).iter().any(|k| kind_conforms(k, to))
}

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
    validate_document_with(ws, &Resolver::new(ws), uri, text, errors)
}

/// [`validate_document`] with a shared resolver, so several documents validated against one
/// workspace revision reuse its memo tables.
pub fn validate_document_with(
    ws: &Workspace,
    r: &Resolver<'_>,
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
        r,
        lines: &lines,
        text,
    };
    v.unresolved(doc, &mut out);
    if !ws.is_library_doc(doc) {
        v.spec_rules(doc, &mut out);
    }
    out
}

struct Validator<'a> {
    ws: &'a Workspace,
    r: &'a Resolver<'a>,
    lines: &'a Lines<'a>,
    text: &'a str,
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
        for root in self.ws.doc_roots(doc) {
            self.walk_tags(root, out);
        }
        for (message, off, name) in refs {
            let p = self.lines.pos(off);
            out.push(Diagnostic {
                code: UNRESOLVED_CODE.to_string(),
                severity: Severity::Warning,
                message,
                start: p,
                end: Position {
                    line: p.line,
                    column: p.column + utf16_len(&name),
                },
                element: None,
            });
        }
    }

    /// A `#Tag` prefix or `@Tag` annotation whose definition is not visible (a DoDAF tag without
    /// `import DoDAF::*`) is as unresolved as a type name (#709, #817).
    fn walk_tags(&self, id: Eid, out: &mut Vec<Diagnostic>) {
        let e = self.el(id);
        if let Some(src) = self.text.get(e.span.start..e.span.end) {
            let scope = self.ws.owner(id).unwrap_or(id);
            for tag in crate::tools::tag_names(src, &e.kind) {
                if self.r.resolve(&tag, scope).is_some() {
                    continue;
                }
                let p = self.lines.pos(e.span.start);
                out.push(Diagnostic {
                    code: UNRESOLVED_CODE.to_string(),
                    severity: Severity::Warning,
                    message: format!(
                        "Unresolved metadata tag '{tag}': no definition with that name is visible here"
                    ),
                    start: p,
                    end: Position {
                        line: p.line,
                        column: p.column + utf16_len(&tag) + 1,
                    },
                    element: None,
                });
            }
        }
        for m in self.ws.members(id) {
            self.walk_tags(m, out);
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
            for t in &e.payload_types {
                // `accept sig after 10[s];` declares a payload named `sig` (a name followed
                // by a trigger), it does not type the payload by `sig`.
                let src = &self.text[e.span.start..e.span.end];
                let named_trigger = find_token(src, t, 0, src.len()).is_some_and(|i| {
                    let rest = src[i + t.len()..].trim_start();
                    ["after", "at", "when"].iter().any(|k| {
                        rest.strip_prefix(k)
                            .is_some_and(|r| !is_word(r.as_bytes().first()))
                    })
                });
                if !named_trigger {
                    self.check(id, t, "payload type", scope, start, end, out);
                }
            }
            for r in &e.references {
                self.check_chain(id, r, "reference", scope, out);
            }
            let what = match e.kind.as_str() {
                "satisfy" => "satisfy end",
                "connect" | "bind" | "binding" | "flow" | "message" => "connector end",
                "first" | "then" | "succession" => "succession end",
                "dependency" => "dependency end",
                "perform" => "perform target",
                _ => "relationship end",
            };
            for t in &e.ends {
                self.check_chain(id, t, what, scope, out);
            }
        }
        for m in self.ws.members(id) {
            self.walk_unresolved(m, out);
        }
    }

    /// A member named `name` of a sibling usage that redefines `feature` (`part :>> host { ... }`).
    fn redefinition_member(&self, feature: Eid, name: &str) -> Option<Eid> {
        let fe = self.el(feature);
        let fname = fe.name.as_deref()?;
        let owner = Eid {
            doc: feature.doc,
            el: fe.owner? as u32,
        };
        for sib in self.ws.members(owner) {
            let se = self.el(sib);
            if sib == feature
                || !se
                    .redefines
                    .iter()
                    .any(|r| unquote_name(r.rsplit("::").next().unwrap_or(r)) == fname)
            {
                continue;
            }
            let hit = self.ws.members(sib).find(|m| {
                let x = self.el(*m);
                x.name.as_deref() == Some(name)
                    || x.short_name.as_deref() == Some(name)
                    || (x.name.is_none()
                        && x.ends.iter().chain(&x.references).any(|r| {
                            split_chain(r).and_then(|v| v.last().map(|l| unquote_name(l)))
                                == Some(name.to_string())
                        }))
            });
            if hit.is_some() {
                return hit;
            }
        }
        None
    }

    /// Check a relationship end written as a plain name or a feature chain (`a.b::c.d`): the
    /// first segment must resolve like a type name, each later segment must be a member of
    /// the previous one (only judged when that element's supertypes are all known).
    fn check_chain(&self, id: Eid, text: &str, what: &str, scope: Eid, out: &mut Vec<Diagnostic>) {
        let mut t = text.trim();
        if let Some(i) = t.rfind("::>") {
            t = t[i + 3..].trim();
        }
        // `bead references t.bead` (the CST text has no spaces): the reference is the right side.
        // Only when the source has `references` as a keyword: a name such as
        // `referencesAfterDelete` must stay whole.
        let e = self.el(id);
        let src = &self.text[e.span.start..e.span.end];
        if find_token(src, "references", 0, src.len()).is_some() {
            if let Some(i) = t.find("references") {
                t = &t[i + "references".len()..];
            }
        }
        let Some(segs) = split_chain(t) else { return };
        let base = self.text[e.span.start..e.span.end]
            .find(text.trim())
            .map_or(e.span.start, |i| e.span.start + i);
        let first = &segs[0];
        if !is_plain_qualified(first) {
            return;
        }
        // The declaring name of a named end (`x ::> a.b`) is not a reference; implicit features
        // of actions and states exist without declaration.
        let tail = &self.text[(base + text.trim().len()).min(self.text.len())..];
        if tail.trim_start().starts_with("::>")
            || (segs.len() == 1 && IMPLICIT_FEATURES.contains(&first.as_str()))
        {
            return;
        }
        if self.in_scope_names(id, &unquote_name(first)) || self.declared_end(id, first) {
            return;
        }
        let before = out.len();
        self.check(id, first, what, scope, base, e.span.end, out);
        if out.len() > before {
            return;
        }
        let Some(mut cur) = self.r.resolve(first, scope) else {
            return;
        };
        for seg in &segs[1..] {
            let name = unquote_name(seg);
            // Only plain structural elements are judged: behaviors, redefinitions and
            // subsettings bring members in ways the closure does not see.
            let c = self.el(cur);
            if !CHAIN_KINDS.contains(&c.kind.as_str())
                || !(c.redefines.is_empty() && c.subsets.is_empty() && c.references.is_empty())
            {
                return;
            }
            let (all, complete) = self.closure(cur);
            let mut found = None;
            // Members with that name that are not visible from here: reported when no visible one exists.
            let mut hidden: Vec<Eid> = Vec::new();
            for t in all {
                let named = |m: Eid| {
                    let x = self.el(m);
                    x.name.as_deref() == Some(&name)
                        || x.short_name.as_deref() == Some(&name)
                        // `perform a.b;` declares a feature named `b` without writing a name.
                        || (x.name.is_none()
                            && x.ends.iter().chain(&x.references).any(|r| {
                                split_chain(r).and_then(|v| v.last().map(|l| unquote_name(l)))
                                    == Some(name.clone())
                            }))
                };
                let (visible, not): (Vec<Eid>, Vec<Eid>) = self
                    .ws
                    .members(t)
                    .chain(self.r.inherited_members(t).into_iter().map(|i| i.member))
                    .filter(|m| named(*m))
                    .partition(|m| self.hidden_from(id, *m).is_none());
                hidden.extend(not);
                found = visible.first().copied();
                if found.is_some() {
                    break;
                }
            }
            // A sibling `part :>> cur { ... }` adds members to `cur`: the same path resolves
            // through it as through the redefined feature itself.
            if found.is_none() {
                found = self.redefinition_member(cur, &name);
            }
            if found.is_none() {
                if let Some((vis, owner)) = hidden
                    .iter()
                    .min_by_key(|m| (m.doc, m.el))
                    .and_then(|m| self.hidden_from(id, *m))
                {
                    let off = find_token(self.text, &name, base, e.span.end).unwrap_or(base);
                    let p = self.lines.pos(off);
                    out.push(Diagnostic {
                        code: UNRESOLVED_CODE.to_string(),
                        severity: Severity::Warning,
                        message: format!(
                            "Unresolved {what} '{text}': '{name}' is {vis} in '{}' and not visible here",
                            self.label(owner)
                        ),
                        start: p,
                        end: Position {
                            line: p.line,
                            column: p.column + utf16_len(&name),
                        },
                        element: None,
                    });
                    return;
                }
            }
            match found {
                Some(m) => cur = m,
                None if !complete => return,
                None => {
                    let off = find_token(self.text, &name, base, e.span.end).unwrap_or(base);
                    let p = self.lines.pos(off);
                    out.push(Diagnostic {
                        code: UNRESOLVED_CODE.to_string(),
                        severity: Severity::Warning,
                        message: format!(
                            "Unresolved {what} '{text}': '{name}' is not a member of the preceding element"
                        ),
                        start: p,
                        end: Position {
                            line: p.line,
                            column: p.column + utf16_len(&name),
                        },
                        element: None,
                    });
                    return;
                }
            }
        }
    }

    fn label(&self, id: Eid) -> String {
        let e = self.el(id);
        e.name.clone().unwrap_or_else(|| e.kind.clone())
    }

    /// The visibility and the owner of `m` when a feature chain written in `from` cannot reach it
    /// (KerML 7.3.4.6: only visible memberships): a private member is visible inside its owner
    /// only, a protected one also inside the owner's specializations (KerML 7.3.2.3). Silent when
    /// a supertype of an enclosing element cannot be resolved.
    fn hidden_from(&self, from: Eid, m: Eid) -> Option<(&'static str, Eid)> {
        use crate::model::Visibility;
        let (vis, protected) = match self.el(m).visibility {
            Some(Visibility::Private) => ("private", false),
            Some(Visibility::Protected) => ("protected", true),
            _ => return None,
        };
        let owner = self.ws.owner(m)?;
        let mut cur = Some(from);
        while let Some(c) = cur {
            if c == owner || (protected && self.may_specialize(c, owner)) {
                return None;
            }
            cur = self.ws.owner(c);
        }
        Some((vis, owner))
    }

    /// Whether `el` specializes, is typed by or redefines `general`, directly or not; also true
    /// when one of its supertypes cannot be resolved.
    fn may_specialize(&self, el: Eid, general: Eid) -> bool {
        let mut seen = HashSet::from([el]);
        let mut todo = vec![el];
        while let Some(t) = todo.pop() {
            if t == general {
                return true;
            }
            let x = self.el(t);
            let texts: HashSet<&String> = x
                .type_names
                .iter()
                .chain(&x.specializes)
                .chain(&x.subsets)
                .chain(&x.redefines)
                .collect();
            let sups = self.r.supertypes(t);
            if sups.len() < texts.len() {
                return true;
            }
            todo.extend(sups.into_iter().filter(|s| seen.insert(*s)));
        }
        false
    }

    /// True when an enclosing element's header names an end `first ::> ...` (as in
    /// `connect a ::> x.p to b ::> y.q { flow a.v to b.v; }`).
    fn declared_end(&self, id: Eid, first: &str) -> bool {
        let mut cur = Some(id);
        while let Some(c) = cur {
            let e = self.el(c);
            let end = e.body_span.map_or(e.span.end, |b| b.start);
            let header = &self.text[e.span.start..end.max(e.span.start)];
            for (i, _) in header.match_indices("::>") {
                let w = header[..i].trim_end();
                if w.ends_with(first) && !is_word(w.as_bytes()[..w.len() - first.len()].last()) {
                    return true;
                }
            }
            cur = self.ws.owner(c);
        }
        false
    }

    fn walk_expression_refs(&self, id: Eid, out: &mut Vec<(String, usize, String)>) {
        let e = self.el(id);
        for r in &e.expression_refs {
            let first = split_qualified(&r.name)
                .into_iter()
                .next()
                .unwrap_or_default();
            let first = unquote_name(&first);
            if self.in_scope_names(id, &first) {
                continue;
            }
            if let Some(head) = self.r.resolve(&r.name, id) {
                if let Some(m) = (!self.ws.is_library(id))
                    .then(|| self.missing_chain_member(id, head, r.span.end))
                    .flatten()
                {
                    out.push((m.message(), m.offset, m.name));
                }
                continue;
            }
            if self.ws.is_declared_name(&first) {
                continue;
            }
            if self.may_be_inherited(&r.name, id, true) {
                continue;
            }
            out.push((
                format!(
                    "Unresolved name '{}' in expression: no element with that name is visible here",
                    r.name
                ),
                r.span.start,
                r.name.clone(),
            ));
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

    // ------------------------------------------------------------ chain members in expressions

    /// The first member of a feature chain in an expression (`head.a.b`, `head_end` is where the
    /// head's name ends) that the head's type, its supertypes, redefinitions and library types do
    /// not have. Silent (`None`) whenever the head, a segment's type or a supertype cannot be
    /// resolved: a false warning is worse than a miss. A member that is not visible from `from`
    /// (the element the expression is written in) is reported too.
    fn missing_chain_member(&self, from: Eid, head: Eid, head_end: usize) -> Option<MissingMember> {
        let mut cur = head;
        let mut pos = head_end;
        let bytes = self.text.as_bytes();
        let mut label = self.el(head).name.clone().unwrap_or_default();
        loop {
            if bytes.get(pos) != Some(&b'.') {
                return None;
            }
            let start = pos + 1;
            let (name, end) = read_member(self.text, start)?;
            // `a.f(x)` calls a function, `a.b` followed by `::` is a qualified name.
            if matches!(bytes.get(end), Some(b'(') | Some(b':')) {
                return None;
            }
            let c = self.el(cur);
            if !(c.is_usage || c.is_definition) || c.kind == "alias" {
                return None;
            }
            match self.member_of(cur, &name) {
                Lookup::Found(m) => {
                    let m = match self.hidden_from(from, m) {
                        None => m,
                        // A visible member of the same name in another supertype is the one meant.
                        Some(hidden) => match self.visible_member(from, cur, &name) {
                            Some(v) => v,
                            None => {
                                return Some(MissingMember {
                                    name,
                                    offset: start,
                                    owner: label,
                                    types: Vec::new(),
                                    hidden: Some((hidden.0, self.label(hidden.1))),
                                })
                            }
                        },
                    };
                    cur = m;
                    pos = end;
                    label = format!("{label}.{name}");
                }
                Lookup::Unknown => return None,
                Lookup::Missing => {
                    let types: Vec<String> = c
                        .type_names
                        .iter()
                        .chain(&c.specializes)
                        .chain(&c.subsets)
                        .cloned()
                        .collect();
                    return Some(MissingMember {
                        name,
                        offset: start,
                        owner: label,
                        types,
                        hidden: None,
                    });
                }
            }
        }
    }

    fn visible_member(&self, from: Eid, el: Eid, name: &str) -> Option<Eid> {
        let mut all: Vec<Eid> = self.closure(el).0.into_iter().collect();
        all.sort_by_key(|t| (t.doc, t.el));
        all.into_iter()
            .flat_map(|t| self.ws.members(t).collect::<Vec<_>>())
            .find(|m| {
                self.el(*m).name.as_deref() == Some(name) && self.hidden_from(from, *m).is_none()
            })
    }

    /// Look `name` up in `el`: its own and nested members, and those of its types, supertypes,
    /// subsetted and redefined features, library ones included.
    fn member_of(&self, el: Eid, name: &str) -> Lookup {
        let mut seen: HashSet<Eid> = HashSet::from([el]);
        let mut todo = vec![el];
        while let Some(t) = todo.pop() {
            let x = self.el(t);
            // Behaviors, connections, messages and the like bring members (start, done,
            // payloads, parameters) in ways this lookup does not follow: stay silent.
            if !CHAIN_KINDS.contains(&x.kind.as_str())
                && !(x.is_definition && self.ws.is_library(t))
            {
                return Lookup::Unknown;
            }
            let named = |m: Eid| {
                let y = self.el(m);
                y.kind != "import"
                    && (y.name.as_deref() == Some(name)
                        || y.short_name.as_deref() == Some(name)
                        || y.redefines
                            .iter()
                            .any(|r| unquote_name(r.rsplit("::").next().unwrap_or(r)) == name)
                        || (y.name.is_none()
                            && y.ends.iter().chain(&y.references).any(|r| {
                                split_chain(r).and_then(|v| v.last().map(|l| unquote_name(l)))
                                    == Some(name.to_string())
                            })))
            };
            if let Some(m) = self.ws.members(t).find(|m| named(*m)) {
                return Lookup::Found(m);
            }
            if let Some(m) = self.redefinition_member(t, name) {
                return Lookup::Found(m);
            }
            // A usage that names no type at all is typed only by what its kind implies.
            if x.is_usage
                && x.type_names.is_empty()
                && x.specializes.is_empty()
                && x.subsets.is_empty()
                && x.redefines.is_empty()
                && x.references.is_empty()
            {
                return Lookup::Unknown;
            }
            // A redefinition without a type takes its type from the redefined feature, which
            // lives in the owner's supertypes: not followed here.
            if !x.redefines.is_empty() && x.type_names.is_empty() {
                return Lookup::Unknown;
            }
            // An alias or an unusual shape in a member list could hide the name.
            if self
                .ws
                .members(t)
                .any(|m| matches!(self.el(m).kind.as_str(), "alias") && self.el(m).name.is_none())
            {
                return Lookup::Unknown;
            }
            // What every feature of this kind specializes without writing it.
            if !self.ws.is_library(t) {
                let base = match x.kind.as_str() {
                    "part" | "part def" => "Parts::Part",
                    "item" | "item def" => "Items::Item",
                    "port" | "port def" => "Ports::Port",
                    _ => "Base::DataValue",
                };
                match self.r.resolve(base, t) {
                    Some(b) => {
                        // Inside the base type itself (a library definition): not judged.
                        let mut up = Some(t);
                        while let Some(o) = up {
                            if o == b
                                || (self.el(o).qualified_name.is_some()
                                    && self.el(o).qualified_name == self.el(b).qualified_name)
                            {
                                return Lookup::Unknown;
                            }
                            up = self.ws.owner(o);
                        }
                        if seen.insert(b) {
                            todo.push(b);
                        }
                    }
                    None => return Lookup::Unknown,
                }
            }
            for s in x
                .type_names
                .iter()
                .chain(&x.specializes)
                .chain(&x.subsets)
                .chain(&x.redefines)
                .chain(&x.references)
            {
                if !is_plain_qualified(s) {
                    return Lookup::Unknown;
                }
                match self.r.resolve(s, t) {
                    Some(sup) => {
                        if seen.insert(sup) {
                            todo.push(sup);
                        }
                    }
                    None => return Lookup::Unknown,
                }
            }
        }
        Lookup::Missing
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
            self.walk_duplicates(root, out);
        }
    }

    /// Whether a member takes part in the `duplicate-name` rule. A name taken from a redefined
    /// feature is not declared here, and imports and aliases are left out.
    fn declares_name(&self, m: Eid) -> bool {
        let e = self.el(m);
        !e.name_implicit
            && e.alias_for.is_none()
            && e.import_info.is_none()
            && e.kind != "unknown"
            && (e.is_definition || e.is_usage || e.kind.ends_with("package"))
    }

    /// KerML `Membership::isDistinguishableFrom`, on the metaclasses: members of unrelated kinds
    /// may share a name (a part and an action). Definitions and packages are all compared with each
    /// other, which is stricter than KerML: a reference by name finds only one of them.
    fn kinds_clash(&self, a: Eid, b: Eid) -> bool {
        let (a, b) = (self.el(a), self.el(b));
        if a.is_usage || b.is_usage {
            return a.is_usage
                && b.is_usage
                && (kind_conforms(&a.kind, &b.kind) || kind_conforms(&b.kind, &a.kind));
        }
        true
    }

    /// Two members of one element with the same name or short name: one warning for each
    /// duplicate, at the later declaration.
    fn walk_duplicates(&self, id: Eid, out: &mut Vec<Diagnostic>) {
        let mut seen: HashMap<&str, Vec<Eid>> = HashMap::new();
        for m in self.ws.members(id) {
            self.walk_duplicates(m, out);
            if !self.declares_name(m) {
                continue;
            }
            let me = self.el(m);
            let mut dup = None;
            for n in [&me.name, &me.short_name].into_iter().flatten() {
                let list = seen.entry(n).or_default();
                match list.iter().find(|f| **f != m && self.kinds_clash(**f, m)) {
                    Some(f) => dup = dup.or(Some((n, *f))),
                    None => list.push(m),
                }
            }
            let Some((n, f)) = dup else { continue };
            let first = self.el(f);
            let owner = self.el(id);
            let place = match &owner.qualified_name {
                Some(q) => format!("'{q}'"),
                None => format!("this {}", owner.kind),
            };
            let kind = |e: &Element| match e.direction {
                Some(d) => format!("{} parameter", d.as_str()),
                None => e.kind.clone(),
            };
            let fix = match (me.direction, first.direction) {
                (Some(a), Some(b)) if a != b => "rename one, or declare one `inout` parameter",
                _ => "rename or remove one",
            };
            self.report(
                out,
                DUPLICATE_CODE,
                m,
                format!(
                    "{place} has two members named '{n}': the {} at line {} and the {} at line {}. References to the name find only one of them; {fix}",
                    kind(first),
                    first.span.start_pos.line + 1,
                    kind(me),
                    me.span.start_pos.line + 1,
                ),
            );
            if let Some(d) = out.last_mut() {
                d.severity = Severity::Warning;
            }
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
            .chain(&x.redefines)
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

    /// Whether `id` is typed by a conjugated port definition (`~P`); a feature that writes no type
    /// (`port :>> p;`, `port x :> p;`) is, when a feature it redefines or subsets is.
    fn conjugated(&self, id: Eid, depth: usize) -> bool {
        let e = self.el(id);
        if e.type_conjugated.iter().any(|c| *c) {
            return true;
        }
        e.type_names.is_empty()
            && depth < 8
            && self
                .r
                .supertypes_of(id)
                .into_iter()
                .any(|t| self.conjugated(t, depth + 1))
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
                        && !self.ws.is_declared_name(&unquote_name(r))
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
                    let conjugated_owner = self.conjugated(owner, 0);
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

/// Split `a::b.c[1].d` into `["a::b", "c", "d"]` (multiplicities dropped); `None` when the text
/// is not a plain feature chain (expressions, arguments, `~`, `@`).
fn split_chain(t: &str) -> Option<Vec<String>> {
    let mut segs = vec![String::new()];
    let mut quoted = false;
    let mut depth = 0u32;
    for c in t.chars() {
        match c {
            '\'' => {
                quoted = !quoted;
                if depth == 0 {
                    segs.last_mut()?.push(c);
                }
            }
            _ if quoted => segs.last_mut()?.push(c),
            '[' => depth += 1,
            ']' => depth = depth.checked_sub(1)?,
            _ if depth > 0 => {}
            '.' => segs.push(String::new()),
            c if c.is_alphanumeric() || c == '_' || c == ':' || c == '$' => {
                segs.last_mut()?.push(c)
            }
            _ => return None,
        }
    }
    (!quoted && segs.iter().all(|s| !s.is_empty())).then_some(segs)
}

/// Features every action, state or transition has without declaring them.
const IMPLICIT_FEATURES: &[&str] = &["start", "done", "initial", "entry", "exit", "do"];

/// Kinds whose members are exactly what they, their types and supertypes declare.
const CHAIN_KINDS: &[&str] = &[
    "part",
    "part def",
    "item",
    "item def",
    "port",
    "port def",
    "attribute",
    "attribute def",
];

enum Lookup {
    Found(Eid),
    Missing,
    Unknown,
}

pub(crate) struct MissingMember {
    pub name: String,
    pub offset: usize,
    owner: String,
    types: Vec<String>,
    /// The visibility and the owner of the member that exists but is not visible here.
    hidden: Option<(&'static str, String)>,
}

impl MissingMember {
    fn message(&self) -> String {
        if let Some((vis, owner)) = &self.hidden {
            return format!(
                "Unresolved name '{}' in expression: it is {vis} in '{owner}' and not visible here",
                self.name
            );
        }
        let ty = if self.types.is_empty() {
            String::new()
        } else {
            format!(" (typed by {})", self.types.join(", "))
        };
        format!(
            "Unresolved name '{}' in expression: it is not a member of '{}'{ty}",
            self.name, self.owner
        )
    }
}

/// The identifier after a `.` in an expression: a plain or a quoted name. `None` for anything
/// else (`{`, `?`, `metadata`, a number, a space).
fn read_member(text: &str, start: usize) -> Option<(String, usize)> {
    let rest = text.get(start..)?;
    let mut it = rest.char_indices();
    let (_, c0) = it.next()?;
    if c0 == '\'' {
        let close = rest[1..].find('\'')? + 1;
        return Some((unquote_name(&rest[..=close]), start + close + 1));
    }
    if !(c0.is_alphabetic() || c0 == '_') {
        return None;
    }
    let len = rest
        .char_indices()
        .find(|(_, c)| !(c.is_alphanumeric() || *c == '_'))
        .map_or(rest.len(), |(i, _)| i);
    let name = &rest[..len];
    if name == "metadata" {
        return None;
    }
    Some((name.to_string(), start + len))
}

/// The first unresolved member of a feature chain written in `from`, after `head_end` in `text` (the head
/// resolved to `head`); the message names the member and what it was looked up in. Used by
/// `sysml_set_expression` so it refuses what `sysml check` would warn about.
pub(crate) fn unresolved_chain_member(
    ws: &Workspace,
    r: &Resolver<'_>,
    text: &str,
    from: Eid,
    head: Eid,
    head_end: usize,
) -> Option<String> {
    let lines = Lines::new(text);
    let v = Validator {
        ws,
        r,
        lines: &lines,
        text,
    };
    v.missing_chain_member(from, head, head_end)
        .map(|m| format!("{}.{}", m.owner, m.name))
}
