//! Find and replace over the model (port of `src/edit/find-replace.ts`, design D101). Names go through
//! the same reference scan as the rename planner (one scan, one parse per changed file and one
//! resolution check for all matches); documentation changes only the text inside `doc` comments.
//! The scope defaults to names. Diagram files are not handled here.

use super::comment::{escape_terminator, unescape_terminator};
use super::diagrams;
use super::refscan::scan_references;
use super::rename::{check_resolution_preserved, collides_with, location};
use super::text::is_block_comment;
use super::{refuse, Plan, PlanResult, Project, SidecarChange, TextEdit};
use crate::model::names::{quote_name, split_qualified, unquote_name};
use crate::workspace::Eid;
use serde::Serialize;
use std::collections::{HashMap, HashSet};

/// Which texts a find and replace looks at.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub enum Scope {
    #[default]
    Names,
    Documentation,
    Both,
}

impl Scope {
    pub fn parse(s: Option<&str>) -> Scope {
        match s {
            Some("documentation") => Scope::Documentation,
            Some("both") => Scope::Both,
            _ => Scope::Names,
        }
    }
}

#[derive(Debug, Clone, Default)]
pub struct FindReplaceOptions {
    pub find: String,
    pub replace: String,
    pub scope: Scope,
    pub match_case: bool,
    pub whole_word: bool,
}

/// One planned change, listed in the preview.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct FindReplaceItem {
    /// Stable across preview and plan: `name:<qualified name or uri#offset>` or `doc:<uri>#<offset>`.
    pub id: String,
    pub kind: &'static str,
    pub element: String,
    #[serde(rename = "oldText")]
    pub old_text: String,
    #[serde(rename = "newText")]
    pub new_text: String,
    pub uri: String,
    /// 0-based.
    pub line: usize,
}

/// The result of a preview: the list of planned changes, or the reason there are none to plan.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(untagged)]
pub enum FindReplacePreview {
    Items {
        ok: bool,
        items: Vec<FindReplaceItem>,
        /// Matches in read-only (library) files, which are never changed.
        #[serde(rename = "skippedReadOnly")]
        skipped_read_only: usize,
        /// Files with syntax errors that hold matches and are skipped.
        #[serde(rename = "skippedFiles")]
        skipped_files: Vec<String>,
    },
    Refused {
        ok: bool,
        reason: String,
        #[serde(skip_serializing_if = "Option::is_none")]
        clashes: Option<Vec<String>>,
    },
}

struct Match {
    item: FindReplaceItem,
    /// Name items: every declaration of the element (a namespace declared in several files).
    decls: Vec<Eid>,
    new_name: String,
    /// Documentation items: the edit and the doc element.
    edit: Option<(TextEdit, Eid)>,
}

struct Collected {
    matches: Vec<Match>,
    skipped_read_only: usize,
    skipped_files: Vec<String>,
}

fn fold(c: char) -> char {
    let mut l = c.to_lowercase();
    match (l.next(), l.next()) {
        (Some(x), None) => x,
        _ => c,
    }
}

fn is_word(c: char) -> bool {
    c.is_alphabetic() || c.is_numeric() || c == '_'
}

/// Non-overlapping matches of the literal `find` in `s`, left to right (byte ranges).
fn find_all(s: &str, o: &FindReplaceOptions) -> Vec<(usize, usize)> {
    let pat: Vec<char> = o.find.chars().collect();
    let eq = |a: char, b: char| {
        if o.match_case {
            a == b
        } else {
            fold(a) == fold(b)
        }
    };
    let chars: Vec<(usize, char)> = s.char_indices().collect();
    let mut out = Vec::new();
    let mut i = 0;
    while i + pat.len() <= chars.len() {
        if pat.iter().enumerate().all(|(k, &c)| eq(chars[i + k].1, c)) {
            let start = chars[i].0;
            let end = chars.get(i + pat.len()).map_or(s.len(), |c| c.0);
            let ok = !o.whole_word
                || (!(i > 0 && is_word(chars[i - 1].1))
                    && !chars.get(i + pat.len()).is_some_and(|c| is_word(c.1)));
            if ok {
                out.push((start, end));
                i += pat.len();
                continue;
            }
        }
        i += 1;
    }
    out
}

fn replace_all(s: &str, o: &FindReplaceOptions) -> String {
    let mut out = String::new();
    let mut last = 0;
    for (a, b) in find_all(s, o) {
        out.push_str(&s[last..a]);
        out.push_str(&o.replace);
        last = b;
    }
    out.push_str(&s[last..]);
    out
}

