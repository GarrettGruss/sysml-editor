//! Diagram files in step with model edits (port of `updateDiagrams` in `src/edit/rename.ts` and of
//! `src/edit/hash.ts`).
//!
//! Version 1 `.sysmld` files name elements by qualified name, so a rename, a move of a package
//! or a find and replace rewrites the names in them: the plan carries the new text of each
//! changed file (`diagramUpdates`), canonical like the TypeScript serializer, and files that
//! could not be read are listed in `skippedDiagrams`. Version 2 files name elements by stable
//! ID, so a rename or move changes no diagram text; what is left to report is the nodes and edges
//! whose element a plan deletes (`diagramItems`).
//!
//! Every plan also records the exact text of each document it read or edits (`sources`), so a
//! plan computed from an older text can be told apart (`Plan::stale_sources`).

use super::refscan::{EndsChange, Scan};
use super::{Plan, Project};
use crate::diagram::{self, Diagram, Versioned};
use crate::model::names::{quote_name, split_qualified};
use serde::Serialize;
use serde_json::{Map, Value};
use std::collections::HashSet;

/// A diagram file handed to the planner: its URI and its text.
#[derive(Debug, Clone, PartialEq)]
pub struct LoadedDiagram {
    pub uri: String,
    pub text: String,
    pub(super) parsed: Parsed,
}

/// What the text of a diagram file turned out to be.
#[derive(Debug, Clone, PartialEq)]
pub(super) enum Parsed {
    V1(Value),
    V2(Box<Diagram>),
    /// `diagrams.toml`: a project's list of diagrams (names in it follow renames and deletes).
    List,
    /// Not valid; reported as skipped.
    Unreadable,
}

impl LoadedDiagram {
    pub fn new(uri: impl Into<String>, text: impl Into<String>) -> LoadedDiagram {
        let text = text.into();
        let uri = uri.into();
        let parsed = parse(&uri, &text);
        LoadedDiagram { uri, text, parsed }
    }

    /// The parsed document of a readable version 1 file.
    pub fn v1(&self) -> Option<&Value> {
        match &self.parsed {
            Parsed::V1(v) => Some(v),
            _ => None,
        }
    }

    /// Whether the file is a readable version 2 diagram (elements by stable ID).
    pub fn is_v2(&self) -> bool {
        matches!(self.parsed, Parsed::V2(_))
    }
}

/// The new text of a diagram file.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct DiagramUpdate {
    pub uri: String,
    pub text: String,
}

/// Identifies the exact text a plan was computed from.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct PlanSource {
    pub uri: String,
    /// Length in UTF-16 code units (as the TypeScript planner counts).
    pub length: usize,
    pub hash: String,
}

/// Nodes and edges of one diagram file that a plan removes (a deleted element) or that follow an
/// element the plan changes (version 2: no text change).
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize)]
pub struct DiagramItems {
    pub uri: String,
    pub nodes: Vec<String>,
    pub edges: Vec<String>,
}

/// A relationship end whose text changes: the locator of a diagram edge that was saved with the
/// old ends follows (`oldEnds` to `newEnds`, in the owner `ownerQn`).
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct EndsRewrite {
    #[serde(rename = "ownerQn")]
    pub owner_qn: Option<String>,
    pub kind: String,
    #[serde(rename = "oldEnds")]
    pub old_ends: Vec<String>,
    #[serde(rename = "newEnds")]
    pub new_ends: Vec<String>,
}

const KINDS: [&str; 6] = [
    "general",
    "interconnection",
    "requirements",
    "actionFlow",
    "stateTransition",
    "sequence",
];

fn parse(uri: &str, text: &str) -> Parsed {
    let t = text.strip_prefix('\u{feff}').unwrap_or(text);
    if crate::diagram_list::is_list(uri) {
        return if toml_edit::ImDocument::parse(t).is_ok() {
            Parsed::List
        } else {
            Parsed::Unreadable
        };
    }
    let Ok(v) = serde_json::from_str::<Value>(t) else {
        return Parsed::Unreadable;
    };
    match v.get("version").and_then(Value::as_u64) {
        Some(1) if valid_v1(&v) => Parsed::V1(v),
        Some(2) => match diagram::read(t) {
            Ok(Versioned::V2(d)) => Parsed::V2(Box::new(d)),
            _ => Parsed::Unreadable,
        },
        _ => Parsed::Unreadable,
    }
}

