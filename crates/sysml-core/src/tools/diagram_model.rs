//! What the diagram view model knows about the model, for the diagram tools: which elements are
//! drawn as lines and between which ends (`src/diagram/relations.ts`), adding elements to a diagram
//! document (`addElement` and `addElements` of `src/diagram/create.ts`), the lines the view derives
//! from the model and the drawn ends of stored lines (`buildViewModel` of `view-model.ts`, edges
//! only), and the parts and ports of a node (`src/diagram/related.ts`).
//!
//! Diagram documents are the version 1 JSON values the other diagram tools edit. Nothing here lays
//! out or draws a diagram.

use super::diagram_tools::{
    active_aspect, aspects_of, ends_key, ends_of, flagged, items, locator_of, owned, qn_of,
    resolve_item, strs,
};
use super::ToolContext;
use crate::edit::behavior_model::{self as bm, N};
use crate::resolve::Resolver;
use crate::workspace::Eid;
use serde_json::{json, Map, Value};
use std::collections::{HashMap, HashSet};

/// Item id (node or edge) to its element.
pub(super) type Resolution = HashMap<String, Option<N>>;

/// Every node and edge of `doc` (a diagram at `uri`) to its element.
pub(super) fn resolve_doc(ctx: &ToolContext, uri: &str, doc: &Value) -> Resolution {
    let sources = strs(&doc["sources"]);
    items(doc, "nodes")
        .iter()
        .chain(items(doc, "edges"))
        .map(|i| {
            (
                i["id"].as_str().unwrap_or_default().to_string(),
                resolve_item(ctx, i, &sources, uri),
            )
        })
        .collect()
}

fn id_of(v: &Value) -> &str {
    v["id"].as_str().unwrap_or_default()
}

// ---------------------------------------------------------------- relations.ts

/// One end of a relationship: a name as written (resolved from `scope`), an element, or (neither)
/// the nearest shown owner of `scope`.
#[derive(Debug, Clone)]
pub(super) struct End {
    pub scope: Eid,
    pub text: Option<String>,
    pub element: Option<N>,
}

#[derive(Debug, Clone)]
pub(super) struct Relation {
    pub kind: &'static str,
    pub source: End,
    pub target: End,
}

fn text_end(scope: Eid, t: &str) -> End {
    End {
        scope,
        text: Some(t.to_string()),
        element: None,
    }
}

fn el_end(scope: Eid, n: N) -> End {
    End {
        scope,
        text: None,
        element: Some(n),
    }
}

fn source_text<'a>(ctx: &'a ToolContext, e: Eid) -> &'a str {
    let x = ctx.project.ws.el(e);
    ctx.project
        .doc_of(e)
        .and_then(|d| d.text.get(x.span.start..x.span.end))
        .unwrap_or("")
}

/// Whether `s` has `#` `tag` (a whole word); at the start only with `anchored`.
fn has_tag(s: &str, tag: &str, anchored: bool) -> bool {
    let check = |rest: &str| {
        let r = rest.trim_start();
        r.strip_prefix(tag)
            .is_some_and(|t| !t.starts_with(|c: char| c.is_alphanumeric() || c == '_'))
    };
    if anchored {
        return s.trim_start().strip_prefix('#').is_some_and(check);
    }
    s.match_indices('#').any(|(i, _)| check(&s[i + 1..]))
}

/// `#derivation connection { end #original ::> a; end #derive ::> b; }`.
fn derivation(ctx: &ToolContext, n: N) -> Option<Relation> {
    let e = n.el()?;
    let p = ctx.project;
    let x = p.ws.el(e);
    if x.kind != "connection"
        || x.name.is_some()
        || !has_tag(source_text(ctx, e), "derivation", true)
    {
        return None;
    }
    let ends: Vec<Eid> =
        p.ws.members(e)
            .filter(|&m| !p.ws.el(m).references.is_empty())
            .collect();
    let role = |m: Eid| {
        let t = source_text(ctx, m);
        if has_tag(t, "original", false) {
            Some("original")
        } else if has_tag(t, "derive", false) {
            Some("derive")
        } else {
            None
        }
    };
    let original = ends
        .iter()
        .copied()
        .find(|&m| role(m) == Some("original"))?;
    let derived = ends.iter().copied().find(|&m| role(m) == Some("derive"))?;
    Some(Relation {
        kind: "derivation",
        source: text_end(derived, &p.ws.el(derived).references[0]),
        target: text_end(original, &p.ws.el(original).references[0]),
    })
}

pub(super) fn is_action_like(kind: &str) -> bool {
    matches!(kind, "action" | "action def" | "perform" | "perform action")
}

// ---------------------------------------------------------------- lanes (src/diagram/lanes.ts)

/// A new Action Flow view has swimlanes with this many performers or more, up to [`LANES_MAX`] (TBR, D226).
pub(super) const LANES_MIN: usize = 2;
pub(super) const LANES_MAX: usize = 6;
/// The lane of actions that nobody performs: the view's root (D223.4).
pub(super) const ROOT_LANE: &str = "root";

/// `VmNode.performer` (view-model.ts `performerOf`): the part usage that owns an action's `perform action`.
#[derive(Debug, Clone, PartialEq, Eq)]
pub(super) struct Performer {
    /// The qualified name, or the path when the performer has none.
    pub id: String,
    /// The names of the part usages that own it, joined by `.`.
    pub path: String,
    pub type_name: Option<String>,
}

use bm::is_performer_kind;

pub(super) fn performer_of(ctx: &ToolContext, e: Eid) -> Option<Performer> {
    let ws = &ctx.project.ws;
    let owner = ws.owner(e)?;
    let o = ws.el(owner);
    if !o.is_usage || !is_performer_kind(&o.kind) || o.name.is_none() {
        return None;
    }
    let mut names: Vec<String> = Vec::new();
    let mut cur = Some(owner);
    while let Some(c) = cur {
        let x = ws.el(c);
        if !(x.is_usage && is_performer_kind(&x.kind) && x.name.is_some() && names.len() < 50) {
            break;
        }
        names.insert(0, x.name.clone().unwrap_or_default());
        cur = ws.owner(c);
    }
    let path = names.join(".");
    Some(Performer {
        id: o.qualified_name.clone().unwrap_or_else(|| path.clone()),
        path,
        type_name: o.types.first().cloned(),
    })
}

/// The steps the part usages owned by `owner` perform, at any depth of part usages: in the flow of the action (#1009).
/// A part the owner does not own is not looked at, so its steps are not the flow's.
pub(super) fn performed_steps(ctx: &ToolContext, owner: Eid, depth: u32) -> Vec<Eid> {
    let p = ctx.project;
    let mut out = Vec::new();
    if depth > 8 {
        return out;
    }
    for m in bm::members_of(p, owner) {
        let x = p.ws.el(m);
        if !(x.is_usage && is_performer_kind(&x.kind) && x.name.is_some()) {
            continue;
        }
        for s in bm::members_of(p, m) {
            if bm::is_action_node(p, N::El(s)) {
                out.push(s);
            }
        }
        out.extend(performed_steps(ctx, m, depth + 1));
    }
    out
}

/// The shape of a node of an Action Flow view is `action` (view-model.ts `shapeOf`): not a package, start, done, fork, decision or a state.
fn is_action_shape(kind: &str) -> bool {
    !(is_package(kind)
        || matches!(
            kind,
            "start" | "done" | "fork" | "join" | "decide" | "merge" | "state" | "state def"
        )
        || kind.ends_with(" state"))
}

/// A lane of an Action Flow view (lane-plan.ts `Lane`): its performer's id, or `root`, and its nodes in flow order.
#[derive(Debug, Clone, PartialEq, Eq)]
pub(super) struct Lane {
    pub id: String,
    pub nodes: Vec<String>,
}

/// What lane-plan.ts reads of a view model: the nodes that would stand in lanes and the lines between them.
struct LaneItems {
    /// Id, element kind (empty for a node the model cannot resolve) and performer, in the order of the diagram.
    nodes: Vec<(String, String, Option<String>)>,
    /// From node to node; an end at a pin is at the pin's action.
    lines: Vec<(String, String)>,
    /// Actions are nested in actions, other than in the root's frame: such a view has no lanes.
    nested: bool,
    /// How many nodes have the shape of an action, the frame included.
    actions: usize,
}

/// `laneItems` and the lines of `planLanes` (lane-plan.ts).
fn lane_items(ctx: &ToolContext, doc: &Value, res: &Resolution) -> LaneItems {
    let ws = &ctx.project.ws;
    let vm = view_model(ctx, &Resolver::new(ws), doc, res);
    let pins: HashMap<String, String> = pin_nodes(ctx, &visible_document(doc), res)
        .into_iter()
        .map(|(pid, _, at, _)| (pid, at))
        .collect();
    let plain: Vec<&(String, Option<String>, Option<String>)> = vm
        .nodes
        .iter()
        .filter(|n| !pins.contains_key(&n.0))
        .collect();
    let top: Vec<&str> = plain
        .iter()
        .filter(|n| n.1.is_none())
        .map(|n| n.0.as_str())
        .collect();
    // The root action drawn as a frame that holds all other nodes: the lanes stand inside it.
    let frame = (top.len() == 1 && plain.len() > 1)
        .then(|| top[0])
        .filter(|f| {
            plain
                .iter()
                .all(|n| n.0 == *f || n.1.as_deref() == Some(*f))
        });
    let nested = top.len() != plain.len() && frame.is_none();
    let nodes: Vec<(String, String, Option<String>)> = plain
        .iter()
        .filter(|n| Some(n.0.as_str()) != frame)
        .map(|n| {
            let el = res.get(&n.0).copied().flatten();
            let kind = el.map_or("", |x| bm::kind(ctx.project, x)).to_string();
            let performer = el
                .and_then(N::el)
                .filter(|_| is_action_shape(&kind))
                .and_then(|e| performer_of(ctx, e))
                .map(|p| p.id);
            (n.0.clone(), kind, performer)
        })
        .collect();
    let ids: HashSet<&str> = nodes.iter().map(|n| n.0.as_str()).collect();
    let end = |id: &String| pins.get(id).unwrap_or(id).clone();
    let lines = vm
        .edges
        .iter()
        .filter(|e| {
            matches!(
                e.style.as_str(),
                "succession" | "flow" | "succession-flow" | "message" | "transition"
            )
        })
        .map(|e| (end(&e.source), end(&e.target)))
        .filter(|(a, b)| ids.contains(a.as_str()) && ids.contains(b.as_str()))
        .collect();
    let actions = plain
        .iter()
        .filter_map(|n| res.get(&n.0).copied().flatten())
        .filter(|&x| is_action_shape(bm::kind(ctx.project, x)))
        .count();
    LaneItems {
        nodes,
        lines,
        nested,
        actions,
    }
}

/// `flowOrder` (lane-plan.ts, D224.1): the nodes in succession order, and the predecessors and successors of each without the lines that go back.
fn flow_order(it: &LaneItems) -> (Vec<usize>, Vec<Vec<usize>>, Vec<Vec<usize>>) {
    let n = it.nodes.len();
    let at: HashMap<&str, usize> = it
        .nodes
        .iter()
        .enumerate()
        .map(|(i, x)| (x.0.as_str(), i))
        .collect();
    let (mut succ, mut pred) = (vec![Vec::new(); n], vec![Vec::new(); n]);
    let mut seen = HashSet::new();
    for (a, b) in &it.lines {
        let (a, b) = (at[a.as_str()], at[b.as_str()]);
        if a != b && seen.insert((a, b)) {
            succ[a].push(b);
            pred[b].push(a);
        }
    }
    // 0: not seen, 1: on the way, 2: done.
    let (mut state, mut rank) = (vec![0u8; n], vec![0usize; n]);
    let mut back: HashSet<(usize, usize)> = HashSet::new();
    let mut found = 0;
    let mut visit = |root: usize, state: &mut Vec<u8>| {
        let mut stack = vec![(root, 0usize)];
        state[root] = 1;
        rank[root] = found;
        found += 1;
        while let Some(top) = stack.last_mut() {
            let id = top.0;
            let Some(&next) = succ[id].get(top.1) else {
                state[id] = 2;
                stack.pop();
                continue;
            };
            top.1 += 1;
            if state[next] == 1 {
                back.insert((id, next));
            } else if state[next] == 0 {
                state[next] = 1;
                rank[next] = found;
                found += 1;
                stack.push((next, 0));
            }
        }
    };
    let first = (0..n).filter(|&i| it.nodes[i].1 == "start");
    let free = (0..n).filter(|&i| pred[i].is_empty());
    for i in first.chain(free).chain(0..n) {
        if state[i] == 0 {
            visit(i, &mut state);
        }
    }
    for (i, ps) in pred.iter_mut().enumerate() {
        ps.retain(|&p| !back.contains(&(p, i)));
    }
    let mut left: Vec<usize> = pred.iter().map(Vec::len).collect();
    let mut ready: Vec<usize> = (0..n).filter(|&i| left[i] == 0).collect();
    let mut order = Vec::new();
    while let Some(k) = (0..ready.len()).min_by_key(|&k| rank[ready[k]]) {
        let id = ready.remove(k);
        order.push(id);
        for &s in &succ[id] {
            if back.contains(&(id, s)) {
                continue;
            }
            left[s] -= 1;
            if left[s] == 0 {
                ready.push(s);
            }
        }
    }
    // The successors as `planLanes` lists them: by the order of the nodes they lead to.
    let mut next = vec![Vec::new(); n];
    for (i, ps) in pred.iter().enumerate() {
        for &p in ps {
            next[p].push(i);
        }
    }
    (order, pred, next)
}

/// `planLanes` (lane-plan.ts): the lanes in the order they are drawn, each with its nodes in flow order. `None`: no lanes are drawn.
fn plan_lanes(it: &LaneItems) -> Option<Vec<Lane>> {
    if it.nested || !it.nodes.iter().any(|n| n.2.is_some()) {
        return None;
    }
    let pseudo = |i: usize| matches!(it.nodes[i].1.as_str(), "start" | "done");
    let control = |i: usize| matches!(it.nodes[i].1.as_str(), "fork" | "join" | "decide" | "merge");
    let own = |i: usize| it.nodes[i].2.as_deref().unwrap_or(ROOT_LANE);
    let (order, pred, next) = flow_order(it);
    // Fork, join, decide and merge: the lane of the action before them, else of the action after them (D223.5).
    fn settle<'a>(
        id: usize,
        to: &[Vec<usize>],
        seen: &mut HashSet<usize>,
        lane: &dyn Fn(usize) -> Result<Option<&'a str>, ()>,
    ) -> Option<&'a str> {
        if !seen.insert(id) {
            return None;
        }
        to[id].iter().find_map(|&x| match lane(x) {
            Ok(l) => l,
            Err(()) => settle(x, to, seen, lane),
        })
    }
    let lane = |x: usize| {
        if pseudo(x) {
            Ok(None)
        } else if control(x) {
            Err(())
        } else {
            Ok(Some(own(x)))
        }
    };
    let lane_of = |i: usize| match lane(i) {
        Ok(l) => l,
        Err(()) => settle(i, &pred, &mut HashSet::new(), &lane)
            .or_else(|| settle(i, &next, &mut HashSet::new(), &lane))
            .or(Some(ROOT_LANE)),
    };
    let mut lanes: Vec<Lane> = Vec::new();
    for i in order {
        let Some(l) = lane_of(i) else { continue };
        let id = it.nodes[i].0.clone();
        match lanes.iter_mut().find(|x| x.id == l) {
            Some(x) => x.nodes.push(id),
            None => lanes.push(Lane {
                id: l.to_string(),
                nodes: vec![id],
            }),
        }
    }
    // The lane for actions nobody performs comes first, the others in the order of their first node (D223.4, D223.6).
    lanes.sort_by_key(|l| l.id != ROOT_LANE);
    Some(lanes)
}

