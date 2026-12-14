//! The DoDAF model helpers and table views (port of `src/dodaf/library.ts`, `allocation.ts`,
//! `render.ts` and `tables/`): metadata selection, function homes, the AV-1, AV-2, CV-1, OV-4,
//! OV-5a, SV-5a, StdV-1 and DIV-2 tables, and their Markdown.

use super::diagram_model::is_structure;
use super::ToolContext;
use crate::edit::behavior_model as bm;
use crate::edit::Project;
use crate::model::Element;
use crate::resolve::Resolver;
use crate::workspace::Eid;
use serde_json::{json, Map, Value};
use std::cell::RefCell;
use std::cmp::Ordering;
use std::collections::{HashMap, HashSet};

pub(super) const DODAF_PACKAGE: &str = "DoDAF";

/// A model problem a table builder found.
#[derive(Debug, Clone)]
pub(super) struct Gap {
    pub view: String,
    pub element: Option<String>,
    pub message: String,
}

impl Gap {
    pub fn new(view: &str, element: Option<String>, message: String) -> Gap {
        Gap {
            view: view.into(),
            element,
            message,
        }
    }
    pub fn json(&self) -> Value {
        let mut m = Map::new();
        m.insert("view".into(), json!(self.view));
        if let Some(e) = &self.element {
            m.insert("element".into(), json!(e));
        }
        m.insert("message".into(), json!(self.message));
        Value::Object(m)
    }
}

pub(super) struct Table {
    pub columns: Vec<String>,
    pub rows: Vec<Vec<String>>,
    pub gaps: Vec<Gap>,
}

fn cols(c: &[&str]) -> Vec<String> {
    c.iter().map(|s| s.to_string()).collect()
}

/// The model as the DoDAF generator reads it.
pub(super) struct Dx<'a> {
    pub ctx: &'a ToolContext<'a>,
    pub p: &'a Project,
    pub r: Resolver<'a>,
    names: RefCell<HashMap<Eid, Vec<String>>>,
    selected: RefCell<HashMap<(String, bool), Vec<Eid>>>,
}

fn name_token(s: &str, allow_hash: bool) -> usize {
    let b = s.as_bytes();
    let mut i = 0;
    while i < b.len() {
        if b[i] == b':' {
            if b.get(i + 1) == Some(&b':') {
                i += 2;
                continue;
            }
            break;
        }
        let c = s[i..].chars().next().unwrap();
        if c.is_whitespace() || matches!(c, ';' | '{' | '}') || (!allow_hash && c == '#') {
            break;
        }
        i += c.len_utf8();
    }
    i
}

/// The definition name of a metadata member's text (`@Name`, `@x : Name`, `metadata Name`).
fn metadata_name(body: &str) -> Option<&str> {
    let rest = if let Some(r) = body.strip_prefix('@') {
        r
    } else {
        let r = body.strip_prefix("metadata")?;
        if r.starts_with(|c: char| c.is_alphanumeric() || c == '_') {
            return None;
        }
        r
    };
    let rest = rest.trim_start();
    // Optional `x :` or `x typed by` before the name.
    let t1 = rest
        .find(|c: char| c.is_whitespace() || matches!(c, ';' | '{' | '}' | ':'))
        .unwrap_or(rest.len());
    if t1 > 0 {
        let after = rest[t1..].trim_start();
        let tail = if let Some(x) = after.strip_prefix(':') {
            Some(x)
        } else if let Some(x) = after.strip_prefix("typed") {
            let y = x.trim_start();
            (y.len() < x.len() && y.starts_with("by")).then(|| &y[2..])
        } else {
            None
        };
        if let Some(tail) = tail {
            let tail = tail.trim_start();
            let n = name_token(tail, true);
            if n > 0 {
                return Some(&tail[..n]);
            }
        }
    }
    let n = name_token(rest, true);
    (n > 0).then(|| &rest[..n])
}

/// The metadata tags an element's own text names: its `#Name` prefixes, or for a `@Name { ... }` /
/// `metadata Name` member the definition it names. The client resolves tags only through the model
/// dump's `resolved` table, so the dump asks the resolver for these too.
pub(crate) fn tag_names(text: &str, kind: &str) -> Vec<String> {
    if kind == "metadata" {
        return metadata_name(text).map(String::from).into_iter().collect();
    }
    let mut out = Vec::new();
    let mut head = text;
    while let Some(rest) = head.trim_start().strip_prefix('#') {
        let rest = rest.trim_start();
        let n = name_token(rest, false);
        if n == 0 {
            break;
        }
        out.push(rest[..n].to_string());
        head = &rest[n..];
    }
    out
}

fn unquote(v: &str) -> String {
    let t = v.trim();
    let b = t.as_bytes();
    if b.len() >= 2 && (b[0] == b'"' || b[0] == b'\'') && b[b.len() - 1] == b[0] {
        t[1..t.len() - 1].to_string()
    } else {
        t.to_string()
    }
}

/// `attributeValue`: the value of `attr = v` written in `text`.
fn attribute_in(text: &str, attr: &str) -> Option<String> {
    let mut from = 0;
    while let Some(off) = text[from..].find(attr) {
        let at = from + off;
        from = at + attr.len().max(1);
        let ok_before = at == 0
            || text[..at]
                .chars()
                .next_back()
                .is_some_and(|c| c.is_whitespace() || c == '{' || c == ';');
        if !ok_before {
            continue;
        }
        let mut rest = text[at + attr.len()..].trim_start();
        if let Some(x) = rest.strip_prefix(':') {
            let end = x.find(['=', ';', '{', '}']).unwrap_or(x.len());
            rest = &x[end..];
        }
        let Some(v) = rest.strip_prefix('=') else {
            continue;
        };
        let v = v.trim_start();
        if let Some(q) = v.strip_prefix('"') {
            let b = q.as_bytes();
            let mut i = 0;
            while i < b.len() {
                if b[i] == b'\\' && i + 1 < b.len() {
                    i += 2;
                    continue;
                }
                if b[i] == b'"' {
                    return Some(unquote(&v[..i + 2]));
                }
                i += 1;
            }
        }
        if let Some(q) = v.strip_prefix('\'') {
            if let Some(e) = q.find('\'') {
                return Some(unquote(&v[..e + 2]));
            }
        }
        let end = v.find([';', '}']).unwrap_or(v.len());
        if end > 0 {
            return Some(unquote(&v[..end]));
        }
    }
    None
}

