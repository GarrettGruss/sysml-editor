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
    tree_without(engine, ids, uri_of, parent, &|_| false)
}

/// `tree` leaving out the files `hidden` accepts (documents held in memory only).
pub fn tree_without(
    engine: &Engine,
    ids: &IdTable,
    uri_of: &dyn Fn(&str) -> String,
    parent: Option<&str>,
    hidden: &dyn Fn(&str) -> bool,
) -> Option<Value> {
    let nodes: Vec<Value> = match parent {
        None => {
            // Files in path order, each file's elements in source order: independent of load order.
            let mut docs: Vec<_> = engine
                .ws
                .workspace_docs()
                .map(|(_, d)| d)
                .filter(|d| !hidden(&d.uri))
                .collect();
            docs.sort_by_cached_key(|a| uri_of(&a.uri));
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
        "severity": d.severity.as_str(),
        "code": d.code,
        "message": d.message,
        "element": d.element,
    })
}

/// `model/validate`: the diagnostics of one file (`file` is its key) or of the whole workspace.
/// Files without problems are left out. Same codes and messages as `sysml validate`.
pub fn validate(engine: &Engine, uri_of: &dyn Fn(&str) -> String, file: Option<&str>) -> Value {
    validate_without(engine, uri_of, file, &|_| false)
}

/// `validate` leaving out the files `hidden` accepts (documents held in memory only).
pub fn validate_without(
    engine: &Engine,
    uri_of: &dyn Fn(&str) -> String,
    file: Option<&str>,
    hidden: &dyn Fn(&str) -> bool,
) -> Value {
    let mut all = match file {
        Some(f) => engine.diagnostics(&[f.to_string()]),
        None => engine.all_diagnostics(),
    };
    all.retain(|(k, _)| !hidden(k));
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
                Severity::Hint => {}
            }
        }
        files.push(
            json!({"uri": uri_of(k), "diagnostics": ds.iter().map(diagnostic).collect::<Vec<_>>()}),
        );
    }
    json!({"revision": engine.ws.revision(), "errors": errors, "warnings": warnings, "files": files})
}

/// Byte offset to UTF-16 offset/column conversion for one document text.
struct Utf16 {
    /// UTF-16 offset of every byte offset (length `len + 1`); empty means identity (no text).
    off: Vec<u32>,
    /// UTF-16 offset of the start of each line.
    lines: Vec<u32>,
}

impl Utf16 {
    fn new(text: Option<&str>) -> Utf16 {
        let Some(text) = text else {
            return Utf16 {
                off: Vec::new(),
                lines: Vec::new(),
            };
        };
        let mut off = Vec::with_capacity(text.len() + 1);
        let mut lines = vec![0u32];
        let mut u = 0u32;
        for ch in text.chars() {
            for _ in 0..ch.len_utf8() {
                off.push(u);
            }
            u += ch.len_utf16() as u32;
            if ch == '\n' {
                lines.push(u);
            }
        }
        off.push(u);
        Utf16 { off, lines }
    }

    fn at(&self, byte: usize) -> u32 {
        if self.off.is_empty() {
            byte as u32
        } else {
            self.off[byte.min(self.off.len() - 1)]
        }
    }

    fn line_of(&self, u: u32) -> u32 {
        self.lines.partition_point(|s| *s <= u).saturating_sub(1) as u32
    }

    fn range(&self, s: &crate::model::Span) -> Value {
        let (a, b) = (self.at(s.start), self.at(s.end));
        let (c1, c2) = if self.lines.is_empty() {
            // No text (library documents): the parser's own columns.
            (s.start_pos.column, s.end_pos.column)
        } else {
            (
                a - self.lines[s.start_pos.line as usize],
                b - self.lines[s.end_pos.line as usize],
            )
        };
        json!({
            "start": {"offset": a, "line": s.start_pos.line, "column": c1},
            "end": {"offset": b, "line": s.end_pos.line, "column": c2},
        })
    }
}

/// `model/documents`: the whole element model of the requested documents. `wanted` are
/// `(client uri, file key)` pairs, or `None` for every workspace document; those that are not
/// workspace documents are listed in `missing`.
pub fn documents(
    engine: &Engine,
    uri_of: &dyn Fn(&str) -> String,
    wanted: Option<&[(String, String)]>,
    library: bool,
) -> Value {
    documents_without(engine, uri_of, wanted, library, &|_| false)
}

