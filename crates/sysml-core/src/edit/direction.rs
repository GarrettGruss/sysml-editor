//! Direction of a port, item or attribute usage (port of `src/edit/direction.ts`).

use super::decl::{declaration_tokens, member_start};
use super::{refuse, PlanResult, Project, TextEdit};
use crate::model::Element;
use crate::workspace::Eid;

const DIRECTIONS: [&str; 3] = ["in", "out", "inout"];

/// Whether a usage can have a direction: a port, item or attribute usage that is not an `end`
/// feature (`end port e : Pw;` takes no direction keyword).
fn can_have_direction(el: &Element, text: &str) -> bool {
    let kind = el.kind.split_whitespace().last().unwrap_or("");
    if !el.is_usage || !matches!(kind, "port" | "item" | "attribute") {
        return false;
    }
    let mut from = el.span.start.saturating_sub(60);
    while !text.is_char_boundary(from) {
        from += 1;
    }
    let mut s = &text[from..el.span.start];
    loop {
        let trimmed = s.trim_end();
        if trimmed.len() == s.len() {
            break;
        }
        let kw = ["inout", "in", "out", "public", "private", "protected"]
            .into_iter()
            .find_map(|k| trimmed.strip_suffix(k));
        match kw {
            Some(rest) => s = rest,
            None => break,
        }
    }
    let t = s.trim_end();
    match t.strip_suffix("end") {
        // `end` as a whole word in front of the declaration: an end feature.
        Some(head) => head
            .chars()
            .last()
            .is_some_and(|c| c.is_alphanumeric() || c == '_'),
        None => true,
    }
}

pub(super) fn plan_set_direction(p: &Project, element: Eid, direction: Option<&str>) -> PlanResult {
    let doc = p.check_element(element)?;
    let el = p.el(element);
    let label = p.describe(element);
    if !can_have_direction(el, &doc.text) {
        return refuse(format!(
            "{label} is a {}{}; only a port, item or attribute usage that is not an end feature has a direction.",
            el.kind,
            if el.is_usage {
                " (an end feature or not a port, item or attribute)"
            } else {
                ""
            }
        ));
    }
    if let Some(d) = direction {
        if !DIRECTIONS.contains(&d) {
            return refuse("The direction must be in, out or inout.");
        }
    }
    if el.direction.map(|d| d.as_str()) == direction {
        return refuse(match direction {
            None => format!("{label} has no direction."),
            Some(d) => format!("{label} already has the direction {d}."),
        });
    }
    let text = &doc.text;
    let toks = declaration_tokens(doc, el);
    let kind_word = el.kind.split_whitespace().last().unwrap_or("");
    let Some(kind_at) = toks.iter().position(|t| t.text(text) == kind_word) else {
        return refuse(format!("Could not find the declaration of {label}."));
    };
    let dir_at = toks[..kind_at]
        .iter()
        .position(|t| DIRECTIONS.contains(&t.text(text)));
    let edit = if let Some(i) = dir_at {
        let (d, next) = (toks[i], toks[i + 1]);
        match direction {
            None => TextEdit {
                uri: doc.uri.clone(),
                start: d.start,
                end: next.start,
                new_text: String::new(),
            },
            Some(nd) => TextEdit {
                uri: doc.uri.clone(),
                start: d.start,
                end: d.end,
                new_text: nd.to_string(),
            },
        }
    } else {
        let Some(nd) = direction else {
            return refuse(format!("{label} has no direction."));
        };
        let start = member_start(doc, el);
        let first = toks
            .iter()
            .find(|t| {
                t.start >= start && !["public", "private", "protected"].contains(&t.text(text))
            })
            .or(toks.first())
            .copied();
        let Some(first) = first else {
            return refuse(format!("Could not find the declaration of {label}."));
        };
        TextEdit {
            uri: doc.uri.clone(),
            start: first.start,
            end: first.start,
            new_text: format!("{nd} "),
        }
    };
    p.finish(
        vec![edit],
        &[element],
        match direction {
            None => format!("Remove the direction of {label}"),
            Some(d) => format!("Make {label} {d}"),
        },
    )
}
