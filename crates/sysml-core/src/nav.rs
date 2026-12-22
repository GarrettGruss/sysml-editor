//! Navigation queries over a workspace: element and reference at an offset, definition,
//! references, rename edits, document symbols and workspace symbol search. No LSP types here;
//! offsets are bytes into the document text the caller supplies.

use crate::model::names::{quote_name, unquote_name};
use crate::model::ElementTree;
use crate::parser::{parse_with, Dialect};
use crate::resolve::Resolver;
use crate::workspace::{Eid, Workspace};
use std::cell::OnceCell;
use std::collections::{HashMap, HashSet};

/// A byte range in one document.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Loc {
    pub uri: String,
    pub start: usize,
    pub end: usize,
}

/// One text replacement.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct TextEdit {
    pub uri: String,
    pub start: usize,
    pub end: usize,
    pub new_text: String,
}

/// Coarse symbol kind; the language server maps it to its protocol's kinds.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum SymKind {
    Package,
    Definition,
    EnumDefinition,
    InterfaceDefinition,
    Usage,
    Attribute,
    Action,
    State,
    Requirement,
    Other,
}

/// A node of the document symbol tree.
#[derive(Debug, Clone)]
pub struct SymbolNode {
    pub name: String,
    pub detail: String,
    pub kind: SymKind,
    pub start: usize,
    pub end: usize,
    pub name_start: usize,
    pub name_end: usize,
    pub children: Vec<SymbolNode>,
}

/// A workspace symbol search hit.
#[derive(Debug, Clone)]
pub struct WorkspaceSymbol {
    pub name: String,
    pub container: Option<String>,
    pub kind: SymKind,
    pub loc: Loc,
}

/// Semantic token types, in legend order ([`SEM_TYPES`]).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum SemKind {
    Namespace = 0,
    Type = 1,
    Enum = 2,
    Interface = 3,
    Property = 4,
    EnumMember = 5,
    Function = 6,
    Decorator = 7,
}

/// The token type legend the server advertises; index = `SemKind as usize`.
pub const SEM_TYPES: [&str; 8] = [
    "namespace",
    "type",
    "enum",
    "interface",
    "property",
    "enumMember",
    "function",
    "decorator",
];
/// The token modifier legend; bit n = `SEM_MODIFIERS[n]`.
pub const SEM_MODIFIERS: [&str; 4] = ["declaration", "definition", "readonly", "defaultLibrary"];
pub const SEM_DECLARATION: u32 = 1;
pub const SEM_DEFINITION: u32 = 2;
pub const SEM_READONLY: u32 = 4;
pub const SEM_DEFAULT_LIBRARY: u32 = 8;

/// One semantic token: byte range, type and modifier bits.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct SemToken {
    pub start: usize,
    pub end: usize,
    pub kind: SemKind,
    pub modifiers: u32,
}

/// Token type and base modifiers for an element kind; `None` for kinds without a name token.
fn sem_class(kind: &str) -> Option<(SemKind, u32)> {
    Some(match kind {
        "package" | "library package" => (SemKind::Namespace, 0),
        "enum def" => (SemKind::Enum, 0),
        "enum" => (SemKind::EnumMember, SEM_READONLY),
        "interface def" | "port def" => (SemKind::Interface, 0),
        k if k.starts_with("metadata") => (SemKind::Decorator, 0),
        "import" | "alias" | "comment" | "doc" | "expose" => return None,
        k if k.ends_with(" def") => (SemKind::Type, 0),
        k if k.starts_with("action") || k.starts_with("calc") => (SemKind::Function, 0),
        _ => (SemKind::Property, 0),
    })
}

/// What the cursor is on.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Target {
    /// The declared name of an element.
    Declaration(Eid, usize, usize),
    /// A segment of a written reference that resolves to an element.
    Reference(Eid, usize, usize),
}

impl Target {
    pub fn element(&self) -> Eid {
        match self {
            Target::Declaration(e, ..) | Target::Reference(e, ..) => *e,
        }
    }
    pub fn range(&self) -> (usize, usize) {
        match self {
            Target::Declaration(_, s, e) | Target::Reference(_, s, e) => (*s, *e),
        }
    }
}

/// One written name occurrence in a document.
struct RefOcc {
    /// Lookup scope of the reference.
    scope: Eid,
    expr: bool,
    start: usize,
    end: usize,
}

/// One resolved segment of a written reference: the reference index entry.
#[derive(Debug, Clone)]
pub(crate) struct Site {
    uri: String,
    start: usize,
    end: usize,
    /// The element the segment resolves to (merged declarations collapse to one).
    target: Eid,
    /// Written in an expression (not part of a declaration header); rename leaves these alone,
    /// like the TypeScript edit planner.
    expr: bool,
}

pub struct Nav<'a> {
    ws: &'a Workspace,
    r: Resolver<'a>,
    text: &'a dyn Fn(&str) -> Option<&'a str>,
    /// Documents with syntax errors: rename does not touch references inside them.
    skip: HashSet<String>,
    index: OnceCell<Vec<Site>>,
}

