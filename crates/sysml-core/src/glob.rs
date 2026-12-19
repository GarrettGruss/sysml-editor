//! Minimal glob matching for the `[physical]` include, exclude and infrastructure patterns.
//! Supports `*`, `?`, `**` (zero or more path segments) and brace lists `{a,b}`. Paths use `/`.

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

/// Expand the first brace list recursively: `a/{b,c}.rs` -> `a/b.rs`, `a/c.rs`. Unbalanced braces
/// are literal.
pub fn expand_braces(pattern: &str) -> Vec<String> {
    let Some(open) = pattern.find('{') else {
        return vec![pattern.to_string()];
    };
    let mut depth = 0;
    let mut commas = Vec::new();
    let mut close = None;
    for (i, c) in pattern.char_indices().skip_while(|(i, _)| *i < open) {
        match c {
            '{' => depth += 1,
            '}' => {
                depth -= 1;
                if depth == 0 {
                    close = Some(i);
                    break;
                }
            }
            ',' if depth == 1 => commas.push(i),
            _ => {}
        }
    }
    let Some(close) = close else {
        return vec![pattern.to_string()];
    };
    let (head, tail) = (&pattern[..open], &pattern[close + 1..]);
    let mut starts = vec![open + 1];
    starts.extend(commas.iter().map(|c| c + 1));
    let mut ends = commas.clone();
    ends.push(close);
    let mut out = Vec::new();
    for (s, e) in starts.into_iter().zip(ends) {
        for alt in expand_braces(&format!("{head}{}{tail}", &pattern[s..e])) {
            out.push(alt);
        }
    }
    out
}

fn glob_match_one(pattern: &str, path: &str) -> bool {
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

/// True when `path` (workspace-relative, `/` separated) matches `pattern`. A pattern without a
/// `/` matches at any depth. Brace lists (`*.{ts,js}`) are expanded.
pub fn glob_match(pattern: &str, path: &str) -> bool {
    expand_braces(pattern)
        .iter()
        .any(|p| glob_match_one(p, path))
}

/// A glob spec: patterns separated by `;`, where a leading `!` excludes. A path matches when it
/// matches a positive pattern and no negated one (`src/edit/**;!src/edit/related.ts`).
pub fn spec_match(spec: &str, path: &str) -> bool {
    let (mut pos, mut neg) = (false, false);
    for p in spec.split(';').map(str::trim).filter(|p| !p.is_empty()) {
        match p.strip_prefix('!') {
            Some(n) => neg |= glob_match(n, path),
            None => pos |= glob_match(p, path),
        }
    }
    pos && !neg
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
        assert!(glob_match("src/{a,b}/*.{rs,py}", "src/b/x.py"));
        assert!(!glob_match("src/{a,b}/*.rs", "src/c/x.rs"));
        assert!(glob_match("x.{a,b{c,d}}", "x.bd"));
        assert!(glob_match("a{b", "a{b"));
    }

    #[test]
    fn specs() {
        let s = "src/edit/**;!src/edit/related.ts";
        assert!(spec_match(s, "src/edit/a.ts"));
        assert!(!spec_match(s, "src/edit/related.ts"));
        assert!(!spec_match(s, "src/x.ts"));
        assert!(spec_match("a/**", "a/b"));
    }
}
