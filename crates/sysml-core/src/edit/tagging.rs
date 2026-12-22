//! Metadata tagging (port of `src/edit/tagging.ts`): `#Tag` prefixes and `@Annotation { a = v; }`
//! members, the same on a statement a plan creates, values of features.

use super::decl::declaration_tokens;
use super::delete::delete_edit;
use super::refs::{import_edits, insert_with_imports, reference_text, ImportNeed};
use super::refscan::Within;
use super::rename::check_resolution_preserved;
use super::requirements::apply_texts;
use super::text::*;
use super::{refuse, Plan, PlanResult, Position, Project, Refused, SidecarChange, TextEdit};
use crate::model::names::unquote_name;
use crate::resolve::Resolver;
use crate::workspace::Eid;
use serde::de::{MapAccess, SeqAccess, Visitor};
use serde::{Deserialize, Deserializer};
use std::collections::HashSet;

/// An attribute value: a string (written quoted), a number, a boolean, or `{ raw }` source text
/// (an enum literal, a reference, an expression).
#[derive(Debug, Clone, Deserialize, PartialEq, Eq)]
#[serde(untagged)]
pub enum MetadataValue {
    Raw { raw: String },
    Str(String),
    Bool(bool),
    Num(serde_json::Number),
}

/// A metadata usage to add: `@Name { a = v; }` (annotation) or `#Name` (written in front of the
/// declaration keyword, no values).
#[derive(Debug, Clone, Deserialize, PartialEq, Eq)]
pub struct MetadataSpec {
    /// Name or qualified name of a metadata definition.
    pub name: String,
    #[serde(default)]
    pub hash: Option<bool>,
    /// In the order given: an object, or a list of `[name, value]` pairs (which keeps the order
    /// through readers that sort object keys).
    #[serde(default, deserialize_with = "ordered_values")]
    pub values: Vec<(String, MetadataValue)>,
}

fn ordered_values<'de, D: Deserializer<'de>>(
    d: D,
) -> Result<Vec<(String, MetadataValue)>, D::Error> {
    struct V;
    impl<'de> Visitor<'de> for V {
        type Value = Vec<(String, MetadataValue)>;
        fn expecting(&self, f: &mut std::fmt::Formatter) -> std::fmt::Result {
            f.write_str("an object, or a list of [name, value] pairs, of attribute values")
        }
        fn visit_unit<E>(self) -> Result<Self::Value, E> {
            Ok(Vec::new())
        }
        fn visit_none<E>(self) -> Result<Self::Value, E> {
            Ok(Vec::new())
        }
        fn visit_seq<A: SeqAccess<'de>>(self, mut s: A) -> Result<Self::Value, A::Error> {
            let mut out: Vec<(String, MetadataValue)> = Vec::new();
            while let Some((k, v)) = s.next_element::<(String, MetadataValue)>()? {
                match out.iter_mut().find(|(x, _)| *x == k) {
                    Some(slot) => slot.1 = v,
                    None => out.push((k, v)),
                }
            }
            Ok(out)
        }
        fn visit_map<A: MapAccess<'de>>(self, mut m: A) -> Result<Self::Value, A::Error> {
            let mut out: Vec<(String, MetadataValue)> = Vec::new();
            while let Some((k, v)) = m.next_entry::<String, MetadataValue>()? {
                match out.iter_mut().find(|(x, _)| *x == k) {
                    Some(slot) => slot.1 = v,
                    None => out.push((k, v)),
                }
            }
            Ok(out)
        }
    }
    d.deserialize_any(V)
}

fn is_ident(s: &str) -> bool {
    let mut it = s.chars();
    matches!(it.next(), Some(c) if c.is_ascii_alphabetic() || c == '_')
        && it.all(|c| c.is_ascii_alphanumeric() || c == '_')
}

fn is_quoted_ident(s: &str) -> bool {
    s.len() >= 3
        && s.starts_with('\'')
        && s.ends_with('\'')
        && !s[1..s.len() - 1].contains(['\'', '\r', '\n'])
}

