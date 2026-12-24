//! Behaviour in the model (port of `src/model/behavior.ts`, design D16): successions and control
//! nodes, transitions, state actions, flows and interactions, read from the text of an element's
//! own document. `start`, `done` and the successions implied by `then` are not elements of the
//! parse tree; they are represented by [`N`] values that exist only here.

use super::text::is_code;
use super::{Doc, Project};
use crate::lexer::Token;
use crate::model::names::unquote_name;
use crate::model::Element;
use crate::resolve::Resolver;
use crate::workspace::Eid;
use std::collections::HashMap;

/// A node of behaviour: a real element or one of the synthetic ones.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub(crate) enum N {
    El(Eid),
    /// The `start` node of an owner.
    Start(Eid),
    /// The `done` node of an owner.
    Done(Eid),
    /// A succession implied by `then` (the source range of the statement it hangs off).
    Implied {
        owner: Eid,
        start: usize,
        end: usize,
        k: u32,
    },
}

const ACTION_NODE_KINDS: [&str; 16] = [
    "action",
    "perform",
    "send",
    "accept",
    "assign",
    "terminate",
    "if",
    "while",
    "loop",
    "for",
    "fork",
    "join",
    "decide",
    "merge",
    "perform action",
    "ref action",
];
pub(crate) const CONTROL_KINDS: [&str; 4] = ["fork", "join", "decide", "merge"];
const OCCURRENCE_PART_KINDS: [&str; 6] = [
    "part",
    "ref part",
    "item",
    "ref item",
    "individual",
    "event occurrence",
];
const SECTION: [&str; 6] = ["accept", "if", "do", "then", "else", "first"];

pub(crate) fn is_state_kind(kind: &str) -> bool {
    kind == "state" || kind == "state def" || kind.ends_with(" state")
}

impl N {
    pub fn is_synthetic(self) -> bool {
        !matches!(self, N::El(_))
    }
    pub fn el(self) -> Option<Eid> {
        match self {
            N::El(e) => Some(e),
            _ => None,
        }
    }
}

/// Whether `e` is a succession statement: the Rust tree calls the guarded forms `if g then b;` and
/// `else b;` `if` and `else` (not usages), the TypeScript tree calls all of them `succession`.
pub(crate) fn is_succession_stmt(e: &Element) -> bool {
    e.kind == "succession"
        || (matches!(e.kind.as_str(), "if" | "else") && !e.is_usage && e.ends.len() == 1)
}

/// The kind as the TypeScript model names it. The Rust tree calls an unnamed message `message from`
/// (the generic kind words pick up the `from` keyword); the guarded successions are handled by
/// [`is_succession_stmt`].
pub(crate) fn eff_kind(x: &Element) -> &str {
    if is_succession_stmt(x) {
        "succession"
    } else if x.kind.starts_with("message ") && x.ends.len() >= 2 {
        "message"
    } else {
        &x.kind
    }
}

pub(crate) fn kind(p: &Project, n: N) -> &str {
    match n {
        N::El(e) => eff_kind(p.el(e)),
        N::Start(_) => "start",
        N::Done(_) => "done",
        N::Implied { .. } => "succession",
    }
}

pub(crate) fn owner_of(p: &Project, n: N) -> Option<Eid> {
    match n {
        N::El(e) => p.ws.owner(e),
        N::Start(o) | N::Done(o) | N::Implied { owner: o, .. } => Some(o),
    }
}

pub(crate) fn name_of(p: &Project, n: N) -> Option<&str> {
    n.el().and_then(|e| p.el(e).name.as_deref())
}

/// The kinds of usage that perform actions: the performer of a lane (view-model.ts `performerOf`).
pub(crate) fn is_performer_kind(kind: &str) -> bool {
    ["part", "item", "actor", "occurrence", "individual"]
        .iter()
        .any(|k| kind == *k || kind.ends_with(&format!(" {k}")))
}

pub(crate) fn is_action_node(p: &Project, n: N) -> bool {
    n.el().is_some_and(|e| {
        let x = p.el(e);
        x.is_usage && ACTION_NODE_KINDS.contains(&x.kind.as_str())
    })
}

pub(crate) fn is_control_node(p: &Project, n: N) -> bool {
    n.el()
        .is_some_and(|e| CONTROL_KINDS.contains(&p.el(e).kind.as_str()))
}

pub(crate) fn is_state_node(p: &Project, n: N) -> bool {
    n.el().is_some_and(|e| {
        let x = p.el(e);
        x.is_usage && is_state_kind(&x.kind)
    })
}

/// The source range of a node (synthetic nodes have the range they hang off).
pub(crate) fn range_of(p: &Project, n: N) -> (usize, usize) {
    match n {
        N::El(e) => {
            let s = p.el(e).span;
            (s.start, s.end)
        }
        N::Start(o) | N::Done(o) => {
            let x = p.el(o);
            let s = x.name_span.unwrap_or(x.span);
            (s.start, s.end)
        }
        N::Implied { start, end, .. } => (start, end),
    }
}

/// The direct members of `owner` as the TypeScript model has them. The Rust tree gives `then s;` after
/// an `entry` its own `succession` element; the TypeScript tree leaves it out (the entry's `then`
/// is read from the text), so it is dropped here to keep both planners on the same members.
pub(crate) fn members_of(p: &Project, owner: Eid) -> Vec<Eid> {
    let all: Vec<Eid> = p.ws.members(owner).collect();
    all.iter()
        .enumerate()
        .filter(|&(i, &m)| !(i > 0 && absorbed_then(p, m, all[i - 1])))
        .map(|(_, &m)| m)
        .collect()
}

