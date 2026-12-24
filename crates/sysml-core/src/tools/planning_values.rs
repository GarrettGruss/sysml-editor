//! Standard metadata and declared attribute values, read as text: `StatusInfo`, `Rationale`,
//! `Issue`, any annotation with values, and the artifacts that a `dependency` links to an
//! element (D260, D267, D273). The core does not know the planning library by name.
//!
//! An artifact is any element that has the attributes `path` and `role` (declared by its type, or
//! given by the element itself), the path as a text in quotation marks: the rule needs no library,
//! and a project that names its own type for files is covered.

use super::requirements_model::{
    feature_value, ident, is_attribute, is_value_feature, skip_comment, skip_quoted, Cx,
};
use crate::workspace::Eid;
use std::collections::{HashMap, HashSet};

/// One annotation: `@Name { a = 1; }`, `metadata Name { }` inside the element, or
/// `metadata Name about Element { }` anywhere.
#[derive(Clone, Debug, PartialEq)]
pub(super) struct Meta {
    pub name: String,
    pub about: bool,
    pub values: Vec<(String, String)>,
}

impl Meta {
    pub fn value(&self, key: &str) -> Option<&str> {
        self.values
            .iter()
            .find(|(k, _)| k == key)
            .map(|(_, v)| v.as_str())
    }
}

/// An item that a requirement points to.
#[derive(Clone, Debug, PartialEq)]
pub(super) struct ArtifactInfo {
    pub qualified_name: String,
    pub name: String,
    pub path: String,
    pub role: String,
    pub status: Option<String>,
}

/// The `about` annotations and the `dependency` statements of the whole model, found once.
#[derive(Default)]
pub(super) struct PlanIndex {
    about: HashMap<Eid, Vec<Eid>>,
    deps: HashMap<Eid, Vec<Eid>>,
    /// Requirement definitions without a status (own or an owner's) of which every usage is open:
    /// they are open too (#1068).
    open_definitions: HashSet<Eid>,
}

impl PlanIndex {
    pub fn new(cx: &Cx) -> PlanIndex {
        let mut about: HashMap<Eid, Vec<Eid>> = HashMap::new();
        let mut deps: HashMap<Eid, Vec<Eid>> = HashMap::new();
        let mut usages: HashMap<Eid, Vec<Eid>> = HashMap::new();
        cx.walk_all(&mut |e| {
            let el = cx.el(e);
            let from = cx.owner(e).unwrap_or(e);
            if el.kind == "requirement" {
                for def in el.type_names.iter().filter_map(|n| cx.resolve(n, from)) {
                    if cx.is_req(def) {
                        usages.entry(def).or_default().push(e);
                    }
                }
            } else if el.kind == "metadata" {
                for a in about_names(cx.text(e)) {
                    if let Some(t) = cx.resolve(&a, from) {
                        about.entry(t).or_default().push(e);
                    }
                }
            } else if el.kind == "dependency" && el.ends.len() >= 2 {
                // `dependency from A, B to C, D`: each client before `to` depends on each supplier.
                let n = clients(&strip_comments(cx.text(e))).clamp(1, el.ends.len() - 1);
                let (from_ends, to_ends) = el.ends.split_at(n);
                let to: Vec<Eid> = to_ends.iter().filter_map(|t| cx.resolve(t, from)).collect();
                for c in from_ends.iter().filter_map(|c| cx.resolve(c, from)) {
                    deps.entry(c).or_default().extend(&to);
                }
            }
        });
        let mut idx = PlanIndex {
            about,
            deps,
            open_definitions: HashSet::new(),
        };
        // Again until nothing changes: a usage may be open only through the definition that owns
        // it. A cycle of usages is not open.
        usages.retain(|&d, _| status_and_source(cx, &idx, d).is_none());
        loop {
            let more: Vec<Eid> = usages
                .iter()
                .filter(|(d, us)| {
                    !idx.open_definitions.contains(d)
                        && us
                            .iter()
                            .all(|&u| effective_status(cx, &idx, u).as_deref() == Some("open"))
                })
                .map(|(d, _)| *d)
                .collect();
            if more.is_empty() {
                return idx;
            }
            idx.open_definitions.extend(more);
        }
    }
}

struct Head<'a> {
    name: String,
    about: Vec<String>,
    /// The text after the head: `{ ... }` or `;`.
    rest: &'a str,
}

/// The text without comments (each is one space); strings and quoted names stay.
fn strip_comments(text: &str) -> String {
    let s: Vec<char> = text.chars().collect();
    let mut out = String::new();
    let mut i = 0;
    while i < s.len() {
        if let Some(e) = skip_comment(&s, i) {
            out.push(' ');
            i = e + 1;
        } else if s[i] == '"' || s[i] == '\'' {
            let e = skip_quoted(&s, i).min(s.len() - 1);
            out.extend(&s[i..=e]);
            i = e + 1;
        } else {
            out.push(s[i]);
            i += 1;
        }
    }
    out
}

