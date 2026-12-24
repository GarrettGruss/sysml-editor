//! Standard metadata and declared attribute values, read as text: `StatusInfo`, `Rationale`,
//! `Issue`, any annotation with values, and the artifacts that a `dependency` links to an
//! element (D260, D267, D273). The core does not know the planning library by name.
//!
//! An artifact is any element that has the attributes `path` and `role` (declared by its type, or
//! given by the element itself): the rule needs no library, and a project that names its own
//! type for files is covered.

use super::requirements_model::{
    feature_value_text, ident, is_attribute, is_value_feature, skip_comment, skip_quoted, Cx,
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
}

impl PlanIndex {
    pub fn new(cx: &Cx) -> PlanIndex {
        let mut about: HashMap<Eid, Vec<Eid>> = HashMap::new();
        let mut deps: HashMap<Eid, Vec<Eid>> = HashMap::new();
        cx.walk_all(&mut |e| {
            let el = cx.el(e);
            let from = cx.owner(e).unwrap_or(e);
            if el.kind == "metadata" {
                if let Some(h) = head(cx.text(e)) {
                    for a in h.about {
                        if let Some(t) = cx.resolve(&a, from) {
                            about.entry(t).or_default().push(e);
                        }
                    }
                }
            } else if el.kind == "dependency" && el.ends.len() >= 2 {
                if let Some(c) = cx.resolve(&el.ends[0], from) {
                    for t in &el.ends[1..] {
                        if let Some(t) = cx.resolve(t, from) {
                            deps.entry(c).or_default().push(t);
                        }
                    }
                }
            }
        });
        PlanIndex { about, deps }
    }
}

struct Head<'a> {
    name: String,
    about: Vec<String>,
    /// The text after the head: `{ ... }` or `;`.
    rest: &'a str,
}

fn qualified(s: &str) -> Option<(String, &str)> {
    let (first, mut after) = ident(s.trim_start())?;
    let mut last = first.to_string();
    loop {
        let a = after.trim_start();
        let Some(a) = a.strip_prefix("::") else { break };
        let Some((seg, next)) = ident(a.trim_start()) else {
            break;
        };
        last = seg.to_string();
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
            let end = t
                .find(|c: char| c == ',' || c == ';' || c == '{' || c.is_whitespace())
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
/// its last name (`StatusKind::open` is `open`), anything else as written on one line.
fn plain(v: String) -> String {
    let t = v.trim();
    let mut parts = t.split("::");
    let ok = |s: &str| ident(s).is_some_and(|(i, r)| i.len() == s.len() && r.is_empty());
    let all: Vec<&str> = parts.by_ref().collect();
    if all.len() > 1 && all.iter().all(|p| ok(p)) {
        return all[all.len() - 1].to_string();
    }
    t.to_string()
}

/// `name = value;` statements of a body `{ ... }` (also `attribute :>> name = value;`).
fn body_values(rest: &str) -> Vec<(String, String)> {
    let Some(body) = rest.strip_prefix('{') else {
        return Vec::new();
    };
    let s: Vec<char> = body.chars().collect();
    let mut stmts: Vec<String> = Vec::new();
    let (mut cur, mut depth, mut i) = (String::new(), 0i32, 0usize);
    while i < s.len() {
        let c = s[i];
        if let Some(e) = skip_comment(&s, i) {
            i = e + 1;
            cur.push(' ');
            continue;
        }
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
            '}' => {
                if depth == 0 {
                    break;
                }
                depth -= 1;
            }
            ';' if depth == 0 => {
                stmts.push(std::mem::take(&mut cur));
                i += 1;
                continue;
            }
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
        let name = prefix
            .split(|c: char| !(c.is_alphanumeric() || c == '_'))
            .rfind(|w| !w.is_empty());
        let (Some(name), Some(v)) = (name, feature_value_text(&format!("{st};"))) else {
            continue;
        };
        out.push((name.to_string(), plain(v)));
    }
    out
}

fn meta_of(cx: &Cx, m: Eid) -> Option<Meta> {
    let h = head(cx.text(m))?;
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

/// The status of `e` itself, else that of the nearest owner that has one.
pub(super) fn effective_status(cx: &Cx, idx: &PlanIndex, e: Eid) -> Option<String> {
    let mut cur = Some(e);
    let mut n = 0;
    while let Some(x) = cur {
        if let Some(s) = planned(cx, idx, x).status {
            return Some(s);
        }
        cur = cx.owner(x);
        n += 1;
        if n > 64 {
            break;
        }
    }
    None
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

/// The value that `e` or its types give to the attribute `name`.
fn value_of(cx: &Cx, e: Eid, chain: &[Eid], name: &str) -> Option<String> {
    for d in std::iter::once(e).chain(chain.iter().copied()) {
        for m in cx.members(d) {
            if is_value_feature(cx, m) && cx.el(m).name.as_deref() == Some(name) {
                if let Some(v) = feature_value_text(cx.text(m)).filter(|v| !v.is_empty()) {
                    return Some(plain(v));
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
            let v = feature_value_text(cx.text(m)).filter(|v| !v.is_empty())?;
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
        let (Some(path), Some(role)) = (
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
