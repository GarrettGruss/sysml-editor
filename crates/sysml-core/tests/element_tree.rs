//! Golden element trees. One deliberate difference from the TypeScript golden: an unnamed usage that
//! redefines a quoted name (`:>> 'packet data field'`) takes that name (packets.json line 17), so a
//! rename to a name that needs quotes can follow it.
//! The `.json` next to each `.sysml` input was produced by the TypeScript
//! model (`scripts/dump-element-tree.ts`, removed in v0.13.0; the goldens are frozen and maintained by hand), so a pass
//! means the Rust tree equals the TypeScript one for that file. The `.kerml` golden has no TypeScript counterpart (the
//! TypeScript model outlines KerML separately); regenerate it with `UPDATE_GOLDEN=1 cargo test`.

use std::path::{Path, PathBuf};
use sysml_core::model::ElementTree;
use sysml_core::parser::{parse_with, Dialect};

fn golden_dir() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("tests/golden")
}

#[test]
fn golden_element_trees() {
    let mut inputs: Vec<PathBuf> = std::fs::read_dir(golden_dir())
        .unwrap()
        .flatten()
        .map(|e| e.path())
        .filter(|p| {
            matches!(
                p.extension().and_then(|e| e.to_str()),
                Some("sysml" | "kerml")
            )
        })
        .collect();
    inputs.sort();
    assert!(inputs.len() >= 8, "golden inputs missing");
    let update = std::env::var_os("UPDATE_GOLDEN").is_some();
    for input in inputs {
        let src = std::fs::read_to_string(&input).unwrap();
        let ext = input.extension().and_then(|e| e.to_str()).unwrap();
        let parsed = parse_with(&src, Dialect::from_extension(ext));
        assert!(parsed.is_clean(), "{} has errors", input.display());
        let actual = ElementTree::build(&parsed.cst).to_golden_json();
        let golden = input.with_extension("json");
        if update && ext == "kerml" {
            std::fs::write(&golden, &actual).unwrap();
        }
        let expected = std::fs::read_to_string(&golden).unwrap();
        assert_eq!(
            actual,
            expected,
            "element tree differs for {}",
            input.display()
        );
    }
}