/// The source text of a value, or None when it cannot be written.
pub(super) fn value_text(v: &MetadataValue) -> Option<String> {
    match v {
        MetadataValue::Str(s) => {
            let mut out = String::from("\"");
            for c in s.chars() {
                match c {
                    '\\' => out.push_str("\\\\"),
                    '"' => out.push_str("\\\""),
                    '\n' => out.push_str("\\n"),
                    '\r' => out.push_str("\\r"),
                    '\t' => out.push_str("\\t"),
                    '\u{8}' => out.push_str("\\b"),
                    '\u{c}' => out.push_str("\\f"),
                    c if (c as u32) < 0x20 => out.push(' '),
                    c => out.push(c),
                }
            }
            out.push('"');
            Some(out)
        }
        MetadataValue::Num(n) => match n.as_f64() {
            Some(f) if f.is_finite() && f.fract() == 0.0 && f.abs() < 1e21 => {
                Some(format!("{}", f as i128))
            }
            Some(f) if f.is_finite() => Some(n.to_string()),
            _ => None,
        },
        MetadataValue::Bool(b) => Some(b.to_string()),
        MetadataValue::Raw { raw } => {
            let r = raw.trim();
            (!(r.is_empty() || r.contains([';', '\n']))).then(|| r.to_string())
        }
    }
}

/// Every metadata definition (library and workspace) with this simple name.
fn metadata_defs_named(p: &Project, name: &str) -> Vec<Eid> {
    let mut out = Vec::new();
    let mut trees: Vec<(u32, &crate::model::ElementTree)> =
        p.ws.library()
            .docs
            .iter()
            .enumerate()
            .map(|(i, d)| (i as u32, &d.tree))
            .collect();
    trees.extend(p.ws.workspace_docs().map(|(s, d)| (s, &d.tree)));
    for (slot, tree) in trees {
        for (i, e) in tree.elements.iter().enumerate() {
            if e.kind == "metadata def"
                && (e.name.as_deref() == Some(name) || e.short_name.as_deref() == Some(name))
            {
                out.push(Eid {
                    doc: slot,
                    el: i as u32,
                });
            }
        }
    }
    out
}

fn metadata_def(p: &Project, owner: Eid, name: &str) -> Result<Eid, Refused> {
    let t = name.trim();
    let by_qn = || p.ws.with_qualified_name(t).first().copied();
    let def = (if t.contains("::") { by_qn() } else { None })
        .or_else(|| Resolver::new(&p.ws).resolve(t, owner))
        .or_else(by_qn);
    let def = match def {
        Some(d) => d,
        None => {
            if !t.contains("::") {
                let named = metadata_defs_named(p, &unquote_name(t));
                if named.len() == 1 {
                    return Ok(named[0]);
                }
                if named.len() > 1 {
                    return refuse(format!(
                        "'{t}' is ambiguous: {}. Give the qualified name.",
                        named
                            .iter()
                            .map(|&d| {
                                let e = p.el(d);
                                e.qualified_name
                                    .clone()
                                    .or_else(|| e.name.clone())
                                    .unwrap_or_default()
                            })
                            .collect::<Vec<_>>()
                            .join(", ")
                    ));
                }
            }
            return refuse(format!(
                "No metadata definition '{t}' is visible from {}. Use a name or qualified name of a metadata def (import its package first when it is in a library).",
                p.describe(owner)
            ));
        }
    };
    if p.el(def).kind != "metadata def" {
        return refuse(format!(
            "'{t}' is a {}, not a metadata definition.",
            p.el(def).kind
        ));
    }
    Ok(def)
}

/// The `private import Pkg::*;` for the package of `def`.
fn package_import(p: &Project, def: Eid, need: &ImportNeed) -> Option<ImportNeed> {
    let o = p.ws.owner(def)?;
    let oe = p.el(o);
    let qn = oe.qualified_name.as_ref()?;
    matches!(oe.kind.as_str(), "package" | "library package").then(|| ImportNeed {
        pkg: need.pkg,
        text: format!("private import {qn}::*;"),
    })
}