pub(super) fn cmp(a: &str, b: &str) -> Ordering {
    a.encode_utf16().cmp(b.encode_utf16())
}

/// Close to `Intl.Collator("en", { sensitivity: "base" })` for identifiers: case ignored,
/// punctuation before digits before letters.
fn collate(a: &str, b: &str) -> Ordering {
    let key = |s: &str| -> Vec<(u8, char)> {
        s.chars()
            .map(|c| {
                if c.is_alphabetic() {
                    (3, c.to_lowercase().next().unwrap_or(c))
                } else if c.is_ascii_digit() {
                    (2, c)
                } else if c.is_whitespace() {
                    (0, c)
                } else {
                    (1, c)
                }
            })
            .collect()
    };
    key(a).cmp(&key(b))
}

pub(super) fn esc_name(s: &str) -> String {
    let mut out = String::new();
    let mut last_bad = false;
    for c in s.chars() {
        if c.is_ascii_alphanumeric() || c == '_' || c == '.' || c == '-' {
            out.push(c);
            last_bad = false;
        } else if !last_bad {
            out.push('_');
            last_bad = true;
        }
    }
    out
}

impl<'a> Dx<'a> {
    pub fn new(ctx: &'a ToolContext<'a>) -> Dx<'a> {
        Dx {
            ctx,
            p: ctx.project,
            r: Resolver::new(&ctx.project.ws),
            names: RefCell::default(),
            selected: RefCell::default(),
        }
    }
    pub fn el(&self, e: Eid) -> &'a Element {
        self.p.ws.el(e)
    }
    pub fn kind(&self, e: Eid) -> &'a str {
        bm::eff_kind(self.p.ws.el(e))
    }
    pub fn members(&self, e: Eid) -> Vec<Eid> {
        bm::members_of(self.p, e)
    }
    pub fn owner(&self, e: Eid) -> Option<Eid> {
        self.p.ws.owner(e)
    }
    pub fn qn(&self, e: Eid) -> Option<&'a str> {
        self.el(e).qualified_name.as_deref()
    }
    pub fn name(&self, e: Eid) -> Option<&'a str> {
        self.el(e).name.as_deref()
    }
    pub fn find(&self, qn: &str) -> Option<Eid> {
        self.p.ws.with_qualified_name(qn).first().copied()
    }
    pub fn resolve(&self, name: &str, from: Eid) -> Option<Eid> {
        self.r.resolve(name, from)
    }
    pub fn text(&self, e: Eid) -> &'a str {
        let x = self.el(e);
        self.p
            .doc_of(e)
            .and_then(|d| d.text.get(x.span.start..x.span.end))
            .unwrap_or("")
    }
    /// Workspace-relative path of the element's file.
    pub fn file(&self, e: Eid) -> Option<&'a str> {
        self.p.doc_of(e).map(|d| d.file.as_str())
    }
    pub fn doc(&self, e: Eid) -> String {
        self.p
            .doc_of(e)
            .and_then(|d| crate::model_api::documentation(&d.tree, &d.text, e.el as usize))
            .map(|s| s.trim().to_string())
            .unwrap_or_default()
    }
    pub fn label(&self, e: Eid) -> String {
        let x = self.el(e);
        x.qualified_name
            .clone()
            .or_else(|| x.name.clone())
            .unwrap_or_else(|| x.kind.clone())
    }
    pub fn types(&self, e: Eid) -> Vec<Eid> {
        self.el(e)
            .type_names
            .iter()
            .filter_map(|t| self.resolve(t, e))
            .collect()
    }
    /// `e`'s own documentation, or for a usage the documentation of the first definition it is typed by that has any (#587).
    pub fn doc_or_definition(&self, e: Eid) -> String {
        let own = self.doc(e);
        if !own.is_empty() || !self.el(e).is_usage {
            return own;
        }
        for t in self.types(e) {
            if self.el(t).is_definition {
                let d = self.doc(t);
                if !d.is_empty() {
                    return d;
                }
            }
        }
        String::new()
    }
    /// `a` owns `e` (at any depth, not itself).
    pub fn is_under(&self, a: Eid, e: Eid) -> bool {
        let mut o = self.owner(e);
        while let Some(x) = o {
            if x == a {
                return true;
            }
            o = self.owner(x);
        }
        false
    }
    /// `e` is `root` or its qualified name is below `root`'s.
    pub fn within(&self, root: Eid, e: Eid) -> bool {
        match (self.qn(root), self.qn(e)) {
            (Some(r), Some(q)) => q == r || q.starts_with(&format!("{r}::")),
            _ => false,
        }
    }
    /// Strictly below `root` by qualified name.
    pub fn below(&self, root: Eid, e: Eid) -> bool {
        match (self.qn(root), self.qn(e)) {
            (Some(r), Some(q)) => q.starts_with(&format!("{r}::")),
            _ => false,
        }
    }
    pub fn action_like(&self, e: Eid) -> bool {
        super::diagram_model::is_action_like(self.kind(e))
    }
    pub fn structure(&self, e: Eid) -> bool {
        is_structure(self.kind(e))
    }
    /// The workspace root elements, in document order.
    pub fn roots(&self) -> Vec<Eid> {
        self.p
            .docs
            .iter()
            .flat_map(|d| self.p.ws.doc_roots(d.slot).collect::<Vec<_>>())
            .collect()
    }
    /// `root` and everything it owns, depth first.
    pub fn descendants(&self, root: Eid) -> Vec<Eid> {
        let mut out = Vec::new();
        let mut seen = HashSet::new();
        fn visit(d: &Dx, e: Eid, out: &mut Vec<Eid>, seen: &mut HashSet<Eid>) {
            if !seen.insert(e) {
                return;
            }
            out.push(e);
            for m in d.members(e) {
                visit(d, m, out, seen);
            }
        }
        visit(self, root, &mut out, &mut seen);
        out
    }
    pub fn element_like(&self, e: Eid) -> bool {
        let x = self.el(e);
        !matches!(x.kind.as_str(), "metadata" | "doc" | "comment" | "import")
            && (x.is_usage || x.is_definition || x.kind == "package")
    }

    /// `annotationNames`: `#Name` prefixes and owned `@Name` / `metadata Name` members.
    pub fn annotation_names(&self, e: Eid) -> Vec<String> {
        if let Some(v) = self.names.borrow().get(&e) {
            return v.clone();
        }
        let mut out = Vec::new();
        let mut head = self.text(e);
        loop {
            let t = head.trim_start();
            let Some(rest) = t.strip_prefix('#') else {
                break;
            };
            let rest = rest.trim_start();
            let n = name_token(rest, false);
            if n == 0 {
                break;
            }
            out.push(rest[..n].to_string());
            head = &rest[n..];
        }
        for m in self.p.ws.members(e) {
            if self.el(m).kind != "metadata" {
                continue;
            }
            if let Some(n) = metadata_name(self.text(m)) {
                out.push(n.to_string());
            }
        }
        self.names.borrow_mut().insert(e, out.clone());
        out
    }

    /// `isRefUsage`: a usage written with `ref`.
    pub fn is_ref_usage(&self, e: Eid) -> bool {
        if !self.el(e).is_usage {
            return false;
        }
        let mut t = self.text(e);
        loop {
            if let Some(rest) = t.strip_prefix('#') {
                let rest = rest.trim_start();
                let n = name_token(rest, false);
                if n == 0 || !rest[n..].starts_with(char::is_whitespace) {
                    return false;
                }
                t = rest[n..].trim_start();
                continue;
            }
            let w = t
                .find(|c: char| !(c.is_alphanumeric() || c == '_'))
                .unwrap_or(t.len());
            let word = &t[..w];
            if word == "ref" {
                return true;
            }
            let modifier = matches!(
                word,
                "private"
                    | "public"
                    | "protected"
                    | "abstract"
                    | "readonly"
                    | "derived"
                    | "end"
                    | "in"
                    | "out"
                    | "inout"
            );
            if !modifier || !t[w..].starts_with(char::is_whitespace) {
                return false;
            }
            t = t[w..].trim_start();
        }
    }

    fn library_name(&self, name: &str, from: Eid) -> Option<&'a str> {
        let r = self.resolve(name, from)?;
        let n = self.name(r)?;
        (self.qn(r) == Some(format!("{DODAF_PACKAGE}::{n}").as_str())).then_some(n)
    }

    /// `dodafNames`: the DoDAF library names `e` is annotated with.
    pub fn dodaf_names(&self, e: Eid) -> Vec<&'a str> {
        let mut out = Vec::new();
        for n in self.annotation_names(e) {
            if let Some(r) = self.library_name(&n, e) {
                if !out.contains(&r) {
                    out.push(r);
                }
            }
        }
        out
    }

    /// `selectByMetadata`: every element annotated with the DoDAF definition `def`.
    pub fn select(&self, def: &str, direct_only: bool) -> Vec<Eid> {
        let key = (def.to_string(), direct_only);
        if let Some(v) = self.selected.borrow().get(&key) {
            return v.clone();
        }
        let out = self.select_uncached(def, direct_only);
        self.selected.borrow_mut().insert(key, out.clone());
        out
    }

    fn select_uncached(&self, def: &str, direct_only: bool) -> Vec<Eid> {
        let target = self
            .p
            .ws
            .with_qualified_name(def)
            .into_iter()
            .find(|&e| self.el(e).kind == "metadata def")
            .or_else(|| self.find(&format!("{DODAF_PACKAGE}::{def}")));
        let Some(target) = target else {
            return Vec::new();
        };
        let mut out = Vec::new();
        let mut all = Vec::new();
        fn visit(d: &Dx, e: Eid, t: Eid, out: &mut Vec<Eid>, all: &mut Vec<Eid>) {
            let x = d.el(e);
            if !matches!(x.kind.as_str(), "metadata" | "doc" | "import")
                && (x.is_usage || x.is_definition || x.kind == "package")
            {
                all.push(e);
                if d.annotation_names(e)
                    .iter()
                    .any(|n| d.resolve(n, e) == Some(t))
                {
                    out.push(e);
                }
            }
            for m in d.members(e) {
                visit(d, m, t, out, all);
            }
        }
        for r in self.roots() {
            visit(self, r, target, &mut out, &mut all);
        }
        let defs: HashSet<Eid> = out
            .iter()
            .copied()
            .filter(|&e| self.el(e).is_definition)
            .collect();
        if direct_only || defs.is_empty() {
            return out;
        }
        let typed_by = |e: Eid| -> Option<Eid> {
            if !self.el(e).is_usage || self.is_ref_usage(e) {
                return None;
            }
            self.types(e).into_iter().find(|d| defs.contains(d))
        };
        let typed: Vec<(Eid, Eid)> = all
            .iter()
            .filter_map(|&e| typed_by(e).map(|d| (e, d)))
            .collect();
        let replaced: HashSet<Eid> = typed.iter().map(|x| x.1).collect();
        let typed_set: HashSet<Eid> = typed.iter().map(|x| x.0).collect();
        let chosen: HashSet<Eid> = out.iter().copied().collect();
        all.into_iter()
            .filter(|e| (chosen.contains(e) && !replaced.contains(e)) || typed_set.contains(e))
            .collect()
    }

    /// `annotated`: elements under `root` (itself included) tagged `name`, by qualified name.
    pub fn annotated(&self, root: Eid, name: &str) -> Vec<Eid> {
        let els: Vec<Eid> = self
            .descendants(root)
            .into_iter()
            .filter(|&e| self.element_like(e))
            .collect();
        let own: Vec<Eid> = els
            .iter()
            .copied()
            .filter(|&e| self.dodaf_names(e).contains(&name))
            .collect();
        let defs: HashSet<Eid> = own
            .iter()
            .copied()
            .filter(|&e| self.el(e).is_definition)
            .collect();
        let typed: Vec<Eid> = els
            .iter()
            .copied()
            .filter(|&e| {
                self.el(e).is_usage
                    && !self.is_ref_usage(e)
                    && self.types(e).iter().any(|d| defs.contains(d))
            })
            .collect();
        let replaced: HashSet<Eid> = typed.iter().flat_map(|&e| self.types(e)).collect();
        let mut out: Vec<Eid> = Vec::new();
        for e in own
            .into_iter()
            .filter(|e| !replaced.contains(e))
            .chain(typed)
        {
            if !out.contains(&e) {
                out.push(e);
            }
        }
        self.sort_by_name(out)
    }

    pub fn sort_by_name(&self, mut v: Vec<Eid>) -> Vec<Eid> {
        v.sort_by(|&a, &b| cmp(&self.label(a), &self.label(b)));
        v
    }

    /// `dodafKind`: the DoDAF term for the first DoDAF annotation.
    pub fn dodaf_kind(&self, e: Eid) -> String {
        match self.dodaf_names(e).first() {
            None => String::new(),
            Some(n) => UAF_TO_DODAF
                .iter()
                .find(|u| u.0 == *n)
                .map_or(n.to_string(), |u| u.1.to_string()),
        }
    }

    pub fn attribute_value(&self, e: Eid, attr: &str) -> Option<String> {
        attribute_in(self.text(e), attr)
    }

    /// `metadataMembers`: the owned `@Name { ... }` members for DoDAF definition `name`.
    pub fn metadata_members(&self, e: Eid, name: &str) -> Vec<Eid> {
        self.p
            .ws
            .members(e)
            .filter(|&m| {
                self.el(m).kind == "metadata"
                    && metadata_name(self.text(m))
                        .and_then(|t| self.library_name(t, e))
                        .is_some_and(|n| n == name)
            })
            .collect()
    }

    /// `metadataMember`: the first owned `@Name { ... }` member for DoDAF definition `name`.
    pub fn metadata_member(&self, e: Eid, name: &str) -> Option<Eid> {
        self.metadata_members(e, name).into_iter().next()
    }

    /// `functionHomes`: the system of each function in `fns`.
    pub fn function_homes(&self, scope: Eid, fns: &[Eid]) -> HashMap<Eid, Eid> {
        let mut out = HashMap::new();
        let mut systems: HashSet<Eid> = self
            .select("System", false)
            .into_iter()
            .filter(|&s| self.within(scope, s) && self.structure(s))
            .collect();
        for s in self.select("System", true) {
            if self.within(scope, s) && self.structure(s) {
                systems.insert(s);
            }
        }
        let is_system = |e: Eid| {
            systems.contains(&e)
                || (self.el(e).is_usage && self.types(e).iter().any(|d| systems.contains(d)))
        };
        let allocs: Vec<Eid> = self
            .all_below(scope)
            .into_iter()
            .filter(|&e| matches!(self.kind(e), "allocate" | "allocation"))
            .collect();
        for &f in fns {
            if let Some(o) = self.owner(f) {
                if self.structure(o) && self.qn(o).is_some() {
                    out.insert(f, o);
                    continue;
                }
            }
            for &a in &allocs {
                let ends: Vec<Option<Eid>> =
                    self.el(a).ends.iter().map(|n| self.resolve(n, a)).collect();
                if !ends.contains(&Some(f)) {
                    continue;
                }
                if let Some(sys) = ends
                    .iter()
                    .flatten()
                    .copied()
                    .find(|&e| e != f && is_system(e))
                {
                    out.insert(f, sys);
                    break;
                }
            }
        }
        out
    }

    /// Every element in `e`'s tree (itself included), without the cycle guard.
    pub fn all_below(&self, e: Eid) -> Vec<Eid> {
        let mut out = vec![e];
        let mut i = 0;
        while i < out.len() {
            let x = out[i];
            out.splice(i + 1..i + 1, self.members(x));
            i += 1;
        }
        out
    }

    pub fn resolved_ends(&self, e: Eid) -> Vec<Eid> {
        self.el(e)
            .ends
            .iter()
            .filter_map(|n| self.resolve(n, e))
            .collect()
    }
}