/// `lanesSummary`: the lanes as the tools list them, each with its actions.
fn lane_report(it: &LaneItems, lanes: &[Lane]) -> Vec<Value> {
    let actions: HashSet<&str> = it
        .nodes
        .iter()
        .filter(|n| !n.1.is_empty() && is_action_shape(&n.1))
        .map(|n| n.0.as_str())
        .collect();
    lanes
        .iter()
        .map(|l| {
            let of: Vec<&String> = l
                .nodes
                .iter()
                .filter(|n| actions.contains(n.as_str()))
                .collect();
            json!({"performer": l.id, "actions": of})
        })
        .collect()
}

/// `lanesOf` (lanes.ts): with swimlanes on, the lanes and the lane of each node that stands in one.
pub(super) fn lanes_of(
    ctx: &ToolContext,
    doc: &Value,
    res: &Resolution,
) -> Option<(Vec<Value>, HashMap<String, String>)> {
    if doc["kind"] != "actionFlow" || doc["style"]["swimlanes"] != true {
        return None;
    }
    let it = lane_items(ctx, doc, res);
    let lanes = plan_lanes(&it).unwrap_or_default();
    let of = lanes
        .iter()
        .flat_map(|l| l.nodes.iter().map(|n| (n.clone(), l.id.clone())))
        .collect();
    Some((lane_report(&it, &lanes), of))
}

/// How many parts perform the actions that would stand in lanes.
fn performers_in(it: &LaneItems) -> usize {
    it.nodes
        .iter()
        .filter_map(|n| n.2.as_deref())
        .collect::<HashSet<_>>()
        .len()
}

/// The setting of a new Action Flow view (D226): on with 2 to 6 performers, off with one or more than 6. A view with fewer than
/// two actions or without a performer has nothing to decide on, so it has no key.
pub(super) fn with_default_lanes(ctx: &ToolContext, uri: &str, doc: Value) -> Value {
    if doc["kind"] != "actionFlow" {
        return doc;
    }
    let it = lane_items(ctx, &doc, &resolve_doc(ctx, uri, &doc));
    let n = performers_in(&it);
    let on = (n > 0 && it.actions > 1).then(|| json!((LANES_MIN..=LANES_MAX).contains(&n)));
    super::diagram_tools::patch_style(&doc, &[("swimlanes", on)]).unwrap_or(doc)
}

/// A view that had no more than its root gets its first actions: it gets the default now (D226). Any other diagram keeps what it
/// has, and a decision, on or off, stays.
fn default_lanes_after_add(ctx: &ToolContext, uri: &str, before: &Value, after: Value) -> Value {
    if after["kind"] != "actionFlow"
        || !before["style"]["swimlanes"].is_null()
        || items(before, "nodes").len() > 1
    {
        return after;
    }
    with_default_lanes(ctx, uri, after)
}

pub(super) fn many_performers_note(performers: usize) -> String {
    format!("Swimlanes are off because the flow has {performers} performers (more than {LANES_MAX}, each lane adds its full width). Split the flow, or show part of it in a detail diagram (drill-down); turn lanes on anyway with sysml_diagram_view swimlanes: true.")
}

/// What the answer of a tool that made or changed a view says about lanes (lanes.ts `swimlanesAnswer`).
pub(super) fn swimlanes_answer(ctx: &ToolContext, uri: &str, doc: &Value) -> Option<Value> {
    if doc["kind"] != "actionFlow" {
        return None;
    }
    let it = lane_items(ctx, doc, &resolve_doc(ctx, uri, doc));
    let performers = performers_in(&it);
    if doc["style"]["swimlanes"] == true {
        let lanes = plan_lanes(&it);
        let mut out = json!({"on": true, "performers": performers, "lanes": lane_report(&it, lanes.as_deref().unwrap_or_default())});
        if lanes.is_none() {
            out["note"] = json!(if it.nested {
                "No lanes are drawn: actions are nested in other actions on this diagram."
            } else {
                "No lanes are drawn: no part performs the actions on this diagram."
            });
        }
        return Some(out);
    }
    let mut out = json!({"on": false, "performers": performers});
    if performers > LANES_MAX {
        out["note"] = json!(many_performers_note(performers));
    }
    Some(out)
}

/// `behaviorEnds`: the source and target of a succession, transition or flow.
fn behavior_ends(ctx: &ToolContext, n: N) -> Option<(N, N)> {
    let p = ctx.project;
    let owner = bm::owner_of(p, n)?;
    let a = bm::analyze(p, owner);
    if let Some(s) = a.successions.iter().find(|s| s.statement == n) {
        return Some((s.source, s.target));
    }
    if let Some(t) = a.transitions.iter().find(|t| Some(t.statement) == n.el()) {
        return Some((t.source, t.target));
    }
    let f = a.flows.iter().find(|f| Some(f.statement) == n.el())?;
    Some((f.source?, f.target?))
}

/// `relationOf`: the relationship an element expresses, or `None` for an ordinary node.
pub(super) fn relation_of(ctx: &ToolContext, n: N) -> Option<Relation> {
    super::diagram_tools::cached_relation(ctx.project, n, || relation_uncached(ctx, n))
}

fn relation_uncached(ctx: &ToolContext, n: N) -> Option<Relation> {
    if let Some(d) = derivation(ctx, n) {
        return Some(d);
    }
    let p = ctx.project;
    let kind = bm::kind(p, n);
    let owner = bm::owner_of(p, n);
    let scope = owner.or(n.el())?;
    let ends = ends_of(ctx, n);
    if matches!(
        kind,
        "succession" | "transition" | "flow" | "succession flow"
    ) {
        let chain = matches!(kind, "flow" | "succession flow")
            && ends.len() >= 2
            && !owner.is_some_and(|o| is_action_like(&p.ws.el(o).kind))
            && ends.iter().any(|x| x.contains('.'));
        if chain {
            return Some(Relation {
                kind: "flow",
                source: text_end(scope, &ends[0]),
                target: text_end(scope, &ends[ends.len() - 1]),
            });
        }
        if let Some((s, t)) = behavior_ends(ctx, n) {
            let k = match kind {
                "succession" => "succession",
                "transition" => "transition",
                _ => "flow",
            };
            return Some(Relation {
                kind: k,
                source: el_end(scope, s),
                target: el_end(scope, t),
            });
        }
        if !matches!(kind, "flow" | "succession flow") {
            return None;
        }
    }
    if kind == "message" && ends.len() >= 2 {
        // A message between the steps of an action is a flow between them.
        if let Some((s, t)) = behavior_ends(ctx, n) {
            return Some(Relation {
                kind: "flow",
                source: el_end(scope, s),
                target: el_end(scope, t),
            });
        }
        let i = owner.map(|o| bm::interaction_of(p, o));
        let m = i
            .as_ref()
            .and_then(|i| i.messages.iter().find(|m| Some(m.statement) == n.el()));
        let part = |name: Option<&String>| {
            let (i, name) = (i.as_ref()?, name?);
            i.participants
                .iter()
                .find(|x| &x.name == name)
                .and_then(|x| x.element)
        };
        let from = part(m.map(|m| &m.from_participant));
        let to = part(m.map(|m| &m.to_participant));
        if let (Some(f), Some(t)) = (from, to) {
            return Some(Relation {
                kind: "message",
                source: el_end(scope, N::El(f)),
                target: el_end(scope, N::El(t)),
            });
        }
        return Some(Relation {
            kind: "message",
            source: text_end(scope, &ends[0]),
            target: text_end(scope, &ends[ends.len() - 1]),
        });
    }
    if ends.len() >= 2 {
        let first = text_end(scope, &ends[0]);
        let last = text_end(scope, &ends[ends.len() - 1]);
        return Some(match kind {
            "satisfy" => Relation {
                kind: "satisfy",
                source: last,
                target: first,
            },
            "verify" => Relation {
                kind: "verify",
                source: last,
                target: first,
            },
            _ => Relation {
                kind: "other",
                source: first,
                target: last,
            },
        });
    }
    // `verify r;` names the requirement, `verify requirement : R;` types an own usage by it.
    let verified = match kind {
        "verify" if ends.len() == 1 => ends.first(),
        "verify requirement" => n.el().and_then(|e| p.ws.el(e).type_names.first()),
        _ => None,
    };
    if let Some(verified) = verified {
        if let Some(o) = owner {
            return Some(Relation {
                kind: "verify",
                source: End {
                    scope: o,
                    text: None,
                    element: None,
                },
                target: text_end(scope, verified),
            });
        }
    }
    None
}

/// Satisfy, verify and derivation statements anywhere in the workspace, wherever they are owned.
fn workspace_requirement_statements(ctx: &ToolContext) -> Vec<N> {
    let ws = &ctx.project.ws;
    let mut out = Vec::new();
    for (slot, _) in ws.workspace_docs() {
        for (i, x) in ws.tree(slot).elements.iter().enumerate() {
            let n = N::El(ws.eid(slot, i as _));
            if x.kind.contains("satisfy")
                || x.kind.contains("verify")
                || (x.kind == "connection" && derivation(ctx, n).is_some())
            {
                out.push(n);
            }
        }
    }
    out
}

/// The satisfy, verify and derivation statements of the workspace that express a relationship, with
/// the elements their ends can fall on; the same for every diagram, so a run computes them once.
fn requirement_stated(ctx: &ToolContext, r: &Resolver) -> std::rc::Rc<Vec<Stated>> {
    super::diagram_tools::cached_requirement_stated(ctx.project, || {
        workspace_requirement_statements(ctx)
            .into_iter()
            .filter_map(|c| {
                let rel = relation_of(ctx, c)?;
                let ends = [&rel.source, &rel.target];
                Some((c, ends.map(|e| end_candidates(ctx, r, e))))
            })
            .collect()
    })
}

/// Adds the satisfy, verify and derivation lines among the shown elements of a new requirements
/// diagram.
fn add_requirement_lines(
    ctx: &ToolContext,
    r: &Resolver,
    uri: &str,
    doc: Value,
) -> Result<Value, String> {
    if doc["kind"] != "requirements" {
        return Ok(doc);
    }
    // Lines do not change which element a node shows: resolve the nodes once.
    let res = resolve_doc(ctx, uri, &doc);
    let shown = shown_nodes(&doc, &res);
    let mut cur = doc;
    for (cand, ends) in requirement_stated(ctx, r).iter() {
        if !ends_shown(ends, &shown) {
            continue;
        }
        let Some(rel) = relation_of(ctx, *cand) else {
            continue;
        };
        let through = |end: &End| {
            end_element(ctx, r, end, &|x| shown.contains(&x))
                .is_some_and(|n| on_the_way(ctx, end, n))
        };
        if !through(&rel.source) && !through(&rel.target) {
            cur = add_element(ctx, r, uri, &cur, *cand, None, Some(&res))?.doc;
        }
    }
    Ok(cur)
}

/// Whether the diagram already holds this statement as a line or node.
fn on_diagram(ctx: &ToolContext, doc: &Value, n: N) -> bool {
    let Some(rf) = reference_for(ctx, n) else {
        return false;
    };
    let key = reference_key(&Value::Object(rf));
    items(doc, "nodes")
        .iter()
        .chain(items(doc, "edges"))
        .any(|i| reference_key(i) == key)
}

/// `endElement`: the element an end names (the deepest shown one along a dotted name), or without
/// a name the nearest owner of the scope for which `has` holds.
pub(super) fn end_element(
    ctx: &ToolContext,
    r: &Resolver,
    end: &End,
    has: &dyn Fn(N) -> bool,
) -> Option<N> {
    let p = ctx.project;
    if let Some(e) = end.element {
        return has(e).then_some(e);
    }
    let Some(text) = &end.text else {
        let mut o = Some(end.scope);
        while let Some(x) = o {
            if has(N::El(x)) {
                return Some(N::El(x));
            }
            o = p.ws.owner(x);
        }
        return None;
    };
    let segs = crate::model::names::split_qualified(text);
    let qualified = qualified_len(text);
    let mut el: Option<Eid> = None;
    let mut hit = None;
    let mut prefix = String::new();
    for (i, seg) in segs.iter().enumerate() {
        let before = el;
        el = None;
        if i < qualified {
            // The name up to here means what it means to `sysml check`: the resolver knows every
            // declaration of a package, its imports, aliases and private members.
            if i > 0 {
                prefix.push_str("::");
            }
            if i == 0 && seg == "$" {
                prefix.push('$');
                continue;
            }
            prefix.push_str(&crate::model::names::quote_name(seg));
            el = super::diagram_tools::cached_first(p, end.scope, &prefix, || {
                r.resolve(&prefix, end.scope)
            });
        }
        // A package has no members but those the resolver finds.
        el = el.or_else(|| {
            before
                .filter(|&e| i >= qualified || !is_package(&p.ws.el(e).kind))
                .and_then(|e| member_of(ctx, r, e, seg, 0))
        });
        let Some(e) = el else { break };
        if has(N::El(e)) {
            hit = Some(N::El(e));
        }
    }
    hit
}

/// How many segments of a name as written come before its first `.`: `X::A.p.q` has two.
fn qualified_len(text: &str) -> usize {
    let mut quoted = false;
    let mut escaped = false;
    let dot = text.char_indices().find(|&(_, c)| {
        if escaped {
            escaped = false;
        } else if quoted && c == '\\' {
            escaped = true;
        } else if c == '\'' {
            quoted = !quoted;
        }
        c == '.' && !quoted
    });
    crate::model::names::split_qualified(&text[..dot.map_or(text.len(), |(i, _)| i)]).len()
}

pub(super) fn member_of(
    ctx: &ToolContext,
    r: &Resolver,
    el: Eid,
    name: &str,
    depth: u32,
) -> Option<Eid> {
    let p = ctx.project;
    // A package declared in several files is one namespace: its members are in all of them.
    let merged = if matches!(p.ws.el(el).kind.as_str(), "package" | "library package") {
        r.equivalents(el)
    } else {
        vec![el]
    };
    let own = merged.into_iter().find_map(|d| {
        p.ws.members(d)
            .find(|&m| p.ws.el(m).name.as_deref() == Some(name))
    });
    if own.is_some() || depth > 5 {
        return own;
    }
    let x = p.ws.el(el);
    for t in x.type_names.iter().chain(&x.specializes) {
        if let Some(found) = r
            .resolve(t, el)
            .and_then(|d| member_of(ctx, r, d, name, depth + 1))
        {
            return Some(found);
        }
    }
    None
}

// ---------------------------------------------------------------- create.ts

/// `referenceFor`: `{ref}` for a named element, `{locator}` otherwise (`None` without a named owner).
pub(super) fn reference_for(ctx: &ToolContext, n: N) -> Option<Map<String, Value>> {
    let mut m = Map::new();
    if let Some(q) = qn_of(ctx, n) {
        m.insert("ref".into(), json!(q));
    } else {
        m.insert("locator".into(), locator_of(ctx, n)?);
    }
    Some(m)
}

/// `referenceKey` of a stored item (or a reference).
pub(super) fn reference_key(v: &Value) -> String {
    if let Some(r) = v.get("ref").and_then(Value::as_str) {
        return format!("ref:{r}");
    }
    let l = &v["locator"];
    format!(
        "loc:{}\0{}\0{}\0{}",
        l["owner"].as_str().unwrap_or_default(),
        l["kind"].as_str().unwrap_or_default(),
        ends_key(&strs(&l["ends"])),
        l["index"].as_u64().unwrap_or(0)
    )
}

