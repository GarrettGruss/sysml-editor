//! Action flows whose steps are performed by parts inside the root action (#1009). The table of cases is
//! `test/fixtures/lanes-inside-root-1009.json`; the same table runs on the TypeScript side in
//! `src/diagram/agent/lanes-inside-root.test.ts`.

use serde_json::{json, Value};
use sysml_core::apply::{run_ops, Op};
use sysml_core::edit::SourceFile;
use sysml_core::ids::Sidecar;

const CASES: &str = include_str!("../../../test/fixtures/lanes-inside-root-1009.json");

/// The key a node goes by: its qualified name, else its kind (start, done).
fn key(n: &Value) -> String {
    let e = &n["element"];
    e["qualifiedName"]
        .as_str()
        .or_else(|| e["kind"].as_str())
        .unwrap()
        .to_string()
}

#[test]
fn the_table_of_cases() {
    let cases: Vec<Value> = serde_json::from_str(CASES).unwrap();
    assert!(cases.len() >= 8);
    for c in cases {
        let name = c["name"].as_str().unwrap();
        let files = vec![SourceFile {
            uri: "file:///w/m.sysml".into(),
            file: "m.sysml".into(),
            text: c["model"].as_str().unwrap().into(),
        }];
        let mut args = json!({"root": c["root"], "kind": "actionFlow", "path": "d.sysmld"});
        if c.get("elements").is_some() {
            args["elements"] = c["elements"].clone();
        }
        let mut ops = vec![Op {
            tool: "sysml_create_diagram".into(),
            args,
        }];
        // Calls made after the create (a removal and an add of the same steps), as [tool, args] pairs.
        for t in c["then"].as_array().into_iter().flatten() {
            ops.push(Op {
                tool: t[0].as_str().unwrap().into(),
                args: t[1].clone(),
            });
        }
        ops.push(Op {
            tool: "sysml_read_diagram".into(),
            args: json!({"path": "d.sysmld"}),
        });
        let r = run_ops(
            "file:///w/",
            files,
            vec![],
            vec![],
            &Sidecar::default(),
            &ops,
            true,
        )
        .unwrap_or_else(|f| panic!("{name}: {}", f.error));
        let made: Value = serde_json::from_str(&r.results[0].output.to_string()).unwrap();
        let read: Value =
            serde_json::from_str(&r.results[ops.len() - 1].output.to_string()).unwrap();
        let nodes = read["nodes"].as_array().unwrap();
        let by_id = |id: &str| nodes.iter().find(|n| n["id"] == id).unwrap();
        let mut got_nodes: Vec<String> = nodes
            .iter()
            .map(|n| {
                let parent = n["parent"].as_str().map(|p| key(by_id(p)));
                format!("{} < {}", key(n), parent.as_deref().unwrap_or("-"))
            })
            .collect();
        got_nodes.sort();
        let mut got_edges: Vec<String> = read["edges"]
            .as_array()
            .unwrap()
            .iter()
            .map(|e| {
                format!(
                    "{} > {} {}",
                    key(by_id(e["source"].as_str().unwrap())),
                    key(by_id(e["target"].as_str().unwrap())),
                    e["behavior"]["type"].as_str().unwrap_or("?")
                )
            })
            .collect();
        got_edges.sort();
        let got_lanes: Vec<Value> = read["lanes"]
            .as_array()
            .cloned()
            .unwrap_or_default()
            .iter()
            .map(|l| {
                let mut a: Vec<String> = l["actions"]
                    .as_array()
                    .unwrap()
                    .iter()
                    .map(|i| key(by_id(i.as_str().unwrap())))
                    .collect();
                a.sort();
                json!({"performer": l["performer"], "actions": a})
            })
            .collect();
        let x = &c["expect"];
        assert_eq!(json!(got_nodes), x["nodes"], "{name}: nodes");
        assert_eq!(json!(got_edges), x["edges"], "{name}: edges");
        assert_eq!(json!(got_lanes), x["lanes"], "{name}: lanes");
        let n = |k: &str| made[k].as_array().map_or(0, Vec::len);
        assert_eq!(json!(n("linesNotDrawn")), x["linesNotDrawn"], "{name}");
        assert_eq!(json!(n("notPlaced")), x["notPlaced"], "{name}");
    }
}