pub(super) const UAF_TO_DODAF: [(&str, &str); 11] = [
    (
        "ArchitectureDescription",
        "Architectural Description (AV-1)",
    ),
    ("Capability", "Capability"),
    ("Vision", "Vision (CV-1)"),
    ("OperationalPerformer", "Performer"),
    ("OperationalActivity", "Operational Activity"),
    ("OperationalExchange", "Resource Flow (OV-2)"),
    ("Organization", "Organization"),
    ("System", "System (resource performer)"),
    ("SystemFunction", "System Function (SV-4)"),
    ("Standard", "Standard"),
    ("OV1Graphic", "OV-1 graphic"),
];

// ---------------------------------------------------------------- render.ts

/// `escapeMd`: model text made safe for Markdown.
pub(super) fn escape_md(s: &str) -> String {
    let mut out = String::with_capacity(s.len());
    for c in s.chars() {
        match c {
            '\\' => out.push_str("\\\\"),
            '&' => out.push_str("&amp;"),
            '<' => out.push_str("&lt;"),
            '>' => out.push_str("&gt;"),
            '[' => out.push_str("\\["),
            ']' => out.push_str("\\]"),
            '|' => out.push_str("\\|"),
            _ => out.push(c),
        }
    }
    if out.starts_with('!') {
        out.insert(0, '\\');
    }
    out
}

