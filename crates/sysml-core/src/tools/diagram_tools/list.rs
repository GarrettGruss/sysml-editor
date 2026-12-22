//! The diagram list (`diagrams.toml`, D218) against the model: resolve the elements of an entry,
//! `sysml diagrams check`, `init` and the file steps of `build` (steps 1 and 2: create the file,
//! bring its nodes and lines up to date, leave an unchanged diagram alone). Steps 3 and 4 need the
//! webview and are not here: the diagrams that need a layout are in [`ListRun::needs_layout`].
//!
//! A build never drops work of the user silently: a node or line that the entry does not list is
//! kept and named, unless [`BuildOptions::remove_surplus`] is set. Only what no longer exists in
//! the model, and lines that the entry's `lines` or `exclude-lines` leave out, are removed, and named.
//!
//! Entry points: [`list_check`], [`list_build`], [`list_init`]. Each takes a [`ToolContext`] over
//! the loaded project and the parsed [`DiagramList`]; `list_build` returns a plan to apply.

use super::{
    abs_box, canonical_qn, files, items, patch_style, resolve_diagram, resolve_item, root_of,
    route_fits, strs, writable, File,
};
use crate::diagram::check::{bar_problems, BarEdge, BarNode, BAR_UNRESOLVED};
use crate::diagram_list::{
    build_lines, closest, is_pattern, matches_pattern, DiagramList, DiagramReport, Done, Entry,
    LineSpec, FILE_NAME,
};
use crate::edit::behavior_model::N;
use crate::edit::{serialize_v1, source_of, DiagramUpdate, NewFile, Plan};
use crate::tools::diagram_model::{
    add_element, add_elements, create_diagram_with, reference_key, remove_items, resolve_doc,
    root_problem, view_model, visible_document, Lines, Reader, VmEdge,
};
use crate::tools::ToolContext;
use serde_json::{json, Value};
use std::collections::{BTreeMap, BTreeSet, HashSet};

/// Why the diagram at a path must not be written now, if so.
pub type Blocked<'a> = &'a dyn Fn(&str) -> Option<String>;

/// What a caller of [`list_build`] asks for.
#[derive(Default)]
pub struct BuildOptions<'a> {
    /// Lay out every diagram again, not only those that miss the bar.
    pub force: bool,
    /// Remove the nodes and lines that the entry does not list, too.
    pub remove_surplus: bool,
    /// Why the diagram at a path must not be written now (it is open with unsaved changes).
    pub blocked: Option<Blocked<'a>>,
}

/// The result of `list_build`.
pub struct ListRun {
    pub reports: Vec<DiagramReport>,
    /// The files to write; `None` when nothing changed.
    pub plan: Option<Plan>,
    /// Paths of the diagrams that need a layout (steps 3 and 4), which only the editor can do.
    pub needs_layout: Vec<String>,
    /// Of the others, the diagrams with a line whose drawn route is not in the file: only the
    /// editor can tell whether they meet the bar.
    pub unmeasured: Vec<String>,
    /// Of `needs_layout`, those whose direction changed: their old layout is not worth keeping.
    pub turned: Vec<String>,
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

/// `start of OWNER`, `done of OWNER`: the start and end nodes of a behaviour, which have no name.
const UNNAMED: [&str; 2] = ["start", "done"];

fn unnamed(spec: &str) -> Option<(&str, &str)> {
    let (kind, owner) = spec.split_once(" of ")?;
    UNNAMED.contains(&kind).then_some((kind, owner))
}

/// The name of a node as `elements` and `exclude` give it.
fn node_name(n: &Value) -> Option<String> {
    if let Some(r) = n["ref"].as_str() {
        return Some(r.to_string());
    }
    let l = &n["locator"];
    let kind = l["kind"].as_str().filter(|k| UNNAMED.contains(k))?;
    Some(format!("{kind} of {}", l["owner"].as_str()?))
}

/// Whether a node named `name` ([`node_name`]) matches `spec`, a name or pattern or `start of OWNER`.
fn matches_name(spec: &str, name: &str) -> bool {
    match (unnamed(spec), unnamed(name)) {
        (Some((a, o)), Some((b, q))) => a == b && matches_pattern(o, q),
        (None, None) => matches_pattern(spec, name),
        _ => false,
    }
}

/// A drawn line with the names of its ends, to compare with the entry's `lines`.
struct Drawn {
    edge: VmEdge,
    source: String,
    target: String,
}

impl Drawn {
    fn matches(&self, spec: &str) -> bool {
        LineSpec::parse(spec).is_some_and(|l| {
            l.kind == self.edge.style
                && l.ends.is_none_or(|(a, b)| {
                    matches_name(a, &self.source) && matches_name(b, &self.target)
                })
        })
    }

    /// Whether the entry wants this line.
    fn wanted(&self, e: &Entry) -> bool {
        let any = |l: &[String]| l.iter().any(|x| self.matches(x));
        e.lines.as_deref().is_none_or(any) && !any(&e.exclude_lines)
    }
}

/// An entry with its names resolved against the model.
struct Resolved {
    root: String,
    /// `None`: what the view of the root draws by itself.
    elements: Option<Vec<String>>,
    exclude: Vec<String>,
}

impl Resolved {
    fn excludes(&self, name: &str) -> bool {
        self.exclude.iter().any(|x| matches_name(x, name))
    }

