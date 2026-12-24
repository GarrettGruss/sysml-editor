//! Declaration layout helpers (port of `src/edit/decl.ts`).

use super::text::*;
use super::Doc;
use crate::lexer::Token;
use crate::model::{Element, ElementId};
use crate::syntax_kind::SyntaxKind;

/// Index of the last non-whitespace token ending at or before `off` (comments count).
fn prev_significant(toks: &[Token], off: usize) -> Option<usize> {
    let n = toks.partition_point(|t| t.end <= off);
    (0..n).rev().find(|&i| !is_ws(&toks[i]))
}

/// Index of the last code token ending at or before `off` (white space and comments skipped).
fn prev_code(toks: &[Token], off: usize) -> Option<usize> {
    let n = toks.partition_point(|t| t.end <= off);
    (0..n).rev().find(|&i| is_code(&toks[i]))
}

fn prefix_word(kind: &str) -> Option<&'static str> {
    match kind {
        "require constraint" | "require" => Some("require"),
        "assume constraint" | "assume" => Some("assume"),
        "frame concern" | "frame" => Some("frame"),
        _ => None,
    }
}

fn is_visibility_kw(t: &Token) -> bool {
    matches!(
        t.kind,
        SyntaxKind::PublicKw | SyntaxKind::PrivateKw | SyntaxKind::ProtectedKw
    )
}

/// Length of a trailing `variant` word with its whitespace in `pre`, if any (`\bvariant\s+$`).
fn variant_suffix_len(pre: &str) -> Option<usize> {
    let trimmed = pre.trim_end();
    if trimmed.len() == pre.len() {
        return None;
    }
    let head = trimmed.strip_suffix("variant")?;
    match head.chars().last() {
        Some(c) if c.is_alphanumeric() || c == '_' => None,
        _ => Some(pre.len() - head.len()),
    }
}

/// Start of the declaration including everything the model range leaves out: a leading `then`, a
/// visibility keyword, a `variant` keyword, and `require`, `assume`, `frame`, `return` or `objective`.
pub fn decl_start(doc: &Doc, el: &Element) -> usize {
    let s = member_start(doc, el);
    then_start(doc, s).unwrap_or(s)
}

/// [`decl_start`] without a leading `then`, which belongs to the succession and not to the member:
/// a visibility keyword stands after it (`then private action a;`).
pub fn member_start(doc: &Doc, el: &Element) -> usize {
    decl_start_with(doc, el, true)
}

/// Where a copy of the declaration starts: without a leading `then` (the copy would follow whatever
/// stands before it) and without `return` (a calculation has one result).
pub fn copy_start(doc: &Doc, el: &Element) -> usize {
    match prev_code(&doc.toks, el.span.start) {
        Some(i) if doc.toks[i].kind == SyntaxKind::ReturnKw => el.span.start,
        _ => member_start(doc, el),
    }
}

/// The `then` in front of a member that starts at `s`, if there is one (`then action a;`).
pub fn then_start(doc: &Doc, s: usize) -> Option<usize> {
    let i = prev_code(&doc.toks, s)?;
    (doc.toks[i].kind == SyntaxKind::ThenKw).then_some(doc.toks[i].start)
}

/// The `end` keyword (and a cross-feature bracket after it) in front of the element's range, if any.
fn end_keyword_start(doc: &Doc, s: usize) -> Option<usize> {
    let toks = &doc.toks;
    let mut i = prev_significant(toks, s)?;
    if toks[i].kind == SyntaxKind::Rbrack {
        let mut depth = 0;
        loop {
            match toks[i].kind {
                SyntaxKind::Rbrack => depth += 1,
                SyntaxKind::Lbrack => {
                    depth -= 1;
                    if depth == 0 {
                        break;
                    }
                }
                _ => {}
            }
            i = (0..i).rev().find(|&j| !is_ws(&toks[j]))?;
        }
        i = prev_significant(toks, toks[i].start)?;
    }
    (toks[i].kind == SyntaxKind::EndKw).then_some(toks[i].start)
}

