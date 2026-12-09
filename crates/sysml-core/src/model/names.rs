//! Name helpers: unquoting unrestricted names, quoting qualified-name segments (same rules as
//! `src/model/names.ts`).

use crate::syntax_kind::KEYWORDS;

/// Remove the quotes of an unrestricted name and process escapes; plain names are unchanged.
pub fn unquote_name(text: &str) -> String {
    if text.len() >= 2 && text.starts_with('\'') && text.ends_with('\'') {
        let inner = &text[1..text.len() - 1];
        let mut out = String::with_capacity(inner.len());
        let mut it = inner.chars();
        while let Some(c) = it.next() {
            if c == '\\' {
                match it.next() {
                    Some('n') => out.push('\n'),
                    Some('t') => out.push('\t'),
                    Some('b') => out.push('\u{8}'),
                    Some('f') => out.push('\u{c}'),
                    Some('r') => out.push('\r'),
                    Some(o) => out.push(o),
                    None => out.push('\\'),
                }
            } else {
                out.push(c);
            }
        }
        out
    } else {
        text.to_string()
    }
}

fn is_plain(name: &str) -> bool {
    let mut it = name.chars();
    matches!(it.next(), Some(c) if c.is_ascii_alphabetic() || c == '_')
        && it.all(|c| c.is_ascii_alphanumeric() || c == '_')
}

/// Quote a name segment if it is not a plain identifier or is a reserved word.
pub fn quote_name(name: &str) -> String {
    if is_plain(name) && KEYWORDS.binary_search_by(|k| k.0.cmp(name)).is_err() {
        return name.to_string();
    }
    let mut out = String::with_capacity(name.len() + 2);
    out.push('\'');
    for c in name.chars() {
        if c == '\\' || c == '\'' {
            out.push('\\');
        }
        out.push(c);
    }
    out.push('\'');
    out
}

/// Split a qualified name as written (`A::'b c'::d`, `a.b`) into unquoted segments. A leading
/// `$::` global marker is returned as the segment `$`.
pub fn split_qualified(text: &str) -> Vec<String> {
    let chars: Vec<char> = text.chars().collect();
    let mut out = Vec::new();
    let mut cur = String::new();
    let mut have = false;
    let mut i = 0;
    while i < chars.len() {
        let c = chars[i];
        if c == '\'' {
            let mut j = i + 1;
            while j < chars.len() && chars[j] != '\'' {
                j += if chars[j] == '\\' { 2 } else { 1 };
            }
            let end = (j + 1).min(chars.len());
            let slice: String = chars[i..end].iter().collect();
            cur.push_str(&unquote_name(&slice));
            have = true;
            i = j + 1;
        } else if c == ':' && chars.get(i + 1) == Some(&':') {
            if have {
                out.push(std::mem::take(&mut cur));
            }
            cur.clear();
            have = false;
            i += 2;
        } else if c == '.' {
            if have {
                out.push(std::mem::take(&mut cur));
            }
            cur.clear();
            have = false;
            i += 1;
        } else if c.is_whitespace() {
            i += 1;
        } else {
            cur.push(c);
            have = true;
            i += 1;
        }
    }
    if have {
        out.push(cur);
    }
    out
}

/// A plain qualified name: identifiers or quoted names joined by `::`, optionally after `$::`.
/// Feature chains and expressions are not plain.
pub fn is_plain_qualified(s: &str) -> bool {
    let b = s.as_bytes();
    let mut i = 0;
    if s.starts_with("$::") {
        i = 3;
    }
    loop {
        match b.get(i) {
            Some(c) if c.is_ascii_alphabetic() || *c == b'_' => {
                while b
                    .get(i)
                    .is_some_and(|c| c.is_ascii_alphanumeric() || *c == b'_')
                {
                    i += 1;
                }
            }
            Some(b'\'') => {
                i += 1;
                loop {
                    match b.get(i) {
                        None => return false,
                        Some(b'\\') => i += 2,
                        Some(b'\'') => {
                            i += 1;
                            break;
                        }
                        Some(_) => i += 1,
                    }
                }
            }
            _ => return false,
        }
        if i == b.len() {
            return true;
        }
        if b[i..].starts_with(b"::") {
            i += 2;
        } else {
            return false;
        }
    }
}

/// A single plain segment (identifier or quoted name).
pub fn is_simple_name(s: &str) -> bool {
    let b = s.as_bytes();
    match b.first() {
        Some(c) if c.is_ascii_alphabetic() || *c == b'_' => {
            b.iter().all(|c| c.is_ascii_alphanumeric() || *c == b'_')
        }
        Some(b'\'') => {
            let mut i = 1;
            while i < b.len() {
                match b[i] {
                    b'\\' => i += 2,
                    b'\'' => return i + 1 == b.len(),
                    _ => i += 1,
                }
            }
            false
        }
        _ => false,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn quoting() {
        assert_eq!(quote_name("Car"), "Car");
        assert_eq!(quote_name("part"), "'part'");
        assert_eq!(quote_name("a b"), "'a b'");
        assert_eq!(quote_name("it's"), "'it\\'s'");
        assert_eq!(unquote_name("'a\\nb'"), "a\nb");
        assert_eq!(unquote_name("x"), "x");
    }
}
