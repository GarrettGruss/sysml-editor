//! Expressions as text spans (port of `src/edit/expression.ts`, design D110): the value of a
//! usage, the body of a constraint, the guard of a succession or transition. Only the expression
//! text is replaced; the edited file is parsed again and every name the new text mentions must
//! resolve.

use super::text::*;
use super::{refuse, Doc, PlanResult, Project, Refused, TextEdit};
use crate::lexer::{lex, Token};
use crate::model::Element;
use crate::resolve::Resolver;
use crate::workspace::Eid;

#[derive(PartialEq, Eq, Clone, Copy)]
enum Kind {
    Value,
    Constraint,
    Guard,
}

struct Span {
    kind: Kind,
    exists: bool,
    text: String,
    start: usize,
    end: usize,
    before: &'static str,
    after: &'static str,
    whole_body: bool,
    keyword_start: Option<usize>,
}

fn header_tokens(doc: &Doc, el: &Element) -> Vec<Token> {
    let to = el.body_span.map_or(el.span.end, |b| b.start);
    doc.toks
        .iter()
        .filter(|t| t.start >= el.span.start && t.end <= to && is_code(t))
        .copied()
        .collect()
}

fn expression_span(p: &Project, doc: &Doc, e: Eid) -> Result<Span, String> {
    let el = p.el(e);
    let label = p.describe(e);
    let text = &doc.text;
    let mk = |kind, exists, t: &str, start, end, before, after| Span {
        kind,
        exists,
        text: t.to_string(),
        start,
        end,
        before,
        after,
        whole_body: false,
        keyword_start: None,
    };
    if el.kind == "succession" || el.kind == "transition" {
        let toks = header_tokens(doc, el);
        let (mut depth, mut at, mut stop, mut insert_before) = (0i32, None, None, None);
        for (i, t) in toks.iter().enumerate() {
            match t.text(text) {
                "(" | "[" | "{" => depth += 1,
                ")" | "]" | "}" => depth -= 1,
                s if depth == 0 => {
                    if s == "if" && at.is_none() {
                        at = Some(i);
                    } else if matches!(s, "do" | "then" | ";") && stop.is_none() && at.is_some() {
                        stop = Some(i);
                    }
                    if matches!(s, "do" | "then") && insert_before.is_none() {
                        insert_before = Some(i);
                    }
                }
                _ => {}
            }
        }
        if let Some(at) = at {
            let to = stop.unwrap_or(toks.len());
            let mut s = if at + 1 >= to {
                mk(Kind::Guard, true, "", toks[at].end, toks[at].end, "", "")
            } else {
                let (a, b) = (toks[at + 1].start, toks[to - 1].end);
                mk(Kind::Guard, true, &text[a..b], a, b, "", "")
            };
            s.keyword_start = Some(toks[at].start);
            return Ok(s);
        }
        let Some(ib) = insert_before else {
            return Err(format!("{label} is written without `then` (the implicit form), so a guard cannot be placed in it; write `first a if g then b;`."));
        };
        let pos = toks[ib].start;
        return Ok(mk(Kind::Guard, false, "", pos, pos, "if ", " "));
    }
    if el.kind.contains("constraint") {
        if let Some(b) = el.body_span {
            let (open, close) = (b.start + 1, b.end - 1);
            let mut from = open;
            for m in p.ws.members(e) {
                let me = p.el(m).span.end;
                if me <= close && me > from {
                    from = me;
                }
            }
            let raw = &text[from..close];
            let body = raw.trim();
            let lead = raw.len() - raw.trim_start().len();
            let mut s = mk(
                Kind::Constraint,
                !body.is_empty(),
                body,
                from + if body.is_empty() { 0 } else { lead },
                if body.is_empty() {
                    close
                } else {
                    from + lead + body.len()
                },
                "",
                "",
            );
            s.whole_body = true;
            return Ok(s);
        }
        let Some(semi) = header_tokens(doc, el)
            .into_iter()
            .rfind(|t| t.text(text) == ";")
        else {
            return Err(format!("Could not locate the declaration of {label}."));
        };
        return Ok(mk(
            Kind::Constraint,
            false,
            "",
            semi.start,
            semi.end,
            " { ",
            " }",
        ));
    }
    if el.is_usage && el.ends.is_empty() {
        let toks = header_tokens(doc, el);
        let eq = toks
            .iter()
            .position(|t| matches!(t.text(text), "=" | ":=" | "default"));
        let has_semi = toks.last().is_some_and(|t| t.text(text) == ";");
        let last = toks
            .len()
            .checked_sub(if has_semi { 2 } else { 1 })
            .map(|i| toks[i]);
        if let Some(eq) = eq {
            let vi = if toks[eq].text(text) == "default"
                && matches!(toks.get(eq + 1).map(|t| t.text(text)), Some("=" | ":="))
            {
                eq + 1
            } else {
                eq
            };
            let first = toks.get(vi + 1);
            return match (first, last) {
                (Some(f), Some(l)) if f.start <= l.end => Ok(mk(
                    Kind::Value,
                    true,
                    &text[f.start..l.end],
                    f.start,
                    l.end,
                    "",
                    "",
                )),
                _ => Err(format!("{label} has an empty value.")),
            };
        }
        let Some(l) = last else {
            return Err(format!("Could not locate the declaration of {label}."));
        };
        return Ok(mk(Kind::Value, false, "", l.end, l.end, " = ", ""));
    }
    Err(format!(
        "{label} is a {}; expressions belong to a usage's value, a constraint, a succession or a transition.",
        el.kind
    ))
}