/// Whether `m` is the `then s;` that directly follows the `entry` member `prev`.
pub(crate) fn absorbed_then(p: &Project, m: Eid, prev: Eid) -> bool {
    let e = p.el(m);
    e.kind == "succession"
        && e.ends.len() == 1
        && p.el(prev).kind == "entry"
        && p.doc_of(m)
            .is_some_and(|d| d.text[e.span.start..e.span.end].starts_with("then"))
}

/// Whether `m` is an element the TypeScript tree does not have (see [`members_of`]).
pub(crate) fn is_absorbed(p: &Project, m: Eid) -> bool {
    let Some(o) = p.ws.owner(m) else { return false };
    let sibs: Vec<Eid> = p.ws.members(o).collect();
    sibs.iter()
        .position(|&x| x == m)
        .is_some_and(|i| i > 0 && absorbed_then(p, m, sibs[i - 1]))
}

pub(crate) fn doc_text(p: &Project, e: Eid) -> &str {
    p.doc_of(e).map_or("", |d| d.text.as_str())
}

/// The first `n` characters of `s[from..]` (a window for the `then` look-ahead).
fn window(s: &str, from: usize, n: usize) -> &str {
    let tail = s.get(from..).unwrap_or("");
    match tail.char_indices().nth(n) {
        Some((i, _)) => &tail[..i],
        None => tail,
    }
}

// ------------------------------------------------------------------------------ text helpers

/// Code tokens of a declaration up to its body or terminator.
pub(crate) fn decl_tokens(doc: &Doc, el: &Element) -> Vec<Token> {
    let from = el.span.start;
    let to = el.body_span.map_or(el.span.end, |b| b.start);
    doc.toks
        .iter()
        .filter(|t| t.start >= from && t.end <= to && is_code(t))
        .copied()
        .collect()
}

pub(crate) struct Part {
    pub kw: String,
    pub text: String,
}

/// Split tokens into `keyword text` parts at section keywords (depth zero only).
pub(crate) fn sections(text: &str, toks: &[Token], keywords: &[&str]) -> (Vec<Token>, Vec<Part>) {
    let mut head = Vec::new();
    let mut parts = Vec::new();
    let mut depth = 0i32;
    let mut cur: Option<(String, Vec<Token>)> = None;
    let flush = |cur: &Option<(String, Vec<Token>)>, parts: &mut Vec<Part>| {
        if let Some((kw, ts)) = cur {
            let t = match (ts.first(), ts.last()) {
                (Some(a), Some(b)) => text[a.start..b.end].to_string(),
                _ => String::new(),
            };
            parts.push(Part {
                kw: kw.clone(),
                text: t,
            });
        }
    };
    for t in toks {
        let tx = t.text(text);
        if tx == ";" {
            break;
        }
        if depth == 0 && keywords.contains(&tx) {
            flush(&cur, &mut parts);
            cur = Some((tx.to_string(), Vec::new()));
            continue;
        }
        match tx {
            "(" | "[" | "{" => depth += 1,
            ")" | "]" | "}" => depth -= 1,
            _ => {}
        }
        match &mut cur {
            Some((_, ts)) => ts.push(*t),
            None => head.push(*t),
        }
    }
    flush(&cur, &mut parts);
    (head, parts)
}

pub(crate) fn last_segment(s: &str) -> String {
    let c: String = s.split_whitespace().collect();
    let mut last = c.as_str();
    // split on `::` or `.`, keep the last piece
    if let Some(i) = last.rfind("::") {
        last = &last[i + 2..];
    }
    if let Some(i) = last.rfind('.') {
        last = &last[i + 1..];
    }
    last.to_string()
}

/// The segments of a dotted or qualified name as written; quoted names keep their spaces and dots.
pub(crate) fn split_segs(s: &str) -> Vec<String> {
    let cs: Vec<char> = s.chars().collect();
    let mut out = Vec::new();
    let mut cur = String::new();
    let mut quoted = false;
    let mut i = 0;
    while i < cs.len() {
        let c = cs[i];
        if quoted {
            cur.push(c);
            if c == '\\' && i + 1 < cs.len() {
                i += 1;
                cur.push(cs[i]);
            } else if c == '\'' {
                quoted = false;
            }
        } else if c == '\'' {
            quoted = true;
            cur.push(c);
        } else if c == '.' || (c == ':' && cs.get(i + 1) == Some(&':')) {
            if c == ':' {
                i += 1;
            }
            out.push(std::mem::take(&mut cur));
        } else if !c.is_whitespace() {
            cur.push(c);
        }
        i += 1;
    }
    out.push(cur);
    out
}

fn first_segment(s: &str) -> String {
    split_segs(s).into_iter().next().unwrap_or_default()
}

/// A message end as a participant name: segments unquoted and joined by dots.
pub(crate) fn chain_name(s: &str) -> String {
    split_segs(s)
        .iter()
        .map(|x| unquote_name(x))
        .collect::<Vec<_>>()
        .join(".")
}

fn feature_of(p: &Project, r: &Resolver, el: Eid, name: &str, depth: u32) -> Option<Eid> {
    let own = members_of(p, el)
        .into_iter()
        .find(|&m| p.el(m).name.as_deref() == Some(name));
    if own.is_some() || depth > 5 {
        return own;
    }
    let e = p.el(el);
    for t in e.type_names.iter().chain(e.specializes.iter()) {
        if let Some(def) = r.resolve(t, el) {
            if let Some(f) = feature_of(p, r, def, name, depth + 1) {
                return Some(f);
            }
        }
    }
    None
}