/// `nextId`: the next unused `n<k>` or `e<k>`.
pub(super) fn next_id(doc: &Value, prefix: char) -> String {
    let max = items(doc, "nodes")
        .iter()
        .chain(items(doc, "edges"))
        .filter_map(|i| {
            let rest = id_of(i).strip_prefix(prefix)?;
            (!rest.is_empty() && rest.bytes().all(|b| b.is_ascii_digit()))
                .then(|| rest.parse::<f64>().ok())
                .flatten()
        })
        .fold(0f64, f64::max);
    format!("{prefix}{}", max + 1.0)
}

/// The workspace-relative file of an element (`sourceOf(element.uri)`).
pub(super) fn source_file(ctx: &ToolContext, n: N) -> String {
    let at = n.el().or_else(|| bm::owner_of(ctx.project, n));
    let Some(e) = at else { return String::new() };
    if let Some(d) = ctx.project.doc_of(e) {
        return d.file.clone();
    }
    // An element of a dependency is named by the dependency (`<project>/<path in it>`), never by a path of this machine.
    let uri = ctx.project.ws.uri(e.doc);
    ctx.project
        .dependencies
        .iter()
        .find(|d| d.uri == uri)
        .map(|d| d.file.clone())
        .unwrap_or_default()
}

/// `endNode` of create.ts: the node of the element an end names among the shown nodes.
fn end_node(
    ctx: &ToolContext,
    r: &Resolver,
    doc: &Value,
    end: &End,
    res: &Resolution,
) -> Option<String> {
    let shown: HashSet<N> = items(doc, "nodes")
        .iter()
        .filter_map(|n| res.get(id_of(n)).copied().flatten())
        .collect();
    let target = end_element(ctx, r, end, &|x| shown.contains(&x))?;
    items(doc, "nodes")
        .iter()
        .find(|n| res.get(id_of(n)).copied().flatten() == Some(target))
        .map(|n| id_of(n).to_string())
}

/// Removes white space except inside a quoted name (`'name with spaces'`).
fn strip_space_outside_quotes(t: &str) -> String {
    let (mut quoted, mut escaped) = (false, false);
    t.chars()
        .filter(|&c| {
            if escaped {
                escaped = false;
            } else if quoted && c == '\\' {
                escaped = true;
            } else if c == '\'' {
                quoted = !quoted;
            }
            quoted || !c.is_whitespace()
        })
        .collect()
}

/// Points the stored lines of connections, bindings, satisfy and verify statements at the nodes their ends
/// name now: a line added before the nested part it joins was drawn sits on the owning part until then (#728).
pub(super) fn refresh_edges(ctx: &ToolContext, r: &Resolver, uri: &str, doc: Value) -> Value {
    let res = resolve_doc(ctx, uri, &doc);
    let mut out = doc.clone();
    let Some(edges) = out.get_mut("edges").and_then(Value::as_array_mut) else {
        return doc;
    };
    for e in edges.iter_mut() {
        let Some(n) = res.get(id_of(e)).copied().flatten() else {
            continue;
        };
        let Some(rel) = relation_of(ctx, n) else {
            continue;
        };
        if !matches!(rel.kind, "other" | "satisfy" | "verify" | "derivation") {
            continue;
        }
        let (Some(from), Some(to)) = (
            end_node(ctx, r, &doc, &rel.source, &res),
            end_node(ctx, r, &doc, &rel.target, &res),
        ) else {
            continue;
        };
        if from == to && rel.source.text != rel.target.text {
            continue;
        }
        if e["source"] == json!(from) && e["target"] == json!(to) {
            continue;
        }
        // The stored route, label place and snap points were drawn for the old ends: the line is routed again.
        if let Some(o) = e.as_object_mut() {
            for k in ["points", "label", "snap"] {
                o.remove(k);
            }
        }
        e["source"] = json!(from);
        e["target"] = json!(to);
    }
    out
}

/// `remove_items`, but a stored line whose end node goes while the element it names is still shown
/// through an owner moves back to that owner instead of disappearing (#728).
pub(super) fn remove_items_repointing(
    ctx: &ToolContext,
    r: &Resolver,
    uri: &str,
    doc: &Value,
    ids: &[String],
    vm: Option<&Vm>,
    keep_members: bool,
) -> Value {
    let out = remove_items(doc, ids, vm, keep_members);
    let node_ids: HashSet<&str> = items(doc, "nodes").iter().map(id_of).collect();
    let nodes: Vec<String> = ids
        .iter()
        .filter(|i| node_ids.contains(i.as_str()))
        .cloned()
        .collect();
    if nodes.is_empty() {
        return out;
    }
    let gone = with_descendants(doc, &nodes, vm, keep_members);
    let mut kept = doc.clone();
    kept["nodes"] = out["nodes"].clone();
    let moved = refresh_edges(ctx, r, uri, kept);
    let have: HashMap<&str, &Value> = items(&out, "edges").iter().map(|e| (id_of(e), e)).collect();
    let mut result = out.clone();
    // Lines that stayed are kept as they were; only those that lost an end are taken from the re-pointed copy.
    result["edges"] = Value::Array(
        items(&moved, "edges")
            .iter()
            .filter_map(|e| {
                if let Some(&kept) = have.get(id_of(e)) {
                    return Some(kept.clone());
                }
                let at = |k: &str| e[k].as_str().unwrap_or_default().to_string();
                (!ids.iter().any(|i| i == id_of(e))
                    && !gone.contains(&at("source"))
                    && !gone.contains(&at("target")))
                .then(|| e.clone())
            })
            .collect(),
    );
    result
}

/// The outcome of `addElement`.
pub(super) struct Added {
    pub doc: Value,
    pub id: Option<String>,
    pub added: bool,
}

/// `addElement`: the element as a node (inside `parent`), or a relationship as a line when both its
/// ends are shown. An element already on the diagram is not added again.
pub(super) fn add_element(
    ctx: &ToolContext,
    r: &Resolver,
    uri: &str,
    doc: &Value,
    n: N,
    parent: Option<&str>,
    res: Option<&Resolution>,
) -> Result<Added, String> {
    let same = |id: Option<String>| Added {
        doc: doc.clone(),
        id,
        added: false,
    };
    let Some(rf) = reference_for(ctx, n) else {
        return Ok(same(None));
    };
    let key = reference_key(&Value::Object(rf.clone()));
    if let Some(x) = items(doc, "nodes")
        .iter()
        .chain(items(doc, "edges"))
        .find(|i| reference_key(i) == key)
    {
        return Ok(same(Some(id_of(x).to_string())));
    }
    if let Some(pid) = parent {
        if !items(doc, "nodes").iter().any(|x| id_of(x) == pid) {
            return Err(format!("No node {pid}"));
        }
    }
    let src = source_file(ctx, n);
    let mut sources = strs(&doc["sources"]);
    // An empty entry was written for an element of a dependency in older files: the dependency's name replaces it.
    if !src.is_empty() {
        // ... and so does the path of this machine that older files hold for the same file.
        let legacy = n
            .el()
            .or_else(|| bm::owner_of(ctx.project, n))
            .map(|e| super::decode_path(ctx.project.ws.uri(e.doc).trim_start_matches("file://")))
            .unwrap_or_default();
        sources.retain(|s| !s.is_empty() && (*s == src || *s != legacy));
    }
    if !sources.contains(&src) {
        sources.push(src);
        sources.sort();
    }
    let mut out = doc.clone();
    if let Some(rel) = relation_of(ctx, n) {
        let own;
        let res = match res {
            Some(x) => x,
            None => {
                own = resolve_doc(ctx, uri, doc);
                &own
            }
        };
        let from = end_node(ctx, r, doc, &rel.source, res);
        let to = end_node(ctx, r, doc, &rel.target, res);
        let (Some(from), Some(to)) = (from, to) else {
            return Ok(same(None));
        };
        // A requirements view shows requirement relationships, not interconnections.
        if doc["kind"] == "requirements"
            && matches!(rel.kind, "other")
            && ["connection", "interface", "binding", "connect", "bind"]
                .iter()
                .any(|w| bm::kind(ctx.project, n).split(' ').any(|k| k == *w))
        {
            return Ok(same(None));
        }
        // Ends naming different nested parts that are not drawn fall on one node: no self-loop.
        if from == to && rel.source.text != rel.target.text {
            return Ok(same(None));
        }
        let id = next_id(doc, 'e');
        let mut e = Map::new();
        e.insert("id".into(), json!(id));
        e.extend(rf);
        e.insert("source".into(), json!(from));
        e.insert("target".into(), json!(to));
        out["sources"] = json!(sources);
        push(&mut out, "edges", Value::Object(e));
        return Ok(Added {
            doc: out,
            id: Some(id),
            added: true,
        });
    }
    // A succession or transition with an end that leads nowhere is still a line, never a node.
    if matches!(bm::kind(ctx.project, n), "succession" | "transition") {
        return Ok(same(None));
    }
    let id = next_id(doc, 'n');
    let mut node = Map::new();
    node.insert("id".into(), json!(id));
    node.extend(rf);
    if let Some(pid) = parent {
        node.insert("parent".into(), json!(pid));
    }
    out["sources"] = json!(sources);
    push(&mut out, "nodes", Value::Object(node));
    Ok(Added {
        doc: out,
        id: Some(id),
        added: true,
    })
}

fn push(doc: &mut Value, key: &str, v: Value) {
    match doc.get_mut(key).and_then(Value::as_array_mut) {
        Some(a) => a.push(v),
        None => doc[key] = json!([v]),
    }
}

/// A relationship statement and the elements each of its two ends can fall on.
pub(super) type Stated = (N, [Vec<N>; 2]);

/// What an owner owns, as [`owned`], with what a named objective of it owns: the `verify` statements
/// of a verification case are the case's, whether its objective has a name or not.
fn owned_statements(ctx: &ToolContext, owner: Eid) -> Vec<N> {
    let p = ctx.project;
    let mut out: Vec<N> = owned(ctx, owner).iter().map(|o| o.0).collect();
    for m in p.ws.members(owner) {
        let x = p.ws.el(m);
        if x.kind == "objective" && x.qualified_name.is_some() {
            out.extend(owned(ctx, m).iter().map(|o| o.0));
        }
    }
    out
}

/// The relationship statements an owner holds, with the elements their ends can fall on. They do
/// not depend on the diagram, so a run (`RunGuard`) computes them once per owner.
fn stated_of(ctx: &ToolContext, r: &Resolver, oe: Eid) -> std::rc::Rc<Vec<Stated>> {
    super::diagram_tools::cached_stated(ctx.project, oe, || {
        owned_statements(ctx, oe)
            .into_iter()
            .filter_map(|c| {
                let rel = relation_of(ctx, c)?;
                let ends = [&rel.source, &rel.target];
                Some((c, ends.map(|e| end_candidates(ctx, r, e))))
            })
            .collect()
    })
}

/// The elements the two ends of each allocation of the workspace name, those that resolve.
fn allocation_ends(ctx: &ToolContext, r: &Resolver) -> std::rc::Rc<Vec<(Eid, Eid)>> {
    let p = ctx.project;
    super::diagram_tools::cached_allocation_ends(p, || {
        let of = |&m: &Eid| {
            let at = |t: &String| {
                let t = strip_space_outside_quotes(t);
                r.resolve(&t, m)
                    .or_else(|| p.ws.owner(m).and_then(|o| r.resolve(&t, o)))
            };
            let ends = &p.ws.el(m).ends;
            Some((at(ends.first()?)?, at(ends.get(1)?)?))
        };
        super::diagram_tools::workspace_allocations(p)
            .iter()
            .filter_map(of)
            .collect()
    })
}

/// The resolver of a run over one unchanged model, and the relationship statements of the owners it
/// looked at: both serve every diagram of the run.
pub(super) struct Reader<'a> {
    r: Resolver<'a>,
    stated: std::cell::RefCell<HashMap<Eid, std::rc::Rc<Vec<Stated>>>>,
}

impl<'a> Reader<'a> {
    pub fn new(ctx: &ToolContext<'a>) -> Reader<'a> {
        Reader {
            r: Resolver::new(&ctx.project.ws),
            stated: Default::default(),
        }
    }

    /// The relationship statements that `owner` owns.
    fn stated(&self, ctx: &ToolContext, owner: Eid) -> std::rc::Rc<Vec<Stated>> {
        if let Some(s) = self.stated.borrow().get(&owner) {
            return s.clone();
        }
        let s = stated_of(ctx, &self.r, owner);
        self.stated.borrow_mut().insert(owner, s.clone());
        s
    }
}

impl<'a> std::ops::Deref for Reader<'a> {
    type Target = Resolver<'a>;
    fn deref(&self) -> &Resolver<'a> {
        &self.r
    }
}

/// The elements an end can fall on, whichever nodes are shown: what `end_element` tests `has` on.
fn end_candidates(ctx: &ToolContext, r: &Resolver, end: &End) -> Vec<N> {
    let seen = std::cell::RefCell::new(Vec::new());
    end_element(ctx, r, end, &|x| {
        seen.borrow_mut().push(x);
        false
    });
    seen.into_inner()
}

/// Whether both ends of a statement can fall on a shown element: a quick test before
/// `add_element`, which looks at the whole document.
fn ends_shown(ends: &[Vec<N>; 2], shown: &HashSet<N>) -> bool {
    ends.iter().all(|e| e.iter().any(|x| shown.contains(x)))
}

/// The same quick test for a relationship whose ends were not looked up yet.
fn relation_shown(ctx: &ToolContext, r: &Resolver, rel: &Relation, shown: &HashSet<N>) -> bool {
    [&rel.source, &rel.target]
        .into_iter()
        .all(|end| end_element(ctx, r, end, &|x| shown.contains(&x)).is_some())
}

/// The reference keys of the nodes and lines of `doc` (what `add_element` compares).
fn drawn_keys(doc: &Value) -> HashSet<String> {
    items(doc, "nodes")
        .iter()
        .chain(items(doc, "edges"))
        .map(reference_key)
        .collect()
}

/// The reference key `add_element` gives an element; empty for one that cannot be referenced.
fn reference_key_of(ctx: &ToolContext, n: N) -> String {
    reference_for(ctx, n).map_or_else(String::new, |rf| reference_key(&Value::Object(rf)))
}

/// Whether an end falls on a package only because its name leads through it (`Reqs::r1` while just
/// `Reqs` is shown), or because the package owns the verification case that is meant: a line to
/// that frame would not say what the statement says.
fn on_the_way(ctx: &ToolContext, end: &End, n: N) -> bool {
    let Some(e) = n.el().filter(|_| end.element.is_none()) else {
        return false;
    };
    let x = ctx.project.ws.el(e);
    is_package(&x.kind)
        && end.text.as_ref().is_none_or(|t| {
            crate::model::names::split_qualified(t)
                .last()
                .map(String::as_str)
                != x.name.as_deref()
        })
}

/// The elements the nodes of `doc` show.
fn shown_nodes(doc: &Value, res: &Resolution) -> HashSet<N> {
    items(doc, "nodes")
        .iter()
        .filter_map(|n| res.get(id_of(n)).copied().flatten())
        .collect()
}

/// The outcome of `addElements`.
pub(super) struct AddedAll {
    pub doc: Value,
    pub ids: Vec<String>,
    pub added: Vec<String>,
    /// The lines an add drew of its own accord, as `style source -> target` (#918).
    pub drawn: Vec<String>,
    /// Lines whose ends are both drawn that were not drawn, counted by kind (#918).
    pub left_out: std::collections::BTreeMap<String, usize>,
}

