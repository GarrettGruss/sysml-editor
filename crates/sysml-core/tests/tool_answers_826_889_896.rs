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

fn outputs(m: &str, ops: &[Op]) -> Vec<Value> {
    run(m, ops)
        .unwrap()
        .results
        .iter()
        .map(|r| serde_json::from_str(&r.output.to_string()).unwrap())
        .collect()
}

/// Each shown element with the element whose node it lies in.
fn places(v: &Value) -> Vec<(String, String)> {
    let nodes = v["nodes"].as_array().unwrap();
    let mut out: Vec<(String, String)> = nodes
        .iter()
        .map(|n| {
            let up = nodes
                .iter()
                .find(|x| x["id"] == n["parent"])
                .map_or("", |x| x["ref"].as_str().unwrap());
            (n["ref"].as_str().unwrap().into(), up.into())
        })
        .collect();
    out.sort();
    out
}

#[test]
fn adding_and_creating_place_the_same_elements_the_same_way() {
    let m = "package P {
        package Q { part def Deep { part a { part b { part c { part d; port q; } } } } }
        part def Sys { part b { part c { port p; } } part d; }
        part u : Sys;
        requirement def R { requirement r1; }
    }\n";
    let listed = json!([
        "P::Q::Deep::a::b::c::d",
        "P::Sys::b::c::p",
        "P::Sys::b",
        "P::Sys::d",
        "P::Sys::b",
        "P::Sys",
        "P::Q::Deep::a",
        "P::Q::Deep",
        "P::Q::Deep::a::b::c::q",
        "P::u"
    ]);
    for (root, kind) in [
        ("P", "general"),
        ("P", "requirements"),
        ("P::Sys", "interconnection"),
        ("P::Sys::b", "general"),
    ] {
        let created = run(m, &[create(root, kind, listed.clone())]).unwrap();
        let added = run(
            m,
            &[
                create(root, kind, json!([])),
                op(
                    "sysml_add_to_diagram",
                    json!({"path": "d.sysmld", "elements": listed}),
                ),
            ],
        )
        .unwrap();
        assert_eq!(
            places(&diagram(&created)),
            places(&diagram(&added)),
            "{root} {kind}"
        );
        if (root, kind) == ("P", "general") {
            let want = [
                ("P", ""),
                ("P::Q::Deep", "P"),
                ("P::Q::Deep::a", "P::Q::Deep"),
                // The nearest shown owner, two levels up; the port's owner is added.
                ("P::Q::Deep::a::b::c", "P::Q::Deep::a"),
                ("P::Q::Deep::a::b::c::d", "P::Q::Deep::a"),
                ("P::Q::Deep::a::b::c::q", "P::Q::Deep::a::b::c"),
                ("P::Sys", "P"),
                ("P::Sys::b", "P::Sys"),
                ("P::Sys::b::c", "P::Sys::b"),
                ("P::Sys::b::c::p", "P::Sys::b::c"),
                ("P::Sys::d", "P::Sys"),
                ("P::u", "P"),
            ];
            let want: Vec<(String, String)> = want
                .iter()
                .map(|(a, b)| (a.to_string(), b.to_string()))
                .collect();
            assert_eq!(places(&diagram(&created)), want);
        }
    }
}

#[test]
fn a_nested_requirement_goes_in_the_package_frame_beside_its_owner() {
    let m = "package P { requirement def R { requirement r1; } }\n";
    let a = run(
        m,
        &[create("P", "requirements", json!(["P::R::r1", "P::R"]))],
    )
    .unwrap();
    let v = diagram(&a);
    let p = node(&v, "P")["id"].clone();
    assert_eq!(node(&v, "P::R")["parent"], p, "{v}");
    assert_eq!(node(&v, "P::R::r1")["parent"], p, "{v}");
}

