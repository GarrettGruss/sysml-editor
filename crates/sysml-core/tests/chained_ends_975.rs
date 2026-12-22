//! Elements outside the root and lines to a feature chain (#975). The same model and cases run on
//! the TypeScript side in `src/diagram/agent/chained-ends.test.ts`.

use serde_json::{json, Value};
use sysml_core::apply::{run_ops, Applied, Op};
use sysml_core::edit::SourceFile;
use sysml_core::ids::Sidecar;

fn model(host: &str, then: &str) -> String {
    format!(
        "package P {{
    action def Receive; action def Assign; action def Drive;
    dependency dd from Receive to Assign;
    part def Host {{ perform action open : Receive; }}
    part def Unit {{ perform action go : Drive; }}
    part def System {{
        {host}
        part unit : Unit;
        action w {{
            action a : Receive;
            action b : Assign;
            first a then b;
            first b then {then};
            first {then} then unit.go;
        }}
    }}
}}
"
    )
}

fn one() -> String {
    model("part host : Host;", "host.open")
}

fn two() -> String {
    model("part host1 : Host; part host2 : Host;", "host1.open")
}

fn run(text: &str, ops: &[(&str, Value)]) -> Applied {
    let files = vec![SourceFile {
        uri: "file:///w/m.sysml".into(),
        file: "m.sysml".into(),
        text: text.into(),
    }];
    let ops: Vec<Op> = ops
        .iter()
        .map(|(t, a)| Op {
            tool: (*t).into(),
            args: a.clone(),
        })
        .collect();
    run_ops(
        "file:///w/",
        files,
        vec![],
        vec![],
        &Sidecar::default(),
        &ops,
        true,
    )
    .unwrap_or_else(|f| panic!("{}", f.error))
}

fn answer(a: &Applied, i: usize) -> Value {
    serde_json::from_str(&a.results[i].output.to_string()).unwrap()
}

fn listed() -> Value {
    json!([
        "P::System::w::a",
        "P::System::w::b",
        "P::Host::open",
        "P::Unit::go"
    ])
}

fn create(elements: Value) -> (&'static str, Value) {
    (
        "sysml_create_diagram",
        json!({"root": "P::System::w", "kind": "actionFlow", "path": "d.sysmld", "elements": elements}),
    )
}

fn add(elements: Value) -> (&'static str, Value) {
    (
        "sysml_add_to_diagram",
        json!({"path": "d.sysmld", "elements": elements}),
    )
}

#[test]
fn create_places_every_listed_element_outside_the_root() {
    let r = run(&one(), &[create(listed())]);
    let c = answer(&r, 0);
    assert_eq!(c["diagram"]["nodeCount"], 5);
    assert_eq!(c["diagram"]["edgeCount"], 3);
    assert!(c.get("notPlaced").is_none());
}

#[test]
fn create_names_what_it_cannot_place() {
    let mut l = listed();
    l.as_array_mut().unwrap().push(json!("P::dd"));
    let c = answer(&run(&one(), &[create(l)]), 0);
    assert_eq!(c["notPlaced"][0]["element"], "P::dd");
    assert!(c["notPlaced"][0]["reason"]
        .as_str()
        .unwrap()
        .contains("ends are not both"));
}

#[test]
fn add_draws_the_successions_to_host_open_and_from_it() {
    let r = run(
        &one(),
        &[
            create(json!(["P::System::w::a", "P::System::w::b"])),
            add(json!(["P::Host::open", "P::Unit::go"])),
        ],
    );
    let mut drawn: Vec<String> = answer(&r, 1)["linesDrawn"]
        .as_array()
        .unwrap()
        .iter()
        .map(|x| x.as_str().unwrap().to_string())
        .collect();
    drawn.sort();
    assert_eq!(
        drawn,
        [
            "succession P::Host::open -> P::Unit::go",
            "succession P::System::w::b -> P::Host::open"
        ]
    );
}

#[test]
fn a_definition_shared_by_several_parts_gets_no_line_said_once() {
    let r = run(&two(), &[create(listed())]);
    let c = answer(&r, 0);
    assert_eq!(c["diagram"]["edgeCount"], 1);
    let l = c["linesNotDrawn"].as_array().unwrap();
    assert_eq!(l.len(), 1);
    assert!(l[0]["reason"].as_str().unwrap().contains("Host"));
    assert!(l[0]["line"].as_str().unwrap().contains("host1.open"));
}
