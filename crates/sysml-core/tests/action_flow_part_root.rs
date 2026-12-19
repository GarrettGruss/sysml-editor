//! An Action Flow view rooted on a part def draws the actions it performs (#768).

use serde_json::{json, Value};
use sysml_core::edit::{Project, SourceFile};
use sysml_core::tools::{call, ToolContext};

const MODEL: &str = "package P {
  action def Parse; action def Reply;
  part def Server { perform action parse : Parse; perform action reply : Reply; first parse then reply; }
  part def Idle { part x; }
}";

fn project() -> Project {
    let f = vec![SourceFile {
        uri: "file:///ws/m.sysml".into(),
        file: "m.sysml".into(),
        text: MODEL.into(),
    }];
    Project::new(&f, &Default::default())
}

fn run(p: &Project, args: Value) -> (bool, String) {
    let ctx = ToolContext {
        project: p,
        trusted: true,
    };
    let out = call(&ctx, "sysml_create_diagram", &args);
    (out.result.is_error, out.result.text)
}

#[test]
fn part_def_root_shows_performed_actions_and_successions() {
    let (err, text) = run(
        &project(),
        json!({"root": "P::Server", "kind": "actionFlow", "path": "d.sysmld", "full": true}),
    );
    assert!(!err, "{text}");
    let v: Value = serde_json::from_str(&text).unwrap();
    let s = v.to_string();
    assert!(
        s.contains("P::Server::parse") && s.contains("P::Server::reply"),
        "{s}"
    );
    assert!(s.contains("succession"), "{s}");
}

#[test]
fn part_def_without_actions_is_refused_with_what_it_needs() {
    let (err, text) = run(
        &project(),
        json!({"root": "P::Idle", "kind": "actionFlow", "path": "d.sysmld"}),
    );
    assert!(err);
    assert!(text.contains("that performs actions"), "{text}");
}