fn file_of(uri: &str) -> String {
    let base = uri
        .split(['?', '#'])
        .next()
        .unwrap_or(uri)
        .rsplit('/')
        .next()
        .unwrap_or(uri);
    percent_decode(base)
}

fn percent_decode(s: &str) -> String {
    let b = s.as_bytes();
    let mut out = Vec::new();
    let mut i = 0;
    while i < b.len() {
        if b[i] == b'%' && i + 2 < b.len() {
            if let Ok(v) = u8::from_str_radix(&s[i + 1..i + 3], 16) {
                out.push(v);
                i += 3;
                continue;
            }
        }
        out.push(b[i]);
        i += 1;
    }
    String::from_utf8(out).unwrap_or_else(|_| s.to_string())
}

/// The shown text of a doc comment token (port of `processDocComment`).
fn process_doc_comment(raw: &str) -> String {
    let mut s = raw;
    if let Some(r) = s.strip_prefix("/*") {
        s = r;
    }
    if let Some(r) = s.strip_suffix("*/") {
        s = r;
    }
    let lines: Vec<String> = s
        .split('\n')
        .map(|l| l.strip_suffix('\r').unwrap_or(l))
        .enumerate()
        .map(|(i, l)| {
            let ws = |c: char| c == ' ' || c == '\t';
            if i == 0 {
                return l.trim_start_matches(ws).to_string();
            }
            let t = l.trim_start_matches(ws);
            match t.strip_prefix('*') {
                Some(r) => r.strip_prefix(ws).unwrap_or(r).to_string(),
                None => t.to_string(),
            }
        })
        .collect();
    let joined = lines.join("\n");
    let mut rest = joined.as_str();
    loop {
        match rest.find('\n') {
            Some(i) if rest[..i].chars().all(|c| c == ' ' || c == '\t') => rest = &rest[i + 1..],
            _ => break,
        }
    }
    rest.trim_end().to_string()
}

/// The stretches of a comment token's text that are free text: not the delimiters and not the ` * ` margins.
fn free_spans(raw: &str) -> Vec<(usize, usize)> {
    let b = raw.as_bytes();
    let mut spans = Vec::new();
    let Some(end) = raw.len().checked_sub(2) else {
        return spans;
    };
    let mut pos = 2;
    let mut first = true;
    while pos <= end {
        let mut nl = raw[pos..].find('\n').map_or(usize::MAX, |i| i + pos);
        if nl > end {
            nl = end;
        }
        let mut from = pos;
        let seg = &raw[from..nl.max(from)];
        let lead = seg.trim_start_matches([' ', '\t']);
        let star = lead.starts_with('*');
        if star && !first {
            from += seg.len() - lead.len() + 1;
        } else if first && b.get(2) == Some(&b'*') {
            from += 1;
        }
        if from < nl {
            spans.push((from, nl));
        }
        pos = nl + 1;
        first = false;
    }
    spans
}

struct DocEdit {
    edit: TextEdit,
    old_text: String,
    new_text: String,
    line: usize,
}

fn doc_edit(
    uri: &str,
    text: &str,
    raw: &str,
    tok_start: usize,
    tok_end: usize,
    o: &FindReplaceOptions,
) -> Option<DocEdit> {
    let mut out = String::new();
    let mut last = 0;
    let mut first: Option<(String, String, usize)> = None;
    for (a, b) in free_spans(raw) {
        let seg = unescape_terminator(&raw[a..b]);
        let shown = replace_all(&seg, o);
        if shown == seg {
            continue;
        }
        if first.is_none() {
            first = Some((seg.trim().to_string(), shown.trim().to_string(), a));
        }
        out.push_str(&raw[last..a]);
        out.push_str(&escape_terminator(&shown));
        last = b;
    }
    let (old_text, new_text, at) = first?;
    let line = text[..tok_start].matches('\n').count() + raw[..at].matches('\n').count();
    out.push_str(&raw[last..]);
    Some(DocEdit {
        edit: TextEdit {
            uri: uri.to_string(),
            start: tok_start,
            end: tok_end,
            new_text: out,
        },
        old_text,
        new_text,
        line,
    })
}

fn utf16(text: &str, off: usize) -> usize {
    text[..off].encode_utf16().count()
}

