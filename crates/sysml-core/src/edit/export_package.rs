//! Export a package to its own file and the import wizard (port of `src/edit/export-package.ts`,
//! design D118). A move removes the declaration from its file, a copy leaves it. References that go
//! through the old qualified name are rewritten and imports are added so every name still resolves,
//! or the plan is refused. The diagram files the TypeScript planner keeps in step are not handled here.

use super::decl::decl_start;
use super::diagrams;
use super::insert::insert_decls;
use super::refscan::walk_references;
use super::text::{apply_edits, line_indent, line_start};
use super::{file_name, refuse, NewFile, Plan, PlanResult, Position, Project, TextEdit};
use crate::model::names::{quote_name, split_qualified};
use crate::workspace::Eid;
use std::collections::{BTreeMap, HashSet};

fn is_package(p: &Project, e: Eid) -> bool {
    matches!(p.el(e).kind.as_str(), "package" | "library package")
}

fn inside(p: &Project, e: Eid, root: Eid) -> bool {
    let mut x = Some(e);
    while let Some(c) = x {
        if c == root {
            return true;
        }
        x = p.ws.owner(c);
    }
    false
}

/// `qn` with the leading segments `old` replaced by `new`; unchanged when it does not start with `old`.
fn swap(qn: &str, old: &[String], new: &[String]) -> String {
    let segs = split_qualified(qn);
    if segs.len() < old.len() || !old.iter().enumerate().all(|(i, o)| &segs[i] == o) {
        return qn.to_string();
    }
    new.iter()
        .chain(segs[old.len()..].iter())
        .cloned()
        .collect::<Vec<_>>()
        .join("::")
}

type Names = Vec<Option<String>>;

struct Collected {
    outside: BTreeMap<String, Vec<Names>>,
    inside: Vec<Names>,
}

fn collect(p: &Project, is_inside: impl Fn(Eid) -> bool, skip: impl Fn(Eid) -> bool) -> Collected {
    let mut out = Collected {
        outside: BTreeMap::new(),
        inside: Vec::new(),
    };
    let none = HashSet::new();
    walk_references(
        p,
        &none,
        |v| {
            let holder = Eid {
                doc: v.doc.slot,
                el: v.holder as u32,
            };
            if skip(holder) {
                return;
            }
            let q: Names = v
                .resolved
                .iter()
                .map(|x| x.and_then(|x| p.el(x).qualified_name.clone()))
                .collect();
            if is_inside(holder) {
                out.inside.push(q);
            } else {
                out.outside.entry(v.doc.uri.clone()).or_default().push(q);
            }
        },
        |_, _| {},
    );
    out
}

/// Options of `plan_export_package`.
pub(super) struct ExportOptions<'a> {
    pub target_uri: &'a str,
    pub copy: bool,
}