pub(super) struct MetadataParts {
    /// `#A #B ` to put in front of the declaration keyword.
    pub prefix: String,
    /// Annotation declarations for the body.
    pub body: Vec<String>,
    pub needs: Vec<ImportNeed>,
}

/// The text of the metadata usages `specs`, resolved from `owner`.
pub(super) fn metadata_parts(
    p: &Project,
    owner: Eid,
    specs: &[MetadataSpec],
) -> Result<MetadataParts, Refused> {
    let mut out = MetadataParts {
        prefix: String::new(),
        body: Vec::new(),
        needs: Vec::new(),
    };
    let mut seen: HashSet<Eid> = HashSet::new();
    let mut wide: Vec<Option<ImportNeed>> = Vec::new();
    let mut defs: Vec<Eid> = Vec::new();
    for s in specs {
        let def = metadata_def(p, owner, &s.name)?;
        if !seen.insert(def) {
            return refuse(format!("'{}' is given twice.", s.name));
        }
        let r = reference_text(p, def, owner)?;
        if let Some(need) = &r.need {
            out.needs.push(need.clone());
            wide.push(package_import(p, def, need));
            defs.push(def);
        }
        if s.hash == Some(true) {
            if !s.values.is_empty() {
                return refuse(format!(
                    "#{0} cannot carry attribute values; use an @{0} annotation (hash: false).",
                    s.name
                ));
            }
            out.prefix.push_str(&format!("#{} ", r.text));
            continue;
        }
        let mut parts: Vec<String> = Vec::new();
        for (k, v) in &s.values {
            if !is_ident(k) && !is_quoted_ident(k) {
                return refuse(format!("'{k}' is not a valid attribute name."));
            }
            let Some(t) = value_text(v) else {
                return refuse(format!("The value of '{k}' is not valid (give a string, number, boolean or {{ raw: \"source text\" }} without a semicolon)."));
            };
            parts.push(format!("{k} = {t};"));
        }
        out.body.push(if parts.is_empty() {
            format!("@{};", r.text)
        } else {
            format!("@{} {{ {} }}", r.text, parts.join(" "))
        });
    }
    // One wildcard import per package, kept only when the whole set leaves every existing name resolving as before.
    if !out.needs.is_empty() && wide.iter().all(Option::is_some) {
        let wide_needs: Vec<ImportNeed> = wide.iter().flatten().cloned().collect();
        if let Ok(edits) = import_edits(p, &wide_needs) {
            let mut pkgs: Vec<Eid> = Vec::new();
            for n in &out.needs {
                if !pkgs.contains(&n.pkg) {
                    pkgs.push(n.pkg);
                }
            }
            let clash = defs.iter().any(|&d| {
                wide_needs.iter().any(|w| {
                    let qn = w
                        .text
                        .strip_prefix("private import ")
                        .unwrap_or(&w.text)
                        .strip_suffix("::*;")
                        .unwrap_or(&w.text);
                    p.ws.with_qualified_name(qn).into_iter().any(|pkg| {
                        p.ws.members(pkg).any(|m| {
                            m != d && p.el(m).name.is_some() && p.el(m).name == p.el(d).name
                        })
                    })
                })
            });
            if !clash {
                if let Ok(texts) = apply_texts(p, &edits) {
                    let preserved = pkgs.iter().all(|&pkg| {
                        let pe = p.el(pkg);
                        let within = Within {
                            eid: pkg,
                            qn: pe.qualified_name.clone(),
                            kind: pe.kind.clone(),
                        };
                        check_resolution_preserved(p, &edits, &texts, Some(&within)).is_ok()
                    });
                    if preserved {
                        out.needs = wide_needs;
                    }
                }
            }
        }
    }
    Ok(out)
}

struct Existing {
    hash: bool,
    /// Name as written.
    text: String,
    /// For `#X`: the range of `#X ` to delete.
    range: Option<(usize, usize)>,
    /// For annotations: the member.
    member: Option<usize>,
}