pub(crate) fn participant_name(p: &Project, m: Eid) -> Option<String> {
    let e = p.el(m);
    if let Some(n) = &e.name {
        return Some(n.clone());
    }
    e.redefines
        .first()
        .or(e.subsets.first())
        .map(|r| last_segment(r))
}

fn is_occurrence(p: &Project, m: Eid) -> bool {
    OCCURRENCE_PART_KINDS.contains(&p.el(m).kind.as_str())
}

/// The element a participant name (`a` or the feature chain `a.b`) stands for, if it resolves.
pub(crate) fn participant_chain(p: &Project, owner: Eid, name: &str) -> Option<Eid> {
    let mut it = name.split('.');
    let head = it.next().unwrap_or("");
    let r = Resolver::new(&p.ws);
    let mut el = members_of(p, owner)
        .into_iter()
        .find(|&m| is_occurrence(p, m) && participant_name(p, m).as_deref() == Some(head))
        .or_else(|| r.resolve(head, owner));
    for seg in it {
        el = el.and_then(|e| feature_of(p, &r, e, seg, 0));
    }
    el
}

/// Whether the keyword `then` ends right before the declaration (comments and blanks skipped).
pub(crate) fn preceded_by_then(doc: &Doc, start: usize) -> bool {
    let text = &doc.text;
    let toks = &doc.toks;
    let n = toks.partition_point(|t| t.start < start);
    let mut i = n as isize - 1;
    while i >= 0 && !is_code(&toks[i as usize]) {
        i -= 1;
    }
    while i >= 0
        && matches!(
            toks[i as usize].text(text),
            "public" | "private" | "protected"
        )
    {
        i -= 1;
        while i >= 0 && !is_code(&toks[i as usize]) {
            i -= 1;
        }
    }
    i >= 0 && toks[i as usize].text(text) == "then"
}

/// `^\s*then\s+([^;{}\s][^;{}]*);` on the text after `off`: the target text of a `then s;`.
pub(crate) fn then_after(text: &str, off: usize) -> Option<String> {
    let s = window(text, off, 400);
    let s = s.trim_start();
    let s = s.strip_prefix("then")?;
    let rest = s.trim_start();
    if rest.len() == s.len() {
        return None;
    }
    let first = rest.chars().next()?;
    if first.is_whitespace() || matches!(first, ';' | '{' | '}') {
        return None;
    }
    let end = rest.find([';', '{', '}'])?;
    if !rest[end..].starts_with(';') {
        return None;
    }
    Some(rest[..end].to_string())
}

/// `^word\s*;` on `s`.
pub(crate) fn starts_with_word_semi(s: &str, word: &str) -> bool {
    s.strip_prefix(word)
        .is_some_and(|r| r.trim_start().starts_with(';'))
}

// ------------------------------------------------------------------------------ analysis

#[derive(Debug, Clone)]
pub(crate) struct SuccessionInfo {
    pub statement: N,
    pub source: N,
    pub target: N,
    pub guard: Option<String>,
    pub implied: bool,
}

#[derive(Debug, Clone)]
pub(crate) struct FlowInfo {
    pub statement: Eid,
    pub source: Option<N>,
    pub target: Option<N>,
    pub item: Option<String>,
}

#[derive(Debug, Clone)]
pub(crate) struct TransitionInfo {
    pub statement: Eid,
    pub source: N,
    pub target: N,
    pub trigger: Option<String>,
    pub guard: Option<String>,
    pub effect: Option<String>,
}

#[derive(Debug, Clone, Default)]
pub(crate) struct Analysis {
    pub nodes: Vec<N>,
    pub successions: Vec<SuccessionInfo>,
    pub flows: Vec<FlowInfo>,
    pub transitions: Vec<TransitionInfo>,
    pub synthetic: Vec<N>,
    /// Successions and transitions with an end named by a chain (`host1.open`) to a feature that another part
    /// has too (`host2.open`): no line is drawn, because the one node of the feature cannot say which is meant.
    pub shared: Vec<SharedEnd>,
}

/// An end named by a chain to a feature that another part has too, so its one node cannot say which part is meant.
#[derive(Debug, Clone)]
pub(crate) struct SharedEnd {
    pub statement: N,
    /// The end as written (`host1.open`).
    pub text: String,
    /// Another way to the same feature (`host2.open`).
    pub other: String,
    /// The feature the chain ends at (`Host::open`).
    pub feature: Eid,
    /// The definition that owns it.
    pub definition: Eid,
}

/// Where a chain led.
pub(crate) struct Chain {
    /// The element at the end of the chain.
    pub feature: Eid,
    /// The parts the chain went through, up to the last one that has the rest from its definition; empty when
    /// every step is declared in the one before.
    path: Vec<Eid>,
    /// The end through another part of the same owner that leads to the same element (`host2.open`).
    other: Option<String>,
}

/// The member of `el` with this name: its own, else the one it inherits.
fn chain_member(p: &Project, r: &Resolver, el: Eid, name: &str) -> Option<Eid> {
    p.ws.members(el)
        .find(|&m| p.el(m).name.as_deref() == Some(name) && p.el(m).kind != "import")
        .or_else(|| {
            r.inherited_members(el)
                .iter()
                .map(|i| i.member)
                .find(|&m| p.el(m).name.as_deref() == Some(name))
        })
}

