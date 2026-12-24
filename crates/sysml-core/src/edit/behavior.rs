//! Edit plans for behaviour (port of `src/edit/behavior.ts`, design D20): successions, transitions
//! (with trigger, guard and effect as text), messages, state actions, start and done nodes, and
//! deleting a node together with the statements that connect it.
//!
//! The one canonical text per statement, never rewriting existing statements:
//!   succession  `first a then b;`  (guarded: `first a if g then b;`)
//!   transition  `transition first a [accept T] [if g] [do e] then b;`
//!   message     `message [name] [of T] from a to b;`, written as `then message ...;` directly after the
//!               last message in time order when there is one, which orders it after that message

use super::behavior_model::*;
use super::connect::EndArg;
use super::delete::{delete_edit, plan_delete};
use super::insert::insert_decls;
use super::refs::{insert_with_imports, reference_text, ImportNeed};
use super::refscan::{scan_references, Within};
use super::rename::check_resolution_preserved;
use super::text::{apply_edits, is_code};
use super::{
    refuse, End, NamedNode, Plan, PlanResult, Position, Project, Refused, Remaining, SidecarChange,
    TextEdit,
};
use crate::lexer::lex;
use crate::model::names::quote_name;
use crate::resolve::Resolver;
use crate::workspace::Eid;
use std::collections::{HashMap, HashSet};

/// An end argument as a node of `owner`: an element by ID, or the text `start` or `done`.
pub(super) fn node_arg(p: &Project, owner: Eid, e: &End) -> Result<N, Refused> {
    match (&e.id, e.text.as_deref()) {
        (Some(id), _) => p.eid_of_id(id).map(N::El).ok_or_else(|| Refused {
            refused: format!("No element has the ID {id}; refresh and try again."),
        }),
        (None, Some("start")) => Ok(N::Start(owner)),
        (None, Some("done")) => Ok(N::Done(owner)),
        _ => refuse("A node needs an element ID, or the text start or done."),
    }
}

/// The parts of a transition, as source text; absent or empty parts are not written.
#[derive(Debug, Clone, Default)]
pub(super) struct TParts {
    pub trigger: Option<String>,
    pub guard: Option<String>,
    pub effect: Option<String>,
}

fn norm(s: &str) -> String {
    s.split_whitespace().collect::<Vec<_>>().join(" ")
}

fn same(a: Option<&str>, b: Option<&str>) -> bool {
    norm(a.unwrap_or("")) == norm(b.unwrap_or(""))
}

fn same_s(a: &Option<String>, b: &Option<String>) -> bool {
    same(a.as_deref(), b.as_deref())
}

/// Why a piece of text cannot be a trigger, guard or effect, or None. It is parsed with the whole
/// plan; this stops text that would end the statement.
pub(super) fn part_problem(what: &str, text: &str) -> Option<String> {
    let t = text.trim();
    if t.is_empty() {
        return None;
    }
    if t.contains(['\r', '\n']) {
        return Some(format!("The {what} must be on one line."));
    }
    for k in lex(t).iter().filter(|k| is_code(k)) {
        let tx = k.text(t);
        if matches!(tx, ";" | "{" | "}") {
            return Some(format!(
                "The {what} must be a single expression: '{tx}' is not allowed in it."
            ));
        }
    }
    if t.contains("/*") || t.contains("*/") {
        return Some(format!("The {what} must not contain a comment."));
    }
    None
}

fn describe_n(p: &Project, n: N) -> String {
    match n {
        N::El(e) => p.describe(e),
        _ => format!("unnamed {}", kind(p, n)),
    }
}

/// The elements from `owner` (exclusive) down to `el` (inclusive), or None when `el` is not inside `owner`.
fn chain_below(p: &Project, owner: Eid, el: Eid) -> Option<Vec<Eid>> {
    let mut chain = Vec::new();
    let mut e = Some(el);
    while let Some(x) = e {
        if x == owner {
            chain.reverse();
            return Some(chain);
        }
        chain.push(x);
        e = p.ws.owner(x);
    }
    None
}

/// The end as written in a statement of `owner`: `start`/`done`, a member's name, or a dotted path.
fn node_name(
    p: &Project,
    n: N,
    what: &str,
    owner: Option<Eid>,
    new_name: Option<&str>,
) -> Result<String, Refused> {
    if matches!(n, N::Start(_) | N::Done(_)) {
        return Ok(kind(p, n).to_string());
    }
    let Some(e) = n.el() else {
        return refuse(format!("The {what} cannot be named."));
    };
    let chain = match owner {
        Some(o) => match chain_below(p, o, e) {
            Some(c) => c,
            None => {
                return refuse(format!(
                    "The {what} {} is not inside {}, so it cannot be reached from there.",
                    p.describe(e),
                    p.describe(o)
                ))
            }
        },
        None => vec![e],
    };
    let mut names = Vec::new();
    for (i, &x) in chain.iter().enumerate() {
        let xe = p.el(x);
        if let (None, true, Some(nn)) = (&xe.name, x == e, new_name) {
            names.push(nn.to_string());
            continue;
        }
        if xe.name.is_none() {
            if let Some(s) = &xe.short_name {
                names.push(quote_name(s));
                continue;
            }
        }
        match &xe.name {
            None => {
                return refuse(if i == chain.len() - 1 {
                    format!("The {what} is an unnamed {}; give it a name before connecting it (a statement can only refer to a node by name).", p.el(e).kind)
                } else {
                    format!(
                        "The {what} {} lies in an unnamed {}, so it cannot be named from here; give that {} a name first.",
                        p.describe(e), xe.kind, xe.kind
                    )
                })
            }
            Some(n) => names.push(quote_name(n)),
        }
    }
    Ok(names.join("."))
}

struct Naming {
    el: Eid,
    name: String,
    edit: TextEdit,
}

fn naming_of(ns: &[Naming], n: N) -> Option<&Naming> {
    n.el().and_then(|e| ns.iter().find(|x| x.el == e))
}

/// An unnamed fork, join, decide or merge cannot be referred to, so a statement that ends at one
/// first gives it the next free name of its kind in its owner (`fork;` becomes `fork fork1;`).
fn name_ends(p: &Project, ends: &[N]) -> Result<Vec<Naming>, Refused> {
    let mut out: Vec<Naming> = Vec::new();
    let mut used: HashMap<Eid, HashSet<String>> = HashMap::new();
    let r = Resolver::new(&p.ws);
    for &n in ends {
        let Some(e) = n.el() else { continue };
        let x = p.el(e);
        if !is_control_node(p, n)
            || x.name.is_some()
            || x.short_name.is_some()
            || out.iter().any(|o| o.el == e)
        {
            continue;
        }
        let Some(owner) = p.ws.owner(e) else {
            return refuse(format!(
                "The unnamed {} has no owner, so it cannot be named; give it a name by hand.",
                x.kind
            ));
        };
        if p.el(owner).qualified_name.is_none() {
            return refuse(format!("The unnamed {} lies in an unnamed {}, so a diagram could not follow its new name; give the {} a name first.", x.kind, p.el(owner).kind, p.el(owner).kind));
        }
        let taken = used.entry(owner).or_insert_with(|| {
            let mut s = HashSet::new();
            let ms: Vec<Eid> = members_of(p, owner)
                .into_iter()
                .chain(r.inherited_members(owner).into_iter().map(|i| i.member))
                .collect();
            for m in ms {
                if let Some(n) = &p.el(m).name {
                    s.insert(n.clone());
                }
                if let Some(n) = &p.el(m).short_name {
                    s.insert(n.clone());
                }
            }
            s
        });
        let mut k = 1;
        while taken.contains(&format!("{}{k}", x.kind)) {
            k += 1;
        }
        let name = format!("{}{k}", x.kind);
        taken.insert(name.clone());
        let doc = p.doc_of(e);
        let tok = doc.and_then(|d| {
            d.toks.iter().find(|t| {
                is_code(t)
                    && t.text(&d.text) == x.kind
                    && t.start >= x.span.start
                    && t.end <= x.span.end
            })
        });
        let (Some(doc), Some(tok)) = (doc, tok) else {
            return refuse(format!("The unnamed {} could not be named automatically (its declaration was not recognised); give it a name by hand.", x.kind));
        };
        out.push(Naming {
            el: e,
            name: name.clone(),
            edit: TextEdit {
                uri: doc.uri.clone(),
                start: tok.end,
                end: tok.end,
                new_text: format!(" {name}"),
            },
        });
    }
    Ok(out)
}

/// The elements an unnamed element is addressed through: the unnamed statements of the nearest named owner.
fn owned_unnamed(p: &Project, owner: Eid, out: &mut Vec<Eid>) {
    for m in members_of(p, owner).into_iter() {
        out.push(m);
        if p.el(m).qualified_name.is_none() {
            owned_unnamed(p, m, out);
        }
    }
}

fn ends_key(ends: &[String]) -> String {
    ends.iter()
        .map(|e| e.split_whitespace().collect::<String>())
        .collect::<Vec<_>>()
        .join("\u{0}")
}

/// What the diagram needs to know of the naming: the old reference key of each node and its new reference.
fn named_nodes(p: &Project, naming: &[Naming]) -> Vec<NamedNode> {
    naming
        .iter()
        .map(|n| {
            let el = p.el(n.el);
            let owner = p.ws.owner(n.el);
            // referenceFor of an unnamed element: a locator under the nearest named owner
            let mut named_owner = owner;
            while let Some(o) = named_owner {
                if p.el(o).qualified_name.is_some() {
                    break;
                }
                named_owner = p.ws.owner(o);
            }
            let old_key = named_owner.map(|o| {
                let key = ends_key(&el.ends);
                let mut cands = Vec::new();
                owned_unnamed(p, o, &mut cands);
                let twins: Vec<Eid> = cands
                    .into_iter()
                    .filter(|&c| {
                        let ce = p.el(c);
                        ce.qualified_name.is_none()
                            && ce.kind == el.kind
                            && ends_key(&ce.ends) == key
                    })
                    .collect();
                let index = if twins.len() > 1 {
                    twins.iter().position(|&t| t == n.el).unwrap_or(0)
                } else {
                    0
                };
                format!(
                    "loc:{}\u{0}{}\u{0}{}\u{0}{}",
                    p.el(o).qualified_name.as_deref().unwrap_or(""),
                    el.kind,
                    key,
                    index
                )
            });
            let owner_qn = owner
                .and_then(|o| p.el(o).qualified_name.clone())
                .unwrap_or_default();
            NamedNode {
                old_key,
                new_ref: format!("{owner_qn}::{}", quote_name(&n.name)),
            }
        })
        .collect()
}

