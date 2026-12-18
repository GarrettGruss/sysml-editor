//! The allocation file (D176): `allocation` elements that carry `@Allocation { source; target; }`
//! with `e_` IDs from `.sysml/ids.json`, so a rename or move does not break them. This is the only
//! hand-maintained part of the physical side. Parsing and writing are text based and
//! deterministic (sorted, one allocation per element).

use sysml_core::Severity;

pub const CODE_ALLOCATION_FORMAT: &str = "physical-allocation-format";
pub const ALLOCATION_MARKER: &str = "@Allocation";

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Allocation {
    /// `e_` ID of the logical function or component.
    pub source: String,
    /// `e_` ID of the physical part or action.
    pub target: String,
    /// Hints naming the target when it is removed (CodeRef path and symbol at allocation time).
    pub target_path: Option<String>,
    pub target_symbol: Option<String>,
    /// 0-based line and column of the `@Allocation` annotation in its file.
    pub line: u32,
    pub column: u32,
}

impl Allocation {
    pub fn new(source: &str, target: &str) -> Allocation {
        Allocation {
            source: source.to_string(),
            target: target.to_string(),
            target_path: None,
            target_symbol: None,
            line: 0,
            column: 0,
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct AllocProblem {
    pub line: u32,
    pub column: u32,
    pub severity: Severity,
    pub code: &'static str,
    pub message: String,
}

#[derive(Debug, Default, Clone, PartialEq, Eq)]
pub struct AllocationFile {
    pub allocations: Vec<Allocation>,
    pub problems: Vec<AllocProblem>,
}

fn is_id(s: &str) -> bool {
    s.len() > 2 && s.starts_with("e_") && s.chars().all(|c| c.is_ascii_alphanumeric() || c == '_')
}

fn q(s: &str) -> String {
    s.replace('\\', "\\\\").replace('"', "\\\"")
}

/// Value of `key = "..."` in a block, unescaped.
fn field(block: &str, key: &str) -> Option<String> {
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
fn block_end(text: &str, from: usize) -> Option<(usize, usize)> {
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

fn line_col(text: &str, off: usize) -> (u32, u32) {
    let before = &text[..off];
    let line = before.matches('\n').count();
    let start = before.rfind('\n').map_or(0, |i| i + 1);
    let col: usize = text[start..off].chars().map(char::len_utf16).sum();
    (line as u32, col as u32)
}

/// Whether `text` holds at least one `@Allocation` annotation outside a line comment.
pub fn has_allocations(text: &str) -> bool {
    text.lines()
        .any(|l| !l.trim_start().starts_with("//") && l.contains(ALLOCATION_MARKER))
}

/// Parse the allocations of one file. Malformed ones are reported in `problems`, never guessed.
pub fn parse_allocations(text: &str) -> AllocationFile {
    let mut out = AllocationFile::default();
    let mut from = 0;
    while let Some(i) = text[from..].find(ALLOCATION_MARKER) {
        let at = from + i;
        from = at + ALLOCATION_MARKER.len();
        let line_start = text[..at].rfind('\n').map_or(0, |n| n + 1);
        if text[line_start..at].contains("//") {
            continue;
        }
        let (line, column) = line_col(text, at);
        let bad = |out: &mut AllocationFile, message: String| {
            out.problems.push(AllocProblem {
                line,
                column,
                severity: Severity::Error,
                code: CODE_ALLOCATION_FORMAT,
                message,
            })
        };
        let Some((o, e)) = block_end(text, from) else {
            bad(&mut out, "@Allocation has no `{ ... }` body".into());
            continue;
        };
        if !text[from..o].trim().is_empty() {
            continue; // `@Allocation` named in another context (for example `metadata def`)
        }
        from = e;
        let body = &text[o..e];
        let (Some(source), Some(target)) = (field(body, "source"), field(body, "target")) else {
            bad(
                &mut out,
                "@Allocation needs `source` and `target` strings holding e_ IDs".into(),
            );
            continue;
        };
        if !is_id(&source) || !is_id(&target) {
            bad(
                &mut out,
                format!("@Allocation source `{source}` and target `{target}` must be e_ IDs"),
            );
            continue;
        }
        out.allocations.push(Allocation {
            source,
            target,
            target_path: field(body, "targetPath"),
            target_symbol: field(body, "targetSymbol"),
            line,
            column,
        });
    }
    out
}

/// The text of an allocation file. Allocations are sorted by (source, target) and duplicates are
/// dropped, so the output is stable.
pub fn write_allocations(package: &str, allocations: &[Allocation]) -> String {
    let mut all: Vec<&Allocation> = allocations.iter().collect();
    all.sort_by(|a, b| (&a.source, &a.target).cmp(&(&b.source, &b.target)));
    all.dedup_by(|a, b| a.source == b.source && a.target == b.target);
    let mut o = String::new();
    o.push_str("// Allocations of logical elements to physical ones (hand-maintained, D176).\n");
    o.push_str("// source and target are e_ IDs from .sysml/ids.json: a rename or move keeps them valid.\n");
    o.push_str(
        "// targetPath and targetSymbol only name the target in messages if it is removed.\n",
    );
    o.push_str(&format!(
        "package {package} {{\n    private import Physical::*;\n"
    ));
    for a in all {
        o.push_str(&format!("    allocation a_{}_{} {{\n", a.source, a.target));
        o.push_str(&format!(
            "        @Allocation {{ source = \"{}\"; target = \"{}\";",
            q(&a.source),
            q(&a.target)
        ));
        if let Some(p) = &a.target_path {
            o.push_str(&format!(" targetPath = \"{}\";", q(p)));
        }
        if let Some(s) = &a.target_symbol {
            o.push_str(&format!(" targetSymbol = \"{}\";", q(s)));
        }
        o.push_str(" }\n    }\n");
    }
    o.push_str("}\n");
    o
}

#[cfg(test)]
mod tests {
    use super::*;
    use sysml_core::parser::parse;

    #[test]
    fn write_then_parse_round_trips_and_is_valid_sysml() {
        let mut a = Allocation::new("e_b2", "e_p1");
        a.target_path = Some("src/a \"x\".rs".into());
        a.target_symbol = Some("crate::a".into());
        let text = write_allocations("Allocations", &[a.clone(), Allocation::new("e_a1", "e_p2")]);
        assert!(parse(&text).is_clean(), "{text}");
        let f = parse_allocations(&text);
        assert!(f.problems.is_empty(), "{:?}", f.problems);
        assert_eq!(f.allocations.len(), 2);
        assert_eq!(f.allocations[0].source, "e_a1");
        assert_eq!(f.allocations[1].target_path, a.target_path);
        assert_eq!(f.allocations[1].target_symbol, a.target_symbol);
        assert!(f.allocations[1].line > 0);
        // Stable: writing the parsed allocations again gives the same text.
        assert_eq!(write_allocations("Allocations", &f.allocations), text);
    }

    #[test]
    fn duplicates_are_dropped() {
        let t = write_allocations(
            "A",
            &[Allocation::new("e_a", "e_b"), Allocation::new("e_a", "e_b")],
        );
        assert_eq!(parse_allocations(&t).allocations.len(), 1);
    }

    #[test]
    fn malformed_allocations_are_reported() {
        let t = "package A {\n  @Allocation { source = \"e_a\"; }\n  @Allocation { source = \"x\"; target = \"e_b\"; }\n  // @Allocation { }\n}\n";
        let f = parse_allocations(t);
        assert!(f.allocations.is_empty());
        assert_eq!(f.problems.len(), 2);
        assert!(f.problems.iter().all(|p| p.code == CODE_ALLOCATION_FORMAT));
        assert_eq!(f.problems[0].line, 1);
        assert_eq!(f.problems[1].line, 2);
    }

    #[test]
    fn has_allocations_ignores_comments() {
        assert!(has_allocations("  @Allocation { }"));
        assert!(!has_allocations("// @Allocation { }"));
    }
}
