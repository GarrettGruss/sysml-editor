//! The `@Allocation { source; target; targetGlob; }` record shape, parsed by the diagram view
//! model. `sysml-core` must not depend on `sysml-physical`, so the small text parsing the two
//! share (`field`, `block_end`) lives here and `sysml-physical` uses it.

/// Value of `key = "..."` in a block, unescaped.
pub fn field(block: &str, key: &str) -> Option<String> {
    let mut from = 0;
    while let Some(i) = block[from..].find(key) {
        let at = from + i;
        from = at + key.len();
        let before_ok = block[..at]
            .chars()
            .next_back()
            .is_none_or(|c| !(c.is_ascii_alphanumeric() || c == '_'));
        let rest = block[from..].trim_start();
        let Some(rest) = rest.strip_prefix('=') else {
            continue;
        };
        let Some(rest) = rest.trim_start().strip_prefix('"') else {
            continue;
        };
        if !before_ok {
            continue;
        }
        let mut out = String::new();
        let mut chars = rest.chars();
        while let Some(c) = chars.next() {
            match c {
                '\\' => out.push(chars.next()?),
                '"' => return Some(out),
                c => out.push(c),
            }
        }
        return None;
    }
    None
}

/// End (exclusive) of the `{ ... }` block that starts at or after `from`, skipping quoted text.
pub fn block_end(text: &str, from: usize) -> Option<(usize, usize)> {
    let open = from + text[from..].find('{')?;
    let mut in_str = false;
    let mut esc = false;
    for (i, c) in text[open..].char_indices() {
        if in_str {
            if esc {
                esc = false;
            } else if c == '\\' {
                esc = true;
            } else if c == '"' {
                in_str = false;
            }
        } else if c == '"' {
            in_str = true;
        } else if c == '}' {
            return Some((open, open + i + 1));
        }
    }
    None
}

/// One `@Allocation` record: `source` is an `e_` ID; either `target` (an `e_` ID) or `target_glob`.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct AllocRecord {
    pub source: String,
    pub target: Option<String>,
    pub target_glob: Option<String>,
}

/// The first `@Allocation { ... }` record in `text` (an `allocation` element's declaration).
pub fn record_in(text: &str) -> Option<AllocRecord> {
    let at = text.find("@Allocation")? + "@Allocation".len();
    let (o, e) = block_end(text, at)?;
    if !text[at..o].trim().is_empty() {
        return None;
    }
    let body = &text[o..e];
    Some(AllocRecord {
        source: field(body, "source")?,
        target: field(body, "target"),
        target_glob: field(body, "targetGlob"),
    })
}

/// The string field `name` of the first `@CodeRef { ... }` in `text` (the declaration of a
/// physical part or of a verification case). Read as text: the core does not know the library.
pub fn code_ref_field(text: &str, name: &str) -> Option<String> {
    let at = text.find("@CodeRef")? + "@CodeRef".len();
    let (o, e) = block_end(text, at)?;
    field(&text[o..e], name)
}

/// The `path` of the first `@CodeRef { ... }` in `text` (a physical part's declaration).
pub fn code_ref_path(text: &str) -> Option<String> {
    code_ref_field(text, "path")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn records() {
        let r = record_in("allocation a { @Allocation { source = \"e_1\"; target = \"e_2\"; } }")
            .unwrap();
        assert_eq!(
            (r.source.as_str(), r.target.as_deref(), r.target_glob),
            ("e_1", Some("e_2"), None)
        );
        let g = record_in("@Allocation { source = \"e_1\"; targetGlob = \"src/**\"; }").unwrap();
        assert_eq!(g.target_glob.as_deref(), Some("src/**"));
        assert_eq!(
            code_ref_path("part x { @CodeRef { path = \"a/b.rs\"; } }").as_deref(),
            Some("a/b.rs")
        );
        assert_eq!(
            code_ref_field("@CodeRef { path = \"a.rs\"; symbol = \"t_1\"; }", "symbol").as_deref(),
            Some("t_1")
        );
    }
}