/// The leading keyword of a declaration, and the metadata usages already written on it.
fn existing_metadata(p: &Project, el: Eid) -> (Option<usize>, Vec<Existing>) {
    let doc = p.doc_of(el).expect("checked document");
    let text = &doc.text;
    let e = p.el(el);
    let toks = declaration_tokens(doc, e);
    let mut list = Vec::new();
    let word = e.kind.split(' ').next().unwrap_or("");
    let ki = toks.iter().position(|t| t.text(text) == word);
    for i in 0..ki.unwrap_or(toks.len()) {
        if toks[i].text(text) != "#" {
            continue;
        }
        let mut j = i + 1;
        let mut s = String::new();
        while j < toks.len() && (is_name(&toks[j]) || (toks[j].text(text) == "::" && j > i + 1)) {
            s.push_str(toks[j].text(text));
            j += 1;
        }
        if !s.is_empty() {
            list.push(Existing {
                hash: true,
                text: s,
                range: Some((
                    toks[i].start,
                    toks.get(j).map_or(toks[j - 1].end, |t| t.start),
                )),
                member: None,
            });
        }
    }
    let body_start = e.body_span.map_or(usize::MAX, |b| b.start);
    for &m in &e.children {
        let me = &doc.tree.elements[m];
        if me.kind != "metadata" || me.span.start < body_start {
            continue;
        }
        let mt: Vec<_> = doc
            .toks
            .iter()
            .filter(|t| is_code(t) && t.start >= me.span.start && t.end <= me.span.end)
            .collect();
        let mut j: isize = mt
            .iter()
            .position(|t| t.text(text) == ":")
            .or_else(|| {
                mt.iter()
                    .position(|t| matches!(t.text(text), "@" | "metadata"))
            })
            .map_or(-1, |x| x as isize);
        let mut s = String::new();
        j += 1;
        while (j as usize) < mt.len() {
            let t = mt[j as usize];
            if !(is_name(t) || t.text(text) == "::") {
                break;
            }
            s.push_str(t.text(text));
            j += 1;
        }
        if !s.is_empty() {
            list.push(Existing {
                hash: false,
                text: s,
                range: None,
                member: Some(m),
            });
        }
    }
    (ki.map(|i| toks[i].start), list)
}

fn same_def(p: &Project, el: Eid, written: &str, wanted: Eid) -> bool {
    match Resolver::new(&p.ws).resolve(written, el) {
        Some(r) => r == wanted,
        None => p.el(wanted).qualified_name.as_deref() == Some(written),
    }
}

fn tag(hash: Option<bool>) -> &'static str {
    if hash == Some(true) {
        "#"
    } else {
        "@"
    }
}