/// Whether `n` is a node a statement of `owner` can name.
fn flow_owner(p: &Project, owner: Eid, n: N) -> bool {
    match n {
        N::El(e) => {
            chain_below(p, owner, e).is_some()
                && (is_action_node(p, n) || is_state_node(p, n) || is_control_node(p, n))
        }
        _ => owner_of(p, n) == Some(owner),
    }
}

/// Why `n` cannot be an end of a statement in `owner`, in words; None when it can.
fn end_problem(p: &Project, owner: Eid, n: N, role: &str, want: &str) -> Option<String> {
    if flow_owner(p, owner, n) {
        return None;
    }
    match n {
        N::El(e) => {
            if chain_below(p, owner, e).is_none() {
                Some(format!(
                    "{} is not reachable from {} (it is not inside it), so it cannot be the {role} of a {want} there.",
                    p.describe(e),
                    p.describe(owner)
                ))
            } else {
                Some(format!(
                    "{} is not an action, state or control node, so it cannot be the {role} of a {want}.",
                    p.describe(e)
                ))
            }
        }
        _ => Some(format!(
            "The {} node belongs to {}, not to {}, so it cannot be the {role} here.",
            kind(p, n),
            owner_of(p, n).map_or(String::new(), |o| p.describe(o)),
            p.describe(owner)
        )),
    }
}

/// The member of `owner` that holds `el` (the element itself when it is a direct member).
fn member_of(p: &Project, owner: Eid, el: Eid) -> Eid {
    chain_below(p, owner, el)
        .and_then(|c| c.first().copied())
        .unwrap_or(el)
}

#[derive(Clone, Copy)]
enum Pos {
    End,
    Start,
    After(Eid),
}

/// Positions to try for a statement: right after the later of the two declarations, then the end of the body.
fn positions_after(p: &Project, anchors: &[N]) -> Vec<Pos> {
    let mut real: Vec<Eid> = anchors.iter().filter_map(|a| a.el()).collect();
    real.sort_by_key(|&e| std::cmp::Reverse(p.el(e).span.end));
    match real.first() {
        Some(&a) => vec![Pos::After(a), Pos::End],
        None => vec![Pos::End],
    }
}

fn insert_pos(
    p: &Project,
    owner: Eid,
    decls: &[String],
    pos: Pos,
) -> Result<Vec<TextEdit>, Refused> {
    let doc = p.check_element(owner)?;
    let (position, after) = match pos {
        Pos::End => (Position::End, None),
        Pos::Start => (Position::Start, None),
        Pos::After(a) => (Position::After(String::new()), Some(a.el as usize)),
    };
    insert_decls(doc, owner.el as usize, decls, &position, after)
}

/// Try the positions in turn: an insertion failure stops, a failure of `build` tries the next position.
fn insert_at(
    p: &Project,
    owner: Eid,
    decls: &[String],
    positions: &[Pos],
    mut build: impl FnMut(Vec<TextEdit>) -> PlanResult,
) -> PlanResult {
    let mut first: Option<Refused> = None;
    for &pos in positions {
        let ins = insert_pos(p, owner, decls, pos)?;
        match build(ins) {
            Ok(plan) => return Ok(plan),
            Err(e) => {
                first.get_or_insert(e);
            }
        }
    }
    Err(first.unwrap_or_else(|| Refused {
        refused: "Nothing to insert.".into(),
    }))
}

fn checked(p: &Project, owner: Eid, edits: &[TextEdit]) -> Result<(), Refused> {
    let texts = p.validate(edits)?;
    let e = p.el(owner);
    let within = Within {
        eid: owner,
        qn: e.qualified_name.clone(),
        kind: e.kind.clone(),
    };
    check_resolution_preserved(p, edits, &texts, Some(&within))
}

/// The project as it would be after `edits` (only the owner's document changes) and the owner in it.
fn after(p: &Project, owner: Eid, edits: &[TextEdit]) -> Option<(Project, Eid)> {
    let doc = p.doc_of(owner)?;
    let group: Vec<&TextEdit> = edits.iter().filter(|e| e.uri == doc.uri).collect();
    let text = apply_edits(&doc.text, &group).ok()?;
    let mut texts = HashMap::new();
    texts.insert(doc.uri.clone(), text);
    let scratch = p.with_texts(&texts);
    let oe = p.el(owner);
    let qn = oe.qualified_name.as_ref()?;
    let slot = scratch.doc_by_uri(&doc.uri)?.slot;
    let o = scratch
        .ws
        .with_qualified_name(qn)
        .into_iter()
        .find(|&x| x.doc == slot && scratch.el(x).kind == oe.kind)?;
    Some((scratch, o))
}

/// The identity of a node across a re-parse: the qualified name (the kind for start and done).
fn node_key(p: &Project, n: N) -> String {
    match n {
        N::El(e) => p
            .el(e)
            .qualified_name
            .clone()
            .unwrap_or_else(|| p.el(e).kind.clone()),
        _ => kind(p, n).to_string(),
    }
}

/// The key of a node that is about to get a name from `naming`.
fn key_with(p: &Project, ns: &[Naming], n: N) -> String {
    match naming_of(ns, n) {
        Some(x) => format!(
            "{}::{}",
            n.el()
                .and_then(|e| p.ws.owner(e))
                .and_then(|o| p.el(o).qualified_name.clone())
                .unwrap_or_default(),
            quote_name(&x.name)
        ),
        None => node_key(p, n),
    }
}

fn mk_plan(
    p: &Project,
    edits: Vec<TextEdit>,
    description: String,
    affected: &[Eid],
    sidecar: Vec<SidecarChange>,
    named: Vec<NamedNode>,
) -> Plan {
    let mut ids: Vec<String> = Vec::new();
    for &e in affected {
        if let Some(id) = p.id_of(e) {
            if !ids.iter().any(|i| i == id) {
                ids.push(id.to_string());
            }
        }
    }
    Plan {
        edits,
        description,
        affected_ids: ids,
        sidecar,
        named_nodes: named,
        ..Plan::default()
    }
}

fn create_of(p: &Project, owner: Eid, kind: &str, name: Option<&str>) -> SidecarChange {
    SidecarChange::Create {
        owner: p.id_of(owner).unwrap_or_default().to_string(),
        kind: kind.to_string(),
        name: name.map(String::from),
    }
}

fn nm_edits(ns: &[Naming]) -> Vec<TextEdit> {
    ns.iter().map(|n| n.edit.clone()).collect()
}

fn el_of(ns: &[N]) -> Vec<Eid> {
    ns.iter().filter_map(|n| n.el()).collect()
}

// ------------------------------------------------------------------------------ succession

/// `first a then b;` in `owner`, after the two declarations; refused when the succession already exists.
pub(super) fn plan_add_succession(
    p: &Project,
    owner: Eid,
    source: N,
    target: N,
    guard: Option<&str>,
) -> PlanResult {
    p.check_element(owner)?;
    if let Some(s) = end_problem(p, owner, source, "source", "succession") {
        return refuse(s);
    }
    if let Some(s) = end_problem(p, owner, target, "target", "succession") {
        return refuse(s);
    }
    if source == target {
        return refuse("A succession needs two different nodes.");
    }
    let nm = name_ends(p, &[source, target])?;
    let a = node_name(
        p,
        source,
        "source",
        Some(owner),
        naming_of(&nm, source).map(|n| n.name.as_str()),
    )?;
    let b = node_name(
        p,
        target,
        "target",
        Some(owner),
        naming_of(&nm, target).map(|n| n.name.as_str()),
    )?;
    let named = named_nodes(p, &nm);
    if kind(p, source) == "done" {
        return refuse("Nothing can follow the done node.");
    }
    if kind(p, target) == "start" {
        return refuse("Nothing can lead to the start node.");
    }
    let g = guard.map_or("", str::trim).to_string();
    if !g.is_empty() {
        if let Some(pr) = part_problem("guard", &g) {
            return refuse(pr);
        }
    }
    let dup = analyze(p, owner)
        .successions
        .iter()
        .any(|s| s.source == source && s.target == target && same(s.guard.as_deref(), Some(&g)));
    if dup {
        return refuse(format!(
            "There is already a succession from {a} to {b}{} in {}.",
            if g.is_empty() {
                String::new()
            } else {
                format!(" with the guard [{g}]")
            },
            p.describe(owner)
        ));
    }
    let decl = format!(
        "first {a}{} then {b};",
        if g.is_empty() {
            String::new()
        } else {
            format!(" if {g}")
        }
    );
    let anchors: Vec<N> = [source, target]
        .iter()
        .map(|&n| match n.el() {
            Some(e) => N::El(member_of(p, owner, e)),
            None => n,
        })
        .collect();
    let (ks, kt) = (key_with(p, &nm, source), key_with(p, &nm, target));
    insert_at(p, owner, &[decl], &positions_after(p, &anchors), |ins| {
        let mut edits = nm_edits(&nm);
        edits.extend(ins);
        checked(p, owner, &edits)?;
        let found = after(p, owner, &edits).is_some_and(|(sp, so)| {
            analyze(&sp, so).successions.iter().any(|s| {
                !s.implied
                    && node_key(&sp, s.source) == ks
                    && node_key(&sp, s.target) == kt
                    && same(s.guard.as_deref(), Some(&g))
            })
        });
        if !found {
            return refuse("The succession would not be read back as written (it conflicts with what is already in the action); nothing was changed.");
        }
        let mut aff = vec![owner];
        aff.extend(el_of(&[source, target]));
        Ok(mk_plan(
            p,
            edits,
            format!("Add succession {a} then {b} to {}", p.describe(owner)),
            &aff,
            vec![create_of(p, owner, "succession", None)],
            named.clone(),
        ))
    })
}

// ------------------------------------------------------------------------------ transitions