/// The structural checks of `parseDiagram` that matter for rewriting (ids, references, parents).
fn valid_v1(v: &Value) -> bool {
    let nonempty = |x: Option<&Value>| x.and_then(Value::as_str).is_some_and(|s| !s.is_empty());
    if !v
        .get("kind")
        .and_then(Value::as_str)
        .is_some_and(|k| KINDS.contains(&k))
    {
        return false;
    }
    if !nonempty(v.get("root")) {
        return false;
    }
    if !v
        .get("sources")
        .and_then(Value::as_array)
        .is_some_and(|a| a.iter().all(Value::is_string))
    {
        return false;
    }
    let (Some(nodes), Some(edges)) = (
        v.get("nodes").and_then(Value::as_array),
        v.get("edges").and_then(Value::as_array),
    ) else {
        return false;
    };
    let mut ids: HashSet<&str> = HashSet::new();
    let mut node_ids: HashSet<&str> = HashSet::new();
    for (i, item) in nodes.iter().chain(edges.iter()).enumerate() {
        let Some(o) = item.as_object() else {
            return false;
        };
        let Some(id) = o
            .get("id")
            .and_then(Value::as_str)
            .filter(|s| !s.is_empty())
        else {
            return false;
        };
        if !ids.insert(id) {
            return false;
        }
        if i < nodes.len() {
            node_ids.insert(id);
        }
        match (o.get("ref"), o.get("locator")) {
            (Some(r), None) if nonempty(Some(r)) => {}
            (None, Some(l)) => {
                let Some(l) = l.as_object() else {
                    return false;
                };
                if !nonempty(l.get("owner")) || !nonempty(l.get("kind")) {
                    return false;
                }
                if !l
                    .get("ends")
                    .and_then(Value::as_array)
                    .is_some_and(|a| a.iter().all(Value::is_string))
                {
                    return false;
                }
            }
            _ => return false,
        }
    }
    for n in nodes {
        if let Some(p) = n.get("parent") {
            if !p.as_str().is_some_and(|p| node_ids.contains(p)) {
                return false;
            }
        }
    }
    edges.iter().all(|e| {
        ["source", "target"].iter().all(|k| {
            e.get(k)
                .and_then(Value::as_str)
                .is_some_and(|s| node_ids.contains(s))
        })
    })
}

// ---- hashing (hash.ts)

/// A fast 53-bit string hash (cyrb53) over UTF-16 code units, as `hashText` in `hash.ts`.
pub fn hash_text(text: &str) -> String {
    let mut h1: u32 = 0xdeadbeef;
    let mut h2: u32 = 0x41c6ce57;
    for c in text.encode_utf16() {
        h1 = (h1 ^ u32::from(c)).wrapping_mul(2654435761);
        h2 = (h2 ^ u32::from(c)).wrapping_mul(1597334677);
    }
    h1 = (h1 ^ (h1 >> 16)).wrapping_mul(2246822507) ^ (h2 ^ (h2 >> 13)).wrapping_mul(3266489909);
    h2 = (h2 ^ (h2 >> 16)).wrapping_mul(2246822507) ^ (h1 ^ (h1 >> 13)).wrapping_mul(3266489909);
    let v = 4294967296u64 * u64::from(2097151 & h2) + u64::from(h1);
    format!("{v:x}")
}

pub fn source_of(uri: &str, text: &str) -> PlanSource {
    PlanSource {
        uri: uri.to_string(),
        length: text.encode_utf16().count(),
        hash: hash_text(text),
    }
}

impl PlanSource {
    /// Whether `text` is the text this source was taken from.
    pub fn matches(&self, text: Option<&str>) -> bool {
        text.is_some_and(|t| t.encode_utf16().count() == self.length && hash_text(t) == self.hash)
    }
}

impl Plan {
    /// The URIs among the plan's sources whose present text (`read`) differs from the one the plan
    /// was computed from.
    pub fn stale_sources(&self, read: impl Fn(&str) -> Option<String>) -> Vec<String> {
        self.sources
            .iter()
            .filter(|s| !s.matches(read(&s.uri).as_deref()))
            .map(|s| s.uri.clone())
            .collect()
    }

    /// Whether every document the plan read or edits still has the text it was computed from. A
    /// plan without sources is never current (it cannot be verified).
    pub fn is_current(&self, read: impl Fn(&str) -> Option<String>) -> bool {
        !self.sources.is_empty() && self.stale_sources(read).is_empty()
    }
}

// ---- rewriting version 1 files

pub(super) fn seg_key(s: &str) -> String {
    split_qualified(s).join("\0")
}

pub fn join_qn(segs: &[String]) -> String {
    segs.iter()
        .map(|s| quote_name(s))
        .collect::<Vec<_>>()
        .join("::")
}