/// Why `text` cannot be one expression, or None.
fn expression_problem(kind: Kind, text: &str) -> Option<String> {
    let t = text.trim();
    if kind != Kind::Constraint && t.contains(['\r', '\n']) {
        return Some("The expression must be on one line.".into());
    }
    for k in lex(t).iter().filter(|k| is_code(k)) {
        let s = k.text(t);
        if matches!(s, ";" | "{" | "}") {
            return Some(format!(
                "The expression must be a single expression: '{s}' is not allowed in it."
            ));
        }
    }
    if t.contains("/*") || t.contains("*/") {
        return Some("The expression must not contain a comment.".into());
    }
    None
}

pub(super) fn plan_set_expression(p: &Project, element: Eid, new_text: &str) -> PlanResult {
    let doc = p.check_element(element)?;
    let el = p.el(element);
    let span = expression_span(p, doc, element).map_err(|r| Refused { refused: r })?;
    let t = new_text.trim();
    let label = p.describe(element);
    if t.is_empty() && span.kind != Kind::Guard {
        return refuse(if span.kind == Kind::Value {
            "Give the value expression; to remove a value use sysml_set_element_properties with value null."
        } else {
            "Give the constraint expression."
        });
    }
    if !t.is_empty() {
        if let Some(bad) = expression_problem(span.kind, t) {
            return refuse(bad);
        }
    }
    let text = &doc.text;
    let edit = if span.kind == Kind::Guard && t.is_empty() {
        if !span.exists {
            return refuse(format!("{label} has no guard to remove."));
        }
        let from = span.keyword_start.unwrap_or(span.start);
        let mut to = span.end;
        while matches!(text.as_bytes().get(to), Some(b' ' | b'\t')) {
            to += 1;
        }
        TextEdit {
            uri: doc.uri.clone(),
            start: from,
            end: to,
            new_text: String::new(),
        }
    } else if span.kind == Kind::Constraint && span.whole_body {
        let indent = line_indent(text, el.span.start);
        let multi = t.contains('\n');
        let close = el.body_span.map_or(span.end, |b| b.end - 1);
        let unit = detect_indent_unit(text);
        let body = if multi {
            let lines: Vec<String> = t
                .split('\n')
                .map(|l| format!("{indent}{unit}{}", l.trim()))
                .collect();
            format!("\n{}\n{indent}", lines.join("\n"))
        } else {
            format!(" {t} ")
        };
        let old = &text[span.start..close];
        // A `}` on its own line stays there.
        let keep_line = span.exists && !multi && old[old.trim_end().len()..].contains('\n');
        TextEdit {
            uri: doc.uri.clone(),
            start: span.start,
            end: if keep_line {
                span.start + old.trim_end().len()
            } else {
                close
            },
            new_text: if keep_line {
                t.to_string()
            } else if span.exists && !multi {
                format!("{t} ")
            } else {
                body
            },
        }
    } else {
        if span.exists && span.text == t {
            return refuse("Nothing to change: the expression already has this text.");
        }
        TextEdit {
            uri: doc.uri.clone(),
            start: span.start,
            end: span.end,
            new_text: if span.exists {
                t.to_string()
            } else {
                format!("{}{t}{}", span.before, span.after)
            },
        }
    };
    let written = (!t.is_empty()).then(|| (edit.start, edit.start + edit.new_text.len()));
    let description = format!(
        "Set the {} of {label}",
        if span.kind == Kind::Guard {
            "guard"
        } else {
            "expression"
        }
    );
    let plan = p.finish(vec![edit], &[element], description)?;
    if let Some(w) = written {
        resolve_check(p, element, &plan.edits, w)?;
    }
    Ok(plan)
}

