//! Subsetting and redefinition of a usage written in its header, and the shorthand label
//! grammar (port of `src/edit/shorthand.ts` and `shorthand-parse.ts`, design D109).

use super::decl::declaration_tokens;
use super::text::is_name;
use super::{refuse, PlanResult, Project, Refused, TextEdit};
use crate::lexer::Token;
use crate::workspace::Eid;

const STOP: [&str; 5] = ["=", ":=", "default", "{", ";"];

/// The edit that sets (replaces, or adds) `:> list` / `:>> list` in the header of `el`.
pub(super) fn header_refs(
    p: &Project,
    element: Eid,
    intro: &str,
    words: &[&str],
    refs: &[String],
    what: &str,
) -> Result<(Vec<TextEdit>, String), Refused> {
    let doc = p.check_element(element)?;
    let el = p.el(element);
    let label = p.describe(element);
    if !el.is_usage {
        return refuse(format!(
            "{label} is a {}; only a usage has {what}.",
            el.kind
        ));
    }
    if refs.is_empty() {
        return refuse(format!("Give at least one feature for {what}."));
    }
    let text = &doc.text;
    let toks = declaration_tokens(doc, el);
    let stop = toks.iter().position(|t| STOP.contains(&t.text(text)));
    let header: Vec<Token> = match stop {
        Some(s) => toks[..s].to_vec(),
        None => toks
            .iter()
            .enumerate()
            .filter(|(k, t)| !(*k == toks.len() - 1 && matches!(t.text(text), ";" | "{")))
            .map(|(_, t)| *t)
            .collect(),
    };
    let start = header
        .iter()
        .position(|t| t.text(text) == intro || words.contains(&t.text(text)));
    let new_text = refs.join(", ");
    let edit = if let Some(start) = start {
        let mut k = start + 1;
        let mut last;
        loop {
            let first = k;
            while k < header.len()
                && (is_name(&header[k]) || matches!(header[k].text(text), "::" | "."))
            {
                k += 1;
            }
            if k == first {
                return refuse(format!(
                    "Could not read the current {what} in the declaration of {label}."
                ));
            }
            last = k - 1;
            if header.get(k).map(|t| t.text(text)) == Some(",") {
                k += 1;
            } else {
                break;
            }
        }
        TextEdit {
            uri: doc.uri.clone(),
            start: header[start + 1].start,
            end: header[last].end,
            new_text: new_text.clone(),
        }
    } else {
        let Some(last) = header.last() else {
            return refuse(format!("Could not find the declaration of {label}."));
        };
        TextEdit {
            uri: doc.uri.clone(),
            start: last.end,
            end: last.end,
            new_text: format!(" {intro} {new_text}"),
        }
    };
    Ok((vec![edit], format!("Set {what} of {label} to {new_text}")))
}

pub(super) fn plan_set_subsetting(p: &Project, element: Eid, refs: &[String]) -> PlanResult {
    let (edits, d) = header_refs(p, element, ":>", &["subsets"], refs, "subsetting")?;
    p.finish(edits, &[element], d)
}

pub(super) fn plan_set_redefinition(p: &Project, element: Eid, refs: &[String]) -> PlanResult {
    let (edits, d) = header_refs(p, element, ":>>", &["redefines"], refs, "redefinition")?;
    p.finish(edits, &[element], d)
}

// ------------------------------------------------------------------------------- label grammar

/// The parts a shorthand label sets. A part that is absent leaves the element as it is.
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct Shorthand {
    pub name: Option<String>,
    pub short_name: Option<String>,
    pub ty: Option<String>,
    pub multiplicity: Option<String>,
    /// `:> a, b`
    pub subsets: Option<Vec<String>>,
    /// `:>> a, b`
    pub redefines: Option<Vec<String>>,
}

/// The first offending token of a label, its byte offset and why.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ShorthandError {
    pub token: String,
    pub offset: usize,
    pub reason: String,
}

fn bad<T>(
    token: impl Into<String>,
    reason: impl Into<String>,
    offset: usize,
) -> Result<T, ShorthandError> {
    Err(ShorthandError {
        token: token.into(),
        offset,
        reason: reason.into(),
    })
}

fn is_word(c: u8) -> bool {
    c.is_ascii_alphanumeric() || c == b'_'
}

/// End of a name (`[A-Za-z_]\w*` or a quoted name) starting at `i`.
fn name_end(s: &str, i: usize) -> Option<usize> {
    let b = s.as_bytes();
    match b.get(i)? {
        b'\'' => {
            let mut j = i + 1;
            while j < b.len() {
                match b[j] {
                    b'\\' if j + 1 < b.len() => j += 2,
                    b'\'' => return Some(j + 1),
                    b'\\' => return None,
                    _ => j += 1,
                }
            }
            None
        }
        c if c.is_ascii_alphabetic() || *c == b'_' => {
            let mut j = i + 1;
            while j < b.len() && is_word(b[j]) {
                j += 1;
            }
            Some(j)
        }
        _ => None,
    }
}

/// End of a qualified name (names joined with `::` or `.`) starting at `i`.
fn qualified_end(s: &str, i: usize) -> Option<usize> {
    let mut e = name_end(s, i)?;
    loop {
        let rest = &s[e..];
        let sep = if rest.starts_with("::") {
            2
        } else if rest.starts_with('.') {
            1
        } else {
            break;
        };
        match name_end(s, e + sep) {
            Some(n) => e = n,
            None => break,
        }
    }
    Some(e)
}

