//! Text helpers of the edit planner (port of `src/edit/text.ts`). Offsets are byte offsets.

use super::TextEdit;
use crate::lexer::Token;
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

pub fn detect_eol(text: &str) -> &'static str {
    match text.find('\n') {
        Some(i) if i > 0 && text.as_bytes()[i - 1] == b'\r' => "\r\n",
        _ => "\n",
    }
}

/// Numbers of the lines that start inside a block comment (the formatter does not touch them,
/// so they must not decide the indent unit).
fn block_comment_lines(text: &str) -> Vec<usize> {
    let mut out = Vec::new();
    if !text.contains("/*") {
        return out;
    }
    for t in crate::lexer::lex(text) {
        if t.kind == SyntaxKind::BlockComment {
            let body = &text[t.start..t.end];
            let first = text[..t.start].matches('\n').count();
            out.extend((1..=body.matches('\n').count()).map(|i| first + i));
        }
    }
    out
}

/// One indentation level: a tab, or the dominant width of indentation steps in spaces (default 4).
pub fn detect_indent_unit(text: &str) -> String {
    let mut tabs = 0usize;
    let mut steps: Vec<(usize, usize)> = Vec::new(); // insertion ordered, like a JS Map
    let mut prev = 0usize;
    let skip = block_comment_lines(text);
    for (n, line) in text.split('\n').enumerate().take(2000) {
        if line.trim().is_empty() || skip.binary_search(&n).is_ok() {
            continue;
        }
        let m: &str = &line[..line.len() - line.trim_start_matches([' ', '\t']).len()];
        if m.starts_with('\t') {
            tabs += 1;
            continue;
        }
        let w = m.len();
        if w > prev {
            match steps.iter_mut().find(|(k, _)| *k == w - prev) {
                Some((_, n)) => *n += 1,
                None => steps.push((w - prev, 1)),
            }
        }
        prev = w;
    }
    if tabs > 0 && tabs >= steps.iter().map(|(_, n)| n).sum::<usize>() {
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
