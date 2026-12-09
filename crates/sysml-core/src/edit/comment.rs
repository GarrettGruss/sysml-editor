//! Comment bodies (`doc`, `comment`): writing in the style of the existing comment (port of
//! `src/edit/comment.ts` and `planSetDocumentation` of `props.ts`). SysML v2 comments cannot
//! contain a star followed by a slash and define no escape, so such text is stored with a
//! backslash between the two characters.

use super::decl::decl_start;
use super::delete::delete_edit;
use super::refs::insert_with_imports;
use super::text::*;
use super::{refuse, PlanResult, Position, Project, TextEdit};
use crate::workspace::Eid;

/// Text as it is stored in a comment: each run of backslashes between `*` and `/` gets one more.
pub(super) fn escape_terminator(s: &str) -> String {
    let b: Vec<char> = s.chars().collect();
    let mut out = String::new();
    let mut i = 0;
    while i < b.len() {
        if b[i] == '*' {
            let mut j = i + 1;
            while j < b.len() && b[j] == '\\' {
                j += 1;
            }
            if j < b.len() && b[j] == '/' {
                out.push('*');
                out.push('\\');
                out.extend(&b[i + 1..j]);
                out.push('/');
                i = j + 1;
                continue;
            }
        }
        out.push(b[i]);
        i += 1;
    }
    out
}

/// Text as it is shown: one backslash is removed from each run of backslashes between `*` and `/`.
pub(crate) fn unescape_terminator(s: &str) -> String {
    let b: Vec<char> = s.chars().collect();
    let mut out = String::new();
    let mut i = 0;
    while i < b.len() {
        if b[i] == '*' {
            let mut j = i + 1;
            while j < b.len() && b[j] == '\\' {
                j += 1;
            }
            if j > i + 1 && j < b.len() && b[j] == '/' {
                out.push('*');
                out.extend(&b[i + 2..j]);
                out.push('/');
                i = j + 1;
                continue;
            }
        }
        out.push(b[i]);
        i += 1;
    }
    out
}

pub(super) struct CommentStyle {
    pub multi: bool,
    pub margin: bool,
    pub tight: bool,
}

pub(super) fn comment_style(raw: &str) -> CommentStyle {
    let multi = raw.contains('\n');
    let lines: Vec<&str> = raw
        .split('\n')
        .map(|l| l.strip_suffix('\r').unwrap_or(l))
        .skip(1)
        .collect();
    let init = &lines[..lines.len().saturating_sub(1)];
    let margin = multi
        && !lines.is_empty()
        && init.iter().all(|l| l.trim_start().starts_with('*'))
        && !init.is_empty();
    let b = raw.as_bytes();
    let tight = raw.starts_with("/*")
        && b.get(2)
            .is_some_and(|&c| c != b'*' && !(c as char).is_whitespace());
    CommentStyle {
        multi,
        margin,
        tight,
    }
}

/// A block comment with `body` (already escaped) in the given style.
pub(super) fn build_comment(
    body: &str,
    eol: &str,
    indent: &str,
    style: &CommentStyle,
    keyword: &str,
) -> String {
    let lines: Vec<&str> = body.split('\n').collect();
    if !style.multi && lines.len() == 1 {
        return if style.tight {
            format!("{keyword}/*{body}*/")
        } else {
            format!("{keyword}/* {body} */")
        };
    }
    let needs_margin = lines.iter().any(|l| {
        l.chars()
            .next()
            .is_some_and(|c| c.is_whitespace() || c == '*')
    });
    let mut out: Vec<String> = vec![format!("{keyword}/*")];
    if style.multi && !style.margin && !needs_margin {
        out.extend(lines.iter().map(|l| {
            if l.is_empty() {
                String::new()
            } else {
                format!("{indent}{l}")
            }
        }));
        out.push(format!("{indent}*/"));
    } else {
        out.extend(lines.iter().map(|l| {
            if l.is_empty() {
                format!("{indent} *")
            } else {
                format!("{indent} * {l}")
            }
        }));
        out.push(format!("{indent} */"));
    }
    out.join(eol)
}

/// `body` with LF line ends, without blank lines at the start and without trailing whitespace.
pub(super) fn trim_blank_lines(body: &str) -> String {
    let s = body.replace("\r\n", "\n");
    let mut rest: &str = &s;
    while let Some(i) = rest.find('\n') {
        if rest[..i].chars().all(|c| c == ' ' || c == '\t') {
            rest = &rest[i + 1..];
        } else {
            break;
        }
    }
    rest.trim_end().to_string()
}

