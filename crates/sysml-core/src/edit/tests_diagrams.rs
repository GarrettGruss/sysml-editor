//! Unit tests of the diagram-file handling of the planner: version 1 files follow renames and
//! package moves, version 2 files (stable IDs) never change, plans record and check their sources.

use super::tests::{id_of, project};
use super::*;

const MODEL: &str = "package Fleet {\n    package Tools {\n        part def Hammer;\n        part def Saw :> Hammer;\n        part kit : Saw;\n    }\n    part def Car { part a : Tools::Hammer; part b : Tools::Hammer; connect a to b; }\n}\n";

const V1: &str = r#"{
  "version": 1,
  "kind": "general",
  "root": "Fleet",
  "sources": ["m.sysml"],
  "nodes": [
    { "id": "n2", "ref": "Fleet::Tools::Hammer", "x": 10.456, "y": -2.5, "parent": "n1" },
    { "id": "n1", "ref": "Fleet" },
    { "id": "n3", "ref": "Fleet::Car", "w": 4 }
  ],
  "edges": [
    {
      "id": "e1",
      "locator": { "owner": "Fleet::Car", "kind": "connect", "ends": ["a", "b"] },
      "source": "n3",
      "target": "n2"
    }
  ]
}
"#;

fn with(p: Project, files: &[(&str, &str)]) -> Project {
    p.with_diagrams(
        files
            .iter()
            .map(|(u, t)| LoadedDiagram::new(format!("file:///{u}"), *t))
            .collect(),
    )
}

#[test]
fn hash_matches_the_typescript_hash() {
    assert_eq!(hash_text("hello"), "106f3a63cd7226");
    assert_eq!(hash_text(""), "bdcb81aee8d83");
    assert_eq!(hash_text("h\u{e9}llo \u{1F600} x"), "bd3cd6acdd24e");
    let s = source_of("file:///a", "h\u{1F600}");
    assert_eq!(s.length, 3, "length counts UTF-16 code units");
}

#[test]
fn rename_rewrites_a_version_1_diagram_canonically() {
    let p = with(
        project(&[("m.sysml", MODEL)]),
        &[("d.sysmld", V1), ("broken.sysmld", "{ not json")],
    );
    let plan = p
        .plan(&Op::Rename {
            id: id_of(&p, "Fleet::Tools::Hammer"),
            new_name: "Mallet".into(),
        })
        .unwrap();
    assert_eq!(plan.skipped_diagrams, vec!["file:///broken.sysmld"]);
    assert_eq!(plan.diagram_updates.len(), 1);
    let text = &plan.diagram_updates[0].text;
    assert!(text.contains("\"ref\": \"Fleet::Tools::Mallet\""), "{text}");
    // Canonical: items sorted by id, geometry rounded, trailing newline.
    assert!(text.find("\"n1\"").unwrap() < text.find("\"n2\"").unwrap());
    assert!(text.contains("\"x\": 10.46"), "{text}");
    assert!(text.ends_with("}\n"));
    // The diagram text and the model text are both sources.
    let uris: Vec<&str> = plan.sources.iter().map(|s| s.uri.as_str()).collect();
    assert_eq!(uris, vec!["file:///d.sysmld", "file:///m.sysml"]);
}

#[test]
fn rename_follows_connector_ends_in_locators() {
    let p = with(project(&[("m.sysml", MODEL)]), &[("d.sysmld", V1)]);
    let plan = p
        .plan(&Op::Rename {
            id: id_of(&p, "Fleet::Car::a"),
            new_name: "front".into(),
        })
        .unwrap();
    let text = &plan.diagram_updates[0].text;
    assert!(text.contains("\"front\""), "{text}");
    assert!(!text.contains("\"a\""), "{text}");
}

