//! Reference scanner (port of `src/edit/refscan.ts`): finds every reference to an element by
//! locating the reference texts of each declaration as token runs and resolving each segment.

use super::decl::{declaration_tokens, find_runs};
use super::text::is_name;
use super::{Doc, Project};
use crate::lexer::Token;
use crate::model::names::{quote_name, split_qualified, unquote_name};
use crate::model::{Element, ElementId};
use crate::resolve::Resolver;
use crate::syntax_kind::SyntaxKind;
use crate::workspace::Eid;
use std::collections::{HashMap, HashSet};

/// One reference found in a declaration, with what each of its segments resolves to.
pub struct Visit<'a> {
    pub doc: &'a Doc,
    pub holder: ElementId,
    /// The name tokens of the run, one per segment.
    pub names: Vec<Token>,
    pub resolved: Vec<Option<Eid>>,
    /// Start of the whole reference (its first token).
    pub run_start: usize,
    /// The reference text as written in the declaration (one of the element's `ends`, a type name, ...).
    pub ref_text: String,
    /// The reference is an end of a relationship statement (`connect a to b`).
    pub is_end: bool,
    /// Every token of the run (names and the `::` between them).
    pub run_toks: Vec<Token>,
}

/// The `<short>` name token of a declaration, found in its tokens.
pub fn short_name_token(doc: &Doc, el: &Element) -> Option<Token> {
    let toks = declaration_tokens(doc, el);
    let limit = el.name_span.map_or(usize::MAX, |n| n.start);
    toks.windows(3)
        .find(|w| {
            w[0].start < limit
                && w[0].kind == SyntaxKind::Lt
                && is_name(&w[1])
                && w[2].kind == SyntaxKind::Gt
        })
        .map(|w| w[1])
}

fn ref_texts(e: &Element) -> Vec<(String, bool, bool)> {
    let mut out: Vec<(String, bool, bool)> = Vec::new();
    let mut add = |texts: &[String], is_end: bool| {
        for t in texts {
            if !t.is_empty() && !out.iter().any(|(o, _, _)| o == t) {
                out.push((t.clone(), false, is_end));
            }
        }
    };
    add(&e.type_names, false);
    add(&e.payload_types, false);
    add(&e.specializes, false);
    add(&e.subsets, false);
    add(&e.redefines, false);
    add(&e.references, false);
    add(&e.ends, true);
    if let Some(a) = &e.alias_for {
        add(std::slice::from_ref(a), false);
    }
    if let Some(i) = &e.import_info {
        if !out.iter().any(|(o, _, _)| *o == i.target) {
            out.push((i.target.clone(), true, false));
        }
    }
    out
}

fn resolve_prefixes(
    r: &Resolver,
    segs: &[String],
    scope: Eid,
    targets: &HashSet<Eid>,
    holder: Eid,
) -> Vec<Option<Eid>> {
    let mut out: Vec<Option<Eid>> = Vec::new();
    for i in 0..segs.len() {
        if segs[i] == "$" {
            out.push(None);
            continue;
        }
        let prefix = segs[..=i]
            .iter()
            .map(|s| if s == "$" { s.clone() } else { quote_name(s) })
            .collect::<Vec<_>>()
            .join("::");
        let cands = r.resolve_all_for(&prefix, scope, holder);
        let mut found = cands
            .iter()
            .find(|c| targets.contains(c) && **c != holder)
            .or(cands.iter().find(|c| **c != holder))
            .copied();
        if found.is_none() && i > 0 {
            if let Some(prev) = out[i - 1] {
                found = r
                    .inherited_members(prev)
                    .into_iter()
                    .map(|m| m.member)
                    .find(|&m| {
                        let e = r.workspace().el(m);
                        !e.name_implicit
                            && e.kind != "import"
                            && e.kind != "alias"
                            && (e.name.as_deref() == Some(&segs[i])
                                || e.short_name.as_deref() == Some(&segs[i]))
                    });
            }
        }
        out.push(found);
    }
    out
}