fn md_cell(s: &str) -> String {
    let lead = s.len() - s.trim_start_matches(' ').len();
    "&nbsp;".repeat(lead)
        + &escape_md(&s[lead..])
            .replace("\r\n", "<br>")
            .replace('\n', "<br>")
}

pub(super) fn render_markdown(t: &Table) -> String {
    let head = format!(
        "| {} |",
        t.columns
            .iter()
            .map(|c| md_cell(c))
            .collect::<Vec<_>>()
            .join(" | ")
    );
    let sep = format!(
        "| {} |",
        t.columns
            .iter()
            .map(|_| "---")
            .collect::<Vec<_>>()
            .join(" | ")
    );
    let mut lines = vec![head, sep];
    for r in &t.rows {
        lines.push(format!(
            "| {} |",
            (0..t.columns.len())
                .map(|i| md_cell(r.get(i).map_or("", String::as_str)))
                .collect::<Vec<_>>()
                .join(" | ")
        ));
    }
    lines.join("\n") + "\n"
}

// ---------------------------------------------------------------- dictionary.ts

fn reader_kind(kind: &str) -> &str {
    match kind {
        "item def" | "item" => "Data item",
        "part def" | "part" => "Part",
        "action def" | "action" => "Action",
        "attribute def" | "attribute" => "Attribute",
        "port def" | "port" => "Port",
        "requirement def" | "requirement" => "Requirement",
        "flow" => "Flow",
        k => k,
    }
}