/// The text of a transition: `transition [name] first a [accept T] [if g] [do e] then b;`.
pub(super) fn transition_text(
    source: &str,
    target: &str,
    parts: &TParts,
    name: Option<&str>,
) -> String {
    let mut v: Vec<String> = vec!["transition".into()];
    if let Some(n) = name {
        v.push(quote_name(n));
    }
    v.push("first".into());
    v.push(source.into());
    for (kw, t) in [
        ("accept", &parts.trigger),
        ("if", &parts.guard),
        ("do", &parts.effect),
    ] {
        let t = norm(t.as_deref().unwrap_or(""));
        if !t.is_empty() {
            v.push(kw.into());
            v.push(t);
        }
    }
    v.push("then".into());
    v.push(format!("{target};"));
    v.join(" ")
}

fn check_parts(parts: &TParts) -> Option<String> {
    part_problem("trigger", parts.trigger.as_deref().unwrap_or(""))
        .or_else(|| part_problem("guard", parts.guard.as_deref().unwrap_or("")))
        .or_else(|| part_problem("effect", parts.effect.as_deref().unwrap_or("")))
}

/// Does the transition read back with these ends and parts?
fn reads_back(
    p: &Project,
    owner: Eid,
    source_key: &str,
    target_key: &str,
    parts: &TParts,
    name: Option<&str>,
) -> bool {
    analyze(p, owner).transitions.iter().any(|t| {
        node_key(p, t.source) == source_key
            && node_key(p, t.target) == target_key
            && same(t.trigger.as_deref(), parts.trigger.as_deref())
            && same(t.guard.as_deref(), parts.guard.as_deref())
            && same(t.effect.as_deref(), parts.effect.as_deref())
            && (name.is_none() || p.el(t.statement).name.as_deref() == name)
    })
}

/// `transition first a [accept T] [if g] [do e] then b;` in `owner`, after the two states.
pub(super) fn plan_add_transition(
    p: &Project,
    owner: Eid,
    source: N,
    target: N,
    parts: &TParts,
) -> PlanResult {
    p.check_element(owner)?;
    if let Some(s) = end_problem(p, owner, source, "source", "transition") {
        return refuse(s);
    }
    if let Some(s) = end_problem(p, owner, target, "target", "transition") {
        return refuse(s);
    }
    if !(is_state_node(p, source) || kind(p, source) == "start") {
        return refuse(format!(
            "{} is not a state, so a transition cannot start there.",
            describe_n(p, source)
        ));
    }
    if !(is_state_node(p, target) || kind(p, target) == "done") {
        return refuse(format!(
            "{} is not a state, so a transition cannot end there.",
            describe_n(p, target)
        ));
    }
    if let Some(bad) = check_parts(parts) {
        return refuse(bad);
    }
    let nm = name_ends(p, &[source, target])?;
    let a = node_name(
        p,
        source,
        "source",
        Some(owner),
        naming_of(&nm, source).map(|n| n.name.as_str()),
    )?;
    let b = node_name(
        p,
        target,
        "target",
        Some(owner),
        naming_of(&nm, target).map(|n| n.name.as_str()),
    )?;
    let named = named_nodes(p, &nm);
    let dup = analyze(p, owner).transitions.iter().any(|t| {
        t.source == source
            && t.target == target
            && same(t.trigger.as_deref(), parts.trigger.as_deref())
            && same(t.guard.as_deref(), parts.guard.as_deref())
            && same(t.effect.as_deref(), parts.effect.as_deref())
    });
    if dup {
        return refuse(format!("There is already a transition from {a} to {b} with the same trigger, guard and effect in {}.", p.describe(owner)));
    }
    let anchors: Vec<N> = [source, target]
        .iter()
        .map(|&n| match n.el() {
            Some(e) => N::El(member_of(p, owner, e)),
            None => n,
        })
        .collect();
    let (ks, kt) = (node_key(p, source), node_key(p, target));
    insert_at(
        p,
        owner,
        &[transition_text(&a, &b, parts, None)],
        &positions_after(p, &anchors),
        |ins| {
            let mut edits = nm_edits(&nm);
            edits.extend(ins);
            checked(p, owner, &edits)?;
            let ok = after(p, owner, &edits)
                .is_some_and(|(sp, so)| reads_back(&sp, so, &ks, &kt, parts, None));
            if !ok {
                return refuse("The transition would not be read back as written (the trigger, guard or effect text is read as something else); nothing was changed.");
            }
            let mut aff = vec![owner];
            aff.extend(el_of(&[source, target]));
            Ok(mk_plan(
                p,
                edits,
                format!("Add transition {a} to {b} in {}", p.describe(owner)),
                &aff,
                vec![create_of(p, owner, "transition", None)],
                named.clone(),
            ))
        },
    )
}

/// Re-plan a whole transition statement from its parts: the name, source and target are kept, the
/// statement is written in the explicit `first ... then ...` form.
pub(super) fn plan_set_transition(p: &Project, transition: Eid, parts: &TParts) -> PlanResult {
    let doc = p.check_element(transition)?;
    let te = p.el(transition);
    let owner = p.ws.owner(transition);
    let Some(owner) = owner.filter(|_| te.kind == "transition") else {
        return refuse(format!("{} is not a transition.", p.describe(transition)));
    };
    if te.body_span.is_some() {
        return refuse("This transition has a body; edit its text directly.");
    }
    if let Some(bad) = check_parts(parts) {
        return refuse(bad);
    }
    let an = analyze(p, owner);
    let Some(info) = an.transitions.iter().find(|t| t.statement == transition) else {
        return refuse("This transition's source or target is not a state of its owner, so it cannot be edited here.");
    };
    let a = node_name(p, info.source, "source", Some(owner), None)?;
    let b = node_name(p, info.target, "target", Some(owner), None)?;
    let written = parse_transition(p, transition);
    let a2 = written
        .first
        .as_deref()
        .map_or(a.clone(), |s| s.trim().to_string());
    let b2 = written
        .then
        .as_deref()
        .map_or(b.clone(), |s| s.trim().to_string());
    let now = TParts {
        trigger: parts.trigger.clone().or_else(|| info.trigger.clone()),
        guard: parts.guard.clone().or_else(|| info.guard.clone()),
        effect: parts.effect.clone().or_else(|| info.effect.clone()),
    };
    let text = transition_text(&a2, &b2, &now, te.name.as_deref());
    let old = &doc.text[te.span.start..te.span.end];
    if same(Some(old), Some(&text)) {
        return refuse("Nothing to change: the transition already has these values.");
    }
    let edits = vec![TextEdit {
        uri: doc.uri.clone(),
        start: te.span.start,
        end: te.span.end,
        new_text: text,
    }];
    checked(p, owner, &edits)?;
    let ok = after(p, owner, &edits).is_some_and(|(sp, so)| {
        reads_back(
            &sp,
            so,
            &node_key(p, info.source),
            &node_key(p, info.target),
            &now,
            te.name.as_deref(),
        )
    });
    if !ok {
        return refuse("The text would be read back as something else than a trigger, guard and effect (for example a keyword such as then or do inside it); nothing was changed.");
    }
    Ok(mk_plan(
        p,
        edits,
        format!("Change the transition {a} to {b} in {}", p.describe(owner)),
        &[transition],
        Vec::new(),
        Vec::new(),
    ))
}

/// The parts of a transition as they are written now.
#[allow(dead_code)]
pub(crate) fn transition_parts(p: &Project, transition: Eid) -> TParts {
    let t = parse_transition(p, transition);
    TParts {
        trigger: Some(t.accept.unwrap_or_default()),
        guard: Some(t.if_.unwrap_or_default()),
        effect: Some(t.do_.unwrap_or_default()),
    }
}

// ------------------------------------------------------------------------------ messages

fn quote_chain(s: &str) -> String {
    s.split('.').map(quote_name).collect::<Vec<_>>().join(".")
}

/// `^(?:[A-Za-z_]\w*|'[^'\r\n]*')(?:(?:::|\.)(?:[A-Za-z_]\w*|'[^'\r\n]*'))*$`
fn is_qualified(s: &str) -> bool {
    let b: Vec<char> = s.chars().collect();
    let seg = |mut i: usize| -> Option<usize> {
        match b.get(i)? {
            c if c.is_ascii_alphabetic() || *c == '_' => {
                i += 1;
                while b
                    .get(i)
                    .is_some_and(|c| c.is_ascii_alphanumeric() || *c == '_')
                {
                    i += 1;
                }
                Some(i)
            }
            '\'' => {
                i += 1;
                while b.get(i).is_some_and(|c| !matches!(c, '\'' | '\r' | '\n')) {
                    i += 1;
                }
                (b.get(i) == Some(&'\'')).then_some(i + 1)
            }
            _ => None,
        }
    };
    let Some(mut i) = seg(0) else { return false };
    while i < b.len() {
        let j = if b[i] == '.' {
            i + 1
        } else if b[i] == ':' && b.get(i + 1) == Some(&':') {
            i + 2
        } else {
            return false;
        };
        match seg(j) {
            Some(k) => i = k,
            None => return false,
        }
    }
    true
}

pub(super) struct MessageSpec {
    pub name: Option<String>,
    /// The item type: an element (written through the reference writer) or text.
    pub item_type: Option<EndArg>,
    /// `to` names a part that does not exist yet: `part <to>;` is written in the same edit, after the message.
    pub new_part: bool,
    /// Insert after the message with this index in time order (None: after the last one).
    pub after: Option<usize>,
    /// Insert before the first message in time order (#680).
    pub before_first: bool,
}

fn src_msgs(p: &Project, o: Eid) -> Vec<Eid> {
    members_of(p, o)
        .into_iter()
        .filter(|&m| eff_kind(p.el(m)) == "message" && p.el(m).ends.len() >= 2)
        .collect()
}