/// An end written as a feature chain (`host.open`) whose first name is not a member of `owner`: the first
/// name is looked up from `owner` outward, the rest through the own and inherited members of what the name
/// stands for. A feature of a definition is one element whatever part has it, so the chain also says whether
/// another part beside one on the way, declared or inherited there, leads to the same element
/// ([`Chain::other`]). The twin of `chainEnd` in behavior.ts.
pub(crate) fn chain_end(p: &Project, r: &Resolver, owner: Eid, segs: &[String]) -> Option<Chain> {
    let names: Vec<String> = segs.iter().map(|s| unquote_name(s)).collect();
    let (first, rest) = names.split_first()?;
    if rest.is_empty() || first.is_empty() {
        return None;
    }
    let mut path = vec![r.resolve(&crate::model::names::quote_name(first), owner)?];
    let mut crossed = 0;
    for name in rest {
        let cur = *path.last()?;
        let next = chain_member(p, r, cur, name)?;
        if p.ws.owner(next) != Some(cur) {
            crossed = path.len();
        }
        path.push(next);
    }
    let feature = path.pop()?;
    path.truncate(crossed);
    let has = |c: Eid, m: Eid| {
        p.ws.owner(m) == Some(c) || r.inherited_members(c).iter().any(|i| i.member == m)
    };
    let mut other = None;
    for (i, &via) in path.iter().enumerate() {
        // What holds the part: the element before it, or for the first the nearest owner that has or inherits it.
        let holder = if i > 0 {
            Some(path[i - 1])
        } else {
            std::iter::successors(Some(owner), |&o| p.ws.owner(o))
                .find(|&o| has(o, via))
                .or_else(|| p.ws.owner(via))
        };
        let Some(holder) = holder else { continue };
        let beside =
            p.ws.members(holder)
                .chain(r.inherited_members(holder).iter().map(|x| x.member))
                .find(|&m| {
                    m != via
                        && p.el(m).is_usage
                        && p.el(m).name.is_some()
                        && names[i + 1..]
                            .iter()
                            .try_fold(m, |c, name| chain_member(p, r, c, name))
                            == Some(feature)
                });
        if let Some(m) = beside {
            let mut way = segs.to_vec();
            way[i] = crate::model::names::quote_name(p.el(m).name.as_deref().unwrap_or_default());
            other = Some(way.join("."));
            break;
        }
    }
    Some(Chain {
        feature,
        path,
        other,
    })
}

#[derive(Debug, Default, Clone)]
pub(crate) struct TransitionParts {
    pub first: Option<String>,
    pub accept: Option<String>,
    pub if_: Option<String>,
    pub do_: Option<String>,
    pub then: Option<String>,
}

/// The parts of a transition statement, as source text.
pub(crate) fn parse_transition(p: &Project, el: Eid) -> TransitionParts {
    let Some(doc) = p.doc_of(el) else {
        return TransitionParts::default();
    };
    let e = p.el(el);
    let toks = decl_tokens(doc, e);
    let mut i = 0;
    if toks.first().map(|t| t.text(&doc.text)) == Some("transition") {
        i = 1;
        if let Some(t) = toks.get(i) {
            if !SECTION.contains(&t.text(&doc.text)) {
                i += 1;
            }
        }
    }
    let (_, parts) = sections(&doc.text, &toks[i.min(toks.len())..], &SECTION);
    let mut out = TransitionParts::default();
    for part in parts {
        match part.kw.as_str() {
            "first" => out.first = Some(part.text),
            "accept" => out.accept = Some(part.text),
            "if" => out.if_ = Some(part.text),
            "do" => out.do_ = Some(part.text),
            "then" => out.then = Some(part.text),
            _ => {}
        }
    }
    out
}

/// The sections (`first`, `if`, `then`, `else`) of a succession statement.
fn succession_sections(doc: &Doc, e: &Element) -> Vec<Part> {
    let toks = decl_tokens(doc, e);
    let mut i = 0;
    if toks.first().map(|t| t.text(&doc.text)) == Some("succession") {
        i = 1;
        if let Some(t) = toks.get(i) {
            if !SECTION.contains(&t.text(&doc.text)) {
                i += 1;
            }
        }
    }
    sections(&doc.text, &toks[i.min(toks.len())..], &SECTION).1
}

/// The guard written in a succession or transition statement (`else` for an else branch), also when
/// an end is inherited and so not among the owner's members.
pub(crate) fn guard_of(p: &Project, el: Eid) -> Option<String> {
    let e = p.el(el);
    if e.kind == "transition" {
        return parse_transition(p, el).if_;
    }
    if !is_succession_stmt(e) {
        return None;
    }
    let parts = succession_sections(p.doc_of(el)?, e);
    if parts.iter().any(|s| s.kw == "else") {
        return Some("else".into());
    }
    parts.into_iter().find(|s| s.kw == "if").map(|s| s.text)
}

fn named_member(p: &Project, owner: Eid, name: &str) -> Option<Eid> {
    members_of(p, owner)
        .into_iter()
        .find(|&m| p.el(m).name.as_deref() == Some(name) && p.el(m).kind != "import")
        .or_else(|| {
            members_of(p, owner)
                .into_iter()
                .find(|&m| p.el(m).short_name.as_deref() == Some(name))
        })
}