/// Add metadata usages (`#Tag` prefixes and `@Annotation { attr = value; }` members) to an
/// element, as one plan. `leading` are declarations written before the annotations.
pub(super) fn plan_add_metadata(
    p: &Project,
    element: Eid,
    specs: &[MetadataSpec],
    leading: &[String],
) -> PlanResult {
    let doc = p.check_element(element)?;
    if specs.is_empty() {
        return refuse("Give at least one metadata usage to add.");
    }
    let parts = metadata_parts(p, element, specs)?;
    let (keyword, list) = existing_metadata(p, element);
    for s in specs {
        let def = metadata_def(p, element, &s.name)?;
        if let Some(dup) = list.iter().find(|e| same_def(p, element, &e.text, def)) {
            return refuse(format!(
                "{} already has {}{}; remove it first to change its values.",
                p.describe(element),
                if dup.hash { "#" } else { "@" },
                dup.text
            ));
        }
    }
    let mut edits: Vec<TextEdit> = Vec::new();
    let mut prefix_edit = None;
    if !parts.prefix.is_empty() {
        let Some(k) = keyword else {
            return refuse(format!("The declaration of {} has no keyword to put a #Tag in front of; use an @annotation (hash: false).", p.describe(element)));
        };
        prefix_edit = Some(TextEdit {
            uri: doc.uri.clone(),
            start: k,
            end: k,
            new_text: parts.prefix.clone(),
        });
    }
    if !parts.body.is_empty() || !leading.is_empty() {
        let mut decls: Vec<String> = leading.to_vec();
        decls.extend(parts.body.iter().cloned());
        edits.extend(insert_with_imports(
            p,
            element,
            &decls,
            &parts.needs,
            &Position::Start,
            None,
        )?);
    } else {
        edits.extend(import_edits(p, &parts.needs)?);
    }
    // After any import inserted at the same offset, so the import does not land between `#Tag` and the keyword.
    edits.extend(prefix_edit);
    let description = format!(
        "Add {} to {}",
        specs
            .iter()
            .map(|s| format!("{}{}", tag(s.hash), s.name))
            .collect::<Vec<_>>()
            .join(", "),
        p.describe(element)
    );
    let mut plan = p.finish(edits, &[element], description)?;
    let owner = p.id_of(element).unwrap_or_default().to_string();
    for _ in specs.iter().filter(|s| s.hash != Some(true)) {
        plan.sidecar.push(SidecarChange::Create {
            owner: owner.clone(),
            kind: "metadata".into(),
            name: None,
        });
    }
    Ok(plan)
}

/// Remove the metadata usages `names` (written as `#Name` or `@Name`) from an element.
pub(super) fn plan_remove_metadata(p: &Project, element: Eid, names: &[String]) -> PlanResult {
    let doc = p.check_element(element)?;
    if names.is_empty() {
        return refuse("Give at least one metadata name to remove.");
    }
    let (_, list) = existing_metadata(p, element);
    let mut edits: Vec<TextEdit> = Vec::new();
    let mut sidecar: Vec<SidecarChange> = Vec::new();
    let mut done: HashSet<usize> = HashSet::new();
    let strip = |x: &str| {
        let t = x.trim();
        t.strip_prefix(['#', '@']).unwrap_or(t).to_string()
    };
    // Distinct by key (first position, last raw text), as a JavaScript Map does.
    let mut uniq: Vec<(String, String)> = Vec::new();
    for x in names {
        let k = strip(x);
        match uniq.iter_mut().find(|(kk, _)| *kk == k) {
            Some(slot) => slot.1 = x.clone(),
            None => uniq.push((k, x.clone())),
        }
    }
    for (_, raw) in &uniq {
        let n = strip(raw);
        let def = if n.is_empty() {
            None
        } else {
            Resolver::new(&p.ws)
                .resolve(&n, element)
                .or_else(|| p.ws.with_qualified_name(&n).first().copied())
        };
        let hits: Vec<usize> = (0..list.len())
            .filter(|&i| {
                (match def {
                    Some(d) => same_def(p, element, &list[i].text, d),
                    None => list[i].text == n,
                }) && !done.contains(&i)
            })
            .collect();
        if hits.is_empty() {
            let have = if list.is_empty() {
                String::new()
            } else {
                format!(
                    " (it has {})",
                    list.iter()
                        .map(|e| format!("{}{}", if e.hash { "#" } else { "@" }, e.text))
                        .collect::<Vec<_>>()
                        .join(", ")
                )
            };
            return refuse(format!(
                "{} has no metadata '{}'{have}.",
                p.describe(element),
                raw
            ));
        }
        for h in hits {
            done.insert(h);
            match (list[h].range, list[h].member) {
                (Some((s, e)), _) => edits.push(TextEdit {
                    uri: doc.uri.clone(),
                    start: s,
                    end: e,
                    new_text: String::new(),
                }),
                (None, Some(m)) => {
                    edits.push(delete_edit(doc, m)?);
                    if let Some(id) = p.id_of(Eid {
                        doc: element.doc,
                        el: m as u32,
                    }) {
                        sidecar.push(SidecarChange::Remove { id: id.to_string() });
                    }
                }
                _ => {}
            }
        }
    }
    let mut plan = p.finish(
        edits,
        &[element],
        format!("Remove {} from {}", names.join(", "), p.describe(element)),
    )?;
    plan.sidecar = sidecar;
    Ok(plan)
}