fn collect(p: &Project, o: &FindReplaceOptions) -> Result<Collected, String> {
    if o.find.is_empty() {
        return Err("Give the text to find.".to_string());
    }
    if o.replace.chars().any(|c| c.is_control()) {
        return Err(
            "The replacement must be a single line of text without control characters.".to_string(),
        );
    }
    let names = o.scope != Scope::Documentation;
    let docs = o.scope != Scope::Names;
    let mut matches: Vec<Match> = Vec::new();
    let mut groups: HashMap<String, usize> = HashMap::new();
    let mut skipped_read_only = 0;
    let mut skipped_files = Vec::new();
    // The library: only names can be counted (its documents hold no text).
    for (slot, d) in p.ws.library().docs.iter().enumerate() {
        let _ = slot;
        if names {
            for e in &d.tree.elements {
                if let (Some(n), Some(_)) = (&e.name, e.name_span) {
                    if !e.name_implicit
                        && e.kind != "import"
                        && e.kind != "expose"
                        && !find_all(n, o).is_empty()
                    {
                        skipped_read_only += 1;
                    }
                }
            }
        }
    }
    for doc in &p.docs {
        let kerml = doc
            .uri
            .split(['?', '#'])
            .next()
            .is_some_and(|u| u.to_ascii_lowercase().ends_with(".kerml"));
        let editable = doc.errors == 0 && !kerml;
        let mut hits = 0;
        let mut stack: Vec<usize> = doc.tree.roots.iter().rev().copied().collect();
        while let Some(ei) = stack.pop() {
            let el = &doc.tree.elements[ei];
            stack.extend(el.children.iter().rev());
            let eid = Eid {
                doc: doc.slot,
                el: ei as u32,
            };
            let name_hit = names
                && el.name.as_deref().is_some_and(|n| {
                    el.name_span.is_some()
                        && !el.name_implicit
                        && el.kind != "import"
                        && el.kind != "expose"
                        && !find_all(n, o).is_empty()
                });
            if name_hit {
                hits += 1;
                if !editable {
                    continue;
                }
                let old = el.name.clone().unwrap_or_default();
                let new_name = replace_all(&old, o);
                if new_name == old {
                    continue;
                }
                let ns = el.name_span.unwrap();
                let id = format!(
                    "name:{}",
                    el.qualified_name.clone().unwrap_or_else(|| format!(
                        "{}#{}",
                        doc.uri,
                        utf16(&doc.text, ns.start)
                    ))
                );
                if let Some(&g) = groups.get(&id) {
                    matches[g].decls.push(eid);
                    continue;
                }
                groups.insert(id.clone(), matches.len());
                matches.push(Match {
                    item: FindReplaceItem {
                        id,
                        kind: "name",
                        element: p.describe(eid),
                        old_text: old,
                        new_text: new_name.clone(),
                        uri: doc.uri.clone(),
                        line: ns.start_pos.line as usize,
                    },
                    decls: vec![eid],
                    new_name,
                    edit: None,
                });
            } else if docs && el.kind == "doc" {
                let Some(tok) = doc.toks.iter().find(|t| {
                    is_block_comment(t) && t.start >= el.span.start && t.end <= el.span.end
                }) else {
                    continue;
                };
                let raw = tok.text(&doc.text);
                if find_all(&process_doc_comment(raw), o).is_empty() {
                    continue;
                }
                hits += 1;
                if !editable {
                    continue;
                }
                let Some(d) = doc_edit(&doc.uri, &doc.text, raw, tok.start, tok.end, o) else {
                    continue;
                };
                if d.edit.new_text == raw {
                    continue;
                }
                let element = match p.ws.owner(eid) {
                    Some(ow) => p.describe(ow),
                    None => file_of(&doc.uri),
                };
                matches.push(Match {
                    item: FindReplaceItem {
                        id: format!("doc:{}#{}", doc.uri, utf16(&doc.text, d.edit.start)),
                        kind: "documentation",
                        element,
                        old_text: d.old_text,
                        new_text: d.new_text,
                        uri: doc.uri.clone(),
                        line: d.line,
                    },
                    decls: Vec::new(),
                    new_name: String::new(),
                    edit: Some((d.edit, eid)),
                });
            }
        }
        if hits > 0 && !editable {
            skipped_files.push(doc.uri.clone());
        }
    }
    Ok(Collected {
        matches,
        skipped_read_only,
        skipped_files,
    })
}

