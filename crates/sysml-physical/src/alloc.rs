//! The allocation file (D176): `allocation` elements that carry `@Allocation { source; target; }`
//! with `e_` IDs from `.sysml/ids.json`, so a rename or move does not break them. This is the only
//! hand-maintained part of the physical side. Parsing and writing are text based and
//! deterministic (sorted, one allocation per element).

use sysml_core::alloc_record::{block_end, field};
use sysml_core::Severity;

pub const CODE_ALLOCATION_FORMAT: &str = "physical-allocation-format";
pub const ALLOCATION_MARKER: &str = "@Allocation";

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Allocation {
    /// `e_` ID of the logical function or component.
    pub source: String,
    /// `e_` ID of the physical part or action. Empty when the allocation targets a glob.
    pub target: String,
    /// Glob over `@CodeRef` paths (for example `src/dodaf/**`) instead of one target: covers every
    /// module and entry point under it for rule 2 (D176).
    pub target_glob: Option<String>,
    /// Hints naming the target when it is removed (CodeRef path and symbol at allocation time).
    pub target_path: Option<String>,
    pub target_symbol: Option<String>,
    /// 0-based line and column of the `@Allocation` annotation in its file.
    pub line: u32,
    pub column: u32,
}

impl Allocation {
    /// An allocation to every physical element whose path matches `glob`.
    pub fn to_glob(source: &str, glob: &str) -> Allocation {
        let mut a = Allocation::new(source, "");
        a.target_glob = Some(glob.to_string());
        a
    }

    /// Identity of the allocation: (source, target ID or glob).
    pub fn key(&self) -> (&str, &str) {
        (
            &self.source,
            self.target_glob.as_deref().unwrap_or(&self.target),
        )
    }