/// How many names stand before the `to` of a `dependency` (text without comments).
fn clients(text: &str) -> usize {
    let s: Vec<char> = text.chars().collect();
    let is_word = |c: Option<&char>| c.is_some_and(|c| c.is_alphanumeric() || *c == '_');
    let (mut n, mut i) = (1, 0);
    while i < s.len() {
        match s[i] {
            '"' | '\'' => i = skip_quoted(&s, i),
            ',' => n += 1,
            't' if s.get(i + 1) == Some(&'o')
                && !is_word(s.get(i + 2))
                && !(i > 0 && is_word(s.get(i - 1))) =>
            {
                return n
            }
            _ => {}
        }
        i += 1;
    }
    1
}

/// One name at the start, plain or in quotation marks (`'my name'`, returned without them).
fn segment(s: &str) -> Option<(String, &str)> {
    let s = s.trim_start();
    if let Some((n, rest)) = ident(s) {
        return Some((n.to_string(), rest));
    }
    let body = s.strip_prefix('\'')?;
    let end = body.find('\'')?;
    Some((body[..end].to_string(), &body[end + 1..]))
}

fn qualified(s: &str) -> Option<(String, &str)> {
    let (mut last, mut after) = segment(s)?;
    while let Some((seg, next)) = after.trim_start().strip_prefix("::").and_then(segment) {
        last = seg;
        after = next;
    }
    Some((last, after))
}

/// `@Name`, `metadata Name`, `metadata x : Name`, optionally `about A, B`; then the body.
fn head(src: &str) -> Option<Head<'_>> {
    let t = src.trim_start();
    let body = if let Some(b) = t.strip_prefix('@') {
        b
    } else {
        let b = t.strip_prefix("metadata")?;
        if b.chars()
            .next()
            .is_some_and(|c| c.is_alphanumeric() || c == '_')
        {
            return None;
        }
        b
    };
    let (mut name, mut after) = qualified(body)?;
    let a = after.trim_start();
    let typed = a
        .strip_prefix(':')
        .filter(|r| !r.starts_with(':') && !r.starts_with('>'))
        .or_else(|| {
            a.strip_prefix("typed").and_then(|r| {
                r.strip_prefix(char::is_whitespace)
                    .map(str::trim_start)
                    .and_then(|r| r.strip_prefix("by"))
            })
        });
    if let Some(t) = typed {
        let (n, a2) = qualified(t)?;
        name = n;
        after = a2;
    }
    let mut about = Vec::new();
    let mut rest = after.trim_start();
    if let Some(r) = rest
        .strip_prefix("about")
        .filter(|r| r.starts_with(char::is_whitespace))
    {
        let mut r = r;
        loop {
            let t = r.trim_start();
            let mut quoted = false;
            let end = t
                .find(|c: char| {
                    quoted ^= c == '\'';
                    !quoted && (c == ',' || c == ';' || c == '{' || c.is_whitespace())
                })
                .unwrap_or(t.len());
            if end == 0 {
                break;
            }
            about.push(t[..end].to_string());
            let a = t[end..].trim_start();
            match a.strip_prefix(',') {
                Some(n) => r = n,
                None => {
                    r = a;
                    break;
                }
            }
        }
        rest = r.trim_start();
    }
    Some(Head { name, about, rest })
}

/// A value as it is read: a single string without quotes and escapes, an enumeration literal by
/// its last name (`StatusKind::open` is `open`), anything else as written on one line. A text keeps
/// its `::`.
fn plain((v, quoted): (String, bool)) -> String {
    let t = v.trim();
    let ok = |s: &str| ident(s).is_some_and(|(_, r)| r.is_empty());
    match t.rsplit_once("::") {
        Some((_, last)) if !quoted && t.split("::").all(ok) => last.to_string(),
        _ if quoted => v,
        _ => t.to_string(),
    }
}

/// The name that a declaration before its `=` gives a value: `x`, `:>> x`, `attribute x : T`,
/// `x[1]`, `'my name'`.
fn declared_name(prefix: &str) -> Option<String> {
    let s: Vec<char> = prefix.chars().collect();
    let (mut end, mut i) = (s.len(), 0);
    while i < s.len() {
        if s[i] == '\'' {
            i = skip_quoted(&s, i);
        } else if s[i] == '['
            || (s[i] == ':'
                && s.get(i + 1) != Some(&':')
                && s.get(i + 1) != Some(&'>')
                && !(i > 0 && s[i - 1] == ':'))
        {
            end = i;
            break;
        }
        i += 1;
    }
    let head: String = s[..end].iter().collect();
    let head = head.trim_end();
    if let Some(q) = head.strip_suffix('\'') {
        return q.rfind('\'').map(|i| q[i + 1..].to_string());
    }
    let name: String = head
        .rsplit(|c: char| !(c.is_alphanumeric() || c == '_'))
        .next()
        .unwrap_or("")
        .to_string();
    (!name.is_empty()).then_some(name)
}