/// `message [name] [of T] from a to b;` in the interaction `owner`.
pub(super) fn plan_add_message(
    p: &Project,
    owner: Eid,
    from: &str,
    to: &str,
    spec: &MessageSpec,
) -> PlanResult {
    let doc = p.check_element(owner)?;
    let inter = interaction_of(p, owner);
    let known: Vec<&str> = inter.participants.iter().map(|x| x.name.as_str()).collect();
    if spec.new_part {
        let plain = to
            .chars()
            .next()
            .is_some_and(|c| c.is_ascii_alphabetic() || c == '_')
            && to.chars().all(|c| c.is_ascii_alphanumeric() || c == '_');
        if !plain {
            return refuse("The name of the new part must be a plain name.");
        }
        if known.contains(&to)
            || members_of(p, owner).into_iter().any(|m| {
                p.el(m).name.as_deref() == Some(to) || p.el(m).short_name.as_deref() == Some(to)
            })
        {
            return refuse(format!(
                "{} already has a member named '{to}'.",
                p.describe(owner)
            ));
        }
    }
    for (what, name) in [("sender", from), ("receiver", to)] {
        if spec.new_part && what == "receiver" {
            continue;
        }
        if !known.contains(&name)
            && !(name.contains('.') && participant_chain(p, owner, name).is_some())
        {
            return refuse(format!("'{name}' is not a participant of {} ({}); the {what} of a message must be one of its parts or a feature chain through one (`a.b`).", p.describe(owner), if known.is_empty() { "it has no parts".to_string() } else { known.join(", ") }));
        }
    }
    if let Some(n) = &spec.name {
        if n.is_empty() || n.chars().any(|c| c.is_control()) {
            return refuse("The name must be a single line of text.");
        }
        if members_of(p, owner)
            .into_iter()
            .any(|m| p.el(m).name.as_deref() == Some(n))
        {
            return refuse(format!(
                "{} already has a member named '{n}'.",
                p.describe(owner)
            ));
        }
    }
    let mut ty: Option<String> = None;
    let mut needs: Vec<ImportNeed> = Vec::new();
    if let Some(it) = &spec.item_type {
        let t = match it {
            EndArg::Text(s) => s.trim().to_string(),
            EndArg::El(e) => {
                let r = reference_text(p, *e, owner)?;
                needs.extend(r.need);
                r.text
            }
        };
        if t.is_empty() || part_problem("item type", &t).is_some() || !is_qualified(&t) {
            return refuse("The item type is not a valid reference.");
        }
        ty = Some(t);
    }
    let first = if spec.before_first {
        let Some(f) = inter.messages.first() else {
            return refuse(format!(
                "{} has no message to go before.",
                p.describe(owner)
            ));
        };
        let fs = p.el(f.statement).span.start;
        if src_msgs(p, owner).first() != Some(&f.statement)
            || !doc.text[fs..].starts_with("message")
        {
            return refuse("The first message is not the first statement of its kind, so a message cannot be put before it; add it by hand.");
        }
        Some(fs)
    } else {
        None
    };
    let last = match spec.after.filter(|_| first.is_none()) {
        Some(k) => match inter.messages.get(k) {
            Some(m) => Some(m),
            None => {
                return refuse(format!(
                    "{} has no message at position {}.",
                    p.describe(owner),
                    k + 1
                ))
            }
        },
        None if first.is_some() => None,
        None => inter.messages.last(),
    };
    let mid = spec.after.is_some_and(|k| k + 1 < inter.messages.len());
    let mut words: Vec<String> = Vec::new();
    if last.is_some() {
        words.push("then".into());
    }
    words.push("message".into());
    if let Some(n) = &spec.name {
        words.push(quote_name(n));
    }
    if let Some(t) = &ty {
        words.push("of".into());
        words.push(t.clone());
    }
    words.push("from".into());
    words.push(quote_chain(from));
    words.push("to".into());
    words.push(format!("{};", quote_chain(to)));
    let decl = words.join(" ");
    if let Some(l) = last {
        let ls = p.el(l.statement).span;
        let next = members_of(p, owner)
            .into_iter()
            .find(|&m| p.el(m).span.start >= ls.end);
        if let Some(nx) = next {
            let gap = &doc.text[ls.end..p.el(nx).span.start];
            let t = gap.trim_end();
            if !mid
                && t.ends_with("then")
                && !t[..t.len() - 4]
                    .chars()
                    .next_back()
                    .is_some_and(|c| c.is_ascii_alphanumeric() || c == '_')
            {
                return refuse(format!("The statement after '{}' starts with then, so a new message cannot be put there without changing what it follows; add it by hand.", p.el(l.statement).name.as_deref().unwrap_or("the last message")));
            }
        }
    }
    let (position, after_el) = match last {
        Some(l) => (
            Position::After(String::new()),
            Some(l.statement.el as usize),
        ),
        None => (Position::End, None),
    };
    let mut decls = vec![decl];
    if spec.new_part {
        decls.push(format!("part {};", quote_name(to)));
    }
    let edits = match first {
        // Before the first message: `message <new>; then ` goes in front of it, so the old first follows the new one.
        Some(fs) => {
            let ind = super::text::line_indent(&doc.text, fs);
            let mut text = String::new();
            if spec.new_part {
                text.push_str(&format!("part {};\n{ind}", quote_name(to)));
            }
            text.push_str(&format!("{}\n{ind}then ", decls[0]));
            let mut e = super::refs::import_edits(p, &needs)?;
            if e.iter().any(|x| x.start <= fs && fs <= x.end) {
                return refuse(
                    "The import the item type needs would overlap the new message; add it by hand.",
                );
            }
            e.push(TextEdit {
                uri: doc.uri.clone(),
                start: fs,
                end: fs,
                new_text: text,
            });
            e
        }
        // Between two messages a new part goes at the end of the owner: written right after the message, the
        // `then` of the next message would follow the part instead of the new message.
        None if mid && spec.new_part => {
            let mut e = insert_with_imports(p, owner, &decls[..1], &needs, &position, after_el)?;
            e.extend(insert_decls(
                doc,
                owner.el as usize,
                &decls[1..],
                &Position::End,
                None,
            )?);
            e
        }
        None => insert_with_imports(p, owner, &decls, &needs, &position, after_el)?,
    };
    checked(p, owner, &edits)?;
    let bad = || refuse("The new message would not be read back as written; nothing was changed.");
    let Some((sp, so)) = after(p, owner, &edits) else {
        return bad();
    };
    let i2 = interaction_of(&sp, so);
    if i2.messages.len() != inter.messages.len() + 1 {
        return bad();
    }
    let old_msgs = src_msgs(p, owner);
    let new_msgs = src_msgs(&sp, so);
    let pos = last.map_or(0, |l| {
        old_msgs
            .iter()
            .position(|&m| m == l.statement)
            .map_or(0, |i| i + 1)
    });
    let find = |e: Option<&Eid>| e.and_then(|e| i2.messages.iter().find(|m| m.statement == *e));
    let mine = find(new_msgs.get(pos));
    let prev_now = if last.is_some() && pos > 0 {
        find(new_msgs.get(pos - 1))
    } else {
        None
    };
    let unchanged = || {
        old_msgs.iter().enumerate().all(|(k, om)| {
            let was = inter.messages.iter().find(|m| m.statement == *om);
            let now_msg = find(new_msgs.get(if k < pos { k } else { k + 1 }));
            match (was, now_msg) {
                (Some(w), Some(n)) => w.unordered == n.unordered,
                _ => true,
            }
        })
    };
    let ok = mine.is_some_and(|m| {
        m.name == spec.name
            && m.from_participant == from
            && m.to_participant == to
            && match &ty {
                None => m.item_type.is_none(),
                Some(t) => {
                    m.item_type.as_deref() == Some(&t.split_whitespace().collect::<String>())
                }
            }
            && (first.is_none() || (m.order == 0 && unchanged()))
            && (last.is_none()
                || prev_now.is_some_and(|pn| {
                    m.order > pn.order
                        && m.order == spec.after.map_or(i2.messages.len() - 1, |k| k + 1)
                        && unchanged()
                }))
    });
    if !ok {
        return refuse("The new message would not be read back as written (and as the last message in time order); nothing was changed.");
    }
    let desc = format!(
        "Add message {} from {from} to {to} in {}",
        spec.name.as_deref().unwrap_or(""),
        p.describe(owner)
    );
    Ok(mk_plan(
        p,
        edits,
        norm(&desc),
        &[owner],
        vec![create_of(p, owner, "message", spec.name.as_deref())],
        Vec::new(),
    ))
}

// ------------------------------------------------------------------------------ delete

/// The statements that connect `el` to other nodes: they are deleted with it.
pub(crate) fn dependents_of(p: &Project, el: Eid) -> Vec<Eid> {
    let Some(owner) = p.ws.owner(el) else {
        return Vec::new();
    };
    let n = N::El(el);
    let a = analyze(p, owner);
    let mut out: Vec<Eid> = Vec::new();
    for s in &a.successions {
        if !s.implied && (s.source == n || s.target == n) {
            out.extend(s.statement.el());
        }
    }
    for t in &a.transitions {
        if t.source == n || t.target == n {
            out.push(t.statement);
        }
    }
    for f in &a.flows {
        if f.source == Some(n) || f.target == Some(n) {
            out.push(f.statement);
        }
    }
    let e = p.el(el);
    if eff_kind(e) == "message" {
        if let Some(name) = &e.name {
            for m in members_of(p, owner).into_iter() {
                let me = p.el(m);
                if is_succession_stmt(me) && me.ends.iter().any(|x| x.trim() == name) {
                    out.push(m);
                }
            }
        }
    }
    let mut seen = HashSet::new();
    out.into_iter()
        .filter(|d| seen.insert(*d))
        .filter(|d| *d != el)
        .collect()
}

fn is_node_kind(p: &Project, e: Eid) -> bool {
    let n = N::El(e);
    is_action_node(p, n)
        || is_state_node(p, n)
        || is_control_node(p, n)
        || eff_kind(p.el(e)) == "message"
}

/// What `plan_delete_behavior` removes besides the element itself, for the confirmation text.
pub(super) fn describe_dependents(p: &Project, el: Eid) -> Vec<String> {
    if !is_node_kind(p, el) {
        return Vec::new();
    }
    dependents_of(p, el)
        .into_iter()
        .map(|d| {
            let text = p
                .doc_of(d)
                .map(|doc| {
                    let s = p.el(d).span;
                    norm(&doc.text[s.start..s.end])
                })
                .unwrap_or_else(|| p.el(d).kind.clone());
            if text.chars().count() > 70 {
                format!("{}...", text.chars().take(67).collect::<String>())
            } else {
                text
            }
        })
        .collect()
}

