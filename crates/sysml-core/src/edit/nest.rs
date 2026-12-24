//! Nesting by drop (port of `src/edit/nest.ts`, design D33): move the declaration of a state,
//! action or part into another owner, and rewrite the references that would stop resolving to
//! it, or refuse with a reason.

use super::diagrams;
use super::move_member::{plan_move_member, MoveTarget};
use super::refscan::{scan_references, snapshot, walk_references};
use super::rename::check_resolution_preserved;
use super::{file_name, refuse, NestInfo, PlanResult, Project, TextEdit};
use crate::model::names::{quote_name, split_qualified};
use crate::workspace::Eid;
use std::collections::HashSet;

/// The family of declarations that nest into each other, or None for kinds that do not nest by
/// dropping.
pub(super) fn nest_family(kind: &str) -> Option<&'static str> {
    if kind == "state" || kind == "state def" || kind.ends_with(" state") {
        Some("state")
    } else if kind == "action" || kind == "action def" || kind.ends_with(" action") {
        Some("action")
    } else if kind == "part" || kind == "part def" {
        Some("part")
    } else {
        None
    }
}

fn is_package(kind: &str) -> bool {
    kind == "package" || kind.ends_with(" package")
}

/// Why `element` cannot be dropped into `target`, or None (the kinds only; the text is checked
/// by the plan).
pub(super) fn nest_problem(p: &Project, element: Eid, target: Eid) -> Option<String> {
    let e = p.el(element);
    let fam = nest_family(&e.kind);
    if fam.is_none() || !e.is_usage {
        return Some("Only states, actions and parts can be moved by dropping.".into());
    }
    let tk = &p.el(target).kind;
    if is_package(tk) {
        return None;
    }
    if nest_family(tk) != fam {
        return Some(format!("A {tk} cannot own a {}.", e.kind));
    }
    None
}

fn inside(p: &Project, e: Eid, root: Eid) -> bool {
    let mut x = Some(e);
    while let Some(y) = x {
        if y == root {
            return true;
        }
        x = p.ws.owner(y);
    }
    false
}

/// Position after the edits; None when inside text the edits remove or replace.
fn map_offset(edits: &[&TextEdit], off: usize) -> Option<usize> {
    let mut delta: isize = 0;
    for e in edits {
        if e.end <= off {
            delta += e.new_text.len() as isize - (e.end - e.start) as isize;
        } else if e.start <= off && off < e.end {
            if off == e.start && !e.new_text.is_empty() {
                continue;
            }
            return None;
        }
    }
    Some((off as isize + delta) as usize)
}

/// The declaration positions of an element (all declarations of its qualified name).
fn decls_of(p: &Project, e: Eid) -> Vec<(String, usize)> {
    let el = p.el(e);
    let all = el
        .qualified_name
        .as_ref()
        .map(|qn| p.ws.with_qualified_name(qn))
        .unwrap_or_default()
        .into_iter()
        .filter(|&d| d == e || p.doc_of(d).is_some())
        .collect::<Vec<_>>();
    let list = if all.is_empty() { vec![e] } else { all };
    list.into_iter()
        .map(|d| {
            let de = p.el(d);
            (
                p.ws.uri(d.doc).to_string(),
                de.name_span.unwrap_or(de.span).start,
            )
        })
        .collect()
}

fn min_key(ds: &[(String, usize)]) -> String {
    ds.iter()
        .map(|(u, o)| format!("{u}\0{o:010}"))
        .min()
        .unwrap_or_default()
}

fn by_uri<'a>(edits: &'a [TextEdit], uri: &str) -> Vec<&'a TextEdit> {
    edits.iter().filter(|e| e.uri == uri).collect()
}

fn swap(qn: &str, old: &[String], new: &[String]) -> String {
    let segs = split_qualified(qn);
    if segs.len() < old.len() || old.iter().zip(&segs).any(|(a, b)| a != b) {
        return qn.to_string();
    }
    new.iter()
        .chain(&segs[old.len()..])
        .cloned()
        .collect::<Vec<_>>()
        .join("::")
}