pub(super) fn plan_export_package(p: &Project, pkg: Eid, opts: &ExportOptions) -> PlanResult {
    let copy = opts.copy;
    let target_uri = opts.target_uri;
    if !is_package(p, pkg) {
        return refuse(format!(
            "{} is not a package; only packages can be exported.",
            p.describe(pkg)
        ));
    }
    if p.ws.is_library(pkg) {
        return refuse(format!(
            "{} is standard library or read-only content, so it cannot be exported.",
            p.describe(pkg)
        ));
    }
    let doc = p.check_element(pkg)?;
    let el = p.el(pkg);
    let (Some(name), Some(old_qn)) = (el.name.clone(), el.qualified_name.clone()) else {
        return refuse(format!(
            "{} has no name, so it cannot be exported.",
            p.describe(pkg)
        ));
    };
    if !target_uri.to_lowercase().ends_with(".sysml") {
        return refuse("The new file must have the extension .sysml.");
    }
    if p.doc_by_uri(target_uri).is_some() {
        return refuse(format!(
            "{} already exists; choose a new file name.",
            file_name(target_uri)
        ));
    }
    let nested = el.owner.is_some();
    if !nested && copy {
        return refuse(format!(
            "A copy of the top-level package {name} would declare it twice; move it instead."
        ));
    }
    let new_qn = quote_name(&name);
    let clash = if nested {
        p.ws.with_qualified_name(&new_qn)
    } else {
        Vec::new()
    };
    if !clash.is_empty() {
        let lib = if clash.iter().all(|&x| p.ws.is_library(x)) {
            " in the standard library"
        } else {
            ""
        };
        return refuse(format!("A top-level package named {name} already exists{lib}, so exporting {name} (which makes it a top-level package) would clash with {new_qn}. Rename {name} first, then export it."));
    }
    let text = &doc.text;
    let ds = decl_start(doc, el);
    let end = el.span.end;
    let indent = line_indent(text, ds);
    let eol = if text.contains("\r\n") { "\r\n" } else { "\n" };
    let body = text[ds..end]
        .split('\n')
        .map(|l| l.strip_suffix('\r').unwrap_or(l))
        .enumerate()
        .map(|(i, l)| {
            if i > 0 && !indent.is_empty() && l.starts_with(&indent) {
                &l[indent.len()..]
            } else {
                l
            }
        })
        .collect::<Vec<_>>()
        .join(eol);

    let mut edits: Vec<TextEdit> = Vec::new();
    if !copy {
        let (mut s, mut e) = (ds, end);
        let ls = line_start(text, ds);
        if text[ls..ds].trim().is_empty() {
            s = ls;
            let rest = &text[end..];
            let ws = rest
                .find(|c: char| c != ' ' && c != '\t')
                .unwrap_or(rest.len());
            let after = &rest[ws..];
            let nl = if after.starts_with("\r\n") {
                2
            } else if after.starts_with('\n') {
                1
            } else {
                0
            };
            e = end + ws + nl;
        }
        edits.push(TextEdit {
            uri: doc.uri.clone(),
            start: s,
            end: e,
            new_text: String::new(),
        });
        if nested {
            // Qualified references through the old owner would stop resolving: write the new name instead.
            let none = HashSet::new();
            walk_references(
                p,
                &none,
                |v| {
                    let holder = Eid {
                        doc: v.doc.slot,
                        el: v.holder as u32,
                    };
                    if inside(p, holder, pkg) {
                        return;
                    }
                    if let Some(k) = v.resolved.iter().position(|x| *x == Some(pkg)) {
                        if k >= 1 {
                            edits.push(TextEdit {
                                uri: v.doc.uri.clone(),
                                start: v.names[0].start,
                                end: v.names[k].end,
                                new_text: new_qn.clone(),
                            });
                        }
                    }
                },
                |_, _| {},
            );
        }
    }
    let old_segs = split_qualified(&old_qn);
    let new_segs = split_qualified(&new_qn);
    let before = collect(p, |e| inside(p, e, pkg), |_| false);
    let owner_qn = el.owner.and_then(|o| {
        p.el(Eid {
            doc: pkg.doc,
            el: o as u32,
        })
        .qualified_name
        .clone()
    });

    let mut problem: Option<String> = None;
    let mut file_text: Option<String> = None;
    let attempts: &[bool] = if nested { &[false, true] } else { &[false] };
    for &with_import in attempts {
        let mut ft = body.clone();
        if let (true, Some(oq), Some(bs)) = (with_import, &owner_qn, el.body_span) {
            let open = bs.start - ds;
            if ft.is_char_boundary(open + 1) {
                ft = format!(
                    "{}{eol}  private import {oq}::*;{}",
                    &ft[..open + 1],
                    &ft[open + 1..]
                );
            }
        }
        ft.push_str(eol);
        let mut texts = std::collections::HashMap::new();
        let mut uris: Vec<&str> = edits.iter().map(|e| e.uri.as_str()).collect();
        uris.sort();
        uris.dedup();
        for uri in uris {
            let group: Vec<&TextEdit> = edits.iter().filter(|e| e.uri == uri).collect();
            let Some(d) = p.doc_by_uri(uri) else { continue };
            match apply_edits(&d.text, &group) {
                Ok(t) => {
                    texts.insert(uri.to_string(), t);
                }
                Err(err) => {
                    return refuse(format!(
                        "The planned edits for {} conflict ({err}); nothing was changed.",
                        file_name(uri)
                    ))
                }
            }
        }
        texts.insert(target_uri.to_string(), ft.clone());
        problem = check(
            p,
            &texts,
            &before,
            target_uri,
            &new_qn,
            &old_segs,
            &new_segs,
            &name,
            copy,
            with_import,
        );
        if problem.is_none() {
            file_text = Some(ft);
            break;
        }
    }
    let Some(file_text) = file_text else {
        return refuse(format!(
            "{} Nothing was changed.",
            problem.unwrap_or_else(|| "The export could not be checked.".to_string())
        ));
    };
    p.validate(&edits)?;
    let mut plan = Plan {
        reads: p.doc_of(pkg).map(|d| d.uri.clone()).into_iter().collect(),
        description: format!(
            "{} {} to {}",
            if copy { "Copy" } else { "Move" },
            p.describe(pkg),
            file_name(target_uri)
        ),
        affected_ids: p.id_of(pkg).map(String::from).into_iter().collect(),
        edits,
        new_files: vec![NewFile {
            uri: target_uri.to_string(),
            text: file_text,
            create_only: true,
        }],
        ..Plan::default()
    };
    if !copy && nested {
        let map = |q: &str| diagrams::map_prefix(&old_segs, &new_segs, q);
        diagrams::attach(&mut plan, p, Some((&map, &[])));
        diagrams::attach_list(&mut plan, p, &map, None);
    }
    Ok(plan)
}