/// Visit every reference of every clean workspace document. Returns the skipped documents
/// (those with syntax errors).
pub fn walk_references(
    p: &Project,
    targets: &HashSet<Eid>,
    mut visit: impl FnMut(Visit),
    mut on_element: impl FnMut(&Doc, ElementId),
) -> Vec<String> {
    let r = Resolver::new(&p.ws);
    let mut skipped = Vec::new();
    for doc in &p.docs {
        if doc.errors > 0 {
            skipped.push(doc.uri.clone());
            continue;
        }
        for (ei, e) in doc.tree.elements.iter().enumerate() {
            on_element(doc, ei);
            let refs = ref_texts(e);
            if refs.is_empty() {
                continue;
            }
            let toks = declaration_tokens(doc, e);
            let own: Vec<usize> = e
                .name_span
                .filter(|_| !e.name_implicit)
                .map(|n| n.start)
                .into_iter()
                .chain(short_name_token(doc, e).map(|t| t.start))
                .collect();
            let scope_el = if e.name_implicit {
                Some(ei)
            } else {
                e.owner.or(Some(ei))
            };
            let scope = Eid {
                doc: doc.slot,
                el: scope_el.unwrap_or(ei) as u32,
            };
            for (text, allow_follow, is_end) in refs {
                let segs = split_qualified(&text);
                let runs: Vec<_> = find_runs(&doc.text, &toks, &text, allow_follow)
                    .into_iter()
                    .filter(|run| !run.toks.iter().any(|t| own.contains(&t.start)))
                    .collect();
                if runs.is_empty() {
                    continue;
                }
                let resolved = resolve_prefixes(
                    &r,
                    &segs,
                    scope,
                    targets,
                    Eid {
                        doc: doc.slot,
                        el: ei as u32,
                    },
                );
                for run in runs {
                    let names: Vec<Token> =
                        run.toks.iter().filter(|t| is_name(t)).copied().collect();
                    if names.len() != segs.len() {
                        continue;
                    }
                    visit(Visit {
                        doc,
                        holder: ei,
                        names,
                        resolved: resolved.clone(),
                        run_start: run.toks[0].start,
                        ref_text: text.clone(),
                        is_end,
                        run_toks: run.toks.clone(),
                    });
                }
            }
        }
    }
    skipped
}

pub struct Replacement {
    pub doc: usize,
    pub tok: Token,
    pub holder: Eid,
    pub run_start: usize,
    /// Index of the token's segment in the written reference.
    pub seg: usize,
}

/// A relationship end whose written text contains a replaced token.
pub struct EndsChange {
    pub holder: Eid,
    pub old_text: String,
    pub tokens: Vec<Token>,
    pub replaced: HashSet<usize>,
}

#[derive(Default)]
pub struct Scan {
    pub replacements: Vec<Replacement>,
    pub ends_changes: Vec<EndsChange>,
    /// Count of tokens that read like the old name but could not be judged.
    pub unjudged: Vec<(String, usize)>,
    /// Declaration reference segments with a wanted name that resolve to nothing (uri, offset).
    pub unresolved: Vec<(String, usize)>,
    pub skipped: Vec<String>,
}

