//! Writing references to elements, with the import they may need (port of `src/edit/refs.ts`,
//! design D19).

use super::insert::insert_decls;
use super::refscan::Within;
use super::rename::check_resolution_preserved;
use super::{refuse, Position, Project, Refused, TextEdit};
use crate::model::names::quote_name;
use crate::model::Visibility;
use crate::resolve::Resolver;
use crate::workspace::Eid;

/// An import that must be added so that a short name resolves.
#[derive(Debug, Clone, PartialEq, Eq)]
pub(super) struct ImportNeed {
    /// The package that gets the import.
    pub pkg: Eid,
    /// The declaration, e.g. `private import Powertrain::Engine;`.
    pub text: String,
}

/// A reference text and the import it may need.
pub(super) struct RefText {
    pub text: String,
    pub need: Option<ImportNeed>,
}

/// The nearest package at or above `from`.
pub(super) fn enclosing_package(p: &Project, from: Eid) -> Option<Eid> {
    let mut e = Some(from);
    while let Some(x) = e {
        if matches!(p.el(x).kind.as_str(), "package" | "library package") {
            return Some(x);
        }
        e = p.ws.owner(x);
    }
    None
}

fn is_inside(p: &Project, e: Eid, ancestor: Eid) -> bool {
    let mut x = Some(e);
    while let Some(y) = x {
        if y == ancestor {
            return true;
        }
        x = p.ws.owner(y);
    }
    false
}

/// Whether `target` may be named from `from` through an import or a qualified name.
fn accessible_from(p: &Project, target: Eid, from: Eid) -> bool {
    let mut e = target;
    while let Some(o) = p.ws.owner(e) {
        if matches!(
            p.el(e).visibility,
            Some(Visibility::Private | Visibility::Protected)
        ) && !is_inside(p, from, o)
        {
            return false;
        }
        e = o;
    }
    true
}

fn same_import(p: &Project, imp: Eid, qn: &str) -> bool {
    let e = p.el(imp);
    e.kind == "import"
        && e.import_info.as_ref().is_some_and(|i| {
            !i.wildcard
                && i.target.split_whitespace().collect::<String>()
                    == qn.split_whitespace().collect::<String>()
        })
}

/// How to write a reference to `target` where an element in `from_owner` needs it: the simple
/// name when it resolves to the target; the simple name plus a `private import` when that keeps
/// every existing name resolving; otherwise the qualified name.
pub(super) fn reference_text(
    p: &Project,
    target: Eid,
    from_owner: Eid,
) -> Result<RefText, Refused> {
    let t = p.el(target);
    let Some(own) = t.name.clone().or_else(|| t.short_name.clone()) else {
        return refuse("The referenced element has no name, so it cannot be referred to by name.");
    };
    let simple = quote_name(&own);
    let r = Resolver::new(&p.ws);
    let found = r.resolve_all(&simple, from_owner);
    if found.len() == 1 && found[0] == target {
        return Ok(RefText {
            text: simple,
            need: None,
        });
    }
    let Some(qn) = t.qualified_name.clone() else {
        return refuse(format!(
            "{own} is declared inside an unnamed element and cannot be referred to from elsewhere."
        ));
    };
    let pkg = enclosing_package(p, from_owner);
    let accessible = accessible_from(p, target, from_owner);
    let existing = pkg.is_some_and(|k| p.ws.members(k).any(|m| same_import(p, m, &qn)));
    if found.is_empty() && accessible && !existing {
        if let Some(pkg) = pkg {
            let need = ImportNeed {
                pkg,
                text: format!("private import {qn};"),
            };
            if let Ok(edits) = import_edits(p, std::slice::from_ref(&need)) {
                if let Ok(texts) = p.validate(&edits) {
                    let pe = p.el(pkg);
                    let within = Within {
                        eid: pkg,
                        qn: pe.qualified_name.clone(),
                        kind: pe.kind.clone(),
                    };
                    if check_resolution_preserved(p, &edits, &texts, Some(&within)).is_ok() {
                        return Ok(RefText {
                            text: simple,
                            need: Some(need),
                        });
                    }
                }
            }
        }
    }
    if r.resolve(&qn, from_owner) == Some(target) {
        return Ok(RefText {
            text: qn,
            need: None,
        });
    }
    let rooted = format!("$::{qn}");
    if r.resolve(&rooted, from_owner) == Some(target) {
        return Ok(RefText {
            text: rooted,
            need: None,
        });
    }
    let from = p.describe(from_owner);
    refuse(if accessible {
        format!("{qn} cannot be referred to from {from}.")
    } else {
        format!(
            "{qn} is private or protected, or sits in a private namespace, so it cannot be referred to from {from}."
        )
    })
}

