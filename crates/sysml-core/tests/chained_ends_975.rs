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

/// A system with these parts whose flow is `a`, then `to`, `from`, then `unit.go`; the ends drawn and the ends named
/// in `linesNotDrawn`. The same table is in chained-ends.test.ts.
#[test]
fn a_line_is_drawn_only_when_one_part_can_be_meant() {
    let cases: [(&str, &str, &str, &str, &str); 10] = [
        ("Base", "part unused : Unit2;", "host.open", "host.open", ""),
        (
            "Base",
            "part other : Host;",
            "host.open",
            "host.open",
            "other.open",
        ),
        (
            "Base",
            "part :>> host : Special;",
            "host.open",
            "host.open",
            "",
        ),
        ("Base", "part :>> host;", "host.open", "host.open", ""),
        (
            "None",
            "part h1 : Host; part h2 : Special;",
            "h1.open",
            "h1.open",
            "h2.open",
        ),
        (
            "None",
            "part sub : Sub;",
            "sub.host.open",
            "sub.host.open",
            "",
        ),
        (
            "None",
            "part s1 : Sub; part s2 : Sub;",
            "s1.host.open",
            "s1.host.open",
            "s2.host.open",
        ),
        (
            "None",
            "part sub : Sub; part host : Host;",
            "sub.host.open",
            "host.open",
            "host.open",
        ),
        (
            "None",
            "part 'my host' : Host;",
            "'my host'.open",
            "'my host'.open",
            "",
        ),
        (
            "None",
            "part 'my host' : Host; part 'h 2' : Host;",
            "'my host'.open",
            "'my host'.open",
            "'h 2'.open",
        ),
    ];
    for (base, parts, to, from, other) in cases {
        let text = format!(
            "package P {{
    action def Receive; action def Drive;
    part def Host {{ perform action open : Receive; }}
    part def Special :> Host;
    part def Sub {{ part host : Host; }}
    part def Unit {{ perform action go : Drive; }}
    part def Unit2;
    part def None;
    part def Base {{ part host : Host; }}
    part def System :> {base} {{
        {parts}
        part unit : Unit;
        action w {{
            action a : Receive;
            first a then {to};
            first {from} then unit.go;
        }}
    }}
    part def Elsewhere {{ part host : Host; }}
}}
"
        );
        let elements = json!(["P::System::w::a", "P::Host::open", "P::Unit::go"]);
        let c = answer(&run(&text, &[create(elements)]), 0);
        let lines = if other.is_empty() { 2 } else { 0 };
        assert_eq!(c["diagram"]["edgeCount"], lines, "{parts}");
        assert_eq!(c["diagram"]["nodeCount"], 4, "{parts}");
        let reason = c["linesNotDrawn"][0]["reason"].as_str().unwrap_or_default();
        let want = if other.is_empty() {
            String::new()
        } else {
            format!("{to} and {other} are the same element Host::open, and its one node cannot say which part is meant")
        };
        assert_eq!(reason, want, "{parts}");
    }
}

#[test]
fn a_listed_line_with_a_shared_end_says_why_it_is_not_placed() {
    let text = two().replace("first b then", "succession s first b then");
    let mut l = listed();
    l.as_array_mut().unwrap().push(json!("P::System::w::s"));
    let c = answer(&run(&text, &[create(l)]), 0);
    let reason = "host1.open and host2.open are the same element Host::open, and its one node cannot say which part is meant";
    assert_eq!(
        c["notPlaced"],
        json!([{"element": "P::System::w::s", "reason": reason}])
    );
    let text = one().replace(
        "first b then host.open",
        "succession s first b then nohost.open",
    );
    let mut l = listed();
    l.as_array_mut().unwrap().push(json!("P::System::w::s"));
    let add_s = add(json!(["P::System::w::s"]));
    let r = run(&text, &[create(l), add_s]);
    let c = answer(&r, 0);
    assert_eq!(answer(&r, 1)["added"], 0);
    let reason = "one of its ends names no element";
    assert_eq!(
        c["notPlaced"],
        json!([{"element": "P::System::w::s", "reason": reason}])
    );
    assert_eq!(c["diagram"]["nodeCount"], 5);
}
