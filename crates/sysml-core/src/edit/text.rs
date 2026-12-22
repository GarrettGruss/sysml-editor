//! Text helpers of the edit planner (port of `src/edit/text.ts`). Offsets are byte offsets.

use super::TextEdit;
use crate::lexer::{lex, Token};
use crate::syntax_kind::SyntaxKind;

pub fn is_ws(t: &Token) -> bool {
    t.kind == SyntaxKind::Whitespace
}
pub fn is_line_comment(t: &Token) -> bool {
    t.kind == SyntaxKind::LineComment
}
pub fn is_block_comment(t: &Token) -> bool {
    t.kind == SyntaxKind::BlockComment
}
/// Tokens the parser sees: not whitespace and not a comment.
pub fn is_code(t: &Token) -> bool {
    !t.kind.is_trivia()
}
pub fn is_name(t: &Token) -> bool {
    matches!(
        t.kind,
        SyntaxKind::Identifier | SyntaxKind::UnrestrictedName
    )
}

/// Apply non-overlapping edits (all for one document). Edits at the same position keep their order.
pub fn apply_edits(text: &str, edits: &[&TextEdit]) -> Result<String, String> {
    let mut sorted: Vec<(usize, &&TextEdit)> = edits.iter().enumerate().collect();
    sorted.sort_by_key(|(i, e)| (e.start, e.end, *i));
    let mut out = String::new();
    let mut pos = 0;
    for (_, e) in sorted {
        if e.start < pos {
            return Err(format!("Overlapping edits at offset {}", e.start));
        }
        if e.end < e.start
            || e.end > text.len()
            || !text.is_char_boundary(e.start)
            || !text.is_char_boundary(e.end)
        {
            return Err(format!(
                "Edit range {}-{} is outside the text",
                e.start, e.end
            ));
        }
        out.push_str(&text[pos..e.start]);
        out.push_str(&e.new_text);
        pos = e.end;
    }
    out.push_str(&text[pos..]);
    Ok(out)
}

pub fn line_start(text: &str, off: usize) -> usize {
    if off == 0 {
        0
    } else {
        text[..off].rfind('\n').map_or(0, |i| i + 1)
    }
}

/// Index of the `\n` ending the line containing `off`.
pub fn line_break_at(text: &str, off: usize) -> Option<usize> {
    text[off..].find('\n').map(|i| i + off)
}

pub fn starts_own_line(text: &str, off: usize) -> bool {
    text[line_start(text, off)..off]
        .bytes()
        .all(|b| b == b' ' || b == b'\t')
}

pub fn line_indent(text: &str, off: usize) -> String {
    let ls = line_start(text, off);
    text[ls..]
        .chars()
        .take_while(|c| *c == ' ' || *c == '\t')
        .collect()
}

/// The first line break that is not inside a block comment. One inside a comment is part of its
/// text and says nothing about the file.
pub fn detect_eol(text: &str) -> &'static str {
    let crlf = |i: usize| i > 0 && text.as_bytes()[i - 1] == b'\r';
    let first = match text.find('\n') {
        Some(i) if text[..i].contains("/*") => lex(text)
            .iter()
            .filter(|t| t.kind != SyntaxKind::BlockComment)
            .find_map(|t| t.text(text).find('\n').map(|k| t.start + k)),
        i => i,
    };
    match first {
        Some(i) if crlf(i) => "\r\n",
        _ => "\n",
    }
}

/// One indentation level: a tab, or the dominant width in spaces of the step from a line that opens
/// a body to the next line (default 4). Only bodies count: continuation lines are indented by
/// other amounts, and lines inside a block comment are not the author's indentation. So the unit
/// is the same before and after formatting (D237).
pub fn detect_indent_unit(text: &str) -> String {
    let mut tabs = 0usize; // lines that start with a tab
                           // Width and count, in insertion order.
    let mut steps: Vec<(usize, usize)> = Vec::new();
    // Leading whitespace of the current line; `None` when it starts inside a block comment.
    let mut indent: Option<&str> = Some("");
    let mut opened = false; // the last code token was the `{` of a body
    let mut paren = 0usize;
    // After an operator that a body expression can follow (`a->collect {`, `a.{`, `= {`).
    let (mut expr, mut arrow) = (false, false);
    let mut lines = 0usize;
    for t in lex(text) {
        let s = t.text(text);
        match t.kind {
            SyntaxKind::Whitespace => {
                let Some(at) = s.rfind('\n') else {
                    if t.start == 0 {
                        indent = Some(s);
                    }
                    continue;
                };
                lines += s.matches('\n').count();
                if lines >= 2000 {
                    break;
                }
                let new = &s[at + 1..];
                tabs += usize::from(new.starts_with('\t'));
                if let (true, Some(old)) = (opened, indent) {
                    match new.strip_prefix(old) {
                        Some(w) if !w.is_empty() && !w.contains('\t') => {
                            match steps.iter_mut().find(|(k, _)| *k == w.len()) {
                                Some((_, n)) => *n += 1,
                                None => steps.push((w.len(), 1)),
                            }
                        }
                        _ => {} // no deeper, or a tab
                    }
                }
                indent = Some(new);
                opened = false;
                continue;
            }
            SyntaxKind::LineComment => continue,
            SyntaxKind::BlockComment => {
                let n = s.matches('\n').count();
                lines += n;
                if n > 0 {
                    indent = None;
                }
                continue;
            }
            SyntaxKind::Lparen | SyntaxKind::Lbrack => paren += 1,
            SyntaxKind::Rparen | SyntaxKind::Rbrack => paren = paren.saturating_sub(1),
            _ => {}
        }
        opened = t.kind == SyntaxKind::Lbrace && paren == 0 && !expr;
        expr = match t.kind {
            SyntaxKind::Arrow
            | SyntaxKind::Dot
            | SyntaxKind::DotQuestion
            | SyntaxKind::Eq
            | SyntaxKind::ColonEq => true,
            // The function name after `->`.
            SyntaxKind::Identifier | SyntaxKind::UnrestrictedName | SyntaxKind::ColonColon => {
                expr && arrow
            }
            _ => false,
        };
        arrow = t.kind == SyntaxKind::Arrow || (arrow && expr);
    }
    let spaces: usize = steps.iter().map(|(_, n)| n).sum();
    if tabs > 0 && tabs >= spaces {
        return "\t".into();
    }
    let (mut best, mut best_n) = (4usize, 0usize);
    for (w, n) in steps {
        if w <= 8 && (n > best_n || (n == best_n && w < best)) {
            best = w;
            best_n = n;
        }
    }
    " ".repeat(best)
}

/// Indent every line of `decl` and join with `eol`.
pub fn indent_lines(decl: &str, indent: &str, eol: &str) -> String {
    decl.split('\n')
        .map(|l| l.strip_suffix('\r').unwrap_or(l))
        .map(|l| {
            if l.is_empty() {
                String::new()
            } else {
                format!("{indent}{l}")
            }
        })
        .collect::<Vec<_>>()
        .join(eol)
}

/// `\s*\r?\n\s*` replaced by one space (declarations written on one line).
pub fn flatten(d: &str) -> String {
    let mut out = String::new();
    let mut pending = String::new();
    for c in d.chars() {
        if c.is_whitespace() {
            pending.push(c);
            continue;
        }
        if !pending.is_empty() {
            out.push_str(if pending.contains('\n') {
                " "
            } else {
                &pending
            });
            pending.clear();
        }
        out.push(c);
    }
    out.push_str(&pending);
    out
}
