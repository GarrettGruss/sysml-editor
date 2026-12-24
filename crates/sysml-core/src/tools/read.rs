//! The read tools: list files, element tree, element details, validate, relationship kinds,
//! delete impact and related elements (ports of `tools.ts`, `relationship-tools.ts`,
//! `impact-tools.ts` and `query-tools.ts`).

use super::{json_out, rel_path, Handled, ToolContext};
use crate::edit::behavior_model::guard_of;
use crate::edit::refscan::walk_references;
use crate::edit::{expression_text, format_delete_impact, relationship_kinds, Project};
use crate::model::names::split_qualified;
use crate::model::Element;
use crate::model_api::{documentation, visible};
use crate::resolve::Resolver;
use crate::workspace::Eid;
use serde_json::{json, Map, Value};
use std::collections::HashSet;

const DEFAULT_DEPTH: u64 = 2;
const NODE_CAP: usize = 500;
const PROBLEM_CAP: usize = 200;
const FILE_CAP: usize = 500;
const MEMBER_CAP: usize = 200;
const DECLARATION_CAP: usize = 20;

pub(super) fn call(ctx: &ToolContext, name: &str, a: &Value) -> Handled {
    let p = ctx.project;
    match name {
        "sysml_list_files" => list_files(ctx),
        "sysml_get_element_tree" => element_tree(p, a),
        "sysml_get_element" => get_element(ctx, a),
        "sysml_validate" => validate(ctx, a),
        "sysml_relationship_kinds" => kinds(p, a),
        "sysml_delete_impact" => delete_impact(ctx, a),
        "sysml_related_elements" => related(p, a),
        _ => Err(format!("Unknown tool \"{name}\".")),
    }
}

fn str_arg<'a>(a: &'a Value, k: &str) -> Option<&'a str> {
    a.get(k).and_then(Value::as_str)
}

/// 1-based inclusive line range of an element's declaration (also `startLine`/`endLine` of `sysml query`).
pub fn lines(e: &Element) -> (u32, u32) {
    let (s, en) = (e.span.start_pos, e.span.end_pos);
    let end = if en.column == 0 && en.line > s.line {
        en.line
    } else {
        en.line + 1
    };
    (s.line + 1, end)
}

fn type_of(e: &Element) -> Option<String> {
    (!e.types.is_empty()).then(|| e.types.join(", "))
}

fn set(m: &mut Map<String, Value>, k: &str, v: Option<impl Into<Value>>) {
    if let Some(v) = v {
        m.insert(k.to_string(), v.into());
    }
}

fn visible_children(p: &Project, e: Eid) -> Vec<Eid> {
    p.ws.members(e).filter(|m| visible(p.el(*m))).collect()
}

fn closest_prefix(p: &Project, qn: &str) -> String {
    let segs = split_qualified(qn);
    for i in (1..segs.len()).rev() {
        let prefix = segs[..i].join("::");
        if let Some(hit) = p.ws.with_qualified_name(&prefix).first() {
            let names: Vec<String> = visible_children(p, *hit)
                .iter()
                .filter_map(|m| {
                    let e = p.el(*m);
                    e.name.clone().or_else(|| e.short_name.clone())
                })
                .take(20)
                .collect();
            let members = if names.is_empty() {
                String::new()
            } else {
                format!(" (members: {})", names.join(", "))
            };
            return format!("Closest existing prefix: \"{prefix}\"{members}.");
        }
    }
    "No prefix of that name exists; call sysml_list_files or sysml_get_element_tree without a root to see the top-level packages.".to_string()
}

/// The elements with a qualified name, or the sentence that names the closest prefix.
fn lookup(p: &Project, qn: &str) -> Result<Vec<Eid>, String> {
    let hits = p.ws.with_qualified_name(qn);
    if hits.is_empty() {
        return Err(format!(
            "No element with qualified name \"{qn}\". {}",
            closest_prefix(p, qn)
        ));
    }
    Ok(hits)
}

