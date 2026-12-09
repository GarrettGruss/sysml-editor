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

/// Completion result: items (capped) and whether more matched than were returned.
#[derive(Debug, Clone, Default)]
pub struct Completions {
    pub items: Vec<CompletionItem>,
    pub incomplete: bool,
}

/// Most items returned for one request.
pub const MAX_ITEMS: usize = 200;

/// Whether `offset` is inside a comment or string literal.
fn in_trivia(text: &str, offset: usize) -> bool {
    use crate::syntax_kind::SyntaxKind as K;
    for t in crate::lexer::lex(text) {
        if t.start >= offset {
            break;
        }
        let s = &text[t.start..t.end];
        let inside = match t.kind {
            K::BlockComment => offset < t.end || !s.ends_with("*/"),
            K::LineComment => offset <= t.end,
            K::String => offset < t.end || s.len() < 2 || !s.ends_with('"'),
            _ => false,
        };
        if inside {
            return true;
        }
    }
    false
}

/// Resolve a qualifier such as `A::B`, `a.b` or `A::b.c`: the first part by scope rules, the
/// rest feature by feature.
fn resolve_chain(r: &Resolver, ws: &Workspace, qual: &str, from: Eid) -> Option<Eid> {
    let mut parts = qual.split('.');
    let mut cur = r.resolve(parts.next()?, from)?;
    for seg in parts {
        let name = seg.trim().trim_matches('\'');
        cur = reachable(r, ws, cur).into_iter().find(|m| {
            let e = ws.el(*m);
            e.name.as_deref() == Some(name) || e.short_name.as_deref() == Some(name)
        })?;
    }
    Some(cur)
}

/// Names and keywords valid at `offset` of `uri`. `text` is the current document text.
/// `manual`: completion was invoked by the user, not by a trigger character.
pub fn complete(ws: &Workspace, uri: &str, offset: usize, text: &str, manual: bool) -> Completions {
    complete_with(ws, &Resolver::new(ws), uri, offset, text, manual)
}