/// `s` with the prefix `old` (unquoted segments) replaced by `next`; None when `s` does not start with it.
pub(super) fn map_prefix(old: &[String], next: &[String], s: &str) -> Option<String> {
    let segs = split_qualified(s);
    if segs.len() < old.len() || old.iter().zip(&segs).any(|(a, b)| a != b) {
        return None;
    }
    let mut all: Vec<String> = next.to_vec();
    all.extend(segs[old.len()..].iter().cloned());
    Some(join_qn(&all))
}

/// `s` with every segment renamed whose qualified name (`seg_key`) is in `rename`.
pub(super) fn map_names(
    rename: &std::collections::HashMap<String, String>,
    s: &str,
) -> Option<String> {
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
    changed.then(|| join_qn(&out))
}

/// The nearest named owner's qualified name.
pub(super) fn named_owner_qn(p: &Project, e: crate::workspace::Eid) -> Option<String> {
    let mut o = p.ws.owner(e);
    while let Some(x) = o {
        if let Some(q) = &p.el(x).qualified_name {
            return Some(q.clone());
        }
        o = p.ws.owner(x);
    }
    None
}

/// The end rewrites of a scan: `keep` picks the changes (given the URI of the holder's document),
/// `text` gives the new written text of a changed end.
pub(super) fn ends_rewrites(
    p: &Project,
    scan: &Scan,
    keep: &dyn Fn(&EndsChange, &str) -> bool,
    text: &dyn Fn(&EndsChange, &str) -> String,
) -> Vec<EndsRewrite> {
    scan.ends_changes
        .iter()
        .filter_map(|ch| {
            let doc = p.doc_of(ch.holder)?;
            if !keep(ch, &doc.uri) {
                return None;
            }
            let holder = p.el(ch.holder);
            let new_text = text(ch, &doc.text);
            Some(EndsRewrite {
                owner_qn: named_owner_qn(p, ch.holder),
                kind: holder.kind.clone(),
                old_ends: holder.ends.clone(),
                new_ends: holder
                    .ends
                    .iter()
                    .map(|e| {
                        if *e == ch.old_text {
                            new_text.clone()
                        } else {
                            e.clone()
                        }
                    })
                    .collect(),
            })
        })
        .collect()
}

/// The text of a changed end where every replaced token is swapped for `repl`.
pub(super) fn swapped_text(
    ch: &EndsChange,
    doc_text: &str,
    repl: &dyn Fn(&crate::lexer::Token) -> String,
) -> String {
    ch.tokens
        .iter()
        .map(|t| {
            if ch.replaced.contains(&t.start) {
                repl(t)
            } else {
                t.text(doc_text).to_string()
            }
        })
        .collect()
}

fn ends_key(ends: &[String]) -> String {
    ends.iter()
        .map(|e| seg_key(e))
        .collect::<Vec<_>>()
        .join("\u{1}")
}

/// Rewrite one version 1 document: `root`, every `ref`, `locator.owner` and the `locator.ends` that
/// changed. Returns whether anything changed.
pub(super) fn rewrite_v1(
    doc: &mut Value,
    map: &dyn Fn(&str) -> Option<String>,
    ends: &[EndsRewrite],
) -> bool {
    let mut changed = false;
    let fix = |s: &str, changed: &mut bool| -> String {
        match map(s) {
            Some(n) => {
                *changed = true;
                n
            }
            None => s.to_string(),
        }
    };
    if let Some(r) = doc.get("root").and_then(Value::as_str).map(String::from) {
        let n = fix(&r, &mut changed);
        doc["root"] = Value::String(n);
    }
    for key in ["nodes", "edges"] {
        let Some(items) = doc.get_mut(key).and_then(Value::as_array_mut) else {
            continue;
        };
        for item in items {
            if let Some(r) = item.get("ref").and_then(Value::as_str).map(String::from) {
                item["ref"] = Value::String(fix(&r, &mut changed));
            }
            let Some(loc) = item.get_mut("locator").and_then(Value::as_object_mut) else {
                continue;
            };
            let kind = loc
                .get("kind")
                .and_then(Value::as_str)
                .unwrap_or("")
                .to_string();
            let owner = loc
                .get("owner")
                .and_then(Value::as_str)
                .unwrap_or("")
                .to_string();
            let cur: Vec<String> = loc
                .get("ends")
                .and_then(Value::as_array)
                .map(|a| {
                    a.iter()
                        .filter_map(|x| x.as_str().map(String::from))
                        .collect()
                })
                .unwrap_or_default();
            for c in ends {
                if c.kind == kind
                    && c.owner_qn
                        .as_deref()
                        .is_some_and(|o| seg_key(o) == seg_key(&owner))
                    && ends_key(&c.old_ends) == ends_key(&cur)
                {
                    loc.insert(
                        "ends".into(),
                        Value::Array(c.new_ends.iter().cloned().map(Value::String).collect()),
                    );
                    changed = true;
                    break;
                }
            }
            loc.insert("owner".into(), Value::String(fix(&owner, &mut changed)));
        }
    }
    changed
}