/// The behaviour statements of an element, in source order.
pub(crate) fn analyze(p: &Project, owner: Eid) -> Analysis {
    let mut out = Analysis::default();
    let Some(doc) = p.doc_of(owner) else {
        return out;
    };
    let text = doc.text.as_str();
    let (mut used_start, mut used_done) = (false, false);
    let mut synth: Vec<N> = Vec::new();
    let resolver = Resolver::new(&p.ws);
    // The ends of the statement at hand that go through a part to a feature of its definition, then all of them.
    let hits: std::cell::RefCell<Vec<(String, Chain)>> = Default::default();
    let mut chains: Vec<(Eid, String, Chain)> = Vec::new();
    let end_el = |txt: Option<&str>, strict: bool, us: &mut bool, ud: &mut bool| -> Option<N> {
        let txt = txt?;
        if txt.is_empty() {
            return None;
        }
        let t = txt.trim();
        let segs = split_segs(t);
        let seg = unquote_name(&first_segment(t));
        // A chain through a part the owner does not hold (`host.open`, `host` being a part of the owner's owner).
        let by_chain = || {
            let c = chain_end(p, &resolver, owner, &segs)?;
            let end = c.other.is_none().then_some(N::El(c.feature));
            if !c.path.is_empty() {
                hits.borrow_mut().push((t.to_string(), c));
            }
            end
        };
        if let Some(m) = named_member(p, owner, &seg) {
            let mut cur = m;
            if strict {
                for part in segs.iter().skip(1) {
                    let name = unquote_name(part);
                    let next = members_of(p, cur)
                        .into_iter()
                        .find(|&x| {
                            p.el(x).name.as_deref() == Some(&name) && p.el(x).kind != "import"
                        })
                        .or_else(|| {
                            members_of(p, cur)
                                .into_iter()
                                .find(|&x| p.el(x).short_name.as_deref() == Some(&name))
                        });
                    match next {
                        Some(x) => cur = x,
                        None => return by_chain(),
                    }
                }
            }
            // A flow end through the parts that perform the steps (`from user.press to host.save`) is the step (#1009).
            if !strict {
                let mut c = cur;
                for part in segs.iter().skip(1) {
                    let x = p.el(c);
                    if !(x.is_usage && is_performer_kind(&x.kind)) {
                        break;
                    }
                    let name = unquote_name(part);
                    match members_of(p, c).into_iter().find(|&y| {
                        p.el(y).name.as_deref() == Some(&name) && p.el(y).kind != "import"
                    }) {
                        Some(y) => c = y,
                        None => break,
                    }
                    if is_action_node(p, N::El(c)) {
                        return Some(N::El(c));
                    }
                }
                // The step is declared in the definition of the part: the chain through the part.
                if segs.len() > 1 && p.el(cur).is_usage && is_performer_kind(&p.el(cur).kind) {
                    if let Some(via) = by_chain() {
                        if is_action_node(p, via) {
                            return Some(via);
                        }
                    }
                }
            }
            return Some(N::El(cur));
        }
        if strict && segs.len() > 1 {
            return by_chain();
        }
        if seg == "start" {
            *us = true;
            return Some(N::Start(owner));
        }
        if seg == "done" {
            *ud = true;
            return Some(N::Done(owner));
        }
        None
    };
    let mut last: Option<N> = None;
    let members: Vec<Eid> = members_of(p, owner).into_iter().collect();
    for &m in &members {
        let me = p.el(m);
        if me.kind == "first" && !me.ends.is_empty() {
            last = end_el(Some(&me.ends[0]), true, &mut used_start, &mut used_done);
            chains.extend(hits.borrow_mut().drain(..).map(|(t, c)| (m, t, c)));
            continue;
        }
        let slice = &text[me.span.start..me.span.end];
        let then_target = if me.kind == "entry" && me.ends.is_empty() {
            then_after(text, me.span.end)
        } else {
            None
        };
        if me.kind == "entry"
            && me.ends.is_empty()
            && (starts_with_word_semi(slice, "entry") || then_target.is_some())
        {
            let target = then_target
                .as_deref()
                .and_then(|t| end_el(Some(t), false, &mut used_start, &mut used_done));
            last = Some(N::Start(owner));
            if let Some(t) = target {
                used_start = true;
                let (s, e) = range_of(p, t);
                let imp = N::Implied {
                    owner,
                    start: s,
                    end: e,
                    k: synth.len() as u32,
                };
                synth.push(imp);
                out.successions.push(SuccessionInfo {
                    statement: imp,
                    source: N::Start(owner),
                    target: t,
                    guard: None,
                    implied: true,
                });
                last = Some(t);
            }
            continue;
        }
        if is_succession_stmt(me) || me.kind == "transition" {
            if is_succession_stmt(me) {
                let parts = succession_sections(doc, me);
                let get = |kw: &str| parts.iter().find(|x| x.kw == kw).map(|x| x.text.as_str());
                let else_target = get("else");
                let target = end_el(
                    get("then").or(else_target),
                    true,
                    &mut used_start,
                    &mut used_done,
                );
                let source = if get("first").is_some() {
                    end_el(get("first"), true, &mut used_start, &mut used_done)
                } else {
                    last
                };
                chains.extend(hits.borrow_mut().drain(..).map(|(t, c)| (m, t, c)));
                if let (Some(source), Some(target)) = (source, target) {
                    let guard = if else_target.is_some() {
                        Some("else".to_string())
                    } else {
                        get("if").map(String::from)
                    };
                    out.successions.push(SuccessionInfo {
                        statement: N::El(m),
                        source,
                        target,
                        guard,
                        implied: false,
                    });
                }
            } else {
                let info = parse_transition(p, m);
                let source = if info.first.is_some() {
                    end_el(info.first.as_deref(), true, &mut used_start, &mut used_done)
                } else {
                    last
                };
                let target = end_el(info.then.as_deref(), true, &mut used_start, &mut used_done);
                chains.extend(hits.borrow_mut().drain(..).map(|(t, c)| (m, t, c)));
                if let (Some(source), Some(target)) = (source, target) {
                    out.transitions.push(TransitionInfo {
                        statement: m,
                        source,
                        target,
                        trigger: info.accept,
                        guard: info.if_,
                        effect: info.do_,
                    });
                }
            }
            continue;
        }
        // A message between the steps of an action is drawn as a flow between them (#1009).
        if me.kind == "flow"
            || me.kind == "succession flow"
            || (me.kind == "message"
                && matches!(
                    p.el(owner).kind.as_str(),
                    "action" | "action def" | "perform" | "perform action"
                ))
        {
            if me.ends.len() >= 2 {
                let s = end_el(Some(&me.ends[0]), false, &mut used_start, &mut used_done);
                let t = end_el(
                    me.ends.last().map(String::as_str),
                    false,
                    &mut used_start,
                    &mut used_done,
                );
                if me.kind == "message"
                    && !(s.is_some_and(|x| is_action_node(p, x))
                        && t.is_some_and(|x| is_action_node(p, x)))
                {
                    hits.borrow_mut().clear();
                    continue;
                }
                chains.extend(hits.borrow_mut().drain(..).map(|(t, c)| (m, t, c)));
                out.flows.push(FlowInfo {
                    statement: m,
                    source: s,
                    target: t,
                    item: flow_item(slice),
                });
            }
            continue;
        }
        if is_action_node(p, N::El(m)) || is_state_node(p, N::El(m)) {
            if let Some(l) = last {
                if preceded_by_then(doc, me.span.start) {
                    let imp = N::Implied {
                        owner,
                        start: me.span.start,
                        end: me.span.end,
                        k: synth.len() as u32,
                    };
                    synth.push(imp);
                    out.successions.push(SuccessionInfo {
                        statement: imp,
                        source: l,
                        target: N::El(m),
                        guard: None,
                        implied: true,
                    });
                }
            }
            last = Some(N::El(m));
        }
    }
    // `host.open` and `sub.host.open` in one behavior: two parts, and one element for the step of both.
    for (statement, text, c) in &chains {
        let other = c.other.clone().or_else(|| {
            chains
                .iter()
                .find(|(_, _, d)| d.feature == c.feature && d.path != c.path)
                .map(|(_, t, _)| t.clone())
        });
        if let (Some(other), Some(definition)) = (other, p.ws.owner(c.feature)) {
            let feature = N::El(c.feature);
            out.successions
                .retain(|s| s.source != feature && s.target != feature);
            out.transitions
                .retain(|t| t.source != feature && t.target != feature);
            // A flow keeps its statement and ends at the part, as one whose chain leads to two parts at once: it is not drawn.
            if let Some(&part) = c.path.first() {
                for end in out
                    .flows
                    .iter_mut()
                    .flat_map(|f| [&mut f.source, &mut f.target])
                {
                    if *end == Some(feature) {
                        *end = Some(N::El(part));
                    }
                }
            }
            out.shared.push(SharedEnd {
                statement: N::El(*statement),
                text: text.clone(),
                other,
                feature: c.feature,
                definition,
            });
        }
    }
    let drawn: Vec<N> = out.successions.iter().map(|s| s.statement).collect();
    synth.retain(|s| drawn.contains(s));
    out.nodes = members
        .iter()
        .map(|&m| N::El(m))
        .filter(|&n| is_action_node(p, n) || is_state_node(p, n))
        .collect();
    if used_start {
        out.nodes.push(N::Start(owner));
        out.synthetic.push(N::Start(owner));
    }
    if used_done {
        out.nodes.push(N::Done(owner));
        out.synthetic.push(N::Done(owner));
    }
    out.synthetic.extend(synth);
    out
}