pub(super) fn build_av1(d: &Dx, root: Eid) -> Table {
    let mut gaps = Vec::new();
    let el = d.qn(root).or(d.name(root)).map(String::from);
    let md = d.metadata_member(root, "ArchitectureDescription");
    let val = |a: &str| md.and_then(|m| d.attribute_value(m, a)).unwrap_or_default();
    let fields: Vec<(&str, String, bool)> = vec![
        (
            "Architecture",
            d.name(root).unwrap_or("").to_string(),
            false,
        ),
        ("Description", d.doc(root), false),
        ("Purpose", val("purpose"), true),
        ("Scope", val("scope"), true),
        ("Viewpoint", val("viewpointName"), false),
        ("Date created", val("dateCreated"), false),
        ("Date modified", val("dateModified"), false),
    ];
    if md.is_none() {
        gaps.push(Gap::new(
            "AV-1",
            el,
            "root has no @ArchitectureDescription".into(),
        ));
    } else {
        for (n, v, req) in &fields {
            if *req && v.is_empty() {
                gaps.push(Gap::new(
                    "AV-1",
                    el.clone(),
                    format!("@ArchitectureDescription has no {}", n.to_lowercase()),
                ));
            }
        }
    }
    let rows = fields
        .into_iter()
        .filter(|(n, v, _)| !v.is_empty() || (*n != "Viewpoint" && *n != "Date created"))
        .map(|(n, v, _)| vec![n.to_string(), v])
        .collect();
    Table {
        columns: cols(&["Field", "Value"]),
        rows,
        gaps,
    }
}

/// A data item's own attributes, one `name : Type` per line (#578); empty for other elements.
fn attributes_of(d: &Dx, e: Eid) -> String {
    if !matches!(d.kind(e), "item def" | "item") {
        return String::new();
    }
    d.members(e)
        .into_iter()
        .filter(|&m| d.kind(m) == "attribute" && d.name(m).is_some())
        .map(|m| {
            let n = d.name(m).unwrap_or("");
            let t = &d.el(m).types;
            if t.is_empty() {
                n.to_string()
            } else {
                format!("{n} : {}", t.join(", "))
            }
        })
        .collect::<Vec<_>>()
        .join("\n")
}

pub(super) fn build_av2(d: &Dx, root: Eid) -> Table {
    let all = d.descendants(root);
    let listed: HashSet<Eid> = all
        .iter()
        .copied()
        .filter(|&e| d.el(e).is_definition && d.name(e).is_some())
        .collect();
    let typed_by_listed = |e: Eid| d.types(e).iter().any(|t| listed.contains(t));
    const WIRE: [&str; 5] = ["connect", "connection", "flow", "message", "interface"];
    let wiring = |e: Eid| -> bool {
        let x = d.el(e);
        if x.kind != "part def" || !d.dodaf_names(e).is_empty() {
            return false;
        }
        let ms = d.members(e);
        ms.iter().any(|&m| WIRE.contains(&d.kind(m)))
            && ms.iter().all(|&m| {
                let k = d.kind(m);
                WIRE.contains(&k)
                    || k == "doc"
                    || k == "ref item"
                    || (k == "item" && d.is_ref_usage(m))
                    || (d.el(m).is_usage
                        && k == "part"
                        && d.types(m).iter().any(|&r| d.el(r).is_definition))
            })
            && !all.iter().any(|&u| {
                d.el(u).is_usage
                    && !d.dodaf_names(u).is_empty()
                    && d.el(u)
                        .type_names
                        .iter()
                        .any(|t| d.resolve(t, u) == Some(e))
            })
    };
    // Untagged flows owned by a part or part def (system-level flows) are listed like the tagged ones (#584).
    let system_flow = |e: Eid| -> bool {
        d.kind(e) == "flow"
            && d.name(e).is_some()
            && d.owner(e)
                .is_some_and(|o| matches!(d.kind(o), "part def" | "part"))
    };
    let scaffold: HashSet<Eid> = all.iter().copied().filter(|&e| wiring(e)).collect();
    let mut els: Vec<Eid> = all
        .iter()
        .copied()
        .filter(|&e| {
            let k = d.kind(e);
            d.element_like(e)
                && !scaffold.contains(&e)
                && (!d.dodaf_names(e).is_empty()
                    || (d.name(e).is_some()
                        && (k == "requirement def"
                            || k == "item def"
                            || k == "part def"
                            || (k == "requirement" && !typed_by_listed(e))
                            || system_flow(e))))
        })
        .collect();
    let mut count: HashMap<String, usize> = HashMap::new();
    for &e in &els {
        *count
            .entry(d.name(e).unwrap_or("").to_string())
            .or_default() += 1;
    }
    let shown = |e: Eid| -> String {
        match d.name(e) {
            Some(n) if count.get(n) == Some(&1) => n.to_string(),
            _ => d.label(e),
        }
    };
    els.sort_by(|&a, &b| {
        let (sa, sb) = (shown(a), shown(b));
        collate(&sa, &sb)
            .then_with(|| cmp(&sa, &sb))
            .then_with(|| cmp(&d.label(a), &d.label(b)))
    });
    let mut gaps = Vec::new();
    let rows = els
        .iter()
        .map(|&e| {
            let doc = d.doc_or_definition(e);
            if doc.is_empty() && !d.dodaf_names(e).is_empty() {
                gaps.push(Gap::new(
                    "AV-2",
                    Some(d.label(e)),
                    "annotated element has no documentation".into(),
                ));
            }
            let k = d.dodaf_kind(e);
            let k = if k.is_empty() {
                reader_kind(&d.el(e).kind).to_string()
            } else {
                k
            };
            vec![shown(e), k, doc, attributes_of(d, e)]
        })
        .collect();
    Table {
        columns: cols(&["Name", "Kind", "Definition", "Attributes"]),
        rows,
        gaps,
    }
}

pub(super) fn build_cv1(d: &Dx, root: Eid) -> Table {
    let mut gaps = Vec::new();
    let caps = d.annotated(root, "Capability");
    let parent_of = |c: Eid| d.r.supertypes_of(c).into_iter().find(|r| caps.contains(r));
    let mut ordered: Vec<Eid> = Vec::new();
    fn place(
        c: Eid,
        seen: &mut HashSet<Eid>,
        ordered: &mut Vec<Eid>,
        parent_of: &dyn Fn(Eid) -> Option<Eid>,
    ) {
        if ordered.contains(&c) || !seen.insert(c) {
            return;
        }
        if let Some(p) = parent_of(c) {
            place(p, seen, ordered, parent_of);
        }
        ordered.push(c);
    }
    for &c in &caps {
        place(c, &mut HashSet::new(), &mut ordered, &parent_of);
    }
    let rows = ordered
        .iter()
        .map(|&c| {
            let doc = d.doc_or_definition(c);
            let vision = d
                .metadata_member(c, "Vision")
                .and_then(|m| d.attribute_value(m, "text"))
                .unwrap_or_default();
            if doc.is_empty() {
                gaps.push(Gap::new(
                    "CV-1",
                    Some(d.label(c)),
                    "capability has no documentation".into(),
                ));
            }
            if vision.is_empty() {
                gaps.push(Gap::new(
                    "CV-1",
                    Some(d.label(c)),
                    "capability has no @Vision text".into(),
                ));
            }
            vec![d.name(c).unwrap_or("").to_string(), doc, vision]
        })
        .collect();
    Table {
        columns: cols(&["Capability", "Description", "Vision"]),
        rows,
        gaps,
    }
}

