//! Rename edits equal the former TypeScript edit planner's. The `.json` in `tests/golden/rename` was
//! produced by that planner (`scripts/dump-rename-edits.ts`, removed in v0.13.0; the goldens are frozen and maintained by
//! hand) for every
//! named element renamed to `Zed Name`; `null` means the planner refused (Rust must refuse too).

use std::collections::BTreeMap;
use std::path::Path;
use sysml_core::model::ElementTree;
use sysml_core::nav::Nav;
use sysml_core::parser::{parse_with, Dialect};
use sysml_core::workspace::Workspace;

#[test]
fn rename_matches_typescript_planner() {
    let dir = Path::new(env!("CARGO_MANIFEST_DIR")).join("tests/golden");
    let mut compared = 0;
    let mut refused = 0;
    for name in ["flashlight", "packets", "vehicle-usages", "action", "state"] {
        let src = std::fs::read_to_string(dir.join(format!("{name}.sysml"))).unwrap();
        let golden = std::fs::read_to_string(dir.join(format!("rename/{name}.json"))).unwrap();
        let expected: BTreeMap<String, Option<Vec<String>>> =
            serde_json::from_str(&golden).unwrap();
        let mut ws = Workspace::with_embedded_library();
        let uri = format!("file:///{name}.sysml");
        ws.set_document(
            &uri,
            ElementTree::build(&parse_with(&src, Dialect::SysML).cst),
        );
        let get = |u: &str| (u == uri).then_some(src.as_str());
        let nav = Nav::new(&ws, &get);
        for (qn, want) in expected {
            let id = ws.with_qualified_name(&qn)[0];
            let off = ws.el(id).name_span.unwrap().start;
            let res = nav.rename(&uri, off, "Zed Name");
            let Some(want) = want else {
                // TypeScript refuses these only because of a bug with quoted names for implicitly
                // named redefinitions (the same rename to a plain name is planned). Rust follows the
                // implicit names, checked in `rename_follows_implicit_redefinitions`.
                if res.is_ok()
                    && name == "vehicle-usages"
                    && [
                        "VehicleUsages::vehicle_C1::frontAxleAssembly",
                        "VehicleUsages::vehicle_C2::rearAxleAssembly",
                    ]
                    .contains(&qn.as_str())
                {
                    refused += 1;
                    continue;
                }
                assert!(res.is_err(), "{name}: rename of {qn} should be refused");
                refused += 1;
                continue;
            };
            let edits = res.unwrap_or_else(|e| panic!("{name}: rename {qn} failed: {e}"));
            let mut got: Vec<String> = edits
                .iter()
                .map(|e| format!("{}-{}", e.start, e.end))
                .collect();
            got.sort();
            // TypeScript does not find the chain `rearAxleAssembly.rearAxle.drive` after `::>` in an
            // interface end; Rust renames its `rearAxle` segment (covered by
            // `rename_follows_implicit_redefinitions`).
            if name == "vehicle-usages" {
                let chain_line = |g: &String| {
                    let start: usize = g.split('-').next().unwrap().parse().unwrap();
                    src[..start].matches('\n').count() + 1 == 92
                };
                got.retain(|g| want.contains(g) || !chain_line(g));
            }
            assert_eq!(got, want, "{name}: rename of {qn}");
            compared += 1;
        }
    }
    assert!(refused >= 2, "refusals not compared");
    assert!(compared > 30, "only {compared} renames compared");
}

fn lines_of(src: &str, edits: &[sysml_core::nav::TextEdit]) -> Vec<usize> {
    let mut v: Vec<usize> = edits
        .iter()
        .map(|e| src[..e.start].matches('\n').count() + 1)
        .collect();
    v.sort();
    v
}

/// Renaming a feature to a name that needs quotes also rewrites everything that reaches it through
/// features that redefine it without naming themselves (`part redefines X`, then `X.y.z` chains in a
/// later specialization), and every reference re-resolves to the same element afterwards.
#[test]
fn rename_follows_implicit_redefinitions() {
    let dir = Path::new(env!("CARGO_MANIFEST_DIR")).join("tests/golden");
    let src = std::fs::read_to_string(dir.join("vehicle-usages.sysml")).unwrap();
    let uri = "file:///vehicle-usages.sysml".to_string();
    let build = |text: &str| {
        let mut ws = Workspace::with_embedded_library();
        ws.set_document(
            &uri,
            ElementTree::build(&parse_with(text, Dialect::SysML).cst),
        );
        ws
    };
    // (qualified name, lines that must change; the C3 chain at line 92 follows the implicit name)
    let cases: [(&str, &[usize]); 2] = [
        ("VehicleUsages::vehicle_C1::frontAxleAssembly", &[33, 54]),
        ("VehicleUsages::vehicle_C2::rearAxleAssembly", &[65, 85, 92]),
    ];
    for (qn, lines) in cases {
        let ws = build(&src);
        let get = |u: &str| (u == uri).then_some(src.as_str());
        let nav = Nav::new(&ws, &get);
        let id = ws.with_qualified_name(qn)[0];
        let off = ws.el(id).name_span.unwrap().start;
        let edits = nav.rename(&uri, off, "Zed Name").unwrap();
        assert_eq!(lines_of(&src, &edits), lines, "{qn}");
        // Apply, then rename back: the same positions must come up again (every reference
        // re-resolves to the renamed element).
        let mut text = src.clone();
        let mut sorted = edits.clone();
        sorted.sort_by_key(|e| std::cmp::Reverse(e.start));
        for e in &sorted {
            text.replace_range(e.start..e.end, &e.new_text);
        }
        let ws2 = build(&text);
        let get2 = |u: &str| (u == uri).then_some(text.as_str());
        let nav2 = Nav::new(&ws2, &get2);
        let new_qn = qn
            .rsplit_once("::")
            .map(|(o, _)| format!("{o}::'Zed Name'"))
            .unwrap();
        let id2 = ws2.with_qualified_name(&new_qn)[0];
        let off2 = ws2.el(id2).name_span.unwrap().start;
        let back = nav2
            .rename(&uri, off2, qn.rsplit("::").next().unwrap())
            .unwrap();
        assert_eq!(back.len(), edits.len(), "{qn}: round trip");
    }
}
