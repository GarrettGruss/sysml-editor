//! Diagram tool name resolution and requirements diagrams (#743 #742 #785 #783 #784 #728).

use serde_json::{json, Value};
use sysml_core::edit::{Project, SourceFile};
use sysml_core::tools::{call, ToolContext};

const MODEL: &str = "package Sys {
  part def Cmd { part dispatcher; part 'other part'; }
  part def Lsp { part def Inner; action 'initialize'; part 'action'; part 'a/b'; }
  part cli { part frontEnd : Cmd; part lsp : Lsp; }
  part def Host { part a : Cmd; part b : Cmd; connect a.dispatcher to b.dispatcher; }
  part def Two { part m; part n; }
  part def Own { part t : Two; connect t.m to t.n; }
  part def Net { part x; part y; interface i connect x to y; }
}
package Reqs {
  requirement def R1;
  requirement r1 : R1;
  satisfy Reqs::r1 by Sys::cli::frontEnd::dispatcher;
  part 'tgt thing'; part comp { part q; part w; allocate q to 'tgt thing'; }
}
package Other {
  satisfy Reqs::r1 by Sys::cli::frontEnd;
  part dummy;
}
package Ifc {
  part p1; part p2;
  interface link connect p1 to p2;
}
";

fn project() -> Project {
    let f = vec![SourceFile {
        uri: "file:///ws/m.sysml".into(),
        file: "m.sysml".into(),
        text: MODEL.into(),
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
    serde_json::from_str(&out.result.text).unwrap()
}

#[test]
fn quoted_plain_identifier_resolves() {
    let p = project();
    let v = run(
        &p,
        "sysml_create_diagram",
        json!({"root": "Sys::cli", "kind": "general", "path": "d.sysmld",
               "elements": ["Sys::Lsp::'initialize'"], "full": true}),
    );
    assert!(v.get("notFound").is_none(), "{v}");
    assert!(v.to_string().contains("Sys::Lsp::initialize"), "{v}");
}

#[test]
fn names_that_need_quotes_stay_quoted() {
    let p = project();
    let v = run(
        &p,
        "sysml_create_diagram",
        json!({"root": "Sys::Lsp", "kind": "general", "path": "q.sysmld",
               "elements": ["Sys::Lsp::action", "Sys::Lsp::'a/b'", "Sys::Cmd::'other part'",
                            "Sys::Lsp::'Inner'"], "full": true}),
    );
    assert!(v.get("notFound").is_none(), "{v}");
    let text = v.to_string();
    for want in [
        "Sys::Lsp::'action'",
        "Sys::Lsp::'a/b'",
        "Sys::Cmd::'other part'",
        "Sys::Lsp::Inner",
    ] {
        assert!(text.contains(&format!("\"{want}\"")), "{want} missing: {v}");
    }
}

#[test]
fn elements_list_is_exact() {
    // A listed nested element comes without its own children.
    let p = project();
    let v = run(
        &p,
        "sysml_create_diagram",
        json!({"root": "Sys", "kind": "general", "path": "x.sysmld",
               "elements": ["Sys::Host", "Sys::Own::t"], "full": true}),
    );
    let text = v.to_string();
    assert!(text.contains("\"Sys::Own::t\""), "{v}");
    for absent in ["Sys::Host::a", "Sys::Own::t::m", "Sys::cli", "Sys::Own\""] {
        assert!(
            !text.contains(&format!("\"{absent}")),
            "{absent} added: {v}"
        );
    }
}

#[test]
fn nested_elements_and_instance_paths_are_accepted() {
    let p = project();
    let v = run(
        &p,
        "sysml_create_diagram",
        json!({"root": "Sys::Host", "kind": "general", "path": "d.sysmld",
               "elements": ["Sys::Lsp::initialize", "Sys::Net::x"], "full": true}),
    );
    assert!(v.get("notFound").is_none(), "{v}");
    let s = v.to_string();
    assert!(
        s.contains("Sys::Lsp::initialize") && s.contains("Sys::Net::x"),
        "{s}"
    );
}

#[test]
fn instance_path_is_not_not_found() {
    let p = project();
    run(
        &p,
        "sysml_create_diagram",
        json!({"root": "Sys::Host", "kind": "general", "path": "d.sysmld", "elements": []}),
    );
    // The diagram exists only in the plan; add reports names against the model.
    let v = run(
        &p,
        "sysml_create_diagram",
        json!({"root": "Reqs::r1", "kind": "requirements", "path": "r.sysmld",
               "elements": ["Sys::cli::frontEnd::dispatcher"], "full": true}),
    );
    assert!(v.get("notFound").is_none(), "{v}");
    assert!(v.to_string().contains("Sys::Cmd::dispatcher"), "{v}");
}

#[test]
fn requirements_root_draws_satisfy_wherever_owned() {
    let p = project();
    let v = run(
        &p,
        "sysml_create_diagram",
        json!({"root": "Reqs::r1", "kind": "requirements", "path": "r.sysmld",
               "elements": ["Sys::cli::frontEnd"], "full": true}),
    );
    let edges = v["diagram"]["edges"]
        .as_array()
        .cloned()
        .unwrap_or_default();
    assert!(
        edges.iter().any(|e| e.to_string().contains("satisfy")),
        "{v}"
    );
}

#[test]
fn requirements_diagram_omits_interconnections() {
    let p = project();
    let v = run(
        &p,
        "sysml_create_diagram",
        json!({"root": "Reqs::r1", "kind": "requirements", "path": "r.sysmld",
               "elements": ["Ifc::p1", "Ifc::p2", "Ifc::link"], "full": true}),
    );
    assert!(v["diagram"]["nodes"].to_string().contains("Ifc::p1"), "{v}");
    let s = v["diagram"]["edges"].to_string();
    assert!(!s.contains("Ifc::link") && !s.contains("interface"), "{v}");
}

#[test]
fn allocate_to_quoted_name_draws_an_edge() {
    let p = project();
    let v = run(
        &p,
        "sysml_create_diagram",
        json!({"root": "Reqs::comp", "kind": "general", "path": "g.sysmld",
               "elements": ["Reqs::comp::q", "Reqs::'tgt thing'"], "full": true}),
    );
    assert!(v["diagram"]["edges"].to_string().contains("allocat"), "{v}");
}

#[test]
fn nested_ends_make_no_self_loop() {
    let p = project();
    let v = run(
        &p,
        "sysml_create_diagram",
        json!({"root": "Sys::Own", "kind": "general", "path": "s.sysmld",
               "elements": ["Sys::Own::t"], "full": true}),
    );
    assert_eq!(
        v["diagram"]["edges"].as_array().map_or(0, Vec::len),
        0,
        "{v}"
    );
}