    pub fn new(source: &str, target: &str) -> Allocation {
        Allocation {
            source: source.to_string(),
            target: target.to_string(),
            target_glob: None,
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

/// Stable 32-bit hash that names a glob allocation.
fn fnv(s: &str) -> u32 {
    s.bytes().fold(0x811c_9dc5u32, |h, b| {
        (h ^ u32::from(b)).wrapping_mul(0x0100_0193)
    })
}

fn q(s: &str) -> String {
    s.replace('\\', "\\\\").replace('"', "\\\"")
}

fn line_col(text: &str, off: usize) -> (u32, u32) {
    let before = &text[..off];
    let line = before.matches('\n').count();
    let start = before.rfind('\n').map_or(0, |i| i + 1);
    let col: usize = text[start..off].chars().map(char::len_utf16).sum();
    (line as u32, col as u32)
}

/// Blank out comments (line, block, `doc /* */`) and string literals, keeping offsets and newlines.
/// `'...'` quoted names are kept but skipped, so a `"` inside one (`'5"'`) does not open a string. Allocation `source`/`target` strings sit inside `{ }` bodies
/// that are read from the original text, so only the `@Allocation` search uses the stripped copy.
fn strip_non_code(text: &str) -> String {
    let b = text.as_bytes();
    let mut out = b.to_vec();
    let blank = |out: &mut Vec<u8>, from: usize, to: usize| {
        for x in &mut out[from..to] {
            if *x != b'\n' {
                *x = b' ';
            }
        }
    };
    let mut i = 0;
    while i < b.len() {
        if b[i] == b'/' && b.get(i + 1) == Some(&b'/') {
            let e = text[i..].find('\n').map_or(b.len(), |n| i + n);
            blank(&mut out, i, e);
            i = e;
        } else if b[i] == b'/' && b.get(i + 1) == Some(&b'*') {
            let e = text[i + 2..].find("*/").map_or(b.len(), |n| i + 2 + n + 2);
            blank(&mut out, i, e);
            i = e;
        } else if b[i] == b'"' || b[i] == b'\'' {
            let q = b[i];
            let mut j = i + 1;
            while j < b.len() && b[j] != q {
                j += if b[j] == b'\\' { 2 } else { 1 };
            }
            let e = (j + 1).min(b.len());
            if q == b'"' {
                blank(&mut out, i, e);
            }
            i = e;
        } else {
            i += 1;
        }
    }
    String::from_utf8(out).unwrap_or_else(|_| text.to_string())
}

/// Whether `text` holds at least one `@Allocation` annotation in code (not in comments, docs or strings).
pub fn has_allocations(text: &str) -> bool {
    strip_non_code(text).contains(ALLOCATION_MARKER)
}

/// Parse the allocations of one file. Malformed ones are reported in `problems`, never guessed.
pub fn parse_allocations(text: &str) -> AllocationFile {
    let mut out = AllocationFile::default();
    let code = strip_non_code(text);
    let mut from = 0;
    while let Some(i) = code[from..].find(ALLOCATION_MARKER) {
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
        let (source, target, glob) = (
            field(body, "source"),
            field(body, "target"),
            field(body, "targetGlob"),
        );
        let (Some(source), true) = (source, target.is_some() != glob.is_some()) else {
            bad(
                &mut out,
                "@Allocation needs a `source` string holding an e_ ID and either a `target` e_ ID or a `targetGlob`".into(),
            );
            continue;
        };
        let target_text = target.clone().unwrap_or_default();
        if !is_id(&source) || (glob.is_none() && !is_id(&target_text)) {
            bad(
                &mut out,
                format!("@Allocation source `{source}` and target `{target_text}` must be e_ IDs"),
            );
            continue;
        }
        out.allocations.push(Allocation {
            source,
            target: target_text,
            target_glob: glob,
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
    all.sort_by(|a, b| {
        (&a.source, &a.target, &a.target_glob).cmp(&(&b.source, &b.target, &b.target_glob))
    });
    all.dedup_by(|a, b| a.key() == b.key());
    let mut o = String::new();
    o.push_str("// Allocations of logical elements to physical ones (hand-maintained, D176).\n");
    o.push_str("// source is an e_ ID from .sysml/ids.json, and so is target: a rename or move keeps them valid.\n");
    o.push_str("// targetGlob replaces target: a glob over @CodeRef paths (`;` separates patterns, a leading\n");
    o.push_str("// `!` excludes, {a,b} lists alternatives); it covers every module and entry point it matches.\n");
    o.push_str(
        "// targetPath and targetSymbol only name the target in messages if it is removed.\n",
    );
    o.push_str(&format!(
        "package {package} {{\n    private import Physical::*;\n"
    ));
    let mut used = std::collections::BTreeSet::new();
    for a in all {
        // The name comes from the source and the target's path and symbol (or the glob), not from
        // the target ID, so retargeting one allocation leaves the names, and so the IDs in
        // `.sysml/ids.json`, of the others alone.
        let basis = match (&a.target_glob, &a.target_path, &a.target_symbol) {
            (Some(g), _, _) => format!("g:{g}"),
            (None, Some(p), s) => format!("t:{p}::{}", s.as_deref().unwrap_or("")),
            (None, None, _) => format!("i:{}", a.target),
        };
        let mut name = format!("a_{}_{:08x}", a.source, fnv(&basis));
        let mut n = 2;
        while !used.insert(name.clone()) {
            name = format!("a_{}_{:08x}_{n}", a.source, fnv(&basis));
            n += 1;
        }
        match &a.target_glob {
            Some(g) => {
                o.push_str(&format!("    allocation {name} {{\n"));
                o.push_str(&format!(
                    "        @Allocation {{ source = \"{}\"; targetGlob = \"{}\";",
                    q(&a.source),
                    q(g)
                ));
            }
            None => {
                o.push_str(&format!("    allocation {name} {{\n"));
                o.push_str(&format!(
                    "        @Allocation {{ source = \"{}\"; target = \"{}\";",
                    q(&a.source),
                    q(&a.target)
                ));
            }
        }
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
    fn marker_in_docs_comments_and_strings_is_not_an_allocation_file() {
        let logical = "part def A {\n  doc /* uses @Allocation records */\n  // @Allocation { }\n  /* @Allocation { } */\n  attribute s = \"@Allocation\";\n}\n";
        assert!(!has_allocations(logical));
        assert!(parse_allocations(logical).allocations.is_empty());
        let real = write_allocations("Allocations", &[Allocation::new("e_a1", "e_p2")]);
        assert!(has_allocations(&real));
        assert_eq!(parse_allocations(&real).allocations.len(), 1);
    }

    #[test]
    fn double_quote_inside_quoted_name_does_not_hide_a_record() {
        let real = write_allocations("Allocations", &[Allocation::new("e_a1", "e_p2")]);
        let text = format!("part def '5\"' {{ }}\r\n{}", real.replace('\n', "\r\n"));
        assert!(has_allocations(&text));
        assert_eq!(parse_allocations(&text).allocations.len(), 1);
    }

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
    fn glob_allocations_round_trip() {
        let t = write_allocations(
            "A",
            &[
                Allocation::to_glob("e_a", "src/dodaf/**"),
                Allocation::to_glob("e_a", "src/dodaf/**"),
                Allocation::new("e_a", "e_b"),
            ],
        );
        assert!(parse(&t).is_clean(), "{t}");
        let f = parse_allocations(&t);
        assert!(f.problems.is_empty(), "{:?}", f.problems);
        assert_eq!(f.allocations.len(), 2);
        let g = f
            .allocations
            .iter()
            .find(|a| a.target_glob.is_some())
            .unwrap();
        assert_eq!(g.target_glob.as_deref(), Some("src/dodaf/**"));
        assert!(g.target.is_empty());
        assert_eq!(write_allocations("A", &f.allocations), t);
        // Both a target and a glob is malformed.
        let bad =
            "package A { @Allocation { source = \"e_a\"; target = \"e_b\"; targetGlob = \"x\"; } }";
        assert_eq!(parse_allocations(bad).problems.len(), 1);
    }

    #[test]
    fn names_do_not_depend_on_the_target_id() {
        let mk = |t: &str| {
            let mut a = Allocation::new("e_a", t);
            a.target_path = Some("src/x.rs".into());
            a.target_symbol = Some("x".into());
            a
        };
        let names = |t: &str| -> Vec<String> {
            let text = write_allocations("A", &[mk(t), Allocation::new("e_a", "e_keep")]);
            text.lines()
                .filter_map(|l| l.trim().strip_prefix("allocation "))
                .map(|l| l.trim_end_matches(" {").to_string())
                .collect()
        };
        let (a, b) = (names("e_one"), names("e_two"));
        assert_eq!(a, b);
        assert_eq!(a.len(), 2);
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
