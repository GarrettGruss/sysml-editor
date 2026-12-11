//! Duplicate (port of `src/edit/duplicate.ts`, design D108): copy the declaration text of one or
//! more elements into an owner (the same one by default) under a unique name, with or without
//! owned contents and the copy's own outgoing references.

use super::decl::decl_start;
use super::insert::{insert_decls, name_clash};
use super::nest::nest_family;
use super::refscan::{short_name_token, walk_references};
use super::text::line_indent;
use super::{refuse, PlanResult, Position, Project, SidecarChange};
use crate::model::names::quote_name;
use crate::workspace::Eid;
use std::collections::{HashMap, HashSet};

/// Options of a duplication.
pub(super) struct DuplicateOptions {
    /// Where the copies go; each element's own owner when absent.
    pub owner: Option<Eid>,
    pub with_contents: bool,
    pub with_references: bool,
    /// The name of the copy; only for a single element.
    pub name: Option<String>,
}

impl Default for DuplicateOptions {
    fn default() -> Self {
        DuplicateOptions {
            owner: None,
            with_contents: true,
            with_references: true,
            name: None,
        }
    }
}

fn is_package(kind: &str) -> bool {
    kind == "package" || kind.ends_with(" package")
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

/// Why `owner` cannot own a copy of `el`, or None.
pub(super) fn duplicate_owner_problem(p: &Project, el: Eid, owner: Eid) -> Option<String> {
    if inside(p, owner, el) {
        return Some(format!("{} cannot be copied into itself.", p.describe(el)));
    }
    let eo = p.ws.owner(el);
    let (ek, ok) = (&p.el(el).kind, &p.el(owner).kind);
    if Some(owner) == eo || is_package(ok) {
        return None;
    }
    let fam = nest_family(ek);
    if (fam.is_some() && nest_family(ok) == fam) || eo.is_some_and(|o| p.el(o).kind == *ok) {
        return None;
    }
    Some(format!("A {ok} cannot own a {ek}."))
}

fn is_name_char(c: char) -> bool {
    !(c.is_whitespace() || matches!(c, ';' | '{' | '[' | ','))
}

/// `[^\s;{[,]+(?:\s*,\s*[^\s;{[,]+)*` at `i`; the end index.
fn ref_name(cs: &[char], mut i: usize) -> Option<usize> {
    let start = i;
    while i < cs.len() && is_name_char(cs[i]) {
        i += 1;
    }
    if i == start {
        return None;
    }
    loop {
        let mut j = i;
        while j < cs.len() && cs[j].is_whitespace() {
            j += 1;
        }
        if j >= cs.len() || cs[j] != ',' {
            return Some(i);
        }
        j += 1;
        while j < cs.len() && cs[j].is_whitespace() {
            j += 1;
        }
        let k = j;
        while j < cs.len() && is_name_char(cs[j]) {
            j += 1;
        }
        if j == k {
            return Some(i);
        }
        i = j;
    }
}

fn skip_ws(cs: &[char], mut i: usize) -> usize {
    while i < cs.len() && cs[i].is_whitespace() {
        i += 1;
    }
    i
}

fn starts_with_at(cs: &[char], i: usize, s: &str) -> bool {
    s.chars()
        .enumerate()
        .all(|(k, c)| cs.get(i + k) == Some(&c))
}

/// The end of a reference clause (`: T`, `:> A, B`, `specializes A`, `defined by T`) starting at `i`.
fn clause_at(cs: &[char], i: usize) -> Option<usize> {
    // `\s*(?:::>|:>>|:>|:)\s*NAME`
    let j = skip_ws(cs, i);
    for op in ["::>", ":>>", ":>", ":"] {
        if starts_with_at(cs, j, op) {
            let k = skip_ws(cs, j + op.len());
            if let Some(e) = ref_name(cs, k) {
                return Some(e);
            }
        }
    }
    // `\s+(?:specializes|subsets|redefines|references|defined\s+by)\s+NAME`
    if i < cs.len() && cs[i].is_whitespace() {
        let j = skip_ws(cs, i);
        for kw in ["specializes", "subsets", "redefines", "references"] {
            if starts_with_at(cs, j, kw) {
                let k = j + kw.len();
                if k < cs.len() && cs[k].is_whitespace() {
                    if let Some(e) = ref_name(cs, skip_ws(cs, k)) {
                        return Some(e);
                    }
                }
            }
        }
        if starts_with_at(cs, j, "defined") {
            let k = j + "defined".len();
            if k < cs.len() && cs[k].is_whitespace() {
                let m = skip_ws(cs, k);
                if starts_with_at(cs, m, "by") {
                    let n = m + 2;
                    if n < cs.len() && cs[n].is_whitespace() {
                        if let Some(e) = ref_name(cs, skip_ws(cs, n)) {
                            return Some(e);
                        }
                    }
                }
            }
        }
    }
    None
}

fn strip_ref_clauses(header: &str) -> String {
    let cs: Vec<char> = header.chars().collect();
    let mut out = String::new();
    let mut i = 0;
    while i < cs.len() {
        match clause_at(&cs, i) {
            Some(e) if e > i => i = e,
            _ => {
                out.push(cs[i]);
                i += 1;
            }
        }
    }
    out
}

fn copy_text(
    p: &Project,
    el: Eid,
    name: &str,
    with_contents: bool,
    with_references: bool,
) -> Option<String> {
    let doc = p.doc_of(el)?;
    let text = &doc.text;
    let e = p.el(el);
    let ds = decl_start(doc, e);
    let end = e.span.end;
    let ns = e.name_span?;
    struct Op {
        start: usize,
        end: usize,
        text: String,
    }
    let mut ops = vec![Op {
        start: ns.start,
        end: ns.end,
        text: quote_name(name),
    }];
    if let Some(t) = short_name_token(doc, e) {
        let mut s = t.start;
        let e1 = t.end;
        if s > 0 && text.as_bytes()[s - 1] == b'<' {
            s -= 1;
        }
        let mut e2 = if text.as_bytes().get(e1) == Some(&b'>') {
            e1 + 1
        } else {
            e1
        };
        while text.as_bytes().get(e2) == Some(&b' ') {
            e2 += 1;
        }
        ops.push(Op {
            start: s,
            end: e2,
            text: String::new(),
        });
    }
    let header_end = match e.body_span {
        Some(b) => b.start,
        None => {
            let upto = (end + 1).min(text.len());
            match text[..upto].rfind(';') {
                Some(i) if i >= ns.end => i,
                _ => end,
            }
        }
    };
    if !with_references {
        let from = ns.end;
        if from <= header_end {
            let header = &text[from..header_end];
            let stripped = strip_ref_clauses(header);
            if stripped != header {
                ops.push(Op {
                    start: from,
                    end: header_end,
                    text: stripped,
                });
            }
        }
    }
    if !with_contents {
        if let Some(b) = e.body_span {
            let mut s = b.start;
            while s > ds && matches!(text.as_bytes()[s - 1], b' ' | b'\t') {
                s -= 1;
            }
            ops.push(Op {
                start: s,
                end: b.end,
                text: ";".into(),
            });
        }
    }
    ops.sort_by_key(|o| std::cmp::Reverse(o.start));
    let mut out = text[..end].to_string();
    for o in &ops {
        out = format!(
            "{}{}{}",
            &out[..o.start],
            o.text,
            &out[o.end.min(out.len())..]
        );
    }
    let mut out = out[ds..].to_string();
    // Continuation lines carry the original's indentation; the inserter adds the target's.
    let indent = line_indent(text, ds);
    if !indent.is_empty() {
        out = out
            .split('\n')
            .enumerate()
            .map(|(i, l)| {
                if i > 0 {
                    l.strip_prefix(indent.as_str()).unwrap_or(l)
                } else {
                    l
                }
            })
            .collect::<Vec<_>>()
            .join("\n");
    }
    let out = out.replace("\r\n", "\n");
    // `/\s+;$/` becomes `;`
    Some(match out.strip_suffix(';') {
        Some(body) if body.ends_with(char::is_whitespace) => {
            format!("{};", body.trim_end())
        }
        _ => out,
    })
}

struct Item {
    text: String,
}

pub(super) fn plan_duplicate(p: &Project, elements: &[Eid], opts: &DuplicateOptions) -> PlanResult {
    if elements.is_empty() {
        return refuse("Select at least one element to duplicate.");
    }
    let mut unique: Vec<Eid> = Vec::new();
    for &e in elements {
        if !unique.contains(&e) {
            unique.push(e);
        }
    }
    // An element inside another selected one is copied with it.
    let chosen: Vec<Eid> = if opts.with_contents {
        unique
            .iter()
            .copied()
            .filter(|&e| !unique.iter().any(|&o| o != e && inside(p, e, o)))
            .collect()
    } else {
        unique.clone()
    };
    if opts.name.is_some() && chosen.len() > 1 {
        return refuse("A name can only be given when one element is duplicated.");
    }
    let mut taken: HashMap<Eid, HashSet<String>> = HashMap::new();
    let mut by_owner: Vec<(Eid, Vec<Item>)> = Vec::new();
    let mut copy_of: HashMap<Eid, (Eid, String)> = HashMap::new();
    for &el in &chosen {
        p.check_element(el)?;
        let e = p.el(el);
        let d = p.describe(el);
        let Some(ename) = e.name.clone().filter(|_| !e.name_implicit) else {
            return refuse(format!(
                "{d} has no name of its own, so it cannot be duplicated."
            ));
        };
        if e.kind == "import" || e.kind == "expose" {
            return refuse(format!("An {} cannot be duplicated.", e.kind));
        }
        let Some(owner) = opts.owner.or_else(|| p.ws.owner(el)) else {
            return refuse(format!(
                "{d} is a top-level element; choose an owner to copy it into."
            ));
        };
        if let Some(problem) = duplicate_owner_problem(p, el, owner) {
            return refuse(problem);
        }
        let used = taken.entry(owner).or_default();
        let name = match &opts.name {
            Some(n) => {
                if let Some(clash) = name_clash(p, Some(owner), &[Some(n)], None) {
                    return refuse(clash);
                }
                n.clone()
            }
            None => {
                let mut n = 1;
                loop {
                    let cand = if n == 1 {
                        format!("{ename}_copy")
                    } else {
                        format!("{ename}_copy{n}")
                    };
                    if !used.contains(&cand)
                        && name_clash(p, Some(owner), &[Some(&cand)], None).is_none()
                    {
                        break cand;
                    }
                    n += 1;
                    if n > 1000 {
                        return refuse(format!("No free name was found for a copy of {d}."));
                    }
                }
            }
        };
        used.insert(name.clone());
        let Some(text) = copy_text(p, el, &name, opts.with_contents, opts.with_references) else {
            return refuse(format!("{d} could not be copied."));
        };
        let item = Item { text };
        match by_owner.iter_mut().find(|(o, _)| *o == owner) {
            Some((_, v)) => v.push(item),
            None => by_owner.push((owner, vec![item])),
        }
        copy_of.insert(el, (owner, name));
    }
    let mut edits = Vec::new();
    for (owner, items) in &by_owner {
        let odoc = p.check_element(*owner)?;
        let texts: Vec<String> = items.iter().map(|i| i.text.clone()).collect();
        edits.extend(insert_decls(
            odoc,
            owner.el as usize,
            &texts,
            &Position::End,
            None,
        )?);
    }
    let what = if chosen.len() == 1 {
        p.describe(chosen[0])
    } else {
        format!("{} elements", chosen.len())
    };
    let mut affected: Vec<Eid> = chosen.clone();
    affected.extend(by_owner.iter().map(|(o, _)| *o));
    let mut plan = p.finish(edits, &affected, format!("Duplicate {what}"))?;
    let texts = p.validate(&plan.edits)?;
    let created: Vec<(Eid, Eid, String)> = chosen
        .iter()
        .map(|&el| {
            let (o, n) = &copy_of[&el];
            (el, *o, n.clone())
        })
        .collect();
    let qn_of = |owner: Eid, name: &str| {
        p.el(owner)
            .qualified_name
            .as_ref()
            .map(|q| format!("{q}::{}", quote_name(name)))
    };
    let names: Vec<Option<String>> = created.iter().map(|(_, o, n)| qn_of(*o, n)).collect();
    let moved = created.iter().any(|(el, o, _)| Some(*o) != p.ws.owner(*el));
    if moved {
        if created
            .iter()
            .enumerate()
            .any(|(i, (el, o, _))| names[i].is_none() && Some(*o) != p.ws.owner(*el))
        {
            return refuse(
                "The target has no name, so the copy could not be checked; nothing was changed.",
            );
        }
        let scratch = p.with_texts(&texts);
        for (i, (el, o, _)) in created.iter().enumerate() {
            if Some(*o) == p.ws.owner(*el) {
                continue;
            }
            let new_qn = names[i].clone().unwrap_or_default();
            let copy = scratch.ws.with_qualified_name(&new_qn).first().copied();
            let orig = p.el(*el).qualified_name.clone();
            let (Some(copy), Some(orig)) = (copy, orig) else {
                return refuse("The copy could not be checked; nothing was changed.");
            };
            // A reference to something inside the original must reach the matching element
            // inside the copy.
            let expect = |q: Option<String>| -> Option<String> {
                match q {
                    Some(q) if q == orig || q.starts_with(&format!("{orig}::")) => {
                        Some(format!("{new_qn}{}", &q[orig.len()..]))
                    }
                    other => other,
                }
            };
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
                    if inside(p, h, *el) {
                        before.push(
                            v.resolved
                                .iter()
                                .map(|r| expect(r.and_then(|x| p.el(x).qualified_name.clone())))
                                .collect(),
                        );
                    }
                },
                |_, _| {},
            );
            let mut now: Vec<Vec<Option<String>>> = Vec::new();
            walk_references(
                &scratch,
                &none,
                |v| {
                    let h = Eid {
                        doc: v.doc.slot,
                        el: v.holder as u32,
                    };
                    if inside(&scratch, h, copy) {
                        now.push(
                            v.resolved
                                .iter()
                                .map(|r| r.and_then(|x| scratch.el(x).qualified_name.clone()))
                                .collect(),
                        );
                    }
                },
                |_, _| {},
            );
            if before != now {
                return refuse(format!(
                    "The copy of {} would refer to different elements from {}; nothing was changed. Use qualified names or choose another owner.",
                    p.describe(*el),
                    p.describe(*o)
                ));
            }
        }
    }
    for (el, o, n) in &created {
        plan.sidecar.push(SidecarChange::Create {
            owner: p.id_of(*o).unwrap_or_default().to_string(),
            kind: p.el(*el).kind.clone(),
            name: Some(n.clone()),
        });
    }
    if names.iter().any(Option::is_none) {
        return Ok(plan);
    }
    plan.created = names.iter().flatten().cloned().collect();
    plan.created_for = Some(
        elements
            .iter()
            .map(|e| {
                created
                    .iter()
                    .position(|(x, _, _)| x == e)
                    .map(|i| names[i].clone().unwrap_or_default())
            })
            .collect(),
    );
    Ok(plan)
}
