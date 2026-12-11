//! Repair planners (port of `src/edit/repair.ts`): change a kind keyword, replace a reference,
//! reverse a statement.

use super::decl::{declaration_tokens, find_runs};
use super::refs::{import_edits, reference_text};
use super::{refuse, PlanResult, Project, TextEdit};
use crate::model::names::quote_name;
use crate::model::Element;
use crate::resolve::Resolver;
use crate::workspace::Eid;

/// Keywords that SysML v2 lets one element switch between without changing its structure.
const CONVERT_GROUPS: [[&str; 2]; 2] = [["part", "item"], ["action", "state"]];

fn base_kind(el: &Element) -> String {
    if el.is_definition {
        el.kind.strip_suffix(" def").unwrap_or(&el.kind).to_string()
    } else {
        el.kind.clone()
    }
}

/// The kinds `el` may be converted to (the other members of its keyword group), or none.
pub(super) fn convert_targets(el: &Element) -> Vec<String> {
    let base = base_kind(el);
    match CONVERT_GROUPS.iter().find(|g| g.contains(&base.as_str())) {
        Some(g) if el.is_definition || el.is_usage => g
            .iter()
            .filter(|k| **k != base)
            .map(|k| k.to_string())
            .collect(),
        _ => Vec::new(),
    }
}

/// Every element of the workspace documents.
fn every_element(p: &Project) -> Vec<Eid> {
    let mut out = Vec::new();
    for d in &p.docs {
        for i in 0..d.tree.elements.len() {
            out.push(p.ws.eid(d.slot, i));
        }
    }
    out
}

/// Change the kind keyword of an element (`part def` to `item def`, `part` to `item`). Allowed
/// inside a keyword group only; refused when a supertype, a type or a specializing definition
/// has a kind that would no longer fit.
pub(super) fn plan_convert(p: &Project, id: Eid, new_kind: &str) -> PlanResult {
    let doc = p.check_element(id)?;
    let el = p.el(id);
    let d = p.describe(id);
    let base = base_kind(el);
    let targets = convert_targets(el);
    let want = new_kind
        .strip_suffix(" def")
        .unwrap_or(new_kind)
        .to_string();
    if want == base {
        return refuse(format!("{d} is already a {}.", el.kind));
    }
    if !targets.contains(&want) {
        let groups: Vec<String> = CONVERT_GROUPS.iter().map(|g| g.join(" and ")).collect();
        let tail = if targets.is_empty() {
            format!("; there is none for a {}", el.kind)
        } else {
            format!("; {d} can become {}", targets.join(" or "))
        };
        return refuse(format!(
            "A {} cannot be converted to {new_kind}: conversions are limited to {}{tail}.",
            el.kind,
            groups.join(" and to ")
        ));
    }
    let next = if el.is_definition {
        format!("{want} def")
    } else {
        want.clone()
    };
    let r = Resolver::new(&p.ws);
    let supers = if el.is_definition {
        &el.specializes
    } else {
        &el.type_names
    };
    for s in supers {
        if let Some(t) = r.resolve(s, id) {
            let te = p.el(t);
            if te.is_definition && te.kind != format!("{want} def") {
                return refuse(format!(
                    "{d} {} {}, a {}; the kinds would not match.",
                    if el.is_definition {
                        "specializes"
                    } else {
                        "is typed by"
                    },
                    p.describe(t),
                    te.kind
                ));
            }
        }
    }
    if base == "action" || base == "state" {
        let own = p.ws.members(id).map(|m| p.el(m)).find(|m| {
            matches!(
                m.kind.as_str(),
                "succession" | "transition" | "entry" | "exit" | "do"
            ) || m.kind.starts_with("entry")
                || m.kind.starts_with("exit")
        });
        if let Some(own) = own {
            return refuse(format!(
                "{d} owns a {}, which has no equivalent in a {want}; remove it before converting.",
                own.kind
            ));
        }
    }
    let all = every_element(p);
    if el.is_usage {
        let dependent = all.iter().copied().find(|&e| {
            e != id
                && p.el(e)
                    .subsets
                    .iter()
                    .chain(p.el(e).redefines.iter())
                    .any(|s| r.resolve(s, e) == Some(id))
        });
        if let Some(dep) = dependent {
            return refuse(format!(
                "{} subsets or redefines {d}; converting it to {want} could make the kinds disagree. Convert or change that element first.",
                p.describe(dep)
            ));
        }
    }
    if el.is_definition {
        let clash = all.iter().copied().find(|&e| {
            if e == id {
                return false;
            }
            let ee = p.el(e);
            let refs = if ee.is_definition {
                &ee.specializes
            } else {
                &ee.type_names
            };
            if !refs.iter().any(|s| r.resolve(s, e) == Some(id)) {
                return false;
            }
            if ee.is_definition {
                ee.kind != next
            } else {
                ee.kind != want
            }
        });
        if let Some(c) = clash {
            let ce = p.el(c);
            return refuse(format!(
                "{} (a {}) {} {d}; converting it to {next} would make the kinds disagree. Convert that element first.",
                p.describe(c),
                ce.kind,
                if ce.is_definition { "specializes" } else { "is typed by" }
            ));
        }
    }
    let toks = declaration_tokens(doc, el);
    let words: Vec<&str> = el.kind.split(' ').collect();
    let start = (0..toks.len()).find(|&i| {
        i + words.len() <= toks.len()
            && words
                .iter()
                .enumerate()
                .all(|(j, w)| toks[i + j].text(&doc.text) == *w)
    });
    let Some(start) = start else {
        return refuse(format!(
            "Could not find the keyword '{}' in the declaration of {d}.",
            el.kind
        ));
    };
    let edit = TextEdit {
        uri: doc.uri.clone(),
        start: toks[start].start,
        end: toks[start + words.len() - 1].end,
        new_text: next.clone(),
    };
    p.finish(
        vec![edit],
        &[id],
        format!("Convert {d} from {} to {next}", el.kind),
    )
}