/// An item written `of ::T` or `of :T` is named `T`.
fn trim_colons(s: String) -> String {
    s.trim_start_matches(':').to_string()
}

fn is_word(c: char) -> bool {
    c.is_ascii_alphanumeric() || c == '_'
}

/// `/\b(?:flow|message)\s+(?:[\w']+\s+)?of\s+(?:[\w']+\s*:\s*)?([\w':.]+)/` (first match anywhere).
fn flow_item(s: &str) -> Option<String> {
    let b: Vec<char> = s.chars().collect();
    let ws = |i: usize| b.get(i).is_some_and(|c| c.is_whitespace());
    let skip_ws = |mut i: usize| {
        while ws(i) {
            i += 1;
        }
        i
    };
    let run = |mut i: usize, f: &dyn Fn(char) -> bool| {
        while b.get(i).is_some_and(|c| f(*c)) {
            i += 1;
        }
        i
    };
    let wq = |c: char| is_word(c) || c == '\'';
    let cap = |c: char| is_word(c) || matches!(c, '\'' | ':' | '.');
    let mut at = 0;
    while at < b.len() {
        // `flow` or `message`, as a word of its own.
        let kw = ["flow", "message"].into_iter().find(|k| {
            at + k.len() <= b.len()
                && b[at..at + k.len()].iter().copied().eq(k.chars())
                && (at == 0 || !is_word(b[at - 1]))
        });
        at += 1;
        let Some(kw) = kw else { continue };
        let i = at - 1 + kw.len();
        let j = skip_ws(i);
        if j == i {
            continue;
        }
        // optional `[\w']+\s+` group, then `of`
        let mut starts = Vec::new();
        let g_end = run(j, &wq);
        if g_end > j && ws(g_end) {
            starts.push(skip_ws(g_end));
        }
        starts.push(j);
        for k in starts {
            if b.get(k) == Some(&'o') && b.get(k + 1) == Some(&'f') && ws(k + 2) {
                let m = skip_ws(k + 2);
                // optional `[\w']+\s*:\s*`
                let w_end = run(m, &wq);
                if w_end > m {
                    let c = skip_ws(w_end);
                    if b.get(c) == Some(&':') {
                        let n = skip_ws(c + 1);
                        let e = run(n, &cap);
                        if e > n {
                            return Some(trim_colons(b[n..e].iter().collect()));
                        }
                    }
                }
                let e = run(m, &cap);
                if e > m {
                    return Some(trim_colons(b[m..e].iter().collect()));
                }
            }
        }
    }
    None
}