/// New texts (canonical) of the version 1 diagrams the mapping changes, with their old texts as sources.
pub(super) fn update_diagrams(
    diagrams: &[LoadedDiagram],
    map: &dyn Fn(&str) -> Option<String>,
    ends: &[EndsRewrite],
) -> (Vec<DiagramUpdate>, Vec<PlanSource>) {
    let mut updates = Vec::new();
    let mut sources = Vec::new();
    for d in diagrams {
        let Parsed::V1(v) = &d.parsed else { continue };
        let mut next = v.clone();
        if !rewrite_v1(&mut next, map, ends) {
            continue;
        }
        updates.push(DiagramUpdate {
            uri: d.uri.clone(),
            text: serialize_v1(&next),
        });
        sources.push(source_of(&d.uri, &d.text));
    }
    (updates, sources)
}

/// The `diagrams.toml` files after a rename or move.
pub(super) fn attach_list(plan: &mut Plan, p: &Project, map: &dyn Fn(&str) -> Option<String>) {
    attach_lists(plan, p, || {
        let moved: Vec<_> = named(p)
            .filter_map(|(_, q)| Some((split_qualified(q), split_qualified(&map(q)?))))
            .collect();
        move |text: &str, notes: &mut Vec<String>| {
            super::list_names::after_map(text, map, &moved, notes)
        }
    });
}

/// The `diagrams.toml` files after the delete of `qn`, whose elements are `ids`.
pub(super) fn attach_list_delete(
    plan: &mut Plan,
    p: &Project,
    is_gone: &dyn Fn(crate::workspace::Eid) -> bool,
    qn: &str,
) {
    attach_lists(plan, p, || {
        let (mut gone, mut left) = (HashSet::new(), HashSet::new());
        for (e, q) in named(p) {
            let of = if is_gone(e) { &mut gone } else { &mut left };
            of.insert(split_qualified(q));
        }
        move |text: &str, notes: &mut Vec<String>| {
            super::list_names::after_delete(text, qn, &gone, &left, notes)
        }
    });
}

/// The named elements of the workspace's files that a list can name.
fn named(p: &Project) -> impl Iterator<Item = (crate::workspace::Eid, &str)> {
    p.ws.workspace_docs().flat_map(move |(slot, _)| {
        p.ws.tree(slot)
            .elements
            .iter()
            .enumerate()
            .filter(|(_, e)| crate::model_api::visible(e))
            .filter_map(move |(i, e)| Some((p.ws.eid(slot, i as _), e.qualified_name.as_deref()?)))
    })
}

/// Put the new text of each list and what it could not follow into the plan; `rewriter` (which
/// looks at the whole model) is only asked for when there is a list.
fn attach_lists<F: Fn(&str, &mut Vec<String>) -> Option<String>>(
    plan: &mut Plan,
    p: &Project,
    rewriter: impl FnOnce() -> F,
) {
    let mut lists = p
        .diagrams
        .iter()
        .filter(|d| d.parsed == Parsed::List)
        .peekable();
    if lists.peek().is_none() {
        return;
    }
    let rewrite = rewriter();
    for d in lists {
        if let Some(text) = rewrite(&d.text, &mut plan.diagram_list_notes) {
            plan.diagram_updates.push(DiagramUpdate {
                uri: d.uri.clone(),
                text,
            });
            plan.sources.push(source_of(&d.uri, &d.text));
        }
    }
}

/// URIs of the diagrams that could not be read.
pub(super) fn skipped(diagrams: &[LoadedDiagram]) -> Vec<String> {
    diagrams
        .iter()
        .filter(|d| d.parsed == Parsed::Unreadable)
        .map(|d| d.uri.clone())
        .collect()
}

/// A qualified-name mapping and the end rewrites that go with it.
pub(super) type Mapping<'a> = (&'a dyn Fn(&str) -> Option<String>, &'a [EndsRewrite]);

/// Put the diagram results into a plan (the same steps for rename, find and replace and export).
pub(super) fn attach(plan: &mut Plan, p: &Project, map: Option<Mapping>) {
    if p.diagrams.is_empty() {
        return;
    }
    plan.skipped_diagrams = skipped(&p.diagrams);
    if let Some((map, ends)) = map {
        let (updates, sources) = update_diagrams(&p.diagrams, map, ends);
        plan.diagram_updates = updates;
        plan.sources = sources;
    }
}

