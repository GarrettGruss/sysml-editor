//! The diagram list (`diagrams.toml`, D218) against the model: resolve the elements of an entry,
//! `sysml diagrams check`, `init` and the file steps of `build` (steps 1 and 2: create the file,
//! add and remove nodes and lines, leave an unchanged diagram alone). Steps 3 and 4 need the
//! webview and are not here: a diagram that needs a layout is counted in
//! [`ListRun::needs_layout`] and its report carries the problem `no-layout` or the bar problem.
//!
//! Entry points: [`list_check`], [`list_build`], [`list_init`]. Each takes a [`ToolContext`] over
//! the loaded project and the parsed [`DiagramList`]; `list_build` returns a plan to apply.

use super::{canonical_qn, files, items, resolve_diagram, resolve_item, root_of, strs, File};
use crate::diagram::check::{bar_problems, BarEdge, BarNode, BAR_UNRESOLVED};
use crate::diagram_list::{
    closest, is_pattern, matches_pattern, DiagramList, DiagramReport, Done, Entry,
};
use crate::edit::behavior_model::{self as bm, N};
use crate::edit::{serialize_v1, source_of, DiagramUpdate, NewFile, Plan};
use crate::resolve::Resolver;
use crate::tools::diagram_model::{
    add_element, add_elements, create_diagram, reference_key, remove_items, resolve_doc,
    root_problem, view_model,
};
use crate::tools::ToolContext;
use serde_json::{json, Value};
use std::collections::{HashMap, HashSet};

/// The result of `list_build`.
pub struct ListRun {
    pub reports: Vec<DiagramReport>,
    /// The files to write; `None` when nothing changed.
    pub plan: Option<Plan>,
    /// Diagrams that still need a layout (steps 3 and 4), which only the editor can do.
    pub needs_layout: usize,
}