/// Move `element` into `owner` (the end of its body). References from elsewhere are rewritten
/// with qualified names where the short name no longer resolves; the plan is refused when a
/// reference cannot be kept or anything would resolve differently.
pub(super) fn plan_nest(p: &Project, element: Eid, owner: Eid) -> PlanResult {
    if let Some(problem) = nest_problem(p, element, owner) {
        return refuse(problem);
    }
    for e in [element, owner] {
        if p.ws.is_library(e) {
            return refuse(format!(
                "{} is standard library or read-only content, so it cannot be moved.",
                p.describe(e)
            ));
        }
    }
    let el = p.el(element);
    let (Some(name), Some(old_qn)) = (el.name.clone(), el.qualified_name.clone()) else {
        return refuse(format!(
            "{} has no name, so it cannot be moved by dropping.",
            p.describe(element)
        ));
    };
    if p.ws.owner(element) == Some(owner) {
        return refuse("The element is already there.");
    }
    let Some(owner_qn) = p.el(owner).qualified_name.clone() else {
        return refuse(format!(
            "{} has no name, so the moved element could not be referred to afterwards.",
            p.describe(owner)
        ));
    };
    let base = plan_move_member(
        p,
        element,
        &MoveTarget {
            owner: Some(owner),
            position: Some("end".into()),
            ..MoveTarget::default()
        },
        true,
    )?;
    let new_qn = format!("{owner_qn}::{}", quote_name(&name));
    let move_edits = base.edits.clone();
    let uri_of = |doc: usize| p.docs[doc].uri.clone();

    // Scratch project with the move alone: which outside references still resolve to the element?
    let texts1 = p.validate(&move_edits)?;
    let scratch1 = p.with_texts(&texts1);
    let found1 = scratch1
        .ws
        .with_qualified_name(&new_qn)
        .into_iter()
        .find(|&x| scratch1.el(x).kind == el.kind);
    let scan = scan_references(p, &[element], false);
    let outside: Vec<_> = scan
        .replacements
        .iter()
        .filter(|r| !inside(p, r.holder, element))
        .collect();
    let mut rewrites: Vec<((String, usize), TextEdit)> = Vec::new();
    let mut rewritten: HashSet<(String, usize)> = HashSet::new();
    if !outside.is_empty() {
        let after1 = found1.map(|_| snapshot(&scratch1, None));
        let expected = found1.map(|f| min_key(&decls_of(&scratch1, f)));
        for r in &outside {
            let uri = uri_of(r.doc);
            let at = map_offset(&by_uri(&move_edits, &uri), r.tok.start);
            let a = at.and_then(|at| {
                after1
                    .as_ref()
                    .and_then(|m| m.get(&(uri.clone(), at, r.seg)))
            });
            if let (Some(a), Some(exp)) = (a, &expected) {
                if min_key(&a.decls) == *exp {
                    continue;
                }
            }
            let key = (uri.clone(), r.run_start);
            let edit = TextEdit {
                uri,
                start: r.run_start,
                end: r.tok.end,
                new_text: new_qn.clone(),
            };
            match rewrites.iter_mut().find(|(k, _)| *k == key) {
                Some((_, e)) => *e = edit,
                None => rewrites.push((key.clone(), edit)),
            }
            rewritten.insert(key);
        }
    }
    let mut edits = move_edits.clone();
    edits.extend(rewrites.iter().map(|(_, e)| e.clone()));
    let n = rewrites.len();
    let plural = if n == 1 { "" } else { "s" };
    let desc = format!("{} ({n} reference{plural} rewritten)", base.description);
    let valid = p.finish(edits.clone(), &[element, owner], desc)?;

    // The semantic check: nothing else changes meaning, and every reference to the element still
    // reaches it.
    let texts2 = p.validate(&edits)?;
    check_resolution_preserved(p, &edits, &texts2, None)?;
    let scratch2 = p.with_texts(&texts2);
    let Some(moved2) = scratch2
        .ws
        .with_qualified_name(&new_qn)
        .into_iter()
        .find(|&x| scratch2.el(x).kind == el.kind)
    else {
        return refuse("The move could not be checked; nothing was changed.");
    };
    let after2 = snapshot(&scratch2, None);
    let expected2 = min_key(&decls_of(&scratch2, moved2));
    let new_segs = split_qualified(&new_qn);
    for r in &outside {
        let uri = uri_of(r.doc);
        let was = rewritten.contains(&(uri.clone(), r.run_start));
        let mapped = map_offset(
            &by_uri(&edits, &uri),
            if was { r.run_start } else { r.tok.start },
        );
        let at = mapped.map(|m| {
            if was {
                m + new_qn.len() - quote_name(&name).len()
            } else {
                m
            }
        });
        let seg = if was { new_segs.len() - 1 } else { r.seg };
        let a = at.and_then(|at| after2.get(&(uri.clone(), at, seg)));
        if a.is_none_or(|a| min_key(&a.decls) != expected2) {
            return refuse(format!(
                "A reference to {name} in {} could not be kept: {new_qn} does not resolve from there. Nothing was changed.",
                file_name(&uri)
            ));
        }
    }
    // References written inside the moved declaration keep their meaning.
    let none = HashSet::new();
    let mut before: Vec<Vec<Option<String>>> = Vec::new();
    walk_references(
        p,
        &none,
        |v| {
            let h = Eid {
                doc: v.doc.slot,
                el: v.holder as u32,
            };
            if inside(p, h, element) {
                before.push(
                    v.resolved
                        .iter()
                        .map(|r| r.and_then(|x| p.el(x).qualified_name.clone()))
                        .collect(),
                );
            }
        },
        |_, _| {},
    );
    let old_segs = split_qualified(&old_qn);
    let mut after: Vec<Vec<Option<String>>> = Vec::new();
    walk_references(
        &scratch2,
        &none,
        |v| {
            let h = Eid {
                doc: v.doc.slot,
                el: v.holder as u32,
            };
            if inside(&scratch2, h, moved2) {
                after.push(
                    v.resolved
                        .iter()
                        .map(|r| r.and_then(|x| scratch2.el(x).qualified_name.clone()))
                        .collect(),
                );
            }
        },
        |_, _| {},
    );
    if before.len() != after.len() {
        return refuse("The references inside the moved declaration could not be checked; nothing was changed.");
    }
    for (b_row, a_row) in before.iter().zip(&after) {
        for (k, b) in b_row.iter().enumerate() {
            let Some(b) = b else { continue };
            let want = swap(b, &old_segs, &new_segs);
            if a_row.get(k).and_then(|x| x.as_ref()) != Some(&want) {
                return refuse(format!(
                    "A name inside {name} would refer to something else in {} ({b} would become {}). Nothing was changed.",
                    p.describe(owner),
                    a_row
                        .get(k)
                        .and_then(|x| x.clone())
                        .unwrap_or_else(|| "unresolved".into())
                ));
            }
        }
    }
    let out_of =
        p.ws.owner(element)
            .and_then(|o| p.ws.owner(o))
            .is_some_and(|oo| oo == owner);
    let mut plan = valid;
    plan.description = if out_of {
        format!("Move {} out to {}", p.describe(element), p.describe(owner))
    } else {
        format!(
            "Move {} into {} ({n} reference{plural} rewritten)",
            p.describe(element),
            p.describe(owner)
        )
    };
    // The ends of the references the plan rewrote (a rewritten run starts at its first token).
    let ends_changes = diagrams::ends_rewrites(
        p,
        &scan,
        &|ch, uri| rewritten.contains(&(uri.to_string(), ch.tokens[0].start)),
        &|ch, doc_text| {
            let k = ch
                .tokens
                .iter()
                .position(|t| ch.replaced.contains(&t.start))
                .unwrap_or(0);
            let tail: String = ch.tokens[k + 1..]
                .iter()
                .map(|t| t.text(doc_text))
                .collect();
            format!("{new_qn}{tail}")
        },
    );
    if !p.diagrams.is_empty() {
        let owner_qn = p.el(owner).qualified_name.clone().unwrap_or_default();
        diagrams::attach_nest(&mut plan, p, &old_qn, &new_qn, &owner_qn, &ends_changes);
        let (o, n) = (split_qualified(&old_qn), split_qualified(&new_qn));
        let map = |s: &str| diagrams::map_prefix(&o, &n, s);
        diagrams::attach_list(&mut plan, p, &map);
    }
    plan.nest = Some(NestInfo {
        old_qn,
        new_qn: Some(new_qn),
        ends_changes,
    });
    Ok(plan)
}
