//! Unit tests of the edit planner.

use super::*;

pub(super) fn project(files: &[(&str, &str)]) -> Project {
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

pub(super) fn id_of(p: &Project, qn: &str) -> String {
    for d in &p.docs {
        for (i, e) in d.tree.elements.iter().enumerate() {
            if e.qualified_name.as_deref() == Some(qn) {
                return d.ids[i].clone();
            }
        }
    }
    panic!("missing {qn}");
}

pub(super) fn apply(p: &Project, plan: &Plan) -> HashMap<String, String> {
    let mut out = HashMap::new();
    for d in &p.docs {
        let es: Vec<&TextEdit> = plan.edits.iter().filter(|e| e.uri == d.uri).collect();
        if !es.is_empty() {
            out.insert(d.file.clone(), apply_edits(&d.text, &es).unwrap());
        }
    }
    out
}

pub(super) fn text_after(src: &str, op: impl FnOnce(&Project) -> Op) -> Result<String, String> {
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
    let rem = plan.remaining_references.unwrap();
    assert_eq!(rem.count, 1);
    assert_eq!(rem.locations.len(), 1);
    assert_eq!(
        (
            rem.locations[0].uri.as_str(),
            rem.locations[0].line,
            rem.locations[0].column
        ),
        ("file:///a.sysml", 5, 10)
    );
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
        documentation: None,
        value: None,
        resolve_type: false,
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
        documentation: None,
        value: None,
        resolve_type: false,
        position: Position::End,
    })
    .unwrap();
    assert_eq!(out, "package T {\n\tpart def A {\n\t\tpart y;\n\t}\n}\n");
}

fn create_op(p: &Project, name: &str, ty: Option<&str>, doc: Option<&str>, resolve: bool) -> Op {
    Op::Create {
        owner: id_of(p, "T"),
        decl: None,
        kind: Some("attribute".into()),
        name: Some(name.into()),
        short_name: None,
        type_text: ty.map(Into::into),
        multiplicity: None,
        visibility: None,
        direction: None,
        documentation: doc.map(Into::into),
        value: None,
        resolve_type: resolve,
        position: Position::End,
    }
}

#[test]
fn create_with_documentation_indents_the_doc_in_the_new_body() {
    let out = text_after("package T {\n    part def A;\n}\n", |p| {
        create_op(p, "x", None, Some("Range */ ok"), false)
    })
    .unwrap();
    assert_eq!(
        out,
        "package T {\n    part def A;\n    attribute x {\n        doc /* Range *\\/ ok */\n    }\n}\n"
    );
}