fn is_word(b: Option<&u8>) -> bool {
    b.is_some_and(|c| c.is_ascii_alphanumeric() || *c == b'_')
}

fn find_free(
    text: &str,
    name: &str,
    from: usize,
    to: usize,
    used: &HashSet<usize>,
    trailing_colons_ok: bool,
) -> Option<usize> {
    let b = text.as_bytes();
    let mut search = from.min(text.len());
    while let Some(rel) = text.get(search..).and_then(|t| t.find(name)) {
        let i = search + rel;
        if i + name.len() > to {
            return None;
        }
        let before = if i == 0 { None } else { b.get(i - 1) };
        let colons = i >= 2 && &b[i - 2..i] == b"::";
        let after = b.get(i + name.len());
        let after_colons = b.get(i + name.len()..i + name.len() + 2) == Some(b"::");
        if !used.contains(&i)
            && !is_word(before)
            && !colons
            && before != Some(&b'.')
            && !is_word(after)
            && (trailing_colons_ok || !after_colons)
        {
            return Some(i);
        }
        search = i + 1;
        while !text.is_char_boundary(search) {
            search += 1;
        }
    }
    None
}

/// Segments of a written qualified name: (start, end) byte ranges relative to `raw`.
fn segments(raw: &str) -> Vec<(usize, usize)> {
    let b = raw.as_bytes();
    let mut out = Vec::new();
    let mut seg = 0;
    let mut i = 0;
    let mut quoted = false;
    while i < b.len() {
        match b[i] {
            b'\\' if quoted => i += 1,
            b'\'' => quoted = !quoted,
            b':' if !quoted && b.get(i + 1) == Some(&b':') => {
                out.push((seg, i));
                seg = i + 2;
                i += 1;
            }
            b'.' if !quoted => {
                out.push((seg, i));
                seg = i + 1;
            }
            _ => {}
        }
        i += 1;
    }
    out.push((seg, b.len()));
    out.retain(|(s, e)| s < e);
    out
}

impl<'a> Nav<'a> {
    /// `text` returns the current text of a workspace document by URI.
    pub fn new(ws: &'a Workspace, text: &'a dyn Fn(&str) -> Option<&'a str>) -> Nav<'a> {
        Nav {
            ws,
            r: Resolver::new(ws),
            text,
            skip: HashSet::new(),
            index: OnceCell::new(),
        }
    }

    /// Start from the memo tables of an earlier resolver of the same workspace revision.
    pub fn with_memo(mut self, memo: crate::resolve::ResolverMemo) -> Nav<'a> {
        let mut memo = memo;
        let valid = memo.revision() == self.ws.revision();
        let sites = memo.sites.take();
        self.r = Resolver::with_memo(self.ws, memo);
        if let (true, Some(sites)) = (valid, sites) {
            let _ = self.index.set(sites);
        }
        self
    }

    /// The resolver memo tables, to keep for the current workspace revision.
    pub fn into_memo(self) -> crate::resolve::ResolverMemo {
        let sites = self.index.into_inner();
        let mut memo = self.r.into_memo();
        memo.sites = sites;
        memo
    }