pub fn scan_references(p: &Project, targets: &[Eid], include_short_names: bool) -> Scan {
    let tset: HashSet<Eid> = targets.iter().copied().collect();
    let mut wanted: HashSet<String> = HashSet::new();
    for &t in targets {
        let e = p.el(t);
        if let Some(n) = &e.name {
            wanted.insert(n.clone());
        }
        if include_short_names {
            if let Some(s) = &e.short_name {
                wanted.insert(s.clone());
            }
        }
    }
    let mut scan = Scan::default();
    let mut judged: HashSet<(String, usize)> = HashSet::new();
    let mut decl_names: HashSet<(String, usize)> = HashSet::new();
    let mut docs_seen: Vec<String> = Vec::new();
    let skipped = {
        let (judged_ref, scan_ref, docs_ref, decl_ref) =
            (&mut judged, &mut scan, &mut docs_seen, &mut decl_names);
        let cell = std::cell::RefCell::new((judged_ref, scan_ref, docs_ref, decl_ref));
        walk_references(
            p,
            &tset,
            |v| {
                let mut g = cell.borrow_mut();
                let mut replaced: HashSet<usize> = HashSet::new();
                for (i, tok) in v.names.iter().enumerate() {
                    let Some(r) = v.resolved[i] else {
                        if wanted.contains(&unquote_name(tok.text(&v.doc.text))) {
                            g.1.unresolved.push((v.doc.uri.clone(), tok.start));
                        }
                        continue;
                    };
                    g.0.insert((v.doc.uri.clone(), tok.start));
                    let re = p.el(r);
                    let n = unquote_name(tok.text(&v.doc.text));
                    let matches = re.name.as_deref() == Some(&n)
                        || (include_short_names && re.short_name.as_deref() == Some(&n));
                    if tset.contains(&r) && matches {
                        replaced.insert(tok.start);
                        let di = p.docs.iter().position(|d| d.uri == v.doc.uri).unwrap_or(0);
                        g.1.replacements.push(Replacement {
                            doc: di,
                            tok: *tok,
                            holder: Eid {
                                doc: v.doc.slot,
                                el: v.holder as u32,
                            },
                            run_start: v.run_start,
                            seg: i,
                        });
                    }
                }
                if v.is_end && !replaced.is_empty() {
                    g.1.ends_changes.push(EndsChange {
                        holder: Eid {
                            doc: v.doc.slot,
                            el: v.holder as u32,
                        },
                        old_text: v.ref_text.clone(),
                        tokens: v.run_toks.clone(),
                        replaced,
                    });
                }
            },
            |doc, ei| {
                let mut g = cell.borrow_mut();
                if !g.2.contains(&doc.uri) {
                    g.2.push(doc.uri.clone());
                }
                let e = &doc.tree.elements[ei];
                if let Some(n) = e.name_span.filter(|_| !e.name_implicit) {
                    g.3.insert((doc.uri.clone(), n.start));
                }
                if let Some(t) = short_name_token(doc, e) {
                    g.3.insert((doc.uri.clone(), t.start));
                }
            },
        )
    };
    scan.skipped = skipped;
    for uri in &docs_seen {
        let Some(doc) = p.doc_by_uri(uri) else {
            continue;
        };
        for t in &doc.toks {
            if !is_name(t)
                || judged.contains(&(uri.clone(), t.start))
                || decl_names.contains(&(uri.clone(), t.start))
            {
                continue;
            }
            if wanted.contains(&unquote_name(t.text(&doc.text))) {
                scan.unjudged.push((uri.clone(), t.start));
            }
        }
    }
    scan
}

/// Only references written inside this element (or a merged declaration of it) are recorded.
pub struct Within {
    pub eid: Eid,
    pub qn: Option<String>,
    pub kind: String,
}

/// A recorded resolution: what a reference segment resolves to, by declaration position.
pub struct Seen {
    pub text: String,
    pub desc: String,
    pub decls: Vec<(String, usize)>,
}

fn decls_of(p: &Project, e: Eid) -> Vec<(String, usize)> {
    let el = p.el(e);
    let all = el
        .qualified_name
        .as_ref()
        .map(|qn| p.ws.with_qualified_name(qn))
        .unwrap_or_default();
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

/// What every reference the scanner can resolve resolves to, keyed by (uri, token start, segment).
pub fn snapshot(p: &Project, within: Option<&Within>) -> HashMap<(String, usize, usize), Seen> {
    let mut out = HashMap::new();
    let none = HashSet::new();
    walk_references(
        p,
        &none,
        |v| {
            if let Some(w) = within {
                let tree = &v.doc.tree;
                let mut x = Some(v.holder);
                let mut inside = false;
                while let Some(i) = x {
                    let e = &tree.elements[i];
                    inside |= match &w.qn {
                        Some(qn) => e.qualified_name.as_ref() == Some(qn) && e.kind == w.kind,
                        None => {
                            w.eid
                                == Eid {
                                    doc: v.doc.slot,
                                    el: i as u32,
                                }
                        }
                    };
                    x = e.owner;
                }
                if !inside {
                    return;
                }
            }
            for (i, tok) in v.names.iter().enumerate() {
                let Some(r) = v.resolved[i] else { continue };
                let text = v.names[..=i]
                    .iter()
                    .map(|t| t.text(&v.doc.text))
                    .collect::<Vec<_>>()
                    .join("::");
                let re = p.el(r);
                out.insert(
                    (v.doc.uri.clone(), tok.start, i),
                    Seen {
                        text,
                        desc: re
                            .qualified_name
                            .clone()
                            .or_else(|| re.name.clone())
                            .unwrap_or_else(|| re.kind.clone()),
                        decls: decls_of(p, r),
                    },
                );
            }
        },
        |_, _| {},
    );
    out
}