// ---------------------------------------------------------------- trees.ts

fn walk_tree(
    d: &Dx,
    tops: &[Eid],
    child: &dyn Fn(Eid) -> bool,
    view: &str,
    gaps: &mut Vec<Gap>,
) -> Vec<Vec<String>> {
    let mut rows = Vec::new();
    #[allow(clippy::too_many_arguments)]
    fn emit(
        d: &Dx,
        e: Eid,
        depth: usize,
        path: &HashSet<Eid>,
        child: &dyn Fn(Eid) -> bool,
        view: &str,
        gaps: &mut Vec<Gap>,
        rows: &mut Vec<Vec<String>>,
    ) {
        let x = d.el(e);
        let def = if view == "OV-5a" && x.is_usage {
            d.types(e)
                .into_iter()
                .find(|&t| d.el(t).is_definition && !d.dodaf_names(t).is_empty())
        } else {
            None
        };
        let mut doc = d.doc(e);
        if doc.is_empty() {
            if let Some(df) = def {
                doc = d.doc(df);
            }
        }
        if doc.is_empty() {
            doc = d.doc_or_definition(e);
        }
        if doc.is_empty() {
            gaps.push(Gap::new(
                view,
                Some(d.label(e)),
                "element has no documentation".into(),
            ));
        }
        let name = if view == "OV-4" && x.is_usage && x.name.is_some() && !x.type_names.is_empty() {
            format!(
                "{} : {}",
                x.name.as_deref().unwrap_or(""),
                x.type_names.join(", ")
            )
        } else {
            let dn = def.and_then(|t| d.name(t));
            match (dn, &x.name) {
                (Some(dn), Some(n)) if dn != n => format!("{dn} ({n})"),
                (Some(dn), _) => dn.to_string(),
                (None, Some(n)) => n.clone(),
                (None, None) => x.kind.clone(),
            }
        };
        rows.push(vec![
            (depth + 1).to_string(),
            "  ".repeat(depth) + &name,
            doc,
        ]);
        let mut next = path.clone();
        next.insert(e);
        let mut kids = d.members(e);
        for t in &x.type_names {
            if let Some(df) = d.resolve(t, e) {
                if !next.contains(&df) {
                    kids.extend(d.members(df));
                }
            }
        }
        for k in kids {
            if !d.element_like(k) || !child(k) || next.contains(&k) {
                continue;
            }
            emit(d, k, depth + 1, &next, child, view, gaps, rows);
        }
    }
    for &t in tops {
        emit(d, t, 0, &HashSet::new(), child, view, gaps, &mut rows);
    }
    rows
}

fn tops_of(d: &Dx, root: Eid, names: &[&str]) -> Vec<Eid> {
    let mut all: Vec<Eid> = Vec::new();
    for n in names {
        for e in d.annotated(root, n) {
            if !all.contains(&e) {
                all.push(e);
            }
        }
    }
    let set: HashSet<Eid> = all.iter().copied().collect();
    all.into_iter()
        .filter(|&e| {
            let mut o = d.owner(e);
            while let Some(x) = o {
                if set.contains(&x) {
                    return false;
                }
                o = d.owner(x);
            }
            true
        })
        .collect()
}

pub(super) fn build_ov4(d: &Dx, root: Eid) -> Table {
    let mut gaps = Vec::new();
    let order = d.descendants(root);
    let pos = |e: &Eid| order.iter().position(|x| x == e).map_or(-1, |i| i as i64);
    let mut tops = tops_of(d, root, &["Organization"]);
    tops.sort_by_key(|e| pos(e));
    let child = |e: Eid| {
        std::iter::once(e).chain(d.types(e)).any(|x| {
            d.dodaf_names(x)
                .iter()
                .any(|n| *n == "Organization" || *n == "OperationalPerformer")
        })
    };
    let rows = walk_tree(d, &tops, &child, "OV-4", &mut gaps);
    Table {
        columns: cols(&["Level", "Organization", "Description"]),
        rows,
        gaps,
    }
}

pub(super) fn build_ov5a(d: &Dx, root: Eid) -> Table {
    let mut gaps = Vec::new();
    let tops = tops_of(d, root, &["OperationalActivity"]);
    let child = |e: Eid| {
        let n = d.dodaf_names(e);
        !n.contains(&"Capability") && (d.kind(e).contains("action") || !n.is_empty())
    };
    let rows = walk_tree(d, &tops, &child, "OV-5a", &mut gaps);
    Table {
        columns: cols(&["Level", "Activity", "Description"]),
        rows,
        gaps,
    }
}

// ---------------------------------------------------------------- matrix.ts

fn peers(d: &Dx, all: &[Eid], el: Eid) -> Vec<Eid> {
    if d.el(el).is_usage {
        return d
            .types(el)
            .into_iter()
            .filter(|&t| d.el(t).is_definition)
            .collect();
    }
    all.iter()
        .copied()
        .filter(|&u| {
            d.el(u).is_usage
                && d.el(u)
                    .type_names
                    .iter()
                    .any(|t| d.resolve(t, u) == Some(el))
        })
        .collect()
}

