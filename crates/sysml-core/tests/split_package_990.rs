//! Lines to an element of a package declared in several files (#990). The cases are in
//! `test/shared/split-package-cases.json`; the TypeScript side runs them in
//! `src/diagram/agent/split-package.test.ts`.

use serde_json::{json, Value};
use sysml_core::apply::{run_ops, Op};
use sysml_core::edit::SourceFile;
use sysml_core::ids::Sidecar;

fn cases() -> Value {
    let p = concat!(
        env!("CARGO_MANIFEST_DIR"),
        "/../../test/shared/split-package-cases.json"
    );
    serde_json::from_str(&std::fs::read_to_string(p).unwrap()).unwrap()
}

fn run(case: &Value, extra: Vec<Op>) -> Vec<Value> {
    let files = case["files"]
        .as_object()
        .unwrap()
        .iter()
        .map(|(f, t)| SourceFile {
            uri: format!("file:///w/{f}"),
            file: f.clone(),
            text: t.as_str().unwrap().into(),
        })
        .collect();
    let mut ops = vec![Op {
        tool: "sysml_create_diagram".into(),
        args: json!({"root": case["root"], "kind": case["kind"].as_str().unwrap_or("general"), "path": "d.sysmld", "elements": case["elements"]}),
    }];
    ops.extend(extra);
    let a = run_ops(
        "file:///w/",
        files,
        vec![],
        vec![],
        &Sidecar::default(),
        &ops,
        true,
    )
    .unwrap_or_else(|f| panic!("{}", f.error));
    a.results
        .iter()
        .map(|r| serde_json::from_str(&r.output.to_string()).unwrap())
        .collect()
}

#[test]
fn every_line_to_a_split_package_is_drawn() {
    for case in cases()["cases"].as_array().unwrap() {
        let related: Vec<(String, u64)> = case["related"]
            .as_object()
            .map(|m| {
                m.iter()
                    .map(|(k, v)| (k.clone(), v.as_u64().unwrap()))
                    .collect()
            })
            .unwrap_or_default();
        let extra: Vec<Op> = related
            .iter()
            .map(|(q, _)| Op {
                tool: "sysml_related_elements".into(),
                args: json!({"qualifiedName": q}),
            })
            .collect();
        let adds = case["add"].as_array().cloned().unwrap_or_default();
        let extra: Vec<Op> = adds
            .iter()
            .map(|q| Op {
                tool: "sysml_add_to_diagram".into(),
                args: json!({"path": "d.sysmld", "elements": [q]}),
            })
            .chain(extra)
            .collect();
        let out = run(case, extra);
        let c = &out[0];
        for ((q, n), r) in related.iter().zip(&out[1 + adds.len()..]) {
            assert_eq!(
                r["referencedBy"].as_array().unwrap().len() as u64,
                *n,
                "{q}: {r}"
            );
        }
        let name = case["name"].as_str().unwrap();
        let last = &out[adds.len()];
        assert_eq!(
            last["diagram"]["edgeCount"], case["edges"],
            "{name}: {last}"
        );
        let reasons: serde_json::Map<String, Value> = c["notPlaced"]
            .as_array()
            .into_iter()
            .flatten()
            .map(|x| (x["element"].as_str().unwrap().into(), x["reason"].clone()))
            .collect();
        let want = case.get("notPlaced").cloned().unwrap_or(json!({}));
        assert_eq!(Value::Object(reasons), want, "{name}");
    }
}
