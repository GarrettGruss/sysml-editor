//! The model requests of the language server (design D124): `model/tree` (lazy, by ID),
//! `model/element` and `model/validate`. They return JSON values and use no LSP types; the server maps
//! file keys to client URIs through the `uri_of` argument.
//!
//! Elements are addressed by a stable ID in the format of [`crate::ids`]. The [`IdBook`] keeps an
//! ID per (file, structural path) in memory: an ID survives edits that keep the element's kind,
//! name and place, and an element that is renamed or moved gets a new one until the sidecar
//! reconciler (D126) is wired into the server.

use crate::engine::Engine;
use crate::ids::mint_id;
use crate::model::{Element, ElementId, ElementTree};
use crate::validate::{Diagnostic, Severity};
use serde_json::{json, Value};
use std::cell::RefCell;
use std::collections::HashMap;

/// Kinds that the model tree does not list (as in the TypeScript tree).
const HIDDEN_KINDS: &[&str] = &["import", "expose", "comment", "doc"];

fn visible(e: &Element) -> bool {
    !HIDDEN_KINDS.contains(&e.kind.as_str())
}

fn name_of(e: &Element) -> &str {
    e.name.as_deref().or(e.short_name.as_deref()).unwrap_or("")
}

/// Segment of an element in its path: kind, name and the number of earlier siblings with both.
fn segment(tree: &ElementTree, siblings: &[ElementId], at: usize) -> String {
    let e = &tree.elements[siblings[at]];
    let n = siblings[..at]
        .iter()
        .filter(|s| {
            let o = &tree.elements[**s];
            o.kind == e.kind && name_of(o) == name_of(e)
        })
        .count();
    format!("{}:{}:{}", e.kind, name_of(e), n)
}

/// Structural path of every element of a tree (`/seg/seg/...`), indexed by element.
fn paths(tree: &ElementTree) -> Vec<String> {
    let mut out = vec![String::new(); tree.elements.len()];
    let mut stack: Vec<(Vec<ElementId>, String)> = vec![(tree.roots.clone(), String::new())];
    while let Some((sibs, prefix)) = stack.pop() {
        for i in 0..sibs.len() {
            let p = format!("{prefix}/{}", segment(tree, &sibs, i));
            let el = sibs[i];
            out[el] = p.clone();
            stack.push((tree.elements[el].children.clone(), p));
        }
    }
    out
}

#[derive(Default)]
struct Book {
    by_key: HashMap<(String, String), String>,
    by_id: HashMap<String, (String, String)>,
}

/// Stable element IDs for the model requests; interior mutability so requests can be `&self`.
#[derive(Default)]
pub struct IdBook(RefCell<Book>);

impl IdBook {
    fn id_for(&self, file: &str, path: &str) -> String {
        let mut b = self.0.borrow_mut();
        let key = (file.to_string(), path.to_string());
        if let Some(id) = b.by_key.get(&key) {
            return id.clone();
        }
        let mut id = mint_id().unwrap_or_else(|_| format!("e_{:012x}", b.by_key.len()));
        while b.by_id.contains_key(&id) {
            id = mint_id().unwrap_or_else(|_| format!("e_{:012x}", b.by_id.len() + 1));
        }
        b.by_key.insert(key.clone(), id.clone());
        b.by_id.insert(id.clone(), key);
        id
    }

    /// The (file, path) an ID was given to.
    fn locate(&self, id: &str) -> Option<(String, String)> {
        self.0.borrow().by_id.get(id).cloned()
    }

    /// The ID of one element (computing the path of that element only).
    fn id_of(&self, file: &str, tree: &ElementTree, el: ElementId) -> String {
        let mut chain = Vec::new();
        let mut cur = Some(el);
        while let Some(c) = cur {
            chain.push(c);
            cur = tree.elements[c].owner;
        }
        let mut path = String::new();
        for c in chain.iter().rev() {
            let sibs: &[ElementId] = match tree.elements[*c].owner {
                Some(o) => &tree.elements[o].children,
                None => &tree.roots,
            };
            let at = sibs.iter().position(|s| s == c).unwrap_or(0);
            path.push('/');
            path.push_str(&segment(tree, sibs, at));
        }
        self.id_for(file, &path)
    }
}

