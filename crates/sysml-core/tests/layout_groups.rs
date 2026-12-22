//! Layout groups in the diagram file (add-layout-groups D210 to D212): an older reader keeps them,
//! a removed node and a model delete take the node out of its group, a rename leaves them alone,
//! and `sysml_diagram_check` warns about groups the layout cannot use.

use serde_json::{json, Value};
use sysml_core::apply::{run_ops, Applied, Op};
use sysml_core::diagram;
use sysml_core::edit::SourceFile;
use sysml_core::ids::Sidecar;

fn op(tool: &str, args: Value) -> Op {
    Op {
        tool: tool.into(),
        args,
    }
}

const MODEL: &str = "package P { part def A; part def B; part def C; part def D; }\n";

fn run(diagrams: Vec<(String, String)>, ops: &[Op]) -> Applied {
    let own = vec![SourceFile {
        uri: "file:///w/m.sysml".into(),
        file: "m.sysml".into(),
        text: MODEL.into(),
    }];
    run_ops(
        "file:///w/",
        own,
        vec![],
        diagrams,
        &Sidecar::default(),
        ops,
        true,
    )
    .unwrap_or_else(|f| panic!("op {}: {}", f.index, f.error))
}

fn file(a: &Applied) -> Value {
    let t = &a
        .files
        .iter()
        .find(|(u, _)| u.ends_with("d.sysmld"))
        .expect("diagram")
        .1;
    serde_json::from_str(t).unwrap()
}

/// A diagram of the four definitions with `groups` set by hand.
fn with_groups(groups: Value) -> (String, String) {
    let a = run(
        vec![],
        &[op(
            "sysml_create_diagram",
            json!({"root": "P", "kind": "general", "path": "d.sysmld", "elements": ["P::A", "P::B", "P::C", "P::D"]}),
        )],
    );
    let mut d = file(&a);
    let id = |q: &str| {
        d["nodes"]
            .as_array()
            .unwrap()
            .iter()
            .find(|n| n["ref"] == q)
            .unwrap()["id"]
            .clone()
    };
    let (ia, ib, ic, id_) = (id("P::A"), id("P::B"), id("P::C"), id("P::D"));
    let text = groups
        .to_string()
        .replace("\"A\"", &ia.to_string())
        .replace("\"B\"", &ib.to_string())
        .replace("\"C\"", &ic.to_string())
        .replace("\"D\"", &id_.to_string());
    d["groups"] = serde_json::from_str(&text).unwrap();
    d["style"] = json!({"layoutStrategy": "hub"});
    (
        "file:///w/d.sysmld".into(),
        serde_json::to_string_pretty(&d).unwrap(),
    )
}

fn members(d: &Value) -> Vec<Vec<String>> {
    d["groups"]
        .as_array()
        .map(|g| {
            g.iter()
                .map(|g| {
                    g["members"]
                        .as_array()
                        .unwrap()
                        .iter()
                        .map(|m| m.as_str().unwrap().to_string())
                        .collect()
                })
                .collect()
        })
        .unwrap_or_default()
}

fn two_groups() -> Value {
    json!([{"id": "g1", "title": "Left", "members": ["A", "g2"], "layout": {"algorithm": "columns"}}, {"id": "g2", "members": ["B", "C"]}])
}

#[test]
fn groups_and_strategy_are_kept_by_a_reader_that_rewrites_the_file() {
    let (_, text) = with_groups(two_groups());
    let v1: Value = serde_json::from_str(&text).unwrap();
    // Version 1: the canonical writer keeps both keys, groups in their fixed key order.
    let out = sysml_core::edit::serialize_v1(&v1);
    let back: Value = serde_json::from_str(&out).unwrap();
    assert_eq!(back["groups"], v1["groups"]);
    assert_eq!(back["style"]["layoutStrategy"], "hub");
    assert!(out.find("\"id\": \"g1\"").unwrap() < out.find("\"title\"").unwrap());
    assert!(out.find("\"title\"").unwrap() < out.find("\"members\"").unwrap());
    // Version 2: the typed structs keep them as extra keys.
    let v2 = json!({"version": 2, "kind": "general", "root": {"hint": "P"}, "sources": [], "nodes": [], "edges": [],
        "groups": [{"id": "g1", "members": ["n1"], "hull": "dashed"}], "style": {"layoutStrategy": "tree"}});
    let diagram::Versioned::V2(d) = diagram::read(&v2.to_string()).unwrap() else {
        panic!("v2")
    };
    let written: Value = serde_json::from_str(&diagram::write(&d)).unwrap();
    assert_eq!(written["groups"], v2["groups"]);
    assert_eq!(written["style"], v2["style"]);
}

#[test]
fn removing_a_node_takes_it_out_of_its_group_and_an_empty_group_goes() {
    let d = with_groups(two_groups());
    let id = |a: &Applied, q: &str| {
        file(a)["nodes"]
            .as_array()
            .unwrap()
            .iter()
            .find(|n| n["ref"] == q)
            .unwrap()["id"]
            .as_str()
            .unwrap()
            .to_string()
    };
    let a = run(
        vec![d.clone()],
        &[op(
            "sysml_remove_from_diagram",
            json!({"path": "d.sysmld", "ids": ["P::B"]}),
        )],
    );
    let g = members(&file(&a));
    assert_eq!(g[1].len(), 1, "{g:?}");
    let a = run(
        vec![d],
        &[op(
            "sysml_remove_from_diagram",
            json!({"path": "d.sysmld", "ids": ["P::B", "P::C"]}),
        )],
    );
    let f = file(&a);
    // g2 is empty and leaves g1, which keeps A.
    assert_eq!(f["groups"].as_array().unwrap().len(), 1, "{f}");
    assert_eq!(f["groups"][0]["id"], "g1");
    assert_eq!(f["groups"][0]["members"].as_array().unwrap().len(), 1);
    assert!(f["groups"][0]["members"][0].as_str().unwrap() == id(&a, "P::A"));
}

#[test]
fn a_rename_changes_nothing_in_the_groups() {
    let d = with_groups(two_groups());
    let before: Value = serde_json::from_str(&d.1).unwrap();
    let a = run(
        vec![d],
        &[op(
            "sysml_rename_element",
            json!({"element": "P::B", "newName": "Bee"}),
        )],
    );
    assert_eq!(file(&a)["groups"], before["groups"]);
}

#[test]
fn the_check_warns_about_groups_it_cannot_use() {
    let d = with_groups(json!([
        {"id": "g1", "members": ["A", "B"]},
        {"id": "g2", "members": ["B", "C"]},
        {"id": "g3", "members": ["g4"]}, {"id": "g4", "members": ["g3"]},
        {"id": "g5", "members": ["D", "zz"], "layout": {"algorithm": "force"}}
    ]));
    let a = run(
        vec![d],
        &[op("sysml_diagram_check", json!({"paths": ["d.sysmld"]}))],
    );
    let out: Value = serde_json::from_str(&a.results[0].output.to_string()).unwrap();
    let all = out.to_string();
    for code in [
        "group-overlap",
        "group-cycle",
        "group-unknown-member",
        "group-invalid",
    ] {
        assert!(all.contains(code), "{code} missing in {all}");
    }
}