/// A statement written `then x ...;` right after a node: its offset in the document of `doc_of`.
struct Follower {
    doc: Eid,
    start: usize,
    real: Option<Eid>,
}

fn last_code_before(p: &Project, e: Eid, off: usize) -> Option<(&str, usize, usize)> {
    let doc = p.doc_of(e)?;
    doc.toks
        .iter()
        .rfind(|k| is_code(k) && k.end <= off)
        .map(|k| (k.text(&doc.text), k.start, k.end))
}

/// The `then` that binds the statement at `off` to the one before it (a visibility keyword may stand
/// between them): its start and end.
fn then_before(p: &Project, e: Eid, off: usize) -> Option<(usize, usize)> {
    let mut at = last_code_before(p, e, off)?;
    if matches!(at.0, "public" | "private" | "protected") {
        at = last_code_before(p, e, at.1)?;
    }
    (at.0 == "then").then_some((at.1, at.2))
}

/// The statements after `el` whose leading `then` bound them to `el` and would bind to the node
/// before it once `el` is gone.
fn then_followers(p: &Project, el: Eid) -> Vec<Follower> {
    let Some(owner) = p.ws.owner(el) else {
        return Vec::new();
    };
    if !is_node_kind(p, el) {
        return Vec::new();
    }
    if eff_kind(p.el(el)) != "message" {
        return analyze(p, owner)
            .successions
            .iter()
            .filter(|s| s.implied && s.source == N::El(el) && s.statement != N::El(el))
            .map(|s| Follower {
                doc: el,
                start: range_of(p, s.statement).0,
                real: s.statement.el(),
            })
            .collect();
    }
    let mut ms: Vec<Eid> = members_of(p, owner).into_iter().collect();
    ms.sort_by_key(|&m| p.el(m).span.start);
    let Some(at) = ms.iter().position(|&m| m == el) else {
        return Vec::new();
    };
    let Some(&next) = ms.get(at + 1) else {
        return Vec::new();
    };
    if eff_kind(p.el(next)) != "message" {
        return Vec::new();
    }
    let has_then = |m: Eid| then_before(p, m, p.el(m).span.start).is_some();
    if !has_then(next) {
        return Vec::new();
    }
    let prev_member = at.checked_sub(1).map(|i| ms[i]);
    if prev_member.is_some_and(|pm| eff_kind(p.el(pm)) == "message") && has_then(el) {
        return Vec::new();
    }
    vec![Follower {
        doc: el,
        start: p.el(next).span.start,
        real: Some(next),
    }]
}

fn within(p: &Project, mut e: Eid, root: Eid) -> bool {
    loop {
        if e == root {
            return true;
        }
        match p.ws.owner(e) {
            Some(o) => e = o,
            None => return false,
        }
    }
}

struct RefsImports {
    count: usize,
    /// `(uri, offset)` of the first 50 remaining references.
    locations: Vec<(String, usize)>,
    unjudged: usize,
    imports: Vec<Eid>,
}

/// Import statements outside `el` that import it or something it owns, and the references that remain after deleting it.
fn refs_and_imports(p: &Project, el: Eid) -> RefsImports {
    let mut out = RefsImports {
        count: 0,
        locations: Vec::new(),
        unjudged: 0,
        imports: Vec::new(),
    };
    let mut targets = Vec::new();
    let mut stack = vec![el];
    while let Some(e) = stack.pop() {
        if p.el(e).name.is_some() {
            targets.push(e);
        }
        stack.extend(
            members_of(p, e)
                .into_iter()
                .collect::<Vec<_>>()
                .into_iter()
                .rev(),
        );
    }
    if targets.is_empty() {
        return out;
    }
    let scan = scan_references(p, &targets, true);
    let holder_of = |r: &super::refscan::Replacement| r.holder;
    let mut import_set: Vec<Eid> = Vec::new();
    for r in &scan.replacements {
        let h = holder_of(r);
        if p.el(h).kind == "import" && !within(p, h, el) && !import_set.contains(&h) {
            import_set.push(h);
        }
    }
    let still_resolves = |imp: Eid| {
        let Some(t) = p.el(imp).import_info.as_ref().map(|i| i.target.clone()) else {
            return false;
        };
        targets.iter().any(|&x| {
            let Some(qn) = &p.el(x).qualified_name else {
                return false;
            };
            (*qn == t || qn.ends_with(&format!("::{t}")))
                && p.ws
                    .with_qualified_name(qn)
                    .into_iter()
                    .any(|o| !within(p, o, el))
        })
    };
    out.imports = import_set
        .iter()
        .copied()
        .filter(|&i| !still_resolves(i))
        .collect();
    let mut seen = HashSet::new();
    let mut outside = Vec::new();
    // References from a `then s;` after an `entry` are not judged by the TypeScript planner (no element there).
    let mut extra_unjudged: HashSet<(usize, usize)> = HashSet::new();
    for r in &scan.replacements {
        let h = holder_of(r);
        if within(p, h, el) || import_set.contains(&h) {
            continue;
        }
        if is_absorbed(p, h) {
            extra_unjudged.insert((r.doc, r.tok.start));
            continue;
        }
        if !seen.insert(r.run_start) {
            continue;
        }
        outside.push(r);
    }
    out.count = outside.len();
    out.locations = outside
        .iter()
        .take(50)
        .map(|r| (p.docs[r.doc].uri.clone(), r.tok.start))
        .collect();
    let (uri, s, e) = {
        let d = p.doc_of(el).map(|d| d.uri.clone()).unwrap_or_default();
        let sp = p.el(el).span;
        (d, sp.start, sp.end)
    };
    out.unjudged = scan
        .unjudged
        .iter()
        .filter(|(u, off)| !(*u == uri && *off >= s && *off < e))
        .count()
        + extra_unjudged.len();
    out
}

/// Delete a node (or message) and, in the same plan, the successions, transitions, flows and
/// message orderings that reference it.
pub(super) fn plan_delete_behavior(p: &Project, el: Eid) -> PlanResult {
    p.check_element(el)?;
    let deps = if is_node_kind(p, el) {
        dependents_of(p, el)
    } else {
        Vec::new()
    };
    let mut targets = vec![el];
    targets.extend(deps.iter().copied());
    let mut raw: Vec<TextEdit> = Vec::new();
    for &t in &targets {
        let Some(doc) = p.doc_of(t) else {
            return refuse("The element is not loaded in the model, so it cannot be edited.");
        };
        let mut edit = delete_edit(doc, t.el as usize)?;
        let ts = p.el(t).span.start;
        if t == el {
            if let Some((s, _)) = then_before(p, t, ts) {
                edit.start = edit.start.min(s);
            }
        }
        raw.push(edit);
    }
    // A statement written `then x ...;` right after the deleted node would silently bind to the node before it: drop its `then`.
    for f in then_followers(p, el) {
        if f.real.is_some_and(|r| targets.contains(&r)) {
            continue;
        }
        let Some(doc) = p.doc_of(f.doc) else { continue };
        let Some((s, e0)) = then_before(p, f.doc, f.start) else {
            continue;
        };
        let mut end = e0;
        while matches!(doc.text.as_bytes().get(end), Some(b' ' | b'\t')) {
            end += 1;
        }
        raw.push(TextEdit {
            uri: doc.uri.clone(),
            start: s,
            end,
            new_text: String::new(),
        });
    }
    let ri = refs_and_imports(p, el);
    for &imp in &ri.imports {
        if p.ws.is_library(imp) || targets.contains(&imp) {
            continue;
        }
        if let Some(d) = p.doc_of(imp) {
            if let Ok(e) = delete_edit(d, imp.el as usize) {
                raw.push(e);
            }
        }
    }
    raw.sort_by(|a, b| (a.uri.as_str(), a.start).cmp(&(b.uri.as_str(), b.start)));
    let mut edits: Vec<TextEdit> = Vec::new();
    for e in raw {
        match edits.last_mut() {
            Some(last) if last.uri == e.uri && e.start <= last.end => {
                last.end = last.end.max(e.end)
            }
            _ => edits.push(e),
        }
    }
    p.validate(&edits)?;
    let description = if deps.is_empty() {
        format!("Delete {}", p.describe(el))
    } else {
        format!(
            "Delete {} and {} statement{} that connected it",
            p.describe(el),
            deps.len(),
            if deps.len() == 1 { "" } else { "s" }
        )
    };
    let mut remaining = None;
    if ri.count > 0 || ri.unjudged > 0 {
        let gone: Vec<(String, usize, usize)> = deps
            .iter()
            .filter_map(|&d| {
                p.doc_of(d)
                    .map(|doc| (doc.uri.clone(), p.el(d).span.start, p.el(d).span.end))
            })
            .collect();
        let kept = ri
            .locations
            .iter()
            .filter(|(u, off)| {
                !gone
                    .iter()
                    .any(|(gu, s, e)| u == gu && *off >= *s && *off <= *e)
            })
            .count();
        let count = ri.count.saturating_sub(ri.locations.len() - kept);
        if count > 0 || ri.unjudged > 0 {
            let locations = ri
                .locations
                .iter()
                .filter(|(u, off)| {
                    !gone
                        .iter()
                        .any(|(gu, s, e)| u == gu && *off >= *s && *off <= *e)
                })
                .filter_map(|(u, off)| {
                    let d = p.docs.iter().find(|d| &d.uri == u)?;
                    let (line, column) = super::delete_impact::position(&d.text, *off);
                    Some(super::delete_impact::Location {
                        uri: u.clone(),
                        line,
                        column,
                    })
                })
                .collect();
            remaining = Some(Remaining {
                count,
                unjudged: ri.unjudged,
                locations,
            });
        }
    }
    let mut affected = Vec::new();
    let mut sidecar = Vec::new();
    let mut roots: Vec<Eid> = targets.clone();
    roots.extend(
        ri.imports
            .iter()
            .copied()
            .filter(|i| !targets.contains(i) && !p.ws.is_library(*i)),
    );
    for r in roots {
        let mut stack = vec![r];
        while let Some(e) = stack.pop() {
            if let Some(id) = p.id_of(e) {
                if !affected.iter().any(|a: &String| a == id) {
                    affected.push(id.to_string());
                    sidecar.push(SidecarChange::Remove { id: id.to_string() });
                }
            }
            stack.extend(
                members_of(p, e)
                    .into_iter()
                    .collect::<Vec<_>>()
                    .into_iter()
                    .rev(),
            );
        }
    }
    Ok(Plan {
        edits,
        description,
        affected_ids: affected,
        sidecar,
        remaining_references: remaining,
        reads: p.docs.iter().map(|d| d.uri.clone()).collect(),
        ..Plan::default()
    })
}