pub(super) fn build_sv5a(d: &Dx, root: Eid) -> Table {
    let all = d.descendants(root);
    let tag_act = d.annotated(root, "OperationalActivity");
    let all_fns = d.annotated(root, "SystemFunction");
    let holds_other = |list: &[Eid], e: Eid| list.iter().any(|&k| k != e && d.is_under(e, k));
    let tagged = |e: Eid| -> Option<Eid> {
        if !d.el(e).is_usage {
            return None;
        }
        d.types(e)
            .into_iter()
            .find(|&t| d.el(t).is_definition && !d.dodaf_names(t).is_empty())
    };
    let show = |e: Eid| -> String {
        match tagged(e) {
            Some(t) => format!("{} ({})", d.name(t).unwrap_or(""), d.name(e).unwrap_or("")),
            None => d.name(e).unwrap_or("").to_string(),
        }
    };
    let by_def = |list: &[Eid]| -> Vec<Eid> {
        let items: Vec<Eid> = list
            .iter()
            .copied()
            .filter(|&e| !holds_other(list, e) && !tagged(e).is_some_and(|t| holds_other(list, t)))
            .collect();
        let mut count: HashMap<Eid, usize> = HashMap::new();
        for &e in &items {
            if let Some(t) = tagged(e) {
                *count.entry(t).or_default() += 1;
            }
        }
        let mut out: Vec<Eid> = Vec::new();
        for e in items {
            let x = match tagged(e) {
                Some(t) if count.get(&t) == Some(&1) => t,
                _ => e,
            };
            if !out.contains(&x) {
                out.push(x);
            }
        }
        out.sort_by(|&a, &b| cmp(&show(a), &show(b)));
        out
    };
    let alloc_ends: Vec<Vec<Eid>> = all
        .iter()
        .copied()
        .filter(|&e| matches!(d.kind(e), "allocation" | "allocate"))
        .map(|e| d.resolved_ends(e))
        .collect();
    let in_tagged = |e: Eid| tag_act.iter().any(|&t| t != e && d.is_under(t, e));
    let mut steps: Vec<Eid> = Vec::new();
    for &x in alloc_ends.iter().flatten() {
        if d.kind(x).contains("action")
            && !tag_act.contains(&x)
            && d.dodaf_names(x).is_empty()
            && in_tagged(x)
            && !steps.contains(&x)
        {
            steps.push(x);
        }
    }
    let all_acts: Vec<Eid> = tag_act.iter().copied().chain(steps).collect();
    let acts = by_def(&all_acts);
    let fns = by_def(&all_fns);
    let mut marks: HashSet<(String, String)> = HashSet::new();
    for &e in &all {
        if !matches!(
            d.kind(e),
            "allocation" | "allocate" | "satisfy" | "satisfaction"
        ) {
            continue;
        }
        let ends = d.resolved_ends(e);
        let same: Vec<Eid> = ends
            .iter()
            .flat_map(|&x| std::iter::once(x).chain(peers(d, &all, x)))
            .collect();
        for &a in &same {
            for &b in &same {
                if acts.contains(&a) && fns.contains(&b) {
                    marks.insert((d.label(a), d.label(b)));
                }
            }
        }
    }
    let mut gaps = Vec::new();
    let mut reported: HashSet<Eid> = HashSet::new();
    for ends in &alloc_ends {
        if !ends.iter().any(|&x| {
            fns.iter().any(|&f| {
                f == x || peers(d, &all, x).contains(&f) || peers(d, &all, f).contains(&x)
            })
        }) {
            continue;
        }
        for &x in ends {
            if d.kind(x).contains("action")
                && d.dodaf_names(x).is_empty()
                && !in_tagged(x)
                && tagged(x).is_none()
                && reported.insert(x)
            {
                gaps.push(Gap::new("SV-5a", Some(d.label(x)), "allocation target is not tagged #OperationalActivity and is not inside a tagged activity: tag it (or the activity that contains it) #OperationalActivity".into()));
            }
        }
    }
    let rows: Vec<Vec<String>> = acts
        .iter()
        .map(|&a| {
            let cells: Vec<String> = fns
                .iter()
                .map(|&f| {
                    if marks.contains(&(d.label(a), d.label(f))) {
                        "X".to_string()
                    } else {
                        String::new()
                    }
                })
                .collect();
            if !cells.iter().any(|c| c == "X") {
                gaps.push(Gap::new(
                    "SV-5a",
                    Some(d.label(a)),
                    "operational activity is not allocated to any system function".into(),
                ));
            }
            std::iter::once(show(a)).chain(cells).collect()
        })
        .collect();
    for (i, &f) in fns.iter().enumerate() {
        if !rows.iter().any(|r| r[i + 1] == "X") {
            gaps.push(Gap::new(
                "SV-5a",
                Some(d.label(f)),
                "system function is not allocated to any operational activity".into(),
            ));
        }
    }
    let mut columns = vec!["Activity / Function".to_string()];
    columns.extend(fns.iter().map(|&f| show(f)));
    Table {
        columns,
        rows,
        gaps,
    }
}

pub(super) fn build_sv4_functions(d: &Dx, root: Eid) -> Table {
    let fns: Vec<Eid> = d
        .annotated(root, "SystemFunction")
        .into_iter()
        .filter(|&f| d.action_like(f))
        .collect();
    let homes = d.function_homes(root, &fns);
    let mut by_system: Vec<(String, Vec<String>)> = Vec::new();
    for &f in &fns {
        let Some(&h) = homes.get(&f) else { continue };
        let k = d.label(h);
        let n = d.name(f).unwrap_or("").to_string();
        match by_system.iter_mut().find(|x| x.0 == k) {
            Some(x) => x.1.push(n),
            None => by_system.push((k, vec![n])),
        }
    }
    let mut gaps = Vec::new();
    let loose: Vec<Eid> = fns
        .iter()
        .copied()
        .filter(|f| !homes.contains_key(f))
        .collect();
    if !loose.is_empty() {
        let names: Vec<&str> = loose
            .iter()
            .take(12)
            .map(|&f| d.name(f).unwrap_or(""))
            .collect();
        gaps.push(Gap::new("SV-4", None, format!(
            "{} not performed by any system ({}{}): add `allocate <function> to <system>;` so each is drawn inside its system",
            if loose.len() == 1 { "a system function is" } else { "system functions are" },
            names.join(", "),
            if loose.len() > 12 { ", ..." } else { "" }
        )));
    }
    let last = |k: &str| k.rsplit("::").next().unwrap_or(k).to_string();
    let mut short: HashMap<String, usize> = HashMap::new();
    for (k, _) in &by_system {
        *short.entry(last(k)).or_default() += 1;
    }
    by_system.sort_by(|a, b| cmp(&a.0, &b.0));
    let rows = by_system
        .into_iter()
        .map(|(sys, mut names)| {
            names.sort_by(|a, b| cmp(a, b));
            let s = if short[&last(&sys)] > 1 {
                sys.clone()
            } else {
                last(&sys)
            };
            vec![s, names.join(", ")]
        })
        .collect();
    Table {
        columns: cols(&["System", "Functions"]),
        rows,
        gaps,
    }
}

