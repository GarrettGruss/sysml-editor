//! Property edits of one element (port of `planSetShortName`, `planSetMultiplicity` and
//! `planSetVisibility` of `src/edit/props.ts`).

use super::decl::{decl_start, declaration_tokens, find_runs};
use super::insert::{name_clash, normalize_multiplicity, short_name_text};
use super::refscan::short_name_token;
use super::{refuse, Plan, PlanResult, Project, TextEdit};
use crate::workspace::Eid;

fn finish(p: &Project, element: Eid, edit: TextEdit, description: String) -> PlanResult {
    p.validate(std::slice::from_ref(&edit))?;
    Ok(Plan {
        edits: vec![edit],
        description,
        affected_ids: p
            .id_of(element)
            .map(|i| vec![i.to_string()])
            .unwrap_or_default(),
        ..Plan::default()
    })
}

pub(super) fn plan_set_short_name(
    p: &Project,
    element: Eid,
    short_name: Option<&str>,
) -> PlanResult {
    let doc = p.check_element(element)?;
    let el = p.el(element);
    if let Some(s) = short_name {
        if s.is_empty() || s.contains(['\r', '\n']) {
            return refuse("The short name must be a single line of text and not empty.");
        }
    }
    let text = &doc.text;
    let words: Vec<&str> = el.kind.split(' ').collect();
    let q = short_name.map(|s| short_name_text(&words, s));
    if let Some(s) = short_name {
        if let Some(reason) = name_clash(p, p.ws.owner(element), &[Some(s)], Some(element)) {
            return refuse(reason);
        }
    }
    let uri = doc.uri.clone();
    let label = p.describe(element);
    let edit = if let Some(tok) = short_name_token(doc, el) {
        let toks = declaration_tokens(doc, el);
        let i = toks.iter().position(|t| t.start == tok.start).unwrap_or(0);
        if let Some(q) = &q {
            TextEdit {
                uri,
                start: tok.start,
                end: tok.end,
                new_text: q.clone(),
            }
        } else {
            let (lt, gt) = (toks.get(i.wrapping_sub(1)), toks.get(i + 1));
            let (Some(lt), Some(gt)) = (lt, gt) else {
                return refuse("Could not locate the short name in the declaration.");
            };
            let mut end = gt.end;
            while matches!(text.as_bytes().get(end), Some(b' ' | b'\t')) {
                end += 1;
            }
            if end == gt.end || text.as_bytes().get(end) == Some(&b';') {
                end = gt.end;
            }
            let mut start = lt.start;
            if end == gt.end
                && start > 0
                && text.as_bytes()[start - 1] == b' '
                && el.name_span.filter(|_| !el.name_implicit).is_none()
            {
                start -= 1;
            }
            TextEdit {
                uri,
                start,
                end,
                new_text: String::new(),
            }
        }
    } else {
        let Some(q) = &q else {
            return refuse(format!("{label} has no short name to remove."));
        };
        let Some(n) = el.name_span.filter(|_| !el.name_implicit) else {
            return refuse(format!(
                "{label} has no name; give it a name before adding a short name."
            ));
        };
        TextEdit {
            uri,
            start: n.start,
            end: n.start,
            new_text: format!("<{q}> "),
        }
    };
    let what = q
        .as_ref()
        .map_or(" (removed)".to_string(), |q| format!(" to <{q}>"));
    finish(
        p,
        element,
        edit,
        format!("Set the short name of {label}{what}"),
    )
}