/// The qualified names a version 2 diagram keeps for elements without an ID (those of a dependency,
/// D165): `hint` of the root, nodes and edges, and `sources`. A rename of the element rewrites them.
/// `renames` holds the old and new name (as segments) of each.
pub(super) fn attach_v2_hints(plan: &mut Plan, p: &Project, map: &dyn Fn(&str) -> Option<String>) {
    let fix = |r: &mut diagram::ElementRef| -> bool {
        if r.id.is_some() {
            return false;
        }
        match r.hint.as_deref().and_then(map) {
            Some(n) => {
                r.hint = Some(n);
                true
            }
            None => false,
        }
    };
    for d in &p.diagrams {
        let Parsed::V2(g) = &d.parsed else { continue };
        let mut g2 = (**g).clone();
        let mut changed = fix(&mut g2.root);
        for n in &mut g2.nodes {
            changed |= fix(&mut n.element);
        }
        for e in &mut g2.edges {
            changed |= fix(&mut e.element);
        }
        for s in &mut g2.sources {
            if let Some(n) = map(s) {
                *s = n;
                changed = true;
            }
        }
        if changed {
            plan.diagram_updates.push(DiagramUpdate {
                uri: d.uri.clone(),
                text: diagram::write(&g2),
            });
            plan.sources.push(source_of(&d.uri, &d.text));
        }
    }
}

// ---- canonical text (format.ts serializeDiagram)

enum Out {
    Raw(String),
    Arr(Vec<Out>),
    Obj(Vec<(String, Out)>),
}

fn js_round(x: f64) -> f64 {
    (x + 0.5).floor()
}

fn num(n: f64) -> f64 {
    let r = js_round(n * 100.0) / 100.0;
    if r == 0.0 {
        0.0
    } else {
        r
    }
}

fn js_number(f: f64) -> String {
    if f.is_finite() && f == f.trunc() && f.abs() < 1e21 {
        format!("{}", f as i128)
    } else {
        format!("{f}")
    }
}

fn number_out(n: &serde_json::Number) -> String {
    if n.is_i64() || n.is_u64() {
        n.to_string()
    } else {
        js_number(n.as_f64().unwrap_or(0.0))
    }
}

/// Plain values with keys sorted recursively.
fn canonical_value(v: &Value) -> Out {
    match v {
        Value::Array(a) => Out::Arr(a.iter().map(canonical_value).collect()),
        Value::Object(o) => {
            let mut keys: Vec<&String> = o.keys().collect();
            keys.sort();
            Out::Obj(
                keys.into_iter()
                    .map(|k| (k.clone(), canonical_value(&o[k])))
                    .collect(),
            )
        }
        Value::Number(n) => Out::Raw(number_out(n)),
        other => Out::Raw(serde_json::to_string(other).unwrap_or_default()),
    }
}

fn ordered(o: &Map<String, Value>, first: &[&str], special: &dyn Fn(&str, &Value) -> Out) -> Out {
    let mut rest: Vec<&String> = o.keys().filter(|k| !first.contains(&k.as_str())).collect();
    rest.sort();
    let mut keys: Vec<&str> = first
        .iter()
        .copied()
        .filter(|k| o.contains_key(*k))
        .collect();
    keys.extend(rest.iter().map(|k| k.as_str()));
    Out::Obj(
        keys.into_iter()
            .map(|k| (k.to_string(), special(k, &o[k])))
            .collect(),
    )
}

fn rounded(v: &Value) -> Out {
    match v {
        Value::Number(n) => Out::Raw(js_number(num(n.as_f64().unwrap_or(0.0)))),
        other => canonical_value(other),
    }
}

fn canonical_item(o: &Map<String, Value>, first: &[&str]) -> Out {
    ordered(o, first, &|k, v| match (k, v) {
        ("locator", Value::Object(l)) => {
            ordered(l, &["owner", "kind", "ends", "index"], &|_, x| {
                canonical_value(x)
            })
        }
        ("x" | "y" | "w" | "h", Value::Number(_)) => rounded(v),
        ("label", Value::Object(l)) => {
            ordered(l, &["dx", "dy", "w", "h", "wrap"], &|_, x| match x {
                Value::Number(_) => rounded(x),
                other => canonical_value(other),
            })
        }
        ("snap", Value::Object(s)) => ordered(s, &["src", "tgt"], &|_, x| match x {
            Value::Object(r) => ordered(r, &["side", "index"], &|_, y| canonical_value(y)),
            other => canonical_value(other),
        }),
        ("points", Value::Array(a)) => Out::Arr(
            a.iter()
                .map(|pt| match pt {
                    Value::Object(po) => ordered(po, &["x", "y"], &|_, x| match x {
                        Value::Number(_) => rounded(x),
                        other => canonical_value(other),
                    }),
                    other => canonical_value(other),
                })
                .collect(),
        ),
        _ => canonical_value(v),
    })
}