/// The entry, do and exit actions a state lists (the text after the keyword).
pub(crate) fn state_actions(p: &Project, state: Eid) -> Vec<(String, String)> {
    let Some(doc) = p.doc_of(state) else {
        return Vec::new();
    };
    let mut out = Vec::new();
    for m in members_of(p, state).into_iter() {
        let e = p.el(m);
        if !matches!(e.kind.as_str(), "entry" | "do" | "exit") {
            continue;
        }
        let raw = &doc.text[e.span.start..e.span.end];
        let mut s = strip_word(raw, &e.kind).trim().to_string();
        s = strip_word(&s, "action").trim().to_string();
        if let Some(cut) = s.find(['{', ';']) {
            s.truncate(cut);
        }
        let s = s.split_whitespace().collect::<Vec<_>>().join(" ");
        if !s.is_empty() {
            out.push((e.kind.clone(), s));
        }
    }
    out
}

/// `s.replace(/^word\b/, "")`.
fn strip_word<'a>(s: &'a str, word: &str) -> &'a str {
    match s.strip_prefix(word) {
        Some(r) if !r.chars().next().is_some_and(is_word) => r,
        _ => s,
    }
}

pub(crate) fn state_action_of(p: &Project, state: Eid, kind: &str) -> Option<String> {
    state_actions(p, state)
        .into_iter()
        .find(|(k, _)| k == kind)
        .map(|(_, t)| t)
}

// ------------------------------------------------------------------------------ interactions

#[derive(Debug, Clone)]
pub(crate) struct Participant {
    pub name: String,
    pub element: Option<Eid>,
}

#[derive(Debug, Clone)]
pub(crate) struct MessageInfo {
    pub statement: Eid,
    pub name: Option<String>,
    pub item_type: Option<String>,
    pub from_participant: String,
    pub to_participant: String,
    pub order: usize,
    pub unordered: bool,
}

#[derive(Debug, Clone, Default)]
pub(crate) struct Interaction {
    pub participants: Vec<Participant>,
    /// In time order (source order where unordered).
    pub messages: Vec<MessageInfo>,
}

fn find_part<'a>(parts: &'a [Participant], name: &str) -> Option<&'a Participant> {
    parts.iter().find(|x| x.name == name)
}

fn resolve_chain(
    p: &Project,
    r: &Resolver,
    parts: &[Participant],
    owner: Eid,
    name: &str,
) -> Option<Eid> {
    let mut it = name.split('.');
    let head = it.next().unwrap_or("");
    let mut el = find_part(parts, head)
        .and_then(|x| x.element)
        .or_else(|| r.resolve(head, owner));
    for seg in it {
        el = el.and_then(|e| feature_of(p, r, e, seg, 0));
    }
    el
}