/// Every name the new text mentions must resolve; the file is parsed again with the edit applied.
fn resolve_check(
    p: &Project,
    el: Eid,
    edits: &[TextEdit],
    written: (usize, usize),
) -> Result<(), Refused> {
    let e = p.el(el);
    let doc = p.doc_of(el).expect("document of a checked element");
    let refs: Vec<&TextEdit> = edits.iter().collect();
    let Ok(new_text) = apply_edits(&doc.text, &refs) else {
        return Ok(());
    };
    let scratch = p.with_texts(&[(doc.uri.clone(), new_text)].into_iter().collect());
    let Some(sdoc) = scratch.doc_by_uri(&doc.uri) else {
        return Ok(());
    };
    let Some(fi) = sdoc
        .tree
        .elements
        .iter()
        .position(|x| x.kind == e.kind && x.span.start == e.span.start)
    else {
        return Ok(());
    };
    let f = &sdoc.tree.elements[fi];
    let mut known: Vec<&str> = Vec::new();
    let mut x = Some(fi);
    while let Some(i) = x {
        known.extend(sdoc.tree.elements[i].scope_names.iter().map(String::as_str));
        x = sdoc.tree.elements[i].owner;
    }
    let mut all = f.expression_refs.iter().collect::<Vec<_>>();
    for &c in &f.children {
        all.extend(sdoc.tree.elements[c].expression_refs.iter());
    }
    let from = Eid {
        doc: sdoc.slot,
        el: fi as u32,
    };
    let r = Resolver::new(&scratch.ws);
    let mut missing: Vec<String> = Vec::new();
    for x in all {
        if x.span.start < written.0 || x.span.end > written.1 {
            continue;
        }
        let head = x.name.split("::").next().unwrap_or("");
        if known.contains(&head) || missing.contains(&x.name) {
            continue;
        }
        match r.resolve(&x.name, from) {
            None => missing.push(x.name.clone()),
            Some(head) => {
                if let Some(m) = crate::validate::unresolved_chain_member(
                    &scratch.ws,
                    &r,
                    &sdoc.text,
                    from,
                    head,
                    x.span.end,
                ) {
                    if !missing.contains(&m) {
                        missing.push(m);
                    }
                }
            }
        }
    }
    if missing.is_empty() {
        return Ok(());
    }
    refuse(format!(
        "The expression names {}, which {} not resolve from {}; nothing was changed.",
        missing
            .iter()
            .map(|m| format!("'{m}'"))
            .collect::<Vec<_>>()
            .join(", "),
        if missing.len() == 1 { "does" } else { "do" },
        p.describe(el)
    ))
}

/// The text of the expression of a value, constraint or guard, when the element has one
/// (`sysml_get_element`).
pub(crate) fn expression_text(p: &Project, e: Eid) -> Option<String> {
    let doc = p.doc_of(e)?;
    expression_span(p, doc, e)
        .ok()
        .filter(|s| s.exists)
        .map(|s| s.text)
}
