//! The table of cases that src/diagram/glob-cases.test.ts runs too: the same globs on both sides (#1015).
use sysml_core::glob::spec_match;

#[test]
fn glob_cases_match_the_shared_table() {
    let text = std::fs::read_to_string(concat!(
        env!("CARGO_MANIFEST_DIR"),
        "/../../test/fixtures/glob-cases.json"
    ))
    .unwrap();
    let cases: serde_json::Value = serde_json::from_str(&text).unwrap();
    for c in cases.as_array().unwrap() {
        let (p, path, want) = (
            c["pattern"].as_str().unwrap(),
            c["path"].as_str().unwrap(),
            c["match"].as_bool().unwrap(),
        );
        assert_eq!(spec_match(p, path), want, "{p} ~ {path}");
    }
}
