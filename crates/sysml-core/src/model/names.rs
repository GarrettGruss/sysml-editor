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