/// Messages and participants of an owner. Empty when the owner has no message with both ends.
pub(crate) fn interaction_of(p: &Project, owner: Eid) -> Interaction {
    let mut out = Interaction::default();
    let Some(doc) = p.doc_of(owner) else {
        return out;
    };
    let text = doc.text.as_str();
    let members: Vec<Eid> = members_of(p, owner).into_iter().collect();
    let msgs: Vec<Eid> = members
        .iter()
        .copied()
        .filter(|&m| eff_kind(p.el(m)) == "message" && p.el(m).ends.len() >= 2)
        .collect();
    if msgs.is_empty() {
        out.participants = members
            .iter()
            .copied()
            .filter(|&m| is_occurrence(p, m))
            .filter_map(|m| {
                participant_name(p, m).map(|n| Participant {
                    name: n,
                    element: Some(m),
                })
            })
            .collect();
        return out;
    }
    let r = Resolver::new(&p.ws);
    let mut parts: Vec<Participant> = Vec::new();
    for &m in &members {
        if is_occurrence(p, m) && p.el(m).kind != "event occurrence" {
            if let Some(n) = participant_name(p, m) {
                if find_part(&parts, &n).is_none() {
                    parts.push(Participant {
                        name: n,
                        element: Some(m),
                    });
                }
            }
        }
    }
    let participant_key = |parts: &[Participant], end: &str| -> String {
        let full = chain_name(end);
        if !full.contains('.') {
            return full;
        }
        match resolve_chain(p, &r, parts, owner, &full) {
            Some(el) if is_occurrence(p, el) && p.el(el).kind != "event occurrence" => full,
            _ => full.split('.').next().unwrap_or("").to_string(),
        }
    };
    let mut idx: HashMap<String, usize> = HashMap::new();
    for (i, &m) in msgs.iter().enumerate() {
        if let Some(n) = &p.el(m).name {
            idx.insert(n.clone(), i);
        }
    }
    let mut before: Vec<(usize, usize)> = Vec::new();
    let mut last_msg: Option<usize> = None;
    for &m in &members {
        let me = p.el(m);
        if eff_kind(me) == "message" && me.ends.len() >= 2 {
            let i = msgs.iter().position(|&x| x == m).unwrap_or(0);
            if let Some(l) = last_msg {
                if preceded_by_then(doc, me.span.start) {
                    before.push((l, i));
                }
            }
            last_msg = Some(i);
        } else if me.kind == "succession" && me.ends.len() == 2 {
            last_msg = None;
            let a = idx.get(&unquote_name(&me.ends[0]));
            let b = idx.get(&unquote_name(&me.ends[1]));
            if let (Some(&a), Some(&b)) = (a, b) {
                before.push((a, b));
            }
        } else {
            last_msg = None;
        }
    }
    // `then event x.sourceEvent;` chains inside the participants.
    fn walk_events(
        p: &Project,
        doc: &Doc,
        idx: &HashMap<String, usize>,
        part: Eid,
        before: &mut Vec<(usize, usize)>,
    ) {
        let mut prev: Option<usize> = None;
        for e in members_of(p, part).into_iter() {
            let ee = p.el(e);
            if ee.kind == "event" {
                let mi = ee.ends.first().and_then(|t| {
                    let c: String = t.split_whitespace().collect();
                    let seg = c.split('.').next().unwrap_or("");
                    idx.get(&unquote_name(seg)).copied()
                });
                match mi {
                    Some(mi) => {
                        if let Some(pv) = prev {
                            if pv != mi && preceded_by_then(doc, ee.span.start) {
                                before.push((pv, mi));
                            }
                        }
                        prev = Some(mi);
                    }
                    None => prev = None,
                }
            } else if is_occurrence(p, e) {
                prev = None;
                walk_events(p, doc, idx, e, before);
            } else {
                prev = None;
            }
        }
    }
    for &m in &members {
        if is_occurrence(p, m) {
            walk_events(p, doc, &idx, m, &mut before);
        }
    }
    let n = msgs.len();
    let mut succ: Vec<Vec<usize>> = vec![Vec::new(); n];
    let mut indeg = vec![0usize; n];
    let mut reach = vec![vec![false; n]; n];
    for (a, b) in before {
        if a == b || succ[a].contains(&b) {
            continue;
        }
        succ[a].push(b);
        indeg[b] += 1;
        reach[a][b] = true;
    }
    for k in 0..n {
        for i in 0..n {
            if reach[i][k] {
                for j in 0..n {
                    if reach[k][j] {
                        reach[i][j] = true;
                    }
                }
            }
        }
    }
    let mut placed: Vec<usize> = Vec::new();
    let mut done = vec![false; n];
    let mut deg = indeg.clone();
    while placed.len() < n {
        let mut pick = (0..n).find(|&i| !done[i] && deg[i] == 0);
        if pick.is_none() {
            pick = (0..n).find(|&i| !done[i]);
        }
        let pick = pick.unwrap_or(0);
        done[pick] = true;
        placed.push(pick);
        for &s in &succ[pick] {
            deg[s] = deg[s].saturating_sub(1);
        }
    }
    let mut order_of = vec![0usize; n];
    for (o, &mi) in placed.iter().enumerate() {
        order_of[mi] = o;
    }
    for &mi in &placed {
        let m = msgs[mi];
        let me = p.el(m);
        let toks = decl_tokens(doc, me);
        let (head, _) = sections(text, &toks, &["from"]);
        let head_text: Vec<&str> = head.iter().map(|t| t.text(text)).collect();
        let mut item_type: Option<String> = None;
        if let Some(of_at) = head_text.iter().position(|t| *t == "of") {
            let mut rest: &[Token] = &head[of_at + 1..];
            if let Some(c) = rest.iter().position(|t| t.text(text) == ":") {
                rest = &rest[c + 1..];
            }
            if let Some(eq) = rest.iter().position(|t| t.text(text) == "=") {
                rest = &rest[..eq];
            }
            if let (Some(a), Some(b)) = (rest.first(), rest.last()) {
                item_type = Some(text[a.start..b.end].split_whitespace().collect());
            }
        }
        let unordered = (0..n).any(|j| j != mi && !reach[mi][j] && !reach[j][mi]);
        let from_seg = participant_key(&parts, &me.ends[0]);
        let to_seg = participant_key(&parts, me.ends.last().map_or("", String::as_str));
        out.messages.push(MessageInfo {
            statement: m,
            name: me.name.clone(),
            item_type,
            from_participant: from_seg.clone(),
            to_participant: to_seg.clone(),
            order: order_of[mi],
            unordered,
        });
        for seg in [&from_seg, &to_seg] {
            let el = resolve_chain(p, &r, &parts, owner, seg);
            if find_part(&parts, seg).is_none() {
                parts.push(Participant {
                    name: seg.clone(),
                    element: el,
                });
            }
        }
    }
    out.messages.sort_by_key(|m| m.order);
    out.participants = parts;
    out
}

/// `syntheticMembers`: the `start`/`done` nodes and implied successions of `owner` with the ends a
/// diagram locator names them by (`[]` for start/done, source and target names for a succession).
pub(crate) fn synthetic_members(p: &Project, owner: Eid) -> Vec<(N, Vec<String>)> {
    if p.ws.members(owner).next().is_none() {
        return Vec::new();
    }
    let a = analyze(p, owner);
    let name = |n: N| name_of(p, n).unwrap_or_else(|| kind(p, n)).to_string();
    a.synthetic
        .iter()
        .map(|&n| {
            let ends = a
                .successions
                .iter()
                .find(|s| s.statement == n)
                .map(|s| vec![name(s.source), name(s.target)])
                .unwrap_or_default();
            (n, ends)
        })
        .collect()
}