// ------------------------------------------------------------------------------ start and done nodes

fn is_guarded_branch(p: &Project, e: Eid) -> bool {
    let x = p.el(e);
    if !(is_succession_stmt(x) || matches!(x.kind.as_str(), "first" | "then")) {
        return false;
    }
    let t = &doc_text(p, e)[x.span.start..x.span.end];
    t.trim_start().strip_prefix("if").is_some_and(|r| {
        !r.chars()
            .next()
            .is_some_and(|c| c.is_ascii_alphanumeric() || c == '_')
    })
}

/// Try each position, reading the result back with `check` (a node of `kind` must exist).
#[allow(clippy::too_many_arguments)]
fn node_at(
    p: &Project,
    owner: Eid,
    decls: &[String],
    positions: &[Pos],
    node_kind: &str,
    what: &str,
    description: String,
    sidecar_kind: &str,
) -> PlanResult {
    let mut first: Option<Refused> = None;
    for &pos in positions {
        let ins = insert_pos(p, owner, decls, pos)?;
        if let Err(e) = checked(p, owner, &ins) {
            first.get_or_insert(e);
            continue;
        }
        let read = after(p, owner, &ins).is_some_and(|(sp, so)| {
            analyze(&sp, so)
                .nodes
                .iter()
                .any(|&n| kind(&sp, n) == node_kind)
        });
        if read {
            return Ok(mk_plan(
                p,
                ins,
                description,
                &[owner],
                vec![create_of(p, owner, sidecar_kind, None)],
                Vec::new(),
            ));
        }
        first.get_or_insert(Refused {
            refused: format!(
                "The {node_kind} {what} would not be read back as written; nothing was changed."
            ),
        });
    }
    Err(first.unwrap_or_else(|| Refused {
        refused: "Nothing to insert.".into(),
    }))
}

/// The start or done node of an action written on its own (design D113): `first start;` first in the
/// body, `then done;` last. Each exists once in an action.
pub(super) fn plan_add_pseudo_node(
    p: &Project,
    owner: Eid,
    node_kind: &str,
    target: Option<Eid>,
) -> PlanResult {
    p.check_element(owner)?;
    if !matches!(node_kind, "start" | "done") {
        return refuse("The kind must be start or done.");
    }
    let oe = p.el(owner);
    if is_state_kind(&oe.kind) {
        return plan_add_state_pseudo(p, owner, node_kind, target);
    }
    if oe.kind != "action" && oe.kind != "action def" {
        return refuse(format!(
            "A {node_kind} node belongs in an action, an action definition or a state, not in {}.",
            p.describe(owner)
        ));
    }
    if analyze(p, owner)
        .nodes
        .iter()
        .any(|&n| kind(p, n) == node_kind)
    {
        return refuse(format!(
            "{} already has a {node_kind} node.",
            p.describe(owner)
        ));
    }
    let members: Vec<Eid> = members_of(p, owner).into_iter().collect();
    if node_kind == "done"
        && !members.iter().any(|&m| {
            is_action_node(p, N::El(m)) || is_control_node(p, N::El(m)) || p.el(m).kind == "first"
        })
    {
        return refuse(format!(
            "{} has no node for done to follow; add an action or the start node first.",
            p.describe(owner)
        ));
    }
    let decl = if node_kind == "start" {
        "first start;"
    } else {
        "then done;"
    };
    let last_node = members
        .iter()
        .rev()
        .find(|&&m| is_action_node(p, N::El(m)) || is_control_node(p, N::El(m)))
        .copied();
    let last = members.last().copied();
    if let Some(l) = last.filter(|_| node_kind == "done") {
        if is_guarded_branch(p, l) {
            return refuse(format!("The last statement of {} is a guarded branch (`{}`), so `then done;` after it would be an unguarded succession from the decision. Add the succession to done explicitly (kind succession, source the node that ends the flow, target done) instead.", p.describe(owner), p.el(l).kind));
        }
    }
    let positions: Vec<Pos> = if node_kind == "start" {
        vec![Pos::Start]
    } else {
        match last_node {
            Some(ln) if Some(ln) != last => vec![Pos::End, Pos::After(ln)],
            _ => vec![Pos::End],
        }
    };
    node_at(
        p,
        owner,
        &[decl.to_string()],
        &positions,
        node_kind,
        "node",
        format!("Add the {node_kind} node to {}", p.describe(owner)),
        if node_kind == "start" {
            "first"
        } else {
            "then"
        },
    )
}

/// Whether the action has the node already.
#[allow(dead_code)]
pub(crate) fn has_pseudo_node(p: &Project, owner: Eid, node_kind: &str) -> bool {
    analyze(p, owner)
        .nodes
        .iter()
        .any(|&n| kind(p, n) == node_kind)
}

/// The start and done nodes of a state (D113, D115): start is the entry transition `entry; then s;`,
/// done is `then done;` right after the last state.
fn plan_add_state_pseudo(
    p: &Project,
    owner: Eid,
    node_kind: &str,
    target: Option<Eid>,
) -> PlanResult {
    if analyze(p, owner)
        .nodes
        .iter()
        .any(|&n| kind(p, n) == node_kind)
    {
        return refuse(format!(
            "{} already has a {node_kind} node.",
            p.describe(owner)
        ));
    }
    let members: Vec<Eid> = members_of(p, owner).into_iter().collect();
    let states: Vec<Eid> = members
        .iter()
        .copied()
        .filter(|&m| is_state_node(p, N::El(m)) && p.el(m).name.is_some())
        .collect();
    let desc = format!("Add the {node_kind} state to {}", p.describe(owner));
    if node_kind == "start" {
        let Some(to) = target.or_else(|| states.first().copied()) else {
            return refuse(format!(
                "{} has no state for the start to lead into; add a state first.",
                p.describe(owner)
            ));
        };
        if !states.contains(&to)
            && !(p.ws.owner(to) == Some(owner)
                && is_state_node(p, N::El(to))
                && p.el(to).name.is_some())
        {
            return refuse(format!(
                "{} is not a state of {}, so the start cannot lead into it.",
                p.describe(to),
                p.describe(owner)
            ));
        }
        let then = format!(
            "then {};",
            quote_name(p.el(to).name.as_deref().unwrap_or(""))
        );
        let entry = members.iter().copied().find(|&m| p.el(m).kind == "entry");
        return match entry {
            Some(e) => node_at(
                p,
                owner,
                &[then],
                &[Pos::After(e)],
                node_kind,
                "state",
                desc,
                "then",
            ),
            None => node_at(
                p,
                owner,
                &["entry;".into(), then],
                &[Pos::Start],
                node_kind,
                "state",
                desc,
                "entry",
            ),
        };
    }
    let Some(&last) = states.last() else {
        return refuse(format!(
            "{} has no state for done to follow; add a state first.",
            p.describe(owner)
        ));
    };
    let positions = if members.last().is_some_and(|&m| m != last) {
        vec![Pos::End, Pos::After(last)]
    } else {
        vec![Pos::End]
    };
    node_at(
        p,
        owner,
        &["then done;".into()],
        &positions,
        node_kind,
        "state",
        desc,
        "then",
    )
}

// ------------------------------------------------------------------------------ states: entry, do and exit

/// The entry, do or exit action of a state (not the bare `entry;` that starts the state).
fn state_action_member(p: &Project, state: Eid, k: &str) -> Option<Eid> {
    let text = doc_text(p, state);
    members_of(p, state).into_iter().find(|&m| {
        let e = p.el(m);
        e.kind == k && !starts_with_word_semi(&text[e.span.start..e.span.end], k)
    })
}

/// The bare `entry;` of a state (the start marker), if it has one.
fn bare_entry(p: &Project, state: Eid) -> Option<Eid> {
    let text = doc_text(p, state);
    members_of(p, state).into_iter().find(|&m| {
        let e = p.el(m);
        e.kind == "entry" && starts_with_word_semi(&text[e.span.start..e.span.end], "entry")
    })
}

fn followed_by_then(p: &Project, m: Eid) -> bool {
    then_after(doc_text(p, m), p.el(m).span.end).is_some()
}

/// `action name` for a bare name, the text as typed when it starts with `action` or `perform`.
fn state_action_text(text: &str) -> Option<String> {
    let t = text.trim();
    let t = t.strip_suffix(';').unwrap_or(t).trim();
    if t.is_empty() || part_problem("action", t).is_some() {
        return None;
    }
    let word_start = |w: &str| {
        t.strip_prefix(w).is_some_and(|r| {
            !r.chars()
                .next()
                .is_some_and(|c| c.is_ascii_alphanumeric() || c == '_')
        })
    };
    if word_start("action") || word_start("perform") {
        return Some(t.to_string());
    }
    let plain = t
        .chars()
        .next()
        .is_some_and(|c| c.is_ascii_alphabetic() || c == '_')
        && t.chars().all(|c| c.is_ascii_alphanumeric() || c == '_');
    Some(format!(
        "action {}",
        if plain { t.to_string() } else { quote_name(t) }
    ))
}

const STATE_ACTIONS: [&str; 3] = ["entry", "do", "exit"];

fn state_action_problem(p: &Project, state: Eid, k: &str) -> Option<String> {
    let e = p.el(state);
    if !is_state_kind(&e.kind) || (!e.is_usage && !e.is_definition) {
        return Some(format!(
            "{} is not a state, so it has no entry, do or exit action.",
            p.describe(state)
        ));
    }
    if !STATE_ACTIONS.contains(&k) {
        return Some("The kind must be entry, do or exit.".into());
    }
    None
}