/// Which lines `add_elements` draws around what it adds (#918).
pub(super) enum Lines {
    /// Every relationship around the elements whose ends are drawn (creating a diagram).
    All,
    /// The rule of an add: a line between a new node and a shown node, of a kind this view shows
    /// already or draws as its main lines, and nothing between two nodes that were there before.
    /// `extra` names kinds drawn among all shown nodes as well.
    Added { extra: Vec<String> },
}

/// The kinds of line a view draws when an element is added to it, besides those it shows already.
pub(super) fn main_lines(kind: &str) -> &'static [&'static str] {
    match kind {
        "actionFlow" => &["succession", "flow", "succession-flow"],
        "stateTransition" => &["transition"],
        "sequence" => &["message"],
        "requirements" => &["satisfy", "verify", "derivation"],
        "interconnection" => &["connection", "interface", "binding", "flow"],
        _ => &[
            "transition",
            "message",
            "allocation",
            "connection",
            "interface",
            "binding",
            "flow",
            "succession",
            "satisfy",
            "verify",
            "derivation",
        ],
    }
}

/// The answer's account of the lines an add left out, and how to add them.
pub(super) fn left_out_answer(by_kind: &std::collections::BTreeMap<String, usize>) -> Value {
    json!({
        "count": by_kind.values().sum::<usize>(),
        "byKind": by_kind,
        "toAdd": "Pass `lines` with the kinds to draw them among all shown nodes (for example [\"dependency\"]), or name the relationship in `elements`."
    })
}

/// The decision of `Lines::Added` for one diagram.
struct LinePolicy {
    allowed: HashSet<String>,
    extra: HashSet<String>,
    before: HashSet<String>,
    /// The statements left out so far, with their kind of line.
    left: Vec<(N, &'static str)>,
}

impl LinePolicy {
    fn new(
        ctx: &ToolContext,
        r: &Resolver,
        uri: &str,
        doc: &Value,
        extra: &[String],
    ) -> LinePolicy {
        let res = resolve_doc(ctx, uri, doc);
        let mut allowed: HashSet<String> = main_lines(doc["kind"].as_str().unwrap_or("general"))
            .iter()
            .map(|s| s.to_string())
            .collect();
        allowed.extend(
            view_model(ctx, r, doc, &res)
                .edges
                .iter()
                .map(|e| e.style.clone()),
        );
        allowed.extend(extra.iter().cloned());
        LinePolicy {
            allowed,
            extra: extra.iter().cloned().collect(),
            left: Vec::new(),
            before: items(doc, "nodes")
                .iter()
                .map(|n| id_of(n).to_string())
                .collect(),
        }
    }
    fn wants(&self, style: &str, from: &str, to: &str) -> bool {
        if self.extra.contains(style) {
            return true;
        }
        self.allowed.contains(style) && (!self.before.contains(from) || !self.before.contains(to))
    }
}

/// Draws one relationship statement whose ends are both shown, if the policy wants its line; whether
/// a line was added.
fn draw_statement(
    ctx: &ToolContext,
    r: &Resolver,
    uri: &str,
    out: &mut AddedAll,
    res: &Resolution,
    cand: N,
    policy: &mut Option<LinePolicy>,
) -> Result<bool, String> {
    let mut label = None;
    if let Some(pol) = policy {
        let Some(rel) = relation_of(ctx, cand) else {
            return Ok(false);
        };
        let (Some(from), Some(to)) = (
            end_node(ctx, r, &out.doc, &rel.source, res),
            end_node(ctx, r, &out.doc, &rel.target, res),
        ) else {
            return Ok(false);
        };
        let through = |id: &str, end: &End| {
            let n = res.get(id).copied().flatten();
            n.is_some_and(|n| on_the_way(ctx, end, n))
        };
        if through(&from, &rel.source)
            || through(&to, &rel.target)
            || on_diagram(ctx, &out.doc, cand)
        {
            return Ok(false);
        }
        let style = line_style(ctx, cand, &rel);
        if !pol.wants(style, &from, &to) {
            if from != to && !pol.left.iter().any(|(n, _)| *n == cand) {
                pol.left.push((cand, style));
            }
            return Ok(false);
        }
        let name = |id: &str| {
            res.get(id)
                .copied()
                .flatten()
                .and_then(|n| qn_of(ctx, n))
                .unwrap_or(id)
                .to_string()
        };
        label = Some(format!("{style} {} -> {}", name(&from), name(&to)));
    }
    let e = add_element(ctx, r, uri, &out.doc, cand, None, Some(res))?;
    out.doc = e.doc;
    let (true, Some(id)) = (e.added, e.id) else {
        return Ok(false);
    };
    out.added.push(id);
    out.drawn.extend(label);
    Ok(true)
}

/// The kind of line a relationship is drawn as.
fn line_style(ctx: &ToolContext, n: N, rel: &Relation) -> &'static str {
    if rel.kind == "derivation" {
        "derivation"
    } else {
        edge_style_of(bm::kind(ctx.project, n))
    }
}

/// The views whose nodes nest by ownership; a behaviour view lays out steps, states or lifelines.
fn is_structure_view(doc: &Value) -> bool {
    matches!(
        doc["kind"].as_str(),
        Some("general" | "interconnection" | "requirements")
    )
}

/// The node a step of the root of an Action Flow view goes into when it is added: the root's frame, or the nearest shown action
/// on the way up (#1009). The rule of creation: only steps the root owns or inherits, directly or through
/// part usages.
fn step_parent(
    ctx: &ToolContext,
    r: &Resolver,
    doc: &Value,
    res: &Resolution,
    n: N,
) -> Option<String> {
    let p = ctx.project;
    if doc["kind"] != "actionFlow" || !bm::is_action_node(p, n) {
        return None;
    }
    let root_qn = doc["root"].as_str()?;
    let shown = |o: Eid| {
        items(doc, "nodes")
            .iter()
            .find(|i| res.get(id_of(i)).copied().flatten() == Some(N::El(o)))
            .map(|i| id_of(i).to_string())
    };
    let (root, root_id) = items(doc, "nodes").iter().find_map(|i| {
        let e = res.get(id_of(i)).copied().flatten()?.el()?;
        (p.ws.el(e).qualified_name.as_deref() == Some(root_qn)).then(|| (e, id_of(i).to_string()))
    })?;
    let mut from = vec![root];
    let mut at = 0;
    while let Some(&e) = from.get(at) {
        at += 1;
        for t in r.supertypes(e) {
            if !from.contains(&t) {
                from.push(t);
            }
        }
    }
    let mut near: Option<String> = None;
    let mut cur = bm::owner_of(p, n);
    while let Some(o) = cur {
        let x = p.ws.el(o);
        if x.qualified_name.as_deref() == Some(root_qn) || from.contains(&o) {
            return near.or(Some(root_id));
        }
        if !(x.is_usage && (is_performer_kind(&x.kind) || bm::is_action_node(p, N::El(o)))) {
            return None;
        }
        if near.is_none() {
            near = shown(o);
        }
        cur = p.ws.owner(o);
    }
    None
}

/// How many owners an element has above it.
fn depth_of(ctx: &ToolContext, n: N) -> usize {
    let ws = &ctx.project.ws;
    std::iter::successors(bm::owner_of(ctx.project, n), |&o| ws.owner(o)).count()
}

/// The node an element without a more specific place goes inside (#826): that of its nearest owner
/// on the diagram, the root's frame included. A use case root is an oval, so nothing goes inside
/// it. In a requirements view only packages hold nodes: a nested requirement is drawn beside its
/// owner, with a line.
fn nearest_owner_node(ctx: &ToolContext, doc: &Value, res: &Resolution, n: N) -> Option<String> {
    let ws = &ctx.project.ws;
    let kind = doc["kind"].as_str().unwrap_or_default();
    if !is_structure_view(doc) {
        return None;
    }
    let root = doc["root"].as_str();
    std::iter::successors(bm::owner_of(ctx.project, n), |&o| ws.owner(o)).find_map(|o| {
        let x = ws.el(o);
        let package = is_package(&x.kind);
        let oval_root = matches!(x.kind.as_str(), "use case" | "use case def")
            && x.qualified_name.as_deref() == root;
        if oval_root || (kind == "requirements" && !package) {
            return None;
        }
        items(doc, "nodes")
            .iter()
            .find(|i| {
                let shown = res.get(id_of(i)).copied().flatten();
                // A package declared in several files is one node.
                shown == Some(N::El(o))
                    || (package
                        && x.qualified_name.is_some()
                        && shown.and_then(|s| qn_of(ctx, s)) == x.qualified_name.as_deref())
            })
            .map(|i| id_of(i).to_string())
    })
}

/// The node a port sits on: its owner's, which is added (inside its own nearest shown owner) when
/// it is not shown (#889). None for a port owned by a package or by library content.
fn port_owner_node(
    ctx: &ToolContext,
    r: &Resolver,
    uri: &str,
    out: &mut AddedAll,
    owner: Option<Eid>,
) -> Result<Option<String>, String> {
    let ws = &ctx.project.ws;
    let Some(o) = owner.filter(|&o| {
        !ws.is_library(o) && relation_of(ctx, N::El(o)).is_none() && !is_package(&ws.el(o).kind)
    }) else {
        return Ok(None);
    };
    let res = resolve_doc(ctx, uri, &out.doc);
    let shown = items(&out.doc, "nodes")
        .iter()
        .find(|n| res.get(id_of(n)).copied().flatten() == Some(N::El(o)))
        .map(|n| id_of(n).to_string());
    if shown.is_some() {
        return Ok(shown);
    }
    let mut parent = None;
    if bm::kind(ctx.project, N::El(o)) == "port" {
        parent = port_owner_node(ctx, r, uri, out, ws.owner(o))?;
    }
    if parent.is_none() {
        parent = nearest_owner_node(ctx, &out.doc, &res, N::El(o));
    }
    let a = add_element(ctx, r, uri, &out.doc, N::El(o), parent.as_deref(), None)?;
    out.doc = a.doc;
    if let (true, Some(id)) = (a.added, &a.id) {
        out.added.push(id.clone());
    }
    Ok(a.id)
}

/// `addElements`: add elements as the user does, each inside the node of its nearest shown owner
/// (a port on its owner) and with the relationship lines around it whose ends are both drawn.
pub(super) fn add_elements(
    ctx: &ToolContext,
    r: &Reader,
    uri: &str,
    doc: &Value,
    elements: &[N],
    lines: &Lines,
) -> Result<AddedAll, String> {
    let p = ctx.project;
    let mut out = AddedAll {
        doc: doc.clone(),
        ids: Vec::new(),
        added: Vec::new(),
        drawn: Vec::new(),
        left_out: Default::default(),
    };
    let mut policy = match lines {
        Lines::All => None,
        Lines::Added { extra } => Some(LinePolicy::new(ctx, r, uri, doc, extra)),
    };
    let mut tried: HashMap<N, [Vec<N>; 2]> = HashMap::new();
    // Owners before what they own, so a nested element lands inside its owner's node whatever the
    // order given (#826); lines last, when their ends are drawn.
    let mut elements = elements.to_vec();
    elements.sort_by_cached_key(|&n| (relation_of(ctx, n).is_some(), depth_of(ctx, n)));
    for el in elements {
        if relation_of(ctx, el).is_some() {
            let a = add_element(ctx, r, uri, &out.doc, el, None, None)?;
            out.doc = a.doc;
            if let Some(id) = a.id {
                if a.added {
                    out.added.push(id.clone());
                }
                out.ids.push(id);
            }
            continue;
        }
        let res0 = resolve_doc(ctx, uri, &out.doc);
        let node_of = |want: &dyn Fn(N) -> bool| {
            items(&out.doc, "nodes")
                .iter()
                .find(|n| res0.get(id_of(n)).copied().flatten().is_some_and(want))
                .map(|n| id_of(n).to_string())
        };
        let el_owner = bm::owner_of(p, el);
        let mut parent = None;
        if out.doc["kind"] == "interconnection" {
            if let Some(o) = el_owner {
                parent = node_of(&|x| x == N::El(o));
                if parent.is_none()
                    && (bm::kind(p, el) == "port" || bm::kind(p, el).starts_with("part"))
                {
                    // A part goes inside only when exactly one shown usage is typed by its
                    // definition; with several it is not guessed.
                    let typed: Vec<String> = items(&out.doc, "nodes")
                        .iter()
                        .filter(|n| {
                            res0.get(id_of(n)).copied().flatten().is_some_and(|x| {
                                x.el().is_some_and(|xe| {
                                    p.ws.el(xe)
                                        .type_names
                                        .iter()
                                        .any(|t| r.resolve(t, xe) == Some(o))
                                })
                            })
                        })
                        .map(|n| id_of(n).to_string())
                        .collect();
                    if bm::kind(p, el) == "port" || typed.len() == 1 {
                        parent = typed.into_iter().next();
                    }
                }
            }
        }
        if parent.is_none() && bm::kind(p, el) == "port" && is_structure_view(&out.doc) {
            parent = port_owner_node(ctx, r, uri, &mut out, el_owner)?;
        }
        if parent.is_none() {
            parent = nearest_owner_node(ctx, &out.doc, &res0, el);
        }
        if parent.is_none() {
            parent = step_parent(ctx, r, &out.doc, &res0, el);
        }
        let a = add_element(ctx, r, uri, &out.doc, el, parent.as_deref(), None)?;
        out.doc = a.doc;
        let Some(id) = a.id else { continue };
        out.ids.push(id.clone());
        if a.added {
            out.added.push(id);
        } else if policy.is_none() {
            continue;
        }
        // An element that is shown already gets the kinds `lines` names, so an add can be followed
        // by a second one that asks for the lines the first left out.
        let sources = strs(&out.doc["sources"]);
        let root_el = out.doc["root"]
            .as_str()
            .and_then(|root| resolve_item(ctx, &json!({ "ref": root }), &sources, uri));
        let parent_el = parent
            .as_deref()
            .and_then(|pid| res0.get(pid).copied().flatten());
        let mut owners: Vec<N> = Vec::new();
        let mut up = el_owner.and_then(|o| p.ws.owner(o));
        let mut chain: Vec<N> = Vec::new();
        while let Some(u) = up {
            chain.push(N::El(u));
            up = p.ws.owner(u);
        }
        for o in [Some(el), el_owner.map(N::El), parent_el, root_el]
            .into_iter()
            .flatten()
            .chain(chain)
        {
            if !owners.contains(&o) {
                owners.push(o);
            }
        }
        // Lines do not change which element a node shows: resolve the nodes once.
        let res = resolve_doc(ctx, uri, &out.doc);
        let shown = shown_nodes(&out.doc, &res);
        // A requirement does not know the cases that verify it: ask those on the diagram.
        for n in items(&out.doc, "nodes") {
            let Some(c) = res.get(id_of(n)).copied().flatten() else {
                continue;
            };
            if matches!(bm::kind(p, c), "verification" | "verification def") && !owners.contains(&c)
            {
                owners.push(c);
            }
        }
        let mut drawn = drawn_keys(&out.doc);
        for o in owners {
            let Some(oe) = o.el() else { continue };
            let stated = r.stated(ctx, oe);
            for (cand, ends) in stated.iter() {
                if !ends_shown(ends, &shown) {
                    continue;
                }
                // A line that is drawn already changes nothing: skip it without copying the document.
                if drawn.contains(&reference_key_of(ctx, *cand)) {
                    continue;
                }
                // A line that was not drawn is not drawn now either, until another of the elements
                // its ends can fall on is shown: nothing else decides it within one add.
                let at: [Vec<N>; 2] = ends
                    .clone()
                    .map(|e| e.into_iter().filter(|x| shown.contains(x)).collect());
                if tried.get(cand) == Some(&at) {
                    continue;
                }
                if draw_statement(ctx, r, uri, &mut out, &res, *cand, &mut policy)? {
                    drawn.insert(reference_key_of(ctx, *cand));
                } else {
                    tried.insert(*cand, at);
                }
            }
        }
    }
    out.doc = refresh_edges(ctx, r, uri, out.doc);
    // Once for all the elements: the workspace scan is the costly part on a large model.
    if out.doc["kind"] == "requirements" {
        let res = resolve_doc(ctx, uri, &out.doc);
        let shown = shown_nodes(&out.doc, &res);
        for (cand, ends) in requirement_stated(ctx, r).iter() {
            if ends_shown(ends, &shown) {
                draw_statement(ctx, r, uri, &mut out, &res, *cand, &mut policy)?;
            }
        }
    }
    // A statement left out at first may be drawn since: named itself, or an end was added later.
    for (n, style) in policy.map(|p| p.left).unwrap_or_default() {
        if !on_diagram(ctx, &out.doc, n) {
            *out.left_out.entry(style.to_string()).or_default() += 1;
        }
    }
    // The first actions of a new Action Flow view decide whether it has lanes (add-action-swimlanes D226).
    if !out.added.is_empty() {
        out.doc = default_lanes_after_add(ctx, uri, doc, out.doc);
    }
    Ok(out)
}