fn pretty(o: &Out, depth: usize, s: &mut String) {
    let pad = |n: usize| "  ".repeat(n);
    match o {
        Out::Raw(r) => s.push_str(r),
        Out::Arr(a) if a.is_empty() => s.push_str("[]"),
        Out::Obj(m) if m.is_empty() => s.push_str("{}"),
        Out::Arr(a) => {
            s.push_str("[\n");
            for (i, x) in a.iter().enumerate() {
                s.push_str(&pad(depth + 1));
                pretty(x, depth + 1, s);
                s.push_str(if i + 1 < a.len() { ",\n" } else { "\n" });
            }
            s.push_str(&pad(depth));
            s.push(']');
        }
        Out::Obj(m) => {
            s.push_str("{\n");
            for (i, (k, x)) in m.iter().enumerate() {
                s.push_str(&pad(depth + 1));
                s.push_str(&serde_json::to_string(k).unwrap_or_default());
                s.push_str(": ");
                pretty(x, depth + 1, s);
                s.push_str(if i + 1 < m.len() { ",\n" } else { "\n" });
            }
            s.push_str(&pad(depth));
            s.push('}');
        }
    }
}

/// Groups keep their order; each has fixed key order (as `canonicalGroups` in format.ts).
fn canonical_groups(v: &Value) -> Out {
    match v {
        Value::Array(a) => Out::Arr(
            a.iter()
                .map(|g| match g {
                    Value::Object(o) => ordered(
                        o,
                        &["id", "title", "members", "layout", "hull"],
                        &|k, x| match (k, x) {
                            ("layout", Value::Object(l)) => {
                                ordered(l, &["algorithm", "direction", "order"], &|_, y| {
                                    canonical_value(y)
                                })
                            }
                            _ => canonical_value(x),
                        },
                    ),
                    other => canonical_value(other),
                })
                .collect(),
        ),
        other => canonical_value(other),
    }
}

/// Canonical text of a version 1 diagram: 2-space indent, fixed key order, items sorted by id,
/// trailing newline (as `serializeDiagram`).
pub fn serialize_v1(doc: &Value) -> String {
    let Some(top) = doc.as_object() else {
        return String::new();
    };
    let id_of = |x: &Value| {
        x.get("id")
            .and_then(Value::as_str)
            .unwrap_or("")
            .to_string()
    };
    let items = |v: &Value, first: &[&str]| -> Out {
        let mut xs: Vec<&Value> = v.as_array().map(|a| a.iter().collect()).unwrap_or_default();
        xs.sort_by_key(|x| id_of(x));
        Out::Arr(
            xs.into_iter()
                .map(|x| match x {
                    Value::Object(o) => canonical_item(o, first),
                    other => canonical_value(other),
                })
                .collect(),
        )
    };
    let out = ordered(
        top,
        &[
            "version",
            "kind",
            "root",
            "sources",
            "nodes",
            "edges",
            "derivedEdges",
            "groups",
            "frame",
            "banner",
            "style",
        ],
        &|k, v| match k {
            "sources" => {
                let mut ss: Vec<String> = v
                    .as_array()
                    .map(|a| {
                        a.iter()
                            .filter_map(|x| x.as_str().map(String::from))
                            .collect()
                    })
                    .unwrap_or_default();
                ss.sort();
                ss.dedup();
                Out::Arr(
                    ss.into_iter()
                        .map(|s| Out::Raw(serde_json::to_string(&s).unwrap_or_default()))
                        .collect(),
                )
            }
            "nodes" => items(v, &["id", "ref", "locator", "x", "y", "w", "h"]),
            "edges" => items(v, &["id", "ref", "locator", "source", "target", "points"]),
            "groups" => canonical_groups(v),
            _ => canonical_value(v),
        },
    );
    let mut s = String::new();
    pretty(&out, 0, &mut s);
    s.push('\n');
    s
}

// ---- affected items

fn under_name(base: Option<&String>, r: &str) -> bool {
    base.is_some_and(|b| {
        let k = seg_key(r);
        k == *b || k.starts_with(&format!("{b}\0"))
    })
}