/// The edits that add the needed imports (deduplicated), each after the package's existing imports.
pub(super) fn import_edits(p: &Project, needs: &[ImportNeed]) -> Result<Vec<TextEdit>, Refused> {
    let mut groups: Vec<(Eid, Vec<String>)> = Vec::new();
    for n in needs {
        match groups.iter_mut().find(|(k, _)| *k == n.pkg) {
            Some((_, v)) => {
                if !v.contains(&n.text) {
                    v.push(n.text.clone());
                }
            }
            None => groups.push((n.pkg, vec![n.text.clone()])),
        }
    }
    let mut edits = Vec::new();
    for (pkg, texts) in groups {
        let doc = p.check_element(pkg)?;
        let last_import =
            p.ws.members(pkg)
                .filter(|&m| p.el(m).kind == "import")
                .last();
        let (pos, after) = match last_import {
            Some(i) => (Position::After(String::new()), Some(i.el as usize)),
            None => (Position::Start, None),
        };
        edits.extend(insert_decls(doc, pkg.el as usize, &texts, &pos, after)?);
    }
    Ok(edits)
}

fn collide(edits: &[TextEdit]) -> bool {
    for (i, a) in edits.iter().enumerate() {
        for b in &edits[i + 1..] {
            if a.uri == b.uri && (a.start == b.start || (a.start < b.end && b.start < a.end)) {
                return true;
            }
        }
    }
    false
}

/// Widens the single-element import `need` for `target` to one wildcard import of its package, so later references to
/// siblings of `target` reuse it instead of adding an import each. Keeps `need` when the package is unnamed, when another
/// member of that package shares the target's name, or when the wildcard would change how an existing name in the
/// importing package resolves. Once the wildcard exists the short name resolves, so it is never added twice.
pub(super) fn widen_to_package_import(p: &Project, target: Eid, need: ImportNeed) -> ImportNeed {
    let Some(owner) = p.ws.owner(target) else {
        return need;
    };
    let oe = p.el(owner);
    let Some(qn) = oe.qualified_name.clone() else {
        return need;
    };
    if !matches!(oe.kind.as_str(), "package" | "library package") {
        return need;
    }
    let name = p.el(target).name.clone();
    if p.ws
        .members(owner)
        .any(|m| m != target && p.el(m).name.is_some() && p.el(m).name == name)
    {
        return need;
    }
    let wide = ImportNeed {
        pkg: need.pkg,
        text: format!("private import {qn}::*;"),
    };
    let Ok(edits) = import_edits(p, std::slice::from_ref(&wide)) else {
        return need;
    };
    let Ok(texts) = p.validate(&edits) else {
        return need;
    };
    let pe = p.el(need.pkg);
    let within = Within {
        eid: need.pkg,
        qn: pe.qualified_name.clone(),
        kind: pe.kind.clone(),
    };
    if check_resolution_preserved(p, &edits, &texts, Some(&within)).is_ok() {
        wide
    } else {
        need
    }
}

/// Insert `decls` into `owner` together with the import edits they need.
pub(super) fn insert_with_imports(
    p: &Project,
    owner: Eid,
    decls: &[String],
    needs: &[ImportNeed],
    position: &Position,
    after_el: Option<usize>,
) -> Result<Vec<TextEdit>, Refused> {
    let doc = p.check_element(owner)?;
    let member = insert_decls(doc, owner.el as usize, decls, position, after_el)?;
    if needs.is_empty() {
        return Ok(member);
    }
    let mut all = import_edits(p, needs)?;
    all.extend(member);
    if !collide(&all) {
        return Ok(all);
    }
    let mut merged_decls: Vec<String> = Vec::new();
    for n in needs.iter().filter(|n| n.pkg == owner) {
        if !merged_decls.contains(&n.text) {
            merged_decls.push(n.text.clone());
        }
    }
    merged_decls.extend(decls.iter().cloned());
    let others: Vec<ImportNeed> = needs.iter().filter(|n| n.pkg != owner).cloned().collect();
    let merged = insert_decls(doc, owner.el as usize, &merged_decls, position, after_el)?;
    let mut edits = import_edits(p, &others)?;
    edits.extend(merged);
    if collide(&edits) {
        return refuse(
            "The import and the new declaration could not be placed apart; nothing was changed.",
        );
    }
    Ok(edits)
}
