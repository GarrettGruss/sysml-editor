//! Navigation queries over a workspace: element and reference at an offset, definition,
//! references, rename edits, document symbols and workspace symbol search. No LSP types here;
//! offsets are bytes into the document text the caller supplies.

use crate::model::names::{quote_name, unquote_name};
use crate::resolve::Resolver;
use crate::workspace::{Eid, Workspace};
use std::collections::HashSet;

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
    start: usize,
    end: usize,
}

pub struct Nav<'a> {
    ws: &'a Workspace,
    r: Resolver<'a>,
    text: &'a dyn Fn(&str) -> Option<&'a str>,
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
        }
    }

    fn occurrences(&self, doc: u32) -> Vec<RefOcc> {
        let Some(text) = (self.text)(self.ws.uri(doc)) else {
            return Vec::new();
        };
        let mut out = Vec::new();
        for i in 0..self.ws.tree(doc).elements.len() {
            let id = self.ws.eid(doc, i);
            let e = self.ws.el(id);
            let scope = self.ws.owner(id).unwrap_or(id);
            let mut used = HashSet::new();
            let mut add = |name: &str, from: usize, to: usize, out: &mut Vec<RefOcc>| {
                if let Some(s) = find_free(text, name, from, to, &used, e.import_info.is_some()) {
                    used.insert(s);
                    out.push(RefOcc {
                        scope,
                        start: s,
                        end: s + name.len(),
                    });
                }
            };
            if let Some(info) = &e.import_info {
                add(&info.target, e.span.start, e.span.end, &mut out);
                continue;
            }
            let from = e.name_span.map_or(e.span.start, |s| s.end);
            let to = e.body_span.map_or(e.span.end, |s| s.start);
            for list in [
                &e.type_names,
                &e.specializes,
                &e.subsets,
                &e.redefines,
                &e.references,
            ] {
                for n in list {
                    add(n, from, to, &mut out);
                }
            }
            if let Some(a) = &e.alias_for {
                add(a, from, e.span.end, &mut out);
            }
            for n in &e.ends {
                add(n, e.span.start, e.span.end, &mut out);
            }
            for x in &e.expression_refs {
                out.push(RefOcc {
                    scope: id,
                    start: x.span.start,
                    end: x.span.end,
                });
            }
        }
        out
    }

    /// Resolve the written name up to and including segment `k`.
    fn resolve_prefix(&self, raw: &str, occ: &RefOcc, k: usize) -> Option<Eid> {
        let segs = segments(raw);
        let mut names: Vec<String> = Vec::new();
        for (s, e) in segs.iter().take(k + 1) {
            let seg = &raw[*s..*e];
            names.push(if seg == "$" {
                seg.to_string()
            } else {
                quote_name(&unquote_name(seg))
            });
        }
        let name = names.join("::");
        self.r.resolve(&name, occ.scope).or_else(|| {
            self.r
                .resolve(&name, self.ws.owner(occ.scope).unwrap_or(occ.scope))
        })
    }

    /// Each resolved segment of every reference written in `doc`.
    fn resolved_segments(&self, doc: u32) -> Vec<(Eid, usize, usize)> {
        let Some(text) = (self.text)(self.ws.uri(doc)) else {
            return Vec::new();
        };
        let mut out = Vec::new();
        for occ in self.occurrences(doc) {
            let raw = &text[occ.start..occ.end];
            for (k, (s, e)) in segments(raw).into_iter().enumerate() {
                if let Some(t) = self.resolve_prefix(raw, &occ, k) {
                    out.push((t, occ.start + s, occ.start + e));
                }
            }
        }
        out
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
        self.resolved_segments(doc)
            .into_iter()
            .find(|(_, s, e)| *s <= offset && offset <= *e)
            .map(|(t, s, e)| Target::Reference(t, s, e))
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
            out.extend(self.decl_loc(target));
        }
        for (doc, d) in self.ws.workspace_docs() {
            for (t, s, e) in self.resolved_segments(doc) {
                if t == target {
                    out.push(Loc {
                        uri: d.uri.clone(),
                        start: s,
                        end: e,
                    });
                }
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
        let new_text = quote_name(new_name);
        let mut out = Vec::new();
        if let Some(l) = self.decl_loc(id) {
            out.push(TextEdit {
                uri: l.uri,
                start: l.start,
                end: l.end,
                new_text: new_text.clone(),
            });
        }
        for l in self.references(id, false) {
            let text = (self.text)(&l.uri).unwrap_or("");
            if unquote_name(&text[l.start..l.end]) == old {
                out.push(TextEdit {
                    uri: l.uri,
                    start: l.start,
                    end: l.end,
                    new_text: new_text.clone(),
                });
            }
        }
        out.sort_by(|a, b| (&a.uri, a.start).cmp(&(&b.uri, b.start)));
        out.dedup();
        Ok(out)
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

fn sym_kind(kind: &str) -> SymKind {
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
    const B: &str = "package App { import Lib::*; part e : Engine; part m : Lib::'My Part'; }";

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
