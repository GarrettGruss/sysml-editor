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

/// The document of the one diagram file that a tool's plan writes.
fn written(p: &Project, tool: &str, args: Value) -> (Value, Value) {
    let ctx = ToolContext {
        project: p,
        trusted: true,
    };
    let out = call(&ctx, tool, &args);
    assert!(!out.result.is_error, "{}", out.result.text);
    let plan = out.plan.expect("a plan");
    let text = plan
        .new_files
        .first()
        .map(|f| &f.text)
        .or(plan.diagram_updates.first().map(|d| &d.text))
        .expect("a diagram");
    (
        serde_json::from_str(&out.result.text).unwrap(),
        serde_json::from_str(text).unwrap(),
    )
}

fn refs(n: usize) -> Vec<String> {
    (1..=n).map(|i| format!("P::S::p{i}::a{i}")).collect()
}

#[test]
fn a_new_view_of_a_root_alone_is_decided_by_its_first_add() {
    for (n, on) in [(1, false), (3, true), (7, false)] {
        let p = project(&model(n), None);
        let (v, d) = written(
            &p,
            "sysml_create_diagram",
            json!({"root": "P::S::own", "kind": "actionFlow", "path": "a.sysmld"}),
        );
        assert!(d.get("style").is_none(), "{d}");
        assert_eq!(v["swimlanes"], json!({"on": false, "performers": 0}));
        let p = project(&model(n), Some(&d.to_string()));
        let (v, d) = written(
            &p,
            "sysml_add_to_diagram",
            json!({"path": "a.sysmld", "elements": refs(n)}),
        );
        assert_eq!(d["style"], json!({"swimlanes": on}));
        assert_eq!(v["swimlanes"]["on"], on);
        assert_eq!(v["swimlanes"]["performers"], n);
        assert_eq!(v["swimlanes"].get("note").is_some(), n > 6);
    }
}

#[test]
fn lanes_never_come_on_in_a_diagram_that_has_actions_nor_after_they_were_turned_off() {
    let old = json!({"version":1,"kind":"actionFlow","root":"P::S::own","sources":["m.sysml"],"nodes":[{"id":"n0","ref":"P::S::own"},{"id":"n1","ref":"P::S::p1::a1"}],"edges":[]});
    let p = project(&model(3), Some(&old.to_string()));
    let add = json!({"path": "a.sysmld", "elements": refs(3)});
    let (v, d) = written(&p, "sysml_add_to_diagram", add.clone());
    assert!(d.get("style").is_none(), "{d}");
    assert!(v.get("swimlanes").is_none());

    let p = project(&model(3), Some(&diagram(0, None)));
    let (_, off) = written(
        &p,
        "sysml_diagram_view",
        json!({"path": "a.sysmld", "swimlanes": false}),
    );
    assert_eq!(off["style"], json!({"swimlanes": false}));
    let p = project(&model(3), Some(&off.to_string()));
    let (_, d) = written(&p, "sysml_add_to_diagram", add);
    assert_eq!(d["style"], json!({"swimlanes": false}));
}

/// A loop that no node starts, lanes and actions listed in another order than the flow's, with a decision and an action nobody performs.
const FLOW: &str = "package F { action def Act; action def S {
  part a { perform action a1 : Act; perform action a2 : Act; }
  part b { perform action b1 : Act; part c { perform action c1 : Act; } }
  action own; decide d; first a.a1 then b.c.c1; first b.c.c1 then d; first d then b.b1; first b.b1 then own; first own then a.a2; first d then a.a1; } }";

/// What `sysml_read_diagram` says of the flow `text`: the lanes by node name, and the lane of the decision.
fn lanes_of(text: &str) -> (Vec<(String, Vec<String>)>, String) {
    let all = ["a::a2", "own", "b::b1", "d", "b::c::c1", "a::a1"].map(|r| format!("F::S::{r}"));
    let nodes: Vec<Value> = all
        .iter()
        .enumerate()
        .map(|(i, r)| json!({"id": format!("n{i}"), "ref": r}))
        .collect();
    let mut d = json!({"version":1,"kind":"actionFlow","root":"F::S::a::a1","sources":["m.sysml"],"nodes":nodes[..5],"edges":[],"style":{"swimlanes":true}});
    let p = project(text, Some(&d.to_string()));
    (_, d) = written(
        &p,
        "sysml_add_to_diagram",
        json!({"path": "a.sysmld", "elements": all, "lines": ["succession"]}),
    );
    let p = project(text, Some(&d.to_string()));
    let v = run(&p, "sysml_read_diagram", json!({"path": "a.sysmld"}));
    let name = |id: &Value| -> String {
        let n = d["nodes"]
            .as_array()
            .unwrap()
            .iter()
            .find(|n| n["id"] == *id);
        n.unwrap()["ref"].as_str().unwrap()[6..].to_string()
    };
    let lanes = v["lanes"].as_array().unwrap().iter().map(|l| {
        let of = l["actions"].as_array().unwrap().iter().map(name).collect();
        (l["performer"].as_str().unwrap().to_string(), of)
    });
    let nodes = v["nodes"].as_array().unwrap();
    let decision = nodes.iter().find(|n| name(&n["id"]) == "d").unwrap();
    (lanes.collect(), decision["lane"].as_str().unwrap().into())
}

fn listed(l: &[(&str, &[&str])]) -> Vec<(String, Vec<String>)> {
    l.iter()
        .map(|(p, a)| (p.to_string(), a.iter().map(|x| x.to_string()).collect()))
        .collect()
}

#[test]
fn the_lanes_are_listed_as_they_are_drawn() {
    let (lanes, decision) = lanes_of(FLOW);
    let want: &[(&str, &[&str])] = &[
        ("root", &["own"]),
        ("F::S::b", &["b::b1"]),
        ("F::S::a", &["a::a2", "a::a1"]),
        ("F::S::b::c", &["b::c::c1"]),
    ];
    assert_eq!(lanes, listed(want));
    assert_eq!(decision, "F::S::b");
    // Without the loop the lanes follow the flow from its first action.
    let (lanes, decision) = lanes_of(&FLOW.replace(" first d then a.a1;", ""));
    let want: &[(&str, &[&str])] = &[
        ("root", &["own"]),
        ("F::S::a", &["a::a1", "a::a2"]),
        ("F::S::b::c", &["b::c::c1"]),
        ("F::S::b", &["b::b1"]),
    ];
    assert_eq!(lanes, listed(want));
    assert_eq!(decision, "F::S::b::c");
}

#[test]
fn nested_actions_have_no_lanes_and_the_answer_says_so() {
    let mut d: Value = serde_json::from_str(&diagram(2, Some(true))).unwrap();
    d["nodes"][1]["parent"] = json!("n0");
    let p = project(&model(2), Some(&d.to_string()));
    let v = run(&p, "sysml_read_diagram", json!({"path": "a.sysmld"}));
    assert_eq!(v["lanes"], json!([]));
    assert!(v["nodes"][2].get("lane").is_none());
}