#[test]
fn a_refusal_lists_every_name_and_caps_the_suggestions() {
    let parts: String = (0..40)
        .map(|i| format!("part def D{i} {{ part x; }} "))
        .collect();
    let m = format!("package P {{ {parts} part def A; }}\n");
    let mut names: Vec<String> = (0..15).map(|i| format!("Nope{i}")).collect();
    names.push("x".into());
    let e = run(
        &m,
        &[
            create("P", "general", json!(["P::A"])),
            op(
                "sysml_add_to_diagram",
                json!({"path": "d.sysmld", "elements": names}),
            ),
        ],
    )
    .unwrap_err();
    assert!(names.iter().all(|n| e.contains(n.as_str())), "{e}");
    assert_eq!(e.matches("::x").count(), 3, "{e}");
}

#[test]
fn every_guarded_relationship_shows_its_guard() {
    let m = "package P {
        action def A { action a; action b;
            succession s first a if x > 0 then b;
            first a if x > 1 then b;
            decide; if x > 2 then a; else b;
        }
        action def B :> A { succession first a if x > 3 then b; }
        state def S { state off; state on; transition t first off if y > 4 then on; transition first on if y > 5 then off; }
    }\n";
    let get = |q: &str| op("sysml_get_element", json!({ "qualifiedName": q }));
    let v = outputs(
        m,
        &[
            get("P::A"),
            get("P::B"),
            get("P::S"),
            get("P::S::t"),
            get("P::A::s"),
        ],
    );
    let guards = |v: &Value| -> Vec<String> {
        v["elements"][0]["relationships"]
            .as_array()
            .unwrap()
            .iter()
            .filter_map(|r| r["expression"].as_str().map(String::from))
            .collect()
    };
    assert_eq!(
        guards(&v[0]),
        ["x > 0", "x > 1", "x > 2", "else"],
        "{}",
        v[0]
    );
    assert_eq!(guards(&v[1]), ["x > 3"], "an inherited end: {}", v[1]);
    assert_eq!(guards(&v[2]), ["y > 4", "y > 5"], "{}", v[2]);
    assert_eq!(v[3]["elements"][0]["expression"], "y > 4", "{}", v[3]);
    assert_eq!(v[4]["elements"][0]["expression"], "x > 0", "{}", v[4]);
}

#[test]
fn variation_and_variant_marks_on_every_kind() {
    let kinds = ["part", "item", "action", "requirement"];
    let body: String = kinds
        .iter()
        .map(|k| format!("variation {k} def V{k} {{ variant {k} one; }} {k} def D{k} {{ variation {k} pick {{ variant {k} two; }} {k} plain; }} {k} u{k} : D{k}; "))
        .collect();
    let m = format!("package P {{ {body} }}\n");
    for k in kinds {
        let get = |q: String| op("sysml_get_element", json!({ "qualifiedName": q }));
        let v = outputs(
            &m,
            &[
                get(format!("P::V{k}")),
                get(format!("P::V{k}::one")),
                get(format!("P::D{k}")),
                get(format!("P::D{k}::plain")),
                get(format!("P::u{k}")),
            ],
        );
        let e = |i: usize| &v[i]["elements"][0];
        assert_eq!(e(0)["variation"], true, "{k} {}", e(0));
        assert_eq!(e(0)["ownedMembers"][0]["variant"], true, "{k} {}", e(0));
        assert_eq!(e(1)["variant"], true, "{k} {}", e(1));
        let member = |v: &Value, list: &str, n: &str| {
            v[list]
                .as_array()
                .unwrap()
                .iter()
                .find(|m| m["name"] == n)
                .unwrap_or_else(|| panic!("{n} in {v}"))
                .clone()
        };
        assert_eq!(member(e(2), "ownedMembers", "pick")["variation"], true);
        assert!(e(3).get("variation").is_none() && e(3).get("variant").is_none());
        assert_eq!(member(e(4), "inheritedFeatures", "pick")["variation"], true);
    }
}

#[test]
fn a_diagram_without_lines_has_no_crossings() {
    let v = outputs(
        "package P { part def A; }\n",
        &[
            create("P", "general", json!(["P::A"])),
            op("sysml_read_diagram", json!({"path": "d.sysmld"})),
            op("sysml_diagram_check", json!({"paths": ["d.sysmld"]})),
        ],
    );
    assert_eq!(v[1]["crossings"]["count"], 0, "{}", v[1]);
    assert!(v[2].get("crossings").is_none(), "{}", v[2]);
}