/// `include_end`: whether a leading `end` keyword of an end feature belongs to the declaration.
pub fn decl_start_with(doc: &Doc, el: &Element, include_end: bool) -> usize {
    let text = &doc.text;
    let mut s = el.span.start;
    let word = prefix_word(&el.kind);
    let mut from = s.saturating_sub(40);
    while !text.is_char_boundary(from) {
        from += 1;
    }
    if let Some(n) = variant_suffix_len(&text[from..s]) {
        s -= n;
    }
    if include_end {
        if let Some(e) = end_keyword_start(doc, s) {
            s = e;
        }
    }
    let toks = &doc.toks;
    // The range of an objective or a return begins after its keyword, and its kind does not tell it.
    if let Some(i) = prev_code(toks, s) {
        if toks[i].kind == SyntaxKind::ReturnKw || toks[i].kind == SyntaxKind::ObjectiveKw {
            s = toks[i].start;
        }
    }
    if let Some(w) = word {
        if let Some(i) = prev_significant(toks, s) {
            if toks[i].text(text) == w {
                s = toks[i].start;
            }
        }
    }
    if el.visibility.is_none() {
        return s;
    }
    match prev_significant(toks, s) {
        Some(i) if is_visibility_kw(&toks[i]) => toks[i].start,
        _ => s,
    }
}

/// The siblings of an element: its owner's members, or the document's top-level elements.
pub fn siblings_of(doc: &Doc, id: ElementId) -> &[ElementId] {
    match doc.tree.elements[id].owner {
        Some(o) => &doc.tree.elements[o].children,
        None => &doc.tree.roots,
    }
}

/// Start of the line where the element and the comments attached to it begin: `//` notes and
/// bare block comments on the lines directly above (no blank line between).
pub fn attached_start(doc: &Doc, id: ElementId) -> usize {
    let text = &doc.text;
    let el = &doc.tree.elements[id];
    let ds = decl_start(doc, el);
    if !starts_own_line(text, ds) {
        return ds;
    }
    let toks = &doc.toks;
    let sibs = siblings_of(doc, id);
    let mut cur = ds;
    while let Some(i) = prev_significant(toks, cur) {
        let t = &toks[i];
        if text[t.end..cur].matches('\n').count() != 1 {
            break;
        }
        let attached = is_line_comment(t)
            || (is_block_comment(t)
                && sibs.iter().any(|&x| {
                    let e = &doc.tree.elements[x];
                    e.kind == "comment" && e.span.start == t.start && e.span.end == t.end
                }));
        if !attached {
            break;
        }
        let s = t.start;
        if !starts_own_line(text, s) {
            break;
        }
        cur = s;
    }
    line_start(text, cur)
}

/// Code tokens of the declaration, without its body and nested members.
pub fn declaration_tokens(doc: &Doc, el: &Element) -> Vec<Token> {
    let from = decl_start_with(doc, el, false);
    let to = el.body_span.map_or(el.span.end, |b| b.start);
    let lo = doc.toks.partition_point(|t| t.start < from);
    doc.toks[lo..]
        .iter()
        .take_while(|t| t.start < to)
        .filter(|t| t.end <= to && is_code(t))
        .copied()
        .collect()
}

/// A run of whole qualified-name tokens matching a reference text.
pub struct Run {
    pub toks: Vec<Token>,
}

/// Find a reference text (token texts joined without whitespace) as a run of whole
/// qualified-name tokens: not preceded by `::` or `.`, and not followed by them (unless
/// `allow_follow`, for imports `A::B::*`).
pub fn find_runs(text: &str, toks: &[Token], ref_text: &str, allow_follow: bool) -> Vec<Run> {
    let want: Vec<Token> = crate::lexer::lex(ref_text)
        .into_iter()
        .filter(is_code)
        .collect();
    let k = want.len();
    let mut out = Vec::new();
    if k == 0 {
        return out;
    }
    for i in 0..toks.len() {
        if i + k > toks.len() {
            break;
        }
        if !(0..k).all(|j| toks[i + j].text(text) == want[j].text(ref_text)) {
            continue;
        }
        let before = i.checked_sub(1).map(|b| toks[b].text(text));
        let after = toks.get(i + k).map(|t| t.text(text));
        if before == Some("::") || before == Some(".") {
            continue;
        }
        if !allow_follow && (after == Some("::") || after == Some(".")) {
            continue;
        }
        if allow_follow && after == Some(".") {
            continue;
        }
        out.push(Run {
            toks: toks[i..i + k].to_vec(),
        });
    }
    out
}