// ---------------------------------------------------------------- view-model.ts (edges)

/// A line of the view: a stored edge with its drawn ends, or one derived from the model.
#[derive(Debug, Clone)]
pub(super) struct VmEdge {
    pub id: String,
    pub source: String,
    pub target: String,
    pub style: String,
    pub derived: bool,
}

/// The parts of the view model the tools read.
#[derive(Debug, Default)]
pub(super) struct Vm {
    /// Ids of the nodes drawn, each with its stored parent and (a port) the node it sits on.
    pub nodes: Vec<(String, Option<String>, Option<String>)>,
    pub edges: Vec<VmEdge>,
    /// A Sequence View's context (#788, #833): the id of the root node, drawn as the box the
    /// lifelines sit in. Selectable (it is the root element), never a movable or removable node.
    pub context: Option<String>,
}

fn edge_style_of(kind: &str) -> &'static str {
    match kind {
        "succession" => "succession",
        "transition" => "transition",
        "flow" => "flow",
        "succession flow" => "succession-flow",
        "message" => "message",
        "connect" | "connection" => "connection",
        "satisfy" | "satisfy requirement" => "satisfy",
        "verify" | "verify requirement" => "verify",
        "dependency" => "dependency",
        "interface" => "interface",
        "bind" => "binding",
        "allocation" | "allocate" => "allocation",
        k if k.contains("connection") => "connection",
        _ => "generic",
    }
}

/// `visibleDocument`: the nodes of the applied aspect that are not hidden, and the lines among them.
pub(super) fn visible_document(doc: &Value) -> Value {
    let name = active_aspect(doc);
    let nodes = items(doc, "nodes");
    if name.is_none() && !nodes.iter().any(|n| flagged(n, "hidden")) {
        return doc.clone();
    }
    let listed: Option<HashSet<String>> = name.map(|nm| {
        aspects_of(doc)
            .into_iter()
            .find(|(k, _)| *k == nm)
            .map(|x| x.1.into_iter().collect())
            .unwrap_or_default()
    });
    let by_id: HashMap<&str, &Value> = nodes.iter().map(|n| (id_of(n), n)).collect();
    fn shown(
        n: &Value,
        by_id: &HashMap<&str, &Value>,
        listed: &Option<HashSet<String>>,
        depth: usize,
    ) -> bool {
        !flagged(n, "hidden")
            && listed.as_ref().is_none_or(|l| l.contains(id_of(n)))
            && match n["parent"].as_str() {
                None => true,
                Some(p) => {
                    depth < 100
                        && by_id
                            .get(p)
                            .is_some_and(|x| shown(x, by_id, listed, depth + 1))
                }
            }
    }
    let kept: Vec<Value> = nodes
        .iter()
        .filter(|n| shown(n, &by_id, &listed, 0))
        .cloned()
        .collect();
    let ids: HashSet<&str> = kept.iter().map(id_of).collect();
    let edges: Vec<Value> = items(doc, "edges")
        .iter()
        .filter(|e| {
            ids.contains(e["source"].as_str().unwrap_or_default())
                && ids.contains(e["target"].as_str().unwrap_or_default())
        })
        .cloned()
        .collect();
    let mut out = doc.clone();
    out["nodes"] = Value::Array(kept);
    out["edges"] = Value::Array(edges);
    out
}

pub(super) fn is_reference_usage(ctx: &ToolContext, e: Eid) -> bool {
    let mut t = source_text(ctx, e).trim_start();
    loop {
        if let Some(rest) = t.strip_prefix('#') {
            let rest = rest.trim_start();
            let w = rest
                .find(|c: char| !(c.is_alphanumeric() || c == '_'))
                .unwrap_or(rest.len());
            if w == 0 || !rest[w..].starts_with(char::is_whitespace) {
                break;
            }
            t = rest[w..].trim_start();
            continue;
        }
        let w = t
            .find(|c: char| !(c.is_alphanumeric() || c == '_'))
            .unwrap_or(t.len());
        let word = &t[..w];
        if word == "ref" {
            return true;
        }
        let modifier = matches!(
            word,
            "private"
                | "protected"
                | "public"
                | "abstract"
                | "readonly"
                | "derived"
                | "end"
                | "in"
                | "out"
                | "inout"
        );
        if !modifier || !t[w..].starts_with(char::is_whitespace) {
            return false;
        }
        t = t[w..].trim_start();
    }
    false
}

/// `inheritedFrom`: the element that declares `n` when `context` only inherits it.
fn inherited_from(ctx: &ToolContext, r: &Resolver, n: N, context: Eid) -> Option<Eid> {
    let p = ctx.project;
    let mut e = Some(n);
    let mut i = 0;
    while let Some(x) = e {
        if x == N::El(context) || i >= 200 {
            break;
        }
        let owner = bm::owner_of(p, x);
        if owner == Some(context) {
            return None;
        }
        if let Some(xe) = x.el() {
            if let Some(h) = r
                .inherited_members(context)
                .into_iter()
                .find(|m| m.member == xe)
            {
                return Some(h.declared_in);
            }
        }
        e = owner.map(N::El);
        i += 1;
    }
    None
}

const USE_CASE_KINDS: [&str; 3] = ["use case", "use case def", "include use case"];