/// The keys of the nodes and edges of one diagram that a delete removes: those showing one of `ids`
/// (version 2) or the name `base` or below it (version 1), the nodes nested in them, and the lines
/// attached to any removed node. The same rule serves the plan, the updated file and the impact.
fn removal(
    d: &LoadedDiagram,
    ids: &HashSet<String>,
    base: Option<&String>,
) -> (Vec<String>, Vec<String>) {
    // (key, parent, matched) of nodes and (key, source, target, matched) of edges.
    let mut nodes: Vec<(String, Option<String>, bool)> = Vec::new();
    let mut edges: Vec<(String, String, String, bool)> = Vec::new();
    match &d.parsed {
        Parsed::V2(g) => {
            let hit = |e: &diagram::ElementRef| e.id.as_ref().is_some_and(|i| ids.contains(i));
            for n in &g.nodes {
                nodes.push((n.key.clone(), n.parent.clone(), hit(&n.element)));
            }
            for e in &g.edges {
                edges.push((
                    e.key.clone(),
                    e.source.clone(),
                    e.target.clone(),
                    hit(&e.element),
                ));
            }
        }
        Parsed::V1(v) => {
            let text = |n: &Value, k: &str| n.get(k).and_then(Value::as_str).map(String::from);
            let hit = |n: &Value| {
                n.get("ref")
                    .and_then(Value::as_str)
                    .is_some_and(|r| under_name(base, r))
            };
            for n in v
                .get("nodes")
                .and_then(Value::as_array)
                .into_iter()
                .flatten()
            {
                if let Some(id) = text(n, "id") {
                    nodes.push((id, text(n, "parent"), hit(n)));
                }
            }
            for e in v
                .get("edges")
                .and_then(Value::as_array)
                .into_iter()
                .flatten()
            {
                if let Some(id) = text(e, "id") {
                    edges.push((
                        id,
                        text(e, "source").unwrap_or_default(),
                        text(e, "target").unwrap_or_default(),
                        hit(e),
                    ));
                }
            }
        }
        Parsed::Unreadable | Parsed::List => return (Vec::new(), Vec::new()),
    }
    let mut gone: HashSet<String> = nodes.iter().filter(|n| n.2).map(|n| n.0.clone()).collect();
    loop {
        let before = gone.len();
        for n in &nodes {
            if n.1.as_ref().is_some_and(|p| gone.contains(p)) {
                gone.insert(n.0.clone());
            }
        }
        if gone.len() == before {
            break;
        }
    }
    let node_keys: Vec<String> = nodes
        .iter()
        .filter(|n| gone.contains(&n.0))
        .map(|n| n.0.clone())
        .collect();
    let edge_keys: Vec<String> = edges
        .iter()
        .filter(|e| e.3 || gone.contains(&e.1) || gone.contains(&e.2))
        .map(|e| e.0.clone())
        .collect();
    (node_keys, edge_keys)
}

/// For every diagram, the nodes and edges a delete of `ids` (version 2) or of the name `by_name`
/// and below (version 1) removes.
pub(super) fn items_for(
    p: &Project,
    ids: &HashSet<String>,
    by_name: Option<&str>,
) -> Vec<DiagramItems> {
    let base = by_name.map(seg_key);
    let mut out = Vec::new();
    for d in &p.diagrams {
        let (nodes, edges) = removal(d, ids, base.as_ref());
        if !nodes.is_empty() || !edges.is_empty() {
            out.push(DiagramItems {
                uri: d.uri.clone(),
                nodes,
                edges,
            });
        }
    }
    out
}

/// The diagrams that show the element `qn` or something below it by name: a version 1 reference, or
/// in a version 2 file the hint of an element without an ID (one of a dependency, D165).
pub(super) fn showing(p: &Project, qn: &str) -> Vec<String> {
    let base = seg_key(qn);
    let under = |r: Option<&str>| r.is_some_and(|r| under_name(Some(&base), r));
    let by_hint = |e: &diagram::ElementRef| e.id.is_none() && under(e.hint.as_deref());
    let shows = |d: &&LoadedDiagram| match &d.parsed {
        Parsed::V2(g) => {
            by_hint(&g.root)
                || g.nodes.iter().any(|n| by_hint(&n.element))
                || g.edges.iter().any(|e| by_hint(&e.element))
        }
        Parsed::V1(v) => ["nodes", "edges"]
            .iter()
            .filter_map(|k| v.get(k)?.as_array())
            .flatten()
            .any(|x| under(x.get("ref").and_then(Value::as_str))),
        _ => false,
    };
    let shown = p.diagrams.iter().filter(shows);
    shown.map(|d| d.uri.clone()).collect()
}

