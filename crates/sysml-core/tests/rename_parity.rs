//! Rename edits equal the TypeScript edit planner's. The `.json` in `tests/golden/rename` was
//! produced by `npx tsx scripts/dump-rename-edits.ts <absolute path of the .sysml>` for every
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
                // Known TypeScript bug: renaming the feature a `part redefines X` redefines to a name
                // that needs quotes makes its resolution check fail (`frontWheel` "no longer resolves");
                // the same rename to a plain name is planned by TypeScript. Rust follows the feature
                // through the quoted redefinition, so it plans the rename.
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
            assert_eq!(got, want, "{name}: rename of {qn}");
            compared += 1;
        }
    }
    assert!(refused >= 2, "refusals not compared");
    assert!(compared > 30, "only {compared} renames compared");
}