/// `buildViewModel`, the nodes drawn and the lines only: stored lines with the ends they are drawn
/// between, and the lines derived from the model (composition, typing, specialization, ...).
pub(super) fn view_model(ctx: &ToolContext, r: &Resolver, full: &Value, res: &Resolution) -> Vm {
    let p = ctx.project;
    let doc = visible_document(full);
    let kind = doc["kind"].as_str().unwrap_or_default().to_string();
    let nodes = items(&doc, "nodes");
    let mut node_of: HashMap<N, String> = HashMap::new();
    let mut order: Vec<(N, String)> = Vec::new();
    for n in nodes {
        if let Some(el) = res.get(id_of(n)).copied().flatten() {
            if let std::collections::hash_map::Entry::Vacant(v) = node_of.entry(el) {
                v.insert(id_of(n).to_string());
                order.push((el, id_of(n).to_string()));
            }
        }
    }
    let general = kind == "general";
    let by_id: HashMap<&str, &Value> = nodes.iter().map(|n| (id_of(n), n)).collect();
    let parent_of = |id: &str| -> Option<String> {
        by_id
            .get(id)
            .and_then(|n| n["parent"].as_str())
            .map(str::to_string)
    };
    let hidden_root = (kind == "sequence")
        .then(|| {
            nodes
                .iter()
                .find(|n| n.get("ref").is_some() && n["ref"] == doc["root"])
                .map(|n| id_of(n).to_string())
        })
        .flatten();

    // Nodes: the stored parent, and the node a port sits on.
    let mut vm = Vm::default();
    // `style.sequenceContext: false` hides the box, as in the TypeScript view model.
    if doc["style"]["sequenceContext"] != false {
        vm.context = hidden_root
            .clone()
            .filter(|h| res.get(h.as_str()).copied().flatten().is_some());
    }
    let mut inherited: HashMap<String, bool> = HashMap::new();
    let mut inherited_of = |id: &str| -> bool {
        // Iterative form of `inheritedOf`: walk up the containers until a direct inheritance is found.
        if let Some(v) = inherited.get(id) {
            return *v;
        }
        let mut chain = Vec::new();
        let mut cur = Some(id.to_string());
        let mut found = false;
        let mut depth = 0;
        while let Some(c) = cur {
            if let Some(v) = inherited.get(&c) {
                found = *v;
                break;
            }
            chain.push(c.clone());
            let Some(el) = res.get(&c).copied().flatten() else {
                break;
            };
            if depth > 50 {
                break;
            }
            let container = parent_of(&c)
                .or_else(|| bm::owner_of(p, el).and_then(|o| node_of.get(&N::El(o)).cloned()));
            let container_el = container
                .as_deref()
                .and_then(|x| res.get(x).copied().flatten())
                .and_then(N::el);
            if container_el.is_some_and(|ce| inherited_from(ctx, r, el, ce).is_some()) {
                found = true;
                break;
            }
            cur = container.filter(|x| by_id.contains_key(x.as_str()));
            depth += 1;
        }
        for c in chain {
            inherited.insert(c, found);
        }
        found
    };
    let mut gone: HashSet<String> = HashSet::new();
    let hides_inherited = doc["style"]["hideInherited"] == true;
    for n in nodes {
        let id = id_of(n);
        if Some(id) == hidden_root.as_deref() {
            continue;
        }
        let el = res.get(id).copied().flatten();
        let mut attached = None;
        if let Some(el) = el {
            let port_owner = n["parent"]
                .as_str()
                .map(str::to_string)
                .or_else(|| bm::owner_of(p, el).and_then(|o| node_of.get(&N::El(o)).cloned()));
            let is_port = kind == "interconnection"
                && bm::kind(p, el) == "port"
                && !el.el().is_some_and(|e| {
                    let k = &p.ws.el(e).kind;
                    k == "package" || k.ends_with(" package")
                })
                && port_owner.as_deref().is_some_and(|o| by_id.contains_key(o));
            if is_port {
                attached = port_owner;
            }
            if hides_inherited && inherited_of(id) {
                gone.insert(id.to_string());
            }
        }
        let parent = if attached.is_some() || kind == "sequence" {
            None
        } else {
            n["parent"].as_str().map(str::to_string)
        };
        vm.nodes.push((id.to_string(), parent, attached));
    }

    let vm_end = |end: &End| -> Option<String> {
        end_element(ctx, r, end, &|x| node_of.contains_key(&x))
            .and_then(|e| node_of.get(&e).cloned())
    };
    let mut pins_of: HashMap<String, HashMap<String, String>> = HashMap::new();
    let pins = pin_nodes(ctx, &doc, res);
    let mut directions: HashMap<(&str, &str), HashSet<&str>> = HashMap::new();
    for (_, _, attached, el) in &pins {
        if let (Some(name), Some(dir)) = (el["name"].as_str(), el["direction"].as_str()) {
            directions.entry((attached, name)).or_default().insert(dir);
        }
    }
    for (pid, _, attached, el) in &pins {
        if let Some(name) = el["name"].as_str() {
            let m = pins_of.entry(attached.clone()).or_default();
            m.insert(
                format!("{}:{name}", el["direction"].as_str().unwrap_or_default()),
                pid.clone(),
            );
            if directions[&(attached.as_str(), name)].len() == 1 {
                m.insert(name.to_string(), pid.clone());
            }
        }
    }
    for e in items(&doc, "edges") {
        let (s0, t0) = (
            e["source"].as_str().unwrap_or_default(),
            e["target"].as_str().unwrap_or_default(),
        );
        if hidden_root.as_deref().is_some_and(|h| h == s0 || h == t0) {
            continue;
        }
        let el = res.get(id_of(e)).copied().flatten();
        let (mut source, mut target) = (s0.to_string(), t0.to_string());
        let mut style = el.map_or("generic", |x| edge_style_of(bm::kind(p, x)));
        if let Some(rel) = el.and_then(|x| relation_of(ctx, x)) {
            if let Some(s) = vm_end(&rel.source) {
                source = s;
            }
            if let Some(t) = vm_end(&rel.target) {
                target = t;
            }
            // A flow runs from pin to pin (`flowPinEnd` of view-model.ts, #728): `a.x` is the pin `x` of step `a`, a bare
            // name a parameter of the action that owns the flow.
            if let (true, Some(x)) = (rel.kind == "flow" && !pins_of.is_empty(), el) {
                let owner = bm::owner_of(p, x);
                let ends = ends_of(ctx, x);
                if let (Some(o), true) = (owner, ends.len() >= 2) {
                    if bm::analyze(p, o)
                        .flows
                        .iter()
                        .any(|f| Some(f.statement) == x.el())
                    {
                        let owner_node = node_of.get(&N::El(o)).map(String::as_str);
                        let end_of = |path: &str| vm_end(&text_end(o, path));
                        source = flow_pin_end(
                            &ends[0],
                            source,
                            owner_node,
                            &end_of,
                            &pins_of,
                            Some("source"),
                        );
                        target = flow_pin_end(
                            &ends[ends.len() - 1],
                            target,
                            owner_node,
                            &end_of,
                            &pins_of,
                            Some("target"),
                        );
                    }
                }
            }
            if rel.kind == "derivation" {
                style = "derivation";
            }
        }
        vm.edges.push(VmEdge {
            id: id_of(e).to_string(),
            source,
            target,
            style: style.to_string(),
            derived: false,
        });
    }

    let containment = kind == "requirements" && doc["style"]["containment"] == true;
    if general || containment {
        let mut have: HashSet<String> = vm
            .edges
            .iter()
            .map(|e| format!("{}\0{}\0{}", e.style, e.source, e.target))
            .collect();
        let mut add = |edges: &mut Vec<VmEdge>, style: &str, source: &str, target: &str| {
            let key = format!("{style}\0{source}\0{target}");
            if source == target || !have.insert(key) {
                return;
            }
            edges.push(VmEdge {
                id: format!("d:{style}:{source}:{target}"),
                source: source.to_string(),
                target: target.to_string(),
                style: style.to_string(),
                derived: true,
            });
        };
        let owner_el = |el: N| bm::owner_of(p, el);
        let is_usage = |el: N| el.el().is_some_and(|e| p.ws.el(e).is_usage);
        if containment {
            for (el, id) in &order {
                let Some(o) = owner_el(*el) else { continue };
                let Some(owner) = node_of.get(&N::El(o)) else {
                    continue;
                };
                if is_usage(*el)
                    && parent_of(id).as_ref() != Some(owner)
                    && bm::kind(p, *el).contains("requirement")
                    && p.ws.el(o).kind.contains("requirement")
                {
                    add(&mut vm.edges, "composition", owner, id);
                }
            }
        }
        if general {
            let allocations = super::diagram_tools::workspace_allocations(p);
            let inside = |child: &str, ancestor: &str| {
                let mut c = parent_of(child);
                let mut i = 0;
                while let Some(x) = c {
                    if x == ancestor {
                        return true;
                    }
                    i += 1;
                    if i > 100 {
                        break;
                    }
                    c = parent_of(&x);
                }
                false
            };
            for (a, b) in allocation_ends(ctx, r).iter() {
                if let (Some(a), Some(b)) = (node_of.get(&N::El(*a)), node_of.get(&N::El(*b))) {
                    if !inside(a, b) && !inside(b, a) {
                        add(&mut vm.edges, "allocation", a, b);
                    }
                }
            }
            // `@Allocation { source; target | targetGlob; }` records (D176): a line from the source
            // to the target, or to each physical part drawn whose `@CodeRef` path matches the glob.
            let text_of = |e: Eid| -> Option<&str> {
                let d = p.doc_of(e)?;
                let sp = &p.ws.el(e).span;
                d.text.get(sp.start..sp.end)
            };
            let mut code_paths: Vec<(String, String)> = Vec::new();
            for (el, id) in &order {
                let Some(e) = el.el() else { continue };
                if bm::eff_kind(p.ws.el(e)) == "part" {
                    if let Some(path) = text_of(e).and_then(crate::alloc_record::code_ref_path) {
                        code_paths.push((id.clone(), path));
                    }
                }
            }
            for &m in allocations.iter() {
                let Some(rec) = super::diagram_tools::allocation_record(p, m) else {
                    continue;
                };
                let node = |id: &str| {
                    p.eid_of_id(id)
                        .and_then(|x| node_of.get(&N::El(x)).cloned())
                };
                let Some(a) = node(&rec.source) else { continue };
                if let Some(t) = rec.target.as_deref() {
                    if let Some(b) = node(t) {
                        add(&mut vm.edges, "allocation", &a, &b);
                    }
                } else if let Some(g) = rec.target_glob.as_deref() {
                    for (b, path) in &code_paths {
                        if crate::glob::glob_match(g, path) {
                            add(&mut vm.edges, "allocation", &a, b);
                        }
                    }
                }
            }
        }
        if general {
            for (el, id) in &order {
                let (el, id) = (*el, id.as_str());
                let node_parent = parent_of(id);
                let k = bm::kind(p, el).to_string();
                let owner = owner_el(el);
                let owner_def = owner.is_some_and(|o| p.ws.el(o).is_definition);
                let owner_kind = owner.map(|o| p.ws.el(o).kind.clone()).unwrap_or_default();
                // D227, D228: a variant is joined to its drawn variation, a time slice or snapshot
                // to its drawn owner, instead of a composition.
                let portion = el.el().is_some_and(|e| crate::edit::is_portion(p, e));
                let line_owner = el
                    .el()
                    .filter(|&e| portion || crate::edit::is_variant(p, e))
                    .and(owner)
                    .and_then(|o| node_of.get(&N::El(o)).cloned());
                if let Some(on) = &line_owner {
                    if node_parent.as_ref() != Some(on) {
                        add(
                            &mut vm.edges,
                            if portion { "portion" } else { "variant" },
                            id,
                            on,
                        );
                    }
                }
                if is_usage(el) && owner_def && line_owner.is_none() {
                    let on = owner.and_then(|o| node_of.get(&N::El(o)).cloned());
                    let use_case = USE_CASE_KINDS.contains(&owner_kind.as_str());
                    if let Some(on) = on {
                        if node_parent.as_ref() != Some(&on) && k != "include use case" {
                            if use_case && (k == "actor" || k == "subject") {
                                add(&mut vm.edges, "association", &on, id);
                            } else {
                                add(&mut vm.edges, "composition", &on, id);
                            }
                        }
                    }
                }
                if is_usage(el)
                    && !owner_def
                    && owner.is_some()
                    && USE_CASE_KINDS.contains(&owner_kind.as_str())
                    && (k == "actor" || k == "subject")
                {
                    if let Some(on) = owner.and_then(|o| node_of.get(&N::El(o)).cloned()) {
                        if node_parent.as_ref() != Some(&on) {
                            add(&mut vm.edges, "association", &on, id);
                        }
                    }
                }
                let Some(e) = el.el() else { continue };
                let x = p.ws.el(e);
                if USE_CASE_KINDS.contains(&k.as_str()) {
                    for m in p.ws.members(e) {
                        let mx = p.ws.el(m);
                        if (mx.kind != "actor" && mx.kind != "subject")
                            || !mx.is_usage
                            || node_of.contains_key(&N::El(m))
                        {
                            continue;
                        }
                        for ty in &mx.type_names {
                            if let Some(tid) = r
                                .resolve(ty, m)
                                .and_then(|t| node_of.get(&N::El(t)).cloned())
                            {
                                add(&mut vm.edges, "association", id, &tid);
                            }
                        }
                    }
                    for inc in p.ws.members(e) {
                        let ix = p.ws.el(inc);
                        if ix.kind != "include use case" && ix.kind != "include" {
                            continue;
                        }
                        let mut targets: Vec<Option<N>> = Vec::new();
                        for t in &ix.type_names {
                            targets.push(r.resolve(t, inc).map(N::El));
                        }
                        for t in &ix.ends {
                            let flat: String = t.chars().filter(|c| !c.is_whitespace()).collect();
                            let first = flat.split('.').next().unwrap_or("");
                            targets.push(r.resolve(first, inc).map(N::El));
                        }
                        // One line per include: to the included use case when it is drawn, else to
                        // the include usage's own node (#896).
                        targets.push(Some(N::El(inc)));
                        if let Some(tid) = targets
                            .into_iter()
                            .flatten()
                            .find_map(|t| node_of.get(&t).cloned())
                        {
                            add(&mut vm.edges, "include", id, &tid);
                        }
                    }
                }
                if x.is_definition {
                    for m in p.ws.members(e) {
                        let mx = p.ws.el(m);
                        let last = mx.kind.rsplit(' ').next().unwrap_or("");
                        if !mx.is_usage
                            || node_of.contains_key(&N::El(m))
                            || !(last == "part" || last == "item")
                            // A variant is a choice and a time slice a portion, not a part (D227, D228).
                            || crate::edit::is_variant(p, m)
                            || crate::edit::is_portion(p, m)
                        {
                            continue;
                        }
                        for ty in &mx.type_names {
                            let Some(tid) = r
                                .resolve(ty, m)
                                .and_then(|t| node_of.get(&N::El(t)).cloned())
                            else {
                                continue;
                            };
                            let style = if is_reference_usage(ctx, m) {
                                "association"
                            } else {
                                "composition"
                            };
                            add(&mut vm.edges, style, id, &tid);
                        }
                    }
                    for s in &x.specializes {
                        if let Some(tid) = r
                            .resolve(s, e)
                            .and_then(|t| node_of.get(&N::El(t)).cloned())
                        {
                            add(&mut vm.edges, "specialization", id, &tid);
                        }
                    }
                } else if x.is_usage {
                    for (list, style) in
                        [(&x.subsets, "subsetting"), (&x.redefines, "redefinition")]
                    {
                        for rf in list {
                            let t = r
                                .resolve(rf, e)
                                .or_else(|| p.ws.owner(e).and_then(|o| r.resolve(rf, o)));
                            if let Some(tid) = t
                                .filter(|&t| t != e)
                                .and_then(|t| node_of.get(&N::El(t)).cloned())
                            {
                                add(&mut vm.edges, style, id, &tid);
                            }
                        }
                    }
                    for ty in &x.type_names {
                        if let Some(tid) = r
                            .resolve(ty, e)
                            .and_then(|t| node_of.get(&N::El(t)).cloned())
                        {
                            add(&mut vm.edges, "typing", id, &tid);
                        }
                    }
                }
            }
        }
    }
    if kind == "interconnection" {
        let mut have: HashSet<String> = vm
            .edges
            .iter()
            .map(|e| format!("{}\0{}\0{}", e.style, e.source, e.target))
            .collect();
        for (el, id) in &order {
            let Some(e) = el.el() else { continue };
            let x = p.ws.el(e);
            if !x.is_usage {
                continue;
            }
            for rf in &x.subsets {
                let t = r
                    .resolve(rf, e)
                    .or_else(|| p.ws.owner(e).and_then(|o| r.resolve(rf, o)));
                let Some(tid) = t
                    .filter(|&t| t != e)
                    .and_then(|t| node_of.get(&N::El(t)).cloned())
                else {
                    continue;
                };
                if !have.insert(format!("subsetting\0{id}\0{tid}")) {
                    continue;
                }
                vm.edges.push(VmEdge {
                    id: format!("d:subsetting:{id}:{tid}"),
                    source: id.clone(),
                    target: tid,
                    style: "subsetting".into(),
                    derived: true,
                });
            }
        }
    }
    if hides_inherited {
        loop {
            let mut grew = false;
            for (id, parent, attached) in &vm.nodes {
                if !gone.contains(id)
                    && (parent.as_ref().is_some_and(|x| gone.contains(x))
                        || attached.as_ref().is_some_and(|x| gone.contains(x)))
                {
                    gone.insert(id.clone());
                    grew = true;
                }
            }
            if !grew {
                break;
            }
        }
        vm.nodes.retain(|n| !gone.contains(&n.0));
        vm.edges
            .retain(|e| !gone.contains(&e.source) && !gone.contains(&e.target));
    }
    vm
}

/// `flowPinEnd` of view-model.ts: the node a flow end `text` is drawn at. `a.x` is the pin `x` of the node of
/// step `a`; a bare name is a parameter of the action that owns the flow, the pin on `owner_node` (#728).
/// Falls back to `dflt` when no pin is drawn for the name.
pub(super) fn flow_pin_end(
    text: &str,
    dflt: String,
    owner_node: Option<&str>,
    end_node_of: &dyn Fn(&str) -> Option<String>,
    pins_of: &HashMap<String, HashMap<String, String>>,
    role: Option<&str>,
) -> String {
    let t: String = text.chars().filter(|c| !c.is_whitespace()).collect();
    let mut segs: Vec<&str> = t.split('.').collect();
    let last = segs.pop().unwrap_or_default();
    let action = if segs.is_empty() {
        owner_node.map(str::to_string)
    } else {
        end_node_of(&segs.join("."))
    };
    let name = last.strip_prefix('\'').unwrap_or(last);
    let name = name.strip_suffix('\'').unwrap_or(name);
    // With an `in` and an `out` of one name, a flow's source is the `out` pin of a step (the `in` pin of
    // the owner's own parameter) and its target the opposite (#956).
    let want = role.map(|r| {
        if (r == "source") == !segs.is_empty() {
            "out"
        } else {
            "in"
        }
    });
    action
        .and_then(|a| {
            let pins = pins_of.get(&a)?;
            want.and_then(|w| {
                pins.get(&format!("{w}:{name}"))
                    .or_else(|| pins.get(&format!("inout:{name}")))
            })
            .or_else(|| pins.get(name))
            .cloned()
        })
        .unwrap_or(dflt)
}

/// The parameter pins an Action Flow view draws (`addPins`): the directed features of every action
/// node, own and inherited, as `(node id, derived, attached to, element)`. A pin the diagram
/// stores (a node of the feature under the action) is the pin and is not `derived`; the others
/// get the id `pin:<action node>:<name>`.
pub(super) fn pin_nodes(
    ctx: &ToolContext,
    doc: &Value,
    res: &Resolution,
) -> Vec<(String, bool, String, Value)> {
    let mut out = Vec::new();
    if doc["kind"] != "actionFlow" {
        return out;
    }
    let p = ctx.project;
    let r = Resolver::new(&p.ws);
    for n in items(doc, "nodes") {
        let id = id_of(n);
        let Some(N::El(act)) = res.get(id).copied().flatten() else {
            continue;
        };
        if !is_action_like(bm::kind(p, N::El(act))) {
            continue;
        }
        let inherited = r.inherited_members(act).into_iter().map(|i| i.member);
        let all: Vec<_> = p.ws.members(act).chain(inherited).collect();
        let mut directions: HashMap<String, HashSet<&str>> = HashMap::new();
        for m in &all {
            let e = p.el(*m);
            if let (Some(dir), Some(name)) = (e.direction, &e.name) {
                directions
                    .entry(name.clone())
                    .or_default()
                    .insert(dir.as_str());
            }
        }
        for m in all {
            let e = p.el(m);
            let (Some(dir), Some(name)) = (e.direction, &e.name) else {
                continue;
            };
            let dup = directions.get(name).is_some_and(|d| d.len() > 1);
            let stored = items(doc, "nodes").iter().find(|x| {
                x["parent"].as_str() == Some(id)
                    && res.get(id_of(x)).copied().flatten() == Some(N::El(m))
            });
            let mut el =
                json!({"kind": bm::kind(p, N::El(m)), "name": name, "direction": dir.as_str()});
            if let Some(q) = &e.qualified_name {
                el["qualifiedName"] = json!(q);
            }
            if !e.types.is_empty() {
                el["type"] = json!(e.types.join(", "));
            }
            let (pid, derived) = match stored {
                Some(x) => (id_of(x).to_string(), false),
                None if dup => (format!("pin:{id}:{}:{name}", dir.as_str()), true),
                None => (format!("pin:{id}:{name}"), true),
            };
            // Two supertypes that declare the same parameter give one pin.
            if derived && out.iter().any(|(x, ..)| *x == pid) {
                continue;
            }
            out.push((pid, derived, id.to_string(), el));
        }
    }
    out
}

/// The derived lines of the view as `sysml_read_diagram` lists them (`derivedEdges`).
pub(super) fn derived_edges(
    ctx: &ToolContext,
    uri: &str,
    doc: &Value,
    known: &HashSet<String>,
) -> Vec<Value> {
    let r = Resolver::new(&ctx.project.ws);
    let res = resolve_doc(ctx, uri, doc);
    view_model(ctx, &r, doc, &res)
        .edges
        .into_iter()
        .filter(|e| e.derived && !known.contains(&e.id))
        .map(|e| json!({"id": e.id, "derived": true, "relationship": e.style, "source": e.source, "target": e.target, "resolved": true}))
        .collect()
}

// ---------------------------------------------------------------- edits.ts

/// `withDescendants`: the nodes under `ids` (children, and ports on them).
///
/// With `keep_members` only what is attached to a node (its ports) goes with it, not the nodes
/// drawn inside it.
pub(super) fn with_descendants(
    doc: &Value,
    ids: &[String],
    vm: Option<&Vm>,
    keep_members: bool,
) -> HashSet<String> {
    let mut gone: HashSet<String> = ids.iter().cloned().collect();
    let mut links: Vec<(String, String)> = Vec::new();
    if !keep_members {
        for n in items(doc, "nodes") {
            if let Some(p) = n["parent"].as_str() {
                links.push((id_of(n).to_string(), p.to_string()));
            }
        }
    }
    for (id, parent, attached) in vm.map_or(&[][..], |v| &v.nodes[..]) {
        let parent = if keep_members { &None } else { parent };
        for x in [parent, attached].into_iter().flatten() {
            links.push((id.clone(), x.clone()));
        }
    }
    loop {
        let mut grew = false;
        for (c, p) in &links {
            if gone.contains(p) && !gone.contains(c) {
                gone.insert(c.clone());
                grew = true;
            }
        }
        if !grew {
            return gone;
        }
    }
}

