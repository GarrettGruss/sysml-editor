//! The lines `sysml_add_to_diagram` draws (#918). The same model and cases run on the TypeScript
//! side in `src/diagram/agent/add-lines.test.ts`.

use serde_json::{json, Value};
use sysml_core::apply::{run_ops, Applied, Op};
use sysml_core::edit::SourceFile;
use sysml_core::ids::Sidecar;

const MODEL: &str = "package P {
  action def Flow { action a; action b; action c; first a then c; first a then b; first b then c; }
  part def A; part def B; part def C; part def D;
  dependency d1 from A to B;
  dependency d2 from B to C;
  dependency d3 from A to C;
  dependency d4 from D to A;
  allocate A to B;
  allocate C to D;
}
";

fn op(tool: &str, args: Value) -> Op {
    Op {
        tool: tool.into(),
        args,
    }
}

fn run(ops: &[Op]) -> Applied {
    let files = vec![SourceFile {
        uri: "file:///w/m.sysml".into(),
        file: "m.sysml".into(),
        text: MODEL.into(),
    }];
    run_ops(
        "file:///w/",
        files,
        vec![],
        vec![],
        &Sidecar::default(),
        ops,
        true,
    )
    .unwrap_or_else(|f| panic!("{}", f.error))
}

fn create(root: &str, kind: &str, elements: Value) -> Op {
    op(
        "sysml_create_diagram",
        json!({"root": root, "kind": kind, "path": "d.sysmld", "elements": elements}),
    )
}

fn add(elements: Value, lines: Option<Value>) -> Op {
    let mut a = json!({"path": "d.sysmld", "elements": elements});
    if let Some(l) = lines {
        a["lines"] = l;
    }
    op("sysml_add_to_diagram", a)
}

fn answer(a: &Applied, i: usize) -> Value {
    serde_json::from_str(&a.results[i].output.to_string()).unwrap()
}

fn drawn(v: &Value) -> Vec<String> {
    v["linesDrawn"]
        .as_array()
        .map(|a| a.iter().map(|x| x.as_str().unwrap().to_string()).collect())
        .unwrap_or_default()
}

fn left_out(v: &Value) -> (u64, Value) {
    (
        v["linesLeftOut"]["count"].as_u64().unwrap_or(0),
        v["linesLeftOut"]["byKind"].clone(),
    )
}

fn remove(ids: Value) -> Op {
    op(
        "sysml_remove_from_diagram",
        json!({"path": "d.sysmld", "ids": ids}),
    )
}

#[test]
fn a_step_draws_the_successions_that_run_through_it() {
    let a = run(&[
        create("P::Flow", "actionFlow", json!([])),
        remove(json!(["P::Flow::b"])),
        add(json!(["P::Flow::b"]), None),
    ]);
    let v = answer(&a, 2);
    let mut d = drawn(&v);
    d.sort();
    assert_eq!(
        d,
        vec![
            "succession P::Flow::a -> P::Flow::b",
            "succession P::Flow::b -> P::Flow::c"
        ],
        "{v}"
    );
    assert_eq!(left_out(&v).0, 0, "{v}");
}

#[test]
fn a_node_draws_no_dependency_a_diagram_does_not_show_and_says_how_many() {
    let a = run(&[
        create("P", "general", json!(["P::A"])),
        add(json!(["P::B"]), None),
        add(json!(["P::C"]), None),
    ]);
    let (b, c) = (answer(&a, 1), answer(&a, 2));
    // `allocate A to B` is a main line of the view; `dependency` is not shown.
    assert_eq!(drawn(&b).len(), 1, "{b}");
    assert!(drawn(&b)[0].starts_with("allocation "), "{b}");
    assert_eq!(left_out(&b), (1, json!({"dependency": 1})), "{b}");
    assert!(drawn(&c).is_empty(), "{c}");
    assert_eq!(left_out(&c), (3, json!({"dependency": 3})), "{c}");
}

#[test]
fn lines_names_the_kinds_to_draw_among_all_shown_nodes() {
    let a = run(&[
        create("P", "general", json!(["P::A"])),
        add(json!(["P::B"]), None),
        add(json!(["P::C"]), Some(json!(["dependency"]))),
    ]);
    let v = answer(&a, 2);
    let d = drawn(&v);
    assert!(d.iter().any(|l| l == "dependency P::A -> P::B"), "{v}");
    assert!(d.iter().any(|l| l == "dependency P::B -> P::C"), "{v}");
    assert!(d.iter().any(|l| l == "dependency P::A -> P::C"), "{v}");
}

#[test]
fn a_kind_already_shown_is_drawn_around_a_new_node_only() {
    // The dependency d1 is named, so the diagram shows the kind; C then brings d2 and d3, and
    // nothing is drawn between A and B, which were there before.
    let a = run(&[
        create("P", "general", json!(["P::A"])),
        add(json!(["P::B", "P::d1"]), None),
        add(json!(["P::C"]), None),
    ]);
    let v = answer(&a, 2);
    let mut d = drawn(&v);
    d.sort();
    assert_eq!(
        d,
        vec!["dependency P::A -> P::C", "dependency P::B -> P::C"],
        "{v}"
    );
}