/// The first element with a qualified name, for the tools that take one element.
pub(super) fn find_one(p: &Project, qn: &str) -> Result<Eid, String> {
    p.ws.with_qualified_name(qn).first().copied().ok_or_else(|| {
        format!("No element with qualified name \"{qn}\". Use sysml_get_element_tree to find qualified names.")
    })
}

fn list_files(ctx: &ToolContext) -> Handled {
    let p = ctx.project;
    let mut files: Vec<(String, Value)> = p
        .docs
        .iter()
        .map(|d| {
            let roots: Vec<Value> = d
                .tree
                .roots
                .iter()
                .map(|r| &d.tree.elements[*r])
                .filter(|e| visible(e) && e.name.is_some())
                .map(|e| json!(e.name))
                .collect();
            (
                d.file.clone(),
                json!({"path": d.file, "rootPackages": roots, "hasSyntaxErrors": d.errors > 0}),
            )
        })
        .collect();
    files.sort_by(|a, b| a.0.cmp(&b.0));
    let files: Vec<Value> = files.into_iter().map(|f| f.1).collect();
    if files.len() > FILE_CAP {
        let note = format!("Showing the first {FILE_CAP} of {} files (sorted by path). Use sysml_get_element_tree to browse packages instead.", files.len());
        return json_out(json!({"files": &files[..FILE_CAP], "note": note}));
    }
    json_out(json!({"files": files}))
}

fn tree_node(p: &Project, e: Eid) -> Map<String, Value> {
    let el = p.el(e);
    let mut n = Map::new();
    n.insert("kind".into(), json!(el.kind));
    if let Some(qn) = &el.qualified_name {
        n.insert("qualifiedName".into(), json!(qn));
    } else {
        let ends: Vec<String> = if el.kind == "import" {
            match &el.import_info {
                Some(i) => vec![import_end(i)],
                None => el.ends.clone(),
            }
        } else {
            el.ends.clone()
        };
        let owner = p.ws.owner(e).and_then(|o| p.el(o).qualified_name.clone());
        n.insert(
            "locator".into(),
            json!({"owner": owner, "kind": el.kind, "ends": ends}),
        );
    }
    set(&mut n, "name", el.name.clone());
    set(&mut n, "direction", el.direction.map(|d| d.as_str()));
    let mut ty = type_of(el);
    // A metadata usage names its metadata type in its text (`@Name;`, `metadata x : Name;`).
    if ty.is_none() && el.kind == "metadata" {
        if let Some(doc) = p.doc_of(e) {
            let body = doc.text[el.span.start..el.span.end].trim_start();
            let body = body.strip_prefix('@').or_else(|| {
                body.strip_prefix("metadata").filter(|b| {
                    !b.chars()
                        .next()
                        .is_some_and(|c| c.is_alphanumeric() || c == '_')
                })
            });
            ty = body.and_then(|b| metadata_type(b.trim_start()));
        }
    }
    set(&mut n, "type", ty);
    if !el.specializes.is_empty() {
        n.insert("specializes".into(), json!(el.specializes));
    }
    if el.qualified_name.is_none() {
        if let Some(t) = statement_summary(&el.kind, &el.ends, &el.payload_types) {
            n.insert("summary".into(), json!(t));
        }
        if el.kind == "flow" && !el.payload_types.is_empty() {
            n.insert("items".into(), json!(el.payload_types));
        }
    }
    if el.kind != "metadata" {
        let names = annotation_names(p, e);
        if !names.is_empty() {
            n.insert("metadata".into(), json!(names));
        }
    }
    n
}

/// An unnamed relationship statement read as text: `connect a to b`, `satisfy R by s`, ...
fn statement_summary(kind: &str, ends: &[String], items: &[String]) -> Option<String> {
    let [a, b] = ends else { return None };
    Some(match kind {
        "connect" | "connection" => format!("connect {a} to {b}"),
        "interface" => format!("interface {a} to {b}"),
        "flow" if items.is_empty() => format!("flow from {a} to {b}"),
        "flow" => format!("flow of {} from {a} to {b}", items.join(", ")),
        "satisfy" => format!("satisfy {a} by {b}"),
        "allocation" => format!("allocate {a} to {b}"),
        "bind" => format!("bind {a} = {b}"),
        _ => return None,
    })
}

