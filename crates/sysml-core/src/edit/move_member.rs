//! Moving members (port of `planMoveMember` and `positionBefore` of `src/edit/requirements.ts`):
//! cut a declaration with its attached comments and reinsert it at the target.

use super::decl::{attached_start, decl_start, member_start, then_start};
use super::insert::{insert_decls, name_clash};
use super::rename::check_resolution_preserved;
use super::text::*;
use super::{refuse, PlanResult, Position, Project, TextEdit};
use crate::workspace::Eid;

/// Where a moved declaration goes.
#[derive(Default)]
pub(super) struct MoveTarget {
    pub owner: Option<Eid>,
    /// `start` or `end` (default end).
    pub position: Option<String>,
    pub after: Option<Eid>,
    pub before: Option<Eid>,
}

/// The start of the run of blank lines directly above the line that starts at `at` (`at` itself
/// when there is none). Blank lines belong to the declaration below them.
fn blank_run_start(text: &str, at: usize) -> usize {
    let b = text.as_bytes();
    let mut start = at;
    while start > 0 && b[start - 1] == b'\n' {
        let prev_end = if start >= 2 && b[start - 2] == b'\r' {
            start - 2
        } else {
            start - 1
        };
        let prev_start = line_start(text, prev_end);
        if !text[prev_start..prev_end]
            .bytes()
            .all(|c| c == b' ' || c == b'\t')
        {
            break;
        }
        start = prev_start;
    }
    start
}

struct Block {
    start: usize,
    end: usize,
    text: String,
}

/// The whole lines of a declaration, the comments attached to it and the blank lines above it
/// (they travel with it), or why they cannot be cut out.
fn block_of(p: &Project, el: Eid) -> Result<Block, super::Refused> {
    let doc = p.doc_of(el).expect("checked");
    let text = &doc.text;
    let e = p.el(el);
    let ds = decl_start(doc, e);
    let shared = || {
        refuse(format!(
            "{} shares its line with other declarations and cannot be moved.",
            p.describe(el)
        ))
    };
    // At another place `then` would follow another step, and the next `then` would follow the one before.
    if then_start(doc, member_start(doc, e)).is_some() {
        return refuse(format!(
            "{} starts with `then`, which ties it to the step before it, so moving it would change the order of the steps. Write the order as `first a then b;` instead of `then`, and move it after that.",
            p.describe(el)
        ));
    }
    if !starts_own_line(text, ds) {
        return shared();
    }
    let de = e.span.end;
    let nl = line_break_at(text, de);
    let line_end = nl.unwrap_or(text.len());
    if doc.toks.iter().any(|t| {
        t.start >= de && t.start < line_end && !is_ws(t) && (is_code(t) || is_block_comment(t))
    }) {
        return shared();
    }
    let decl_line_start = attached_start(doc, el.el as usize);
    let start = blank_run_start(text, decl_line_start);
    let indent = line_indent(text, decl_line_start);
    let raw = text[start..line_end]
        .strip_suffix('\r')
        .unwrap_or(&text[start..line_end]);
    let dedent = raw
        .split('\n')
        .map(|l| {
            let l = l.strip_suffix('\r').unwrap_or(l);
            match l.strip_prefix(indent.as_str()) {
                Some(rest) => rest,
                None => l.trim_start(),
            }
        })
        .collect::<Vec<_>>()
        .join("\n");
    Ok(Block {
        start,
        end: nl.map_or(text.len(), |n| n + 1),
        text: dedent,
    })
}

/// Where an insertion goes so that it lands just above `r` (and above the comments attached to
/// it): after the member before those comments, or at the start. `skip` is a member being moved
/// (ignored as a neighbour). `Ok(None)` is "the same place"; `Err(())` is "not a member".
pub(super) enum Before {
    Same,
    Start,
    After(Eid),
}

pub(super) fn position_before(p: &Project, r: Eid, skip: Option<Eid>) -> Option<Before> {
    let owner = p.ws.owner(r)?;
    let sibs: Vec<Eid> = p.ws.members(owner).collect();
    let i = sibs.iter().position(|&m| m == r)?;
    if i > 0 && skip.is_some() && Some(sibs[i - 1]) == skip {
        return Some(Before::Same);
    }
    let doc = p.doc_of(r)?;
    let at = attached_start(doc, r.el as usize);
    let prev = sibs[..i]
        .iter()
        .rev()
        .find(|&&m| Some(m) != skip && p.el(m).span.end <= at);
    Some(match prev {
        Some(&m) => Before::After(m),
        None => Before::Start,
    })
}

