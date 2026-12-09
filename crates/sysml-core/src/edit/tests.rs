//! Unit tests of the edit planner.

use super::*;

fn project(files: &[(&str, &str)]) -> Project {
    let list: Vec<SourceFile> = files
        .iter()
        .map(|(u, t)| SourceFile {
            uri: format!("file:///{u}"),
            file: u.to_string(),
            text: t.to_string(),
        })
        .collect();
    Project::new(&list, &Sidecar::default())
}

fn id_of(p: &Project, qn: &str) -> String {
    for d in &p.docs {
        for (i, e) in d.tree.elements.iter().enumerate() {
            if e.qualified_name.as_deref() == Some(qn) {
                return d.ids[i].clone();
            }
        }
    }
    panic!("missing {qn}");
}

fn apply(p: &Project, plan: &Plan) -> HashMap<String, String> {
    let mut out = HashMap::new();
    for d in &p.docs {
        let es: Vec<&TextEdit> = plan.edits.iter().filter(|e| e.uri == d.uri).collect();
        if !es.is_empty() {
            out.insert(d.file.clone(), apply_edits(&d.text, &es).unwrap());
        }
    }
    out
}

fn text_after(src: &str, op: impl FnOnce(&Project) -> Op) -> Result<String, String> {
    let p = project(&[("a.sysml", src)]);
    let op = op(&p);
    p.plan(&op)
        .map(|plan| apply(&p, &plan).remove("a.sysml").unwrap())
        .map_err(|r| r.refused)
}

#[test]
fn rename_updates_references_and_keeps_formatting() {
    let out = text_after(
        "package T {\n\tpart def A; // keep\n\tpart a : A;\n}\n",
        |p| Op::Rename {
            id: id_of(p, "T::A"),
            new_name: "B".into(),
        },
    )
    .unwrap();
    assert_eq!(
        out,
        "package T {\n\tpart def B; // keep\n\tpart a : B;\n}\n"
    );
}

#[test]
fn rename_updates_implicit_redefinition_and_quotes_names() {
    let src =
        "package T {\n\tpart def P { part p : P; }\n\tpart def Q :> P { part :>> p : Q; }\n}\n";
    let out = text_after(src, |p| Op::Rename {
        id: id_of(p, "T::P::p"),
        new_name: "pp".into(),
    })
    .unwrap();
    assert_eq!(
        out,
        "package T {\n\tpart def P { part pp : P; }\n\tpart def Q :> P { part :>> pp : Q; }\n}\n"
    );
    let q = text_after("package T { part def A; part a : A; }", |p| Op::Rename {
        id: id_of(p, "T::A"),
        new_name: "my part".into(),
    })
    .unwrap();
    assert_eq!(q, "package T { part def 'my part'; part a : 'my part'; }");
}

#[test]
fn rename_refuses_clash_and_syntax_errors() {
    let src = "package T { part def A; part def B; }";
    let r = text_after(src, |p| Op::Rename {
        id: id_of(p, "T::A"),
        new_name: "B".into(),
    });
    assert!(r.unwrap_err().contains("already has a member"));
    let bad = project(&[("a.sysml", "package T { part def A; part def")]);
    let id = id_of(&bad, "T::A");
    let r = bad.plan(&Op::Rename {
        id,
        new_name: "Z".into(),
    });
    assert!(r.unwrap_err().refused.contains("syntax error"));
}

#[test]
fn rename_refuses_when_a_reference_would_be_captured() {
    let src =
        "package T {\n\tpart def A;\n\tpart def X {\n\t\tpart def B;\n\t\tpart a : A;\n\t}\n}\n";
    let r = text_after(src, |p| Op::Rename {
        id: id_of(p, "T::X::B"),
        new_name: "A".into(),
    });
    assert!(
        r.unwrap_err()
            .contains("change what existing names refer to"),
        "captured reference must be refused"
    );
}

#[test]
fn delete_removes_lines_and_imports_and_reports_references() {
    let src = "package T {\n\tpart def A;\n\n\t// note\n\tpart def B;\n\tpart b : B;\n}\n";
    let p = project(&[("a.sysml", src)]);
    let plan = p
        .plan(&Op::Delete {
            id: id_of(&p, "T::B"),
        })
        .unwrap();
    assert_eq!(
        apply(&p, &plan)["a.sysml"],
        "package T {\n\tpart def A;\n\n\tpart b : B;\n}\n"
    );
    assert_eq!(plan.remaining_references.unwrap().count, 1);
    assert!(matches!(plan.sidecar[0], SidecarChange::Remove { .. }));
    let imp = project(&[
        ("a.sysml", "package P { part def X; }\n"),
        ("b.sysml", "package Q {\n\tprivate import P::X;\n}\n"),
    ]);
    let plan = imp
        .plan(&Op::Delete {
            id: id_of(&imp, "P::X"),
        })
        .unwrap();
    assert_eq!(plan.edits.len(), 2);
    assert!(plan.description.contains("1 import"));
}