/// Clashes among the chosen name matches: with existing siblings, or two renamed elements taking the same name.
fn find_clashes(p: &Project, names: &[&Match]) -> Vec<String> {
    let all: Vec<Eid> = names.iter().flat_map(|m| m.decls.clone()).collect();
    let mut out = Vec::new();
    let mut taken: HashMap<String, &Match> = HashMap::new();
    for m in names {
        let el = m.decls[0];
        let quoted = quote_name(&m.new_name);
        let clash = collides_with(p, el, &all, &m.new_name);
        let owner = p.ws.owner(el);
        let where_ = owner.map_or("the top level".to_string(), |o| p.describe(o));
        if let Some(c) = clash {
            out.push(format!(
                "'{}' in {where_} would be renamed to '{}', which {} already uses ({}).",
                m.item.old_text,
                m.new_name,
                p.describe(c),
                location(p, c)
            ));
        }
        let owner_key = match owner {
            Some(o) => p.el(o).qualified_name.clone().unwrap_or_else(|| {
                let d = p.ws.uri(o.doc);
                let off = p
                    .doc_by_uri(d)
                    .map_or(p.el(o).span.start, |dd| utf16(&dd.text, p.el(o).span.start));
                format!("anon:{d}:{off}")
            }),
            None => "<root>".to_string(),
        };
        let key = format!("{owner_key}\0{}", m.new_name);
        if let Some(other) = taken.get(&key) {
            out.push(format!(
                "'{}' and '{}' in {where_} would both be named {quoted}.",
                other.item.old_text, m.item.old_text
            ));
        } else {
            taken.insert(key, m);
        }
    }
    out
}

fn plural(n: usize, one: &str, many: &str) -> String {
    format!("{n} {}", if n == 1 { one } else { many })
}

impl Project {
    /// The list of planned changes (nothing is parsed or resolved); refused when the names would clash.
    pub fn preview_find_replace(&self, o: &FindReplaceOptions) -> FindReplacePreview {
        let c = match collect(self, o) {
            Ok(c) => c,
            Err(reason) => {
                return FindReplacePreview::Refused {
                    ok: false,
                    reason,
                    clashes: None,
                }
            }
        };
        let names: Vec<&Match> = c.matches.iter().filter(|m| m.item.kind == "name").collect();
        let clashes = find_clashes(self, &names);
        if !clashes.is_empty() {
            return FindReplacePreview::Refused {
                ok: false,
                reason: format!(
                    "Cannot replace '{}' with '{}': {} name clash{}. Nothing was changed.",
                    o.find,
                    o.replace,
                    clashes.len(),
                    if clashes.len() == 1 { "" } else { "es" }
                ),
                clashes: Some(clashes),
            };
        }
        FindReplacePreview::Items {
            ok: true,
            items: c.matches.into_iter().map(|m| m.item).collect(),
            skipped_read_only: c.skipped_read_only,
            skipped_files: c.skipped_files,
        }
    }
}