fn pos(p: crate::model::Position) -> Value {
    json!({"line": p.line, "character": p.column})
}

fn range(s: &crate::model::Span) -> Value {
    json!({"start": pos(s.start_pos), "end": pos(s.end_pos)})
}

const ICON_BASES: &[&str] = &[
    "part",
    "port",
    "attribute",
    "item",
    "action",
    "state",
    "requirement",
    "connection",
];

/// Icon key of an element, as the TypeScript tree names them.
pub fn icon_key(e: &Element) -> String {
    if matches!(e.kind.as_str(), "package" | "library package" | "namespace") {
        return "package".into();
    }
    if e.kind == "connect" {
        return "connection-usage".into();
    }
    match ICON_BASES
        .iter()
        .find(|b| e.kind.split(' ').any(|w| w == **b))
    {
        Some(b) => format!("{b}-{}", if e.is_definition { "def" } else { "usage" }),
        None => "element".into(),
    }
}

/// The one-line description the tree shows next to the label.
pub fn description(e: &Element) -> Option<String> {
    if e.is_definition {
        return Some(e.kind.clone());
    }
    if !e.types.is_empty() {
        let m = e
            .multiplicity
            .as_deref()
            .map(|m| format!(" {m}"))
            .unwrap_or_default();
        return Some(format!(": {}{m}", e.types.join(", ")));
    }
    if !e.ends.is_empty() {
        return Some(e.ends.join(" \u{2192} "));
    }
    e.multiplicity.clone()
}

fn file_name(uri: &str) -> &str {
    uri.rsplit('/').next().unwrap_or(uri)
}

fn node(
    book: &IdBook,
    uri_of: &dyn Fn(&str) -> String,
    file: &str,
    tree: &ElementTree,
    el: ElementId,
) -> Value {
    let e = &tree.elements[el];
    let root = e.owner.is_none();
    let d = if root {
        Some(file_name(file).to_string())
    } else {
        description(e)
    };
    json!({
        "id": book.id_of(file, tree, el),
        "kind": e.kind,
        "icon": icon_key(e),
        "label": e.name.as_deref().or(e.short_name.as_deref()).unwrap_or("<unnamed>"),
        "description": d,
        "qualifiedName": e.qualified_name,
        "uri": uri_of(file),
        "isRoot": root,
        "hasChildren": e.children.iter().any(|c| visible(&tree.elements[*c])),
        "range": range(&e.span),
        "selectionRange": range(e.name_span.as_ref().unwrap_or(&e.span)),
    })
}

/// Find the element an ID names: its file key, document slot and element index.
fn find(engine: &Engine, book: &IdBook, id: &str) -> Option<(String, u32, ElementId)> {
    let (file, path) = book.locate(id)?;
    let slot = engine.ws.slot_of(&file)?;
    let el = paths(engine.ws.tree(slot))
        .iter()
        .position(|p| *p == path)?;
    Some((file, slot, el))
}

/// `model/tree`: the visible root elements of every workspace file when `parent` is `None`,
/// else the visible children of the element `parent`. Returns `None` for an unknown ID.
pub fn tree(
    engine: &Engine,
    book: &IdBook,
    uri_of: &dyn Fn(&str) -> String,
    parent: Option<&str>,
) -> Option<Value> {
    let nodes: Vec<Value> = match parent {
        None => engine
            .ws
            .workspace_docs()
            .flat_map(|(_, d)| {
                d.tree
                    .roots
                    .iter()
                    .filter(|r| visible(&d.tree.elements[**r]))
                    .map(move |r| node(book, uri_of, &d.uri, &d.tree, *r))
            })
            .collect(),
        Some(id) => {
            let (file, slot, el) = find(engine, book, id)?;
            let t = engine.ws.tree(slot);
            t.elements[el]
                .children
                .iter()
                .filter(|c| visible(&t.elements[**c]))
                .map(|c| node(book, uri_of, &file, t, *c))
                .collect()
        }
    };
    Some(json!({"revision": engine.ws.revision(), "nodes": nodes}))
}