fn norm_action(s: &str) -> String {
    let n = norm(s);
    n.strip_prefix("action ").map_or(n.clone(), String::from)
}

fn action_read(sp: &Project, so: Eid, k: &str, body: &str) -> bool {
    state_actions(sp, so)
        .iter()
        .any(|(ak, text)| ak == k && norm_action(text) == norm_action(body))
}

/// `entry action a;`, `do action a;` or `exit action a;` in a state (D115): once of each kind.
pub(super) fn plan_add_state_action(p: &Project, state: Eid, k: &str, text: &str) -> PlanResult {
    p.check_element(state)?;
    if let Some(bad) = state_action_problem(p, state, k) {
        return refuse(bad);
    }
    let Some(body) = state_action_text(text) else {
        return refuse(format!(
            "Give the {k} action as a name or as `action name`, on one line, without ';' or braces."
        ));
    };
    if state_action_member(p, state, k).is_some() {
        return refuse(format!(
            "{} already has a {k} action; edit or remove it.",
            p.describe(state)
        ));
    }
    let decl = format!("{k} {body};");
    let desc = format!("Add the {k} action to {}", p.describe(state));
    let bare = if k == "entry" {
        bare_entry(p, state)
    } else {
        None
    };
    if let Some(b) = bare {
        let doc = p.doc_of(state).expect("loaded");
        let be = p.el(b);
        let edits = vec![TextEdit {
            uri: doc.uri.clone(),
            start: be.span.start,
            end: be.span.end,
            new_text: decl,
        }];
        checked(p, state, &edits)?;
        let keeps_start = |sp: &Project, so: Eid| {
            !followed_by_then(p, b)
                || analyze(sp, so)
                    .nodes
                    .iter()
                    .any(|&n| kind(sp, n) == "start")
        };
        let ok = after(p, state, &edits).is_some_and(|(sp, so)| {
            keeps_start(&sp, so)
                && state_actions(&sp, so).iter().any(|(ak, _)| ak == "entry")
                && members_of(&sp, so)
                    .into_iter()
                    .filter(|&m| sp.el(m).kind == "entry")
                    .count()
                    == 1
        });
        if !ok {
            return refuse(
                "The entry action would not be read back as written; nothing was changed.",
            );
        }
        return Ok(mk_plan(p, edits, desc, &[state], Vec::new(), Vec::new()));
    }
    let mut existing: Vec<Eid> = STATE_ACTIONS
        .iter()
        .filter_map(|k| state_action_member(p, state, k))
        .collect();
    existing.sort_by_key(|&m| std::cmp::Reverse(p.el(m).span.end));
    let positions = match existing.first() {
        Some(&e) => vec![Pos::After(e), Pos::Start],
        None => vec![Pos::Start],
    };
    let mut first: Option<Refused> = None;
    for pos in positions {
        let ins = insert_pos(p, state, std::slice::from_ref(&decl), pos)?;
        if let Err(e) = checked(p, state, &ins) {
            first.get_or_insert(e);
            continue;
        }
        if after(p, state, &ins).is_some_and(|(sp, so)| action_read(&sp, so, k, &body)) {
            return Ok(mk_plan(
                p,
                ins,
                desc,
                &[state],
                vec![create_of(p, state, k, None)],
                Vec::new(),
            ));
        }
        first.get_or_insert(Refused {
            refused: format!(
                "The {k} action would not be read back as written; nothing was changed."
            ),
        });
    }
    Err(first.unwrap_or_else(|| Refused {
        refused: "Nothing to insert.".into(),
    }))
}

/// Replace the entry, do or exit action of a state with `text`; an action with a body is refused.
pub(super) fn plan_set_state_action(p: &Project, state: Eid, k: &str, text: &str) -> PlanResult {
    let doc = p.check_element(state)?;
    if let Some(bad) = state_action_problem(p, state, k) {
        return refuse(bad);
    }
    let Some(member) = state_action_member(p, state, k) else {
        return refuse(format!(
            "{} has no {k} action to change.",
            p.describe(state)
        ));
    };
    let Some(body) = state_action_text(text) else {
        return refuse(format!(
            "Give the {k} action as a name or as `action name`, on one line, without ';' or braces."
        ));
    };
    let me = p.el(member);
    let old = &doc.text[me.span.start..me.span.end];
    if me.body_span.is_some() || !old.trim_end().ends_with(';') {
        return refuse(format!(
            "The {k} action of {} has a body; edit the text.",
            p.describe(state)
        ));
    }
    let edits = vec![TextEdit {
        uri: doc.uri.clone(),
        start: me.span.start,
        end: me.span.end,
        new_text: format!("{k} {body};"),
    }];
    checked(p, state, &edits)?;
    let ok = after(p, state, &edits).is_some_and(|(sp, so)| action_read(&sp, so, k, &body));
    if !ok {
        return refuse(format!(
            "The {k} action would not be read back as written; nothing was changed."
        ));
    }
    Ok(mk_plan(
        p,
        edits,
        format!("Change the {k} action of {}", p.describe(state)),
        &[state],
        Vec::new(),
        Vec::new(),
    ))
}

/// Remove the entry, do or exit action of a state.
pub(super) fn plan_remove_state_action(p: &Project, state: Eid, k: &str) -> PlanResult {
    let doc = p.check_element(state)?;
    if let Some(bad) = state_action_problem(p, state, k) {
        return refuse(bad);
    }
    let Some(member) = state_action_member(p, state, k) else {
        return refuse(format!(
            "{} has no {k} action to remove.",
            p.describe(state)
        ));
    };
    if k == "entry" && followed_by_then(p, member) {
        let me = p.el(member);
        let edits = vec![TextEdit {
            uri: doc.uri.clone(),
            start: me.span.start,
            end: me.span.end,
            new_text: "entry;".into(),
        }];
        checked(p, state, &edits)?;
        let ok = after(p, state, &edits).is_some_and(|(sp, so)| {
            analyze(&sp, so)
                .nodes
                .iter()
                .any(|&n| kind(&sp, n) == "start")
                && state_actions(&sp, so).iter().all(|(ak, _)| ak != "entry")
        });
        if !ok {
            return refuse(
                "Removing the entry action would not be read back as written; nothing was changed.",
            );
        }
        return Ok(mk_plan(
            p,
            edits,
            format!("Remove the entry action of {}", p.describe(state)),
            &[state],
            Vec::new(),
            Vec::new(),
        ));
    }
    let mut plan = plan_delete(p, member)?;
    plan.description = format!("Remove the {k} action of {}", p.describe(state));
    Ok(plan)
}

/// The entry, do or exit action text of a state, or None.
#[allow(dead_code)]
pub(crate) fn state_action_text_of(p: &Project, state: Eid, k: &str) -> Option<String> {
    state_action_of(p, state, k)
}

// ------------------------------------------------------------------------------ connecting from the diagram

/// The next free name of the kind in `owner` (`fork1`, `action2`), counting inherited members.
#[allow(dead_code)]
pub(crate) fn free_node_name(p: &Project, owner: Eid, k: &str) -> String {
    let r = Resolver::new(&p.ws);
    let mut taken: HashSet<String> = HashSet::new();
    for m in members_of(p, owner)
        .into_iter()
        .chain(r.inherited_members(owner).into_iter().map(|i| i.member))
    {
        taken.extend(p.el(m).name.clone());
        taken.extend(p.el(m).short_name.clone());
    }
    let mut n = 1;
    while taken.contains(&format!("{k}{n}")) {
        n += 1;
    }
    format!("{k}{n}")
}

/// A new node and the line from `source` to it, written together: `fork fork1;` and
/// `first a then fork1;` (or `state state1;` and `transition first a then state1;`), after the source.
pub(super) fn plan_add_connected_node(
    p: &Project,
    owner: Eid,
    source: N,
    node_kind: &str,
    relation: &str,
    name: &str,
) -> PlanResult {
    p.check_element(owner)?;
    let allowed: &[&str] = match relation {
        "succession" => &["action", "fork", "join", "decide", "merge", "done"],
        "transition" => &["state"],
        _ => return refuse(format!("A {node_kind} cannot end a {relation}.")),
    };
    if !allowed.contains(&node_kind) {
        return refuse(format!("A {node_kind} cannot end a {relation}."));
    }
    if let Some(s) = end_problem(p, owner, source, "source", relation) {
        return refuse(s);
    }
    if relation == "transition" && !(is_state_node(p, source) || kind(p, source) == "start") {
        return refuse(format!(
            "{} is not a state, so a transition cannot start there.",
            describe_n(p, source)
        ));
    }
    if relation == "succession" && kind(p, source) == "done" {
        return refuse("Nothing can follow the done node.");
    }
    // `done` is the one final node of the action: no node is declared, the succession ends at it.
    let is_done = node_kind == "done";
    if !is_done
        && members_of(p, owner).into_iter().any(|m| {
            p.el(m).name.as_deref() == Some(name) || p.el(m).short_name.as_deref() == Some(name)
        })
    {
        return refuse(format!(
            "{} already has a member named '{name}'.",
            p.describe(owner)
        ));
    }
    let nm = name_ends(p, &[source])?;
    let a = node_name(
        p,
        source,
        "source",
        Some(owner),
        naming_of(&nm, source).map(|n| n.name.as_str()),
    )?;
    let named = named_nodes(p, &nm);
    let ks = key_with(p, &nm, source);
    let qn = if is_done {
        "done".to_string()
    } else {
        quote_name(name)
    };
    let mut decls = vec![if relation == "succession" {
        format!("first {a} then {qn};")
    } else {
        transition_text(&a, &qn, &TParts::default(), None)
    }];
    if !is_done {
        decls.insert(0, format!("{node_kind} {qn};"));
    }
    let anchor = match source.el() {
        Some(e) => N::El(member_of(p, owner, e)),
        None => source,
    };
    let mut first: Option<Refused> = None;
    for pos in positions_after(p, &[anchor]) {
        let r = insert_pos(p, owner, &decls, pos)?;
        let mut edits = nm_edits(&nm);
        edits.extend(r);
        if let Err(e) = checked(p, owner, &edits) {
            first.get_or_insert(e);
            continue;
        }
        let found = after(p, owner, &edits).is_some_and(|(sp, so)| {
            let an = analyze(&sp, so);
            let tname = |n: N| {
                if is_done {
                    kind(&sp, n) == "done"
                } else {
                    name_of(&sp, n).is_some_and(|x| x == name || x == qn)
                }
            };
            if relation == "succession" {
                an.successions
                    .iter()
                    .any(|s| !s.implied && node_key(&sp, s.source) == ks && tname(s.target))
            } else {
                an.transitions
                    .iter()
                    .any(|t| node_key(&sp, t.source) == ks && tname(t.target))
            }
        });
        if found {
            let mut aff = vec![owner];
            aff.extend(el_of(&[source]));
            return Ok(mk_plan(
                p,
                edits,
                if is_done {
                    format!("Add done and a {relation} to it in {}", p.describe(owner))
                } else {
                    format!(
                        "Add {node_kind} {name} and a {relation} to it in {}",
                        p.describe(owner)
                    )
                },
                &aff,
                if is_done {
                    vec![create_of(p, owner, relation, None)]
                } else {
                    vec![
                        create_of(p, owner, node_kind, Some(name)),
                        create_of(p, owner, relation, None),
                    ]
                },
                named,
            ));
        }
        first.get_or_insert(Refused {
            refused: format!(
                "The new {relation} would not be read back as written; nothing was changed."
            ),
        });
    }
    Err(first.unwrap_or_else(|| Refused {
        refused: "Nothing to insert.".into(),
    }))
}