/// The new text of every loaded diagram without the listed nodes and edges, with the old texts as sources.
pub(super) fn without_items(
    p: &Project,
    items: &[DiagramItems],
) -> (Vec<DiagramUpdate>, Vec<PlanSource>) {
    let mut updates = Vec::new();
    let mut sources = Vec::new();
    for it in items {
        let Some(d) = p.diagrams.iter().find(|d| d.uri == it.uri) else {
            continue;
        };
        let text = match &d.parsed {
            Parsed::V2(g) => {
                let mut g = (**g).clone();
                g.nodes.retain(|n| !it.nodes.contains(&n.key));
                g.edges.retain(|e| !it.edges.contains(&e.key));
                let gone: HashSet<String> = it.nodes.iter().cloned().collect();
                diagram::groups::without_nodes_in(&mut g.extra, &gone);
                diagram::write(&g)
            }
            Parsed::V1(v) => {
                let mut v = v.clone();
                for (k, drop) in [("nodes", &it.nodes), ("edges", &it.edges)] {
                    if let Some(a) = v.get_mut(k).and_then(Value::as_array_mut) {
                        a.retain(|x| {
                            !x.get("id")
                                .and_then(Value::as_str)
                                .is_some_and(|i| drop.iter().any(|d| d == i))
                        });
                    }
                }
                let gone: HashSet<String> = it.nodes.iter().cloned().collect();
                diagram::groups::without_nodes(&mut v, &gone);
                serialize_v1(&v)
            }
            Parsed::Unreadable | Parsed::List => continue,
        };
        updates.push(DiagramUpdate {
            uri: d.uri.clone(),
            text,
        });
        sources.push(source_of(&d.uri, &d.text));
    }
    (updates, sources)
}

/// How many nodes of a diagram a delete removes (delete impact; the nodes `items_for` lists).
pub(super) fn count_nodes(d: &LoadedDiagram, ids: &HashSet<String>, qn: Option<&str>) -> usize {
    removal(d, ids, qn.map(seg_key).as_ref()).0.len()
}

/// A move into another owner: the references and locators below `old_qn` follow it to `new_qn`,
/// and the moved node goes into the node of its new owner (its position is dropped so the
/// webview places it). Version 1 files only (as `nestChange`).
pub(super) fn attach_nest(
    plan: &mut Plan,
    p: &Project,
    old_qn: &str,
    new_qn: &str,
    owner_qn: &str,
    ends: &[EndsRewrite],
) {
    let old_segs = split_qualified(old_qn);
    let new_segs = split_qualified(new_qn);
    let map = |s: &str| map_prefix(&old_segs, &new_segs, s);
    plan.skipped_diagrams = skipped(&p.diagrams);
    for d in &p.diagrams {
        let Parsed::V1(v) = &d.parsed else { continue };
        let mut next = v.clone();
        if !rewrite_v1(&mut next, &map, ends) {
            continue;
        }
        let find = |doc: &Value, r: &str| -> Option<(usize, String)> {
            doc.get("nodes")?
                .as_array()?
                .iter()
                .enumerate()
                .find(|(_, n)| n.get("ref").and_then(Value::as_str) == Some(r))
                .map(|(i, n)| {
                    (
                        i,
                        n.get("id")
                            .and_then(Value::as_str)
                            .unwrap_or("")
                            .to_string(),
                    )
                })
        };
        if let Some((i, _)) = find(&next, new_qn) {
            let owner_id = find(&next, owner_qn).map(|(_, id)| id);
            if let Some(n) = next["nodes"][i].as_object_mut() {
                for k in ["x", "y", "parent"] {
                    n.remove(k);
                }
                if let Some(id) = owner_id {
                    n.insert("parent".into(), Value::String(id));
                }
            }
        }
        plan.diagram_updates.push(DiagramUpdate {
            uri: d.uri.clone(),
            text: serialize_v1(&next),
        });
        plan.sources.push(source_of(&d.uri, &d.text));
    }
}

#[cfg(test)]
mod style_round_trip_tests {
    use super::serialize_v1;
    use serde_json::{json, Value};

    /// `style.quickHandles` (#680) and `style.sequenceContext` (#788) are optional keys: a file with them keeps
    /// them through the writer, and a file without them stays without them.
    #[test]
    fn optional_view_settings_round_trip() {
        let with = json!({"version": 1, "kind": "sequence", "root": "P::I", "sources": [], "nodes": [], "edges": [],
            "style": {"quickHandles": false, "sequenceContext": false}});
        let text = serialize_v1(&with);
        let back: Value = serde_json::from_str(&text).unwrap();
        assert_eq!(
            back["style"],
            json!({"quickHandles": false, "sequenceContext": false})
        );
        assert_eq!(serialize_v1(&back), text);
        let old = json!({"version": 1, "kind": "sequence", "root": "P::I", "sources": [], "nodes": [], "edges": []});
        let back: Value = serde_json::from_str(&serialize_v1(&old)).unwrap();
        assert!(back.get("style").is_none());
    }
}
