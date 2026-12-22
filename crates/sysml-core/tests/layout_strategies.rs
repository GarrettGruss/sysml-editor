//! The `group` argument of `sysml_add_to_diagram` and the `strategy` and `groups` arguments of
//! `sysml_layout_diagram` (add-layout-groups D211, D216, D217). The same model and cases run on
//! the TypeScript side in `src/diagram/agent/layout-strategy-args.test.ts`.

use serde_json::{json, Value};
use sysml_core::apply::{run_ops, Applied, Op};
use sysml_core::edit::SourceFile;
use sysml_core::ids::Sidecar;

const MODEL: &str = "package P {
  part def A; part def B; part def C; part def D;
  allocate A to B;
  allocate C to D;
}
";

fn diagram() -> String {
    json!({"version":1,"kind":"general","root":"P","sources":["m.sysml"],
      "nodes":[{"id":"n1","ref":"P::A"},{"id":"n2","ref":"P::C"}],"edges":[],
      "groups":[{"id":"g1","members":["n1"]},{"id":"g2","members":["n2"]}]})
    .to_string()
}

fn run(ops: &[Op]) -> Result<Applied, String> {
    let files = vec![SourceFile {
        uri: "file:///w/m.sysml".into(),
        file: "m.sysml".into(),
        text: MODEL.into(),
    }];
    run_ops(
        "file:///w/",
        files,
        vec![],
        vec![("file:///w/d.sysmld".into(), diagram())],
        &Sidecar::default(),
        ops,
        true,
    )
    .map_err(|f| f.error)
}

fn add(elements: Value, group: Option<&str>) -> Op {
    let mut a = json!({"path": "d.sysmld", "elements": elements});
    if let Some(g) = group {
        a["group"] = json!(g);
    }
    Op {
        tool: "sysml_add_to_diagram".into(),
        args: a,
    }
}

fn groups_of(a: &Applied) -> Value {
    let text = &a
        .files
        .iter()
        .find(|f| f.0.ends_with("d.sysmld"))
        .unwrap()
        .1;
    serde_json::from_str::<Value>(text).unwrap()["groups"].clone()
}

fn members(g: &Value, i: usize) -> Vec<String> {
    g[i]["members"]
        .as_array()
        .unwrap()
        .iter()
        .map(|m| m.as_str().unwrap().to_string())
        .collect()
}

#[test]
fn a_new_node_joins_the_group_of_its_line_partner() {
    // `allocate A to B`: B's only partner is A, which is in g1.
    let a = run(&[add(json!(["P::B"]), None)]).unwrap();
    let g = groups_of(&a);
    assert_eq!(members(&g, 0).len(), 2, "{g}");
    assert_eq!(members(&g, 1), vec!["n2"], "{g}");
}

#[test]
fn a_new_node_joins_the_group_that_is_named() {
    let a = run(&[add(json!(["P::D"]), Some("g1"))]).unwrap();
    let g = groups_of(&a);
    assert_eq!(members(&g, 0).len(), 2, "{g}");
    assert_eq!(members(&g, 1), vec!["n2"], "{g}");
}

#[test]
fn a_group_that_does_not_exist_is_refused() {
    let e = run(&[add(json!(["P::B"]), Some("zz"))]).unwrap_err();
    assert!(
        e.contains("There is no group \"zz\" on this diagram"),
        "{e}"
    );
}

#[test]
fn the_layout_arguments_are_checked() {
    let layout = |a: Value| {
        run(&[Op {
            tool: "sysml_layout_diagram".into(),
            args: a,
        }])
        .unwrap_err()
    };
    let e = layout(json!({"path": "d.sysmld", "strategy": "spiral"}));
    assert!(
        e.contains("Unknown strategy \"spiral\": use auto, tree, two-sided, hub, layered"),
        "{e}"
    );
    let e = layout(json!({"path": "d.sysmld", "groups": [{"id": "g"}]}));
    assert!(
        e.contains("Invalid input for sysml_layout_diagram: input.groups[0].members is required."),
        "{e}"
    );
    let e = layout(
        json!({"path": "d.sysmld", "groups": [{"id": "g", "members": []}, {"id": "g", "members": []}]}),
    );
    assert!(e.contains("Group id \"g\" is used twice."), "{e}");
    // The groups of the diagram, or those of the call, would win over the strategy.
    for a in [
        json!({"path": "d.sysmld", "strategy": "hub"}),
        json!({"path": "d.sysmld", "strategy": "hub", "groups": [{"id": "g", "members": ["n1"]}]}),
    ] {
        let e = layout(a);
        assert!(
            e.contains("they win over a strategy: pass `groups: []`"),
            "{e}"
        );
    }
    let e = layout(json!({"path": "d.sysmld", "strategy": "hub", "groups": []}));
    assert!(
        e.contains("needs d.sysmld open in the diagram editor"),
        "{e}"
    );
    // A valid call is refused only because there is no layout engine.
    let e = layout(json!({"path": "d.sysmld", "strategy": "auto", "groups": []}));
    assert!(
        e.contains("needs d.sysmld open in the diagram editor"),
        "{e}"
    );
}