/// The names after `about` of a `metadata` element, as written.
pub(crate) fn about_names(text: &str) -> Vec<String> {
    head(&strip_comments(text))
        .map(|h| h.about)
        .unwrap_or_default()
}

/// `name = value;` statements of a body `{ ... }` without comments (also `attribute :>> name = value;`).
fn body_values(rest: &str) -> Vec<(String, String)> {
    let Some(body) = rest.strip_prefix('{') else {
        return Vec::new();
    };
    let s: Vec<char> = body.chars().collect();
    let mut stmts: Vec<String> = Vec::new();
    let (mut cur, mut depth, mut i) = (String::new(), 0i32, 0usize);
    while i < s.len() {
        let c = s[i];
        if c == '"' || c == '\'' {
            let e = skip_quoted(&s, i).min(s.len() - 1);
            if depth == 0 {
                cur.extend(&s[i..=e]);
            }
            i = e + 1;
            continue;
        }
        match c {
            '{' => depth += 1,
            '}' if depth == 0 => break,
            '}' => {
                depth -= 1;
                // `attribute x = 1 { ... }` ends with its body.
                if depth == 0 {
                    stmts.push(std::mem::take(&mut cur));
                }
            }
            ';' if depth == 0 => stmts.push(std::mem::take(&mut cur)),
            _ if depth == 0 => cur.push(c),
            _ => {}
        }
        i += 1;
    }
    let mut out = Vec::new();
    for st in stmts {
        let chars: Vec<char> = st.chars().collect();
        let mut j = 0;
        let mut eq = None;
        while j < chars.len() {
            if chars[j] == '"' || chars[j] == '\'' {
                j = skip_quoted(&chars, j) + 1;
                continue;
            }
            if chars[j] == '='
                && chars.get(j + 1) != Some(&'=')
                && chars.get(j + 1) != Some(&'>')
                && !(j > 0 && "=!<>".contains(chars[j - 1]))
            {
                eq = Some(j);
                break;
            }
            j += 1;
        }
        let Some(eq) = eq else { continue };
        let prefix: String = chars[..eq].iter().collect();
        if let (Some(name), Some(v)) = (declared_name(&prefix), feature_value(&format!("{st};"))) {
            out.push((name, plain(v)));
        }
    }
    out
}

fn meta_of(cx: &Cx, m: Eid) -> Option<Meta> {
    let text = strip_comments(cx.text(m));
    let h = head(&text)?;
    Some(Meta {
        name: h.name,
        about: !h.about.is_empty(),
        values: body_values(h.rest),
    })
}

/// The annotations of `e` written inside it, then those that name it with `about`.
pub(super) fn annotations(cx: &Cx, idx: &PlanIndex, e: Eid) -> Vec<Meta> {
    let mut out: Vec<Meta> = cx
        .members(e)
        .into_iter()
        .filter(|&m| cx.el(m).kind == "metadata")
        .filter_map(|m| meta_of(cx, m).filter(|x| !x.about))
        .collect();
    for &m in idx.about.get(&e).map(Vec::as_slice).unwrap_or(&[]) {
        out.extend(meta_of(cx, m));
    }
    out
}

/// What the planning views show of an element.
#[derive(Clone, Debug, Default, PartialEq)]
pub(super) struct Planned {
    pub status: Option<String>,
    pub rationale: Vec<String>,
    pub issue: Vec<String>,
}

pub(super) fn planned(cx: &Cx, idx: &PlanIndex, e: Eid) -> Planned {
    let mut p = Planned::default();
    for a in annotations(cx, idx, e) {
        match a.name.as_str() {
            "StatusInfo" => {
                if p.status.is_none() {
                    p.status = a.value("status").map(str::to_string);
                }
            }
            "Rationale" => p.rationale.extend(a.value("text").map(str::to_string)),
            "Issue" => p.issue.extend(a.value("text").map(str::to_string)),
            _ => {}
        }
    }
    p
}

/// The status of `e` itself, else that of the nearest owner that has one, and who says it.
pub(super) fn status_and_source(cx: &Cx, idx: &PlanIndex, e: Eid) -> Option<(String, Eid)> {
    let mut cur = Some(e);
    let mut n = 0;
    while let Some(x) = cur {
        if let Some(s) = planned(cx, idx, x).status {
            return Some((s, x));
        }
        cur = cx.owner(x);
        n += 1;
        if n > 64 {
            break;
        }
    }
    None
}

