//! #670: AV-1, CV-1 and SV-5a are filled from a run3-style model, a standard-library tag such as
//! `#derivation` is not a gap, and plan and generate report the same gaps.

use serde_json::json;
use sysml_core::edit::{Project, SourceFile};
use sysml_core::ids::Sidecar;
use sysml_core::tools::{call, ToolContext};

fn project() -> Project {
    let files = [
        (
            "file:///ws/DoDAF.sysml",
            "DoDAF.sysml",
            include_str!("../../../resources/dodaf/DoDAF.sysml"),
        ),
        (
            "file:///ws/model.sysml",
            "model.sysml",
            include_str!("../../../test/fixtures/run3/model.sysml"),
        ),
    ]
    .map(|(uri, file, text)| SourceFile {
        uri: uri.into(),
        file: file.into(),
        text: text.into(),
    });
    Project::new(&files, &Sidecar::default())
}

#[test]
fn tables_are_filled_and_plan_matches_generate() {
    let p = project();
    let ctx = ToolContext {
        project: &p,
        trusted: true,
    };
    let g = call(
        &ctx,
        "sysml_dodaf_generate",
        &json!({"root": "EmergencyDispatch"}),
    );
    assert!(!g.result.is_error, "{}", g.result.text);
    let gv: serde_json::Value = serde_json::from_str(&g.result.text).unwrap();
    let doc = &g
        .plan
        .as_ref()
        .unwrap()
        .new_files
        .iter()
        .find(|f| f.uri.ends_with(".md"))
        .unwrap()
        .text;
    eprintln!("{gv}");
    assert!(doc.contains("| Purpose | Describe how 911 calls"), "{doc}");
    assert!(doc.contains("| Scope | One public safety"), "{doc}");
    assert!(doc.contains("| Date modified | 2026-12-14"), "{doc}");
    assert!(
        doc.contains("Every 911 call is answered and recorded"),
        "{doc}"
    );
    let sv5a = doc.split("## SV-5a").nth(1).unwrap();
    let sv5a = sv5a.split("\n## ").next().unwrap();
    assert!(
        sv5a.lines().filter(|l| l.starts_with("| ")).count() > 2,
        "{sv5a}"
    );
    let s = gv.to_string();
    assert!(!s.contains("Unresolved metadata tag"), "{s}");
    assert!(!s.contains("no @ArchitectureDescription"), "{s}");
    let pl = call(
        &ctx,
        "sysml_dodaf_generate",
        &json!({"root": "EmergencyDispatch", "plan": true}),
    );
    let pv: serde_json::Value = serde_json::from_str(&pl.result.text).unwrap();
    // Plan and generate differ only by the images a headless run cannot draw.
    let real = |v: &serde_json::Value| -> Vec<serde_json::Value> {
        v["gaps"]
            .as_array()
            .unwrap()
            .iter()
            .filter(|g| {
                !g["message"]
                    .as_str()
                    .unwrap()
                    .contains("image not exported")
            })
            .cloned()
            .collect()
    };
    assert_eq!(real(&pv), real(&gv), "plan {pv}\ngenerate {gv}");
}

/// The model dump a client resolves through: metadata tags (`#derivation`, `@Vision { }`) are in
/// the `resolved` table of the element that writes them (members of a package: of the member).
#[test]
fn model_dump_resolves_metadata_tags() {
    use sysml_core::engine::Engine;
    use sysml_core::workspace::Workspace;
    let mut e = Engine::new(Workspace::with_embedded_library());
    e.set_text(
        "DoDAF.sysml",
        include_str!("../../../resources/dodaf/DoDAF.sysml").into(),
    );
    e.set_text(
        "model.sysml",
        include_str!("../../../test/fixtures/run3/model.sysml").into(),
    );
    let v = sysml_core::model_api::documents(&e, &|k| format!("file:///ws/{k}"), None, false);
    let doc = v["documents"]
        .as_array()
        .unwrap()
        .iter()
        .find(|d| d["uri"] == "file:///ws/model.sysml")
        .unwrap();
    let els = doc["elements"].as_array().unwrap();
    let has = |kind: &str, tag: &str| {
        els.iter()
            .any(|x| x["kind"] == kind && x["resolved"].get(tag).is_some())
    };
    assert!(has("metadata", "ArchitectureDescription"));
    assert!(has("metadata", "Vision"));
    let tagged = |tag: &str| {
        els.iter()
            .any(|x| x["kind"] != "metadata" && x["resolved"].get(tag).is_some())
    };
    assert!(tagged("Capability"));
    assert!(tagged("derivation"), "a standard-library tag resolves");
}
