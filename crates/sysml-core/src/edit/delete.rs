//! Delete with impact (port of `src/edit/delete.ts`).

use super::decl::{attached_start, decl_start};
use super::refscan::scan_references;
use super::text::*;
use super::{refuse, Doc, Plan, PlanResult, Project, Refused, Remaining, SidecarChange, TextEdit};
use crate::model::ElementId;
use crate::workspace::Eid;
use std::collections::HashSet;

fn blank(s: &str) -> bool {
    s.chars().all(|c| matches!(c, ' ' | '\t' | '\r'))
}

/// The edit that removes an element's whole declaration.
pub(super) fn delete_edit(doc: &Doc, id: ElementId) -> Result<TextEdit, Refused> {
    let text = &doc.text;
    let toks = &doc.toks;
    let el = &doc.tree.elements[id];
    let ds = decl_start(doc, el);
    let de = el.span.end;
    let nl = line_break_at(text, de);
    let line_end = nl.unwrap_or(text.len());
    let trailing_code = toks.iter().any(|t| {
        t.start >= de && t.start < line_end && !is_ws(t) && (is_code(t) || is_block_comment(t))
    });
    let mk = |start: usize, end: usize| TextEdit {
        uri: doc.uri.clone(),
        start,
        end,
        new_text: String::new(),
    };

    if starts_own_line(text, ds) && !trailing_code {
        let mut start = attached_start(doc, id);
        let mut end = nl.map_or(text.len(), |n| n + 1);
        if nl.is_none() && start > 0 {
            start = if start >= 2 && text.as_bytes()[start - 2] == b'\r' {
                start - 2
            } else {
                start - 1
            };
        }
        let above = if start == 0 {
            true
        } else {
            let pe = if text.as_bytes()[start - 1] == b'\n' {
                start - 1
            } else {
                start
            };
            let ps = line_start(text, pe);
            let line = &text[ps..pe];
            blank(line) || line.trim_end().ends_with('{')
        };
        if above {
            while let Some(e2) = line_break_at(text, end) {
                if !blank(&text[end..e2]) {
                    break;
                }
                end = e2 + 1;
            }
        }
        return Ok(mk(start, end));
    }
    let next = toks
        .iter()
        .find(|t| t.start >= de && t.start < line_end && (is_code(t) || is_block_comment(t)));
    let prev = toks.iter().filter(|t| t.end <= ds).rfind(|t| !is_ws(t));
    if let Some(next) = next {
        if next.end - next.start == 1 && text.as_bytes()[next.start] == b'}' {
            if let Some(p) = prev {
                if text.as_bytes()[p.start] != b'{'
                    && !is_line_comment(p)
                    && !text[p.end..ds].contains('\n')
                {
                    return Ok(mk(p.end, de));
                }
            }
        }
        return Ok(mk(ds, next.start));
    }
    if let Some(p) = prev {
        if !text[p.end..ds].contains('\n') {
            if is_line_comment(p) {
                return Err(Refused { refused: "The declaration follows a comment on the same line and cannot be removed safely.".into() });
            }
            return Ok(mk(p.end, de));
        }
    }
    Ok(mk(ds, de))
}

fn within(doc: &Doc, mut e: ElementId, root: ElementId) -> bool {
    loop {
        if e == root {
            return true;
        }
        match doc.tree.elements[e].owner {
            Some(o) => e = o,
            None => return false,
        }
    }
}

fn named_within(doc: &Doc, root: ElementId) -> Vec<ElementId> {
    let mut out = Vec::new();
    let mut stack = vec![root];
    while let Some(e) = stack.pop() {
        if doc.tree.elements[e].name.is_some() {
            out.push(e);
        }
        for &c in doc.tree.elements[e].children.iter().rev() {
            stack.push(c);
        }
    }
    out
}