/// The plan for the chosen items (`only` holds the ids of the checked ones; default all): every name
/// declaration and reference found by one reference scan and every documentation edit, merged.
pub(super) fn plan_find_replace(
    p: &Project,
    o: &FindReplaceOptions,
    only: Option<&HashSet<String>>,
) -> PlanResult {
    let c = match collect(p, o) {
        Ok(c) => c,
        Err(r) => return refuse(r),
    };
    let chosen: Vec<&Match> = c
        .matches
        .iter()
        .filter(|m| only.is_none_or(|s| s.contains(&m.item.id)))
        .collect();
    if chosen.is_empty() {
        return refuse("Nothing to replace.");
    }
    let names: Vec<&Match> = chosen
        .iter()
        .copied()
        .filter(|m| m.item.kind == "name")
        .collect();
    let clashes = find_clashes(p, &names);
    if !clashes.is_empty() {
        let more = if clashes.len() > 5 {
            format!(" (and {} more)", clashes.len() - 5)
        } else {
            String::new()
        };
        return refuse(format!(
            "Cannot replace '{}' with '{}': {}{more} Nothing was changed.",
            o.find,
            o.replace,
            clashes
                .iter()
                .take(5)
                .cloned()
                .collect::<Vec<_>>()
                .join(" ")
        ));
    }
    let mut edits: Vec<TextEdit> = Vec::new();
    let mut index: HashMap<(String, usize), usize> = HashMap::new();
    let mut put = |e: TextEdit| {
        let k = (e.uri.clone(), e.start);
        match index.get(&k) {
            Some(&i) => edits[i] = e,
            None => {
                index.insert(k, edits.len());
                edits.push(e);
            }
        }
    };
    let mut affected: Vec<Eid> = Vec::new();
    for m in &chosen {
        if let Some((e, el)) = &m.edit {
            put(e.clone());
            affected.push(*el);
        }
    }
    let mut references = 0;
    let mut unjudged = 0;
    let mut diagram_map: Option<(HashMap<String, String>, Vec<diagrams::EndsRewrite>)> = None;
    if !names.is_empty() {
        let decls: Vec<Eid> = names.iter().flat_map(|m| m.decls.clone()).collect();
        let scan = scan_references(p, &decls, false);
        for m in &names {
            for &d in &m.decls {
                let s = p.el(d).name_span.unwrap_or(p.el(d).span);
                put(TextEdit {
                    uri: p.ws.uri(d.doc).to_string(),
                    start: s.start,
                    end: s.end,
                    new_text: quote_name(&m.new_name),
                });
                affected.push(d);
            }
        }
        for r in &scan.replacements {
            let doc = &p.docs[r.doc];
            let text = quote_name(&replace_all(&unquote_name(r.tok.text(&doc.text)), o));
            put(TextEdit {
                uri: doc.uri.clone(),
                start: r.tok.start,
                end: r.tok.end,
                new_text: text,
            });
            affected.push(r.holder);
        }
        references = scan.replacements.len();
        unjudged = scan.unjudged.len();
        if !p.diagrams.is_empty() {
            let mut rename: HashMap<String, String> = HashMap::new();
            for m in &names {
                for &d in &m.decls {
                    if let Some(qn) = &p.el(d).qualified_name {
                        rename.insert(diagrams::seg_key(qn), m.new_name.clone());
                    }
                }
            }
            let new_tok: HashMap<usize, String> = scan
                .replacements
                .iter()
                .map(|r| {
                    let doc = &p.docs[r.doc];
                    (
                        r.tok.start,
                        quote_name(&replace_all(&unquote_name(r.tok.text(&doc.text)), o)),
                    )
                })
                .collect();
            let ends = diagrams::ends_rewrites(p, &scan, &|_, _| true, &|ch, text| {
                diagrams::swapped_text(ch, text, &|t| {
                    new_tok.get(&t.start).cloned().unwrap_or_default()
                })
            });
            diagram_map = Some((rename, ends));
        }
    }
    let n_docs = chosen.len() - names.len();
    let parts: Vec<String> = [
        if names.is_empty() {
            String::new()
        } else {
            format!(
                "{} ({} updated)",
                plural(names.len(), "name", "names"),
                plural(references, "reference", "references")
            )
        },
        if n_docs == 0 {
            String::new()
        } else {
            plural(n_docs, "documentation text", "documentation texts")
        },
    ]
    .into_iter()
    .filter(|s| !s.is_empty())
    .collect();
    let description = format!(
        "Replace '{}' with '{}' in {}",
        o.find,
        o.replace,
        parts.join(" and ")
    );
    let texts = p.validate(&edits)?;
    if !names.is_empty() {
        check_resolution_preserved(p, &edits, &texts, None)?;
    }
    let mut ids: Vec<String> = Vec::new();
    for e in affected {
        if let Some(id) = p.id_of(e) {
            if !ids.iter().any(|i| i == id) {
                ids.push(id.to_string());
            }
        }
    }
    let mut plan = Plan {
        reads: p.docs.iter().map(|d| d.uri.clone()).collect(),
        edits,
        description,
        affected_ids: ids,
        sidecar: names
            .iter()
            .flat_map(|m| {
                m.decls.iter().filter_map(|&d| {
                    p.id_of(d).map(|id| SidecarChange::Rename {
                        id: id.to_string(),
                        new_name: m.new_name.clone(),
                    })
                })
            })
            .collect(),
        unjudged,
        ..Plan::default()
    };
    // The names are renames: the open projects that depend on this one follow them like a rename.
    for m in &names {
        for &d in &m.decls {
            let el = p.el(d);
            if let (Some(ns), Some(_)) = (el.name_span, &el.qualified_name) {
                plan.follows.push(super::Followable::Rename {
                    uri: p.ws.uri(d.doc).to_string(),
                    name_start: ns.start,
                    new_name: m.new_name.clone(),
                    edits: plan.edits.clone(),
                });
            }
        }
    }
    if let Some((rename, ends)) = &diagram_map {
        let map = |s: &str| -> Option<String> {
            let segs = split_qualified(s);
            let mut changed = false;
            let out: Vec<String> = segs
                .iter()
                .enumerate()
                .map(|(i, seg)| match rename.get(&segs[..=i].join("\0")) {
                    Some(n) => {
                        changed = true;
                        n.clone()
                    }
                    None => seg.clone(),
                })
                .collect();
            changed.then(|| diagrams::join_qn(&out))
        };
        diagrams::attach(&mut plan, p, Some((&map, ends)));
        diagrams::attach_list(&mut plan, p, &map);
    }
    Ok(plan)
}
