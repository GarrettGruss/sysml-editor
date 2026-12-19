//! What deleting an element changes, before it is done (port of `src/edit/delete-impact.ts`,
//! design D109). Read-only: nothing is planned or applied.

use super::decl::{declaration_tokens, find_runs};
use super::refscan::scan_references;
use super::Project;
use crate::model::names::{split_qualified, unquote_name};
use crate::resolve::Resolver;
use crate::workspace::Eid;
use serde::Serialize;
use std::collections::HashSet;

/// A 0-based position in a document.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct Location {
    pub uri: String,
    pub line: usize,
    pub column: usize,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct DiagramNodes {
    pub uri: String,
    pub count: usize,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DirectImpact {
    /// Qualified names (or kind and text) of the elements it owns, at any depth; they go with it.
    pub owned_members: Vec<String>,
    /// How many elements go with it, counted as the editor's confirmation does: at any depth, documentation,
    /// comments and imports included; 0 when it owns only imports. (`owned_members` is the readable list.)
    pub owned_count: usize,
    /// References elsewhere that will no longer resolve.
    pub dangling_references: usize,
    pub locations: Vec<Location>,
    /// Mentions that could not be judged (inside expressions).
    pub unjudged: usize,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct IndirectImpact {
    /// Diagram files that show the element or something it owns, with the node count.
    pub diagram_nodes: Vec<DiagramNodes>,
    /// Relationship statements outside the element that connect it, as text.
    pub relationships: Vec<String>,
    /// Requirements that stop being satisfied: `Requirement by element`.
    pub satisfied: Vec<String>,
    /// The successions, transitions, flows and message orderings of a behavior node that are deleted with it, as text.
    pub deleted_with: Vec<String>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct DeleteImpactReport {
    pub target: String,
    pub direct: DirectImpact,
    pub indirect: IndirectImpact,
}

/// A loaded diagram file: its URI and the model references of its nodes.
pub struct DiagramRefs {
    pub uri: String,
    pub refs: Vec<String>,
}

fn within(p: &Project, e: Eid, root: Eid) -> bool {
    let mut x = Some(e);
    while let Some(y) = x {
        if y == root {
            return true;
        }
        x = p.ws.owner(y);
    }
    false
}

fn slice(p: &Project, e: Eid) -> String {
    let el = p.el(e);
    let t = p
        .doc_of(e)
        .map(|d| {
            d.text[el.span.start..el.span.end]
                .split_whitespace()
                .collect::<Vec<_>>()
                .join(" ")
        })
        .unwrap_or_else(|| el.kind.clone());
    if t.chars().count() > 70 {
        format!("{}...", t.chars().take(67).collect::<String>())
    } else {
        t
    }
}

fn key(s: &str) -> String {
    split_qualified(s).join("\0")
}

pub(super) fn position(text: &str, off: usize) -> (usize, usize) {
    let before = &text[..off];
    let line = before.matches('\n').count();
    let start = before.rfind('\n').map_or(0, |i| i + 1);
    (line, before[start..].encode_utf16().count())
}

/// References to the element (or what it owns) that stay behind elsewhere, as (count, locations, unjudged).
fn references_after_delete(p: &Project, el: Eid) -> (usize, Vec<Location>, usize) {
    let Some(doc) = p.doc_of(el) else {
        return (0, Vec::new(), 0);
    };
    let mut targets: Vec<Eid> = Vec::new();
    let mut stack = vec![el];
    while let Some(e) = stack.pop() {
        if p.el(e).name.is_some() {
            targets.push(e);
        }
        let kids: Vec<Eid> = p.ws.members(e).collect();
        stack.extend(kids.into_iter().rev());
    }
    if targets.is_empty() {
        return (0, Vec::new(), 0);
    }
    let scan = scan_references(p, &targets, true);
    let mut import_set: Vec<Eid> = Vec::new();
    for r in &scan.replacements {
        if p.el(r.holder).kind == "import"
            && !within(p, r.holder, el)
            && !import_set.contains(&r.holder)
        {
            import_set.push(r.holder);
        }
    }
    let mut seen = HashSet::new();
    let mut count = 0;
    let mut locations = Vec::new();
    for r in &scan.replacements {
        if within(p, r.holder, el) || import_set.contains(&r.holder) {
            continue;
        }
        if seen.insert((r.doc, r.run_start)) {
            count += 1;
            if locations.len() < 50 {
                let d = &p.docs[r.doc];
                let (line, column) = position(&d.text, r.tok.start);
                locations.push(Location {
                    uri: d.uri.clone(),
                    line,
                    column,
                });
            }
        }
    }
    // Redefinitions (`:>> mass`) in a specializing usage name a member inherited from the deleted
    // element or its members: they dangle too, although the scanner resolves them elsewhere.
    let r = Resolver::new(&p.ws);
    for (di, d) in p.docs.iter().enumerate() {
        if d.errors > 0 {
            continue;
        }
        for (i, e) in d.tree.elements.iter().enumerate() {
            let he = p.ws.eid(d.slot, i);
            let Some(owner) = p.ws.owner(he) else {
                continue;
            };
            if e.redefines.is_empty() || within(p, he, el) {
                continue;
            }
            let mut inherited: Option<Vec<Eid>> = None;
            for text in &e.redefines {
                if text.contains("::") || text.contains('.') || text.is_empty() {
                    continue;
                }
                let name = unquote_name(text);
                let supers = inherited.get_or_insert_with(|| {
                    let mut seen_t: HashSet<Eid> = HashSet::from([owner]);
                    let mut queue = vec![owner];
                    let mut out = Vec::new();
                    while let Some(t) = queue.pop() {
                        for s in r.supertypes_of(t) {
                            if seen_t.insert(s) {
                                out.push(s);
                                queue.push(s);
                            }
                        }
                    }
                    out
                });
                let hit = supers.iter().any(|&t| {
                    within(p, t, el)
                        && p.ws.members(t).any(|m| {
                            within(p, m, el) && p.el(m).name.as_deref() == Some(name.as_str())
                        })
                });
                if !hit {
                    continue;
                }
                let toks = declaration_tokens(d, e);
                for run in find_runs(&d.text, &toks, text, false) {
                    if !seen.insert((di, run.toks[0].start)) {
                        continue;
                    }
                    count += 1;
                    if locations.len() < 50 {
                        let (line, column) = position(&d.text, run.toks[0].start);
                        locations.push(Location {
                            uri: d.uri.clone(),
                            line,
                            column,
                        });
                    }
                }
            }
        }
    }
    let ee = p.el(el);
    let unjudged = scan
        .unjudged
        .iter()
        .filter(|(uri, off)| !(*uri == doc.uri && *off >= ee.span.start && *off < ee.span.end))
        .count();
    (count, locations, unjudged)
}

/// The direct effects (owned members that go with it, references that would dangle) and the
/// indirect ones (diagram nodes, relationships, requirements it satisfies) of deleting `el`.
pub(super) fn plan_delete_impact(
    p: &Project,
    el: Eid,
    diagrams: &[DiagramRefs],
) -> DeleteImpactReport {
    let mut owned: Vec<String> = Vec::new();
    fn walk(p: &Project, e: Eid, owned: &mut Vec<String>) {
        for m in p.ws.members(e) {
            let k = p.el(m).kind.as_str();
            if matches!(k, "import" | "doc" | "comment") {
                continue;
            }
            owned.push(
                p.el(m)
                    .qualified_name
                    .clone()
                    .unwrap_or_else(|| format!("{k} `{}`", slice(p, m))),
            );
            walk(p, m, owned);
        }
    }
    walk(p, el, &mut owned);
    fn count_all(p: &Project, e: Eid) -> usize {
        p.ws.members(e).map(|m| 1 + count_all(p, m)).sum()
    }
    let owned_count = if p.ws.members(el).any(|m| p.el(m).kind != "import") {
        count_all(p, el)
    } else {
        0
    };
    let deleted_with = super::behavior::describe_dependents(p, el);
    let (count, locations, unjudged) = references_after_delete(p, el);
    let r = Resolver::new(&p.ws);
    let mut relationships: Vec<String> = Vec::new();
    let mut satisfied: Vec<String> = Vec::new();
    for d in &p.docs {
        for i in 0..d.tree.elements.len() {
            let e = p.ws.eid(d.slot, i);
            let ee = p.el(e);
            if ee.ends.is_empty() || e == el || within(p, e, el) {
                continue;
            }
            let find = |t: &str| {
                r.resolve(t, e)
                    .or_else(|| p.ws.owner(e).and_then(|o| r.resolve(t, o)))
            };
            // `car.engine` names a feature of `car`: resolve the first segment, then each next
            // one through the members (own or inherited via typing).
            let path = |t: &str| -> Vec<Eid> {
                if !t.contains('.') {
                    return find(t).into_iter().collect();
                }
                let mut parts = t.split('.');
                let first = parts.next().unwrap_or_default();
                let mut cur = find(first);
                let mut steps: Vec<Eid> = cur.into_iter().collect();
                for name in parts {
                    let Some(at) = cur else { break };
                    let by_name = |m: &Eid| {
                        let me = p.el(*m);
                        me.name.as_deref() == Some(name) || me.short_name.as_deref() == Some(name)
                    };
                    cur = p.ws.members(at).find(by_name).or_else(|| {
                        r.inherited_members(at)
                            .into_iter()
                            .map(|i| i.member)
                            .find(by_name)
                    });
                    if let Some(c) = cur {
                        steps.push(c);
                    }
                }
                steps
            };
            let hit: Vec<Vec<Eid>> = ee.ends.iter().map(|t| path(t)).collect();
            let touches = |h: &Vec<Eid>| h.iter().any(|&x| within(p, x, el));
            if hit.iter().any(touches) {
                relationships.push(slice(p, e));
                if ee.kind == "satisfy" && ee.ends.len() >= 2 && touches(&hit[1]) {
                    satisfied.push(format!("{} by {}", ee.ends[0], ee.ends[1]));
                }
            }
        }
    }
    for s in &deleted_with {
        if !relationships.contains(s) {
            relationships.push(s.clone());
        }
    }
    let mut diagram_nodes = Vec::new();
    if let Some(qn) = &p.el(el).qualified_name {
        let base = key(qn);
        for d in diagrams {
            let n = d
                .refs
                .iter()
                .filter(|r| {
                    let k = key(r);
                    k == base || k.starts_with(&format!("{base}\0"))
                })
                .count();
            if n > 0 {
                diagram_nodes.push(DiagramNodes {
                    uri: d.uri.clone(),
                    count: n,
                });
            }
        }
    }
    if !p.diagrams.is_empty() {
        let (ids, qn) = p
            .id_of(el)
            .map_or((HashSet::new(), None), |id| p.subtree_ids(id));
        for d in &p.diagrams {
            let n = super::diagrams::count_nodes(d, &ids, qn.as_deref());
            if n > 0 {
                diagram_nodes.push(DiagramNodes {
                    uri: d.uri.clone(),
                    count: n,
                });
            }
        }
    }
    DeleteImpactReport {
        target: p.describe(el),
        direct: DirectImpact {
            owned_members: owned,
            owned_count,
            dangling_references: count,
            locations,
            unjudged,
        },
        indirect: IndirectImpact {
            diagram_nodes,
            relationships,
            satisfied,
            deleted_with,
        },
    }
}

/// The report as lines of text (the confirmation detail, and the tool's `text`).
pub fn format_delete_impact(r: &DeleteImpactReport) -> String {
    fn list(xs: &[String], n: usize) -> String {
        let mut s = xs.iter().take(n).cloned().collect::<Vec<_>>().join(", ");
        if xs.len() > n {
            s.push_str(&format!(", and {} more", xs.len() - n));
        }
        s
    }
    fn plural(n: usize, one: &str, many: &str) -> String {
        if n == 1 { one } else { many }.to_string()
    }
    let d = &r.direct;
    let owned = if d.owned_members.is_empty() {
        "owns nothing".to_string()
    } else {
        format!(
            "deletes {} owned element{} ({})",
            d.owned_members.len(),
            plural(d.owned_members.len(), "", "s"),
            list(&d.owned_members, 5)
        )
    };
    let dangling = if d.dangling_references > 0 {
        format!(
            "{} reference{} elsewhere will no longer resolve",
            d.dangling_references,
            plural(d.dangling_references, "", "s")
        )
    } else {
        "no reference elsewhere will dangle".to_string()
    };
    let unj = if d.unjudged > 0 {
        format!(
            "; {} mention{} could not be checked",
            d.unjudged,
            plural(d.unjudged, "", "s")
        )
    } else {
        String::new()
    };
    let mut out = vec![format!("Direct: {owned}; {dangling}{unj}.")];
    let nodes: usize = r.indirect.diagram_nodes.iter().map(|n| n.count).sum();
    let mut ind: Vec<String> = Vec::new();
    if nodes > 0 {
        let files = r.indirect.diagram_nodes.len();
        ind.push(format!(
            "{nodes} diagram node{} in {files} diagram file{} are removed",
            plural(nodes, "", "s"),
            plural(files, "", "s")
        ));
    }
    let rels = &r.indirect.relationships;
    if !rels.is_empty() {
        let quoted: Vec<String> = rels.iter().map(|s| format!("`{s}`")).collect();
        ind.push(format!(
            "{} relationship{} lose an end ({})",
            rels.len(),
            plural(rels.len(), "", "s"),
            list(&quoted, 3)
        ));
    }
    let sat = &r.indirect.satisfied;
    if !sat.is_empty() {
        ind.push(format!(
            "{} requirement{} no longer satisfied ({})",
            sat.len(),
            plural(sat.len(), " is", "s are"),
            list(sat, 3)
        ));
    }
    out.push(format!(
        "Indirect: {}.",
        if ind.is_empty() {
            "none".to_string()
        } else {
            ind.join("; ")
        }
    ));
    out.join("\n")
}