fn import_end(i: &crate::model::ImportInfo) -> String {
    let tail = match (i.wildcard, i.recursive) {
        (true, true) => "::*::**",
        (true, false) => "::*",
        (false, true) => "::**",
        (false, false) => "",
    };
    format!("{}{tail}", i.target)
}

fn element_tree(p: &Project, a: &Value) -> Handled {
    let depth = a
        .get("depth")
        .and_then(Value::as_u64)
        .unwrap_or(DEFAULT_DEPTH);
    let mut roots: Vec<Eid> = Vec::new();
    if let Some(root) = str_arg(a, "root") {
        roots = lookup(p, root)?
            .into_iter()
            .filter(|e| visible(p.el(*e)))
            .collect();
    } else {
        let mut docs: Vec<&crate::edit::Doc> = p.docs.iter().collect();
        docs.sort_by(|a, b| a.uri.cmp(&b.uri));
        for d in docs {
            if d.errors > 0 {
                continue;
            }
            for r in p.ws.doc_roots(d.slot) {
                if visible(p.el(r)) {
                    roots.push(r);
                }
            }
        }
    }
    // Breadth first over an arena so the nodes can be filled in place.
    struct Slot {
        node: Map<String, Value>,
        kids: Vec<usize>,
    }
    let mut arena: Vec<Slot> = Vec::new();
    let mut queue: Vec<(Eid, usize, u64)> = Vec::new();
    let mut top: Vec<usize> = Vec::new();
    let mut count = 0usize;
    let mut cap_hit = false;
    for r in roots {
        if count >= NODE_CAP {
            cap_hit = true;
            break;
        }
        arena.push(Slot {
            node: tree_node(p, r),
            kids: vec![],
        });
        count += 1;
        top.push(arena.len() - 1);
        queue.push((r, arena.len() - 1, 1));
    }
    let mut i = 0;
    while i < queue.len() {
        let (el, slot, level) = queue[i];
        i += 1;
        let kids = visible_children(p, el);
        if kids.is_empty() {
            continue;
        }
        if level >= depth {
            arena[slot].node.insert("truncated".into(), json!(true));
            arena[slot]
                .node
                .insert("childCount".into(), json!(kids.len()));
            continue;
        }
        arena[slot].node.insert("children".into(), json!([]));
        for k in &kids {
            if count >= NODE_CAP {
                cap_hit = true;
                arena[slot].node.insert("truncated".into(), json!(true));
                arena[slot]
                    .node
                    .insert("childCount".into(), json!(kids.len()));
                break;
            }
            arena.push(Slot {
                node: tree_node(p, *k),
                kids: vec![],
            });
            count += 1;
            let child = arena.len() - 1;
            arena[slot].kids.push(child);
            queue.push((*k, child, level + 1));
        }
    }
    fn build(arena: &[Slot], i: usize) -> Value {
        let mut n = arena[i].node.clone();
        if n.contains_key("children") {
            n.insert(
                "children".into(),
                Value::Array(arena[i].kids.iter().map(|k| build(arena, *k)).collect()),
            );
        }
        Value::Object(n)
    }
    let nodes: Vec<Value> = top.iter().map(|t| build(&arena, *t)).collect();
    let mut result = Map::new();
    result.insert("nodes".into(), Value::Array(nodes));
    if cap_hit {
        result.insert("note".into(), json!(format!("Node cap of {NODE_CAP} reached; some elements are omitted. Request a subtree with `root` (a qualifiedName from this result) or use a smaller depth.")));
    }
    json_out(Value::Object(result))
}

