//! Variant and portion lines of a general view (add-action-swimlanes D227, D228, #865).
//! The same models and expectations as the cases in `src/diagram/variant-portion-lines.test.ts`.

use serde_json::{json, Value};
use sysml_core::edit::{LoadedDiagram, Project, SourceFile};
use sysml_core::tools::{call, ToolContext};

const MODEL: &str = "package P {
  variation part def Engine { variant part four : Four; variant part six : Six; }
  part def Four; part def Six;
  individual part def Car { timeslice drive { snapshot stop; } timeslice part park : Four; }
  individual part car : Car { snapshot part now; }
  part plain;
}";

/// The answer of `sysml_read_diagram` for a general view of the nodes `n0`, `n1`, ...
fn read(nodes: &[&str], derived_edges: &str) -> Value {
    let files = vec![SourceFile {
        uri: "file:///ws/m.sysml".into(),
        file: "m.sysml".into(),
        text: MODEL.into(),
    }];
    let nodes_json: Vec<Value> = nodes
        .iter()
        .enumerate()
        .map(|(i, q)| json!({"id": format!("n{i}"), "ref": q}))
        .collect();
    let derived: Value = serde_json::from_str(derived_edges).unwrap();
    let diagram = json!({"version":1,"kind":"general","root":"P","sources":["m.sysml"],"nodes":nodes_json,"edges":[],"derivedEdges":derived}).to_string();
    let p = Project::new(&files, &Default::default()).with_diagrams(vec![LoadedDiagram::new(
        "file:///ws/a.sysmld".to_string(),
        &diagram,
    )]);
    let ctx = ToolContext {
        project: &p,
        trusted: true,
    };
    let out = call(&ctx, "sysml_read_diagram", &json!({"path": "a.sysmld"}));
    assert!(!out.result.is_error, "{}", out.result.text);
    serde_json::from_str(&out.result.text).unwrap()
}

/// `(relationship, source ref, target ref)` of every `variant` and `portion` line for the nodes.
fn lines(nodes: &[&str]) -> Vec<(String, String, String)> {
    let v = read(nodes, "{}");
    let name = |id: &Value| {
        let i: usize = id
            .as_str()
            .unwrap()
            .trim_start_matches('n')
            .parse()
            .unwrap();
        nodes[i].to_string()
    };
    v["edges"]
        .as_array()
        .cloned()
        .unwrap_or_default()
        .into_iter()
        .filter(|e| e["relationship"] == "variant" || e["relationship"] == "portion")
        .map(|e| {
            assert_eq!(e["derived"], true);
            (
                e["relationship"].as_str().unwrap().to_string(),
                name(&e["source"]),
                name(&e["target"]),
            )
        })
        .collect()
}

fn l(r: &str, s: &str, t: &str) -> (String, String, String) {
    (r.into(), s.into(), t.into())
}

#[test]
fn a_variation_with_two_variants() {
    let mut got = lines(&["P::Engine", "P::Engine::four", "P::Engine::six"]);
    got.sort();
    assert_eq!(
        got,
        vec![
            l("variant", "P::Engine::four", "P::Engine"),
            l("variant", "P::Engine::six", "P::Engine")
        ]
    );
}

#[test]
fn an_individual_with_a_time_slice_that_has_a_snapshot() {
    let mut got = lines(&["P::Car", "P::Car::drive", "P::Car::drive::stop"]);
    got.sort();
    assert_eq!(
        got,
        vec![
            l("portion", "P::Car::drive", "P::Car"),
            l("portion", "P::Car::drive::stop", "P::Car::drive")
        ]
    );
}

#[test]
fn a_portion_that_is_a_part_and_the_portions_of_a_usage() {
    assert_eq!(
        lines(&["P::Car", "P::Car::park", "P::car", "P::car::now"]),
        vec![
            l("portion", "P::Car::park", "P::Car"),
            l("portion", "P::car::now", "P::car")
        ]
    );
}

/// The undrawn variants and time slices are listed in compartments; they are no parts, so no composition leads to their types.
#[test]
fn no_composition_to_the_type_of_an_undrawn_variant() {
    let v = read(&["P::Engine", "P::Car", "P::Four"], "{}");
    assert_eq!(v["edges"], json!([]));
}

/// A file of an earlier version kept the route of a composition; it is neither drawn nor counted.
#[test]
fn a_saved_route_of_the_former_composition_is_ignored() {
    let route = |a: i32, b: i32| json!({"points": [{"x": 0, "y": a}, {"x": 90, "y": b}]});
    let v = read(
        &["P::Engine", "P::Engine::four", "P::Engine::six"],
        &json!({"d:composition:n0:n1": route(0, 90), "d:composition:n0:n2": route(90, 0),
            "d:variant:n1:n0": route(40, 50)})
        .to_string(),
    );
    assert_eq!(v["edges"].as_array().unwrap().len(), 2);
    assert_eq!(v["crossings"]["count"], 0);
}

#[test]
fn nothing_is_drawn_when_the_owner_is_not_a_node_and_other_views_do_not_change() {
    assert!(lines(&["P::Engine::four", "P::Car::drive", "P::plain"]).is_empty());
}

/// #833: a Sequence View's root node is the context box; `sysml_read_diagram` marks it, unless the style hides the box.
fn read_nodes(style: &str) -> Vec<Value> {
    let files = vec![SourceFile {
        uri: "file:///ws/m.sysml".into(),
        file: "m.sysml".into(),
        text: "package P { part def Flow { part a; part b; message m from a to b; } }".into(),
    }];
    let diagram = format!(
        r#"{{"version":1,"kind":"sequence","root":"P::Flow","sources":["m.sysml"]{style},"nodes":[{{"id":"n1","ref":"P::Flow"}},{{"id":"n2","ref":"P::Flow::a","parent":"n1"}},{{"id":"n3","ref":"P::Flow::b","parent":"n1"}}],"edges":[]}}"#
    );
    let p = Project::new(&files, &Default::default()).with_diagrams(vec![LoadedDiagram::new(
        "file:///ws/a.sysmld".to_string(),
        &diagram,
    )]);
    let ctx = ToolContext {
        project: &p,
        trusted: true,
    };
    let out = call(&ctx, "sysml_read_diagram", &json!({"path": "a.sysmld"}));
    assert!(!out.result.is_error, "{}", out.result.text);
    let v: Value = serde_json::from_str(&out.result.text).unwrap();
    v["nodes"].as_array().cloned().unwrap_or_default()
}

#[test]
fn the_sequence_context_node_is_marked() {
    let nodes = read_nodes("");
    let marked: Vec<&str> = nodes
        .iter()
        .filter(|n| n["context"] == true)
        .map(|n| n["id"].as_str().unwrap())
        .collect();
    assert_eq!(marked, vec!["n1"]);
    let hidden = read_nodes(r#","style":{"sequenceContext":false}"#);
    assert!(hidden.iter().all(|n| n.get("context").is_none()));
}

/// `diagrams init` writes the kinds a file shows into `lines`; `diagrams check` must know them.
#[test]
fn the_diagram_list_knows_the_kinds() {
    for k in ["variant", "portion", "redefinition"] {
        assert!(sysml_core::diagram_list::LINE_KINDS.contains(&k), "{k}");
    }
}