type Problems = Vec<(String, String)>;
/// `(what, name)` of nodes and lines, `what` being `node` or `line`.
type Diff = Vec<(&'static str, String)>;

fn workspace_names(ctx: &ToolContext) -> Vec<String> {
    let ws = &ctx.project.ws;
    let mut out: Vec<String> = ws
        .workspace_docs()
        .flat_map(|(slot, _)| ws.tree(slot).elements.iter())
        .filter(|e| crate::model_api::visible(e))
        .filter_map(|e| e.qualified_name.clone())
        .collect();
    out.sort();
    out.dedup();
    out
}

fn unknown(what: &str, name: &str, names: &[String]) -> (String, String) {
    let near = closest(name, names);
    let hint = if near.is_empty() {
        String::new()
    } else {
        format!("; did you mean {}?", near.join(", "))
    };
    (
        "unknown-name".into(),
        format!("{what} \"{name}\" does not exist{hint}"),
    )
}

/// An entry with its names resolved against the model.
struct Resolved {
    root: String,
    /// `None`: the direct members of the root.
    elements: Option<Vec<String>>,
}

fn resolve_entry(ctx: &ToolContext, names: &[String], e: &Entry) -> Result<Resolved, Problems> {
    let ws = &ctx.project.ws;
    let mut errs: Problems = Vec::new();
    let root = canonical_qn(ctx, &e.root);
    let root_el = ws.with_qualified_name(&root).first().copied();
    match root_el {
        None => errs.push(unknown("root", &e.root, names)),
        Some(r) if ws.is_library(r) => errs.push((
            "unknown-name".into(),
            format!("root \"{}\" is standard library content.", e.root),
        )),
        Some(r) => {
            if let Some(p) = root_problem(ctx, &e.kind, r) {
                errs.push(("root".into(), p));
            }
        }
    }
    let mut elements: Vec<String> = Vec::new();
    for spec in &e.elements {
        if is_pattern(spec) {
            let hits: Vec<&String> = names.iter().filter(|n| matches_pattern(spec, n)).collect();
            if hits.is_empty() {
                errs.push((
                    "unknown-name".into(),
                    format!("elements pattern \"{spec}\" matches nothing."),
                ));
            }
            elements.extend(hits.into_iter().cloned());
        } else {
            let q = canonical_qn(ctx, spec);
            if ws.with_qualified_name(&q).is_empty() {
                errs.push(unknown("element", spec, names));
            } else {
                elements.push(q);
            }
        }
    }
    let excluded = |q: &str| e.exclude.iter().any(|x| matches_pattern(x, q));
    if e.elements.is_empty() && !e.exclude.is_empty() {
        if let Some(r) = root_el {
            elements = bm::members_of(ctx.project, r)
                .into_iter()
                .filter(|&m| crate::model_api::visible(ws.el(m)))
                .filter_map(|m| ws.el(m).qualified_name.clone())
                .collect();
        }
    }
    elements.retain(|q| !excluded(q));
    elements.sort();
    elements.dedup();
    if !errs.is_empty() {
        return Err(errs);
    }
    Ok(Resolved {
        root,
        elements: (!e.elements.is_empty() || !e.exclude.is_empty()).then_some(elements),
    })
}

/// The line kind of every stored edge of `doc` that the view draws, by id.
fn edge_kinds(ctx: &ToolContext, uri: &str, doc: &Value) -> HashMap<String, String> {
    let res = resolve_doc(ctx, uri, doc);
    let r = Resolver::new(&ctx.project.ws);
    view_model(ctx, &r, doc, &res)
        .edges
        .into_iter()
        .filter(|e| !e.derived)
        .map(|e| (e.id, e.style))
        .collect()
}

/// Remove the stored lines whose kind the entry does not list. Lines the view derives from the
/// model are drawn by the view and cannot be left out by the file.
fn filter_lines(ctx: &ToolContext, uri: &str, doc: Value, lines: Option<&[String]>) -> Value {
    let Some(lines) = lines else { return doc };
    let kinds = edge_kinds(ctx, uri, &doc);
    let drop: Vec<String> = items(&doc, "edges")
        .iter()
        .filter_map(|e| e["id"].as_str())
        .filter(|id| kinds.get(*id).is_some_and(|k| !lines.contains(k)))
        .map(str::to_string)
        .collect();
    if drop.is_empty() {
        return doc;
    }
    remove_items(&doc, &drop, None, false)
}

/// What a fresh build of the entry gives: the nodes and lines the file is measured against.
fn target_doc(ctx: &ToolContext, uri: &str, e: &Entry, r: &Resolved) -> Result<Value, String> {
    let doc = create_diagram(ctx, uri, &r.root, &e.kind, r.elements.as_deref())?;
    Ok(filter_lines(ctx, uri, doc, e.lines.as_deref()))
}

fn keys(doc: &Value, list: &str) -> HashMap<String, String> {
    items(doc, list)
        .iter()
        .map(|i| {
            let name = i["ref"]
                .as_str()
                .map(str::to_string)
                .or_else(|| {
                    i["locator"]["owner"].as_str().map(|o| {
                        format!(
                            "{o}: {} {}",
                            i["locator"]["kind"].as_str().unwrap_or_default(),
                            strs(&i["locator"]["ends"]).join(", ")
                        )
                    })
                })
                .unwrap_or_else(|| i["id"].as_str().unwrap_or_default().to_string());
            (reference_key(i), name)
        })
        .collect()
}

/// How the nodes and lines of `have` differ from those of `want`: `(missing, surplus)` as
/// `(what, name)` with `what` one of `node` and `line`.
fn differences(have: &Value, want: &Value) -> (Diff, Diff) {
    let (mut missing, mut surplus) = (Vec::new(), Vec::new());
    for (list, what) in [("nodes", "node"), ("edges", "line")] {
        let (h, w) = (keys(have, list), keys(want, list));
        let mut m: Vec<_> = w
            .iter()
            .filter(|(k, _)| !h.contains_key(*k))
            .map(|(_, n)| n.clone())
            .collect();
        let mut s: Vec<_> = h
            .iter()
            .filter(|(k, _)| !w.contains_key(*k))
            .map(|(_, n)| n.clone())
            .collect();
        m.sort();
        s.sort();
        missing.extend(m.into_iter().map(|n| (what, n)));
        surplus.extend(s.into_iter().map(|n| (what, n)));
    }
    (missing, surplus)
}

/// Step 1 on an existing diagram: remove what the entry no longer lists and add what it lists
/// and the file lacks. Positions of the nodes that stay are untouched. `None`: nothing to do.
fn sync(ctx: &ToolContext, uri: &str, cur: &Value, want: &Value, e: &Entry) -> Option<Value> {
    let r = Resolver::new(&ctx.project.ws);
    let mut doc = cur.clone();
    let (_, surplus) = differences(&doc, want);
    if !surplus.is_empty() {
        let want_nodes = keys(want, "nodes");
        let want_edges = keys(want, "edges");
        let gone: Vec<String> = items(&doc, "nodes")
            .iter()
            .filter(|n| !want_nodes.contains_key(&reference_key(n)))
            .chain(
                items(&doc, "edges")
                    .iter()
                    .filter(|x| !want_edges.contains_key(&reference_key(x))),
            )
            .filter_map(|i| i["id"].as_str().map(str::to_string))
            .collect();
        let res = resolve_doc(ctx, uri, &doc);
        let vm = view_model(ctx, &r, &doc, &res);
        doc = remove_items(&doc, &gone, Some(&vm), false);
    }
    let have = keys(&doc, "nodes");
    let sources = strs(&want["sources"]);
    let missing_nodes: Vec<N> = items(want, "nodes")
        .iter()
        .filter(|n| !have.contains_key(&reference_key(n)))
        .filter_map(|n| resolve_item(ctx, n, &sources, uri))
        .collect();
    if !missing_nodes.is_empty() {
        if let Ok(a) = add_elements(ctx, &r, uri, &doc, &missing_nodes) {
            doc = a.doc;
        }
    }
    let have = keys(&doc, "edges");
    let missing_lines: Vec<N> = items(want, "edges")
        .iter()
        .filter(|x| !have.contains_key(&reference_key(x)))
        .filter_map(|x| resolve_item(ctx, x, &sources, uri))
        .collect();
    for n in missing_lines {
        if let Ok(a) = add_element(ctx, &r, uri, &doc, n, None, None) {
            doc = a.doc;
        }
    }
    doc = filter_lines(ctx, uri, doc, e.lines.as_deref());
    (doc != *cur).then_some(doc)
}

fn point_list(v: Option<&Value>) -> Vec<(f64, f64)> {
    v.and_then(Value::as_array)
        .map(|a| {
            a.iter()
                .filter_map(|p| Some((p.get("x")?.as_f64()?, p.get("y")?.as_f64()?)))
                .collect()
        })
        .unwrap_or_default()
}

fn node_count(doc: &Value) -> usize {
    let seq = doc["kind"] == "sequence";
    items(doc, "nodes")
        .iter()
        .filter(|n| !(seq && n.get("ref") == doc.get("root")))
        .count()
}

/// The problems of a saved diagram against the bar (what can be seen without the drawing), and
/// its crossings.
fn bar_of(ctx: &ToolContext, f: &File, doc: &Value, max_crossings: usize) -> (usize, Problems) {
    let res = resolve_diagram(ctx, f, doc);
    let unresolved: Vec<String> = items(doc, "nodes")
        .iter()
        .chain(items(doc, "edges"))
        .filter_map(|i| i["id"].as_str())
        .filter(|id| res.get(*id).is_some_and(Option::is_none))
        .map(str::to_string)
        .collect();
    let num = |n: &Value, k: &str| n.get(k).and_then(Value::as_f64);
    let nodes: Vec<BarNode> = items(doc, "nodes")
        .iter()
        .map(|n| BarNode {
            id: n["id"].as_str().unwrap_or_default().to_string(),
            parent: n["parent"].as_str().map(str::to_string),
            x: num(n, "x"),
            y: num(n, "y"),
            w: num(n, "w"),
            h: num(n, "h"),
        })
        .collect();
    let edges: Vec<BarEdge> = items(doc, "edges")
        .iter()
        .map(|e| BarEdge {
            id: e["id"].as_str().unwrap_or_default().to_string(),
            source: e["source"].as_str().unwrap_or_default().to_string(),
            target: e["target"].as_str().unwrap_or_default().to_string(),
            points: point_list(e.get("points")),
        })
        .collect();
    let routes: Vec<(String, Vec<(f64, f64)>)> = edges
        .iter()
        .filter(|e| e.points.len() >= 2)
        .map(|e| (e.id.clone(), e.points.clone()))
        .collect();
    let crossings = crate::diagram::check::crossing_pairs(&routes).len();
    let problems = bar_problems(&nodes, &edges, &unresolved, max_crossings)
        .into_iter()
        .map(|p| {
            let items = if p.items.is_empty() {
                String::new()
            } else {
                format!(" ({})", p.items.join(", "))
            };
            (p.code.to_string(), format!("{}{items}", p.message))
        })
        .collect();
    (crossings, problems)
}

fn failed(path: &str, problems: Problems) -> DiagramReport {
    DiagramReport {
        path: path.to_string(),
        nodes: 0,
        crossings: 0,
        done: Done::Failed,
        problems,
        warnings: Vec::new(),
    }
}

fn diff_problems(missing: &[(&str, String)], surplus: &[(&str, String)]) -> Problems {
    let mut out = Vec::new();
    for (tag, list) in [("missing", missing), ("surplus", surplus)] {
        for what in ["node", "line"] {
            let names: Vec<&str> = list
                .iter()
                .filter(|(w, _)| *w == what)
                .map(|(_, n)| n.as_str())
                .collect();
            if names.is_empty() {
                continue;
            }
            let shown = names.iter().take(5).copied().collect::<Vec<_>>().join(", ");
            let more = if names.len() > 5 {
                format!(", and {} more", names.len() - 5)
            } else {
                String::new()
            };
            out.push((
                format!("{tag}-{what}"),
                format!(
                    "{} {what}{} {}: {shown}{more}",
                    names.len(),
                    if names.len() == 1 { "" } else { "s" },
                    if tag == "missing" {
                        "of the list not in the diagram"
                    } else {
                        "in the diagram, not in the list"
                    }
                ),
            ));
        }
    }
    out
}

fn file_of<'a>(all: &'a [File], path: &str) -> Option<&'a File> {
    all.iter().find(|f| f.path == path)
}