/// The text between the keyword `kw` and the next stop (a section keyword at depth zero, or the end
/// of the statement), as offsets.
fn end_span(p: &Project, el: Eid, kw: &str, stops: &[&str]) -> Option<(usize, usize)> {
    let doc = p.doc_of(el)?;
    let e = p.el(el);
    let text = doc.text.as_str();
    let from = e.span.start;
    let to = e.body_span.map_or(e.span.end, |b| b.start);
    let toks: Vec<_> = doc
        .toks
        .iter()
        .filter(|t| t.start >= from && t.end <= to && is_code(t))
        .collect();
    let mut depths = Vec::new();
    let mut d = 0i32;
    for t in &toks {
        let tx = t.text(text);
        if matches!(tx, ")" | "]" | "}") {
            d -= 1;
        }
        depths.push(d);
        if matches!(tx, "(" | "[" | "{") {
            d += 1;
        }
    }
    let joiner = kw == "then" || kw == "to";
    let at = |w: &str| -> Vec<usize> {
        (0..toks.len())
            .filter(|&k| toks[k].text(text) == w && depths[k] == 0)
            .collect()
    };
    let hits = at(kw);
    let i = if joiner { hits.last() } else { hits.first() }.copied()?;
    let partner = match kw {
        "first" => "then",
        "from" => "to",
        _ => "\0",
    };
    let last_join = at(partner).into_iter().max().map_or(-1, |x| x as isize);
    let mut last = i;
    for j in i + 1..toks.len() {
        let t = toks[j].text(text);
        if depths[j] == 0
            && (t == ";"
                || j as isize == last_join
                || (stops.contains(&t) && !(t == "then" || t == "to")))
        {
            break;
        }
        last = j;
    }
    (last != i).then(|| (toks[i].end, toks[last].end))
}

/// One end of a succession, transition or item flow moved to `node`: only the text of that end is
/// replaced, so the guard, trigger, effect, name and item type stay as written.
pub(super) fn plan_reconnect(p: &Project, statement: Eid, end: &str, node: N) -> PlanResult {
    let doc = p.check_element(statement)?;
    let Some(owner) = p.ws.owner(statement) else {
        return refuse("This line has no owner, so it cannot be changed.");
    };
    if !matches!(end, "source" | "target") {
        return refuse("The end must be source or target.");
    }
    let src_end = end == "source";
    let an = analyze(p, owner);
    let st = N::El(statement);
    let succ = an
        .successions
        .iter()
        .find(|x| x.statement == st && !x.implied);
    let tr = an.transitions.iter().find(|x| x.statement == statement);
    let fl = an.flows.iter().find(|x| x.statement == statement);
    if succ.is_none() && tr.is_none() && fl.is_none() {
        return refuse("This line is written as part of another declaration, or is not a succession, transition or flow, so its ends cannot be moved here; edit the text.");
    }
    let what = if succ.is_some() {
        "succession"
    } else if tr.is_some() {
        "transition"
    } else {
        "flow"
    };
    let (cur_source, cur_target): (Option<N>, Option<N>) = match (succ, tr, fl) {
        (Some(s), _, _) => (Some(s.source), Some(s.target)),
        (_, Some(t), _) => (Some(t.source), Some(t.target)),
        (_, _, Some(f)) => (f.source, f.target),
        _ => unreachable!(),
    };
    let role = end;
    if what == "flow" {
        if node.is_synthetic() || is_control_node(p, node) {
            return refuse(format!(
                "Flows connect features, not control nodes: an item flow cannot end at a {} node.",
                kind(p, node)
            ));
        }
    } else {
        if let Some(pr) = end_problem(p, owner, node, role, what) {
            return refuse(pr);
        }
        let k = kind(p, node);
        if what == "succession" && !src_end && k == "start" {
            return refuse("Nothing can lead to the start node.");
        }
        if what == "succession" && src_end && k == "done" {
            return refuse("Nothing can follow the done node.");
        }
        if what == "transition" && src_end && !(is_state_node(p, node) || k == "start") {
            return refuse(format!(
                "{} is not a state, so a transition cannot start there.",
                describe_n(p, node)
            ));
        }
        if what == "transition" && !src_end && !(is_state_node(p, node) || k == "done") {
            return refuse(format!(
                "{} is not a state, so a transition cannot end there.",
                describe_n(p, node)
            ));
        }
    }
    let new_source = if src_end { Some(node) } else { cur_source };
    let new_target = if src_end { cur_target } else { Some(node) };
    if what == "succession" && new_source == new_target {
        return refuse("A succession needs two different nodes.");
    }
    if (if src_end { cur_source } else { cur_target }) == Some(node) {
        return refuse("Nothing to change: the line already ends there.");
    }
    let nm = name_ends(p, &[node])?;
    let name = node_name(
        p,
        node,
        role,
        Some(owner),
        naming_of(&nm, node).map(|n| n.name.as_str()),
    )?;
    let named = named_nodes(p, &nm);
    let guard: Option<&str> = succ
        .and_then(|s| s.guard.as_deref())
        .or(tr.and_then(|t| t.guard.as_deref()));
    let label = |n: Option<N>| {
        n.map_or(String::new(), |n| match name_of(p, n) {
            Some(x) => quote_name(x),
            None => kind(p, n).to_string(),
        })
    };
    if let Some(sc) = succ {
        if an.successions.iter().any(|s| {
            !std::ptr::eq(s, sc)
                && Some(s.source) == new_source
                && Some(s.target) == new_target
                && same(s.guard.as_deref(), guard)
        }) {
            return refuse(format!(
                "There is already a succession from {} to {} in {}.",
                label(new_source),
                label(new_target),
                p.describe(owner)
            ));
        }
    }
    if let Some(t0) = tr {
        if an.transitions.iter().any(|t| {
            !std::ptr::eq(t, t0)
                && Some(t.source) == new_source
                && Some(t.target) == new_target
                && same_s(&t.trigger, &t0.trigger)
                && same_s(&t.guard, &t0.guard)
                && same_s(&t.effect, &t0.effect)
        }) {
            return refuse(format!("There is already a transition from {} to {} with the same trigger, guard and effect in {}.", label(new_source), label(new_target), p.describe(owner)));
        }
    }
    let kw = if what == "flow" {
        if src_end {
            "from"
        } else {
            "to"
        }
    } else if src_end {
        "first"
    } else {
        "then"
    };
    let stops: &[&str] = if !src_end {
        &[]
    } else if what == "flow" {
        &["to", "of", "from"]
    } else {
        &["accept", "if", "do", "then", "else", "first"]
    };
    let Some((s0, e0)) = end_span(p, statement, kw, stops) else {
        return refuse(format!("This {what} is written in a form whose {end} cannot be rewritten here (it has no '{kw}' part); edit the text."));
    };
    let mut edits = nm_edits(&nm);
    edits.push(TextEdit {
        uri: doc.uri.clone(),
        start: s0,
        end: e0,
        new_text: format!(" {name}"),
    });
    checked(p, owner, &edits)?;
    let key_node = key_with(p, &nm, node);
    let key_of = |n: Option<N>| -> Option<String> {
        n.map(|n| {
            if n == node {
                key_node.clone()
            } else {
                node_key(p, n)
            }
        })
    };
    let (ksrc, ktgt) = (key_of(new_source), key_of(new_target));
    let ok = after(p, owner, &edits).is_some_and(|(sp, so)| {
        let a2 = analyze(&sp, so);
        let ends = |s: N, t: N| {
            ksrc.as_deref() == Some(node_key(&sp, s).as_str())
                && ktgt.as_deref() == Some(node_key(&sp, t).as_str())
        };
        match what {
            "succession" => a2
                .successions
                .iter()
                .any(|s| !s.implied && ends(s.source, s.target) && same(s.guard.as_deref(), guard)),
            "transition" => {
                let t0 = tr.expect("transition");
                a2.transitions.iter().any(|t| {
                    ends(t.source, t.target)
                        && same_s(&t.trigger, &t0.trigger)
                        && same_s(&t.guard, &t0.guard)
                        && same_s(&t.effect, &t0.effect)
                })
            }
            _ => {
                let f0 = fl.expect("flow");
                a2.flows.iter().any(|f| {
                    f.source.zip(f.target).is_some_and(|(s, t)| ends(s, t))
                        && (f0.item.is_none() || f.item == f0.item)
                })
            }
        }
    });
    if !ok {
        return refuse(format!(
            "The {what} would not be read back with its {end} moved; nothing was changed."
        ));
    }
    let mut aff = vec![statement];
    aff.extend(el_of(&[node]));
    Ok(mk_plan(
        p,
        edits,
        format!(
            "Move the {end} of the {what} to {name} in {}",
            p.describe(owner)
        ),
        &aff,
        Vec::new(),
        named,
    ))
}