    /// Documents whose references rename must leave alone (they have syntax errors).
    pub fn with_skipped(mut self, skip: HashSet<String>) -> Nav<'a> {
        self.skip = skip;
        self
    }

    /// Whether two elements are both the project's own or both of a dependency: equal names across
    /// that line are different elements.
    fn same_side(&self, a: Eid, b: Eid) -> bool {
        self.ws.is_dependency_doc(a.doc) == self.ws.is_dependency_doc(b.doc)
    }

    /// One element for all declarations of a merged namespace.
    fn canon(&self, id: Eid) -> Eid {
        if self.ws.is_library(id) {
            return id;
        }
        match self.ws.el(id).qualified_name.as_deref() {
            Some(qn) => self
                .ws
                .with_qualified_name(qn)
                .into_iter()
                .find(|x| self.ws.el(*x).kind == self.ws.el(id).kind && self.same_side(*x, id))
                .unwrap_or(id),
            None => id,
        }
    }

    /// The declarations merged with `id` (all declarations of a namespace), or just `id`.
    fn decls(&self, id: Eid) -> Vec<Eid> {
        let e = self.ws.el(id);
        match e.qualified_name.as_deref() {
            Some(qn) if !self.ws.is_library(id) => {
                let all: Vec<Eid> = self
                    .ws
                    .with_qualified_name(qn)
                    .into_iter()
                    .filter(|x| self.ws.el(*x).kind == e.kind && self.same_side(*x, id))
                    .collect();
                if all.len() > 1 && all.contains(&id) {
                    all
                } else {
                    vec![id]
                }
            }
            _ => vec![id],
        }
    }

    /// A named, non-implicit member of `el` or of what it inherits.
    fn member_of(&self, el: Eid, seg: &str) -> Option<Eid> {
        let named = |m: Eid| {
            let e = self.ws.el(m);
            e.kind != "import"
                && e.kind != "alias"
                && !e.name_implicit
                && (e.name.as_deref() == Some(seg) || e.short_name.as_deref() == Some(seg))
        };
        if let Some(m) = self.ws.members(el).find(|m| named(*m)) {
            return Some(m);
        }
        // Members of the declared supertypes, transitively (like the TypeScript planner, even
        // where an own redefinition hides them from `inherited_members`).
        let mut seen = HashSet::from([el]);
        let mut layer = vec![el];
        for _ in 0..8 {
            let mut next = Vec::new();
            for x in layer {
                let xe = self.ws.el(x);
                let from = if xe.name_implicit {
                    x
                } else {
                    self.ws.owner(x).unwrap_or(x)
                };
                let mut supers = self.r.supertypes_of(x);
                supers.extend(xe.redefines.iter().filter_map(|t| self.r.resolve(t, from)));
                for t in supers {
                    if !seen.insert(t) {
                        continue;
                    }
                    if let Some(m) = self.ws.members(t).find(|m| named(*m)) {
                        return Some(m);
                    }
                    next.push(t);
                }
            }
            layer = next;
        }
        None
    }

    fn occurrences(&self, doc: u32) -> Vec<RefOcc> {
        let Some(text) = (self.text)(self.ws.uri(doc)) else {
            return Vec::new();
        };
        let mut out = Vec::new();
        for i in 0..self.ws.tree(doc).elements.len() {
            let id = self.ws.eid(doc, i);
            let e = self.ws.el(id);
            let scope = if e.name_implicit {
                id
            } else {
                self.ws.owner(id).unwrap_or(id)
            };
            let from = e.span.start;
            let to = e.body_span.map_or(e.span.end, |s| s.start);
            let own = |s: usize| {
                e.name_span.is_some_and(|n| n.start <= s && s < n.end)
                    || (e.short_name.is_some() && text[..s].ends_with('<'))
            };
            let trailing = e.import_info.is_some();
            let mut seen_text: HashSet<String> = HashSet::new();
            let mut texts: Vec<String> = Vec::new();
            let mut push = |n: &String| {
                if !n.is_empty() && seen_text.insert(n.clone()) {
                    texts.push(n.clone());
                }
            };
            if let Some(info) = &e.import_info {
                push(&info.target);
            } else {
                for list in [
                    &e.type_names,
                    &e.specializes,
                    &e.subsets,
                    &e.redefines,
                    &e.references,
                    &e.ends,
                ] {
                    list.iter().for_each(&mut push);
                }
                // `axleDrive ::> a.b.c` as an end: the chain after `::>` is a reference of its own.
                for n in &e.ends {
                    if let Some((_, tail)) = n.rsplit_once("::>") {
                        push(&tail.to_string());
                    }
                }
                e.alias_for.iter().for_each(&mut push);
            }
            // Like the TypeScript planner, every occurrence of the written text in the
            // declaration header counts, not only the one that introduced it.
            let mut used = HashSet::new();
            for name in texts {
                let mut at = from;
                while let Some(s) = find_free(text, name.as_str(), at, to, &used, trailing) {
                    used.insert(s);
                    at = s + name.len();
                    if own(s) {
                        continue;
                    }
                    out.push(RefOcc {
                        scope,
                        expr: false,
                        start: s,
                        end: s + name.len(),
                    });
                }
            }
            for x in &e.expression_refs {
                out.push(RefOcc {
                    scope: id,
                    expr: true,
                    start: x.span.start,
                    end: x.span.end,
                });
            }
        }
        out
    }

    /// What each segment of the written name `raw` resolves to (`None`: unresolved).
    fn resolve_segments(&self, raw: &str, scope: Eid) -> Vec<Option<Eid>> {
        let segs = segments(raw);
        let mut names: Vec<String> = Vec::new();
        let mut out: Vec<Option<Eid>> = Vec::new();
        for (i, (s, e)) in segs.iter().enumerate() {
            let seg = &raw[*s..*e];
            let plain = unquote_name(seg);
            names.push(if seg == "$" {
                seg.to_string()
            } else {
                quote_name(&plain)
            });
            let name = names.join("::");
            let mut hit = self.r.resolve(&name, scope);
            if hit.is_none() && seg != "$" {
                if i == 0 {
                    let mut s = Some(scope);
                    while let Some(x) = s {
                        hit = self.member_of(x, &plain);
                        if hit.is_some() {
                            break;
                        }
                        s = self.ws.owner(x);
                    }
                } else if let Some(Some(prev)) = out.get(i - 1) {
                    hit = self.member_of(*prev, &plain);
                }
            }
            out.push(hit);
        }
        out
    }

    /// Every resolved segment of every reference written in the workspace.
    fn sites(&self) -> &[Site] {
        self.index.get_or_init(|| {
            let mut out = Vec::new();
            for (doc, d) in self.ws.workspace_docs() {
                self.doc_sites(doc, &d.uri, None, &mut out);
            }
            out
        })
    }

    /// The resolved reference segments written in document `doc` (`uri`), only those whose
    /// reference overlaps the byte `range` when one is given.
    fn doc_sites(&self, doc: u32, uri: &str, range: Option<(usize, usize)>, out: &mut Vec<Site>) {
        let Some(text) = (self.text)(uri) else {
            return;
        };
        for occ in self.occurrences(doc) {
            if range.is_some_and(|(a, b)| occ.end <= a || occ.start >= b) {
                continue;
            }
            let raw = &text[occ.start..occ.end];
            let resolved = self.resolve_segments(raw, occ.scope);
            for ((s, e), t) in segments(raw).into_iter().zip(resolved) {
                if let Some(t) = t {
                    out.push(Site {
                        uri: uri.to_string(),
                        start: occ.start + s,
                        end: occ.start + e,
                        target: self.canon(t),
                        expr: occ.expr,
                    });
                }
            }
        }
    }

    /// The declaration name or resolved reference segment at `offset` of document `uri`.
    pub fn target_at(&self, uri: &str, offset: usize) -> Option<Target> {
        let doc = self.ws.slot_of(uri)?;
        let n = self.ws.tree(doc).elements.len();
        for i in 0..n {
            let id = self.ws.eid(doc, i);
            if let Some(ns) = self.ws.el(id).name_span {
                if ns.start <= offset && offset <= ns.end && ns.end > ns.start {
                    return Some(Target::Declaration(id, ns.start, ns.end));
                }
            }
        }
        self.sites()
            .iter()
            .find(|x| x.uri == uri && x.start <= offset && offset <= x.end)
            .map(|x| Target::Reference(x.target, x.start, x.end))
    }

    /// What the written name `raw` (a qualified name or feature chain) of element `id` resolves
    /// to: the element its last segment names, looked up from where `id` writes it.
    pub fn resolve_from(&self, raw: &str, id: Eid) -> Option<Eid> {
        let e = self.ws.el(id);
        let scope = if e.name_implicit {
            id
        } else {
            self.ws.owner(id).unwrap_or(id)
        };
        self.resolve_segments(raw, scope).pop().flatten()
    }

    /// Semantic tokens of document `uri` in source order: declared names and resolved
    /// reference segments, classified by the element they name. `range` limits the result to
    /// tokens overlapping it. Tokens never overlap; a name that spans lines is left out.
    pub fn semantic_tokens(&self, uri: &str, range: Option<(usize, usize)>) -> Vec<SemToken> {
        let Some(doc) = self.ws.slot_of(uri) else {
            return Vec::new();
        };
        let text = (self.text)(uri).unwrap_or("");
        let mut out: Vec<SemToken> = Vec::new();
        for i in 0..self.ws.tree(doc).elements.len() {
            let id = self.ws.eid(doc, i);
            let e = self.ws.el(id);
            let Some(ns) = e.name_span else { continue };
            if e.name_implicit || ns.end <= ns.start {
                continue;
            }
            let Some((kind, mut mods)) = sem_class(&e.kind) else {
                continue;
            };
            mods |= SEM_DECLARATION;
            if e.kind.ends_with(" def") {
                mods |= SEM_DEFINITION;
            }
            out.push(SemToken {
                start: ns.start,
                end: ns.end,
                kind,
                modifiers: mods,
            });
        }
        // Only this document's references (not the workspace-wide index: this runs on every
        // edit), and for a range request only those overlapping it.
        let mut sites = Vec::new();
        self.doc_sites(doc, uri, range, &mut sites);
        for x in &sites {
            let t = self.ws.el(x.target);
            let Some((kind, mut mods)) = sem_class(&t.kind) else {
                continue;
            };
            if self.ws.is_library(x.target) {
                mods |= SEM_DEFAULT_LIBRARY;
            }
            out.push(SemToken {
                start: x.start,
                end: x.end,
                kind,
                modifiers: mods,
            });
        }
        out.sort_by_key(|t| (t.start, t.end));
        let mut res: Vec<SemToken> = Vec::with_capacity(out.len());
        for t in out {
            if res.last().is_some_and(|l| t.start < l.end) {
                continue;
            }
            if t.end > text.len() || text.get(t.start..t.end).is_none_or(|s| s.contains('\n')) {
                continue;
            }
            if range.is_some_and(|(a, b)| t.end <= a || t.start >= b) {
                continue;
            }
            res.push(t);
        }
        res
    }

    /// Where the name at `offset` is declared. Nothing for library elements (they have no
    /// workspace file).
    pub fn definition(&self, uri: &str, offset: usize) -> Option<Loc> {
        let t = self.target_at(uri, offset)?;
        self.decl_loc(t.element())
    }

    fn decl_loc(&self, id: Eid) -> Option<Loc> {
        if self.ws.is_library(id) {
            return None;
        }
        let e = self.ws.el(id);
        let s = e.name_span.unwrap_or(e.span);
        Some(Loc {
            uri: self.ws.uri(id.doc).to_string(),
            start: s.start,
            end: s.end,
        })
    }

    /// All uses of `target`, plus its declaration when `include_declaration`.
    pub fn references(&self, target: Eid, include_declaration: bool) -> Vec<Loc> {
        let mut out = Vec::new();
        if include_declaration {
            for d in self.decls(target) {
                out.extend(self.decl_loc(d));
            }
        }
        let target = self.canon(target);
        for x in self.sites() {
            if x.target == target {
                out.push(Loc {
                    uri: x.uri.clone(),
                    start: x.start,
                    end: x.end,
                });
            }
        }
        out
    }

    /// The range that can be renamed at `offset`, or why it cannot.
    pub fn prepare_rename(&self, uri: &str, offset: usize) -> Result<Loc, String> {
        let t = self
            .target_at(uri, offset)
            .ok_or("nothing to rename here")?;
        self.check_renamable(t.element())?;
        let (s, e) = t.range();
        Ok(Loc {
            uri: uri.to_string(),
            start: s,
            end: e,
        })
    }

    fn check_renamable(&self, id: Eid) -> Result<(), String> {
        if self.ws.is_library(id) {
            return Err("library elements cannot be renamed".into());
        }
        if self.ws.el(id).name.is_none() || self.ws.el(id).name_implicit {
            return Err("this element has no declared name".into());
        }
        Ok(())
    }

    /// Edits renaming the element at `offset`: its declaration and every reference segment
    /// written with its name. The new name is quoted when it needs it.
    pub fn rename(
        &self,
        uri: &str,
        offset: usize,
        new_name: &str,
    ) -> Result<Vec<TextEdit>, String> {
        let t = self
            .target_at(uri, offset)
            .ok_or("nothing to rename here")?;
        let id = t.element();
        self.check_renamable(id)?;
        if new_name.is_empty() {
            return Err("the new name is empty".into());
        }
        let old = self.ws.el(id).name.clone().unwrap_or_default();
        if new_name == old {
            return Err(format!("the element is already named '{new_name}'"));
        }
        let decls = self.decls(id);
        if decls.iter().any(|d| self.ws.el(*d).name_span.is_none()) {
            return Err("a declaration has no name to change".into());
        }
        if self.collides(id, &decls, new_name) {
            return Err(format!(
                "cannot rename to '{new_name}': the scope already has a member with that name"
            ));
        }
        let new_text = quote_name(new_name);
        let mut out = Vec::new();
        for d in &decls {
            if let Some(l) = self.decl_loc(*d) {
                out.push(TextEdit {
                    uri: l.uri,
                    start: l.start,
                    end: l.end,
                    new_text: new_text.clone(),
                });
            }
        }
        let canon = self.canon(id);
        // Features that redefine the target without naming themselves carry its name: references to
        // them (also in feature chains) are references to the renamed name.
        let carriers = self.implicit_redefiners(canon, &old);
        self.check_unresolved_mentions(id, &old)?;
        for x in self.sites() {
            if (x.target != canon && !carriers.contains(&x.target))
                || x.expr
                || self.skip.contains(&x.uri)
            {
                continue;
            }
            let text = (self.text)(&x.uri).unwrap_or("");
            // References written with the short name are left alone.
            if unquote_name(&text[x.start..x.end]) == old {
                out.push(TextEdit {
                    uri: x.uri.clone(),
                    start: x.start,
                    end: x.end,
                    new_text: new_text.clone(),
                });
            }
        }
        out.sort_by(|a, b| (&a.uri, a.start).cmp(&(&b.uri, b.start)));
        out.dedup();
        self.check_resolution_preserved(&out)?;
        Ok(out)
    }

    /// Implicitly named features that (transitively) redefine `target` and so carry its name.
    fn implicit_redefiners(&self, target: Eid, name: &str) -> Vec<Eid> {
        let mut out: Vec<Eid> = Vec::new();
        loop {
            let mut grew = false;
            for (doc, d) in self.ws.workspace_docs() {
                for (i, e) in d.tree.elements.iter().enumerate() {
                    let id = self.ws.eid(doc, i);
                    if !e.name_implicit || e.name.as_deref() != Some(name) || out.contains(&id) {
                        continue;
                    }
                    if self
                        .r
                        .supertypes(id)
                        .iter()
                        .any(|s| *s == target || out.contains(s))
                    {
                        out.push(id);
                        grew = true;
                    }
                }
            }
            if !grew {
                return out;
            }
        }
    }

    /// A declaration reference that reads like the old name but resolves to nothing, inside a scope
    /// that specializes or redefines the element (or its owner): it may be a reference the rename
    /// would leave behind, so the rename is refused.
    fn check_unresolved_mentions(&self, id: Eid, old: &str) -> Result<(), String> {
        let mut roots = vec![id];
        roots.extend(self.ws.owner(id));
        let specializes = |start: Eid| -> bool {
            let mut seen = HashSet::new();
            let mut stack = vec![start];
            while let Some(e) = stack.pop() {
                if !seen.insert(e) {
                    continue;
                }
                if e != start && roots.contains(&e) {
                    return true;
                }
                stack.extend(self.r.supertypes(e));
            }
            false
        };
        for (doc, d) in self.ws.workspace_docs() {
            if self.skip.contains(&d.uri) {
                continue;
            }
            let Some(text) = (self.text)(&d.uri) else {
                continue;
            };
            for occ in self.occurrences(doc) {
                if occ.expr {
                    continue;
                }
                let raw = &text[occ.start..occ.end];
                let resolved = self.resolve_segments(raw, occ.scope);
                let hit = segments(raw)
                    .into_iter()
                    .zip(resolved)
                    .any(|((s, e), t)| t.is_none() && unquote_name(&raw[s..e]) == old);
                if !hit {
                    continue;
                }
                let mut cur = Some(occ.scope);
                while let Some(c) = cur {
                    if specializes(c) {
                        return Err(format!(
                            "'{raw}' at offset {} cannot be resolved and sits in a scope that specializes or redefines the element; the rename could leave it behind",
                            occ.start
                        ));
                    }
                    cur = self.ws.owner(c);
                }
            }
        }
        Ok(())
    }

    /// Where a site's target is declared, as a position that survives the edits.
    fn decl_key(&self, id: Eid) -> (String, usize) {
        let e = self.ws.el(id);
        let s = e.name_span.unwrap_or(e.span);
        (self.ws.uri(id.doc).to_string(), s.start)
    }

    /// Apply `edits` to a scratch copy of the workspace and refuse when any reference that
    /// resolves now would resolve to a different element or to nothing afterwards.
    fn check_resolution_preserved(&self, edits: &[TextEdit]) -> Result<(), String> {
        let map = |uri: &str, off: usize| -> Option<usize> {
            let mut delta: isize = 0;
            for e in edits.iter().filter(|e| e.uri == uri) {
                if off >= e.end {
                    delta += e.new_text.len() as isize - (e.end - e.start) as isize;
                } else if off > e.start {
                    return None;
                }
            }
            Some((off as isize + delta) as usize)
        };
        let mut scratch = Workspace::new(self.ws.library().clone());
        let mut texts: HashMap<String, String> = HashMap::new();
        for (_, d) in self.ws.workspace_docs() {
            let mut t = (self.text)(&d.uri).unwrap_or("").to_string();
            let mut mine: Vec<&TextEdit> = edits.iter().filter(|e| e.uri == d.uri).collect();
            mine.sort_by_key(|e| std::cmp::Reverse(e.start));
            for e in mine {
                t.replace_range(e.start..e.end, &e.new_text);
            }
            let ext = d.uri.rsplit('.').next().unwrap_or("");
            let parsed = parse_with(&t, Dialect::from_extension(ext));
            scratch.set_document(&d.uri, ElementTree::build(&parsed.cst));
            texts.insert(d.uri.clone(), t);
        }
        let get = |u: &str| texts.get(u).map(String::as_str);
        let after = Nav::new(&scratch, &get);
        let after_sites: HashMap<(&str, usize), (String, usize)> = after
            .sites()
            .iter()
            .filter(|x| !x.expr)
            .map(|x| ((x.uri.as_str(), x.start), after.decl_key(x.target)))
            .collect();
        let mut problems = Vec::new();
        for x in self
            .sites()
            .iter()
            .filter(|x| !x.expr && !self.skip.contains(&x.uri))
        {
            let Some(tok) = map(&x.uri, x.start) else {
                continue;
            };
            let (turi, toff) = self.decl_key(x.target);
            let Some(toff) = map(&turi, toff) else {
                continue;
            };
            let text = (self.text)(&x.uri).unwrap_or("");
            let name = &text[x.start..x.end];
            match after_sites.get(&(x.uri.as_str(), tok)) {
                None => problems.push(format!("'{name}' would no longer resolve")),
                Some(k) if *k != (turi, toff) => {
                    problems.push(format!("'{name}' would resolve to something else"))
                }
                _ => {}
            }
        }
        if problems.is_empty() {
            return Ok(());
        }
        let more = if problems.len() > 3 {
            format!(" (and {} more)", problems.len() - 3)
        } else {
            String::new()
        };
        Err(format!(
            "the edit would change what existing names refer to: {}{more}",
            problems[..problems.len().min(3)].join("; ")
        ))
    }

    /// Whether a sibling other than `decls` already has `name` as name or short name.
    fn collides(&self, id: Eid, decls: &[Eid], name: &str) -> bool {
        let same = |x: Eid| {
            let e = self.ws.el(x);
            !decls.contains(&x)
                && e.kind != "import"
                && e.kind != "expose"
                && (e.name.as_deref() == Some(name) || e.short_name.as_deref() == Some(name))
        };
        match self.ws.owner(id) {
            Some(o) => {
                let owners = match self.ws.el(o).qualified_name.as_deref() {
                    Some(qn) => self.ws.with_qualified_name(qn),
                    None => vec![o],
                };
                let owners = if owners.contains(&o) { owners } else { vec![o] };
                owners.iter().any(|ow| self.ws.members(*ow).any(same))
            }
            None => {
                self.ws.doc_roots(id.doc).any(same)
                    || self
                        .ws
                        .roots_named(name)
                        .into_iter()
                        .any(|x| !self.ws.is_library(x) && same(x))
            }
        }
    }

    /// The symbol tree of a document: named elements nested by ownership. Unnamed elements
    /// are skipped and their named children lifted.
    pub fn document_symbols(&self, uri: &str) -> Vec<SymbolNode> {
        let Some(doc) = self.ws.slot_of(uri) else {
            return Vec::new();
        };
        let mut out = Vec::new();
        for r in self.ws.doc_roots(doc) {
            self.symbols_of(r, &mut out);
        }
        out
    }

    fn symbols_of(&self, id: Eid, out: &mut Vec<SymbolNode>) {
        let e = self.ws.el(id);
        let mut kids = Vec::new();
        for m in self.ws.members(id) {
            self.symbols_of(m, &mut kids);
        }
        match (&e.name, e.name_implicit) {
            (Some(name), false) => {
                let ns = e.name_span.unwrap_or(e.span);
                out.push(SymbolNode {
                    name: name.clone(),
                    detail: e.kind.clone(),
                    kind: sym_kind(&e.kind),
                    start: e.span.start,
                    end: e.span.end,
                    name_start: ns.start,
                    name_end: ns.end,
                    children: kids,
                });
            }
            _ => out.extend(kids),
        }
    }

    /// Workspace elements whose name or qualified name contains `query` (case-insensitive) or
    /// matches it as a subsequence of the name, best matches first.
    pub fn workspace_symbols(&self, query: &str, limit: usize) -> Vec<WorkspaceSymbol> {
        let q = query.to_lowercase();
        let mut hits: Vec<(u8, WorkspaceSymbol)> = Vec::new();
        for (_, d) in self.ws.workspace_docs() {
            for e in &d.tree.elements {
                let (Some(name), false) = (&e.name, e.name_implicit) else {
                    continue;
                };
                let lname = name.to_lowercase();
                let qn = e.qualified_name.clone().unwrap_or_else(|| name.clone());
                let rank = if q.is_empty() || lname == q {
                    0
                } else if lname.starts_with(&q) {
                    1
                } else if lname.contains(&q) {
                    2
                } else if qn.to_lowercase().contains(&q) {
                    3
                } else if subsequence(&q, &lname) {
                    4
                } else {
                    continue;
                };
                let ns = e.name_span.unwrap_or(e.span);
                let container = e
                    .owner
                    .and_then(|o| d.tree.elements[o].qualified_name.clone());
                hits.push((
                    rank,
                    WorkspaceSymbol {
                        name: name.clone(),
                        container,
                        kind: sym_kind(&e.kind),
                        loc: Loc {
                            uri: d.uri.clone(),
                            start: ns.start,
                            end: ns.end,
                        },
                    },
                ));
            }
        }
        hits.sort_by(|a, b| (a.0, &a.1.name, &a.1.loc.uri).cmp(&(b.0, &b.1.name, &b.1.loc.uri)));
        hits.into_iter().take(limit).map(|h| h.1).collect()
    }
}