const SHORT: usize = 72;

/// A new `doc` or `comment` declaration (without indentation).
pub(super) fn new_comment_decl(keyword: &str, escaped: &str, eol: &str, indent: &str) -> String {
    let multi = escaped.contains('\n') || escaped.chars().count() > SHORT;
    build_comment(
        escaped,
        eol,
        indent,
        &CommentStyle {
            multi,
            margin: true,
            tight: false,
        },
        &format!("{keyword} "),
    )
}

pub(super) fn plan_set_documentation(
    p: &Project,
    element: Eid,
    documentation: Option<&str>,
) -> PlanResult {
    let d = p.check_element(element)?;
    let el = p.el(element);
    let body = documentation.map(|s| escape_terminator(&trim_blank_lines(s)));
    let text = &d.text;
    let label = p.describe(element);
    let body_start = el.body_span.map_or(usize::MAX, |b| b.start);
    let doc_el =
        p.ws.members(element)
            .find(|&m| p.el(m).kind == "doc" && p.el(m).span.start >= body_start);
    if let Some(m) = doc_el {
        let me = p.el(m);
        if body.as_deref().is_none_or(str::is_empty) {
            let edit = delete_edit(d, m.el as usize)?;
            return p.finish(
                vec![edit],
                &[element],
                format!("Remove the documentation of {label}"),
            );
        }
        let Some(tok) = d
            .toks
            .iter()
            .find(|t| is_block_comment(t) && t.start >= me.span.start && t.end <= me.span.end)
        else {
            return refuse(format!(
                "Could not find the documentation comment of {label}."
            ));
        };
        let style = comment_style(tok.text(text));
        let eol = detect_eol(text);
        let indent = line_indent(text, decl_start(d, me));
        let new_text = build_comment(body.as_deref().unwrap_or(""), eol, &indent, &style, "");
        if new_text == tok.text(text) {
            return refuse("The documentation is unchanged.");
        }
        return p.finish(
            vec![TextEdit {
                uri: d.uri.clone(),
                start: tok.start,
                end: tok.end,
                new_text,
            }],
            &[element],
            format!("Change the documentation of {label}"),
        );
    }
    let Some(body) = body.filter(|b| !b.is_empty()) else {
        return refuse(format!("{label} has no documentation to remove."));
    };
    let decl = new_comment_decl("doc", &body, "\n", "");
    let edits = insert_with_imports(p, element, &[decl], &[], &Position::Start, None)?;
    p.finish(edits, &[element], format!("Add documentation to {label}"))
}

pub(super) fn plan_set_comment_body(p: &Project, comment: Eid, body: &str) -> PlanResult {
    let d = p.check_element(comment)?;
    let el = p.el(comment);
    if el.kind != "doc" && el.kind != "comment" {
        return refuse(format!(
            "{} is not a doc or comment element.",
            p.describe(comment)
        ));
    }
    let text = &d.text;
    let label = if el.kind == "doc" {
        "documentation"
    } else {
        "comment"
    };
    let clean = trim_blank_lines(body);
    if clean.trim().is_empty() {
        let edit = delete_edit(d, comment.el as usize)?;
        return p.finish(
            vec![edit],
            &[comment],
            format!("Remove a {label} paragraph"),
        );
    }
    let Some(tok) = d
        .toks
        .iter()
        .find(|t| is_block_comment(t) && t.start >= el.span.start && t.end <= el.span.end)
    else {
        return refuse(format!("Could not find the text of the {label}."));
    };
    let style = comment_style(tok.text(text));
    let eol = detect_eol(text);
    let indent = line_indent(text, decl_start(d, el));
    let multi = style.multi || clean.contains('\n');
    let margin = if style.multi { style.margin } else { true };
    let new_text = build_comment(
        &escape_terminator(&clean),
        eol,
        &indent,
        &CommentStyle {
            multi,
            margin,
            tight: style.tight,
        },
        "",
    );
    if new_text == tok.text(text) {
        return refuse("The text is unchanged.");
    }
    p.finish(
        vec![TextEdit {
            uri: d.uri.clone(),
            start: tok.start,
            end: tok.end,
            new_text,
        }],
        &[comment],
        format!("Change a {label} paragraph"),
    )
}