/// Offset of the first `{` outside a string in `line`.
fn brace_at(line: &str) -> Option<usize> {
    let mut q = false;
    let mut it = line.char_indices();
    while let Some((i, c)) = it.next() {
        if c == '\\' && q {
            it.next();
        } else if c == '"' {
            q = !q;
        } else if c == '{' && !q {
            return Some(i);
        }
    }
    line.find('{')
}

/// The first match of `(^|\n)([ \t]*)(keyword)\b` in `t`: the offset of the keyword and the indentation.
fn find_keyword_line(t: &str, keyword: &str) -> Option<(usize, String)> {
    let b = t.as_bytes();
    let try_at = |from: usize| -> Option<(usize, String)> {
        let mut j = from;
        while j < b.len() && matches!(b[j], b' ' | b'\t') {
            j += 1;
        }
        let rest = &t[j..];
        if !rest.starts_with(keyword) {
            return None;
        }
        let after = rest[keyword.len()..].chars().next();
        if after.is_some_and(|c| c.is_alphanumeric() || c == '_') {
            return None;
        }
        Some((j, t[from..j].to_string()))
    };
    if let Some(r) = try_at(0) {
        return Some(r);
    }
    for (i, &c) in b.iter().enumerate() {
        if c == b'\n' {
            if let Some(r) = try_at(i + 1) {
                return Some(r);
            }
        }
    }
    None
}

/// Write metadata usages on a statement a plan creates (`flow`, `allocate`, `connect`): `#Tag`
/// before the keyword and `@Tag { ... }` members in a body, in the same edit as the statement.
pub(super) fn plan_with_metadata(
    p: &Project,
    owner: Eid,
    base: Plan,
    keyword: &str,
    specs: &[MetadataSpec],
) -> PlanResult {
    if specs.is_empty() {
        return Ok(base);
    }
    let parts = metadata_parts(p, owner, specs)?;
    let imp = import_edits(p, &parts.needs)?;
    let doc_text = p.doc_of(owner).map_or("", |d| d.text.as_str());
    let (eol, unit) = (detect_eol(doc_text), detect_indent_unit(doc_text));
    let mut done = false;
    let mut failed = false;
    let mut merged: Vec<TextEdit> = Vec::new();
    for e in &base.edits {
        let hit = if done {
            None
        } else {
            find_keyword_line(&e.new_text, keyword)
        };
        let Some((kw_at, indent)) = hit else {
            merged.push(e.clone());
            continue;
        };
        done = true;
        let mut t = e.new_text.clone();
        if !parts.body.is_empty() {
            let line_end = t[kw_at..].find('\n').map_or(t.len(), |i| kw_at + i);
            let first = t[kw_at..line_end].to_string();
            let lines: Vec<String> = parts
                .body
                .iter()
                .map(|b| {
                    format!(
                        "{indent}{unit}{}",
                        b.split('\n')
                            .collect::<Vec<_>>()
                            .join(&format!("\n{indent}{unit}"))
                    )
                })
                .collect();
            let trimmed = first.trim_end();
            if trimmed.ends_with('{') {
                t = format!("{}\n{}{}", &t[..line_end], lines.join("\n"), &t[line_end..]);
            } else if let (Some(b), true) = (brace_at(&first), trimmed.ends_with('}')) {
                t = format!(
                    "{}{}{{ {}{}{}",
                    &t[..kw_at],
                    &first[..b],
                    parts.body.join(" "),
                    &first[b + 1..],
                    &t[line_end..]
                );
            } else if let Some(head) = trimmed.strip_suffix(';') {
                let ws = &first[trimmed.len()..];
                t = format!(
                    "{}{head} {{\n{}\n{indent}}}{ws}{}",
                    &t[..kw_at],
                    lines.join("\n"),
                    &t[line_end..]
                );
            } else {
                failed = true;
            }
        }
        if !failed {
            t = format!("{}{}{}", &t[..kw_at], parts.prefix, &t[kw_at..]);
        }
        let mut ne = e.clone();
        ne.new_text = t.replace("\r\n", "\n").replace('\n', eol);
        merged.push(ne);
    }
    if !done || failed {
        return refuse(format!(
            "Could not place the metadata on the new {keyword} statement; nothing was changed."
        ));
    }
    // An import at the same offset as the statement goes into the same edit, first.
    let mut rest: Vec<TextEdit> = Vec::new();
    for ie in imp {
        match merged
            .iter_mut()
            .find(|e| e.uri == ie.uri && e.start == ie.start && e.end == ie.end)
        {
            Some(host) => {
                let tail = if ie.new_text.ends_with('\n') && host.new_text.starts_with('\n') {
                    host.new_text[1..].to_string()
                } else {
                    host.new_text.clone()
                };
                host.new_text = format!("{}{tail}", ie.new_text);
            }
            None => rest.push(ie),
        }
    }
    merged.extend(rest);
    p.validate(&merged)?;
    Ok(Plan {
        edits: merged,
        description: format!(
            "{} with {}",
            base.description,
            specs
                .iter()
                .map(|s| format!("{}{}", tag(s.hash), s.name))
                .collect::<Vec<_>>()
                .join(", ")
        ),
        ..base
    })
}