/// The `#Tag` prefixes and `@Name` / `metadata Name` members of an element as written.
fn annotation_names(p: &Project, e: Eid) -> Vec<String> {
    let Some(doc) = p.doc_of(e) else {
        return vec![];
    };
    let el = p.el(e);
    let mut out = Vec::new();
    let head = &doc.text[el.span.start..el.span.end];
    // Leading `#Name` prefixes: `\s*#\s*(name)` repeated from the start of the declaration.
    let name_char = |c: char| !(c.is_whitespace() || "#;{}:".contains(c));
    let mut rest = head;
    loop {
        let t = rest.trim_start();
        let Some(after) = t.strip_prefix('#') else {
            break;
        };
        let after = after.trim_start();
        let mut end = 0;
        let cs: Vec<(usize, char)> = after.char_indices().collect();
        let mut i = 0;
        while i < cs.len() {
            let (b, c) = cs[i];
            if c == ':' && cs.get(i + 1).map(|x| x.1) == Some(':') {
                i += 2;
                end = cs.get(i).map_or(after.len(), |x| x.0);
            } else if name_char(c) {
                i += 1;
                end = cs.get(i).map_or(after.len(), |x| x.0);
            } else {
                let _ = b;
                break;
            }
        }
        if end == 0 {
            break;
        }
        out.push(after[..end].to_string());
        rest = &after[end..];
    }
    for m in p.ws.members(e) {
        let me = p.el(m);
        if me.kind != "metadata" || m.doc != e.doc {
            continue;
        }
        let body = doc.text[me.span.start..me.span.end].trim_start();
        let body = if let Some(b) = body.strip_prefix('@') {
            b
        } else if let Some(b) = body.strip_prefix("metadata") {
            if b.chars()
                .next()
                .is_some_and(|c| c.is_alphanumeric() || c == '_')
            {
                continue;
            }
            b
        } else {
            continue;
        };
        if let Some(n) = metadata_type(body.trim_start()) {
            out.push(n);
        }
    }
    out
}

/// `(?:[^\s;{}:]+\s*(?::|typed\s+by)\s*)?((?:[^\s;{}:]|::)+)` from the start of `s`.
fn metadata_type(s: &str) -> Option<String> {
    let plain = |c: char| !(c.is_whitespace() || ";{}:".contains(c));
    let run = |s: &str| -> usize {
        let cs: Vec<(usize, char)> = s.char_indices().collect();
        let (mut i, mut end) = (0, 0);
        while i < cs.len() {
            if cs[i].1 == ':' && cs.get(i + 1).map(|x| x.1) == Some(':') {
                i += 2;
            } else if plain(cs[i].1) {
                i += 1;
            } else {
                break;
            }
            end = cs.get(i).map_or(s.len(), |x| x.0);
        }
        end
    };
    // Optional `name :` or `name typed by` prefix.
    let first: usize = s.find(|c: char| !plain(c)).unwrap_or(s.len());
    if first > 0 {
        let after = s[first..].trim_start();
        let tail = if let Some(t) = after.strip_prefix("typed") {
            t.strip_prefix(|c: char| c.is_whitespace())
                .map(|t| t.trim_start())
                .and_then(|t| t.strip_prefix("by"))
        } else if after.starts_with("::") {
            None
        } else {
            after.strip_prefix(':')
        };
        if let Some(t) = tail {
            let t = t.trim_start();
            let n = run(t);
            if n > 0 {
                return Some(t[..n].to_string());
            }
        }
    }
    let n = run(s);
    (n > 0).then(|| s[..n].to_string())
}

/// `variation: true` on a variation, `variant: true` on a variant (#896).
fn mark_variability(p: &Project, e: Eid, o: &mut Map<String, Value>) {
    if crate::edit::is_variation(p, e) {
        o.insert("variation".into(), json!(true));
    }
    if crate::edit::is_variant(p, e) {
        o.insert("variant".into(), json!(true));
    }
}

