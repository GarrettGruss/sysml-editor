//! Rename (port of `src/edit/rename.ts` and the resolution check of `src/edit/validate.ts`).

use super::diagrams;
use super::refscan::{scan_references, snapshot, Within};
use super::{file_name, refuse, Plan, PlanResult, Project, Refused, SidecarChange, TextEdit};
use crate::model::names::{quote_name, split_qualified};
use crate::workspace::Eid;
use std::collections::HashMap;

/// Siblings that would collide with a new name (members of every declaration of the owner, or other roots).
fn collides(p: &Project, el: Eid, decls: &[Eid], name: &str) -> Option<String> {
    collides_with(p, el, decls, name).map(|x| location(p, x))
}

/// `file.sysml:line` of an element.
pub(super) fn location(p: &Project, x: Eid) -> String {
    let line = p.el(x).span.start_pos.line + 1;
    format!("{}:{line}", file_name(p.ws.uri(x.doc)))
}

/// The sibling (or other root) that would collide with the new name, if any.
pub(super) fn collides_with(p: &Project, el: Eid, decls: &[Eid], name: &str) -> Option<Eid> {
    let quoted = quote_name(name);
    let same = |x: Eid| {
        let e = p.el(x);
        !decls.contains(&x)
            && e.kind != "import"
            && e.kind != "expose"
            && (e.name.as_deref() == Some(name) || e.short_name.as_deref() == Some(name))
    };
    let e = p.el(el);
    let at = |x: Eid| x;
    if let Some(o) = p.ws.owner(el) {
        let mut owners = e
            .owner
            .and_then(|_| {
                p.el(o)
                    .qualified_name
                    .as_ref()
                    .map(|qn| p.ws.with_qualified_name(qn))
            })
            .unwrap_or_default();
        if !owners.contains(&o) {
            owners = vec![o];
        }
        for ow in owners {
            if let Some(hit) = p.ws.members(ow).find(|&m| same(m)) {
                return Some(at(hit));
            }
        }
        return None;
    }
    if let Some(hit) = p.ws.doc_roots(el.doc).find(|&r| same(r)) {
        return Some(at(hit));
    }
    p.ws.with_qualified_name(&quoted)
        .into_iter()
        .find(|&x| !decls.contains(&x) && p.el(x).owner.is_none())
        .map(at)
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

/// Refuse when any reference would resolve to something else after the edits.
pub(super) fn check_resolution_preserved(
    p: &Project,
    edits: &[TextEdit],
    texts: &HashMap<String, String>,
    within: Option<&Within>,
) -> Result<(), Refused> {
    check_preserved(p, edits, texts, within, false)
}

/// Like `check_resolution_preserved`, but references the edits rewrite (a type that is replaced)
/// are not compared: only the names that stay as they are.
pub(super) fn check_untouched_resolution_preserved(
    p: &Project,
    edits: &[TextEdit],
    texts: &HashMap<String, String>,
) -> Result<(), Refused> {
    check_preserved(p, edits, texts, None, true)
}

fn check_preserved(
    p: &Project,
    edits: &[TextEdit],
    texts: &HashMap<String, String>,
    within: Option<&Within>,
    skip_replaced: bool,
) -> Result<(), Refused> {
    let before = snapshot(p, within);
    let scratch = p.with_texts(texts);
    let after = snapshot(&scratch, within);
    let by_uri = |uri: &str| -> Vec<&TextEdit> { edits.iter().filter(|e| e.uri == uri).collect() };
    let min_key = |ds: &[(String, usize)]| {
        ds.iter()
            .map(|(u, o)| format!("{u}\0{o:010}"))
            .min()
            .unwrap_or_default()
    };
    let mut problems: Vec<String> = Vec::new();
    let mut keys: Vec<_> = before.keys().cloned().collect();
    keys.sort();
    for k in keys {
        let b = &before[&k];
        let (uri, tok0, seg) = &k;
        if skip_replaced
            && edits
                .iter()
                .any(|e| e.uri == *uri && e.start < e.end && e.start <= *tok0 && *tok0 < e.end)
        {
            continue;
        }
        let Some(tok) = map_offset(&by_uri(uri), *tok0) else {
            continue;
        };
        let mut mapped = Vec::new();
        let mut gone = false;
        for (u, off) in &b.decls {
            match map_offset(&by_uri(u), *off) {
                Some(o) => mapped.push((u.clone(), o)),
                None => gone = true,
            }
        }
        if gone {
            continue;
        }
        let line = p
            .doc_by_uri(uri)
            .map_or(0, |d| d.text[..*tok0].matches('\n').count() + 1);
        let where_ = format!("{}:{line}", file_name(uri));
        match after.get(&(uri.clone(), tok, *seg)) {
            None => problems.push(format!(
                "'{}' at {where_} would no longer resolve (it resolves to {} now)",
                b.text, b.desc
            )),
            Some(a) if min_key(&a.decls) != min_key(&mapped) => problems.push(format!(
                "'{}' at {where_} would resolve to {} instead of {}",
                b.text, a.desc, b.desc
            )),
            Some(_) => {}
        }
    }
    if problems.is_empty() {
        return Ok(());
    }
    let more = if problems.len() > 3 {
        format!(" (and {} more)", problems.len() - 3)
    } else {
        String::new()
    };
    refuse(format!(
        "The edit would change what existing names refer to: {}{more}. Nothing was changed.",
        problems
            .iter()
            .take(3)
            .cloned()
            .collect::<Vec<_>>()
            .join("; ")
    ))
}

/// `decls` plus every implicitly named feature that (transitively) redefines one of them.
pub(super) fn with_implicit_redefiners(p: &Project, decls: &[Eid]) -> Vec<Eid> {
    let r = crate::resolve::Resolver::new(&p.ws);
    let names: Vec<&str> = decls
        .iter()
        .filter_map(|&d| p.el(d).name.as_deref())
        .collect();
    let mut out: Vec<Eid> = decls.to_vec();
    loop {
        let mut grew = false;
        // The dependencies too: a feature there that redefines a target carries its name.
        for (slot, d) in p.ws.workspace_docs() {
            for (i, e) in d.tree.elements.iter().enumerate() {
                let id = Eid {
                    doc: slot,
                    el: i as u32,
                };
                if !e.name_implicit
                    || out.contains(&id)
                    || !names.iter().any(|n| e.name.as_deref() == Some(n))
                {
                    continue;
                }
                if r.supertypes(id).iter().any(|s| out.contains(s)) {
                    out.push(id);
                    grew = true;
                }
            }
        }
        if !grew {
            return out;
        }
    }
}

/// An occurrence of the old name that cannot be judged, inside an element that specializes or
/// redefines the renamed element (or its owner): it may be a reference the rename would leave behind.
pub(super) fn unjudged_in_specializing_scope(
    p: &Project,
    scan: &super::refscan::Scan,
    decls: &[Eid],
) -> Option<String> {
    let r = crate::resolve::Resolver::new(&p.ws);
    let mut roots: Vec<Eid> = decls.to_vec();
    roots.extend(decls.iter().filter_map(|&d| p.ws.owner(d)));
    let specializes = |start: Eid| -> bool {
        let mut seen = std::collections::HashSet::new();
        let mut stack = vec![start];
        while let Some(e) = stack.pop() {
            if !seen.insert(e) {
                continue;
            }
            if e != start && roots.contains(&e) {
                return true;
            }
            stack.extend(r.supertypes(e));
        }
        false
    };
    for (uri, off) in &scan.unresolved {
        let Some(doc) = p.doc_by_uri(uri) else {
            continue;
        };
        // The innermost element containing the token, then its owners.
        let mut inner: Option<usize> = None;
        for (i, e) in doc.tree.elements.iter().enumerate() {
            if e.span.start <= *off
                && *off < e.span.end
                && inner.is_none_or(|j| doc.tree.elements[j].span.start <= e.span.start)
            {
                inner = Some(i);
            }
        }
        let mut cur = inner;
        while let Some(i) = cur {
            if specializes(Eid {
                doc: doc.slot,
                el: i as u32,
            }) {
                let line = doc.text[..*off].matches('\n').count() + 1;
                return Some(format!(
                    "The name at {}:{line} cannot be resolved and sits in a scope that specializes or redefines the element; it may refer to it, so the rename would leave it behind. Nothing was changed.",
                    file_name(uri)
                ));
            }
            cur = doc.tree.elements[i].owner;
        }
    }
    None
}

pub(super) fn plan_rename(p: &Project, element: Eid, new_name: &str) -> PlanResult {
    let doc = p.check_element(element)?;
    let el = p.el(element);
    let Some(old) = el.name.clone() else {
        return refuse(format!("{} has no name to change.", p.describe(element)));
    };
    let Some(name_span) = el.name_span.filter(|_| !el.name_implicit) else {
        return refuse(format!("{} has no name to change.", p.describe(element)));
    };
    if new_name.is_empty() || new_name.chars().any(|c| c.is_control()) {
        return refuse("The new name must be a single line of text and not empty.");
    }
    if new_name == old {
        return refuse(format!("The element is already named '{new_name}'."));
    }
    let all = el
        .qualified_name
        .as_ref()
        .map(|qn| p.ws.with_qualified_name(qn))
        .unwrap_or_default()
        .into_iter()
        // An element of the same name in a dependency (another project) is another element.
        .filter(|&d| d == element || p.doc_of(d).is_some())
        .collect::<Vec<_>>();
    let decls: Vec<Eid> = if all.len() > 1 && all.contains(&element) {
        all
    } else {
        vec![element]
    };
    for &d in &decls {
        if d == element {
            continue;
        }
        p.check_element(d)?;
        if p.el(d)
            .name_span
            .filter(|_| !p.el(d).name_implicit)
            .is_none()
        {
            return refuse(format!("{} has no name to change.", p.describe(d)));
        }
    }
    // Packages are split over files and renamed as one. Two other elements with one name are two
    // elements: a reference finds only the first, so neither can be renamed for certain.
    if decls.len() > 1 && decls.iter().any(|&d| !is_namespace(&p.el(d).kind)) {
        let at: Vec<String> = decls.iter().map(|&d| location(p, d)).collect();
        return refuse(format!(
            "{} elements have the name {} ({}), so the rename is not certain. Rename the one you mean in the text first. Nothing was changed.",
            decls.len(),
            el.qualified_name.as_deref().unwrap_or(&old),
            at.join(", ")
        ));
    }
    if let Some(clash) = collides(p, element, &decls, new_name) {
        let scope =
            p.ws.owner(element)
                .map_or("this scope".to_string(), |o| p.describe(o));
        return refuse(format!(
            "Cannot rename to '{new_name}': {scope} already has a member with that name ({clash})."
        ));
    }
    let quoted = quote_name(new_name);
    // Features that redefine a target without naming themselves carry its name: references to them
    // (also in feature chains) are references to the renamed name.
    let targets = with_implicit_redefiners(p, &decls);
    let scan = scan_references(p, &targets, false);
    if let Some(msg) = unjudged_in_specializing_scope(p, &scan, &decls) {
        return refuse(msg);
    }
    let mut edits: Vec<TextEdit> = Vec::new();
    let mut seen = std::collections::HashSet::new();
    let mut put = |uri: &str, start: usize, end: usize| {
        if seen.insert((uri.to_string(), start)) {
            edits.push(TextEdit {
                uri: uri.to_string(),
                start,
                end,
                new_text: quoted.clone(),
            });
        }
    };
    for &d in &decls {
        let s = p.el(d).name_span.unwrap_or(name_span);
        put(p.ws.uri(d.doc), s.start, s.end);
    }
    for r in &scan.replacements {
        put(&p.docs[r.doc].uri, r.tok.start, r.tok.end);
    }
    let _ = doc;
    let n = scan.replacements.len();
    let n_decl = if decls.len() > 1 {
        format!(" in {} declarations", decls.len())
    } else {
        String::new()
    };
    let texts = p.validate(&edits)?;
    check_resolution_preserved(p, &edits, &texts, None)?;
    let mut affected: Vec<String> = decls
        .iter()
        .filter_map(|&d| p.id_of(d).map(String::from))
        .collect();
    for r in &scan.replacements {
        if let Some(id) = p.id_of(r.holder) {
            if !affected.iter().any(|a| a == id) {
                affected.push(id.to_string());
            }
        }
    }
    let mut plan = Plan {
        reads: p.docs.iter().map(|d| d.uri.clone()).collect(),
        description: format!(
            "Rename {} to {quoted}{n_decl} ({n} reference{} updated)",
            p.describe(element),
            if n == 1 { "" } else { "s" }
        ),
        edits,
        affected_ids: affected,
        sidecar: decls
            .iter()
            .filter_map(|&d| p.id_of(d))
            .map(|id| SidecarChange::Rename {
                id: id.to_string(),
                new_name: new_name.to_string(),
            })
            .collect(),
        unjudged: scan.unjudged.len(),
        unjudged_at: scan
            .unjudged
            .iter()
            .take(5)
            .map(|(u, off)| {
                let (l, c) = p
                    .doc_by_uri(u)
                    .map_or((0, 0), |d| unjudged_position(&d.text, *off));
                (u.clone(), l, c)
            })
            .collect(),
        skipped_documents: scan.skipped.clone(),
        ..Plan::default()
    };
    attach_rename_diagrams(&mut plan, p, &scan, el.qualified_name.as_deref(), new_name);
    if el.qualified_name.is_some() {
        plan.follows.push(super::Followable::Rename {
            names: vec![super::RenamedName {
                uri: p.ws.uri(element.doc).to_string(),
                start: name_span.start,
                new_name: new_name.to_string(),
            }],
            edits: plan.edits.clone(),
        });
    }
    Ok(plan)
}

/// The version 1 diagram files, the `diagrams.toml` lists (and, in a dependent, the version 2 hints) that follow a rename.
fn attach_rename_diagrams(
    plan: &mut Plan,
    p: &Project,
    scan: &super::refscan::Scan,
    qn: Option<&str>,
    new_name: &str,
) {
    if p.diagrams.is_empty() {
        return;
    }
    let quoted = quote_name(new_name);
    match qn {
        Some(qn) => {
            let old_segs = split_qualified(qn);
            let mut new_segs = old_segs[..old_segs.len() - 1].to_vec();
            new_segs.push(new_name.to_string());
            let ends = diagrams::ends_rewrites(p, scan, &|_, _| true, &|ch, text| {
                diagrams::swapped_text(ch, text, &|_| quoted.clone())
            });
            let map = |s: &str| diagrams::map_prefix(&old_segs, &new_segs, s);
            diagrams::attach(plan, p, Some((&map, &ends)));
            diagrams::attach_list(plan, p, &map);
        }
        None => diagrams::attach(plan, p, None),
    }
}

fn unjudged_position(text: &str, off: usize) -> (usize, usize) {
    let before = &text[..off.min(text.len())];
    let line = before.matches('\n').count();
    let start = before.rfind('\n').map_or(0, |i| i + 1);
    (line, before[start..].encode_utf16().count())
}

/// Whether several declarations of one name are parts of one element (a package split over files).
pub(super) fn is_namespace(kind: &str) -> bool {
    kind.ends_with("package") || kind == "namespace"
}