/// Cut the declaration of `element` with its attached leading comments and reinsert it at the
/// target with the target's indentation. Within the same owner this is a reorder. Moving to
/// another owner changes the qualified name, so the plan is refused when any reference would stop
/// resolving to the same element (unless `skip_resolution_check`).
pub(super) fn plan_move_member(
    p: &Project,
    element: Eid,
    to: &MoveTarget,
    skip_resolution_check: bool,
) -> PlanResult {
    let doc = p.check_element(element)?;
    let text = &doc.text;
    let el = p.el(element);
    let Some(owner) = to
        .owner
        .or_else(|| to.after.and_then(|a| p.ws.owner(a)))
        .or_else(|| to.before.and_then(|b| p.ws.owner(b)))
        .or_else(|| p.ws.owner(element))
    else {
        return refuse(format!(
            "{} is a top-level declaration; choose a package to move it into.",
            p.describe(element)
        ));
    };
    let odoc = p.check_element(owner)?;
    let oe = p.el(owner);
    let same_decl = |a: Eid, b: Eid| {
        a == b
            || (p.el(a).qualified_name.is_some()
                && p.el(a).qualified_name == p.el(b).qualified_name
                && p.ws.uri(a.doc) == p.ws.uri(b.doc))
    };
    for r in [to.before, to.after].into_iter().flatten() {
        if !p.ws.owner(r).is_some_and(|o| same_decl(o, owner)) {
            return refuse(format!(
                "{} is not a member of {}, so the declaration cannot be placed next to it.",
                p.describe(r),
                p.describe(owner)
            ));
        }
    }
    let mut o = Some(owner);
    while let Some(x) = o {
        if x == element {
            return refuse("An element cannot be moved into itself.");
        }
        o = p.ws.owner(x);
    }
    let el_owner = p.ws.owner(element);
    let same_owner = Some(owner) == el_owner
        || (oe.qualified_name.is_some()
            && el_owner.is_some_and(|eo| p.el(eo).qualified_name == oe.qualified_name)
            && odoc.uri == doc.uri);
    if !same_owner {
        if let Some(clash) = name_clash(
            p,
            Some(owner),
            &[el.name.as_deref(), el.short_name.as_deref()],
            Some(element),
        ) {
            return refuse(clash);
        }
    }
    let block = block_of(p, element)?;
    let already = || refuse("The declaration is already there.");
    let (position, after_el): (Position, Option<usize>) = if let Some(a) = to.after {
        let members: Vec<Eid> = p.ws.members(owner).collect();
        let next = members
            .iter()
            .position(|&m| m == a)
            .and_then(|i| members.get(i + 1));
        if a == element || (same_owner && next == Some(&element)) {
            return already();
        }
        (
            Position::After(String::new()),
            (a.doc == owner.doc).then_some(a.el as usize),
        )
    } else if let Some(b) = to.before {
        if b == element {
            return already();
        }
        match position_before(p, b, Some(element)) {
            Some(Before::Same) => return already(),
            None => return refuse("The reference declaration is not a member of the target."),
            Some(Before::Start) => (Position::Start, None),
            Some(Before::After(m)) => (
                Position::After(String::new()),
                (m.doc == owner.doc).then_some(m.el as usize),
            ),
        }
    } else if to.position.as_deref() == Some("start") {
        (Position::Start, None)
    } else {
        (Position::End, None)
    };
    let ins = insert_decls(odoc, owner.el as usize, &[block.text], &position, after_el)?;
    let del = TextEdit {
        uri: doc.uri.clone(),
        start: block.start,
        end: block.end,
        new_text: String::new(),
    };
    let otext = &odoc.text;
    let ins_edits: Vec<TextEdit> = ins
        .into_iter()
        .map(|e| {
            if e.uri != odoc.uri
                || e.start != e.end
                || e.start == 0
                || otext.as_bytes()[e.start - 1] != b'\n'
            {
                return e;
            }
            let at = blank_run_start(otext, e.start);
            if at == e.start {
                e
            } else {
                TextEdit {
                    start: at,
                    end: at,
                    ..e
                }
            }
        })
        .collect();
    let mut edits = vec![del];
    edits.extend(ins_edits.iter().cloned());
    let own: Vec<&TextEdit> = edits.iter().filter(|e| e.uri == doc.uri).collect();
    let result = match apply_edits(text, &own) {
        Ok(r) => r,
        Err(e) => {
            return refuse(format!(
                "The move could not be planned ({e}); nothing was changed."
            ))
        }
    };
    if result == *text && ins_edits.iter().all(|e| e.uri == doc.uri) {
        return already();
    }
    let description = format!(
        "Move {}{}",
        p.describe(element),
        if same_owner {
            String::new()
        } else {
            format!(" to {}", p.describe(owner))
        }
    );
    let mut plan = p.finish(edits, &[element, owner], description)?;
    if !same_owner {
        // Another owner changes the qualified name: the projects that depend on this one are only
        // told which of their references no longer resolve (#995).
        plan.follows.push(super::Followable::Move {
            uri: doc.uri.clone(),
            start: el.span.start,
            end: el.span.end,
        });
    }
    if !skip_resolution_check {
        let texts = p.validate(&plan.edits)?;
        check_resolution_preserved(p, &plan.edits, &texts, None)?;
    }
    Ok(plan)
}