fn describe_element(ctx: &ToolContext, e: Eid) -> Value {
    let p = ctx.project;
    let el = p.el(e);
    let members = visible_children(p, e);
    let owned: Vec<Eid> = members
        .iter()
        .copied()
        .filter(|m| p.el(*m).ends.is_empty())
        .collect();
    let rels: Vec<Eid> = members
        .iter()
        .copied()
        .filter(|m| !p.el(*m).ends.is_empty())
        .collect();
    let inherited = if el.is_usage {
        Resolver::new(&p.ws).inherited_members(e)
    } else {
        vec![]
    };
    let mut notes: Vec<String> = Vec::new();
    if inherited.len() > MEMBER_CAP {
        notes.push(format!(
            "inheritedFeatures shows {MEMBER_CAP} of {}.",
            inherited.len()
        ));
    }
    if owned.len() > MEMBER_CAP {
        notes.push(format!("ownedMembers shows {MEMBER_CAP} of {}; use sysml_get_element_tree with this element as root and a depth to browse the rest.", owned.len()));
    }
    if rels.len() > MEMBER_CAP {
        notes.push(format!(
            "relationships shows {MEMBER_CAP} of {}.",
            rels.len()
        ));
    }
    let mut m = Map::new();
    m.insert("kind".into(), json!(el.kind));
    m.insert("name".into(), json!(el.name));
    m.insert("shortName".into(), json!(el.short_name));
    m.insert("qualifiedName".into(), json!(el.qualified_name));
    m.insert("types".into(), json!(el.types));
    m.insert("specializes".into(), json!(el.specializes));
    m.insert("subsets".into(), json!(el.subsets));
    m.insert("redefines".into(), json!(el.redefines));
    m.insert("multiplicity".into(), json!(el.multiplicity));
    let doc_text = p
        .doc_of(e)
        .and_then(|d| documentation(&d.tree, &d.text, e.el as usize));
    m.insert("documentation".into(), json!(doc_text));
    set(
        &mut m,
        "expression",
        expression_text(p, e).or_else(|| guard_of(p, e)),
    );
    mark_variability(p, e, &mut m);
    if let Some(d) = el.direction {
        m.insert("direction".into(), json!(d.as_str()));
    }
    if el.is_reference {
        m.insert("ref".into(), json!(true));
    }
    m.insert(
        "visibility".into(),
        json!(el.visibility.map(crate::edit::vis_str)),
    );
    m.insert(
        "owner".into(),
        json!(p.ws.owner(e).and_then(|o| p.el(o).qualified_name.clone())),
    );
    m.insert("metadata".into(), json!(annotation_names(p, e)));
    // Values of the annotations and of the attributes the element gives a value (D260).
    {
        let cx = super::requirements_model::Cx::new(p);
        let idx = super::planning_values::PlanIndex::new(&cx);
        let notes: Vec<Value> = super::planning_values::annotations(&cx, &idx, e)
            .into_iter()
            .filter(|a| a.about || !a.values.is_empty())
            .map(|a| {
                let mut o = Map::new();
                o.insert("name".into(), json!(a.name));
                if a.about {
                    o.insert("about".into(), json!(true));
                }
                if !a.values.is_empty() {
                    o.insert(
                        "values".into(),
                        Value::Object(
                            a.values
                                .iter()
                                .map(|(k, v)| (k.clone(), json!(v)))
                                .collect(),
                        ),
                    );
                }
                Value::Object(o)
            })
            .collect();
        if !notes.is_empty() {
            m.insert("annotations".into(), Value::Array(notes));
        }
        // The status of an owner holds for an element without one (D260).
        if let Some((status, from)) = super::planning_values::status_and_source(&cx, &idx, e) {
            if from != e {
                m.insert(
                    "inheritedStatus".into(),
                    json!({"status": status, "from": p.el(from).qualified_name}),
                );
            }
        } else if let Some(def) = super::planning_values::open_by_usages(&cx, &idx, e) {
            m.insert(
                "inheritedStatus".into(),
                json!({"status": "open", "from": p.el(def).qualified_name, "reason": "every usage of the definition is open"}),
            );
        }
        let files: Vec<Value> = super::planning_values::artifacts_of(&cx, &idx, e)
            .into_iter()
            .map(|a| {
                let mut o =
                    json!({"qualifiedName": a.qualified_name, "role": a.role, "path": a.path});
                if let Some(s) = a.status {
                    o["status"] = json!(s);
                }
                o
            })
            .collect();
        if !files.is_empty() {
            m.insert("artifacts".into(), Value::Array(files));
        }
        let attrs = super::planning_values::own_attribute_values(&cx, e);
        if !attrs.is_empty() {
            m.insert(
                "attributes".into(),
                Value::Object(attrs.into_iter().map(|(k, v)| (k, json!(v))).collect()),
            );
        }
    }
    let member_json = |c: Eid| {
        let ce = p.el(c);
        let mut o = Map::new();
        o.insert("name".into(), json!(ce.name));
        o.insert("kind".into(), json!(ce.kind));
        if let Some(d) = ce.direction {
            o.insert("direction".into(), json!(d.as_str()));
        }
        if ce.is_reference {
            o.insert("ref".into(), json!(true));
        }
        mark_variability(p, c, &mut o);
        set(&mut o, "type", type_of(ce));
        Value::Object(o)
    };
    m.insert(
        "ownedMembers".into(),
        Value::Array(
            owned
                .iter()
                .take(MEMBER_CAP)
                .map(|c| member_json(*c))
                .collect(),
        ),
    );
    if owned.len() > MEMBER_CAP {
        m.insert("ownedMembersTotal".into(), json!(owned.len()));
    }
    if !inherited.is_empty() {
        let list: Vec<Value> = inherited
            .iter()
            .take(MEMBER_CAP)
            .map(|i| {
                let ie = p.el(i.member);
                let mut o = Map::new();
                o.insert("name".into(), json!(ie.name));
                o.insert("kind".into(), json!(ie.kind));
                if let Some(d) = ie.direction {
                    o.insert("direction".into(), json!(d.as_str()));
                }
                mark_variability(p, i.member, &mut o);
                set(&mut o, "type", type_of(ie));
                o.insert(
                    "declaredIn".into(),
                    json!(p.el(i.declared_in).qualified_name),
                );
                Value::Object(o)
            })
            .collect();
        m.insert("inheritedFeatures".into(), Value::Array(list));
    }
    let rel_json: Vec<Value> = rels
        .iter()
        .take(MEMBER_CAP)
        .map(|r| {
            let re = p.el(*r);
            let (s, en) = lines(re);
            let mut o = json!({"kind": re.kind, "name": re.name, "ends": re.ends, "startLine": s, "endLine": en});
            if let Some(g) = guard_of(p, *r) {
                o["expression"] = json!(g);
            }
            o
        })
        .collect();
    m.insert("relationships".into(), Value::Array(rel_json));
    if rels.len() > MEMBER_CAP {
        m.insert("relationshipsTotal".into(), json!(rels.len()));
    }
    if !notes.is_empty() {
        m.insert("note".into(), json!(notes.join(" ")));
    }
    m.insert("file".into(), json!(rel_path_eid(ctx, e)));
    let (s, en) = lines(el);
    m.insert("startLine".into(), json!(s));
    m.insert("endLine".into(), json!(en));
    m.insert("readOnly".into(), json!(p.ws.is_library(e)));
    Value::Object(m)
}