#[test]
fn moving_a_nested_package_rewrites_the_diagram_names() {
    let p = with(project(&[("m.sysml", MODEL)]), &[("d.sysmld", V1)]);
    let plan = p
        .plan(&Op::ExportPackage {
            id: id_of(&p, "Fleet::Tools"),
            target_uri: "file:///Tools.sysml".into(),
            mode: None,
        })
        .unwrap();
    assert!(plan.diagram_updates[0]
        .text
        .contains("\"ref\": \"Tools::Hammer\""));
    // A copy changes no name.
    let copy = p
        .plan(&Op::ExportPackage {
            id: id_of(&p, "Fleet::Tools"),
            target_uri: "file:///Tools.sysml".into(),
            mode: Some("copy".into()),
        })
        .unwrap();
    assert!(copy.diagram_updates.is_empty());
}

#[test]
fn nest_reports_the_ends_that_change() {
    let src = "package P {\n    part def A {\n        part x;\n        part y;\n        connect x to y;\n    }\n    part def B {\n        part x2;\n    }\n}\n";
    let p = project(&[("m.sysml", src)]);
    let plan = p
        .plan(&Op::Nest {
            id: id_of(&p, "P::A::x"),
            owner: id_of(&p, "P::B"),
        })
        .unwrap();
    let n = plan.nest.unwrap();
    assert_eq!(n.new_qn.as_deref(), Some("P::B::x"));
    assert_eq!(n.ends_changes.len(), 1);
    assert_eq!(n.ends_changes[0].kind, "connect");
    assert_eq!(n.ends_changes[0].old_ends, vec!["x", "y"]);
    assert_eq!(n.ends_changes[0].new_ends, vec!["P::B::x", "y"]);
}

fn v2_text(p: &Project) -> String {
    let id = |qn: &str| id_of(p, qn);
    let node = |key: &str, qn: &str| serde_json::json!({"key": key, "id": id(qn), "hint": qn});
    let d = serde_json::json!({
        "version": 2, "kind": "general", "root": {"id": id("Fleet"), "hint": "Fleet"},
        "sources": ["m.sysml"],
        "nodes": [node("n1", "Fleet"), node("n2", "Fleet::Tools::Hammer"), node("n3", "Fleet::Tools::Saw")],
        "edges": [{"key": "e1", "id": id("Fleet::Tools::Saw"), "source": "n3", "target": "n2"}]
    });
    serde_json::to_string_pretty(&d).unwrap()
}

#[test]
fn version_2_diagrams_do_not_change_and_report_their_items() {
    let p = project(&[("m.sysml", MODEL)]);
    let v2 = v2_text(&p);
    let p = with(p, &[("g.sysmld", &v2)]);
    assert!(p.diagrams[0].is_v2());
    let hammer = id_of(&p, "Fleet::Tools::Hammer");
    let rename = p
        .plan(&Op::Rename {
            id: hammer.clone(),
            new_name: "Mallet".into(),
        })
        .unwrap();
    assert!(rename.diagram_updates.is_empty());
    assert!(rename.skipped_diagrams.is_empty());
    assert_eq!(rename.diagram_items.len(), 1);
    // The renamed element and the declaration that refers to it (Saw specializes Hammer).
    assert_eq!(rename.diagram_items[0].nodes, vec!["n2", "n3"]);
    // Deleting reports what goes: the node of the element and of what it owns.
    let del = p
        .plan(&Op::Delete {
            id: id_of(&p, "Fleet::Tools"),
        })
        .unwrap();
    assert_eq!(del.diagram_items[0].nodes, vec!["n2", "n3"]);
    assert_eq!(del.diagram_items[0].edges, vec!["e1"]);
    let impact = p.delete_impact(&id_of(&p, "Fleet::Tools"), &[]).unwrap();
    assert_eq!(impact.indirect.diagram_nodes.len(), 1);
    assert_eq!(impact.indirect.diagram_nodes[0].count, 2);
}

