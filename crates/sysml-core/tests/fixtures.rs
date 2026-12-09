//! Parse every KerML/SysML file under `fixtures/` (the submodules must be checked out):
//! the tree must reproduce the input, and the official release must parse without errors.

use std::path::{Path, PathBuf};
use sysml_core::parser::{parse_with, Dialect};

fn fixtures_dir() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("../../fixtures")
}

fn collect(dir: &Path, out: &mut Vec<PathBuf>) {
    let Ok(rd) = std::fs::read_dir(dir) else {
        return;
    };
    let mut entries: Vec<_> = rd.flatten().map(|e| e.path()).collect();
    entries.sort();
    for p in entries {
        if p.is_dir() {
            collect(&p, out);
        } else if matches!(
            p.extension().and_then(|e| e.to_str()),
            Some("sysml" | "kerml")
        ) {
            out.push(p);
        }
    }
}

fn files(sub: &str) -> Vec<PathBuf> {
    let mut v = Vec::new();
    collect(&fixtures_dir().join(sub), &mut v);
    v
}

/// Returns (total, clean, failure descriptions).
fn run(sub: &str) -> (usize, usize, Vec<String>) {
    let list = files(sub);
    let mut clean = 0;
    let mut failures = Vec::new();
    for f in &list {
        let Ok(src) = std::fs::read_to_string(f) else {
            continue;
        };
        let dialect = Dialect::from_extension(f.extension().and_then(|e| e.to_str()).unwrap_or(""));
        let parsed = parse_with(&src, dialect);
        assert_eq!(
            parsed.cst.text(),
            src,
            "round trip failed for {}",
            f.display()
        );
        if parsed.is_clean() {
            clean += 1;
        } else {
            let (line, msg) = parsed
                .errors
                .first()
                .map_or((0, "error node".to_string()), |e| {
                    (src[..e.offset].matches('\n').count() + 1, e.message.clone())
                });
            failures.push(format!(
                "{}:{line}: {msg} ({} errors)",
                f.strip_prefix(fixtures_dir()).unwrap_or(f).display(),
                parsed.errors.len()
            ));
        }
    }
    (list.len(), clean, failures)
}

#[test]
fn fixtures_round_trip() {
    for sub in ["sysml-v2-release", "sysml-v2-models"] {
        let (total, clean, failures) = run(sub);
        println!("{sub}: {clean}/{total} files without errors");
        if sub == "sysml-v2-models" {
            for f in failures.iter().take(40) {
                println!("  {f}");
            }
        }
    }
}

#[test]
fn official_release_parses_without_errors() {
    let (total, clean, failures) = run("sysml-v2-release");
    if total == 0 {
        eprintln!("fixtures not checked out, skipping");
        return;
    }
    println!("sysml-v2-release: {clean}/{total} files without errors");
    for f in &failures {
        println!("  {f}");
    }
    assert_eq!(clean, total, "{} files have parse errors", total - clean);
}

#[test]
fn truncated_fixtures_never_panic_and_round_trip() {
    for (i, f) in files("sysml-v2-release").iter().enumerate().step_by(9) {
        let Ok(src) = std::fs::read_to_string(f) else {
            continue;
        };
        for cut in [src.len() / 4, src.len() / 2, src.len() * 3 / 4] {
            let mut end = cut;
            while !src.is_char_boundary(end) {
                end -= 1;
            }
            let parsed = parse_with(&src[..end], Dialect::SysML);
            assert_eq!(parsed.cst.text(), &src[..end], "file #{i} cut at {end}");
        }
    }
}