/// [`complete`] with a caller-owned resolver (kept across requests of one workspace revision).
pub fn complete_with(
    ws: &Workspace,
    r: &Resolver,
    uri: &str,
    offset: usize,
    text: &str,
    manual: bool,
) -> Completions {
    let b = text.as_bytes();
    let offset = offset.min(b.len());
    if in_trivia(text, offset) {
        return Completions::default();
    }
    let mut start = offset;
    while start > 0 && is_name_char(b[start - 1]) {
        start -= 1;
    }
    let prefix = text.get(start..offset).unwrap_or("").to_lowercase();
    // A single `:` trigger is not a qualifier.
    if !manual && start >= 1 && b[start - 1] == b':' && !(start >= 2 && b[start - 2] == b':') {
        return Completions::default();
    }
    let scope = scope_at(ws, uri, start);
    let sep = if start >= 2 && &b[start - 2..start] == b"::" {
        Some(2)
    } else if start >= 1 && b[start - 1] == b'.' {
        Some(1)
    } else {
        None
    };
    let mut out: Vec<CompletionItem> = Vec::new();
    let mut seen: HashSet<String> = HashSet::new();
    let mut capped = false;
    let mut push = |c: CompletionItem, out: &mut Vec<CompletionItem>| {
        if !c.label.to_lowercase().starts_with(&prefix) {
            return;
        }
        if out.len() >= MAX_ITEMS {
            capped = true;
        } else if seen.insert(c.label.clone()) {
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
            if let Some(target) = resolve_chain(r, ws, qual, from) {
                for m in reachable(r, ws, target) {
                    if let Some(c) = item(ws, m, "") {
                        push(c, &mut out);
                    }
                }
            }
        }
        return Completions {
            items: out,
            incomplete: capped,
        };
    }
    let mut cur = scope;
    while let Some(c) = cur {
        for m in reachable(r, ws, c) {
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
                for x in reachable(r, ws, t) {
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
        let Some(it) = item(ws, root, "") else {
            continue;
        };
        let expand = !prefix.is_empty() && it.label.to_lowercase().starts_with(&prefix);
        let pname = it.label.clone();
        push(it, &mut out);
        // `Package::Member` by qualified name, only once the typed word names the package.
        if expand {
            for m in ws.members(root) {
                if let Some(it) = item(ws, m, &format!("{pname}::")) {
                    push(it, &mut out);
                }
            }
        }
    }
    let kind = scope.map(|s| ws.el(s).kind.as_str());
    for k in keywords(kind) {
        let k = &k;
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
    Completions {
        items: out,
        incomplete: capped,
    }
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
    "flow def",
    "flow",
    "allocation def",
    "allocation",
    "dependency",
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
    "dependency",
];

/// Nested definitions, allowed in definition bodies.
const NESTED_DEFS: &[&str] = &[
    "part def",
    "attribute def",
    "item def",
    "port def",
    "action def",
    "state def",
    "connection def",
    "interface def",
    "requirement def",
    "constraint def",
    "calc def",
    "flow def",
    "allocation def",
    "enum def",
    "occurrence def",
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
    "terminate",
];

const CALC_KW: &[&str] = &[
    "calc",
    "attribute",
    "item",
    "ref",
    "in",
    "out",
    "inout",
    "return",
    "doc",
    "comment",
    "import",
    "assert",
    "constraint",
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
    "concern",
    "frame",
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

const CASE_KW: &[&str] = &[
    "subject",
    "objective",
    "actor",
    "include",
    "first",
    "then",
    "action",
    "perform",
    "attribute",
    "item",
    "ref",
    "doc",
    "comment",
    "import",
    "in",
    "out",
    "inout",
    "return",
];

const EXPRESSION_ONLY_KW: &[&str] = &["doc", "comment"];
const ENUM_KW: &[&str] = &["enum", "doc", "comment"];

/// Keywords that can start a member in a body of the given element kind (`None`: top level).
pub fn keywords(kind: Option<&str>) -> Vec<&'static str> {
    let k = kind.unwrap_or("package");
    let base: &[&str] = if matches!(k, "package" | "library package" | "namespace") {
        PACKAGE_KW
    } else if k.starts_with("constraint") {
        EXPRESSION_ONLY_KW
    } else if k == "enum def" {
        ENUM_KW
    } else if k.starts_with("use case")
        || k.starts_with("analysis")
        || k.starts_with("verification")
    {
        CASE_KW
    } else if k.starts_with("requirement") {
        REQUIREMENT_KW
    } else if k.starts_with("state") || k == "exhibit" {
        STATE_KW
    } else if k.starts_with("calc") {
        CALC_KW
    } else if k.starts_with("action") || k.starts_with("perform") {
        ACTION_KW
    } else {
        STRUCTURE_KW
    };
    let mut v: Vec<&'static str> = base.to_vec();
    if k.ends_with(" def") && std::ptr::eq(base, STRUCTURE_KW) {
        v.extend(NESTED_DEFS);
    }
    v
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
        let items = complete(&ws, uri, off, src, true).items;
        let labels: Vec<_> = items.iter().map(|i| i.label.as_str()).collect();
        assert!(labels.contains(&"Engine") && labels.contains(&"Car"));
        let off = src.find("part x; \n").unwrap() + 8;
        let items = complete(&ws, uri, off, src, true).items;
        let kw: Vec<_> = items
            .iter()
            .filter(|i| i.kind == CompletionKind::Keyword)
            .map(|i| i.label.as_str())
            .collect();
        assert!(kw.contains(&"part") && kw.contains(&"attribute") && !kw.contains(&"entry"));
    }

    fn labels(src: &str, at: usize, manual: bool) -> Vec<String> {
        let ws = ws_with(src);
        complete(&ws, "file:///a.sysml", at, src, manual)
            .items
            .into_iter()
            .map(|i| i.label)
            .collect()
    }

    #[test]
    fn no_completion_in_comments_or_strings() {
        let src = "package P {\n  // part\n  doc /* par */\n  part def A;\n}\n";
        assert!(labels(src, src.find("// part").unwrap() + 7, true).is_empty());
        assert!(labels(src, src.find("par */").unwrap() + 3, true).is_empty());
        assert!(!labels(src, src.find("  part def").unwrap() + 2, true).is_empty());
    }

    #[test]
    fn single_colon_trigger_is_ignored() {
        let src = "package P {\n  part def A;\n  part x :\n}\n";
        let at = src.find(":\n").unwrap() + 1;
        assert!(labels(src, at, false).is_empty());
        assert!(!labels(src, at, true).is_empty());
    }

    #[test]
    fn prefix_filter_and_cap() {
        let src = "package P {\n  part def Apple; part def Berry;\n  part x : A\n}\n";
        let l = labels(src, src.find("A\n").unwrap() + 1, true);
        assert!(l.contains(&"Apple".to_string()) && !l.contains(&"Berry".to_string()));
        let mut big = String::from("package P {\n");
        for i in 0..300 {
            big.push_str(&format!("part def N{i};\n"));
        }
        big.push_str("part x : N\n}\n");
        let ws = ws_with(&big);
        let c = complete(
            &ws,
            "file:///a.sysml",
            big.find("N\n}").unwrap() + 1,
            &big,
            true,
        );
        assert_eq!(c.items.len(), MAX_ITEMS);
        assert!(c.incomplete);
    }

    #[test]
    fn feature_chain_qualifier() {
        let src = "package P {\n  part def Wheel { attribute size; }\n  part def Car { part w : Wheel; }\n  part c : Car;\n  attribute q = c.w.\n}\n";
        let l = labels(src, src.find("c.w.").unwrap() + 4, true);
        assert!(l.contains(&"size".to_string()), "{l:?}");
    }

    #[test]
    fn keywords_per_context() {
        assert_eq!(keywords(Some("constraint def")), vec!["doc", "comment"]);
        assert_eq!(keywords(Some("enum def")), vec!["enum", "doc", "comment"]);
        assert!(keywords(Some("use case")).contains(&"objective"));
        assert!(!keywords(Some("requirement def")).contains(&"objective"));
        assert!(keywords(Some("requirement def")).contains(&"concern"));
        assert!(keywords(Some("calc def")).contains(&"return"));
        assert!(keywords(Some("action def")).contains(&"terminate"));
        assert!(keywords(Some("part def")).contains(&"flow def"));
        assert!(keywords(Some("package")).contains(&"allocation def"));
        assert!(keywords(Some("package")).contains(&"dependency"));
    }
}
