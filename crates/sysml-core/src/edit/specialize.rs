//! Specialization of definitions and subsetting of usages (port of `src/edit/specialize.ts`).

use super::decl::{declaration_tokens, find_runs};
use super::refs::{import_edits, reference_text};
use super::shorthand::header_refs;
use super::{refuse, PlanResult, Project};
use crate::model::names::quote_name;
use crate::resolve::Resolver;
use crate::workspace::Eid;
use std::collections::HashSet;

/// Whether `start` already specializes `goal`, directly or through other definitions.
fn reaches(p: &Project, start: Eid, goal: Eid) -> bool {
    let r = Resolver::new(&p.ws);
    let mut seen = HashSet::new();
    fn walk(p: &Project, r: &Resolver, e: Eid, goal: Eid, seen: &mut HashSet<Eid>) -> bool {
        if e == goal {
            return true;
        }
        if !seen.insert(e) {
            return false;
        }
        p.el(e)
            .specializes
            .iter()
            .any(|s| r.resolve(s, e).is_some_and(|t| walk(p, r, t, goal, seen)))
    }
    walk(p, &r, start, goal, &mut seen)
}

pub(super) fn plan_specialize(p: &Project, source: Eid, target: Eid) -> PlanResult {
    let doc = p.check_element(source)?;
    let (s, t) = (p.el(source), p.el(target));
    let (sl, tl) = (p.describe(source), p.describe(target));
    if !s.is_definition {
        return refuse(format!(
            "{sl} is a {}; only definitions can be specialized with this tool.",
            s.kind
        ));
    }
    if !t.is_definition || t.kind != s.kind {
        return refuse(format!(
            "{sl} is a {} and can only specialize another {}, not {tl} (a {}).",
            s.kind, s.kind, t.kind
        ));
    }
    if source == target {
        return refuse(format!("{sl} cannot specialize itself."));
    }
    if reaches(p, source, target) {
        return refuse(format!("{sl} already specializes {tl}."));
    }
    if reaches(p, target, source) {
        return refuse(format!(
            "{tl} already specializes {sl}; the reverse would be a cycle."
        ));
    }
    let r = reference_text(p, target, p.ws.owner(source).unwrap_or(source))?;
    let text = &doc.text;
    let mut toks = declaration_tokens(doc, s);
    while toks
        .last()
        .is_some_and(|t| matches!(t.text(text), ";" | "{"))
    {
        toks.pop();
    }
    if toks.is_empty() {
        return refuse(format!("Could not find the declaration of {sl}."));
    }
    let (at, new_text) = if let Some(last) = s.specializes.last() {
        let Some(run) = find_runs(text, &toks, last, false).pop() else {
            return refuse(format!(
                "Could not find the current specialization '{last}' in the declaration of {sl}."
            ));
        };
        (
            run.toks.last().map_or(0, |t| t.end),
            format!(", {}", r.text),
        )
    } else {
        (toks.last().map_or(0, |t| t.end), format!(" :> {}", r.text))
    };
    let mut edits = import_edits(p, r.need.as_slice())?;
    edits.push(super::TextEdit {
        uri: doc.uri.clone(),
        start: at,
        end: at,
        new_text,
    });
    p.finish_resolving(edits, &[source, target], format!("{sl} specializes {tl}"))
}

fn base_kind(kind: &str) -> &str {
    kind.split_whitespace().last().unwrap_or(kind)
}

/// Every definition `e` is typed by, with what those specialize.
fn types_of(p: &Project, r: &Resolver, e: Eid) -> HashSet<Eid> {
    let mut out = HashSet::new();
    fn walk(p: &Project, r: &Resolver, d: Option<Eid>, depth: u32, out: &mut HashSet<Eid>) {
        let Some(d) = d else { return };
        if depth > 20 || !out.insert(d) {
            return;
        }
        for s in &p.el(d).specializes {
            walk(p, r, r.resolve(s, d), depth + 1, out);
        }
    }
    for t in &p.el(e).type_names {
        walk(p, r, r.resolve(t, e), 0, &mut out);
    }
    out
}

fn subsets_reach(p: &Project, r: &Resolver, start: Eid, goal: Eid) -> bool {
    fn walk(p: &Project, r: &Resolver, e: Eid, goal: Eid, seen: &mut HashSet<Eid>) -> bool {
        if e == goal {
            return true;
        }
        if !seen.insert(e) {
            return false;
        }
        p.el(e)
            .subsets
            .iter()
            .any(|s| r.resolve(s, e).is_some_and(|t| walk(p, r, t, goal, seen)))
    }
    walk(p, r, start, goal, &mut HashSet::new())
}

/// Why usage `source` cannot subset `target`, or None.
pub(super) fn subsetting_problem(p: &Project, source: Eid, target: Eid) -> Option<String> {
    if source == target {
        return Some("the two elements are the same".into());
    }
    let (s, t) = (p.el(source), p.el(target));
    if !s.is_usage || !t.is_usage {
        return Some("subsetting relates two usages".into());
    }
    let r = Resolver::new(&p.ws);
    if base_kind(&s.kind) != base_kind(&t.kind) {
        let mine = types_of(p, &r, source);
        let theirs = types_of(p, &r, target);
        if !theirs.iter().any(|x| mine.contains(x)) {
            return Some(format!(
                "{} is a {} and {} a {}, and their types are not compatible",
                p.describe(source),
                s.kind,
                p.describe(target),
                t.kind
            ));
        }
    }
    if t.name.is_none() {
        return Some(format!("{} has no name", p.describe(target)));
    }
    if subsets_reach(p, &r, source, target) {
        return Some(format!(
            "{} already subsets {}",
            p.describe(source),
            p.describe(target)
        ));
    }
    if subsets_reach(p, &r, target, source) {
        return Some(format!(
            "{} already subsets {}; the reverse would be a cycle",
            p.describe(target),
            p.describe(source)
        ));
    }
    None
}

pub(super) fn plan_subset(p: &Project, source: Eid, target: Eid) -> PlanResult {
    p.check_element(source)?;
    if let Some(problem) = subsetting_problem(p, source, target) {
        return refuse(format!(
            "A subsetting cannot go from {} to {}: {problem}.",
            p.describe(source),
            p.describe(target)
        ));
    }
    let t = p.el(target);
    let tname = t.name.clone().unwrap_or_default();
    let simple = quote_name(&tname);
    let r = Resolver::new(&p.ws);
    let seen = r.resolve_all(&simple, source);
    let mut visible = seen.len() == 1 && seen[0] == target;
    let mut o = p.ws.owner(source);
    while let (false, Some(x)) = (visible, o) {
        if p.ws
            .members(x)
            .any(|m| m != source && p.el(m).name.as_deref() == Some(tname.as_str()))
        {
            break;
        }
        let inh = r.inherited_members(x);
        visible = inh
            .iter()
            .filter(|i| p.el(i.member).name.as_deref() == Some(tname.as_str()))
            .all(|i| i.member == target)
            && inh.iter().any(|i| i.member == target);
        o = p.ws.owner(x);
    }
    let (text, need) = if visible {
        (simple, None)
    } else {
        let rt = reference_text(p, target, p.ws.owner(source).unwrap_or(source))?;
        (rt.text, rt.need)
    };
    let mut edits = import_edits(p, need.as_slice())?;
    let mut refs = p.el(source).subsets.clone();
    refs.push(text);
    let (e, _) = header_refs(p, source, ":>", &["subsets"], &refs, "subsetting")?;
    edits.extend(e);
    p.finish_resolving(
        edits,
        &[source, target],
        format!("{} subsets {}", p.describe(source), p.describe(target)),
    )
}