#[test]
fn a_plan_goes_stale_when_a_source_changes() {
    let p = with(project(&[("m.sysml", MODEL)]), &[("d.sysmld", V1)]);
    let plan = p
        .plan(&Op::Rename {
            id: id_of(&p, "Fleet::Tools::Hammer"),
            new_name: "Mallet".into(),
        })
        .unwrap();
    assert!(plan.is_current(|u| p.current_text(u)));
    let newer = |u: &str| {
        let t = p.current_text(u)?;
        Some(if u.ends_with("d.sysmld") {
            format!("{t} ")
        } else {
            t
        })
    };
    assert_eq!(plan.stale_sources(newer), vec!["file:///d.sysmld"]);
    assert!(!plan.is_current(|_| None));
    assert!(!Plan::default().is_current(|u| p.current_text(u)));
}

#[test]
fn delete_rewrites_loaded_diagrams_and_the_impact_counts_the_same_nodes() {
    // Hammer and the nodes nested in it go, and the line attached to a removed node (version 1: by name).
    let p = with(project(&[("m.sysml", MODEL)]), &[("d.sysmld", V1)]);
    let id = id_of(&p, "Fleet::Tools::Hammer");
    let plan = p.plan(&Op::Delete { id: id.clone() }).unwrap();
    assert_eq!(plan.diagram_items[0].nodes, vec!["n2"]);
    assert_eq!(plan.diagram_items[0].edges, vec!["e1"]);
    assert_eq!(plan.diagram_updates.len(), 1);
    let text = &plan.diagram_updates[0].text;
    assert!(
        !text.contains("Hammer") && !text.contains("\"e1\""),
        "{text}"
    );
    assert!(text.contains("Fleet::Car"), "{text}");
    assert!(plan.sources.iter().any(|s| s.uri == "file:///d.sysmld"));
    let impact = p.delete_impact(&id, &[]).unwrap();
    assert_eq!(impact.indirect.diagram_nodes[0].count, 1);
    // A definition's delete leaves the usage that is typed by it (and its node) alone.
    let usage = id_of(&p, "Fleet::Tools::kit");
    let plan = p.plan(&Op::Delete { id: usage }).unwrap();
    assert!(plan.diagram_items.is_empty() && plan.diagram_updates.is_empty());
}

#[test]
fn delete_rewrites_a_version_2_diagram() {
    let p = project(&[("m.sysml", MODEL)]);
    let v2 = v2_text(&p);
    let p = with(p, &[("g.sysmld", &v2)]);
    let id = id_of(&p, "Fleet::Tools");
    let plan = p.plan(&Op::Delete { id: id.clone() }).unwrap();
    let text = &plan.diagram_updates[0].text;
    let g = match crate::diagram::read(text).unwrap() {
        crate::diagram::Versioned::V2(g) => g,
        _ => panic!("version 2"),
    };
    for k in ["n2", "n3"] {
        assert!(g.nodes.iter().all(|n| n.key != k), "{text}");
    }
    assert!(g.edges.iter().all(|e| e.key != "e1"), "{text}");
    let impact = p.delete_impact(&id, &[]).unwrap();
    assert_eq!(
        impact.indirect.diagram_nodes[0].count,
        plan.diagram_items[0].nodes.len()
    );
}

const LIST: &str = "# the list\n[[diagram]]\npath = \"d.sysmld\" # keep\nkind = \"general\"\nroot = \"Fleet\"\nelements = [\"Fleet::Tools::Hammer\", \"Fleet::Tools::*\", \"Fleet::Car\"]\nexclude = [\"Fleet::Tools::kit\"]\n";