/// `removeItems`: nodes with what lies in them, and every line at any of them.
///
/// With `keep_members` a removed node's child nodes stay: each moves up to the removed node's
/// parent (or the top level), keeping its place on the canvas.
pub(super) fn remove_items(
    doc: &Value,
    ids: &[String],
    vm: Option<&Vm>,
    keep_members: bool,
) -> Value {
    let node_ids: HashSet<&str> = items(doc, "nodes").iter().map(id_of).collect();
    let edge_ids: HashSet<&str> = items(doc, "edges").iter().map(id_of).collect();
    let wanted: Vec<String> = ids
        .iter()
        .filter(|i| node_ids.contains(i.as_str()) || edge_ids.contains(i.as_str()))
        .cloned()
        .collect();
    if wanted.is_empty() {
        return doc.clone();
    }
    let nodes: Vec<String> = wanted
        .iter()
        .filter(|i| node_ids.contains(i.as_str()))
        .cloned()
        .collect();
    let gone = with_descendants(doc, &nodes, vm, keep_members);
    let mut gone_edges: HashSet<String> = wanted
        .iter()
        .filter(|i| edge_ids.contains(i.as_str()))
        .cloned()
        .collect();
    for e in vm.map_or(&[][..], |v| &v.edges[..]) {
        if gone.contains(&e.source) || gone.contains(&e.target) {
            gone_edges.insert(e.id.clone());
        }
    }
    let mut out = doc.clone();
    out["nodes"] = Value::Array(
        items(doc, "nodes")
            .iter()
            .filter(|n| !gone.contains(id_of(n)))
            .map(|n| {
                if keep_members {
                    lifted(doc, n, &gone)
                } else {
                    n.clone()
                }
            })
            .collect(),
    );
    out["edges"] = Value::Array(
        items(doc, "edges")
            .iter()
            .filter(|e| {
                !gone_edges.contains(id_of(e))
                    && !gone.contains(e["source"].as_str().unwrap_or_default())
                    && !gone.contains(e["target"].as_str().unwrap_or_default())
            })
            .cloned()
            .collect(),
    );
    crate::diagram::groups::without_nodes(&mut out, &gone.iter().map(|g| g.to_string()).collect());
    out
}

/// A node whose parent was removed, moved up to the nearest kept ancestor with its place on the
/// canvas unchanged.
fn lifted(doc: &Value, n: &Value, gone: &HashSet<String>) -> Value {
    let Some(first) = n["parent"].as_str().filter(|p| gone.contains(*p)) else {
        return n.clone();
    };
    let mut pos = n["x"].as_f64().zip(n["y"].as_f64());
    let mut up = Some(first.to_string());
    for _ in 0..100 {
        let Some(cur) = up.clone().filter(|u| gone.contains(u)) else {
            break;
        };
        let Some(p) = items(doc, "nodes").iter().find(|m| id_of(m) == cur) else {
            break;
        };
        pos = pos.and_then(|(x, y)| Some((x + p["x"].as_f64()?, y + p["y"].as_f64()?)));
        up = p["parent"].as_str().map(str::to_string);
    }
    let mut m = n.as_object().cloned().unwrap_or_default();
    m.remove("parent");
    m.remove("x");
    m.remove("y");
    if let Some(u) = up.filter(|u| !gone.contains(u)) {
        m.insert("parent".into(), json!(u));
    }
    if let Some((x, y)) = pos {
        let num = |v: f64| {
            if v.fract() == 0.0 {
                json!(v as i64)
            } else {
                json!(v)
            }
        };
        m.insert("x".into(), num(x));
        m.insert("y".into(), num(y));
    }
    Value::Object(m)
}

// ---------------------------------------------------------------- visibility.ts (expose)

fn is_package(kind: &str) -> bool {
    kind == "package" || kind.ends_with(" package")
}

/// `exposedMembers`: the named members of `pkg` (with `recursive`, of nested packages too).
fn exposed_members(ctx: &ToolContext, pkg: Eid, recursive: bool) -> Vec<N> {
    fn walk(
        ctx: &ToolContext,
        p: Eid,
        recursive: bool,
        depth: u32,
        seen: &mut HashSet<Eid>,
        out: &mut Vec<N>,
    ) {
        if depth > 50 || !seen.insert(p) {
            return;
        }
        for &(m, _) in owned(ctx, p).iter() {
            if qn_of(ctx, m).is_none() || relation_of(ctx, m).is_some() {
                continue;
            }
            out.push(m);
            if let Some(e) = m
                .el()
                .filter(|&e| recursive && is_package(&ctx.project.ws.el(e).kind))
            {
                walk(ctx, e, recursive, depth + 1, seen, out);
            }
        }
    }
    let mut out = Vec::new();
    walk(ctx, pkg, recursive, 0, &mut HashSet::new(), &mut out);
    out
}

/// `exposePackage`: draw the members of package `qn` and store `expose` in the style.
pub(super) fn expose_package(
    ctx: &ToolContext,
    uri: &str,
    doc: &Value,
    qn: &str,
    recursive: bool,
) -> Result<(Value, usize), String> {
    let p = ctx.project;
    let sources = strs(&doc["sources"]);
    let pkg = resolve_item(ctx, &json!({ "ref": qn }), &sources, uri)
        .and_then(N::el)
        .filter(|&e| is_package(&p.ws.el(e).kind))
        .ok_or_else(|| format!("No package named {qn}."))?;
    let r = Reader::new(ctx);
    let members = exposed_members(ctx, pkg, recursive);
    let a = add_elements(ctx, &r, uri, doc, &members, &Lines::All)?;
    let name =
        p.ws.el(pkg)
            .qualified_name
            .clone()
            .unwrap_or(qn.to_string());
    let stamped = super::diagram_tools::patch_style(
        &a.doc,
        &[
            ("expose", Some(json!(name))),
            ("recursive", recursive.then_some(json!(true))),
        ],
    );
    Ok((stamped.unwrap_or(a.doc), a.added.len()))
}

// ---------------------------------------------------------------- related.ts (parts and ports)

/// A part or port of a node's element (`MemberChoice`).
pub(super) struct Choice {
    pub key: String,
    pub element: Eid,
    pub label: String,
    pub kind: &'static str,
    pub inherited_from: Option<String>,
    pub drawn: bool,
}

/// `memberChoices`: the direct parts and ports of the element of node `node_id`, own first.
pub(super) fn member_choices(
    ctx: &ToolContext,
    r: &Resolver,
    uri: &str,
    doc: &Value,
    node_id: &str,
) -> Vec<Choice> {
    let p = ctx.project;
    let sources = strs(&doc["sources"]);
    let Some(el) = items(doc, "nodes")
        .iter()
        .find(|n| id_of(n) == node_id)
        .and_then(|n| resolve_item(ctx, n, &sources, uri))
    else {
        return Vec::new();
    };
    let drawn: HashSet<String> = items(doc, "nodes").iter().map(reference_key).collect();
    let mut out: Vec<Choice> = Vec::new();
    let mut add = |m: Eid, from: Option<Eid>| {
        let x = p.ws.el(m);
        let (Some(name), Some(q)) = (&x.name, &x.qualified_name) else {
            return;
        };
        if !x.is_usage {
            return;
        }
        let kind = match x.kind.rsplit(' ').next() {
            Some("part") => "part",
            Some("port") => "port",
            _ => return,
        };
        let key = format!("ref:{q}");
        if out.iter().any(|c| c.key == key) {
            return;
        }
        out.push(Choice {
            drawn: drawn.contains(&key),
            key,
            element: m,
            label: name.clone(),
            kind,
            inherited_from: from.map(|f| {
                let fx = p.ws.el(f);
                fx.name.clone().unwrap_or_else(|| fx.kind.clone())
            }),
        });
    };
    let Some(e) = el.el() else { return out };
    for m in bm::members_of(p, e) {
        add(m, None);
    }
    for i in r.inherited_members(e) {
        add(i.member, Some(i.declared_in));
    }
    out
}

/// `addLinesAround`: relationship statements of `owners` whose ends are both drawn become lines.
fn add_lines_around(
    ctx: &ToolContext,
    r: &Resolver,
    uri: &str,
    doc: Value,
    owners: &[Option<Eid>],
) -> Result<Value, String> {
    let mut cur = doc;
    let mut seen = HashSet::new();
    for o in owners.iter().flatten() {
        if !seen.insert(*o) {
            continue;
        }
        for cand in owned_statements(ctx, *o) {
            if relation_of(ctx, cand).is_none() {
                continue;
            }
            cur = add_element(ctx, r, uri, &cur, cand, None, None)?.doc;
        }
    }
    Ok(cur)
}

/// `setMembers`: make exactly the members in `wanted` drawn. Returns the document and the numbers
/// of nodes added and removed.
pub(super) fn set_members(
    ctx: &ToolContext,
    r: &Resolver,
    uri: &str,
    doc: &Value,
    node_id: &str,
    wanted: &HashSet<String>,
    vm: Option<&Vm>,
) -> Result<(Value, usize, usize), String> {
    let p = ctx.project;
    let sources = strs(&doc["sources"]);
    let sel = items(doc, "nodes")
        .iter()
        .find(|n| id_of(n) == node_id)
        .and_then(|n| resolve_item(ctx, n, &sources, uri));
    let (mut added, mut removed) = (0, 0);
    let Some(sel) = sel else {
        return Ok((doc.clone(), 0, 0));
    };
    let choices = member_choices(ctx, r, uri, doc, node_id);
    let mut cur = doc.clone();
    for c in &choices {
        let node = items(&cur, "nodes")
            .iter()
            .find(|n| reference_key(n) == c.key)
            .map(|n| id_of(n).to_string());
        match node {
            None if wanted.contains(&c.key) => {
                let parent = (cur["kind"] != "sequence").then_some(node_id);
                let a = add_element(ctx, r, uri, &cur, N::El(c.element), parent, None)?;
                cur = a.doc;
                if a.added {
                    added += 1;
                }
            }
            Some(id) if !wanted.contains(&c.key) => {
                let vm_now = if &cur == doc { vm } else { None };
                cur = remove_items(&cur, &[id], vm_now, false);
                removed += 1;
            }
            _ => {}
        }
    }
    if added > 0 {
        let mut owners = vec![sel.el()];
        for c in choices.iter().filter(|c| wanted.contains(&c.key)) {
            owners.push(p.ws.owner(c.element));
        }
        cur = add_lines_around(ctx, r, uri, cur, &owners)?;
    }
    Ok((cur, added, removed))
}

// ---------------------------------------------------------------- create.ts (createDiagram)

/// `isStructure`: a part, item, interface or connection definition or usage.
pub(super) fn is_structure(kind: &str) -> bool {
    let words: Vec<&str> = kind.split(' ').collect();
    let n = words.len();
    let base = if words[n - 1] == "def" && n >= 2 {
        words[n - 2]
    } else {
        words[n - 1]
    };
    matches!(base, "part" | "item" | "interface" | "connection")
}

/// A part, item or other structure that owns `perform` or other action steps (#768).
pub(super) fn performs_actions(ctx: &ToolContext, e: Eid) -> bool {
    is_structure(bm::eff_kind(ctx.project.ws.el(e)))
        && bm::members_of(ctx.project, e)
            .into_iter()
            .any(|m| bm::is_action_node(ctx.project, N::El(m)))
}

pub(super) fn owns_messages(ctx: &ToolContext, e: Eid) -> bool {
    bm::members_of(ctx.project, e)
        .into_iter()
        .any(|m| bm::kind(ctx.project, N::El(m)) == "message")
}

/// `rootProblem`: why `root` cannot be the root of a diagram of `kind`.
pub(super) fn root_problem(ctx: &ToolContext, kind: &str, root: Eid) -> Option<String> {
    let x = ctx.project.ws.el(root);
    let k = bm::eff_kind(x);
    let what = match &x.name {
        Some(n) => format!("{k} '{n}'"),
        None => k.to_string(),
    };
    match kind {
        "interconnection" if !is_structure(k) => Some(format!("An Interconnection View needs a part, item, interface or connection definition or usage as its root; {what} is none of these.")),
        "actionFlow" if !is_action_like(k) && !performs_actions(ctx, root) => Some(format!("An Action Flow View needs an action, an action definition, or a part (definition) that performs actions as its root; {what} is none of these.")),
        "stateTransition" if !bm::is_state_kind(k) => Some(format!("A State Transition View needs a state or a state definition as its root; {what} is neither.")),
        "sequence" if !owns_messages(ctx, root) => Some(format!("A Sequence View needs an occurrence, part or interaction that owns messages as its root; {what} owns no `message`.")),
        _ => None,
    }
}

/// `requirementsMembers`: the requirements and the elements relationships tie them to.
fn requirements_members(ctx: &ToolContext, r: &Resolver, members: Vec<Eid>) -> Vec<Eid> {
    let p = ctx.project;
    let mut related: HashSet<N> = HashSet::new();
    for &m in &members {
        let Some(rel) = relation_of(ctx, N::El(m)) else {
            continue;
        };
        for end in [&rel.source, &rel.target] {
            if let Some(el) = end_element(ctx, r, end, &|x| {
                x.el().is_some_and(|e| members.contains(&e))
            }) {
                related.insert(el);
            }
        }
    }
    members
        .iter()
        .copied()
        .filter(|&m| {
            bm::kind(p, N::El(m)).contains("requirement")
                || related.contains(&N::El(m))
                || relation_of(ctx, N::El(m)).is_some()
        })
        .collect()
}

fn first_node_id(doc: &Value) -> String {
    items(doc, "nodes")
        .first()
        .map(|n| id_of(n).to_string())
        .unwrap_or_default()
}

/// `createDiagram`: a new diagram document with the root and its visible direct members (behaviour
/// views: what the root owns, nested, with the lines between). No positions are stored.
pub(super) fn create_diagram(
    ctx: &ToolContext,
    uri: &str,
    root_qn: &str,
    kind: &str,
    elements: Option<&[String]>,
) -> Result<Value, String> {
    let r = Reader::new(ctx);
    create_diagram_with(ctx, &r, uri, root_qn, kind, elements)
}