pub(super) fn plan_set_multiplicity(
    p: &Project,
    element: Eid,
    multiplicity: Option<&str>,
) -> PlanResult {
    let doc = p.check_element(element)?;
    let el = p.el(element);
    let label = p.describe(element);
    if !el.is_usage {
        return refuse(format!(
            "{label} is a {}; only usages have a multiplicity.",
            el.kind
        ));
    }
    let norm = match multiplicity {
        None => None,
        Some(m) => match normalize_multiplicity(m) {
            Some(n) => Some(n),
            None => return refuse(format!("'{m}' is not a valid multiplicity.")),
        },
    };
    let text = &doc.text;
    let toks = declaration_tokens(doc, el);
    let t = |i: usize| toks[i].text(text);
    let mut open = None;
    for i in 0..toks.len() {
        if matches!(t(i), "=" | ":=" | "default") {
            break;
        }
        if t(i) == "[" {
            open = Some(i);
            break;
        }
    }
    let mut close = None;
    if let Some(o) = open {
        let mut d = 1;
        for i in o + 1..toks.len() {
            if t(i) == "[" {
                d += 1;
            } else if t(i) == "]" {
                d -= 1;
                if d == 0 {
                    close = Some(i);
                    break;
                }
            }
        }
    }
    let uri = doc.uri.clone();
    let edit = if let (Some(o), Some(c)) = (open, close) {
        let cur: String = (o..=c).map(t).collect();
        if el.multiplicity.as_ref().is_some_and(|m| *m != cur) {
            return refuse(format!(
                "Could not locate the multiplicity of {label} in its declaration."
            ));
        }
        match &norm {
            None => TextEdit {
                uri,
                start: if o > 0 {
                    toks[o - 1].end
                } else {
                    toks[o].start
                },
                end: toks[c].end,
                new_text: String::new(),
            },
            Some(n) => TextEdit {
                uri,
                start: toks[o].start,
                end: toks[c].end,
                new_text: n.clone(),
            },
        }
    } else {
        let Some(n) = &norm else {
            return refuse(format!("{label} has no multiplicity to remove."));
        };
        let at = if !el.type_names.is_empty() {
            let mut last = 0;
            let own: Vec<usize> = el
                .name_span
                .filter(|_| !el.name_implicit)
                .map(|n| n.start)
                .into_iter()
                .chain(short_name_token(doc, el).map(|t| t.start))
                .collect();
            for tn in &el.type_names {
                let Some(run) = find_runs(text, &toks, tn, false)
                    .into_iter()
                    .find(|r| !r.toks.iter().any(|x| own.contains(&x.start)))
                else {
                    return refuse(format!(
                        "Could not find the current type '{tn}' in the declaration of {label}."
                    ));
                };
                last = last.max(run.toks.last().map_or(0, |x| x.end));
            }
            Some(last)
        } else {
            let ends = [
                el.name_span.filter(|_| !el.name_implicit).map(|n| n.end),
                short_name_token(doc, el).map(|t| t.end + 1),
            ];
            ends.into_iter().flatten().max()
        };
        let Some(at) = at else {
            return refuse(format!(
                "{label} has no name; give it a name before setting its multiplicity."
            ));
        };
        TextEdit {
            uri,
            start: at,
            end: at,
            new_text: n.clone(),
        }
    };
    let what = norm
        .as_ref()
        .map_or(" (removed)".to_string(), |n| format!(" to {n}"));
    finish(
        p,
        element,
        edit,
        format!("Set the multiplicity of {label}{what}"),
    )
}

pub(super) fn plan_set_visibility(
    p: &Project,
    element: Eid,
    visibility: Option<&str>,
) -> PlanResult {
    let doc = p.check_element(element)?;
    let el = p.el(element);
    let label = p.describe(element);
    if let Some(v) = visibility {
        if !["public", "private", "protected"].contains(&v) {
            return refuse(format!(
                "'{v}' is not a visibility; use public, private or protected."
            ));
        }
    }
    if el.owner.is_none() {
        return refuse(format!(
            "{label} is not a member of another element; only a member has a visibility."
        ));
    }
    let current = el.visibility.map(super::vis_str);
    if current == visibility {
        return refuse(format!(
            "{label} is already {}.",
            visibility.unwrap_or("without a visibility keyword")
        ));
    }
    let uri = doc.uri.clone();
    let s = el.span.start;
    let edit = if let Some(cur) = current {
        let ds = decl_start(doc, el);
        match visibility {
            None => {
                // Up to the next token after the keyword (the element may start with `end`).
                let mut e = ds + cur.len();
                while matches!(doc.text.as_bytes().get(e), Some(b' ' | b'\t')) {
                    e += 1;
                }
                TextEdit {
                    uri,
                    start: ds,
                    end: e.min(s.max(ds + cur.len())),
                    new_text: String::new(),
                }
            }
            Some(v) => TextEdit {
                uri,
                start: ds,
                end: ds + cur.len(),
                new_text: v.to_string(),
            },
        }
    } else {
        let Some(v) = visibility else {
            return refuse(format!("{label} has no visibility keyword to remove."));
        };
        let mut at = decl_start(doc, el);
        // The model range of an `objective` leaves the keyword out; the visibility goes in front of it.
        if el.kind == "objective" {
            if let Some(w) = doc.text[..at].trim_end().strip_suffix("objective") {
                at = w.len();
            }
        }
        TextEdit {
            uri,
            start: at,
            end: at,
            new_text: format!("{v} "),
        }
    };
    let what = visibility.map_or(" (removed)".to_string(), |v| format!(" to {v}"));
    finish(
        p,
        element,
        edit,
        format!("Set the visibility of {label}{what}"),
    )
}