pub(super) fn build_requirement_trace(d: &Dx, root: Eid) -> Table {
    let all = d.descendants(root);
    let mut reqs: Vec<Eid> = all
        .iter()
        .copied()
        .filter(|&e| matches!(d.kind(e), "requirement" | "requirement def"))
        .collect();
    let mut by: HashMap<Eid, Vec<String>> = HashMap::new();
    for &e in &all {
        if !matches!(d.kind(e), "satisfy" | "satisfaction") {
            continue;
        }
        let ends: Vec<Option<Eid>> = d.el(e).ends.iter().map(|n| d.resolve(n, e)).collect();
        let Some(req) = ends.iter().flatten().copied().find(|r| reqs.contains(r)) else {
            continue;
        };
        for o in ends.iter().flatten().copied() {
            if o != req {
                let n = d.name(o).map(String::from).unwrap_or_else(|| d.label(o));
                by.entry(req).or_default().push(n);
            }
        }
    }
    let mut gaps = Vec::new();
    reqs.sort_by(|&a, &b| cmp(&d.label(a), &d.label(b)));
    let rows = reqs
        .iter()
        .map(|&r| {
            let mut sat: Vec<String> = Vec::new();
            for s in by.get(&r).cloned().unwrap_or_default() {
                if !sat.contains(&s) {
                    sat.push(s);
                }
            }
            sat.sort_by(|a, b| cmp(a, b));
            if sat.is_empty() {
                gaps.push(Gap::new(
                    "SV-5a",
                    Some(d.label(r)),
                    "requirement is not satisfied by any element".into(),
                ));
            }
            let id = d.el(r).short_name.clone().unwrap_or_else(|| {
                d.members(r)
                    .into_iter()
                    .find(|&x| d.el(x).kind == "attribute" && d.name(x) == Some("id"))
                    .and_then(|m| d.attribute_value(m, "id"))
                    .unwrap_or_default()
            });
            vec![
                id,
                d.name(r).unwrap_or("").to_string(),
                d.doc(r),
                sat.join(", "),
            ]
        })
        .collect();
    Table {
        columns: cols(&["Id", "Requirement", "Text", "Satisfied by"]),
        rows,
        gaps,
    }
}

// ---------------------------------------------------------------- catalog.ts

pub(super) fn build_std_v1(d: &Dx, root: Eid) -> Table {
    let mut gaps = Vec::new();
    let all = d.descendants(root);
    let refs = |e: Eid| -> Vec<&String> {
        let x = d.el(e);
        x.type_names
            .iter()
            .chain(&x.specializes)
            .chain(&x.subsets)
            .chain(&x.redefines)
            .chain(&x.references)
            .chain(&x.ends)
            .collect()
    };
    let short = |e: Eid| d.name(e).map_or_else(|| d.el(e).kind.clone(), String::from);
    let rows = d
        .annotated(root, "Standard")
        .into_iter()
        .map(|s| {
            let mut names: Vec<String> = Vec::new();
            for &c in &all {
                if c == s || !refs(c).iter().any(|n| d.resolve(n, c) == Some(s)) {
                    continue;
                }
                let n = match d.owner(c) {
                    Some(o) if d.is_ref_usage(c) => short(o),
                    _ => short(c),
                };
                if !names.contains(&n) {
                    names.push(n);
                }
            }
            names.sort_by(|a, b| cmp(a, b));
            if names.is_empty() {
                gaps.push(Gap::new(
                    "StdV-1",
                    Some(d.label(s)),
                    "standard is not cited by any element".into(),
                ));
            }
            let id = d
                .attribute_value(s, "id")
                .or_else(|| d.attribute_value(s, "identifier"))
                .or_else(|| d.el(s).short_name.clone())
                .unwrap_or_default();
            if id.is_empty() {
                gaps.push(Gap::new(
                    "StdV-1",
                    Some(d.label(s)),
                    "standard has no identifier: add `attribute id = \"...\";` to it".into(),
                ));
            }
            let title = d.attribute_value(s, "title").unwrap_or_else(|| {
                let doc = d.doc(s);
                if doc.is_empty() {
                    d.name(s).unwrap_or("").to_string()
                } else {
                    doc
                }
            });
            vec![
                d.name(s).unwrap_or("").to_string(),
                id,
                title,
                names.join(", "),
            ]
        })
        .collect();
    Table {
        columns: cols(&["Standard", "Identifier", "Title", "Cited by"]),
        rows,
        gaps,
    }
}

pub(super) fn build_div2(d: &Dx, root: Eid) -> Table {
    let mut gaps = Vec::new();
    let mut rows = Vec::new();
    let entities = d.sort_by_name(
        d.descendants(root)
            .into_iter()
            .filter(|&e| {
                d.el(e).is_definition
                    && matches!(d.kind(e), "item def" | "attribute def")
                    && !d.dodaf_names(e).contains(&"Standard")
            })
            .collect(),
    );
    for &ent in &entities {
        let attrs: Vec<Eid> = d
            .members(ent)
            .into_iter()
            .filter(|&m| d.kind(m) == "attribute" && d.name(m).is_some())
            .collect();
        for a in attrs {
            let x = d.el(a);
            if x.types.is_empty() {
                gaps.push(Gap::new(
                    "DIV-2",
                    Some(d.label(a)),
                    "attribute has no type".into(),
                ));
            }
            let mult = x
                .multiplicity
                .clone()
                .filter(|m| !m.is_empty())
                .unwrap_or_else(|| "[1]".into());
            rows.push(vec![
                d.name(ent).unwrap_or("").to_string(),
                x.name.clone().unwrap_or_default(),
                x.types.join(", "),
                mult,
            ]);
        }
    }
    if rows.is_empty() && !entities.is_empty() {
        let names: Vec<String> = entities
            .iter()
            .map(|&e| d.name(e).map_or_else(|| d.el(e).kind.clone(), String::from))
            .collect();
        gaps.push(Gap::new(
            "DIV-2",
            None,
            format!(
                "No logical data model is shown: the data items {} have no attributes",
                names.join(", ")
            ),
        ));
    }
    Table {
        columns: cols(&["Entity", "Attribute", "Type", "Multiplicity"]),
        rows,
        gaps,
    }
}