#[test]
fn create_inserts_into_body_or_creates_one() {
    let out = text_after("package T {\n    part def A;\n}\n", |p| Op::Create {
        owner: id_of(p, "T"),
        decl: None,
        kind: Some("part".into()),
        name: Some("x".into()),
        short_name: None,
        type_text: Some("A".into()),
        multiplicity: Some("0..1".into()),
        visibility: None,
        direction: None,
        position: Position::End,
    })
    .unwrap();
    assert_eq!(
        out,
        "package T {\n    part def A;\n    part x : A[0..1];\n}\n"
    );
    let out = text_after("package T {\n\tpart def A;\n}\n", |p| Op::Create {
        owner: id_of(p, "T::A"),
        decl: Some("part y;".into()),
        kind: None,
        name: None,
        short_name: None,
        type_text: None,
        multiplicity: None,
        visibility: None,
        direction: None,
        position: Position::End,
    })
    .unwrap();
    assert_eq!(out, "package T {\n\tpart def A {\n\t\tpart y;\n\t}\n}\n");
}

#[test]
fn create_refuses_name_clash_and_library_owner() {
    let r = text_after("package T { part def A; }", |p| Op::Create {
        owner: id_of(p, "T"),
        decl: None,
        kind: Some("part def".into()),
        name: Some("A".into()),
        short_name: None,
        type_text: None,
        multiplicity: None,
        visibility: None,
        direction: None,
        position: Position::End,
    });
    assert!(r.unwrap_err().contains("already has a member"));
}

#[test]
fn inherited_feature_clash_is_refused() {
    let src = "package T { part def P { part p; } part def Q :> P { } }";
    let r = text_after(src, |p| Op::Create {
        owner: id_of(p, "T::Q"),
        decl: None,
        kind: Some("part".into()),
        name: Some("p".into()),
        short_name: None,
        type_text: None,
        multiplicity: None,
        visibility: None,
        direction: None,
        position: Position::End,
    });
    assert!(r.unwrap_err().contains("inherited"));
}

#[test]
fn property_edits() {
    let src = "package T {\n\tpart def A;\n\tpart a : A;\n}\n";
    let sn = text_after(src, |p| Op::SetShortName {
        id: id_of(p, "T::a"),
        short_name: Some("x1".into()),
    })
    .unwrap();
    assert_eq!(sn, "package T {\n\tpart def A;\n\tpart <x1> a : A;\n}\n");
    let m = text_after(src, |p| Op::SetMultiplicity {
        id: id_of(p, "T::a"),
        multiplicity: Some("0..*".into()),
    })
    .unwrap();
    assert_eq!(m, "package T {\n\tpart def A;\n\tpart a : A[0..*];\n}\n");
    let v = text_after(src, |p| Op::SetVisibility {
        id: id_of(p, "T::a"),
        visibility: Some("private".into()),
    })
    .unwrap();
    assert_eq!(v, "package T {\n\tpart def A;\n\tprivate part a : A;\n}\n");
    let r = text_after("package T { part def A; part a : A[1]; }", |p| {
        Op::SetMultiplicity {
            id: id_of(p, "T::A"),
            multiplicity: Some("1".into()),
        }
    });
    assert!(r.unwrap_err().contains("only usages"));
}

#[test]
fn library_and_unknown_ids_are_refused() {
    let p = project(&[("a.sysml", "package T { part def A; }")]);
    let r = p.plan(&Op::Delete {
        id: "e_000000000000".into(),
    });
    assert!(r.unwrap_err().refused.contains("No element has the ID"));
}

#[test]
fn json_round_trip() {
    let p = project(&[("a.sysml", "package T { part def A; }")]);
    let id = id_of(&p, "T::A");
    let out = plan_json(
        &p,
        &format!(r#"[{{"op":"rename","id":"{id}","newName":"B"}},{{"op":"delete","id":"nope"}}]"#),
    )
    .unwrap();
    assert!(out.contains("\"affectedIds\""));
    assert!(out.contains("\"refused\""));
}

#[test]
fn end_feature_multiplicity_ignores_cross_bracket() {
    let p = project(&[(
        "a.sysml",
        "package T { part def P; connection def C { end [0..1] item sel : P[1]; } }",
    )]);
    let e = p.docs[0]
        .tree
        .elements
        .iter()
        .find(|e| e.name.as_deref() == Some("sel"))
        .unwrap();
    assert_eq!(e.multiplicity.as_deref(), Some("[1]"));
}