/// `model/element`: the details of one element by ID (the information of the TypeScript
/// `Element`), or `None` for an unknown ID.
pub fn element(
    engine: &Engine,
    book: &IdBook,
    uri_of: &dyn Fn(&str) -> String,
    id: &str,
) -> Option<Value> {
    let (file, slot, el) = find(engine, book, id)?;
    let t = engine.ws.tree(slot);
    let e = &t.elements[el];
    let visibility = e.visibility.map(|v| match v {
        crate::model::Visibility::Public => "public",
        crate::model::Visibility::Private => "private",
        crate::model::Visibility::Protected => "protected",
    });
    Some(json!({
        "id": id,
        "uri": uri_of(&file),
        "kind": e.kind,
        "isDefinition": e.is_definition,
        "isUsage": e.is_usage,
        "isReference": e.is_reference,
        "name": e.name,
        "shortName": e.short_name,
        "nameImplicit": e.name_implicit,
        "qualifiedName": e.qualified_name,
        "owner": e.owner.map(|o| book.id_of(&file, t, o)),
        "members": e.children.iter().filter(|c| visible(&t.elements[**c])).map(|c| book.id_of(&file, t, *c)).collect::<Vec<_>>(),
        "types": e.types,
        "typeNames": e.type_names,
        "typeConjugated": e.type_conjugated,
        "specializes": e.specializes,
        "subsets": e.subsets,
        "redefines": e.redefines,
        "references": e.references,
        "ends": e.ends,
        "multiplicity": e.multiplicity,
        "direction": e.direction.map(|d| d.as_str()),
        "visibility": visibility,
        "aliasFor": e.alias_for,
        "importInfo": e.import_info.as_ref().map(|i| json!({
            "target": i.target, "wildcard": i.wildcard, "recursive": i.recursive, "all": i.all,
        })),
        "range": range(&e.span),
        "nameRange": e.name_span.as_ref().map(range),
        "bodyRange": e.body_span.as_ref().map(range),
        "description": description(e),
        "icon": icon_key(e),
    }))
}

fn diagnostic(d: &Diagnostic) -> Value {
    json!({
        "range": {"start": pos(crate::model::Position { line: d.start.line, column: d.start.column }),
                  "end": pos(crate::model::Position { line: d.end.line, column: d.end.column })},
        "severity": match d.severity { Severity::Error => "error", Severity::Warning => "warning" },
        "code": d.code,
        "message": d.message,
        "element": d.element,
    })
}

/// `model/validate`: the diagnostics of one file (`file` is its key) or of the whole workspace.
/// Files without problems are left out. Same codes and messages as `sysml validate`.
pub fn validate(engine: &Engine, uri_of: &dyn Fn(&str) -> String, file: Option<&str>) -> Value {
    let all = match file {
        Some(f) => engine.diagnostics(&[f.to_string()]),
        None => engine.all_diagnostics(),
    };
    let (mut errors, mut warnings) = (0, 0);
    let mut files = Vec::new();
    for (k, ds) in &all {
        if ds.is_empty() {
            continue;
        }
        for d in ds {
            match d.severity {
                Severity::Error => errors += 1,
                Severity::Warning => warnings += 1,
            }
        }
        files.push(
            json!({"uri": uri_of(k), "diagnostics": ds.iter().map(diagnostic).collect::<Vec<_>>()}),
        );
    }
    json!({"revision": engine.ws.revision(), "errors": errors, "warnings": warnings, "files": files})
}