/// Reference texts of `holder` that the replace planner can rewrite.
fn reference_texts(h: &Element) -> Vec<String> {
    h.type_names
        .iter()
        .chain(&h.specializes)
        .chain(&h.subsets)
        .chain(&h.redefines)
        .chain(&h.references)
        .chain(&h.ends)
        .cloned()
        .collect()
}

/// Replace the reference to `from` in the declaration of `holder` (a type, a supertype, a
/// connection end, a dependency or satisfy end) with a reference to `to`. `to` must be the same
/// kind of element; an import is added when the new name needs one.
pub(super) fn plan_replace_reference(p: &Project, holder: Eid, from: Eid, to: Eid) -> PlanResult {
    let doc = p.check_element(holder)?;
    let (h, f, t) = (p.el(holder), p.el(from), p.el(to));
    if from == to {
        return refuse(format!(
            "{} is already the referenced element.",
            p.describe(from)
        ));
    }
    if f.kind != t.kind {
        return refuse(format!(
            "{} is a {} and cannot replace {}, a {}.",
            p.describe(to),
            t.kind,
            p.describe(from),
            f.kind
        ));
    }
    let r = Resolver::new(&p.ws);
    let mut scopes = vec![holder];
    scopes.extend(p.ws.owner(holder));
    let mut texts: Vec<String> = Vec::new();
    for s in reference_texts(h) {
        if scopes.iter().any(|&sc| r.resolve(&s, sc) == Some(from)) && !texts.contains(&s) {
            texts.push(s);
        }
    }
    if texts.is_empty() {
        return refuse(format!(
            "{} does not refer to {} in its own declaration.",
            p.describe(holder),
            p.describe(from)
        ));
    }
    let rt = reference_text(p, to, p.ws.owner(holder).unwrap_or(holder))?;
    let toks = declaration_tokens(doc, h);
    let mut edits: Vec<TextEdit> = Vec::new();
    for tx in &texts {
        for run in find_runs(&doc.text, &toks, tx, false) {
            let first = run.toks[0];
            let last = run.toks[run.toks.len() - 1];
            if run.toks.iter().any(|k| k.text(&doc.text) == ".") {
                // A feature chain (`a.p`): keep the prefix, change only the last name.
                if p.ws.owner(to) != p.ws.owner(from) || t.name.is_none() {
                    return refuse(format!(
                        "{} is not a member of the same element as {}, so it cannot replace the end of the chain '{tx}'.",
                        p.describe(to),
                        p.describe(from)
                    ));
                }
                edits.push(TextEdit {
                    uri: doc.uri.clone(),
                    start: last.start,
                    end: last.end,
                    new_text: quote_name(t.name.as_deref().unwrap_or_default()),
                });
            } else {
                edits.push(TextEdit {
                    uri: doc.uri.clone(),
                    start: first.start,
                    end: last.end,
                    new_text: rt.text.clone(),
                });
            }
        }
    }
    if edits.is_empty() {
        return refuse(format!(
            "Could not find the reference to {} in the declaration of {}.",
            p.describe(from),
            p.describe(holder)
        ));
    }
    let mut all = import_edits(p, rt.need.as_slice())?;
    all.extend(edits);
    p.finish(
        all,
        &[holder, from, to],
        format!(
            "Replace {} with {} in {}",
            p.describe(from),
            p.describe(to),
            p.describe(holder)
        ),
    )
}

const REVERSIBLE: [&str; 4] = ["connect", "bind", "dependency", "succession"];

/// Swap the two ends of a connection, binding, flow, dependency or succession statement.
pub(super) fn plan_reverse(p: &Project, rel: Eid) -> PlanResult {
    let doc = p.check_element(rel)?;
    let el = p.el(rel);
    let d = p.describe(rel);
    if !REVERSIBLE.contains(&el.kind.as_str()) {
        return refuse(format!(
            "{d} is a {}; only {} relationships have two ends that can be swapped (a satisfy, verify or specialization has a fixed direction).",
            el.kind,
            REVERSIBLE.join(", ")
        ));
    }
    if el.ends.len() != 2 {
        return refuse(format!(
            "{d} has {} ends; only a relationship with exactly two can be reversed.",
            el.ends.len()
        ));
    }
    let (a, b) = (&el.ends[0], &el.ends[1]);
    if a == b {
        return refuse("Both ends are the same, so reversing changes nothing.");
    }
    let toks = declaration_tokens(doc, el);
    let ra = find_runs(&doc.text, &toks, a, false).pop();
    let rb = find_runs(&doc.text, &toks, b, false).pop();
    let (Some(ra), Some(rb)) = (ra, rb) else {
        return refuse(format!(
            "Could not find both ends in the declaration of {d}."
        ));
    };
    let span = |r: &super::decl::Run| (r.toks[0].start, r.toks[r.toks.len() - 1].end);
    let (sa, sb) = (span(&ra), span(&rb));
    if sa.0 < sb.1 && sb.0 < sa.1 {
        return refuse("The two ends overlap in the text and cannot be swapped.");
    }
    let text = &doc.text;
    let edits = vec![
        TextEdit {
            uri: doc.uri.clone(),
            start: sa.0,
            end: sa.1,
            new_text: text[sb.0..sb.1].to_string(),
        },
        TextEdit {
            uri: doc.uri.clone(),
            start: sb.0,
            end: sb.1,
            new_text: text[sa.0..sa.1].to_string(),
        },
    ];
    p.finish(
        edits,
        &[rel],
        format!("Reverse {} {a} and {b} in {d}", el.kind),
    )
}