/// [`create_diagram`] with the resolver of the caller, which keeps its memo between diagrams.
pub(super) fn create_diagram_with(
    ctx: &ToolContext,
    r: &Reader,
    uri: &str,
    root_qn: &str,
    kind: &str,
    elements: Option<&[String]>,
) -> Result<Value, String> {
    let p = ctx.project;
    let root = if p.ws.with_qualified_name(root_qn).is_empty() {
        None
    } else {
        resolve_item(ctx, &json!({ "ref": root_qn }), &[], uri).and_then(N::el)
    }
    .ok_or_else(|| format!("No element named {root_qn}"))?;
    if let Some(problem) = root_problem(ctx, kind, root) {
        return Err(problem);
    }
    let is_rel = |m: Eid| relation_of(ctx, N::El(m)).is_some();
    let allow: Option<HashSet<&str>> = elements.map(|e| e.iter().map(String::as_str).collect());
    let mut members: Vec<Eid> = bm::members_of(p, root)
        .into_iter()
        .filter(|&m| crate::model_api::visible(p.ws.el(m)))
        .filter(|&m| match &allow {
            None => true,
            Some(a) => match &p.ws.el(m).qualified_name {
                Some(q) => a.contains(q.as_str()),
                None => is_rel(m),
            },
        })
        .collect();
    if kind == "requirements" && allow.is_none() {
        members = requirements_members(ctx, r, members);
    }
    // Given elements that are not direct members of the root (nested, or in another package).
    let extra: Vec<Eid> = elements
        .iter()
        .flat_map(|e| e.iter())
        .filter_map(|q| {
            let hits = p.ws.with_qualified_name(q);
            hits.into_iter().find(|&e| !p.ws.is_library(e))
        })
        .filter(|&e| e != root && !members.contains(&e))
        .collect();
    let src = source_file(ctx, N::El(root));
    let doc = json!({"version": 1, "kind": kind, "root": root_qn, "sources": [src], "nodes": [], "edges": []});
    let mut doc = add_element(ctx, r, uri, &doc, N::El(root), None, None)?.doc;
    if kind == "actionFlow" || kind == "stateTransition" {
        doc = create_behavior(ctx, r, uri, doc, root, kind)?;
        // Given elements outside the root (a feature of a part definition the root's steps name): placed as an add does.
        let performed = if kind == "actionFlow" {
            performed_steps(ctx, root, 0)
        } else {
            Vec::new()
        };
        let outside: Vec<N> = extra
            .iter()
            .filter(|&&e| !is_rel(e) && !performed.contains(&e))
            .map(|&e| N::El(e))
            .collect();
        if !outside.is_empty() {
            doc = add_elements(ctx, r, uri, &doc, &outside, &Lines::All)?.doc;
        }
        return Ok(doc);
    }
    if kind == "sequence" {
        let inter = bm::interaction_of(p, root);
        for part in &inter.participants {
            if let Some(e) = part.element {
                doc = add_element(ctx, r, uri, &doc, N::El(e), None, None)?.doc;
            }
        }
        let res = resolve_doc(ctx, uri, &doc);
        for m in &inter.messages {
            doc = add_element(ctx, r, uri, &doc, N::El(m.statement), None, Some(&res))?.doc;
        }
        return Ok(doc);
    }
    let root_id = first_node_id(&doc);
    let root_kind = &p.ws.el(root).kind;
    let beside = !(kind == "general" && (root_kind == "use case" || root_kind == "use case def"));
    for &m in members.iter().filter(|&&m| !is_rel(m)) {
        doc = add_element(
            ctx,
            r,
            uri,
            &doc,
            N::El(m),
            beside.then_some(root_id.as_str()),
            None,
        )?
        .doc;
    }
    let extra_nodes: Vec<N> = extra
        .iter()
        .filter(|&&e| !is_rel(e))
        .map(|&e| N::El(e))
        .collect();
    if !extra_nodes.is_empty() {
        doc = add_elements(ctx, r, uri, &doc, &extra_nodes, &Lines::All)?.doc;
    }
    members.extend(extra.iter().copied().filter(|&e| is_rel(e)));
    if kind == "requirements" {
        for &m in members.iter().filter(|&&m| is_rel(m)) {
            let Some(rel) = relation_of(ctx, N::El(m)) else {
                continue;
            };
            for end in [&rel.source, &rel.target] {
                let el = end_element(ctx, r, end, &|x| {
                    let k = bm::kind(p, x);
                    k.contains("requirement")
                        && !k.contains("satisfy")
                        && relation_of(ctx, x).is_none()
                });
                if let Some(el) = el.filter(|&e| !e.el().is_some_and(|e| p.ws.is_library(e))) {
                    doc = add_element(ctx, r, uri, &doc, el, Some(&root_id), None)?.doc;
                }
            }
        }
    }
    if kind == "requirements" && allow.is_none() && bm::kind(p, N::El(root)).contains("requirement")
    {
        // A view rooted at a requirement shows what satisfies or verifies it, wherever the statement is owned (#728).
        for cand in workspace_requirement_statements(ctx) {
            let Some(rel) = relation_of(ctx, cand) else {
                continue;
            };
            let hits = end_element(ctx, r, &rel.target, &|x| x == N::El(root)).is_some();
            let from = end_element(ctx, r, &rel.source, &|x| {
                x.el().is_some_and(|e| !p.ws.is_library(e))
                    && bm::kind(p, x) != "package"
                    && relation_of(ctx, x).is_none()
                    && qn_of(ctx, x).is_some()
            });
            if let (true, Some(from)) = (hits, from) {
                doc = add_element(ctx, r, uri, &doc, from, None, None)?.doc;
            }
        }
    }
    let res = resolve_doc(ctx, uri, &doc);
    let shown = shown_nodes(&doc, &res);
    for &m in &members {
        // The quick test first: a package of code modules owns thousands of imports, and
        // `add_element` counts the siblings of each.
        if relation_of(ctx, N::El(m)).is_some_and(|rel| relation_shown(ctx, r, &rel, &shown)) {
            doc = add_element(ctx, r, uri, &doc, N::El(m), None, Some(&res))?.doc;
        }
    }
    if allow.is_some() {
        // The lines between the listed elements, wherever their statements are owned.
        let res = resolve_doc(ctx, uri, &doc);
        let shown = shown_nodes(&doc, &res);
        let mut owners: Vec<Eid> = vec![root];
        for n in res.values().flatten() {
            let Some(e) = n.el() else { continue };
            for o in [Some(e), p.ws.owner(e)].into_iter().flatten() {
                if !owners.contains(&o) {
                    owners.push(o);
                }
            }
        }
        let mut drawn = drawn_keys(&doc);
        for o in owners {
            for (cand, ends) in r.stated(ctx, o).iter() {
                if ends_shown(ends, &shown) && !drawn.contains(&reference_key_of(ctx, *cand)) {
                    doc = add_element(ctx, r, uri, &doc, *cand, None, Some(&res))?.doc;
                    drawn.insert(reference_key_of(ctx, *cand));
                }
            }
        }
    }
    add_requirement_lines(ctx, r, uri, doc)
}

/// What a create or add left out of the elements it was given, each with the reason: an element that is
/// not on the diagram after the call (a line whose ends are not both drawn, or a node the view has no
/// place for).
pub(super) fn not_placed(
    ctx: &ToolContext,
    uri: &str,
    doc: &Value,
    names: &[String],
) -> Vec<Value> {
    let p = ctx.project;
    let drawn = drawn_keys(doc);
    let res = resolve_doc(ctx, uri, doc);
    let shown = shown_nodes(doc, &res);
    let resolver = Resolver::new(&p.ws);
    let mut out = Vec::new();
    for q in names {
        let Some(e) = p.ws.with_qualified_name(q).into_iter().next() else {
            continue;
        };
        let n = N::El(e);
        if shown.contains(&n) || drawn.contains(&reference_key_of(ctx, n)) {
            continue;
        }
        let reason = if p.ws.is_library(e) {
            "it is in a library".to_string()
        } else if relation_of(ctx, n).is_some()
            || matches!(bm::kind(p, n), "succession" | "transition")
        {
            let shared = p.ws.owner(e).map(|o| bm::analyze(p, o).shared);
            shared
                .and_then(|s| {
                    s.into_iter()
                        .find(|s| s.statement == n && shown.contains(&N::El(s.feature)))
                })
                .map_or_else(
                    || match relation_of(ctx, n) {
                        Some(rel) => ends_reason(ctx, &resolver, doc, &res, &rel),
                        None => "one of its ends names no element".to_string(),
                    },
                    |s| shared_reason(p, &s),
                )
        } else {
            format!(
                "a {} diagram has no place for a {}",
                doc["kind"].as_str().unwrap_or("this"),
                bm::kind(p, n)
            )
        };
        out.push(json!({"element": q, "reason": reason}));
    }
    out
}

/// Why a line is not drawn: an end that is not on the diagram, or ends that are both shown with a
/// line the view does not draw.
fn ends_reason(
    ctx: &ToolContext,
    r: &Resolver,
    doc: &Value,
    res: &Resolution,
    rel: &Relation,
) -> String {
    let from = end_node(ctx, r, doc, &rel.source, res);
    let to = end_node(ctx, r, doc, &rel.target, res);
    // Two nested ends that both fall on the node of their owner are not on the diagram themselves.
    if from.is_some() && to.is_some() && from != to {
        format!(
            "both its ends are on the diagram, but a {} diagram draws no line for it",
            doc["kind"].as_str().unwrap_or("this")
        )
    } else {
        "its ends are not both on the diagram".to_string()
    }
}

/// Why the line of a [`bm::SharedEnd`] is not drawn.
fn shared_reason(p: &crate::edit::Project, s: &bm::SharedEnd) -> String {
    let name = |e: Eid| p.ws.el(e).name.clone().unwrap_or_default();
    format!(
        "{} and {} are the same element {}::{}, and its one node cannot say which part is meant",
        s.text,
        s.other,
        name(s.definition),
        name(s.feature)
    )
}

/// The lines of the shown elements that are not drawn because one end is a chain through a part that
/// sibling parts share the definition of (`host1.open`, `host2.open`: one node stands for both), once
/// per definition.
pub(super) fn shared_lines(ctx: &ToolContext, uri: &str, doc: &Value) -> Vec<Value> {
    let p = ctx.project;
    let res = resolve_doc(ctx, uri, doc);
    let shown = shown_nodes(doc, &res);
    let mut owners: Vec<Eid> = Vec::new();
    for n in shown.iter().filter_map(|n| n.el()) {
        for o in [Some(n), p.ws.owner(n)].into_iter().flatten() {
            if !owners.contains(&o) {
                owners.push(o);
            }
        }
    }
    owners.sort_by_key(|o| (o.doc, o.el));
    let mut seen: HashSet<Eid> = HashSet::new();
    let mut out = Vec::new();
    for o in owners {
        for s in bm::analyze(p, o).shared {
            if !shown.contains(&N::El(s.feature)) || !seen.insert(s.definition) {
                continue;
            }
            let (a, b) = bm::range_of(p, s.statement);
            let line = p
                .doc_of(o)
                .and_then(|d| d.text.get(a..b))
                .map(|t| t.split_whitespace().collect::<Vec<_>>().join(" "))
                .unwrap_or_default();
            out.push(json!({
                "line": line,
                "end": s.text,
                "reason": shared_reason(p, &s),
            }));
        }
    }
    out
}

/// `createBehavior`: the root and what it owns, nested, then the successions, flows or transitions.
fn create_behavior(
    ctx: &ToolContext,
    r: &Resolver,
    uri: &str,
    doc0: Value,
    root: Eid,
    kind: &str,
) -> Result<Value, String> {
    let p = ctx.project;
    let shown = |m: Eid| {
        if kind == "stateTransition" {
            bm::is_state_node(p, N::El(m))
        } else {
            bm::is_action_node(p, N::El(m))
        }
    };
    let root_id = first_node_id(&doc0);
    let mut doc = doc0;
    let mut containers: Vec<Eid> = Vec::new();
    #[allow(clippy::too_many_arguments)]
    fn add_tree(
        ctx: &ToolContext,
        r: &Resolver,
        uri: &str,
        doc: &mut Value,
        containers: &mut Vec<Eid>,
        shown: &dyn Fn(Eid) -> bool,
        kind: &str,
        el: Eid,
        id: &str,
        depth: u32,
    ) -> Result<(), String> {
        let p = ctx.project;
        containers.push(el);
        let mut steps: Vec<Eid> = bm::members_of(p, el)
            .into_iter()
            .filter(|&m| shown(m))
            .collect();
        if kind == "actionFlow" {
            steps.extend(performed_steps(ctx, el, 0));
        }
        for m in steps {
            let a = add_element(ctx, r, uri, doc, N::El(m), Some(id), None)?;
            *doc = a.doc;
            if let Some(mid) = a.id {
                if depth < 8
                    && (bm::members_of(p, m).into_iter().any(shown)
                        || (kind == "actionFlow" && !performed_steps(ctx, m, 0).is_empty()))
                {
                    add_tree(
                        ctx,
                        r,
                        uri,
                        doc,
                        containers,
                        shown,
                        kind,
                        m,
                        &mid,
                        depth + 1,
                    )?;
                } else {
                    containers.push(m);
                }
            }
        }
        for (v, _) in bm::synthetic_members(p, el) {
            if matches!(v, N::Start(_) | N::Done(_)) {
                *doc = add_element(ctx, r, uri, doc, v, Some(id), None)?.doc;
            }
        }
        Ok(())
    }
    add_tree(
        ctx,
        r,
        uri,
        &mut doc,
        &mut containers,
        &shown,
        kind,
        root,
        &root_id,
        0,
    )?;
    let res = resolve_doc(ctx, uri, &doc);
    for c in containers {
        for &(cand, _) in owned(ctx, c).iter() {
            if relation_of(ctx, cand).is_none() {
                continue;
            }
            doc = add_element(ctx, r, uri, &doc, cand, None, Some(&res))?.doc;
        }
    }
    // A new Action Flow view has lanes with 2 to 6 performers (add-action-swimlanes D226).
    if kind == "actionFlow" {
        doc = with_default_lanes(ctx, uri, doc);
    }
    Ok(doc)
}

#[cfg(test)]
mod flow_pin_tests {
    use super::flow_pin_end;
    use std::collections::HashMap;

    /// The same input as "flow ends at the action's own parameters (#728)" in sequence-context.test.ts.
    #[test]
    fn flow_ends_at_the_actions_own_parameters() {
        let pins: HashMap<String, HashMap<String, String>> =
            [("root", "pin:root:text"), ("parse", "pin:parse:text")]
                .into_iter()
                .map(|(a, p)| {
                    (
                        a.to_string(),
                        HashMap::from([("text".to_string(), p.to_string())]),
                    )
                })
                .collect();
        let end_node_of = |p: &str| (p == "parse").then(|| "parse".to_string());
        let f =
            |t: &str, d: &str| flow_pin_end(t, d.into(), Some("root"), &end_node_of, &pins, None);
        assert_eq!(f("text", "root"), "pin:root:text");
        assert_eq!(f("parse.text", "x"), "pin:parse:text");
        assert_eq!(f("other", "root"), "root");
    }

    /// The same input as "flow ends at the right pin of an in and an out with one name (#956)" in sequence-context.test.ts.
    #[test]
    fn flow_ends_at_the_right_pin_of_a_doubled_name() {
        let m = |a: &str| -> HashMap<String, String> {
            ["in", "out"]
                .into_iter()
                .map(|d| (format!("{d}:md"), format!("pin:{a}:{d}:md")))
                .collect()
        };
        let pins: HashMap<String, HashMap<String, String>> =
            [("root", m("root")), ("parse", m("parse"))]
                .into_iter()
                .map(|(a, v)| (a.to_string(), v))
                .collect();
        let end_node_of = |p: &str| (p == "parse").then(|| "parse".to_string());
        let f = |t: &str, r: &str| {
            flow_pin_end(t, "x".into(), Some("root"), &end_node_of, &pins, Some(r))
        };
        assert_eq!(f("parse.md", "source"), "pin:parse:out:md");
        assert_eq!(f("parse.md", "target"), "pin:parse:in:md");
        assert_eq!(f("md", "source"), "pin:root:in:md");
        assert_eq!(f("md", "target"), "pin:root:out:md");
        let io: HashMap<String, HashMap<String, String>> = [(
            "parse".to_string(),
            [("in:md", "i"), ("inout:md", "io")]
                .into_iter()
                .map(|(k, v)| (k.to_string(), v.to_string()))
                .collect(),
        )]
        .into_iter()
        .collect();
        let g = |r: &str| {
            flow_pin_end(
                "parse.md",
                "x".into(),
                Some("root"),
                &end_node_of,
                &io,
                Some(r),
            )
        };
        assert_eq!(g("source"), "io");
        assert_eq!(g("target"), "i");
    }
}

#[cfg(test)]
mod quoted_end_tests {
    use super::strip_space_outside_quotes;

    #[test]
    fn white_space_inside_a_quoted_name_is_kept() {
        assert_eq!(
            strip_space_outside_quotes("'name with spaces'"),
            "'name with spaces'"
        );
        assert_eq!(strip_space_outside_quotes("a . 'b c'.d"), "a.'b c'.d");
        assert_eq!(strip_space_outside_quotes("'a\\' b'"), "'a\\' b'");
        assert_eq!(strip_space_outside_quotes(" a :: b "), "a::b");
    }
}