fn size_warning(list: &DiagramList, e: &Entry, doc: &Value) -> Problems {
    let (n, max) = (node_count(doc), list.max_elements_of(e));
    if n > max {
        vec![(
            "too-many-elements".into(),
            format!("{n} elements, more than {max}; split the diagram or raise max-elements."),
        )]
    } else {
        Vec::new()
    }
}

/// `sysml diagrams check`: for each selected entry, the problems of its saved file against the
/// list and the bar. Works without the editor.
pub fn list_check(
    ctx: &ToolContext,
    list: &DiagramList,
    patterns: &[String],
) -> Vec<DiagramReport> {
    let all = files(ctx);
    let names = workspace_names(ctx);
    let base = root_of(ctx);
    list.select(patterns)
        .into_iter()
        .map(|e| {
            let resolved = match resolve_entry(ctx, &names, e) {
                Ok(r) => r,
                Err(p) => return failed(&e.path, p),
            };
            let Some(f) = file_of(&all, &e.path) else {
                return failed(
                    &e.path,
                    vec![(
                        "missing-file".into(),
                        format!("{} does not exist; run sysml diagrams build.", e.path),
                    )],
                );
            };
            let doc = match &f.doc {
                Ok(d) => d,
                Err(p) => return failed(&e.path, vec![("unreadable".into(), p.clone())]),
            };
            let uri = base
                .as_deref()
                .map(|b| format!("{b}{}", e.path))
                .unwrap_or_else(|| f.uri.clone());
            let mut problems = Problems::new();
            match target_doc(ctx, &uri, e, &resolved) {
                Ok(want) => {
                    let (m, s) = differences(doc, &want);
                    problems.extend(diff_problems(&m, &s));
                }
                Err(m) => problems.push(("unknown-name".into(), m)),
            }
            let (crossings, bar) = bar_of(ctx, f, doc, list.max_crossings_of(e));
            problems.extend(bar);
            DiagramReport {
                path: e.path.clone(),
                nodes: node_count(doc),
                crossings,
                done: Done::Unchanged,
                problems,
                warnings: size_warning(list, e, doc),
            }
        })
        .collect()
}

