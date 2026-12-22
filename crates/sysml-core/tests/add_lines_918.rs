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
  part def Manage {
    part host { perform action start1; }
    part manifest { perform action sync; perform action verifyLock; }
    part project { perform action export1; }
    first host.start1 then manifest.sync;
    first manifest.sync then manifest.verifyLock;
    first manifest.verifyLock then project.export1;
  }
  package Reqs { requirement r1; requirement r2; }
  package Design { part x; part y; }
  package Links {
    satisfy Reqs::r1 by Design::x;
    satisfy Reqs::r2 by Design::y;
    #derivation connection { end #original ::> Reqs::r1; end #derive ::> Reqs::r2; }
  }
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

#[test]
fn a_step_of_a_performer_draws_the_successions_its_activity_owns() {
    // `stepVerifyLock` of the issue: the statement belongs to the owner of both performers.
    let a = run(&[
        create("P::Manage::host::start1", "actionFlow", json!([])),
        add(
            json!(["P::Manage::manifest::sync", "P::Manage::project::export1"]),
            None,
        ),
        add(json!(["P::Manage::manifest::verifyLock"]), None),
    ]);
    let mut d = drawn(&answer(&a, 2));
    d.sort();
    assert_eq!(
        d,
        vec![
            "succession P::Manage::manifest::sync -> P::Manage::manifest::verifyLock",
            "succession P::Manage::manifest::verifyLock -> P::Manage::project::export1"
        ]
    );
}

#[test]
fn a_requirements_view_draws_lines_stated_anywhere() {
    let a = run(&[
        create("P::Reqs", "requirements", json!(["P::Reqs::r1"])),
        add(json!(["P::Design::x"]), None),
        add(json!(["P::Reqs::r2"]), None),
        add(json!(["P::Design::y"]), None),
    ]);
    let d: Vec<_> = (1..4).map(|i| drawn(&answer(&a, i))).collect();
    assert_eq!(
        d,
        vec![
            vec!["satisfy P::Design::x -> P::Reqs::r1"],
            vec!["derivation P::Reqs::r2 -> P::Reqs::r1"],
            vec!["satisfy P::Design::y -> P::Reqs::r2"],
        ]
    );
}

#[test]
fn the_advice_of_lines_left_out_works_after_the_add() {
    let a = run(&[
        create("P", "general", json!(["P::A"])),
        add(json!(["P::B", "P::C"]), None),
        add(json!(["P::C"]), Some(json!(["dependency"]))),
        add(json!(["P::C"]), None),
    ]);
    assert_eq!(left_out(&answer(&a, 1)).0, 3);
    let v = answer(&a, 2);
    assert_eq!(drawn(&v).len(), 3, "{v}");
    assert_eq!(left_out(&v).0, 0, "{v}");
    let again = answer(&a, 3);
    assert_eq!(again["applied"], json!("none"), "{again}");
}

#[test]
fn a_line_named_in_elements_is_not_counted_as_left_out() {
    let a = run(&[
        create("P", "general", json!(["P::A"])),
        add(json!(["P::B", "P::d1"]), None),
    ]);
    assert_eq!(left_out(&answer(&a, 1)).0, 0, "{}", answer(&a, 1));
}

/// The lines of the diagram as sorted `source -> target` names of what the nodes show.
fn lines_of(a: &Applied) -> Vec<String> {
    let text = &a
        .files
        .iter()
        .find(|f| f.0.ends_with("d.sysmld"))
        .unwrap()
        .1;
    let doc: Value = serde_json::from_str(text).unwrap();
    let name = |id: &Value| {
        let nodes = doc["nodes"].as_array().unwrap();
        let n = nodes.iter().find(|n| n["id"] == *id).unwrap();
        n["ref"].as_str().unwrap().to_string()
    };
    let mut out: Vec<String> = doc["edges"]
        .as_array()
        .unwrap()
        .iter()
        .map(|e| format!("{} -> {}", name(&e["source"]), name(&e["target"])))
        .collect();
    out.sort();
    out
}

const NESTED: &str = "package N {
  part def S {
    part e { part p; part q; part z; }
    part f { part r; }
    connect e.p to e.q;
    connect e.p to f.r;
    connect e.q to f.r;
  }
}
";

/// A line that cannot be drawn at first (both ends fall on the one node `e`, or an end is not
/// shown) is drawn when a later element of the same call shows its end: one call gives what one
/// call for each element gives, whatever the order.
#[test]
fn a_line_that_failed_first_is_drawn_when_its_end_comes_later_in_the_same_call() {
    let run = |ops: &[Op]| {
        let files = vec![SourceFile {
            uri: "file:///w/m.sysml".into(),
            file: "m.sysml".into(),
            text: NESTED.into(),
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
    };
    let all = [
        "N::S::e::p -> N::S::e::q",
        "N::S::e::p -> N::S::f::r",
        "N::S::e::q -> N::S::f::r",
    ];
    for order in [
        ["e", "e::z", "e::p", "e::q", "f", "f::r"],
        ["f", "e", "e::z", "e::q", "f::r", "e::p"],
        ["e::p", "f::r", "e::z", "e::q", "f", "e"],
    ] {
        let names: Vec<String> = order.iter().map(|x| format!("N::S::{x}")).collect();
        for kind in ["general", "interconnection"] {
            let start = || [create("N::S", kind, json!([])), remove(json!(["N::S"]))];
            let mut once = start().to_vec();
            once.push(add(json!(names), None));
            assert_eq!(lines_of(&run(&once)), all, "{kind} {order:?}");
            let mut each = start().to_vec();
            each.extend(names.iter().map(|n| add(json!([n]), None)));
            assert_eq!(lines_of(&run(&each)), all, "{kind} {order:?} one by one");
            let made = run(&[create("N::S", kind, json!(names))]);
            assert_eq!(lines_of(&made), all, "{kind} {order:?} created");
        }
    }
}

/// Each operation of a transaction reads the model the ones before it left.
#[test]
fn an_operation_after_a_model_edit_sees_the_new_model() {
    let a = run(&[
        create("P", "general", json!(["P::A", "P::C"])),
        op(
            "sysml_create_relationship",
            json!({"kind": "dependency", "source": "P::A", "target": "P::D"}),
        ),
        add(json!(["P::D"]), Some(json!(["dependency", "allocation"]))),
    ]);
    let d = drawn(&answer(&a, 2));
    assert!(d.iter().any(|x| x == "dependency P::A -> P::D"), "{d:?}");
}