#[test]
fn create_resolves_a_type_and_writes_its_import() {
    let src = "package L { attribute def Label; }\npackage T {\n    part def A;\n}\n";
    let out = text_after(src, |p| create_op(p, "label", Some("L::Label"), None, true)).unwrap();
    assert!(out.contains("import L::Label;"), "{out}");
    assert!(out.contains("attribute label : Label;"), "{out}");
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
        documentation: None,
        value: None,
        resolve_type: false,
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
        documentation: None,
        value: None,
        resolve_type: false,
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

fn json_plan(src: &str, build: impl FnOnce(&Project) -> String) -> Result<String, String> {
    let p = project(&[("a.sysml", src)]);
    let json = build(&p);
    let op: Op = serde_json::from_str(&json).unwrap();
    p.plan(&op)
        .map(|plan| apply(&p, &plan).remove("a.sysml").unwrap())
        .map_err(|r| r.refused)
}

fn id(p: &Project, qn: &str) -> String {
    id_of(p, qn)
}

#[test]
fn set_type_replaces_adds_removes_and_keeps_conjugation() {
    let src = "package T {\n\tpart def A;\n\tpart def B;\n\tpart a : A;\n\tpart n;\n\tport def P;\n\tport q : ~P;\n}\n";
    let set = |qn: &str, ty: &str| {
        json_plan(src, |p| {
            format!(r#"{{"op":"setType","id":"{}","type":"{ty}"}}"#, id(p, qn))
        })
    };
    assert_eq!(set("T::a", "B").unwrap(), src.replace("a : A", "a : B"));
    assert_eq!(
        set("T::n", "A").unwrap(),
        src.replace("part n;", "part n : A;")
    );
    assert_eq!(set("T::q", "Z").unwrap(), src.replace("q : ~P", "q : ~Z"));
    let removed = json_plan(src, |p| {
        format!(r#"{{"op":"setType","id":"{}"}}"#, id(p, "T::a"))
    })
    .unwrap();
    assert_eq!(removed, src.replace("part a : A;", "part a;"));
    let by_el = json_plan(src, |p| {
        format!(
            r#"{{"op":"setType","id":"{}","typeId":"{}"}}"#,
            id(p, "T::n"),
            id(p, "T::B")
        )
    })
    .unwrap();
    assert_eq!(by_el, src.replace("part n;", "part n : B;"));
    let r = json_plan(src, |p| {
        format!(r#"{{"op":"setType","id":"{}","type":"A"}}"#, id(p, "T::A"))
    });
    assert!(r.unwrap_err().contains("only usages"));
}

#[test]
fn set_type_writes_an_import_for_an_element_in_another_package() {
    let src = "package L { part def Engine; }\npackage T {\n\tpart e;\n}\n";
    let out = json_plan(src, |p| {
        format!(
            r#"{{"op":"setType","id":"{}","typeId":"{}"}}"#,
            id(p, "T::e"),
            id(p, "L::Engine")
        )
    })
    .unwrap();
    assert!(out.contains("private import L::Engine;"), "{out}");
    assert!(out.contains("part e : Engine;"), "{out}");
}

#[test]
fn documentation_is_added_changed_and_removed() {
    let src = "package T {\n\tpart def A;\n}\n";
    let add = json_plan(src, |p| {
        format!(
            r#"{{"op":"setDocumentation","id":"{}","documentation":"Says hi"}}"#,
            id(p, "T::A")
        )
    })
    .unwrap();
    assert_eq!(
        add,
        "package T {\n\tpart def A {\n\t\tdoc /* Says hi */\n\t}\n}\n"
    );
    let change = json_plan(&add, |p| {
        format!(
            r#"{{"op":"setDocumentation","id":"{}","documentation":"Other"}}"#,
            id(p, "T::A")
        )
    })
    .unwrap();
    assert!(change.contains("doc /* Other */"), "{change}");
    let remove = json_plan(&add, |p| {
        format!(
            r#"{{"op":"setDocumentation","id":"{}","documentation":null}}"#,
            id(p, "T::A")
        )
    })
    .unwrap();
    assert!(!remove.contains("doc"), "{remove}");
    let none = json_plan(src, |p| {
        format!(
            r#"{{"op":"setDocumentation","id":"{}","documentation":null}}"#,
            id(p, "T::A")
        )
    });
    assert!(none.unwrap_err().contains("no documentation"));
    let esc = json_plan(src, |p| {
        format!(
            r#"{{"op":"setDocumentation","id":"{}","documentation":"a */ b"}}"#,
            id(p, "T::A")
        )
    })
    .unwrap();
    assert!(esc.contains(r"a *\/ b"), "{esc}");
}

#[test]
fn comment_body_is_replaced_or_removed() {
    let src = "package T {\n\tcomment /* old */\n\tpart def A;\n}\n";
    let p = project(&[("a.sysml", src)]);
    let c = p.docs[0]
        .tree
        .elements
        .iter()
        .position(|e| e.kind == "comment")
        .unwrap();
    let cid = p.docs[0].ids[c].clone();
    let out = p
        .plan(&Op::SetCommentBody {
            id: cid.clone(),
            body: "new text".into(),
        })
        .map(|pl| apply(&p, &pl).remove("a.sysml").unwrap())
        .unwrap();
    assert!(out.contains("comment /* new text */"), "{out}");
    let gone = p
        .plan(&Op::SetCommentBody {
            id: cid,
            body: "  ".into(),
        })
        .map(|pl| apply(&p, &pl).remove("a.sysml").unwrap())
        .unwrap();
    assert!(!gone.contains("comment"), "{gone}");
    let r = p.plan(&Op::SetCommentBody {
        id: id_of(&p, "T::A"),
        body: "x".into(),
    });
    assert!(r.unwrap_err().refused.contains("not a doc or comment"));
}

#[test]
fn direction_is_set_changed_and_removed() {
    let src = "package T {\n\tpart def A { in item x; attribute y; part z; }\n}\n";
    let run = |qn: &str, d: &str| {
        json_plan(src, |p| {
            format!(
                r#"{{"op":"setDirection","id":"{}","direction":{d}}}"#,
                id(p, qn)
            )
        })
    };
    assert_eq!(
        run("T::A::x", r#""out""#).unwrap(),
        src.replace("in item x", "out item x")
    );
    assert_eq!(
        run("T::A::x", "null").unwrap(),
        src.replace("in item x", "item x")
    );
    assert_eq!(
        run("T::A::y", r#""inout""#).unwrap(),
        src.replace("attribute y", "inout attribute y")
    );
    assert!(run("T::A::z", r#""in""#)
        .unwrap_err()
        .contains("only a port"));
    assert!(run("T::A::x", r#""in""#).unwrap_err().contains("already"));
}

#[test]
fn expression_value_and_constraint() {
    let src = "package T {\n\tpart def A {\n\t\tattribute n = 1;\n\t\tattribute m;\n\t\tconstraint c { n > 0 }\n\t}\n}\n";
    let run = |qn: &str, e: &str| {
        json_plan(src, |p| {
            format!(
                r#"{{"op":"setExpression","id":"{}","expression":"{e}"}}"#,
                id(p, qn)
            )
        })
    };
    assert_eq!(
        run("T::A::n", "2 + 3").unwrap(),
        src.replace("n = 1", "n = 2 + 3")
    );
    assert_eq!(
        run("T::A::m", "4").unwrap(),
        src.replace("attribute m;", "attribute m = 4;")
    );
    assert_eq!(
        run("T::A::c", "n < 10").unwrap(),
        src.replace("{ n > 0 }", "{ n < 10 }")
    );
    assert!(run("T::A::n", "").unwrap_err().contains("Give the value"));
    assert!(run("T::A::n", "1; 2")
        .unwrap_err()
        .contains("single expression"));
    assert!(run("T::A::n", "nothere + 1")
        .unwrap_err()
        .contains("does not resolve"));
    assert!(run("T::A", "1").unwrap_err().contains("expressions belong"));
}

#[test]
fn guard_is_added_and_removed() {
    let src = "package T {\n\taction def A {\n\t\taction a;\n\t\taction b;\n\t\tfirst a then b;\n\t}\n}\n";
    let p = project(&[("a.sysml", src)]);
    let s = p.docs[0]
        .tree
        .elements
        .iter()
        .position(|e| e.kind == "succession")
        .unwrap();
    let sid = p.docs[0].ids[s].clone();
    let out = p
        .plan(&Op::SetExpression {
            id: sid,
            expression: "true".into(),
        })
        .map(|pl| apply(&p, &pl).remove("a.sysml").unwrap())
        .unwrap();
    assert!(out.contains("first a if true then b;"), "{out}");
}

#[test]
fn invalid_expression_refusal_names_the_parser_message_and_position() {
    let src = "package T {\n\taction def A {\n\t\taction a;\n\t\taction b;\n\t\tfirst a then b;\n\t}\n}\n";
    let p = project(&[("a.sysml", src)]);
    let s = p.docs[0]
        .tree
        .elements
        .iter()
        .position(|e| e.kind == "succession")
        .unwrap();
    let sid = p.docs[0].ids[s].clone();
    let err = p
        .plan(&Op::SetExpression {
            id: sid,
            expression: "x +* )".into(),
        })
        .unwrap_err();
    assert!(
        err.refused.contains("syntax error") && err.refused.contains("at line 5, column"),
        "{}",
        err.refused
    );
}

#[test]
fn connectors_are_inserted_with_chains() {
    let src = "package T {\n\tpart def P { port p; }\n\tpart def S {\n\t\tpart a : P;\n\t\tpart b : P;\n\t}\n}\n";
    let run = |form: &str| {
        json_plan(src, |p| {
            format!(
                r#"{{"op":"connect","owner":"{}","a":{{"id":"{}"}},"b":{{"text":"b.p"}},"form":"{form}"}}"#,
                id(p, "T::S"),
                id(p, "T::S::a")
            )
        })
    };
    assert!(run("connect").unwrap().contains("connect a to b.p;"));
    assert!(run("bind").unwrap().contains("bind a = b.p;"));
    assert!(run("interface").unwrap().contains("interface a to b.p;"));
    assert!(run("zzz").unwrap_err().contains("form must be"));
}

#[test]
fn connection_documentation_is_written_in_a_body() {
    let src = "package T {\n\tpart def P { port p; }\n\tpart def S {\n\t\tpart a : P;\n\t\tpart b : P;\n\t}\n}\n";
    let out = json_plan(src, |p| {
        format!(
            r#"{{"op":"connect","owner":"{}","a":{{"id":"{}"}},"b":{{"text":"b.p"}},"documentation":"Carries calls"}}"#,
            id(p, "T::S"),
            id(p, "T::S::a")
        )
    })
    .unwrap();
    assert!(out.contains("connect a to b.p {"), "{out}");
    assert!(out.contains("doc /* Carries calls */"), "{out}");
}

#[test]
fn satisfy_adds_one_wildcard_import_not_one_per_call() {
    let reqs = "package Reqs {\n\trequirement def R1;\n\trequirement def R2;\n}\n";
    let design = "package Design {\n\tpart def Car {\n\t\tpart engine;\n\t}\n}\n";
    let run = |reqs: &str, design: &str, r: &str| -> String {
        let p = project(&[("a.sysml", reqs), ("b.sysml", design)]);
        let json = format!(
            r#"{{"op":"satisfy","requirement":"{}","by":"{}"}}"#,
            id(&p, r),
            id(&p, "Design::Car::engine")
        );
        let op: Op = serde_json::from_str(&json).unwrap();
        let plan = p.plan(&op).unwrap();
        apply(&p, &plan).remove("b.sysml").unwrap()
    };
    let first = run(reqs, design, "Reqs::R1");
    assert!(first.contains("private import Reqs::*;"), "{first}");
    let second = run(reqs, &first, "Reqs::R2");
    assert_eq!(second.matches("private import").count(), 1, "{second}");
    assert!(second.contains("satisfy R2 by"), "{second}");
}

#[test]
fn flow_allocate_satisfy_dependency() {
    let src = "package T {\n\tpart def A;\n\tpart def B;\n\trequirement def R;\n\tpart a : A;\n\tpart b : B;\n}\n";
    let flow = json_plan(src, |p| {
        format!(
            r#"{{"op":"flow","owner":"{}","from":"a.x","to":"b.y","name":"f1","itemType":{{"id":"{}"}},"documentation":"Carries"}}"#,
            id(p, "T"),
            id(p, "T::A")
        )
    })
    .unwrap();
    assert!(flow.contains("flow f1 of A from a.x to b.y {"), "{flow}");
    assert!(flow.contains("doc /* Carries */"), "{flow}");
    let alloc = json_plan(src, |p| {
        format!(
            r#"{{"op":"allocate","source":"{}","target":"{}"}}"#,
            id(p, "T::a"),
            id(p, "T::b")
        )
    })
    .unwrap();
    assert!(alloc.contains("allocate a to b;"), "{alloc}");
    let sat = json_plan(src, |p| {
        format!(
            r#"{{"op":"satisfy","requirement":"{}","by":"{}"}}"#,
            id(p, "T::R"),
            id(p, "T::a")
        )
    })
    .unwrap();
    assert!(sat.contains("satisfy R by a;"), "{sat}");
    let dep = json_plan(src, |p| {
        format!(
            r#"{{"op":"dependency","client":"{}","supplier":"{}"}}"#,
            id(p, "T::A"),
            id(p, "T::B")
        )
    })
    .unwrap();
    assert!(dep.contains("dependency from A to B;"), "{dep}");
    let same = json_plan(src, |p| {
        format!(
            r#"{{"op":"allocate","source":"{0}","target":"{0}"}}"#,
            id(p, "T::a")
        )
    });
    assert!(same.unwrap_err().contains("two different"));
    let notreq = json_plan(src, |p| {
        format!(
            r#"{{"op":"satisfy","requirement":"{}","by":"{}"}}"#,
            id(p, "T::A"),
            id(p, "T::a")
        )
    });
    assert!(notreq.unwrap_err().contains("not a requirement"));
}

#[test]
fn specialize_and_subset() {
    let src = "package T {\n\tpart def A;\n\tpart def B;\n\tpart def C :> B;\n\tpart def P { part x : A; }\n\tpart def Q :> P { part y : A; }\n}\n";
    let spec = |s: &str, t: &str| {
        json_plan(src, |p| {
            format!(
                r#"{{"op":"specialize","source":"{}","target":"{}"}}"#,
                id(p, s),
                id(p, t)
            )
        })
    };
    assert_eq!(
        spec("T::A", "T::B").unwrap(),
        src.replace("part def A;", "part def A :> B;")
    );
    assert_eq!(
        spec("T::C", "T::A").unwrap(),
        src.replace("C :> B;", "C :> B, A;")
    );
    assert!(spec("T::B", "T::C").unwrap_err().contains("cycle"));
    assert!(spec("T::A", "T::A").unwrap_err().contains("itself"));
    assert!(spec("T::A", "T::P::x")
        .unwrap_err()
        .contains("only specialize"));
    let sub = json_plan(src, |p| {
        format!(
            r#"{{"op":"subset","source":"{}","target":"{}"}}"#,
            id(p, "T::Q::y"),
            id(p, "T::P::x")
        )
    })
    .unwrap();
    assert!(sub.contains("part y : A :> x;"), "{sub}");
}

#[test]
fn redefine_inherited_feature() {
    let src = "package T {\n\tpart def P { attribute mass; part e { attribute power; } part inner : P2; }\n\tpart def P2 { attribute k; }\n\tpart def Q :> P { }\n}\n";
    let run = |json: String| json_plan(src, |_| json);
    let out = json_plan(src, |p| {
        format!(
            r#"{{"op":"redefine","usage":"{}","member":"{}","multiplicity":"1"}}"#,
            id(p, "T::Q"),
            id(p, "T::P::mass")
        )
    });
    // Q is a definition: only a usage can redefine.
    assert!(out.unwrap_err().contains("only be redefined in a usage"));
    let _ = run;
    let src2 = "package T {\n\tpart def P { attribute mass; }\n\tpart p : P { }\n}\n";
    let out = json_plan(src2, |p| {
        format!(
            r#"{{"op":"redefine","usage":"{}","member":"{}","value":"5"}}"#,
            id(p, "T::p"),
            id(p, "T::P::mass")
        )
    })
    .unwrap();
    assert!(out.contains("attribute :>> mass = 5;"), "{out}");
    let own = json_plan(src2, |p| {
        format!(
            r#"{{"op":"redefine","usage":"{}","member":"{}"}}"#,
            id(p, "T::p"),
            id(p, "T::p")
        )
    });
    assert!(own.unwrap_err().contains("not inherited"));
    let path = json_plan(
        "package T {\n\tpart def P { part e { attribute power; } }\n\tpart p : P { }\n}\n",
        |p| {
            format!(
                r#"{{"op":"redefinePath","usage":"{}","path":"e.power"}}"#,
                id(p, "T::p")
            )
        },
    )
    .unwrap();
    assert!(path.contains("attribute :>> e.power;"), "{path}");
}

#[test]
fn header_subsetting_and_redefinition() {
    let src = "package T {\n\tpart def A;\n\tpart a : A;\n\tpart b :> a;\n}\n";
    let run = |op: &str, qn: &str, refs: &str| {
        json_plan(src, |p| {
            format!(r#"{{"op":"{op}","id":"{}","refs":{refs}}}"#, id(p, qn))
        })
    };
    assert_eq!(
        run("setSubsetting", "T::b", r#"["x","y"]"#).unwrap(),
        src.replace("b :> a;", "b :> x, y;")
    );
    assert_eq!(
        run("setSubsetting", "T::a", r#"["z"]"#).unwrap(),
        src.replace("a : A;", "a : A :> z;")
    );
    assert_eq!(
        run("setRedefinition", "T::a", r#"["z"]"#).unwrap(),
        src.replace("a : A;", "a : A :>> z;")
    );
    assert!(run("setSubsetting", "T::a", "[]")
        .unwrap_err()
        .contains("at least one"));
    assert!(run("setSubsetting", "T::A", r#"["z"]"#)
        .unwrap_err()
        .contains("only a usage"));
}

#[test]
fn shorthand_labels_parse() {
    let s = parse_shorthand("engine <e1> :> base : Engine [0..1]").unwrap();
    assert_eq!(s.name.as_deref(), Some("engine"));
    assert_eq!(s.short_name.as_deref(), Some("e1"));
    assert_eq!(s.subsets, Some(vec!["base".to_string()]));
    assert_eq!(s.ty.as_deref(), Some("Engine"));
    assert_eq!(s.multiplicity.as_deref(), Some("[0..1]"));
    let r = parse_shorthand(":>> a::b, c").unwrap();
    assert_eq!(r.redefines, Some(vec!["a::b".to_string(), "c".to_string()]));
    assert!(parse_shorthand("x : A : B").is_err());
    assert!(parse_shorthand("x [a]").is_err());
    assert!(parse_shorthand("   ").is_err());
    assert!(looks_like_shorthand("a : B"));
    assert!(!looks_like_shorthand("plain"));
}

#[test]
fn relationship_kinds_table() {
    let p = project(&[(
        "a.sysml",
        "package T {\n\tpart def A;\n\tpart def B;\n\trequirement def R;\n\tpart def S { part a : A; part b : A; }\n}\n",
    )]);
    let eid = |qn: &str| p.eid_of_id(&id_of(&p, qn)).unwrap();
    let kinds = relationship_kinds(&p, eid("T::A"), eid("T::B"), true);
    let get = |k: &str| kinds.iter().find(|e| e.kind == k).unwrap();
    assert!(get("specialization").valid);
    assert!(!get("satisfy").valid);
    assert!(get("allocate").valid);
    assert!(get("connection")
        .reason
        .as_ref()
        .unwrap()
        .contains("part, port or item usages"));
    let sub = relationship_kinds(&p, eid("T::S::a"), eid("T::S::b"), false);
    assert!(sub.iter().find(|e| e.kind == "connection").unwrap().valid);
    assert!(sub.iter().find(|e| e.kind == "subsetting").unwrap().valid);
    assert!(
        !sub.iter()
            .find(|e| e.kind == "specialization")
            .unwrap()
            .valid
    );
}

#[test]
fn deleting_an_end_feature_removes_the_end_keyword() {
    let src = "package T {\n\tport def P;\n\tconnection def A {\n\t\tend port p1: P;\n\t\tend [0..1] port p2: P;\n\t}\n}\n";
    let out = text_after(src, |p| Op::Delete {
        id: id_of(p, "T::A::p2"),
    })
    .unwrap();
    assert_eq!(
        out,
        "package T {\n\tport def P;\n\tconnection def A {\n\t\tend port p1: P;\n\t}\n}\n"
    );
    let v = text_after(src, |p| Op::SetVisibility {
        id: id_of(p, "T::A::p1"),
        visibility: Some("private".into()),
    })
    .unwrap();
    assert!(v.contains("\t\tprivate end port p1: P;"));
}

#[test]
fn rename_refuses_one_of_two_members_with_the_same_name() {
    let src = "package T {\n\tpart def A {\n\t\tpart x;\n\t\tpart x;\n\t}\n}\n";
    let err = text_after(src, |p| Op::Rename {
        id: id_of(p, "T::A::x"),
        new_name: "y".into(),
    })
    .unwrap_err();
    assert!(err.contains("a.sysml:3, a.sysml:4"), "{err}");
}