/// Steps 1 and 2 of `sysml diagrams build` for the selected entries: create the file, or add and
/// remove nodes and lines; an unchanged diagram that meets the bar is left alone, byte for byte.
/// Nothing is laid out here. `needs_layout` counts the diagrams that have nodes without a
/// position or miss the bar (`force` counts every diagram), for the editor to finish.
pub fn list_build(
    ctx: &ToolContext,
    list: &DiagramList,
    patterns: &[String],
    force: bool,
) -> ListRun {
    let all = files(ctx);
    let names = workspace_names(ctx);
    let base = root_of(ctx);
    let mut plan = Plan {
        description: "Build Diagrams".into(),
        ..Plan::default()
    };
    let (mut reports, mut needs) = (Vec::new(), 0usize);
    for e in list.select(patterns) {
        let resolved = match resolve_entry(ctx, &names, e) {
            Ok(r) => r,
            Err(p) => {
                reports.push(failed(&e.path, p));
                continue;
            }
        };
        let Some(base) = base.as_deref() else {
            reports.push(failed(
                &e.path,
                vec![("no-workspace".into(), "No workspace folder is open.".into())],
            ));
            continue;
        };
        let uri = format!("{base}{}", e.path);
        let want = match target_doc(ctx, &uri, e, &resolved) {
            Ok(w) => w,
            Err(m) => {
                reports.push(failed(&e.path, vec![("unknown-name".into(), m)]));
                continue;
            }
        };
        let (done, doc, f) = match file_of(&all, &e.path) {
            None => {
                let known = ctx.project.docs.iter().any(|d| d.file == e.path);
                if known {
                    reports.push(failed(
                        &e.path,
                        vec![(
                            "not-a-diagram".into(),
                            format!("{} exists and is not a diagram file.", e.path),
                        )],
                    ));
                    continue;
                }
                let text = serialize_v1(&want);
                plan.sources.push(source_of(&uri, ""));
                plan.new_files.push(NewFile {
                    uri: uri.clone(),
                    text: text.clone(),
                    create_only: true,
                });
                let f = File {
                    path: e.path.clone(),
                    uri: uri.clone(),
                    text,
                    doc: Ok(want.clone()),
                };
                (Done::Created, want.clone(), f)
            }
            Some(f) => match &f.doc {
                Err(p) => {
                    reports.push(failed(&e.path, vec![("unreadable".into(), p.clone())]));
                    continue;
                }
                Ok(cur) => match sync(ctx, &uri, cur, &want, e) {
                    None => (
                        Done::Unchanged,
                        cur.clone(),
                        File {
                            path: f.path.clone(),
                            uri: f.uri.clone(),
                            text: f.text.clone(),
                            doc: Ok(cur.clone()),
                        },
                    ),
                    Some(next) => {
                        let text = serialize_v1(&next);
                        plan.sources.push(source_of(&f.uri, &f.text));
                        plan.diagram_updates.push(DiagramUpdate {
                            uri: f.uri.clone(),
                            text: text.clone(),
                        });
                        (
                            Done::Updated,
                            next.clone(),
                            File {
                                path: f.path.clone(),
                                uri: f.uri.clone(),
                                text,
                                doc: Ok(next),
                            },
                        )
                    }
                },
            },
        };
        let (crossings, bar) = bar_of(ctx, &f, &doc, list.max_crossings_of(e));
        let layout = bar.iter().any(|(c, _)| c != BAR_UNRESOLVED);
        if layout || force {
            needs += 1;
        }
        let problems = bar;
        reports.push(DiagramReport {
            path: e.path.clone(),
            nodes: node_count(&doc),
            crossings,
            done,
            problems,
            warnings: size_warning(list, e, &doc),
        });
    }
    let has = !plan.new_files.is_empty() || !plan.diagram_updates.is_empty();
    ListRun {
        reports,
        plan: has.then_some(plan),
        needs_layout: needs,
    }
}

