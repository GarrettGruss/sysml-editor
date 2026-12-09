//! The model requests of the language server (design D124): `model/tree` (lazy, by ID),
//! `model/element` and `model/validate`. They return JSON values and use no LSP types; the server maps
//! file keys to client URIs through the `uri_of` argument.
//!
//! Elements are addressed by the stable IDs of the [`IdTable`] (sidecar reconciler, D126): a
//! rename or a move keeps the ID.

use crate::engine::Engine;
use crate::ids::IdTable;
use crate::model::{Element, ElementId, ElementTree};
use crate::validate::{Diagnostic, Severity};
use serde_json::{json, Value};

/// Kinds that the model tree does not list (as in the TypeScript tree).
const HIDDEN_KINDS: &[&str] = &["import", "expose", "comment", "doc"];

pub(crate) fn visible(e: &Element) -> bool {
    !HIDDEN_KINDS.contains(&e.kind.as_str())
}

/// The processed text of a `/* ... */` doc comment (the TypeScript `processDocComment`).
pub fn process_doc_comment(raw: &str) -> String {
    let mut s = raw;
    s = s.strip_prefix("/*").unwrap_or(s);
    s = s.strip_suffix("*/").unwrap_or(s);
    let lines: Vec<String> = s
        .split('\n')
        .map(|l| l.strip_suffix('\r').unwrap_or(l))
        .enumerate()
        .map(|(i, l)| {
            if i == 0 {
                l.trim_start_matches([' ', '\t']).to_string()
            } else {
                let t = l.trim_start_matches([' ', '\t']);
                match t.strip_prefix('*') {
                    Some(r) => r.strip_prefix([' ', '\t']).unwrap_or(r).to_string(),
                    None => t.to_string(),
                }
            }
        })
        .collect();
    let joined = lines.join("\n");
    let mut rest = joined.as_str();
    // Only blank lines at the start and whitespace at the end are dropped.
    while let Some(nl) = rest.find('\n') {
        if rest[..nl].trim_matches([' ', '\t']).is_empty() {
            rest = &rest[nl + 1..];
        } else {
            break;
        }
    }
    rest.trim_end().to_string()
}

/// Documentation of an element: its own text for `doc` and `comment` elements, else the text of
/// its first owned `doc` member.
pub(crate) fn documentation(tree: &ElementTree, source: &str, el: ElementId) -> Option<String> {
    let of = |e: &Element| {
        let text = source.get(e.span.start..e.span.end)?;
        let a = text.find("/*")?;
        let b = text.rfind("*/")? + 2;
        (b > a).then(|| process_doc_comment(&text[a..b]))
    };
    let e = &tree.elements[el];
    if e.kind == "doc" || e.kind == "comment" {
        return of(e);
    }
    e.children
        .iter()
        .map(|c| &tree.elements[*c])
        .find(|c| c.kind == "doc")
        .and_then(of)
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
    ids: &IdTable,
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
        "id": ids.id_of(file, el).unwrap_or_default(),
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
fn find(engine: &Engine, ids: &IdTable, id: &str) -> Option<(String, u32, ElementId)> {
    let (file, el) = ids.locate(id)?;
    let slot = engine.ws.slot_of(file)?;
    (el < engine.ws.tree(slot).elements.len()).then(|| (file.to_string(), slot, el))
}

/// `model/tree`: the visible root elements of every workspace file when `parent` is `None`,
/// else the visible children of the element `parent`. Returns `None` for an unknown ID.
pub fn tree(
    engine: &Engine,
    ids: &IdTable,
    uri_of: &dyn Fn(&str) -> String,
    parent: Option<&str>,
) -> Option<Value> {
    let nodes: Vec<Value> = match parent {
        None => {
            // Files in path order, each file's elements in source order: independent of load order.
            let mut docs: Vec<_> = engine.ws.workspace_docs().map(|(_, d)| d).collect();
            docs.sort_by(|a, b| a.uri.cmp(&b.uri));
            docs.into_iter()
                .flat_map(|d| {
                    d.tree
                        .roots
                        .iter()
                        .filter(|r| visible(&d.tree.elements[**r]))
                        .map(move |r| node(ids, uri_of, &d.uri, &d.tree, *r))
                })
                .collect()
        }
        Some(id) => {
            let (file, slot, el) = find(engine, ids, id)?;
            let t = engine.ws.tree(slot);
            t.elements[el]
                .children
                .iter()
                .filter(|c| visible(&t.elements[**c]))
                .map(|c| node(ids, uri_of, &file, t, *c))
                .collect()
        }
    };
    Some(json!({"revision": engine.ws.revision(), "nodes": nodes}))
}

/// `model/element`: the details of one element by ID (the information of the TypeScript
/// `Element`), or `None` for an unknown ID.
pub fn element(
    engine: &Engine,
    ids: &IdTable,
    uri_of: &dyn Fn(&str) -> String,
    id: &str,
) -> Option<Value> {
    let (file, slot, el) = find(engine, ids, id)?;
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
        "owner": e.owner.map(|o| ids.id_of(&file, o).unwrap_or_default()),
        "members": e.children.iter().filter(|c| visible(&t.elements[**c])).map(|c| ids.id_of(&file, *c).unwrap_or_default()).collect::<Vec<_>>(),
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
        "documentation": engine.text(&file).and_then(|src| documentation(t, src, el)),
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