fn unquote(n: &str) -> String {
    if let Some(inner) = n.strip_prefix('\'') {
        let inner = inner.strip_suffix('\'').unwrap_or(inner);
        let mut out = String::new();
        let mut it = inner.chars();
        while let Some(c) = it.next() {
            if c == '\\' {
                if let Some(n) = it.next() {
                    out.push(n);
                    continue;
                }
            }
            out.push(c);
        }
        out
    } else {
        n.to_string()
    }
}

fn skip_ws(s: &str, mut i: usize) -> usize {
    while i < s.len() && s[i..].chars().next().is_some_and(char::is_whitespace) {
        i += s[i..].chars().next().map_or(1, char::len_utf8);
    }
    i
}

fn rest_token(s: &str, i: usize) -> String {
    let r = &s[i..];
    let w: String = r.chars().take_while(|c| !c.is_whitespace()).collect();
    if w.is_empty() {
        r.chars().take(1).collect()
    } else {
        w
    }
}

fn ref_list(s: &str, from: usize) -> Result<(Vec<String>, usize), ShorthandError> {
    let mut i = from;
    let mut refs = Vec::new();
    loop {
        i = skip_ws(s, i);
        let Some(e) = qualified_end(s, i) else {
            let w: String = s[i..].chars().take_while(|c| !c.is_whitespace()).collect();
            return bad(
                if w.is_empty() {
                    "end of text".to_string()
                } else {
                    w
                },
                "Expected a feature name.",
                i,
            );
        };
        refs.push(s[i..e].to_string());
        i = e;
        let j = skip_ws(s, i);
        if s[j..].starts_with(',') {
            i = j + 1;
        } else {
            return Ok((refs, i));
        }
    }
}

fn is_multiplicity(m: &str) -> bool {
    let Some(inner) = m.strip_prefix('[').and_then(|x| x.strip_suffix(']')) else {
        return false;
    };
    let bound = |b: &str| b == "*" || (!b.is_empty() && b.bytes().all(|c| c.is_ascii_digit()));
    match inner.split_once("..") {
        Some((a, b)) => bound(a) && bound(b),
        None => bound(inner),
    }
}

/// Parse `name <short> :> sub : Type [0..*]` and `:>> redefined` (the parts in any order after
/// the names). Reports the first offending token and its offset; nothing else is decided here.
pub fn parse_shorthand(s: &str) -> Result<Shorthand, ShorthandError> {
    let mut v = Shorthand::default();
    let mut i = skip_ws(s, 0);
    if i >= s.len() {
        return bad(
            "",
            "Enter a name, or a shorthand such as `name :> base : Type [0..*]`.",
            0,
        );
    }
    for _ in 0..2 {
        let c = s[i..].chars().next();
        if c == Some('<') && v.short_name.is_none() {
            let Some(close) = s[i..].find('>').map(|k| k + i) else {
                return bad(
                    rest_token(s, i),
                    "The short name is not closed with `>`.",
                    i,
                );
            };
            let inner = s[i + 1..close].trim();
            if name_end(inner, 0) != Some(inner.len()) {
                return bad(format!("<{inner}>"), "A short name is a single name.", i);
            }
            v.short_name = Some(unquote(inner));
            i = skip_ws(s, close + 1);
        } else if v.name.is_none() && !matches!(c, Some(':' | '[' | '<')) {
            let Some(e) = name_end(s, i) else {
                return bad(rest_token(s, i), "Expected a name.", i);
            };
            v.name = Some(unquote(&s[i..e]));
            i = skip_ws(s, e);
        }
    }
    while i < s.len() {
        let rem = &s[i..];
        if rem.starts_with(":>>") {
            i += 3;
            let (refs, end) = ref_list(s, i)?;
            if v.redefines.is_some() {
                return bad(":>>", "Redefinition is given twice.", i - 3);
            }
            v.redefines = Some(refs);
            i = end;
        } else if rem.starts_with(":>") {
            i += 2;
            let (refs, end) = ref_list(s, i)?;
            if v.subsets.is_some() {
                return bad(":>", "Subsetting is given twice.", i - 2);
            }
            v.subsets = Some(refs);
            i = end;
        } else if rem.starts_with(':') {
            i = skip_ws(s, i + 1);
            let Some(e) = qualified_end(s, i) else {
                return bad(rest_token(s, i), "Expected a type after `:`.", i);
            };
            let t = &s[i..e];
            if v.ty.is_some() {
                return bad(":", "A type is given twice.", i - 1);
            }
            v.ty = Some(t.split_whitespace().collect());
            i = e;
        } else if rem.starts_with('[') {
            let Some(close) = rem.find(']').map(|k| k + i) else {
                return bad(
                    rest_token(s, i),
                    "The multiplicity is not closed with `]`.",
                    i,
                );
            };
            let m: String = s[i..=close].split_whitespace().collect();
            if !is_multiplicity(&m) {
                return bad(
                    &s[i..=close],
                    "Not a multiplicity such as [1], [0..1] or [0..*].",
                    i,
                );
            }
            if v.multiplicity.is_some() {
                return bad(m, "A multiplicity is given twice.", i);
            }
            v.multiplicity = Some(m);
            i = close + 1;
        } else {
            let t = rest_token(s, i);
            return bad(t.clone(), format!("Unexpected `{t}`."), i);
        }
        i = skip_ws(s, i);
    }
    Ok(v)
}

/// Whether a label uses shorthand syntax beyond a plain name (a `:`, `<` or `[`).
pub fn looks_like_shorthand(label: &str) -> bool {
    label.contains([':', '<', '['])
}
