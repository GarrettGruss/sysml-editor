//! Hover and completion. No protocol types: the language server maps these to LSP.

use crate::nav::{sym_kind, Nav, SymKind};
use crate::resolve::Resolver;
use crate::workspace::{Eid, Workspace};
use std::collections::HashSet;

/// What hover shows for an element or reference.
#[derive(Debug, Clone)]
pub struct HoverInfo {
    pub kind: String,
    pub name: String,
    pub qualified_name: Option<String>,
    /// Labelled declared types and specializations, e.g. `("type", "Engine")`.
    pub relations: Vec<(&'static str, String)>,
    pub multiplicity: Option<String>,
    pub doc: Option<String>,
    pub library: bool,
    pub start: usize,
    pub end: usize,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum CompletionKind {
    Keyword,
    Symbol(SymKind),
}

#[derive(Debug, Clone)]
pub struct CompletionItem {
    pub label: String,
    pub kind: CompletionKind,
    pub detail: Option<String>,
    /// Text to insert when it differs from the label (quoted names).
    pub insert: Option<String>,
}

/// Hover information for the name at `offset`. `text` is the text of document `uri`.
pub fn hover(nav: &Nav, ws: &Workspace, uri: &str, offset: usize, text: &str) -> Option<HoverInfo> {
    let t = nav.target_at(uri, offset)?;
    let (start, end) = t.range();
    let id = t.element();
    let e = ws.el(id);
    let mut relations = Vec::new();
    let mut add = |label: &'static str, v: &[String]| {
        for x in v {
            relations.push((label, x.clone()));
        }
    };
    add("type", &e.types);
    add("specializes", &e.specializes);
    add("subsets", &e.subsets);
    add("redefines", &e.redefines);
    add("references", &e.references);
    let library = ws.is_library(id);
    let doc = if library {
        None
    } else {
        doc_text(ws, id, text, uri)
    };
    Some(HoverInfo {
        kind: e.kind.clone(),
        name: e.name.clone().unwrap_or_default(),
        qualified_name: e.qualified_name.clone(),
        relations,
        multiplicity: e.multiplicity.clone(),
        doc,
        library,
        start,
        end,
    })
}

/// The first doc comment of `id`, when `id` lives in `uri` whose text is `text`.
fn doc_text(ws: &Workspace, id: Eid, text: &str, uri: &str) -> Option<String> {
    if ws.uri(id.doc) != uri {
        return None;
    }
    let d = ws.members(id).find(|m| ws.el(*m).kind == "doc")?;
    let sp = ws.el(d).span;
    let raw = text.get(sp.start..sp.end)?;
    let a = raw.find("/*")?;
    let b = raw.rfind("*/")?;
    if b < a + 2 {
        return None;
    }
    let body: Vec<&str> = raw[a + 2..b]
        .lines()
        .map(|l| l.trim().trim_start_matches('*').trim())
        .collect();
    let s = body.join("\n").trim().to_string();
    (!s.is_empty()).then_some(s)
}

fn is_name_char(c: u8) -> bool {
    c.is_ascii_alphanumeric() || c == b'_' || c == b'\''
}

/// The innermost element whose body contains `offset` (strictly inside the braces).
fn scope_at(ws: &Workspace, uri: &str, offset: usize) -> Option<Eid> {
    let doc = ws.slot_of(uri)?;
    let mut best: Option<(usize, Eid)> = None;
    for i in 0..ws.tree(doc).elements.len() {
        let id = ws.eid(doc, i);
        if let Some(b) = ws.el(id).body_span {
            if b.start < offset && offset < b.end {
                let w = b.end - b.start;
                if best.is_none_or(|(bw, _)| w < bw) {
                    best = Some((w, id));
                }
            }
        }
    }
    best.map(|b| b.1)
}

fn item(ws: &Workspace, m: Eid, prefix: &str) -> Option<CompletionItem> {
    let e = ws.el(m);
    if e.name_implicit || matches!(e.kind.as_str(), "import" | "doc" | "comment" | "expose") {
        return None;
    }
    let name = e.name.as_ref()?;
    let label = format!("{prefix}{name}");
    let insert = needs_quote(name).then(|| format!("{prefix}'{name}'"));
    Some(CompletionItem {
        label,
        kind: CompletionKind::Symbol(sym_kind(&e.kind)),
        detail: Some(e.kind.clone()),
        insert,
    })
}

fn needs_quote(n: &str) -> bool {
    n.is_empty()
        || n.starts_with(|c: char| c.is_ascii_digit())
        || !n.chars().all(|c| c.is_alphanumeric() || c == '_')
}

/// Members reachable through `el`: own, inherited, and those of its library supertypes.
fn reachable(r: &Resolver, ws: &Workspace, el: Eid) -> Vec<Eid> {
    let mut out: Vec<Eid> = ws.members(el).collect();
    out.extend(r.inherited_members(el).into_iter().map(|m| m.member));
    let mut seen = HashSet::from([el]);
    let mut stack = r.supertypes_of(el);
    while let Some(t) = stack.pop() {
        if !seen.insert(t) {
            continue;
        }
        if ws.is_library(t) {
            out.extend(ws.members(t));
        }
        stack.extend(r.supertypes_of(t));
    }
    out
}

/// Names and keywords valid at `offset` of `uri`. `text` is the current document text.
pub fn complete(ws: &Workspace, uri: &str, offset: usize, text: &str) -> Vec<CompletionItem> {
    let r = Resolver::new(ws);
    let b = text.as_bytes();
    let mut start = offset.min(b.len());
    while start > 0 && is_name_char(b[start - 1]) {
        start -= 1;
    }
    let scope = scope_at(ws, uri, start);
    // A qualifier directly before the prefix: `X::` or `a.`.
    let sep = if start >= 2 && &b[start - 2..start] == b"::" {
        Some(2)
    } else if start >= 1 && b[start - 1] == b'.' {
        Some(1)
    } else {
        None
    };
    let mut out: Vec<CompletionItem> = Vec::new();
    let mut seen: HashSet<String> = HashSet::new();
    let mut push = |c: CompletionItem, out: &mut Vec<CompletionItem>| {
        if seen.insert(c.label.clone()) {
            out.push(c);
        }
    };
    if let Some(n) = sep {
        let mut q = start - n;
        while q > 0 && (is_name_char(b[q - 1]) || b[q - 1] == b':' || b[q - 1] == b'.') {
            q -= 1;
        }
        let qual = &text[q..start - n];
        let from = scope.or_else(|| ws.doc_roots(ws.slot_of(uri)?).next());
        if let Some(from) = from {
            if let Some(target) = r.resolve(qual, from) {
                for m in reachable(&r, ws, target) {
                    if let Some(c) = item(ws, m, "") {
                        push(c, &mut out);
                    }
                }
            }
        }
        return out;
    }
    // Lexical scopes outward, with wildcard imports and inherited members.
    let mut cur = scope;
    while let Some(c) = cur {
        for m in reachable(&r, ws, c) {
            if let Some(it) = item(ws, m, "") {
                push(it, &mut out);
            }
        }
        for m in ws.members(c) {
            let e = ws.el(m);
            if e.kind != "import" {
                continue;
            }
            let Some(info) = &e.import_info else { continue };
            if !info.wildcard {
                continue;
            }
            if let Some(t) = r.resolve(&info.target, c) {
                for x in reachable(&r, ws, t) {
                    if let Some(it) = item(ws, x, "") {
                        push(it, &mut out);
                    }
                }
            }
        }
        cur = ws.owner(c);
    }
    let mut roots: Vec<Eid> = Vec::new();
    for (slot, _) in ws.workspace_docs() {
        roots.extend(ws.doc_roots(slot));
    }
    for root in roots {
        if let Some(it) = item(ws, root, "") {
            push(it, &mut out);
        }
    }
    for root in ws.library_roots() {
        if let Some(it) = item(ws, root, "") {
            push(it, &mut out);
        }
        // One level down as `Package::Member`, so library types complete by qualified name.
        let pname = ws.el(root).name.clone().unwrap_or_default();
        for m in ws.members(root) {
            if let Some(it) = item(ws, m, &format!("{pname}::")) {
                push(it, &mut out);
            }
        }
    }
    let kind = scope.map(|s| ws.el(s).kind.as_str());
    for k in keywords(kind) {
        push(
            CompletionItem {
                label: (*k).to_string(),
                kind: CompletionKind::Keyword,
                detail: None,
                insert: None,
            },
            &mut out,
        );
    }
    out
}

const PACKAGE_KW: &[&str] = &[
    "package",
    "import",
    "alias",
    "doc",
    "comment",
    "part def",
    "part",
    "attribute def",
    "attribute",
    "item def",
    "item",
    "port def",
    "port",
    "action def",
    "action",
    "state def",
    "state",
    "connection def",
    "connection",
    "interface def",
    "interface",
    "requirement def",
    "requirement",
    "constraint def",
    "constraint",
    "enum def",
    "occurrence def",
    "occurrence",
    "view def",
    "view",
    "viewpoint def",
    "viewpoint",
    "analysis def",
    "analysis",
    "calc def",
    "calc",
    "use case def",
    "use case",
    "verification def",
    "verification",
    "metadata def",
    "private",
    "public",
    "protected",
    "abstract",
];

const STRUCTURE_KW: &[&str] = &[
    "part",
    "attribute",
    "item",
    "port",
    "ref",
    "action",
    "state",
    "connection",
    "interface",
    "requirement",
    "constraint",
    "calc",
    "perform",
    "exhibit",
    "connect",
    "bind",
    "flow",
    "allocate",
    "satisfy",
    "assert",
    "import",
    "alias",
    "doc",
    "comment",
    "in",
    "out",
    "inout",
    "redefines",
    "subsets",
    "private",
    "public",
    "protected",
    "abstract",
    "end",
];

const ACTION_KW: &[&str] = &[
    "action",
    "perform",
    "send",
    "accept",
    "assign",
    "if",
    "while",
    "loop",
    "for",
    "fork",
    "join",
    "merge",
    "decide",
    "first",
    "then",
    "succession",
    "bind",
    "flow",
    "ref",
    "attribute",
    "item",
    "in",
    "out",
    "inout",
    "doc",
    "comment",
    "import",
];

const STATE_KW: &[&str] = &[
    "entry",
    "do",
    "exit",
    "state",
    "transition",
    "accept",
    "then",
    "first",
    "if",
    "ref",
    "attribute",
    "item",
    "in",
    "out",
    "inout",
    "doc",
    "comment",
    "import",
];

const REQUIREMENT_KW: &[&str] = &[
    "subject",
    "actor",
    "stakeholder",
    "objective",
    "require",
    "assume",
    "constraint",
    "attribute",
    "doc",
    "comment",
    "import",
    "ref",
    "in",
    "out",
    "inout",
];

/// Keywords that can start a member in a body of the given element kind (`None`: top level).
pub fn keywords(kind: Option<&str>) -> &'static [&'static str] {
    match kind {
        None => PACKAGE_KW,
        Some("package" | "library package" | "namespace") => PACKAGE_KW,
        Some(k) if k.starts_with("state") || k == "exhibit" => STATE_KW,
        Some(k) if k.starts_with("action") || k.starts_with("perform") || k.starts_with("calc") => {
            ACTION_KW
        }
        Some(k) if k.starts_with("requirement") || k.starts_with("constraint") => REQUIREMENT_KW,
        Some(_) => STRUCTURE_KW,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::model::ElementTree;
    use crate::nav::Nav;
    use crate::parser::{parse_with, Dialect};

    fn ws_with(src: &str) -> Workspace {
        let mut ws = Workspace::with_embedded_library();
        let p = parse_with(src, Dialect::SysML);
        ws.set_document("file:///a.sysml", ElementTree::build(&p.cst));
        ws
    }

    const SRC: &str = "package P {\n  part def Engine {\n    doc /* Makes torque. */\n    attribute power;\n  }\n  part e : Engine[1];\n  part def Car { part x; }\n}\n";

    #[test]
    fn hover_shows_type_multiplicity_doc() {
        let ws = ws_with(SRC);
        let get = |_: &str| Some(SRC);
        let nav = Nav::new(&ws, &get);
        let h = hover(
            &nav,
            &ws,
            "file:///a.sysml",
            SRC.find("Engine[").unwrap() + 1,
            SRC,
        )
        .unwrap();
        assert_eq!(h.kind, "part def");
        assert_eq!(h.qualified_name.as_deref(), Some("P::Engine"));
        assert_eq!(h.doc.as_deref(), Some("Makes torque."));
        let h = hover(&nav, &ws, "file:///a.sysml", SRC.find("e :").unwrap(), SRC).unwrap();
        assert!(h.relations.contains(&("type", "Engine".to_string())));
        assert_eq!(h.multiplicity.as_deref(), Some("[1]"));
    }

    #[test]
    fn complete_members_and_keywords() {
        let src = "package P {\n  part def Engine { attribute power; }\n  part def Car { part x; \n  }\n  part y : P::\n}\n";
        let ws = ws_with(src);
        let uri = "file:///a.sysml";
        let off = src.find("P::\n").unwrap() + 3;
        let items = complete(&ws, uri, off, src);
        let labels: Vec<_> = items.iter().map(|i| i.label.as_str()).collect();
        assert!(labels.contains(&"Engine") && labels.contains(&"Car"));
        let off = src.find("part x; \n").unwrap() + 8;
        let items = complete(&ws, uri, off, src);
        let kw: Vec<_> = items
            .iter()
            .filter(|i| i.kind == CompletionKind::Keyword)
            .map(|i| i.label.as_str())
            .collect();
        assert!(kw.contains(&"part") && kw.contains(&"attribute") && !kw.contains(&"entry"));
    }
}