#[test]
fn diagrams_toml_follows_rename_nest_and_delete() {
    let p = with(
        project(&[("m.sysml", MODEL)]),
        &[("d.sysmld", V1), ("diagrams.toml", LIST)],
    );
    let id = id_of(&p, "Fleet::Tools::Hammer");
    let plan = p
        .plan(&Op::Rename {
            id: id.clone(),
            new_name: "Mallet".into(),
        })
        .unwrap();
    let list = plan
        .diagram_updates
        .iter()
        .find(|u| u.uri.ends_with("diagrams.toml"))
        .unwrap();
    assert!(
        list.text.contains("\"Fleet::Tools::Mallet\""),
        "{}",
        list.text
    );
    assert!(list.text.contains("# the list") && list.text.contains("# keep"));
    assert!(list.text.contains("\"Fleet::Tools::*\""));
    assert!(plan
        .sources
        .iter()
        .any(|s| s.uri.ends_with("diagrams.toml")));
    assert!(plan.diagram_list_notes.is_empty());
    let plan = p.plan(&Op::Delete { id }).unwrap();
    let list = plan
        .diagram_updates
        .iter()
        .find(|u| u.uri.ends_with("diagrams.toml"))
        .unwrap();
    assert!(!list.text.contains("Hammer"), "{}", list.text);
    assert!(list.text.contains("\"Fleet::Car\""));
    let src = "package P {\n    part def A {\n        part x;\n    }\n    part def B;\n}\n";
    let list = "[[diagram]]\npath = \"d.sysmld\"\nkind = \"general\"\nroot = \"P\"\nelements = [\"P::A::x\"]\nexclude = [\"P::A::*\"]\n";
    let p = with(project(&[("m.sysml", src)]), &[("diagrams.toml", list)]);
    let plan = p
        .plan(&Op::Nest {
            id: id_of(&p, "P::A::x"),
            owner: id_of(&p, "P::B"),
        })
        .unwrap();
    let list = plan
        .diagram_updates
        .iter()
        .find(|u| u.uri.ends_with("diagrams.toml"))
        .unwrap();
    assert!(list.text.contains("\"P::B::x\""), "{}", list.text);
    assert_eq!(
        plan.diagram_list_notes.len(),
        1,
        "{:?}",
        plan.diagram_list_notes
    );
}

#[test]
fn an_unreadable_diagrams_toml_is_reported_as_skipped() {
    let p = with(
        project(&[("m.sysml", MODEL)]),
        &[("diagrams.toml", "[[diagram")],
    );
    let plan = p
        .plan(&Op::Rename {
            id: id_of(&p, "Fleet::Tools::Hammer"),
            new_name: "Mallet".into(),
        })
        .unwrap();
    assert_eq!(plan.skipped_diagrams, vec!["file:///diagrams.toml"]);
}

#[test]
fn delete_takes_nodes_out_of_their_groups_and_rename_leaves_groups_alone() {
    // Layout groups are view data (D210, D211): members are node keys.
    let groups = serde_json::json!([
        {"id": "g1", "members": ["n3", "g2"], "layout": {"algorithm": "columns"}},
        {"id": "g2", "members": ["n2"]}
    ]);
    let mut v: serde_json::Value = serde_json::from_str(V1).unwrap();
    v["groups"] = groups.clone();
    let text = serde_json::to_string_pretty(&v).unwrap();
    let p = with(project(&[("m.sysml", MODEL)]), &[("d.sysmld", &text)]);
    let hammer = id_of(&p, "Fleet::Tools::Hammer");
    let rename = p
        .plan(&Op::Rename {
            id: hammer.clone(),
            new_name: "Mallet".into(),
        })
        .unwrap();
    let out: serde_json::Value = serde_json::from_str(&rename.diagram_updates[0].text).unwrap();
    assert_eq!(out["groups"], groups);
    // Deleting Hammer removes n2: g2 is empty and leaves g1, which keeps n3.
    let del = p.plan(&Op::Delete { id: hammer }).unwrap();
    let out: serde_json::Value = serde_json::from_str(&del.diagram_updates[0].text).unwrap();
    assert_eq!(
        out["groups"],
        serde_json::json!([{"id": "g1", "layout": {"algorithm": "columns"}, "members": ["n3"]}])
    );
}