/// The workspace-relative path of the file of an element; `library:...` for the library.
pub(super) fn rel_path_eid(ctx: &ToolContext, e: Eid) -> String {
    let uri = ctx.project.ws.uri(e.doc);
    if ctx.project.doc_by_uri(uri).is_some() {
        rel_path(ctx, uri)
    } else {
        let stripped = uri.split_once("://").map_or(uri, |x| x.1);
        format!("library:{stripped}")
    }
}

fn get_element(ctx: &ToolContext, a: &Value) -> Handled {
    let qn = str_arg(a, "qualifiedName").unwrap_or_default();
    let hits = lookup(ctx.project, qn)?;
    let shown: Vec<Value> = hits
        .iter()
        .take(DECLARATION_CAP)
        .map(|e| describe_element(ctx, *e))
        .collect();
    if hits.len() > DECLARATION_CAP {
        return json_out(
            json!({"elements": shown, "note": format!("Showing {DECLARATION_CAP} of {} declarations of this name.", hits.len())}),
        );
    }
    json_out(json!({"elements": shown}))
}

fn validate(ctx: &ToolContext, a: &Value) -> Handled {
    let p = ctx.project;
    let docs: Vec<&crate::edit::Doc> = match str_arg(a, "file") {
        Some(f) => {
            let d = p.docs.iter().find(|d| d.file == f).ok_or_else(|| format!("No SysML file \"{f}\" in the workspace. Use sysml_list_files for the available paths (relative to the workspace root)."))?;
            vec![d]
        }
        None => {
            let mut all: Vec<&crate::edit::Doc> = p.docs.iter().collect();
            all.sort_by(|a, b| a.uri.cmp(&b.uri));
            all
        }
    };
    let resolver = Resolver::new(&p.ws);
    let mut problems: Vec<Value> = Vec::new();
    for d in docs {
        let errors = crate::parser::parse_with(
            &d.text,
            crate::parser::Dialect::from_extension(d.uri.rsplit('.').next().unwrap_or("")),
        )
        .errors;
        for x in crate::validate::validate_document_with(&p.ws, &resolver, &d.uri, &d.text, &errors)
        {
            let mut o = Map::new();
            o.insert("file".into(), json!(d.file));
            o.insert("line".into(), json!(x.start.line + 1));
            o.insert("column".into(), json!(x.start.column + 1));
            o.insert("severity".into(), json!(x.severity.as_str()));
            o.insert("message".into(), json!(x.message));
            if let Some(el) = &x.element {
                o.insert("rule".into(), json!(x.code));
                o.insert("element".into(), json!(el));
            }
            problems.push(Value::Object(o));
        }
    }
    if problems.len() > PROBLEM_CAP {
        let note = format!("Showing {PROBLEM_CAP} of {} problems. Call sysml_validate with `file` for one file at a time to see the rest.", problems.len());
        problems.truncate(PROBLEM_CAP);
        return json_out(json!({"problems": problems, "note": note}));
    }
    json_out(json!({"problems": problems}))
}