/// `None` when every name still resolves to what it did, otherwise the reason for refusing.
#[allow(clippy::too_many_arguments)]
fn check(
    p: &Project,
    texts: &std::collections::HashMap<String, String>,
    before: &Collected,
    target_uri: &str,
    new_qn: &str,
    old_segs: &[String],
    new_segs: &[String],
    name: &str,
    copy: bool,
    import_added: bool,
) -> Option<String> {
    let scratch = p.with_texts(texts);
    let moved = scratch
        .ws
        .with_qualified_name(new_qn)
        .into_iter()
        .find(|&x| scratch.ws.uri(x.doc) == target_uri);
    let Some(moved) = moved else {
        return Some("The exported package could not be checked.".to_string());
    };
    let first_member = scratch
        .ws
        .members(moved)
        .next()
        .map(|m| scratch.el(m).span.start);
    // The import this plan adds is not one of the package's own references.
    let added = |e: Eid| {
        let x = scratch.el(e);
        scratch.ws.uri(e.doc) == target_uri
            && x.kind == "import"
            && scratch.ws.owner(e) == Some(moved)
            && import_added
            && Some(x.span.start) == first_member
    };
    let after = collect(&scratch, |e| scratch.ws.uri(e.doc) == target_uri, added);
    if after.inside.len() != before.inside.len() {
        return Some("The references inside the package could not be checked.".to_string());
    }
    for (b, a) in before.inside.iter().zip(&after.inside) {
        for (k, bk) in b.iter().enumerate() {
            let Some(bk) = bk else { continue };
            if a.get(k).and_then(|x| x.as_deref()) != Some(&swap(bk, old_segs, new_segs)) {
                let got = a
                    .get(k)
                    .and_then(|x| x.clone())
                    .unwrap_or_else(|| "nothing".to_string());
                return Some(format!(
                    "A name inside {name} would refer to {got} instead of {bk}."
                ));
            }
        }
    }
    if !copy {
        for (uri, list) in &before.outside {
            let now = after.outside.get(uri).map_or(&[][..], |v| v.as_slice());
            if now.len() != list.len() {
                return Some(format!(
                    "The references in {} could not be checked.",
                    file_name(uri)
                ));
            }
            // A rewritten reference has fewer segments, so only what the whole reference reaches is compared.
            for (b, a) in list.iter().zip(now) {
                let Some(Some(b)) = b.last() else { continue };
                let a = a.last().cloned().flatten();
                if a.as_deref() != Some(&swap(b, old_segs, new_segs)) {
                    return Some(format!(
                        "A reference in {} would reach {} instead of {b}.",
                        file_name(uri),
                        a.unwrap_or_else(|| "nothing".to_string())
                    ));
                }
            }
        }
    }
    None
}

/// Import wizard: `private import <target>::*;` at the start of the package `owner`.
pub(super) fn plan_import_package(p: &Project, owner: Eid, target: Eid) -> PlanResult {
    if !is_package(p, owner) {
        return refuse(format!(
            "{} is not a package; imports are added to a package.",
            p.describe(owner)
        ));
    }
    let Some(tqn) = p
        .el(target)
        .qualified_name
        .clone()
        .filter(|_| is_package(p, target))
    else {
        return refuse(format!(
            "{} is not a named package, so it cannot be imported.",
            p.describe(target)
        ));
    };
    if owner == target {
        return refuse("A package cannot import itself.");
    }
    if p.ws.is_library(owner) {
        return refuse(format!(
            "{} is standard library or read-only content.",
            p.describe(owner)
        ));
    }
    let imported = p.ws.members(owner).any(|m| {
        let e = p.el(m);
        e.kind == "import"
            && e.import_info.as_ref().is_some_and(|i| {
                i.wildcard && i.target.split_whitespace().collect::<String>() == tqn
            })
    });
    if imported {
        return refuse(format!("{} already imports {tqn}.", p.describe(owner)));
    }
    let doc = p.check_element(owner)?;
    let edits = insert_decls(
        doc,
        owner.el as usize,
        &[format!("private import {tqn}::*;")],
        &Position::Start,
        None,
    )?;
    p.finish(
        edits,
        &[owner],
        format!("Import {tqn} into {}", p.describe(owner)),
    )
}
