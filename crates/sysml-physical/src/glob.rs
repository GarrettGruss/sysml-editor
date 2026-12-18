//! Minimal glob matching for the `[physical]` include, exclude and infrastructure patterns.
//! Supports `*`, `?` and `**` (zero or more path segments). Paths use `/`.

fn seg_match(p: &[char], s: &[char]) -> bool {
    match p.first() {
        None => s.is_empty(),
        Some('*') => (0..=s.len()).any(|i| seg_match(&p[1..], &s[i..])),
        Some('?') => !s.is_empty() && seg_match(&p[1..], &s[1..]),
        Some(c) => s.first() == Some(c) && seg_match(&p[1..], &s[1..]),
    }
}

fn match_segs(p: &[&str], s: &[&str]) -> bool {
    match p.first() {
        None => s.is_empty(),
        Some(&"**") => (0..=s.len()).any(|i| match_segs(&p[1..], &s[i..])),
        Some(seg) => {
            !s.is_empty()
                && seg_match(
                    &seg.chars().collect::<Vec<_>>(),
                    &s[0].chars().collect::<Vec<_>>(),
                )
                && match_segs(&p[1..], &s[1..])
        }
    }
}

/// True when `path` (workspace-relative, `/` separated) matches `pattern`. A pattern without a
/// `/` matches at any depth.
pub fn glob_match(pattern: &str, path: &str) -> bool {
    let pattern = pattern.replace('\\', "/");
    let pattern = pattern.strip_prefix("./").unwrap_or(&pattern);
    let pat = if pattern.contains('/') {
        pattern.to_string()
    } else {
        format!("**/{pattern}")
    };
    let p: Vec<&str> = pat.split('/').collect();
    let s: Vec<&str> = path.split('/').filter(|x| !x.is_empty()).collect();
    match_segs(&p, &s)
}

pub fn any_match(patterns: &[String], path: &str) -> bool {
    patterns.iter().any(|p| glob_match(p, path))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn globs() {
        assert!(glob_match("**/*", "a/b.py"));
        assert!(glob_match("**/node_modules/**", "x/node_modules/y/z.ts"));
        assert!(!glob_match("**/node_modules/**", "x/src/z.ts"));
        assert!(glob_match("*.py", "a/b/c.py"));
        assert!(glob_match("src/**/*.rs", "src/a/b.rs"));
        assert!(!glob_match("src/*.rs", "src/a/b.rs"));
        assert!(glob_match("tests/**", "tests/a.py"));
        assert!(glob_match("src\\**\\*.rs", "src/a/b.rs"));
    }
}