fn end_of(p: &Project, a: &Value, k: &str) -> Result<Eid, String> {
    let qn = str_arg(a, k).unwrap_or_default();
    if qn.is_empty() {
        return Err(format!("`{k}` must be the qualified name of an element."));
    }
    p.ws.with_qualified_name(qn).first().copied().ok_or_else(|| {
        format!("No {k} element with qualified name \"{qn}\". Use sysml_get_element_tree to find qualified names.")
    })
}

fn kinds(p: &Project, a: &Value) -> Handled {
    let s = end_of(p, a, "source")?;
    let t = end_of(p, a, "target")?;
    let list = relationship_kinds(p, s, t, true);
    let kinds: Vec<Value> = list
        .iter()
        .map(|k| {
            let mut o = Map::new();
            o.insert("kind".into(), json!(k.kind));
            o.insert("valid".into(), json!(k.valid));
            if let Some(r) = &k.reason {
                o.insert("reason".into(), json!(r));
            }
            Value::Object(o)
        })
        .collect();
    let valid: Vec<&str> = list.iter().filter(|k| k.valid).map(|k| k.kind).collect();
    json_out(json!({
        "source": p.el(s).qualified_name, "target": p.el(t).qualified_name,
        "valid": valid, "kinds": kinds,
    }))
}

fn delete_impact(ctx: &ToolContext, a: &Value) -> Handled {
    let p = ctx.project;
    let qn = str_arg(a, "element").unwrap_or_default();
    let e = find_one(p, qn)?;
    let id = p
        .id_of(e)
        .ok_or_else(|| format!("No element with qualified name \"{qn}\"."))?
        .to_string();
    let report = p.delete_impact(&id, &[]).map_err(|r| r.refused)?;
    let mut v = serde_json::to_value(&report).map_err(|e| e.to_string())?;
    let path = |uri: &str| rel_path(ctx, uri);
    if let Some(locs) = v["direct"]["locations"].as_array_mut() {
        for l in locs {
            let (uri, line, col) = (
                l["uri"].as_str().unwrap_or("").to_string(),
                l["line"].as_u64().unwrap_or(0),
                l["column"].as_u64().unwrap_or(0),
            );
            *l = json!({"path": path(&uri), "line": line + 1, "column": col + 1});
        }
    }
    if let Some(ds) = v["indirect"]["diagramNodes"].as_array_mut() {
        for d in ds {
            let (uri, c) = (
                d["uri"].as_str().unwrap_or("").to_string(),
                d["count"].clone(),
            );
            *d = json!({"path": path(&uri), "count": c});
        }
    }
    // The two counts for the editor's confirmation are not part of the tool's output.
    if let Some(o) = v["direct"].as_object_mut() {
        o.remove("ownedCount");
    }
    if let Some(o) = v["indirect"].as_object_mut() {
        o.remove("deletedWith");
    }
    v["text"] = json!(format_delete_impact(&report));
    json_out(v)
}

