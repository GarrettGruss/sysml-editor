//! `sysml_read_diagram` lists the parameter pins of an Action Flow view (#676).

use serde_json::json;
use sysml_core::edit::{LoadedDiagram, Project, SourceFile};
use sysml_core::ids::Sidecar;
use sysml_core::tools::{call, ToolContext};

#[test]
fn read_diagram_lists_stored_and_model_drawn_pins() {
    let src = "package P { action def Handle { in item report : Text; out item answer : Text; } }";
    let diagram = r#"{"version":1,"kind":"actionFlow","root":"P::Handle","sources":["m.sysml"],"nodes":[{"id":"n1","ref":"P::Handle"},{"id":"n2","ref":"P::Handle::answer","parent":"n1"}],"edges":[]}"#;
    let p = Project::new(
        &[SourceFile {
            uri: "file:///ws/m.sysml".into(),
            file: "m.sysml".into(),
            text: src.into(),
        }],
        &Sidecar::default(),
    )
    .with_diagrams(vec![LoadedDiagram::new(
        "file:///ws/a.sysmld".to_string(),
        diagram,
    )]);
    let ctx = ToolContext {
        project: &p,
        trusted: true,
    };
    let out = call(&ctx, "sysml_read_diagram", &json!({"path": "a.sysmld"}));
    assert!(!out.result.is_error, "{}", out.result.text);
    let v: serde_json::Value = serde_json::from_str(&out.result.text).unwrap();
    let nodes = v["nodes"].as_array().unwrap();
    let drawn = nodes.iter().find(|n| n["id"] == "pin:n1:report").unwrap();
    assert_eq!(drawn["pin"], true);
    assert_eq!(drawn["derived"], true);
    assert_eq!(drawn["attachedTo"], "n1");
    assert_eq!(drawn["resolved"], true);
    assert_eq!(drawn["element"]["qualifiedName"], "P::Handle::report");
    assert_eq!(drawn["element"]["direction"], "in");
    assert_eq!(drawn["element"]["type"], "Text");
    let stored = nodes.iter().find(|n| n["id"] == "n2").unwrap();
    assert_eq!(stored["pin"], true);
    assert_eq!(stored["attachedTo"], "n1");
    assert!(stored.get("derived").is_none());
    assert!(nodes.iter().all(|n| n["id"] != "pin:n1:answer"));
}