    fn lists(&self, name: &str) -> bool {
        self.elements.iter().flatten().any(|e| e == name)
    }
}

fn resolve_entry(ctx: &ToolContext, names: &[String], e: &Entry) -> Result<Resolved, Problems> {
    let ws = &ctx.project.ws;
    let mut errs: Problems = Vec::new();
    let root = canonical_qn(ctx, &e.root);
    // A package of the project may have the name of a library package (`Ports`).
    let hits = ws.with_qualified_name(&root);
    let own = hits.iter().find(|&&r| !ws.is_library(r));
    match own.or(hits.first()).copied() {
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
    for spec in e.elements.iter().flatten() {
        if let Some((kind, owner)) = unnamed(spec) {
            let q = canonical_qn(ctx, owner);
            if ws.with_qualified_name(&q).is_empty() {
                errs.push(unknown("element", owner, names));
            } else {
                elements.push(format!("{kind} of {q}"));
            }
        } else if is_pattern(spec) {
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
    for spec in &e.exclude {
        let name = unnamed(spec).map_or(spec.as_str(), |x| x.1);
        if !is_pattern(name) && ws.with_qualified_name(&canonical_qn(ctx, name)).is_empty() {
            errs.push(unknown("excluded element", name, names));
        }
    }
    if !errs.is_empty() {
        return Err(errs);
    }
    let mut out = Resolved {
        root,
        elements: None,
        exclude: e.exclude.clone(),
    };
    if e.elements.is_some() {
        elements.retain(|q| !out.excludes(q));
        elements.sort();
        elements.dedup();
        out.elements = Some(elements);
    }
    Ok(out)
}

/// The lines the view draws of `doc`, those between hidden nodes included.
fn drawn_lines(ctx: &ToolContext, rv: &Reader, uri: &str, doc: &Value) -> Vec<Drawn> {
    let mut all = doc.clone();
    if let Some(s) = all.get_mut("style").and_then(Value::as_object_mut) {
        s.remove("activeAspect");
    }
    for n in all["nodes"].as_array_mut().into_iter().flatten() {
        if let Some(s) = n.get_mut("style").and_then(Value::as_object_mut) {
            s.remove("hidden");
        }
    }
    let res = resolve_doc(ctx, uri, &all);
    let names: BTreeMap<&str, String> = items(&all, "nodes")
        .iter()
        .filter_map(|n| Some((n["id"].as_str()?, node_name(n)?)))
        .collect();
    let name = |id: &str| names.get(id).cloned().unwrap_or_else(|| id.to_string());
    view_model(ctx, rv, &all, &res)
        .edges
        .into_iter()
        .map(|edge| Drawn {
            source: name(&edge.source),
            target: name(&edge.target),
            edge,
        })
        .collect()
}

/// The document without the stored lines that the entry leaves out, and the ids of those lines.
/// A line the view derives from the model (an allocation, a composition) is not stored, so the
/// file cannot leave it out: see [`derived_note`].
fn filter_lines(
    ctx: &ToolContext,
    rv: &Reader,
    uri: &str,
    doc: Value,
    e: &Entry,
) -> (Value, Vec<String>) {
    if (e.lines.is_none() && e.exclude_lines.is_empty()) || items(&doc, "edges").is_empty() {
        return (doc, Vec::new());
    }
    let drop: Vec<String> = drawn_lines(ctx, rv, uri, &doc)
        .into_iter()
        .filter(|l| !l.edge.derived && !l.wanted(e))
        .map(|l| l.edge.id)
        .collect();
    if drop.is_empty() {
        return (doc, drop);
    }
    (remove_items(&doc, &drop, None, false), drop)
}

/// The lines that `lines` names one by one and that the diagram does not draw.
fn undrawn(ctx: &ToolContext, rv: &Reader, uri: &str, doc: &Value, e: &Entry) -> Problems {
    let exact: Vec<&String> = e
        .lines
        .iter()
        .flatten()
        .filter(|l| LineSpec::parse(l).is_some_and(|x| x.ends.is_some()))
        .collect();
    if exact.is_empty() {
        return Vec::new();
    }
    let drawn = drawn_lines(ctx, rv, uri, doc);
    let lost: Diff = exact
        .into_iter()
        .filter(|l| !drawn.iter().any(|d| d.matches(l)))
        .map(|l| ("line", l.clone()))
        .collect();
    diff_problems(
        "missing",
        "of `lines` not drawn: the model has no such line between two nodes of the diagram",
        &lost,
    )
}

/// A warning for the lines the view derives from the model although the entry leaves them out.
fn derived_note(ctx: &ToolContext, rv: &Reader, uri: &str, doc: &Value, e: &Entry) -> Problems {
    if e.lines.is_none() && e.exclude_lines.is_empty() {
        return Vec::new();
    }
    let mut kinds: BTreeMap<String, usize> = BTreeMap::new();
    for l in drawn_lines(ctx, rv, uri, doc) {
        if l.edge.derived && !l.wanted(e) {
            *kinds.entry(l.edge.style).or_default() += 1;
        }
    }
    kinds
        .into_iter()
        .map(|(k, n)| {
            (
                "derived-line".into(),
                format!("{n} {k} line{} drawn although the entry leaves {} out: the view derives {} from the model.", s_of(n), if n == 1 { "it" } else { "them" }, if n == 1 { "it" } else { "them" }),
            )
        })
        .collect()
}

fn s_of(n: usize) -> &'static str {
    if n == 1 {
        ""
    } else {
        "s"
    }
}

/// The nodes and lines the entry asks for, as a document without positions. `file` is the saved
/// diagram, if there is one: the root is asked for when `elements` names it, else it follows the
/// file, and in a new file it is drawn where the view needs it as a frame.
fn target_doc(
    ctx: &ToolContext,
    rv: &Reader,
    uri: &str,
    e: &Entry,
    r: &Resolved,
    file: Option<&Value>,
) -> Result<Value, String> {
    let named: Option<Vec<String>> = r
        .elements
        .as_ref()
        .map(|v| v.iter().filter(|q| unnamed(q).is_none()).cloned().collect());
    let mut doc = create_diagram_with(ctx, rv, uri, &r.root, &e.kind, named.as_deref())?;
    let is_root = |n: &Value| n["ref"].as_str() == Some(r.root.as_str());
    let draw_root = r.lists(&r.root)
        || match file {
            Some(f) => items(f, "nodes").iter().any(is_root),
            None => named.is_none() || !matches!(e.kind.as_str(), "general" | "requirements"),
        };
    // A behaviour or sequence view is created with everything its root owns.
    let whole = matches!(
        e.kind.as_str(),
        "actionFlow" | "stateTransition" | "sequence"
    );
    let ids = |doc: &Value, drop: &dyn Fn(&Value) -> bool| -> Vec<String> {
        items(doc, "nodes")
            .iter()
            .filter(|n| drop(n))
            .filter_map(|n| n["id"].as_str().map(str::to_string))
            .collect()
    };
    let excluded = ids(&doc, &|n| {
        !is_root(n) && node_name(n).is_some_and(|q| r.excludes(&q))
    });
    // Without a list an excluded node goes with what is in it; a listed one stays.
    doc = remove_items(&doc, &excluded, None, named.is_some());
    let unlisted = ids(&doc, &|n| {
        if is_root(n) {
            !draw_root
        } else {
            whole && named.is_some() && n["ref"].as_str().is_some_and(|q| !r.lists(q))
        }
    });
    doc = remove_items(&doc, &unlisted, None, true);
    if whole && named.is_some() {
        // The start and end nodes of what is not drawn.
        let shown: HashSet<String> = items(&doc, "nodes")
            .iter()
            .filter_map(|n| n["ref"].as_str().map(str::to_string))
            .chain([r.root.clone()])
            .collect();
        let lost = ids(&doc, &|n| {
            n["ref"].is_null()
                && n["locator"]["owner"]
                    .as_str()
                    .is_some_and(|o| !shown.contains(o))
        });
        doc = remove_items(&doc, &lost, None, true);
        // Listed elements that are not in the tree of the root, such as the steps of other performers.
        let missing: Vec<N> = named
            .iter()
            .flatten()
            .filter(|q| !shown.contains(*q))
            .filter_map(|q| resolve_item(ctx, &json!({ "ref": q }), &[], uri))
            .collect();
        if !missing.is_empty() {
            doc = add_elements(ctx, rv, uri, &doc, &missing, &Lines::All)?.doc;
        }
    }
    Ok(filter_lines(ctx, rv, uri, doc, e).0)
}

/// The ids of the nodes and lines of `doc` that are no longer in the model.
fn stale(ctx: &ToolContext, uri: &str, doc: &Value) -> HashSet<String> {
    resolve_doc(ctx, uri, doc)
        .into_iter()
        .filter(|(_, n)| n.is_none())
        .map(|(id, _)| id)
        .collect()
}

/// How a message names a node or line: its qualified name, or its owner, kind and ends.
fn item_name(i: &Value) -> String {
    node_name(i)
        .or_else(|| {
            i["locator"]["owner"].as_str().map(|o| {
                format!(
                    "{o}: {} {}",
                    i["locator"]["kind"].as_str().unwrap_or_default(),
                    strs(&i["locator"]["ends"]).join(" to ")
                )
            })
        })
        .unwrap_or_else(|| i["id"].as_str().unwrap_or_default().to_string())
}

fn key_set(doc: &Value, list: &str) -> HashSet<String> {
    items(doc, list).iter().map(reference_key).collect()
}

/// The nodes and lines of `a` that `b` lacks, `(what, name)` with `what` one of `node` and `line`,
/// without those whose id is in `skip`.
fn lacking(a: &Value, b: &Value, skip: &HashSet<String>) -> Diff {
    let mut out = Vec::new();
    for (list, what) in [("nodes", "node"), ("edges", "line")] {
        let have = key_set(b, list);
        let mut names: Vec<String> = items(a, list)
            .iter()
            .filter(|i| !have.contains(&reference_key(i)))
            .filter(|i| !i["id"].as_str().is_some_and(|x| skip.contains(x)))
            .map(item_name)
            .collect();
        names.sort();
        out.extend(names.into_iter().map(|n| (what, n)));
    }
    out
}

/// The outcome of [`sync`].
struct Synced {
    doc: Value,
    /// Nodes or lines were added, or the direction changed: the saved layout does not cover them.
    grown: bool,
    turned: bool,
    /// What was kept although the entry does not list it, and what was removed.
    notes: Problems,
}

/// Step 1 on an existing diagram: remove what is gone from the model and the lines of a kind the
/// entry leaves out, and add what the entry lists and the file lacks. What else the file has is
/// the user's and stays, unless `remove_surplus`. The nodes that stay keep their place, size and
/// style, and the frame, banner and style of the diagram are not touched.
fn sync(
    ctx: &ToolContext,
    rv: &Reader,
    uri: &str,
    cur: &Value,
    want: &Value,
    e: &Entry,
    remove_surplus: bool,
) -> Synced {
    let mut doc = cur.clone();
    let mut notes = Problems::new();
    let drop = |doc: &Value, gone: &HashSet<String>| {
        let vm = view_model(ctx, rv, doc, &resolve_doc(ctx, uri, doc));
        let gone: Vec<String> = gone.iter().cloned().collect();
        // What lies in a removed node is an item of its own: it stays where it is drawn.
        remove_items(doc, &gone, Some(&vm), true)
    };
    let gone = stale(ctx, uri, &doc);
    if !gone.is_empty() {
        let next = drop(&doc, &gone);
        notes.extend(diff_problems(
            "removed",
            "removed, no longer in the model",
            &lacking(&doc, &next, &HashSet::new()),
        ));
        doc = next;
    }
    if remove_surplus {
        let (nodes, edges) = (key_set(want, "nodes"), key_set(want, "edges"));
        let gone: HashSet<String> = items(&doc, "nodes")
            .iter()
            .filter(|n| !nodes.contains(&reference_key(n)))
            .chain(
                items(&doc, "edges")
                    .iter()
                    .filter(|x| !edges.contains(&reference_key(x))),
            )
            .filter_map(|i| i["id"].as_str().map(str::to_string))
            .collect();
        if !gone.is_empty() {
            let next = drop(&doc, &gone);
            notes.extend(diff_problems(
                "removed",
                "removed, not in the list",
                &lacking(&doc, &next, &HashSet::new()),
            ));
            doc = next;
        }
    }
    let (filtered, dropped) = filter_lines(ctx, rv, uri, doc.clone(), e);
    if !dropped.is_empty() {
        notes.extend(diff_problems(
            "removed",
            "removed, left out by `lines` or `exclude-lines`",
            &lacking(&doc, &filtered, &HashSet::new()),
        ));
        doc = filtered;
    }
    let before = doc.clone();
    let sources = strs(&want["sources"]);
    let missing = |doc: &Value, list: &str| -> Vec<N> {
        let have = key_set(doc, list);
        items(want, list)
            .iter()
            .filter(|n| !have.contains(&reference_key(n)))
            .filter_map(|n| resolve_item(ctx, n, &sources, uri))
            .collect()
    };
    let nodes = missing(&doc, "nodes");
    if !nodes.is_empty() {
        if let Ok(a) = add_elements(ctx, rv, uri, &doc, &nodes, &Lines::All) {
            doc = a.doc;
        }
        // Adding a node also draws the lines around it; only those the entry asks for stay.
        let (had, asked) = (key_set(&before, "edges"), key_set(want, "edges"));
        let extra: Vec<String> = items(&doc, "edges")
            .iter()
            .filter(|x| {
                let k = reference_key(x);
                !had.contains(&k) && !asked.contains(&k)
            })
            .filter_map(|x| x["id"].as_str().map(str::to_string))
            .collect();
        doc = remove_items(&doc, &extra, None, true);
    }
    let lines = missing(&doc, "edges");
    if !lines.is_empty() {
        let res = resolve_doc(ctx, uri, &doc);
        for n in lines {
            if let Ok(a) = add_element(ctx, rv, uri, &doc, n, None, Some(&res)) {
                doc = a.doc;
            }
        }
    }
    let mut grown = !lacking(&doc, &before, &HashSet::new()).is_empty();
    let mut turned = false;
    if let Some(d) = &e.direction {
        if let Some(next) = patch_style(&doc, &[("layoutDirection", Some(json!(d)))]) {
            doc = next;
            (grown, turned) = (true, true);
        }
    }
    // Lanes on or off change the layout like a new direction (add-action-swimlanes D226).
    // A file that draws what the list asks for is left as it is.
    if let Some(on) = e
        .swimlanes
        .filter(|&on| doc["kind"] == "actionFlow" && (doc["style"]["swimlanes"] == true) != on)
    {
        if let Some(next) = patch_style(&doc, &[("swimlanes", Some(json!(on)))]) {
            doc = next;
            (grown, turned) = (true, true);
        }
    }
    notes.extend(diff_problems(
        "kept",
        "kept, not in the list (add it to `elements`, or build with --remove-surplus)",
        &lacking(&doc, want, &HashSet::new()),
    ));
    Synced {
        doc,
        grown,
        turned,
        notes,
    }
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
/// its crossings. Hidden nodes are not drawn and do not count. The view computes the places of a
/// sequence diagram from the order of its messages, so nothing saved is judged there.
fn bar_of(
    ctx: &ToolContext,
    rv: &Reader,
    f: &File,
    doc: &Value,
    max_crossings: usize,
) -> (usize, Problems) {
    let res = resolve_diagram(ctx, f, doc);
    let unresolved: Vec<String> = items(doc, "nodes")
        .iter()
        .chain(items(doc, "edges"))
        .filter(|i| {
            i["id"]
                .as_str()
                .is_some_and(|id| res.get(id).is_some_and(Option::is_none))
        })
        .map(item_name)
        .collect();
    let shown = visible_document(doc);
    let sequence = doc["kind"] == "sequence";
    let num = |n: &Value, k: &str| n.get(k).and_then(Value::as_f64);
    let nodes: Vec<BarNode> = items(&shown, "nodes")
        .iter()
        .filter(|_| !sequence)
        .map(|n| BarNode {
            id: n["id"].as_str().unwrap_or_default().to_string(),
            parent: n["parent"].as_str().map(str::to_string),
            x: num(n, "x"),
            y: num(n, "y"),
            w: num(n, "w"),
            h: num(n, "h"),
        })
        .collect();
    let mut edges: Vec<BarEdge> = items(&shown, "edges")
        .iter()
        .filter(|_| !sequence)
        .map(|e| BarEdge {
            id: e["id"].as_str().unwrap_or_default().to_string(),
            source: e["source"].as_str().unwrap_or_default().to_string(),
            target: e["target"].as_str().unwrap_or_default().to_string(),
            points: point_list(e.get("points")),
        })
        .collect();
    // The saved routes of the lines the view derives from the model and still draws.
    if let Some(saved) = doc["derivedEdges"].as_object().filter(|_| !sequence) {
        for l in view_model(ctx, rv, doc, &res).edges {
            let Some(d) = saved.get(&l.id).filter(|_| l.derived) else {
                continue;
            };
            edges.push(BarEdge {
                points: point_list(d.get("points")),
                id: l.id,
                source: l.source,
                target: l.target,
            });
        }
    }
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

/// `(TAG-node, "2 nodes WHAT: A, B")` for the nodes and the same for the lines of a difference.
fn diff_problems(tag: &str, what: &str, diff: &Diff) -> Problems {
    const SHOWN: usize = 10;
    let mut out = Vec::new();
    for item in ["node", "line"] {
        let names: Vec<&str> = diff
            .iter()
            .filter(|(w, _)| *w == item)
            .map(|(_, n)| n.as_str())
            .collect();
        if names.is_empty() {
            continue;
        }
        let shown = names[..names.len().min(SHOWN)].join(", ");
        let more = if names.len() > SHOWN {
            format!(", and {} more", names.len() - SHOWN)
        } else {
            String::new()
        };
        out.push((
            format!("{tag}-{item}"),
            format!(
                "{} {item}{} {what}: {shown}{more}",
                names.len(),
                s_of(names.len())
            ),
        ));
    }
    out
}

const MISSING: &str = "of the list not in the diagram";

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

/// `file:line:column: message` of the first syntax error of a document.
fn first_error(d: &crate::edit::Doc) -> String {
    let dialect = crate::parser::Dialect::from_extension(d.uri.rsplit('.').next().unwrap_or(""));
    match crate::parser::parse_with(&d.text, dialect).errors.first() {
        Some(e) => {
            let before = d.text.get(..e.offset).unwrap_or(&d.text);
            let line = before.matches('\n').count() + 1;
            let col = before.rsplit('\n').next().unwrap_or("").chars().count() + 1;
            format!("{}:{line}:{col}: {}", d.file, e.message)
        }
        None => d.file.clone(),
    }
}

/// A list cannot be compared with a model that is only partly read: names would look unknown,
/// and a build would remove nodes whose text is there.
fn readable(ctx: &ToolContext) -> Result<(), String> {
    const SHOWN: usize = 5;
    let bad: Vec<String> = ctx
        .project
        .docs
        .iter()
        .filter(|d| d.errors > 0)
        .map(first_error)
        .collect();
    if bad.is_empty() {
        return Ok(());
    }
    let more = if bad.len() > SHOWN {
        format!("\n  and {} more files", bad.len() - SHOWN)
    } else {
        String::new()
    };
    Err(format!(
        "Syntax errors in the model; no diagram was checked or changed, because elements of a half-read file would look deleted. Fix them and run this again (`sysml check` lists all):\n  {}{more}",
        bad[..bad.len().min(SHOWN)].join("\n  ")
    ))
}

/// The selected entries; an error when `patterns` match none.
fn selected<'a>(list: &'a DiagramList, patterns: &[String]) -> Result<Vec<&'a Entry>, String> {
    let out = list.select(patterns);
    if out.is_empty() && !patterns.is_empty() {
        return Err(format!(
            "No diagram of the list matches {}.",
            patterns.join(", ")
        ));
    }
    Ok(out)
}

/// `sysml diagrams check`: for each selected entry, the problems of its saved file against the
/// list and the bar. Works without the editor. `Err`: nothing could be checked.
pub fn list_check(
    ctx: &ToolContext,
    list: &DiagramList,
    patterns: &[String],
) -> Result<Vec<DiagramReport>, String> {
    let _run = super::RunGuard::start(ctx.project);
    let entries = selected(list, patterns)?;
    readable(ctx)?;
    // One reader for the whole run: what it has looked up serves every diagram.
    let rv = &Reader::new(ctx);
    let all = files(ctx);
    let names = workspace_names(ctx);
    Ok(entries
        .into_iter()
        .map(|e| {
            let resolved = match resolve_entry(ctx, &names, e) {
                Ok(r) => r,
                Err(p) => return failed(&e.path, p),
            };
            let Some(f) = all.iter().find(|f| f.path == e.path) else {
                return failed(
                    &e.path,
                    vec![(
                        "missing-file".into(),
                        "the file does not exist; run sysml diagrams build.".into(),
                    )],
                );
            };
            let doc = match &f.doc {
                Ok(d) => d,
                Err(p) => return failed(&e.path, vec![("unreadable".into(), p.clone())]),
            };
            let mut problems = kind_problem(e, &resolved, doc);
            match target_doc(ctx, rv, &f.uri, e, &resolved, Some(doc)) {
                Ok(want) => {
                    let gone = stale(ctx, &f.uri, doc);
                    problems.extend(diff_problems(
                        "missing",
                        MISSING,
                        &lacking(&want, doc, &HashSet::new()),
                    ));
                    problems.extend(diff_problems(
                        "surplus",
                        "in the diagram, not in the list",
                        &lacking(doc, &want, &gone),
                    ));
                }
                Err(m) => problems.push(("unknown-name".into(), m)),
            }
            problems.extend(undrawn(ctx, rv, &f.uri, doc, e));
            if let Some(d) = &e.direction {
                if doc["style"]["layoutDirection"].as_str() != Some(d) {
                    problems.push((
                        "direction".into(),
                        format!("the layout direction is not {d}, as the list asks."),
                    ));
                }
            }
            if let Some(on) = e.swimlanes.filter(|_| doc["kind"] == "actionFlow") {
                if (doc["style"]["swimlanes"] == true) != on {
                    problems.push((
                        "swimlanes".into(),
                        format!(
                            "swimlanes are {}, but the list asks for them {}.",
                            if on { "off" } else { "on" },
                            if on { "on" } else { "off" }
                        ),
                    ));
                }
            }
            let (crossings, bar) = bar_of(ctx, rv, f, doc, list.max_crossings_of(e));
            problems.extend(bar);
            let mut warnings = size_warning(list, e, doc);
            warnings.extend(derived_note(ctx, rv, &f.uri, doc, e));
            DiagramReport {
                path: e.path.clone(),
                nodes: node_count(doc),
                crossings,
                done: Done::Unchanged,
                problems,
                warnings,
            }
        })
        .collect())
}

/// A file whose kind or root is not that of its entry is another diagram: it is not rebuilt.
fn kind_problem(e: &Entry, r: &Resolved, doc: &Value) -> Problems {
    let (kind, root) = (
        doc["kind"].as_str().unwrap_or_default(),
        doc["root"].as_str().unwrap_or_default(),
    );
    if kind == e.kind && root == r.root {
        return Vec::new();
    }
    vec![(
        "other-diagram".into(),
        format!(
            "the file is a {kind} diagram of {root}, the list asks for {} of {}; delete the file to build it anew, or correct the entry.",
            e.kind, r.root
        ),
    )]
}

/// Whether a line of the diagram is drawn on a route that is not in the file.
fn has_unsaved_route(ctx: &ToolContext, rv: &Reader, uri: &str, doc: &Value) -> bool {
    let shown = visible_document(doc);
    let saved: HashSet<&str> = items(doc, "edges")
        .iter()
        .filter(|e| point_list(e.get("points")).len() >= 2)
        .filter_map(|e| e["id"].as_str())
        .chain(
            doc["derivedEdges"]
                .as_object()
                .into_iter()
                .flatten()
                .filter(|(_, d)| point_list(d.get("points")).len() >= 2)
                .map(|(id, _)| id.as_str()),
        )
        .collect();
    drawn_lines(ctx, rv, uri, &shown)
        .iter()
        .any(|l| !saved.contains(l.edge.id.as_str()))
}

/// Steps 1 and 2 of `sysml diagrams build` for the selected entries: create the file, or bring its
/// nodes and lines up to date ([`sync`]); an unchanged diagram that meets the bar is left alone,
/// byte for byte. Nothing is laid out here: `needs_layout` lists the diagrams for the editor to
/// finish. `Err`: nothing was built.
pub fn list_build(
    ctx: &ToolContext,
    list: &DiagramList,
    patterns: &[String],
    opts: &BuildOptions,
) -> Result<ListRun, String> {
    let _run = super::RunGuard::start(ctx.project);
    writable(ctx)?;
    let entries = selected(list, patterns)?;
    readable(ctx)?;
    // One reader for the whole run: what it has looked up serves every diagram.
    let rv = &Reader::new(ctx);
    let base = root_of(ctx).ok_or("The project has no model file.")?;
    let all = files(ctx);
    let names = workspace_names(ctx);
    let mut plan = Plan {
        description: "Build Diagrams".into(),
        ..Plan::default()
    };
    let mut run = ListRun {
        reports: Vec::new(),
        plan: None,
        needs_layout: Vec::new(),
        unmeasured: Vec::new(),
        turned: Vec::new(),
    };
    for e in entries {
        match build_one(ctx, rv, list, e, opts, &base, &all, &names, &mut plan) {
            Ok((report, layout)) => {
                match layout {
                    Layout::Fine => {}
                    Layout::Unknown => run.unmeasured.push(e.path.clone()),
                    Layout::Needed => run.needs_layout.push(e.path.clone()),
                    Layout::Turned => {
                        run.needs_layout.push(e.path.clone());
                        run.turned.push(e.path.clone());
                    }
                }
                run.reports.push(report);
            }
            Err(p) => run.reports.push(failed(&e.path, p)),
        }
    }
    let has = !plan.new_files.is_empty() || !plan.diagram_updates.is_empty();
    run.plan = has.then_some(plan);
    Ok(run)
}

/// Drops the stored route of each line that no longer joins its end boxes (the editor draws
/// another one, and `diagram check` warns), and what is saved for a derived line the model no longer
/// derives, as the editor does when it saves. Positions and valid routes stay. Returns the ids.
fn drop_stale_routes(
    ctx: &ToolContext,
    rv: &Reader,
    uri: &str,
    mut doc: Value,
) -> (Value, Vec<String>) {
    let mut gone = Vec::new();
    if doc["derivedEdges"]
        .as_object()
        .is_some_and(|d| !d.is_empty())
    {
        let live: HashSet<String> = view_model(ctx, rv, &doc, &resolve_doc(ctx, uri, &doc))
            .edges
            .into_iter()
            .filter(|l| l.derived)
            .map(|l| l.id)
            .collect();
        if let Some(saved) = doc["derivedEdges"].as_object_mut() {
            gone.extend(saved.keys().filter(|id| !live.contains(*id)).cloned());
            saved.retain(|id, _| live.contains(id));
            if saved.is_empty() {
                doc.as_object_mut().map(|o| o.remove("derivedEdges"));
            }
        }
    }
    {
        let nodes = items(&doc, "nodes");
        let by_id: std::collections::HashMap<&str, &Value> = nodes
            .iter()
            .map(|n| (n["id"].as_str().unwrap_or_default(), n))
            .collect();
        for e in items(&doc, "edges") {
            let pts = point_list(e.get("points"));
            if pts.len() < 2 {
                continue;
            }
            let sb = abs_box(&by_id, e["source"].as_str().unwrap_or_default(), 0);
            let tb = abs_box(&by_id, e["target"].as_str().unwrap_or_default(), 0);
            if let (Some(sb), Some(tb)) = (sb, tb) {
                if !route_fits(&pts, sb, tb) {
                    gone.push(e["id"].as_str().unwrap_or_default().to_string());
                }
            }
        }
    }
    if let Some(edges) = doc.get_mut("edges").and_then(Value::as_array_mut) {
        for e in edges {
            if e["id"]
                .as_str()
                .is_some_and(|i| gone.iter().any(|g| g == i))
            {
                if let Some(o) = e.as_object_mut() {
                    o.remove("points");
                }
            }
        }
    }
    (doc, gone)
}

impl ListRun {
    /// The line after the sum of a build without an editor: that nothing is left to check, or how
    /// many diagrams have a line without a saved route, which only the editor can measure. `None`
    /// when a diagram failed or needs a layout (the caller says so).
    pub fn last_line(&self) -> Option<String> {
        if !self.needs_layout.is_empty() || self.reports.iter().any(|r| !r.ok()) {
            return None;
        }
        Some(match self.unmeasured.len() {
            0 => crate::diagram_list::NO_FURTHER_CHECK.to_string(),
            n => format!(
                "Not measured: {n} diagram{} lines without a saved route, and no editor is open on the project to draw them.",
                if n == 1 { " has" } else { "s have" }
            ),
        })
    }
}

/// What the layout of a diagram needs ([`ListRun`]).
#[derive(Clone, Copy, PartialEq, Eq)]
enum Layout {
    Fine,
    Unknown,
    Needed,
    Turned,
}

/// One entry of [`list_build`]: the report and what its layout needs.
#[allow(clippy::too_many_arguments)]
fn build_one(
    ctx: &ToolContext,
    rv: &Reader,
    list: &DiagramList,
    e: &Entry,
    opts: &BuildOptions,
    base: &str,
    all: &[File],
    names: &[String],
    plan: &mut Plan,
) -> Result<(DiagramReport, Layout), Problems> {
    let resolved = resolve_entry(ctx, names, e)?;
    let old = all.iter().find(|f| f.path == e.path);
    let cur = match old.map(|f| &f.doc) {
        Some(Err(p)) => return Err(vec![("unreadable".into(), p.clone())]),
        Some(Ok(d)) => {
            let other = kind_problem(e, &resolved, d);
            if !other.is_empty() {
                return Err(other);
            }
            Some(d)
        }
        None => None,
    };
    let uri = old.map_or_else(|| format!("{base}{}", e.path), |f| f.uri.clone());
    let want = target_doc(ctx, rv, &uri, e, &resolved, cur)
        .map_err(|m| vec![("unknown-name".to_string(), m)])?;
    let (mut done, doc, grown, turned, mut warnings) = match cur {
        None => {
            let mut doc = want.clone();
            if let Some(d) = &e.direction {
                doc = patch_style(&doc, &[("layoutDirection", Some(json!(d)))]).unwrap_or(doc);
            }
            if let Some(on) = e.swimlanes.filter(|_| doc["kind"] == "actionFlow") {
                doc = patch_style(&doc, &[("swimlanes", Some(json!(on)))]).unwrap_or(doc);
            }
            if e.swimlanes.is_none() {
                doc = super::super::diagram_model::with_default_lanes(ctx, &uri, doc);
            }
            (Done::Created, doc, true, false, Problems::new())
        }
        Some(cur) => {
            let s = sync(ctx, rv, &uri, cur, &want, e, opts.remove_surplus);
            let done = if s.doc == *cur {
                Done::Unchanged
            } else {
                Done::Updated
            };
            let mut notes = s.notes;
            let (doc, renewed) = drop_stale_routes(ctx, rv, &uri, s.doc);
            let done = if renewed.is_empty() {
                done
            } else {
                Done::Updated
            };
            if !renewed.is_empty() {
                notes.push((
                    "removed-stale-route".into(),
                    format!("routes renewed ({})", renewed.join(", ")),
                ));
            }
            (done, doc, s.grown, s.turned, notes)
        }
    };
    let f = File {
        path: e.path.clone(),
        uri: uri.clone(),
        text: String::new(),
        doc: Ok(doc.clone()),
    };
    let (crossings, bar) = bar_of(ctx, rv, &f, &doc, list.max_crossings_of(e));
    // The view computes the layout of a sequence diagram each time it draws it.
    let mut layout = if doc["kind"] == "sequence" {
        Layout::Fine
    } else if turned {
        Layout::Turned
    } else if opts.force || grown || bar.iter().any(|(c, _)| c != BAR_UNRESOLVED) {
        Layout::Needed
    } else if has_unsaved_route(ctx, rv, &uri, &doc) {
        Layout::Unknown
    } else {
        Layout::Fine
    };
    let mut problems = diff_problems("missing", MISSING, &lacking(&want, &doc, &HashSet::new()));
    problems.extend(undrawn(ctx, rv, &uri, &doc, e));
    problems.extend(bar);
    let change = done != Done::Unchanged;
    let blocked = opts
        .blocked
        .filter(|_| old.is_some() && (change || !matches!(layout, Layout::Fine | Layout::Unknown)))
        .and_then(|b| b(&e.path));
    let mut counted = &doc;
    if let Some(why) = blocked {
        done = Done::Skipped;
        layout = Layout::Fine;
        problems = vec![("skipped".into(), why)];
        warnings.clear();
        counted = cur.unwrap_or(&doc);
    } else if change {
        let text = serialize_v1(&doc);
        plan.sources
            .push(source_of(&uri, old.map_or("", |f| f.text.as_str())));
        if old.is_some() {
            plan.diagram_updates.push(DiagramUpdate { uri, text });
        } else {
            plan.new_files.push(NewFile {
                uri,
                text,
                create_only: true,
            });
        }
    }
    warnings.extend(size_warning(list, e, counted));
    warnings.extend(derived_note(ctx, rv, &f.uri, counted, e));
    for l in crate::tools::diagram_model::shared_lines(ctx, &f.uri, counted) {
        warnings.push((
            "line-not-drawn".into(),
            format!(
                "{} ({})",
                l["line"].as_str().unwrap_or_default(),
                l["reason"].as_str().unwrap_or_default()
            ),
        ));
    }
    // A new view with more performers than lanes are on for: what to do about it (D226).
    if done == Done::Created && e.swimlanes.is_none() {
        if let Some(n) = super::super::diagram_model::swimlanes_answer(ctx, &f.uri, counted)
            .filter(|a| a["on"] == false)
            .and_then(|a| a["note"].as_str().map(str::to_string))
        {
            warnings.push(("many-performers".into(), n));
        }
    }
    Ok((
        DiagramReport {
            path: e.path.clone(),
            nodes: node_count(counted),
            crossings,
            done,
            problems,
            warnings,
        },
        layout,
    ))
}

/// Say in `lines` or `exclude-lines` which lines of `want` the file `doc` lacks: the kinds it
/// shows, or, when it shows only some lines of a kind, the lines that are missing.
fn set_lines(ctx: &ToolContext, rv: &Reader, uri: &str, want: &Value, doc: &Value, e: &mut Entry) {
    let kinds: BTreeSet<String> = drawn_lines(ctx, rv, uri, doc)
        .into_iter()
        .map(|l| l.edge.style)
        .collect();
    let have = key_set(doc, "edges");
    let gone: HashSet<&str> = items(want, "edges")
        .iter()
        .filter(|x| !have.contains(&reference_key(x)))
        .filter_map(|x| x["id"].as_str())
        .collect();
    let lost: Vec<Drawn> = drawn_lines(ctx, rv, uri, want)
        .into_iter()
        .filter(|l| gone.contains(l.edge.id.as_str()))
        .collect();
    let mut some: Vec<String> = lost
        .iter()
        .filter(|l| kinds.contains(&l.edge.style))
        .map(|l| format!("{} {} -> {}", l.edge.style, l.source, l.target))
        .collect();
    some.sort();
    some.dedup();
    if lost.iter().any(|l| !kinds.contains(&l.edge.style)) {
        e.lines = Some(kinds.into_iter().collect());
    }
    e.exclude_lines = some;
}

/// `sysml diagrams init [FOLDER]`: a list from the diagram files below `folder` (workspace
/// relative, default all), and the files it had to leave out, with the reason. Each entry names
/// the nodes of the file; `lines`, `exclude` and `exclude-lines` are written only where the file shows less than
/// the entry would give without them, so `check` finds the file as it is.
pub fn list_init(
    ctx: &ToolContext,
    folder: Option<&str>,
) -> Result<(DiagramList, Problems), String> {
    readable(ctx)?;
    let prefix = folder
        .map(|f| f.trim_start_matches("./").trim_matches('/').to_string())
        .filter(|f| !f.is_empty() && f != ".");
    let rv = &Reader::new(ctx);
    let mut list = DiagramList::default();
    let mut left_out = Problems::new();
    for f in files(ctx) {
        if let Some(p) = &prefix {
            if f.path != *p && !f.path.starts_with(&format!("{p}/")) {
                continue;
            }
        }
        let doc = match &f.doc {
            Ok(d) => d,
            Err(p) => {
                left_out.push((f.path.clone(), p.clone()));
                continue;
            }
        };
        let kind = doc["kind"].as_str().unwrap_or("general").to_string();
        let root = doc["root"].as_str().unwrap_or_default().to_string();
        let mut e = Entry {
            path: f.path.clone(),
            ..Entry::default()
        };
        // The root is a frame of its own in the other views.
        let plain = matches!(kind.as_str(), "general" | "requirements");
        let gone = stale(ctx, &f.uri, doc);
        let mut elements: Vec<String> = items(doc, "nodes")
            .iter()
            .filter(|n| !n["id"].as_str().is_some_and(|i| gone.contains(i)))
            .filter_map(|n| n["ref"].as_str())
            .filter(|q| plain || *q != root)
            .map(str::to_string)
            .collect();
        elements.sort();
        elements.dedup();
        e.kind = kind;
        e.root = root;
        e.elements = Some(elements);
        let resolved = match resolve_entry(ctx, &[], &e) {
            Ok(r) => r,
            Err(p) => {
                left_out.push((
                    f.path.clone(),
                    p.into_iter().map(|x| x.1).collect::<Vec<_>>().join(" "),
                ));
                continue;
            }
        };
        if let Ok(want) = target_doc(ctx, rv, &f.uri, &e, &resolved, Some(doc)) {
            let missing = lacking(&want, doc, &HashSet::new());
            e.exclude = missing
                .iter()
                .filter(|(w, n)| *w == "node" && unnamed(n).is_some())
                .map(|(_, n)| n.clone())
                .collect();
            if missing.iter().any(|(w, _)| *w == "line") {
                set_lines(ctx, rv, &f.uri, &want, doc, &mut e);
            }
        }
        list.entries.push(e);
    }
    if list.entries.is_empty() {
        let mut m = match prefix {
            Some(p) => format!("No diagram to list below {p}."),
            None => "No diagram to list in the project.".into(),
        };
        for (p, why) in left_out {
            m.push_str(&format!("\n  {p}: {why}"));
        }
        return Err(m);
    }
    Ok((list, left_out))
}

/// What to do when the project has no list, with an example of an entry.
pub fn missing_list() -> String {
    format!(
        "{FILE_NAME} not found in the project folder. Write it from the existing diagrams with `sysml diagrams init`, from a JSON list of diagrams with `sysml diagrams init --from FILE`, or by hand, one entry for each diagram:\n[[diagram]]\npath = \"diagrams/engine.sysmld\"\nkind = \"general\"\nroot = \"Vehicle\"\nelements = [\"Vehicle::Engine\", \"Vehicle::*Pump\"]"
    )
}

/// The data of a list run as JSON (`diagrams`, `summary`).
pub fn reports_json(reports: &[DiagramReport]) -> Value {
    let failing = reports.iter().filter(|r| !r.ok()).count();
    json!({
        "diagrams": reports.iter().map(DiagramReport::json).collect::<Vec<_>>(),
        "summary": {"diagrams": reports.len(), "failing": failing},
    })
}

/// The `max-crossings` of each diagram in the list of the project, by path; empty without a valid
/// list.
pub(super) fn listed_limits(ctx: &ToolContext) -> std::collections::HashMap<String, usize> {
    root_of(ctx)
        .and_then(|b| path_of_uri(&b))
        .and_then(|p| std::fs::read_to_string(p.join(FILE_NAME)).ok())
        .and_then(|t| DiagramList::parse(&t).ok())
        .map(|l| {
            l.entries
                .iter()
                .map(|e| (e.path.clone(), l.max_crossings_of(e)))
                .collect()
        })
        .unwrap_or_default()
}

/// The path of a `file:` URI (a project root URI ends in `/`).
fn path_of_uri(uri: &str) -> Option<std::path::PathBuf> {
    let rest = uri.strip_prefix("file://")?;
    let mut bytes = Vec::new();
    let raw = rest.as_bytes();
    let mut i = 0;
    while i < raw.len() {
        if raw[i] == b'%'
            && i + 3 <= raw.len()
            && rest.is_char_boundary(i + 1)
            && rest.is_char_boundary(i + 3)
        {
            if let Ok(b) = u8::from_str_radix(&rest[i + 1..i + 3], 16) {
                bytes.push(b);
                i += 3;
                continue;
            }
        }
        bytes.push(raw[i]);
        i += 1;
    }
    let text = String::from_utf8(bytes).ok()?;
    let b = text.as_bytes();
    let drive = b.len() > 2 && b[0] == b'/' && b[2] == b':';
    Some(std::path::PathBuf::from(if drive {
        &text[1..]
    } else {
        &text
    }))
}

/// The tool `sysml_build_diagrams` as the core serves it, without an editor: steps 1 and 2 of the
/// build for the list `diagrams.toml` of the project, and the files to write as the plan. The
/// diagrams that need a layout are named in `needsLayout`: the editor lays them out (it serves
/// this tool itself when it is open). `unsaved` names the diagrams the editor holds with changes
/// that are not saved; they are left alone.
pub(in crate::tools) fn build_tool(ctx: &ToolContext, a: &Value) -> super::Handled {
    writable(ctx)?;
    let base = root_of(ctx).ok_or("The project has no model file.")?;
    let path = path_of_uri(&base)
        .ok_or_else(|| format!("The project folder {base} is not a local folder."))?
        .join(FILE_NAME);
    let text = std::fs::read_to_string(&path).map_err(|e| {
        if e.kind() == std::io::ErrorKind::NotFound {
            missing_list()
        } else {
            format!("{}: {e}", path.display())
        }
    })?;
    let list = DiagramList::parse(&text)
        .map_err(|errs| format!("{FILE_NAME} is not valid:\n  {}", errs.join("\n  ")))?;
    let patterns = a.get("paths").map(strs).unwrap_or_default();
    let unsaved: HashSet<String> = a
        .get("unsaved")
        .map(strs)
        .unwrap_or_default()
        .into_iter()
        .collect();
    let blocked = |p: &str| {
        unsaved.contains(p).then(|| {
            "left alone: the diagram is open in the editor with changes that are not saved; save or close it and build again.".to_string()
        })
    };
    let opts = BuildOptions {
        force: a["force"].as_bool() == Some(true),
        remove_surplus: a["removeSurplus"].as_bool() == Some(true),
        blocked: Some(&blocked),
    };
    let run = list_build(ctx, &list, &patterns, &opts)?;
    let lines = build_lines(&run.reports, a["all"].as_bool() == Some(true));
    let failing = run.reports.iter().filter(|r| !r.ok()).count();
    let summary = lines.last().cloned().unwrap_or_default();
    let mut lines = lines;
    lines.extend(run.last_line());
    let mut out = json!({
        "ok": failing == 0 && run.needs_layout.is_empty(),
        "summary": summary,
        "lines": lines,
        "needsLayout": run.needs_layout,
    });
    // Only the editor finishes the reports; for an agent the lines say it all.
    if a.get("unsaved").is_some() {
        out["diagrams"] = run
            .reports
            .iter()
            .map(|r| {
                let mut j = r.json();
                if let Some(e) = list.entries.iter().find(|e| e.path == r.path) {
                    j["maxCrossings"] = json!(list.max_crossings_of(e));
                    j["maxElements"] = json!(list.max_elements_of(e));
                    // Without it the layout may choose the direction; a listed one is kept.
                    j["directed"] = json!(e.direction.is_some());
                }
                j["unmeasured"] = json!(run.unmeasured.contains(&r.path));
                j["turned"] = json!(run.turned.contains(&r.path));
                j
            })
            .collect();
    }
    Ok((super::Out::Json(out), run.plan))
}