/// `documents` whose list of all files leaves out those `hidden` accepts (documents held in
/// memory only).
pub fn documents_without(
    engine: &Engine,
    uri_of: &dyn Fn(&str) -> String,
    wanted: Option<&[(String, String)]>,
    library: bool,
    hidden: &dyn Fn(&str) -> bool,
) -> Value {
    use crate::workspace::Eid;
    let ws = &engine.ws;
    let mut slots: Vec<u32> = Vec::new();
    let mut missing: Vec<String> = Vec::new();
    match wanted {
        None => slots.extend(
            ws.workspace_docs()
                .filter(|(_, d)| !hidden(&d.uri))
                .map(|(s, _)| s),
        ),
        Some(w) => {
            for (client, key) in w {
                // A library document is asked for by its `sysml-library:` URI.
                let lib = || {
                    ws.library()
                        .docs
                        .iter()
                        .position(|d| d.uri == *client)
                        .map(|i| i as u32)
                };
                match ws.slot_of(key).or_else(lib) {
                    Some(s) => slots.push(s),
                    None => missing.push(client.clone()),
                }
            }
        }
    }
    if library {
        slots.extend(0..ws.library().docs.len() as u32);
    }
    let client_uri = |slot: u32| {
        if ws.is_library_doc(slot) {
            ws.uri(slot).to_string()
        } else {
            uri_of(ws.uri(slot))
        }
    };
    // Into another workspace document also the target's qualified name: that document can be
    // replaced without this one being sent again, and its element indices move then.
    let target = |from: u32, t: Eid| {
        if t.doc == from || ws.is_library_doc(t.doc) {
            json!([client_uri(t.doc), t.el])
        } else {
            json!([client_uri(t.doc), t.el, ws.el(t).qualified_name])
        }
    };
    let docs: Vec<Value> = engine.with_resolver(|r| {
        slots
            .iter()
            .map(|&slot| {
                let t = ws.tree(slot);
                let lib = ws.is_library_doc(slot);
                let key = ws.uri(slot);
                let text = if lib { None } else { engine.text(key) };
                let u = Utf16::new(text);
                let errors: Vec<Value> = if lib || text.is_none() {
                    Vec::new()
                } else {
                    engine
                        .errors(key)
                        .iter()
                        .map(|e| {
                            let o = u.at(e.offset);
                            let line = u.line_of(o);
                            json!({"line": line, "column": o - u.lines[line as usize], "message": e.message})
                        })
                        .collect()
                };
                let els: Vec<Value> = t
                    .elements
                    .iter()
                    .enumerate()
                    .map(|(i, e)| {
                        let me = Eid { doc: slot, el: i as u32 };
                        let mut resolved = serde_json::Map::new();
                        let mut names: Vec<&str> = Vec::new();
                        for list in [
                            &e.types,
                            &e.type_names,
                            &e.specializes,
                            &e.subsets,
                            &e.redefines,
                            &e.references,
                            &e.ends,
                            &e.payload_types,
                        ] {
                            names.extend(list.iter().map(String::as_str));
                        }
                        names.extend(e.alias_for.as_deref());
                        names.extend(e.import_info.as_ref().map(|i| i.target.as_str()));
                        names.extend(e.expression_refs.iter().map(|x| x.name.as_str()));
                        // Every written name, and each `::` prefix of it in the form the client's reference
                        // scan asks for (segments quoted as needed): the client resolves only through this table.
                        let mut keys: Vec<String> = Vec::new();
                        for n in names {
                            let segs = crate::model::names::split_qualified(n);
                            for i in 1..segs.len() {
                                keys.push(
                                    segs[..i]
                                        .iter()
                                        .map(|s| if s == "$" { s.clone() } else { crate::model::names::quote_name(s) })
                                        .collect::<Vec<_>>()
                                        .join("::"),
                                );
                            }
                            keys.push(n.to_string());
                        }
                        for n in keys {
                            if resolved.contains_key(&n) {
                                continue;
                            }
                            // A redefined feature is one the owner inherits, not a member of the same name.
                            let redefined = e.redefines.contains(&n).then(|| r.redefined(&n, me)).flatten();
                            if let Some(t) = redefined.or_else(|| r.resolve(&n, me)) {
                                resolved.insert(n, target(slot, t));
                            }
                        }
                        // Metadata tags (`#Tag` prefixes, `@Tag { }` members) are not in the lists above; the
                        // client needs them (DoDAF tables, tag checks). A member's tag resolves from its owner.
                        let src = text.and_then(|src| src.get(e.span.start..e.span.end));
                        let scope = match (e.kind == "metadata", e.owner) {
                            (true, Some(o)) => Eid { doc: slot, el: o as u32 },
                            _ => me,
                        };
                        // So does what `metadata X about A, B` names.
                        let tags = src.map(|s| crate::tools::tag_names(s, &e.kind)).unwrap_or_default();
                        let about = src.filter(|_| e.kind == "metadata").map(crate::tools::about_names);
                        for n in tags.into_iter().chain(about.unwrap_or_default()) {
                            if resolved.contains_key(&n) {
                                continue;
                            }
                            if let Some(t) = r.resolve(&n, scope) {
                                resolved.insert(n, target(slot, t));
                            }
                        }
                        let visibility = e.visibility.map(|v| match v {
                            crate::model::Visibility::Public => "public",
                            crate::model::Visibility::Private => "private",
                            crate::model::Visibility::Protected => "protected",
                        });
                        json!({
                            "kind": e.kind,
                            "isDefinition": e.is_definition,
                            "isUsage": e.is_usage,
                            "isReference": e.is_reference,
                            "name": e.name,
                            "shortName": e.short_name,
                            "nameImplicit": e.name_implicit,
                            "qualifiedName": e.qualified_name,
                            "owner": e.owner,
                            "members": e.children,
                            "types": e.types,
                            "typeNames": e.type_names,
                            "typeConjugated": e.type_conjugated,
                            "payloadTypes": e.payload_types,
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
                                "target": i.target, "wildcard": i.wildcard,
                                "recursive": i.recursive, "all": i.all,
                            })),
                            "documentation": text.and_then(|src| documentation(t, src, i)),
                            "range": u.range(&e.span),
                            "nameRange": e.name_span.as_ref().map(|s| u.range(s)),
                            "shortNameRange": e.short_name_span.as_ref().map(|s| u.range(s)),
                            "bodyRange": e.body_span.as_ref().map(|s| u.range(s)),
                            "expressionRefs": e.expression_refs.iter().map(|x| json!({"name": x.name, "range": u.range(&x.span)})).collect::<Vec<_>>(),
                            "scopeNames": e.scope_names,
                            "resolved": resolved,
                        })
                    })
                    .collect();
                json!({
                    "uri": client_uri(slot),
                    "library": lib,
                    "text": text,
                    "errors": errors,
                    "roots": t.roots,
                    "elements": els,
                })
            })
            .collect()
    });
    json!({"revision": ws.revision(), "documents": docs, "missing": missing})
}