/// Set (or, with None, remove) the value of a feature: `attribute id = "x";`.
pub(super) fn plan_set_value(
    p: &Project,
    element: Eid,
    value: Option<&MetadataValue>,
) -> PlanResult {
    let doc = p.check_element(element)?;
    let e = p.el(element);
    let label = p.describe(element);
    if !e.is_usage {
        return refuse(format!(
            "{label} is a {}; only usages have a value.",
            e.kind
        ));
    }
    let text = value.and_then(value_text);
    if value.is_some() && text.is_none() {
        return refuse("The value is not valid (give a string, number, boolean or { raw: \"source text\" } without a semicolon).");
    }
    let toks = declaration_tokens(doc, e);
    let src = &doc.text;
    let eq = toks
        .iter()
        .position(|t| matches!(t.text(src), "=" | ":=" | "default"));
    let end_semi = toks.last().is_some_and(|t| t.text(src) == ";");
    let last_ix = toks.len().checked_sub(if end_semi { 2 } else { 1 });
    let mk = |start: usize, end: usize, new_text: String| TextEdit {
        uri: doc.uri.clone(),
        start,
        end,
        new_text,
    };
    let edit = if let Some(eq) = eq {
        let Some(last) = last_ix.map(|i| &toks[i]) else {
            return refuse(format!("Could not locate the declaration of {label}."));
        };
        // `default = 5` and `default 5`: the keyword goes with the value.
        let vi = if toks[eq].text(src) == "default"
            && toks
                .get(eq + 1)
                .is_some_and(|t| matches!(t.text(src), "=" | ":="))
        {
            eq + 1
        } else {
            eq
        };
        match &text {
            None => mk(
                if eq > 0 {
                    toks[eq - 1].end
                } else {
                    toks[eq].start
                },
                last.end,
                String::new(),
            ),
            Some(t) => mk(
                toks.get(vi + 1).map_or(toks[vi].end, |x| x.start),
                last.end,
                t.clone(),
            ),
        }
    } else {
        let Some(t) = &text else {
            return refuse(format!("{label} has no value to remove."));
        };
        let last = last_ix.map(|i| &toks[i]);
        let at = if e.body_span.is_some() {
            Some(last.map_or(e.span.start, |l| l.end))
        } else {
            last.map(|l| l.end)
        };
        let Some(at) = at else {
            return refuse(format!("Could not locate the declaration of {label}."));
        };
        mk(at, at, format!(" = {t}"))
    };
    p.finish(vec![edit], &[element], format!("Set the value of {label}"))
}
