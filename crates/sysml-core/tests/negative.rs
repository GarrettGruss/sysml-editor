//! Every file of `test/parser-negative/` is rejected by the reference ANTLR grammar
//! (`npm run gate:parser:rust` checks that), so the Rust parser must reject it too.

use std::path::Path;
use sysml_core::parser::{parse_with, Dialect};

#[test]
fn negative_corpus_is_rejected() {
    let dir = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../test/parser-negative");
    let mut n = 0;
    for e in std::fs::read_dir(&dir).unwrap().flatten() {
        let p = e.path();
        if p.extension().and_then(|x| x.to_str()) != Some("sysml") {
            continue;
        }
        let src = std::fs::read_to_string(&p).unwrap();
        let parsed = parse_with(&src, Dialect::SysML);
        assert!(!parsed.is_clean(), "{} was accepted", p.display());
        n += 1;
    }
    assert!(n >= 10, "negative corpus missing ({n} files)");
}

#[test]
fn grammar_details_the_gate_found() {
    let bad = [
        "package P { import Q::*; }",
        "package P { public public part def A; }",
        "package P { abstract public part def A; }",
        "package P { public def A; }",
        "package P { action a { first x accept then y; } }",
    ];
    for s in bad {
        assert!(!parse_with(s, Dialect::SysML).is_clean(), "accepted: {s}");
    }
    let good = [
        "package P { private import Q::*; }",
        "package P { part x; ; }",
        "package P { individual def I; }",
    ];
    for s in good {
        assert!(parse_with(s, Dialect::SysML).is_clean(), "rejected: {s}");
    }
}