/// `sysml diagrams init [FOLDER]`: a list from the diagram files below `folder` (workspace
/// relative, default all). Each entry names the nodes of the file that are model elements and the
/// kinds of line it stores, so `check` finds the file as it is.
pub fn list_init(ctx: &ToolContext, folder: Option<&str>) -> Result<DiagramList, String> {
    let prefix = folder
        .map(|f| f.trim_matches('/').to_string())
        .filter(|f| !f.is_empty());
    let mut list = DiagramList::default();
    for f in files(ctx) {
        if let Some(p) = &prefix {
            if f.path != *p && !f.path.starts_with(&format!("{p}/")) {
                continue;
            }
        }
        let Ok(doc) = &f.doc else { continue };
        let kind = doc["kind"].as_str().unwrap_or("general").to_string();
        let root = doc["root"].as_str().unwrap_or_default().to_string();
        if root.is_empty() {
            continue;
        }
        let mut elements: Vec<String> = items(doc, "nodes")
            .iter()
            .filter_map(|n| n["ref"].as_str())
            .filter(|q| *q != root)
            .map(str::to_string)
            .collect();
        elements.sort();
        elements.dedup();
        let kinds = edge_kinds(ctx, &f.uri, doc);
        let mut lines: Vec<String> = kinds
            .into_values()
            .collect::<HashSet<_>>()
            .into_iter()
            .collect();
        lines.sort();
        list.entries.push(Entry {
            path: f.path.clone(),
            kind,
            root,
            elements,
            lines: (!lines.is_empty()).then_some(lines),
            ..Entry::default()
        });
    }
    if list.entries.is_empty() {
        return Err(match prefix {
            Some(p) => format!("No diagram file below {p}."),
            None => "No diagram file in the project.".into(),
        });
    }
    Ok(list)
}

/// The data of a list run as JSON (`diagrams`, `summary`).
pub fn reports_json(reports: &[DiagramReport]) -> Value {
    let failing = reports.iter().filter(|r| !r.ok()).count();
    json!({
        "diagrams": reports.iter().map(DiagramReport::json).collect::<Vec<_>>(),
        "summary": {"diagrams": reports.len(), "failing": failing},
    })
}
