//! Diagram tool gaps found by the SysON parity acceptance run (#857).

use serde_json::{json, Value};
use sysml_core::apply::{run_ops, Op};
use sysml_core::edit::SourceFile;
use sysml_core::ids::Sidecar;

const MODEL: &str = "package P { port def RadioPort; part def Console { port radio : RadioPort; } part def Centre { part console : Console; } part def Unit { port radio : RadioPort; } part def Sys { part centre : Centre; part responder : Unit; interface centre.console.radio to responder.radio; } }\n";

fn op(tool: &str, args: Value) -> Op {
    Op {
        tool: tool.into(),
        args,
    }
}

fn diagram(files: Vec<SourceFile>, ops: &[Op]) -> Value {
    let a = run_ops(
        "file:///w/",
        files,
        vec![],
        vec![],
        &Sidecar::default(),
        ops,
        true,
    )
    .unwrap_or_else(|f| panic!("op {}: {}", f.index, f.error));
    let text = &a
        .files
        .iter()
        .find(|(u, _)| u.ends_with("d.sysmld"))
        .expect("diagram")
        .1;
    serde_json::from_str(text).unwrap_or_else(|e| panic!("{e}: {text}"))
}

fn model(text: &str) -> Vec<SourceFile> {
    vec![SourceFile {
        uri: "file:///w/m.sysml".into(),
        file: "m.sysml".into(),
        text: text.into(),
    }]
}

fn node<'a>(v: &'a Value, q: &str) -> &'a Value {
    v["nodes"]
        .as_array()
        .and_then(|n| n.iter().find(|n| n["ref"] == q))
        .unwrap_or_else(|| panic!("{q} not in {v}"))
}

#[test]
fn interface_joins_the_ports_and_the_console_sits_in_the_centre() {
    let v = diagram(
        model(MODEL),
        &[
            op(
                "sysml_create_diagram",
                json!({"root": "P::Sys", "kind": "interconnection", "path": "d.sysmld"}),
            ),
            op(
                "sysml_add_to_diagram",
                json!({"path": "d.sysmld", "elements": ["P::Centre::console"]}),
            ),
            op(
                "sysml_add_to_diagram",
                json!({"path": "d.sysmld", "elements": ["P::Console::radio", "P::Unit::radio"]}),
            ),
        ],
    );
    let centre = node(&v, "P::Sys::centre")["id"].clone();
    assert_eq!(node(&v, "P::Centre::console")["parent"], centre, "{v}");
    let e = v["edges"]
        .as_array()
        .and_then(|e| e.iter().find(|e| e["locator"]["kind"] == "interface"))
        .unwrap_or_else(|| panic!("no interface line in {v}"));
    assert_eq!(e["source"], node(&v, "P::Console::radio")["id"], "{v}");
    assert_eq!(e["target"], node(&v, "P::Unit::radio")["id"], "{v}");
}

#[test]
fn create_with_elements_places_nested_elements() {
    let v = diagram(
        model(MODEL),
        &[op(
            "sysml_create_diagram",
            json!({"root": "P::Sys", "kind": "interconnection", "path": "d.sysmld", "elements": ["P::Sys::centre", "P::Sys::responder", "P::Centre::console"]}),
        )],
    );
    assert_eq!(v["nodes"].as_array().map(Vec::len), Some(4), "{v}");
}

#[test]
fn sources_follow_the_file_the_elements_are_in() {
    let files = vec![SourceFile {
        uri: "file:///w/new.sysml".into(),
        file: "new.sysml".into(),
        text: "package P { part def A; }\n".into(),
    }];
    let d = "{\"version\":1,\"kind\":\"general\",\"root\":\"P::A\",\"sources\":[\"old.sysml\"],\"nodes\":[{\"id\":\"n1\",\"ref\":\"P::A\"}],\"edges\":[]}";
    let a = run_ops(
        "file:///w/",
        files,
        vec![],
        vec![("file:///w/d.sysmld".to_string(), d.to_string())],
        &Sidecar::default(),
        &[op("sysml_read_diagram", json!({"path": "d.sysmld"}))],
        true,
    )
    .unwrap_or_else(|f| panic!("op {}: {}", f.index, f.error));
    let r = a.results[0].output.to_string();
    assert!(r.contains("new.sysml") && !r.contains("old.sysml"), "{r}");
}

#[test]
fn a_part_is_not_guessed_into_one_of_several_usages_typed_by_its_definition() {
    let m = "package P { part def Console; part def Centre { part console : Console; } part def Sys { part a : Centre; part b : Centre; } }\n";
    let v = diagram(
        model(m),
        &[
            op(
                "sysml_create_diagram",
                json!({"root": "P::Sys", "kind": "interconnection", "path": "d.sysmld"}),
            ),
            op(
                "sysml_add_to_diagram",
                json!({"path": "d.sysmld", "elements": ["P::Centre::console"]}),
            ),
        ],
    );
    assert!(
        node(&v, "P::Centre::console").get("parent").is_none(),
        "{v}"
    );
}

/// The `association` lines of `P::Report` as `(source, target)`, with the given extra nodes on the diagram.
fn use_case_lines(body: &str, extra: &str) -> Vec<(String, String)> {
    let files = vec![SourceFile {
        uri: "file:///w/m.sysml".into(),
        file: "m.sysml".into(),
        text: format!("package P {{ part def Sys; use case def Report {{ {body} }} }}\n"),
    }];
    let d = format!("{{\"version\":1,\"kind\":\"general\",\"root\":\"P::Report\",\"sources\":[\"m.sysml\"],\"nodes\":[{{\"id\":\"n1\",\"ref\":\"P::Report\"}},{{\"id\":\"n2\",\"ref\":\"P::Sys\"}}{extra}],\"edges\":[]}}");
    let a = run_ops(
        "file:///w/",
        files,
        vec![],
        vec![("file:///w/d.sysmld".to_string(), d)],
        &Sidecar::default(),
        &[op("sysml_read_diagram", json!({"path": "d.sysmld"}))],
        true,
    )
    .unwrap_or_else(|f| panic!("op {}: {}", f.index, f.error));
    let out = &a.results[0].output;
    out["edges"]
        .as_array()
        .unwrap_or_else(|| panic!("{out}"))
        .iter()
        .filter(|e| e["relationship"] == "association")
        .map(|e| {
            let s = |k: &str| e[k].as_str().unwrap_or_default().to_string();
            (s("source"), s("target"))
        })
        .collect()
}

#[test]
fn a_use_case_subject_that_is_not_a_node_joins_the_use_case_to_its_type() {
    let lines = use_case_lines("subject s : Sys;", "");
    assert_eq!(lines, [("n1".to_string(), "n2".to_string())]);
}

#[test]
fn a_use_case_subject_drawn_as_a_node_has_one_line() {
    let lines = use_case_lines(
        "subject s : Sys;",
        ",{\"id\":\"n3\",\"ref\":\"P::Report::s\"}",
    );
    assert_eq!(lines, [("n1".to_string(), "n3".to_string())]);
}