fn subsequence(q: &str, s: &str) -> bool {
    let mut it = s.chars();
    q.chars().all(|c| it.any(|x| x == c))
}

pub(crate) fn sym_kind(kind: &str) -> SymKind {
    match kind {
        "package" | "library package" => SymKind::Package,
        "enum def" => SymKind::EnumDefinition,
        "interface def" | "port def" => SymKind::InterfaceDefinition,
        "attribute" | "ref" | "enum" => SymKind::Attribute,
        "import" | "alias" | "comment" | "doc" => SymKind::Other,
        k if k.starts_with("requirement") || k.starts_with("constraint") => SymKind::Requirement,
        k if k.starts_with("action") || k.starts_with("calc") => {
            if k.ends_with(" def") {
                SymKind::Definition
            } else {
                SymKind::Action
            }
        }
        k if k.starts_with("state") => SymKind::State,
        k if k.ends_with(" def") => SymKind::Definition,
        _ => SymKind::Usage,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::model::ElementTree;
    use crate::parser::{parse_with, Dialect};
    use std::collections::HashMap;

    fn setup(files: &[(&str, &str)]) -> (Workspace, HashMap<String, String>) {
        let mut ws = Workspace::with_embedded_library();
        let mut texts = HashMap::new();
        for (u, t) in files {
            let p = parse_with(t, Dialect::SysML);
            ws.set_document(u, ElementTree::build(&p.cst));
            texts.insert(u.to_string(), t.to_string());
        }
        (ws, texts)
    }

    fn off(text: &str, needle: &str) -> usize {
        text.find(needle).unwrap() + 1
    }

    const A: &str = "package Lib { part def Engine; part def 'My Part'; }";
    const B: &str =
        "package App { private import Lib::*; part e : Engine; part m : Lib::'My Part'; }";

    #[test]
    fn semantic_tokens_classify_declarations_and_references() {
        let src = "package P { part def Engine; part e : Engine; enum def Color { enum red; } action run; part f : Parts::Part; }";
        let (ws, texts) = setup(&[("a", src)]);
        let get = |u: &str| texts.get(u).map(String::as_str);
        let nav = Nav::new(&ws, &get);
        let toks = nav.semantic_tokens("a", None);
        let find = |name: &str, nth: usize| {
            let mut idx = src.match_indices(name).map(|(i, _)| i);
            let at = idx.nth(nth).unwrap();
            *toks.iter().find(|t| t.start == at).unwrap()
        };
        let p = find("P", 0);
        assert_eq!(p.kind, SemKind::Namespace);
        assert_eq!(p.modifiers, SEM_DECLARATION);
        let def = find("Engine", 0);
        assert_eq!(def.kind, SemKind::Type);
        assert_eq!(def.modifiers, SEM_DECLARATION | SEM_DEFINITION);
        let usage = find("e :", 0);
        assert_eq!(usage.kind, SemKind::Property);
        assert_eq!(usage.modifiers, SEM_DECLARATION);
        let r = find("Engine", 1);
        assert_eq!((r.kind, r.modifiers), (SemKind::Type, 0));
        assert_eq!(find("Color", 0).kind, SemKind::Enum);
        let m = find("red", 0);
        assert_eq!(m.kind, SemKind::EnumMember);
        assert_ne!(m.modifiers & SEM_READONLY, 0);
        assert_eq!(find("run", 0).kind, SemKind::Function);
        let lib = find("Part;", 0);
        assert_eq!(lib.kind, SemKind::Type);
        assert_ne!(lib.modifiers & SEM_DEFAULT_LIBRARY, 0);
        assert!(toks.windows(2).all(|w| w[0].end <= w[1].start));
        // A range keeps only overlapping tokens.
        let at = src.find("Engine;").unwrap();
        let some = nav.semantic_tokens("a", Some((at, at + 6)));
        assert_eq!(some.len(), 1);
        assert!(nav.semantic_tokens("missing", None).is_empty());
    }

    #[test]
    fn definition_and_references_across_files() {
        let (ws, texts) = setup(&[("a", A), ("b", B)]);
        let get = |u: &str| texts.get(u).map(String::as_str);
        let nav = Nav::new(&ws, &get);
        let d = nav.definition("b", off(B, "Engine")).unwrap();
        assert_eq!(d.uri, "a");
        assert_eq!(&A[d.start..d.end], "Engine");
        let t = nav.target_at("a", off(A, "Engine")).unwrap();
        assert_eq!(nav.references(t.element(), true).len(), 2);
        let p = nav.definition("b", off(B, "Lib::'My")).unwrap();
        assert_eq!(&A[p.start..p.end], "Lib");
        let lib = nav.target_at("a", off(A, "Lib")).unwrap();
        assert_eq!(nav.references(lib.element(), false).len(), 2);
    }

    #[test]
    fn library_definition_is_none() {
        let src = "package P { part x : ScalarValues::Real; }";
        let (ws, texts) = setup(&[("c", src)]);
        let get = |u: &str| texts.get(u).map(String::as_str);
        let nav = Nav::new(&ws, &get);
        assert!(nav.definition("c", off(src, "Real")).is_none());
        assert!(nav.rename("c", off(src, "Real"), "X").is_err());
    }

    #[test]
    fn rename_quotes() {
        let (ws, texts) = setup(&[("a", A), ("b", B)]);
        let get = |u: &str| texts.get(u).map(String::as_str);
        let nav = Nav::new(&ws, &get);
        let ed = nav.rename("b", off(B, "Engine"), "Big Motor").unwrap();
        assert_eq!(ed.len(), 2);
        assert!(ed.iter().all(|e| e.new_text == "'Big Motor'"));
        let ed = nav.rename("a", off(A, "My Part"), "Plain").unwrap();
        assert_eq!(ed.len(), 2);
        assert!(ed.iter().all(|e| e.new_text == "Plain"));
        let ed = nav.rename("a", off(A, "Engine"), "part").unwrap();
        assert_eq!(ed[0].new_text, "'part'");
    }

    #[test]
    fn symbols() {
        let (ws, texts) = setup(&[("a", A), ("b", B)]);
        let get = |u: &str| texts.get(u).map(String::as_str);
        let nav = Nav::new(&ws, &get);
        let s = nav.document_symbols("a");
        assert_eq!(s.len(), 1);
        assert_eq!(s[0].kind, SymKind::Package);
        assert_eq!(s[0].children.len(), 2);
        assert_eq!(s[0].children[0].kind, SymKind::Definition);
        let w = nav.workspace_symbols("eng", 10);
        assert_eq!(w[0].name, "Engine");
        assert_eq!(w[0].container.as_deref(), Some("Lib"));
        assert!(nav.workspace_symbols("zzz", 10).is_empty());
        assert!(!nav.workspace_symbols("mypt", 10).is_empty());
    }
}