fn via_of(e: &Element, text: &str) -> &'static str {
    let has = |l: &[String]| l.iter().any(|x| x == text);
    if has(&e.type_names) {
        "type"
    } else if has(&e.payload_types) {
        "payload"
    } else if has(&e.specializes) {
        "specializes"
    } else if has(&e.subsets) {
        "subsets"
    } else if has(&e.redefines) {
        "redefines"
    } else if has(&e.references) {
        "references"
    } else if has(&e.ends) {
        "end"
    } else if e.alias_for.as_deref() == Some(text) {
        "alias"
    } else {
        "import"
    }
}

fn related(p: &Project, a: &Value) -> Handled {
    let qn = str_arg(a, "element").unwrap_or_default();
    let e = find_one(p, qn)?;
    let el = p.el(e);
    let mut references: Vec<Value> = Vec::new();
    let mut seen: HashSet<String> = HashSet::new();
    let mut texts: Vec<String> = Vec::new();
    texts.extend(el.type_names.iter().cloned());
    texts.extend(el.payload_types.iter().cloned());
    texts.extend(el.specializes.iter().cloned());
    texts.extend(el.subsets.iter().cloned());
    texts.extend(el.redefines.iter().cloned());
    texts.extend(el.references.iter().cloned());
    texts.extend(el.ends.iter().cloned());
    texts.extend(el.alias_for.iter().cloned());
    texts.extend(el.import_info.iter().map(|i| i.target.clone()));
    let resolver = Resolver::new(&p.ws);
    let scope = p.ws.owner(e).unwrap_or(e);
    let mut done: HashSet<String> = HashSet::new();
    for t in texts {
        if !done.insert(t.clone()) {
            continue;
        }
        let Some(target) = resolver.resolve(&t, scope) else {
            continue;
        };
        let Some(tqn) = p.el(target).qualified_name.clone() else {
            continue;
        };
        if target == e {
            continue;
        }
        let via = via_of(el, &t);
        if seen.insert(format!("{via}|{tqn}")) {
            references.push(json!({"qualifiedName": tqn, "kind": p.el(target).kind, "via": via}));
        }
    }
    let mut referenced_by: Vec<Value> = Vec::new();
    let mut by: HashSet<String> = HashSet::new();
    let targets: HashSet<Eid> = HashSet::from([e]);
    walk_references(
        p,
        &targets,
        |v| {
            if v.resolved.last().copied().flatten() != Some(e) {
                return;
            }
            let holder = Eid {
                doc: v.doc.slot,
                el: v.holder as u32,
            };
            if holder == e {
                return;
            }
            let holder_el = p.el(holder);
            let h = if holder_el.qualified_name.is_some() {
                holder
            } else {
                match p.ws.owner(holder) {
                    Some(o) => o,
                    None => return,
                }
            };
            let Some(hqn) = p.el(h).qualified_name.clone() else {
                return;
            };
            let via = via_of(holder_el, &v.ref_text);
            if by.insert(format!("{via}|{hqn}")) {
                referenced_by.push(json!({"qualifiedName": hqn, "kind": p.el(h).kind, "via": via}));
            }
        },
        |_, _| {},
    );
    json_out(json!({"element": qn, "references": references, "referencedBy": referenced_by}))
}
