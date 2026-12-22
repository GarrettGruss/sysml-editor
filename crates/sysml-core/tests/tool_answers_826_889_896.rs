//! Diagram and element tool answers: nested placement (#826), short names and ports (#889),
//! guards, variation marks, unmeasured crossings, one include line and the variant refusal (#896).

use serde_json::{json, Value};
use sysml_core::apply::{run_ops, Applied, Op};
use sysml_core::edit::SourceFile;
use sysml_core::ids::Sidecar;

fn op(tool: &str, args: Value) -> Op {
    Op {
        tool: tool.into(),
        args,
    }
}

fn model(text: &str) -> Vec<SourceFile> {
    vec![SourceFile {
        uri: "file:///w/m.sysml".into(),
        file: "m.sysml".into(),
        text: text.into(),
    }]
}

fn run(text: &str, ops: &[Op]) -> Result<Applied, String> {
    run_ops(
        "file:///w/",
        model(text),
        vec![],
        vec![],
        &Sidecar::default(),
        ops,
        true,
    )
    .map_err(|f| f.error)
}

fn diagram(a: &Applied) -> Value {
    let text = &a
        .files
        .iter()
        .find(|(u, _)| u.ends_with("d.sysmld"))
        .expect("diagram")
        .1;
    serde_json::from_str(text).unwrap()
}

fn node<'a>(v: &'a Value, q: &str) -> &'a Value {
    v["nodes"]
        .as_array()
        .and_then(|n| n.iter().find(|n| n["ref"] == q))
        .unwrap_or_else(|| panic!("{q} not in {v}"))
}

fn last_output(a: &Applied) -> Value {
    serde_json::from_str(&a.results.last().unwrap().output.to_string()).unwrap()
}

fn create(root: &str, kind: &str, elements: Value) -> Op {
    op(
        "sysml_create_diagram",
        json!({"root": root, "kind": kind, "path": "d.sysmld", "elements": elements}),
    )
}

#[test]
fn listed_nested_elements_go_inside_their_nearest_shown_owner() {
    let m = "package P { part def Sys { part b { part c; } part d; } }\n";
    let a = run(
        m,
        &[create(
            "P",
            "general",
            json!(["P::Sys::b::c", "P::Sys::b", "P::Sys", "P::Sys::d"]),
        )],
    )
    .unwrap();
    let v = diagram(&a);
    let id = |q: &str| node(&v, q)["id"].clone();
    assert_eq!(node(&v, "P::Sys")["parent"], id("P"), "{v}");
    assert_eq!(node(&v, "P::Sys::b")["parent"], id("P::Sys"), "{v}");
    assert_eq!(node(&v, "P::Sys::b::c")["parent"], id("P::Sys::b"), "{v}");
    assert_eq!(node(&v, "P::Sys::d")["parent"], id("P::Sys"), "{v}");
}

#[test]
fn a_short_name_is_refused_with_the_full_names() {
    let m = "package P { part def Sys { part unit { port radio; } } }\n";
    let e = run(
        m,
        &[
            create("P", "general", json!(["P::Sys"])),
            op(
                "sysml_add_to_diagram",
                json!({"path": "d.sysmld", "elements": ["unit.radio"]}),
            ),
        ],
    )
    .unwrap_err();
    assert!(e.contains("start at the root package"), "{e}");
    assert!(e.contains("P::Sys::unit::radio"), "{e}");
}

#[test]
fn a_nested_port_is_placed_on_its_owner_which_is_added() {
    let m = "package P { part def Console { port radio; } }\n";
    for kind in ["general", "interconnection"] {
        let root = if kind == "general" { "P" } else { "P::Console" };
        let a = run(
            m,
            &[
                create(root, kind, json!([])),
                op(
                    "sysml_add_to_diagram",
                    json!({"path": "d.sysmld", "elements": ["P::Console::radio"]}),
                ),
            ],
        )
        .unwrap();
        let v = diagram(&a);
        let owner = node(&v, "P::Console")["id"].clone();
        assert_eq!(node(&v, "P::Console::radio")["parent"], owner, "{kind} {v}");
    }
}

#[test]
fn get_element_shows_guards_and_variation_marks() {
    let m = "package P { action def A { action a; action b; first a if x > 0 then b; } part def Unit; variation part def UnitKind :> Unit { variant part amb; } }\n";
    let a = run(
        m,
        &[
            op("sysml_get_element", json!({"qualifiedName": "P::A"})),
            op("sysml_get_element", json!({"qualifiedName": "P::UnitKind"})),
        ],
    )
    .unwrap();
    let all = a.results[0].output.to_string();
    assert!(all.contains("x > 0"), "{all}");
    let k = a.results[1].output.to_string();
    assert!(
        k.contains("\"variation\":true") || k.contains("\"variation\": true"),
        "{k}"
    );
    assert!(
        k.contains("\"variant\":true") || k.contains("\"variant\": true"),
        "{k}"
    );
}

#[test]
fn a_closed_diagram_without_routes_says_crossings_are_not_measured() {
    let m = "package P { part def A; part def B :> A; }\n";
    let a = run(
        m,
        &[
            create("P", "general", json!(["P::A", "P::B"])),
            op("sysml_read_diagram", json!({"path": "d.sysmld"})),
            op("sysml_diagram_check", json!({"paths": ["d.sysmld"]})),
        ],
    )
    .unwrap();
    let r: Value = serde_json::from_str(&a.results[1].output.to_string()).unwrap();
    assert!(r["crossings"]["count"].is_null(), "{r}");
    assert_eq!(r["crossings"]["measured"], false, "{r}");
    let c = last_output(&a);
    assert_eq!(c["crossings"]["measured"], false, "{c}");
}

#[test]
fn an_include_is_one_line() {
    let m = "package P { use case def Sub; use case def Main { include use case inc : Sub; } }\n";
    let a = run(
        m,
        &[
            create("P", "general", json!(["P::Main", "P::Sub", "P::Main::inc"])),
            op("sysml_read_diagram", json!({"path": "d.sysmld"})),
        ],
    )
    .unwrap();
    let r = last_output(&a);
    let n = r["edges"]
        .as_array()
        .unwrap()
        .iter()
        .filter(|e| e["relationship"] == "include")
        .count();
    assert_eq!(n, 1, "{r}");
}

#[test]
fn set_variant_on_a_usage_typed_by_the_variation_explains_and_suggests_a_value() {
    let m = "package P { variation part def UnitKind { variant part amb; variant part fire; } part def Sys { part x : UnitKind; } }\n";
    let e = run(
        m,
        &[op(
            "sysml_set_variant",
            json!({"usage": "P::Sys::x", "point": "x", "variant": "amb"}),
        )],
    )
    .unwrap_err();
    assert!(e.contains("typed directly by the variation"), "{e}");
    assert!(e.contains("part x : UnitKind = UnitKind::amb;"), "{e}");
}