/// For an element without a declared status: the nearest definition, itself or an owner, that is
/// open because every usage of it is.
pub(super) fn open_by_usages(cx: &Cx, idx: &PlanIndex, e: Eid) -> Option<Eid> {
    if idx.open_definitions.is_empty() {
        return None;
    }
    std::iter::successors(Some(e), |&x| cx.owner(x))
        .take(64)
        .find(|x| idx.open_definitions.contains(x))
}

/// The declared status; without one, `open` for a requirement definition of which every usage is
/// open, and for what it owns.
pub(super) fn effective_status(cx: &Cx, idx: &PlanIndex, e: Eid) -> Option<String> {
    status_and_source(cx, idx, e)
        .map(|(s, _)| s)
        .or_else(|| open_by_usages(cx, idx, e).map(|_| "open".to_string()))
}

/// A status in words for people.
pub(super) fn status_word(status: &str) -> &str {
    if status == "tbc" {
        "waits for approval"
    } else {
        status
    }
}

/// The word that the document shows for a status. `done` is the normal case and says nothing, except
/// where the owner is not done. `repeat` is false for a scenario: it does not repeat its requirement.
pub(super) fn shown_status(
    status: Option<&str>,
    owner: Option<&str>,
    repeat: bool,
) -> Option<String> {
    let s = status?;
    if (!repeat && status == owner) || (s == "done" && matches!(owner, None | Some("done"))) {
        return None;
    }
    Some(status_word(s).to_string())
}

/// The types an element has, nearest first (each once, library types too).
fn type_chain(cx: &Cx, e: Eid) -> Vec<Eid> {
    let mut out: Vec<Eid> = Vec::new();
    let mut seen: HashSet<Eid> = HashSet::from([e]);
    let mut level = vec![e];
    let mut depth = 0;
    while !level.is_empty() && depth < 20 {
        let mut next = Vec::new();
        for &x in &level {
            let el = cx.el(x);
            for n in el.type_names.iter().chain(el.specializes.iter()) {
                if let Some(def) = cx.resolve(n, cx.owner(x).unwrap_or(x)) {
                    if seen.insert(def) {
                        out.push(def);
                        next.push(def);
                    }
                }
            }
        }
        level = next;
        depth += 1;
    }
    out
}

/// The value that `e` or its types give to the attribute `name`, and whether it is a text.
fn value_of(cx: &Cx, e: Eid, chain: &[Eid], name: &str) -> Option<(String, bool)> {
    for d in std::iter::once(e).chain(chain.iter().copied()) {
        for m in cx.members(d) {
            if is_value_feature(cx, m) && cx.el(m).name.as_deref() == Some(name) {
                if let Some(v) = feature_value(cx.text(m)).filter(|v| !v.0.is_empty()) {
                    let quoted = v.1;
                    return Some((plain(v), quoted));
                }
            }
        }
    }
    None
}

fn declares(cx: &Cx, e: Eid, chain: &[Eid], name: &str) -> bool {
    std::iter::once(e).chain(chain.iter().copied()).any(|d| {
        cx.members(d)
            .into_iter()
            .any(|m| is_attribute(cx, m) && cx.el(m).name.as_deref() == Some(name))
    })
}

/// The attributes that `e` itself gives a value (`attribute :>> path = "x";`), in order.
pub(super) fn own_attribute_values(cx: &Cx, e: Eid) -> Vec<(String, String)> {
    cx.members(e)
        .into_iter()
        .filter(|&m| is_value_feature(cx, m))
        .filter_map(|m| {
            let v = feature_value(cx.text(m)).filter(|v| !v.0.is_empty())?;
            Some((cx.el(m).name.clone()?, plain(v)))
        })
        .collect()
}

/// The artifacts that a `dependency` from `e` names, in the order written.
pub(super) fn artifacts_of(cx: &Cx, idx: &PlanIndex, e: Eid) -> Vec<ArtifactInfo> {
    let mut out: Vec<ArtifactInfo> = Vec::new();
    for &t in idx.deps.get(&e).map(Vec::as_slice).unwrap_or(&[]) {
        let chain = type_chain(cx, t);
        if !(declares(cx, t, &chain, "path") && declares(cx, t, &chain, "role")) {
            continue;
        }
        let (Some((path, true)), Some((role, _))) = (
            value_of(cx, t, &chain, "path"),
            value_of(cx, t, &chain, "role"),
        ) else {
            continue;
        };
        let qn = cx.el(t).qualified_name.clone().unwrap_or_default();
        if out.iter().any(|a| a.qualified_name == qn) {
            continue;
        }
        out.push(ArtifactInfo {
            name: cx.el(t).name.clone().unwrap_or_else(|| qn.clone()),
            qualified_name: qn,
            path,
            role,
            status: planned(cx, idx, t).status,
        });
    }
    out
}
