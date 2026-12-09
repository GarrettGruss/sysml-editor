//! Set or remove the type of a usage (port of `planSetType` of `src/edit/props.ts`).

use super::decl::{declaration_tokens, find_runs};
use super::refs::{import_edits, reference_text};
use super::refscan::short_name_token;
use super::{refuse, Doc, PlanResult, Project, TextEdit};
use crate::model::Element;
use crate::workspace::Eid;

/// What the type of a usage is set to: text written as is, or an element written through the
/// reference writer (which may add an import).
pub(super) enum TypeArg {
    Text(String),
    Element(Eid),
}

fn own_name_starts(doc: &Doc, el: &Element) -> Vec<usize> {
    el.name_span
        .filter(|_| !el.name_implicit)
        .map(|n| n.start)
        .into_iter()
        .chain(short_name_token(doc, el).map(|t| t.start))
        .collect()
}

/// Position right after the name (or short name), for inserting a type.
fn after_name(doc: &Doc, el: &Element) -> Option<usize> {
    [
        el.name_span.filter(|_| !el.name_implicit).map(|n| n.end),
        short_name_token(doc, el).map(|t| t.end + 1),
    ]
    .into_iter()
    .flatten()
    .max()
}

pub(super) fn plan_set_type(
    p: &Project,
    element: Eid,
    ty: Option<TypeArg>,
    conjugated_opt: Option<bool>,
) -> PlanResult {
    let doc = p.check_element(element)?;
    let el = p.el(element);
    let label = p.describe(element);
    if !el.is_usage {
        return refuse(format!(
            "{label} is a {}; only usages have a type.",
            el.kind
        ));
    }
    if el.types.len() > 1 {
        return refuse(format!(
            "{label} has several types ({}); changing them is not supported. Edit the declaration in the source.",
            el.types.join(", ")
        ));
    }
    let text = &doc.text;
    let toks = declaration_tokens(doc, el);
    let uri = doc.uri.clone();
    let mut written: Option<String> = None;
    let mut needs = Vec::new();
    let was_conj = el.type_conjugated.first() == Some(&true);
    let conjugated = conjugated_opt.unwrap_or(was_conj);
    if let Some(t) = ty {
        let w = match t {
            TypeArg::Text(s) => s.trim().to_string(),
            TypeArg::Element(t) => {
                let r = reference_text(p, t, p.ws.owner(element).unwrap_or(element))?;
                needs.extend(r.need);
                r.text
            }
        };
        if w.is_empty() || w.contains([';', '{', '}', '\n']) {
            return refuse("The type is not a valid reference.");
        }
        if conjugated && el.kind != "port" {
            return refuse("Only a port can have a conjugated type.");
        }
        written = Some(w);
    }
    let edit = if !el.types.is_empty() {
        let own = own_name_starts(doc, el);
        let (mut first, mut last, mut first_idx) = (usize::MAX, 0usize, 0usize);
        for tn in &el.type_names {
            let Some(run) = find_runs(text, &toks, tn, false)
                .into_iter()
                .find(|r| !r.toks.iter().any(|x| own.contains(&x.start)))
            else {
                return refuse(format!(
                    "Could not find the current type '{tn}' in the declaration of {label}."
                ));
            };
            if run.toks[0].start < first {
                first = run.toks[0].start;
                first_idx = toks
                    .iter()
                    .position(|x| x.start == first)
                    .unwrap_or_default();
            }
            last = last.max(run.toks.last().map_or(0, |x| x.end));
        }
        let tilde = first_idx
            .checked_sub(1)
            .map(|i| toks[i])
            .filter(|t| t.text(text) == "~");
        if let Some(w) = &written {
            match (tilde, conjugated) {
                (Some(t), false) => TextEdit {
                    uri,
                    start: t.start,
                    end: last,
                    new_text: w.clone(),
                },
                (None, true) => TextEdit {
                    uri,
                    start: first,
                    end: last,
                    new_text: format!("~{w}"),
                },
                _ => TextEdit {
                    uri,
                    start: first,
                    end: last,
                    new_text: w.clone(),
                },
            }
        } else {
            let intro_idx = if tilde.is_some() {
                first_idx.checked_sub(2)
            } else {
                first_idx.checked_sub(1)
            };
            let tt = |i: usize| toks.get(i).map(|t| t.text(text));
            let start_idx = intro_idx.and_then(|i| match tt(i) {
                Some(":") => Some(i),
                Some("by") if i > 0 && matches!(tt(i - 1), Some("defined" | "typed")) => {
                    Some(i - 1)
                }
                _ => None,
            });
            let before = start_idx.and_then(|i| i.checked_sub(1)).map(|i| toks[i]);
            let Some(before) = before else {
                return refuse(format!("Could not find where the type of {label} begins."));
            };
            TextEdit {
                uri,
                start: before.end,
                end: last,
                new_text: String::new(),
            }
        }
    } else {
        let Some(w) = &written else {
            return refuse(format!("{label} has no type to remove."));
        };
        let Some(at) = after_name(doc, el) else {
            return refuse(format!(
                "{label} has no name; give it a name before setting its type."
            ));
        };
        TextEdit {
            uri,
            start: at,
            end: at,
            new_text: format!(
                " : {}{w}",
                if conjugated_opt == Some(true) {
                    "~"
                } else {
                    ""
                }
            ),
        }
    };
    let mut edits = import_edits(p, &needs)?;
    edits.push(edit);
    let what = written
        .as_ref()
        .map_or(" (removed)".to_string(), |w| format!(" to {w}"));
    p.finish_resolving(edits, &[element], format!("Set the type of {label}{what}"))
}
