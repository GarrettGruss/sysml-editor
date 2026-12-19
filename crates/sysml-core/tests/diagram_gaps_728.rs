//! Gaps found building the v0.12.0 architecture views (#728).

use serde_json::{json, Value};
use sysml_core::apply::{run_ops, Op};
use sysml_core::edit::{Project, SourceFile};
use sysml_core::ids::Sidecar;
use sysml_core::tools::{call, ToolContext};

fn project(text: &str) -> Project {
    let f = vec![SourceFile {
        uri: "file:///ws/m.sysml".into(),
        file: "m.sysml".into(),
        text: text.into(),
    }];
    Project::new(&f, &Default::default())
}

fn run(p: &Project, tool: &str, args: Value) -> Value {
    let ctx = ToolContext {
        project: p,
        trusted: true,
    };
    let out = call(&ctx, tool, &args);
    assert!(!out.result.is_error, "{}", out.result.text);
    serde_json::from_str(&out.result.text).unwrap_or(Value::Null)
}

fn names(v: &Value) -> String {
    v.to_string()
}

#[test]
fn requirement_root_shows_what_satisfies_it() {
    let p = project(
        "package P { requirement R; part def D; part s { part a; satisfy R by a; } part t : D { satisfy R by t; } }",
    );
    let v = run(
        &p,
        "sysml_create_diagram",
        json!({"root": "P::R", "kind": "requirements", "path": "d.sysmld", "full": true}),
    );
    let s = names(&v);
    assert!(s.contains("P::s::a") && s.contains("P::t"), "{s}");
    assert!(s.matches("\"satisfy\"").count() >= 2, "{s}");
}

#[test]
fn lines_follow_nested_parts_added_later() {
    let own = vec![SourceFile {
        uri: "file:///w/m.sysml".into(),
        file: "m.sysml".into(),
        text:
            "package P { part s { part a { part x; } part b { part y; } connect a.x to b.y; } }\n"
                .into(),
    }];
    let ops = [
        Op {
            tool: "sysml_create_diagram".into(),
            args: json!({"root": "P::s", "kind": "general", "path": "d.sysmld"}),
        },
        Op {
            tool: "sysml_add_to_diagram".into(),
            args: json!({"path": "d.sysmld", "elements": ["P::s::a::x", "P::s::b::y"]}),
        },
    ];
    let a = run_ops(
        "file:///w/",
        own,
        vec![],
        vec![],
        &Sidecar::default(),
        &ops,
        true,
    )
    .unwrap_or_else(|f| panic!("op {}: {}", f.index, f.error));
    let text = &a
        .files
        .iter()
        .find(|(u, _)| u.ends_with("d.sysmld"))
        .expect("diagram")
        .1;
    let v: Value = serde_json::from_str(text).unwrap_or_else(|e| panic!("{e}: {text}"));
    let id = |q: &str| {
        v["nodes"]
            .as_array()
            .and_then(|n| n.iter().find(|n| n["ref"] == q))
            .map(|n| n["id"].clone())
            .unwrap_or_else(|| panic!("{q} not in {text}"))
    };
    let e = v["edges"].as_array().expect("edges");
    assert_eq!(e.len(), 1, "{text}");
    assert_eq!(e[0]["source"], id("P::s::a::x"), "{text}");
    assert_eq!(e[0]["target"], id("P::s::b::y"), "{text}");
}

#[test]
fn removing_the_nested_parts_moves_the_line_back_to_the_owners() {
    let own = vec![SourceFile {
        uri: "file:///w/m.sysml".into(),
        file: "m.sysml".into(),
        text:
            "package P { part s { part a { part x; } part b { part y; } connect a.x to b.y; } }\n"
                .into(),
    }];
    let op = |tool: &str, args: Value| Op {
        tool: tool.into(),
        args,
    };
    let ops = [
        op(
            "sysml_create_diagram",
            json!({"root": "P::s", "kind": "general", "path": "d.sysmld"}),
        ),
        op(
            "sysml_add_to_diagram",
            json!({"path": "d.sysmld", "elements": ["P::s::a::x", "P::s::b::y"]}),
        ),
        op(
            "sysml_remove_from_diagram",
            json!({"path": "d.sysmld", "ids": ["P::s::a::x", "P::s::b::y"]}),
        ),
    ];
    let a = run_ops(
        "file:///w/",
        own,
        vec![],
        vec![],
        &Sidecar::default(),
        &ops,
        true,
    )
    .unwrap_or_else(|f| panic!("op {}: {}", f.index, f.error));
    let text = &a
        .files
        .iter()
        .find(|(u, _)| u.ends_with("d.sysmld"))
        .expect("diagram")
        .1;
    let v: Value = serde_json::from_str(text).unwrap_or_else(|e| panic!("{e}: {text}"));
    let id = |q: &str| {
        v["nodes"]
            .as_array()
            .and_then(|n| n.iter().find(|n| n["ref"] == q))
            .map(|n| n["id"].clone())
            .unwrap_or_else(|| panic!("{q} not in {text}"))
    };
    let e = v["edges"].as_array().expect("edges");
    assert_eq!(e.len(), 1, "{text}");
    assert_eq!(e[0]["source"], id("P::s::a"), "{text}");
    assert_eq!(e[0]["target"], id("P::s::b"), "{text}");
}