pub(super) fn plan_delete(p: &Project, element: Eid) -> PlanResult {
    let doc = p.check_element(element)?;
    let id = element.el as usize;
    let own = delete_edit(doc, id)?;
    let el = &doc.tree.elements[id];
    if el.owner.is_none() && el.span.start == el.span.end {
        return refuse("Nothing to delete.");
    }
    let targets: Vec<Eid> = named_within(doc, id)
        .into_iter()
        .map(|e| Eid {
            doc: doc.slot,
            el: e as u32,
        })
        .collect();
    let mut remaining = Remaining::default();
    let mut imports: Vec<Eid> = Vec::new();
    if !targets.is_empty() {
        let scan = scan_references(p, &targets, true);
        let inside = |h: Eid| h.doc == doc.slot && within(doc, h.el as usize, id);
        let mut import_set: Vec<Eid> = Vec::new();
        for r in &scan.replacements {
            if p.el(r.holder).kind == "import"
                && !inside(r.holder)
                && !import_set.contains(&r.holder)
            {
                import_set.push(r.holder);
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
                        .any(|o| !(o.doc == doc.slot && within(doc, o.el as usize, id)))
            })
        };
        imports = import_set
            .into_iter()
            .filter(|&i| !still_resolves(i))
            .collect();
        let mut seen = HashSet::new();
        let mut count = 0;
        for r in &scan.replacements {
            if inside(r.holder) || is_outside_import(r.holder, p, doc, id) {
                continue;
            }
            if seen.insert((r.doc, r.run_start)) {
                count += 1;
                if remaining.locations.len() < 50 {
                    let d = &p.docs[r.doc];
                    let (line, column) = super::delete_impact::position(&d.text, r.tok.start);
                    remaining.locations.push(super::delete_impact::Location {
                        uri: d.uri.clone(),
                        line,
                        column,
                    });
                }
            }
        }
        remaining.count = count;
        remaining.unjudged = scan
            .unjudged
            .iter()
            .filter(|(uri, off)| !(*uri == doc.uri && *off >= el.span.start && *off < el.span.end))
            .count();
    }
    let mut raw = vec![own.clone()];
    for imp in &imports {
        if let Some(d) = p.doc_of(*imp) {
            raw.push(delete_edit(d, imp.el as usize)?);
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
    if let Some(i) = edits.iter().position(|e| {
        e.uri == own.uri && e.start <= own.start && own.start < e.end
            || (e.uri == own.uri && e.start == own.start)
    }) {
        if i > 0 {
            let e = edits.remove(i);
            edits.insert(0, e);
        }
    }
    p.validate(&edits)?;
    let n_imp = imports.len();
    let description = format!(
        "Delete {}{}",
        p.describe(element),
        if n_imp > 0 {
            format!(
                " and {n_imp} import{} of it",
                if n_imp > 1 { "s" } else { "" }
            )
        } else {
            String::new()
        }
    );
    let mut affected = Vec::new();
    let mut sidecar = Vec::new();
    let mut stack = vec![id];
    while let Some(e) = stack.pop() {
        if let Some(i) = doc.ids.get(e) {
            affected.push(i.clone());
            sidecar.push(SidecarChange::Remove { id: i.clone() });
        }
        stack.extend(doc.tree.elements[e].children.iter().rev());
    }
    for imp in &imports {
        if let Some(i) = p.id_of(*imp) {
            affected.push(i.to_string());
            sidecar.push(SidecarChange::Remove { id: i.to_string() });
        }
    }
    let has = remaining.count > 0 || remaining.unjudged > 0;
    Ok(Plan {
        reads: p.docs.iter().map(|d| d.uri.clone()).collect(),
        edits,
        description,
        affected_ids: affected,
        sidecar,
        remaining_references: has.then_some(remaining),
        follows: vec![super::Followable::Delete {
            uri: doc.uri.clone(),
            start: el.span.start,
            end: el.span.end,
        }],
        ..Plan::default()
    })
}

/// Whether `holder` belongs to an import outside the deleted element (those are removed, not counted).
fn is_outside_import(holder: Eid, p: &Project, doc: &Doc, root: ElementId) -> bool {
    p.el(holder).kind == "import"
        && !(holder.doc == doc.slot && within(doc, holder.el as usize, root))
}
