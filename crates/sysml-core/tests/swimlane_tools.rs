//! The swimlane setting and what the tools say about lanes (add-action-swimlanes D223, D226, #791).
//! The same models and expectations as the cases in `src/diagram/lanes.test.ts`.

use serde_json::{json, Value};
use sysml_core::edit::{LoadedDiagram, Project, SourceFile};
use sysml_core::tools::{call, ToolContext};

/// A flow of `n` parts, each performing one action, and one action the root performs itself.
fn model(n: usize) -> String {
    let parts: String = (1..=n)
        .map(|i| format!("part p{i} {{ perform action a{i} : Act; }} "))
        .collect();
    format!("package P {{ action def Act; part def S {{ perform action own : Act; {parts} }} }}")
}

fn project(text: &str, diagram: Option<&str>) -> Project {
    let files = vec![SourceFile {
        uri: "file:///ws/m.sysml".into(),
        file: "m.sysml".into(),
        text: text.into(),
    }];
    let p = Project::new(&files, &Default::default());
    match diagram {
        Some(d) => p.with_diagrams(vec![LoadedDiagram::new(
            "file:///ws/a.sysmld".to_string(),
            d,
        )]),
        None => p,
    }
}

fn run(p: &Project, tool: &str, args: Value) -> Value {
    let ctx = ToolContext {
        project: p,
        trusted: true,
    };
    let out = call(&ctx, tool, &args);
    assert!(!out.result.is_error, "{}", out.result.text);
    serde_json::from_str(&out.result.text).unwrap()
}

/// A diagram of the actions `own`, `a1` ... `an` (refs under P::S), with swimlanes as given.
fn diagram(n: usize, swimlanes: Option<bool>) -> String {
    let mut nodes = vec![json!({"id": "n0", "ref": "P::S::own"})];
    for i in 1..=n {
        nodes.push(json!({"id": format!("n{i}"), "ref": format!("P::S::p{i}::a{i}")}));
    }
    let mut d = json!({"version":1,"kind":"actionFlow","root":"P::S::own","sources":["m.sysml"],"nodes":nodes,"edges":[]});
    if let Some(s) = swimlanes {
        d["style"] = json!({"swimlanes": s});
    }
    d.to_string()
}

#[test]
fn read_diagram_says_which_lane_each_action_is_in() {
    let p = project(&model(2), Some(&diagram(2, Some(true))));
    let v = run(&p, "sysml_read_diagram", json!({"path": "a.sysmld"}));
    let lane = |id: &str| {
        v["nodes"]
            .as_array()
            .unwrap()
            .iter()
            .find(|n| n["id"] == id)
            .unwrap()["lane"]
            .clone()
    };
    assert_eq!(lane("n0"), "root");
    assert_eq!(lane("n1"), "P::S::p1");
    assert_eq!(lane("n2"), "P::S::p2");
    assert_eq!(
        v["lanes"],
        json!([
            {"performer": "root", "actions": ["n0"]},
            {"performer": "P::S::p1", "actions": ["n1"]},
            {"performer": "P::S::p2", "actions": ["n2"]},
        ])
    );
}

#[test]
fn lanes_off_lists_no_lane() {
    let p = project(&model(2), Some(&diagram(2, None)));
    let v = run(&p, "sysml_read_diagram", json!({"path": "a.sysmld"}));
    assert!(v.get("lanes").is_none());
    assert!(v["nodes"][0].get("lane").is_none());
}

#[test]
fn no_performer_draws_no_lanes_and_says_why() {
    let p = project(&model(0), Some(&diagram(0, Some(true))));
    let v = run(&p, "sysml_read_diagram", json!({"path": "a.sysmld"}));
    assert_eq!(v["lanes"], json!([]));
    let v = run(
        &p,
        "sysml_diagram_view",
        json!({"path": "a.sysmld", "swimlanes": true}),
    );
    assert!(
        v["swimlanes"]["note"]
            .as_str()
            .unwrap()
            .contains("no part performs"),
        "{v}"
    );
}

#[test]
fn view_turns_lanes_on_and_lists_them() {
    let p = project(&model(3), Some(&diagram(3, None)));
    let v = run(
        &p,
        "sysml_diagram_view",
        json!({"path": "a.sysmld", "swimlanes": true}),
    );
    assert_eq!(v["swimlanes"]["on"], true);
    assert_eq!(v["swimlanes"]["performers"], 3);
    assert_eq!(v["swimlanes"]["lanes"].as_array().unwrap().len(), 4);
}

#[test]
fn many_performers_note_above_six() {
    let p = project(&model(7), Some(&diagram(7, None)));
    let v = run(
        &p,
        "sysml_diagram_view",
        json!({"path": "a.sysmld", "swimlanes": false}),
    );
    assert_eq!(v["swimlanes"]["on"], false);
    assert_eq!(v["swimlanes"]["performers"], 7);
    assert!(v["swimlanes"]["note"]
        .as_str()
        .unwrap()
        .contains("Split the flow"));
}

#[test]
fn the_list_says_which_diagrams_have_lanes() {
    let p = project(&model(2), Some(&diagram(2, Some(true))));
    let v = run(&p, "sysml_list_diagrams", json!({}));
    assert_eq!(v["diagrams"][0]["swimlanes"], true);
    let p = project(&model(2), Some(&diagram(2, None)));
    assert!(run(&p, "sysml_list_diagrams", json!({}))["diagrams"][0]
        .get("swimlanes")
        .is_none());
}

#[test]
fn layout_checks_its_swimlanes_argument() {
    let p = project(&model(2), Some(&diagram(2, None)));
    let ctx = ToolContext {
        project: &p,
        trusted: true,
    };
    let out = call(
        &ctx,
        "sysml_layout_diagram",
        &json!({"path": "a.sysmld", "swimlanes": "yes"}),
    );
    assert!(out.result.is_error && out.result.text.contains("swimlanes"));
}
