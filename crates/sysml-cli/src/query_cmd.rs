//! `sysml query`: find elements by name pattern, kind, ID or qualified name.

use crate::commands::Outcome;
use crate::envelope::{EXIT_IO, EXIT_OK};
use crate::headless;
use serde_json::{json, Value};
use std::path::Path;

/// `*` matches any run of characters, `?` one character.
fn glob(pat: &[char], s: &[char]) -> bool {
    match pat.split_first() {
        None => s.is_empty(),
        Some(('*', rest)) => (0..=s.len()).any(|i| glob(rest, &s[i..])),
        Some(('?', rest)) => !s.is_empty() && glob(rest, &s[1..]),
        Some((c, rest)) => s.first() == Some(c) && glob(rest, &s[1..]),
    }
}

/// SysML metamodel names for statements, mapped to the element kinds this tool reports.
fn alias(k: &str) -> String {
    match k {
        "satisfyrequirementusage" => "satisfyusage",
        "performactionusage" => "performusage",
        "connectorasusage" | "connectorasusageusage" => "connectusage",
        other => other,
    }
    .to_string()
}

fn norm(s: &str) -> String {
    s.chars()
        .filter(|c| !c.is_whitespace())
        .collect::<String>()
        .to_lowercase()
}

/// The facts that `sysml_get_element` also reports, in its form: the kind as written in SysML
/// (`part def`) and the lines counted from 1 (CLI-07.2). `kind` and `range` stay as they were.
fn add_facts(v: &mut Value, e: &sysml_core::model::Element) {
    let (start, end) = sysml_core::tools::element_lines(e);
    v["keyword"] = json!(e.kind);
    v["startLine"] = json!(start);
    v["endLine"] = json!(end);
}

pub fn run(
    ws: &Path,
    name: Option<&str>,
    kind: Option<&str>,
    id: Option<&str>,
    qn: Option<&str>,
    limit: usize,
    sel: &crate::args::ServerSel,
) -> Outcome {
    // With a live server its unsaved text counts, and the server writes the IDs.
    let unsaved = match crate::verbs::unsaved(ws, sel) {
        Ok(u) => u,
        Err(o) => return o,
    };
    let loaded = match &unsaved {
        Some(u) => headless::load_unsaved(ws, u),
        None => headless::load(ws, false, true).map(|h| (h, Vec::new())),
    };
    let (h, used) = match loaded {
        Ok(x) => x,
        Err(e) => {
            return Outcome {
                exit: EXIT_IO,
                data: json!({}),
                diagnostics: vec![],
                error: Some(e),
                text: String::new(),
            }
        }
    };
    let pat: Option<Vec<char>> = name.map(|n| n.chars().collect());
    let want_kind = kind.map(|k| alias(&norm(k)));
    let mut matches: Vec<Value> = Vec::new();
    let mut total = 0;
    for (di, d) in h.project.docs.iter().enumerate() {
        for (ei, e) in d.tree.elements.iter().enumerate() {
            // Unnamed statements (`satisfy`, `perform`, `connect`) are found by kind alone.
            let unnamed_ok = e.qualified_name.is_none()
                && want_kind.is_some()
                && id.is_none()
                && qn.is_none()
                && pat.is_none();
            let eq = match &e.qualified_name {
                Some(q) => q.as_str(),
                None if unnamed_ok => "",
                None => continue,
            };
            if let Some(i) = id {
                if d.ids.get(ei).map(String::as_str) != Some(i) {
                    continue;
                }
            }
            if let Some(q) = qn {
                if eq != q {
                    continue;
                }
            }
            if let Some(p) = &pat {
                let n: Vec<char> = e.name.clone().unwrap_or_default().chars().collect();
                if e.name.is_none() || !glob(p, &n) {
                    continue;
                }
            }
            if let Some(k) = &want_kind {
                let pascal = norm(&headless::kind_name(e));
                if *k != pascal && *k != norm(&e.kind) {
                    continue;
                }
            }
            total += 1;
            if matches.len() < limit {
                if let Some(mut v) = headless::element_json_any(&h, di, ei) {
                    add_facts(&mut v, e);
                    matches.push(v);
                }
            }
        }
    }
    // Dependency elements have no stable ID; they are found by name, kind and qualified name.
    if id.is_none() {
        for f in &h.project.dependencies {
            let Some(slot) = h.project.ws.slot_of(&f.uri) else {
                continue;
            };
            for e in &h.project.ws.tree(slot).elements {
                let Some(eq) = &e.qualified_name else {
                    continue;
                };
                if qn.is_some_and(|q| eq != q) {
                    continue;
                }
                if let Some(p) = &pat {
                    let n: Vec<char> = e.name.clone().unwrap_or_default().chars().collect();
                    if e.name.is_none() || !glob(p, &n) {
                        continue;
                    }
                }
                if let Some(k) = &want_kind {
                    if *k != norm(&headless::kind_name(e)) && *k != norm(&e.kind) {
                        continue;
                    }
                }
                total += 1;
                if matches.len() < limit {
                    let mut v = json!({
                        "id": format!("qn:{eq}"),
                        "kind": headless::kind_name(e),
                        "name": e.name,
                        "qualifiedName": eq,
                        "file": f.file,
                        "dependency": true,
                        "range": headless::range_json(&f.text, e.span.start, e.span.end),
                    });
                    add_facts(&mut v, e);
                    matches.push(v);
                }
            }
        }
    }
    let truncated = total > matches.len();
    let mut lines: Vec<String> = matches
        .iter()
        .map(|m| {
            format!(
                "{} {} ({}) {} {}:{}-{}",
                m["id"].as_str().unwrap_or(""),
                m["kind"].as_str().unwrap_or(""),
                m["keyword"].as_str().unwrap_or(""),
                m["qualifiedName"].as_str().unwrap_or(""),
                m["file"].as_str().unwrap_or(""),
                m["startLine"].as_u64().unwrap_or(0),
                m["endLine"].as_u64().unwrap_or(0)
            )
        })
        .collect();
    lines.push(format!(
        "{} match(es){}",
        matches.len(),
        if truncated { " (truncated)" } else { "" }
    ));
    let mut data = json!({"matches": matches, "truncated": truncated});
    crate::verbs::note_unsaved(&mut data, used);
    Outcome {
        exit: EXIT_OK,
        data,
        diagnostics: vec![],
        error: None,
        text: lines.join("\n"),
    }
}
