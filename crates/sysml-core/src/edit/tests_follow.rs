//! Rename and delete followed into the open projects that depend on the edited one (D247).

use super::tests::{id_of, project};
use super::*;

const B: &str = "package Lib {\n\tpart def Wheel { attribute size : Integer; }\n\tpart def Axle { part w : Wheel; }\n}\n";

fn input(
    name: &str,
    a: &[(&str, &str)],
    b: &[(&str, &str)],
    diagrams: &[(&str, &str)],
) -> DependentInput {
    let mk = |list: &[(&str, &str)]| -> Vec<SourceFile> {
        list.iter()
            .map(|(u, t)| SourceFile {
                uri: format!("file:///{u}"),
                file: u.to_string(),
                text: t.to_string(),
            })
            .collect()
    };
    DependentInput {
        name: name.to_string(),
        root: "/a".to_string(),
        sources: mk(a),
        dependencies: mk(b),
        diagrams: diagrams
            .iter()
            .map(|(u, t)| (format!("file:///{u}"), t.to_string()))
            .collect(),
        sidecar: Sidecar::default(),
    }
}

/// Rename `qn` in project B (`b`) and follow it in dependent A (`a`): the new texts of A's files.
fn follow(
    a: &[(&str, &str)],
    qn: &str,
    new: &str,
    diagrams: &[(&str, &str)],
) -> Result<(HashMap<String, String>, Followed), String> {
    let pb = project(&[("b/lib.sysml", B)]);
    let plan = pb
        .plan(&Op::Rename {
            id: id_of(&pb, qn),
            new_name: new.into(),
        })
        .map_err(|r| r.refused)?;
    assert_eq!(plan.follows.len(), 1);
    let mut deps = Dependents::new(vec![input("A", a, &[("b/lib.sysml", B)], diagrams)]);
    deps.step(&plan).map_err(|r| r.refused)?;
    let done = deps.finish();
    let mut out = HashMap::new();
    for (u, t) in &done.files {
        out.insert(u.trim_start_matches("file:///").to_string(), t.clone());
    }
    Ok((out, done))
}

#[test]
fn rename_follows_a_type_reference_and_an_import() {
    let a = "package App {\n\tprivate import Lib::*;\n\tpart car : Lib::Wheel;\n\tpart spare : Wheel;\n}\n";
    let (out, done) = follow(&[("a/app.sysml", a)], "Lib::Wheel", "Tyre", &[]).unwrap();
    assert_eq!(
        out["a/app.sysml"],
        "package App {\n\tprivate import Lib::*;\n\tpart car : Lib::Tyre;\n\tpart spare : Tyre;\n}\n"
    );
    assert_eq!(done.reports[0].references, 2);
    assert_eq!(done.reports[0].name, "A");
}

#[test]
fn rename_follows_an_alias_and_a_feature_chain() {
    let a = "package App {\n\talias W for Lib::Wheel;\n\tpart ax : Lib::Axle;\n\tpart x : W;\n\tref part y :> ax.w;\n}\n";
    let (out, _) = follow(&[("a/app.sysml", a)], "Lib::Wheel", "Tyre", &[]).unwrap();
    assert!(out["a/app.sysml"].contains("alias W for Lib::Tyre;"));
    let (out, _) = follow(&[("a/app.sysml", a)], "Lib::Axle::w", "tyre", &[]).unwrap();
    assert!(out["a/app.sysml"].contains("ax.tyre"));
}

#[test]
fn rename_follows_an_implicit_redefinition() {
    let a = "package App {\n\tpart def Truck :> Lib::Axle {\n\t\tpart :>> w;\n\t}\n}\n";
    let (out, _) = follow(&[("a/app.sysml", a)], "Lib::Axle::w", "tyre", &[]).unwrap();
    let t = &out["a/app.sysml"];
    assert!(t.contains(":>> tyre;"), "{t}");
}

#[test]
fn rename_is_refused_by_the_dependent_that_would_capture_a_name() {
    // `Tyre` in A is its own definition; after the rename `part car : Tyre` is not what `Wheel` was.
    let a = "package App {\n\tprivate import Lib::*;\n\tpart def Tyre;\n\tpart car : Wheel;\n}\n";
    let e = follow(&[("a/app.sysml", a)], "Lib::Wheel", "Tyre", &[]).unwrap_err();
    assert!(e.contains("Project A cannot follow"), "{e}");
}

#[test]
fn rename_ignores_a_dependent_that_does_not_hold_the_file() {
    let pb = project(&[("b/lib.sysml", B)]);
    let plan = pb
        .plan(&Op::Rename {
            id: id_of(&pb, "Lib::Wheel"),
            new_name: "Tyre".into(),
        })
        .unwrap();
    let mut deps = Dependents::new(vec![input(
        "A",
        &[("a/app.sysml", "package App;\n")],
        &[],
        &[],
    )]);
    deps.step(&plan).unwrap();
    assert!(deps.finish().edits.is_empty());
}

#[test]
fn rename_follows_the_names_in_diagrams_of_the_dependent() {
    let v1 = r#"{"version":1,"kind":"general","root":"App","sources":[],"nodes":[{"id":"n1","ref":"Lib::Wheel","x":0,"y":0}],"edges":[]}"#;
    let v2 = r#"{"version":2,"kind":"general","root":{"hint":"App"},"sources":[],"nodes":[{"key":"n1","hint":"Lib::Wheel::size"}],"edges":[]}"#;
    let a = "package App {\n\tpart car : Lib::Wheel;\n}\n";
    let (out, done) = follow(
        &[("a/app.sysml", a)],
        "Lib::Wheel",
        "Tyre",
        &[("a/one.sysmld", v1), ("a/two.sysmld", v2)],
    )
    .unwrap();
    assert!(
        out["a/one.sysmld"].contains("Lib::Tyre"),
        "{}",
        out["a/one.sysmld"]
    );
    assert!(
        out["a/two.sysmld"].contains("Lib::Tyre::size"),
        "{}",
        out["a/two.sysmld"]
    );
    assert_eq!(done.diagram_updates.len(), 2);
}

#[test]
fn a_chain_of_projects_sees_the_updated_middle_project() {
    // C <- B <- A: B follows first, A then reads B's new text.
    let c = "package Base { part def Engine; }\n";
    let b = "package Mid {\n\talias E for Base::Engine;\n}\n";
    let a = "package Top {\n\tpart e : Mid::E;\n}\n";
    let pc = project(&[("c/base.sysml", c)]);
    let plan = pc
        .plan(&Op::Rename {
            id: id_of(&pc, "Base::Engine"),
            new_name: "Motor".into(),
        })
        .unwrap();
    let mk = |u: &str, t: &str| SourceFile {
        uri: format!("file:///{u}"),
        file: u.into(),
        text: t.into(),
    };
    let mut ib = input("B", &[], &[], &[]);
    ib.sources = vec![mk("b/mid.sysml", b)];
    ib.dependencies = vec![mk("c/base.sysml", c)];
    let mut ia = input("A", &[], &[], &[]);
    ia.sources = vec![mk("a/top.sysml", a)];
    ia.dependencies = vec![mk("c/base.sysml", c), mk("b/mid.sysml", b)];
    let mut deps = Dependents::new(vec![ib, ia]);
    deps.step(&plan).unwrap();
    let done = deps.finish();
    assert_eq!(done.edits.len(), 1);
    assert!(done.files[0].1.contains("for Base::Motor"));
}

#[test]
fn delete_removes_imports_and_counts_the_uses_in_a_dependent() {
    let a = "package App {\n\tprivate import Lib::Wheel;\n\tpart car : Lib::Wheel;\n\tpart spare : Lib::Wheel;\n}\n";
    let pb = project(&[("b/lib.sysml", B)]);
    let plan = pb
        .plan(&Op::Delete {
            id: id_of(&pb, "Lib::Wheel"),
        })
        .unwrap();
    assert_eq!(plan.follows.len(), 1);
    let mut deps = Dependents::new(vec![input(
        "A",
        &[("a/app.sysml", a)],
        &[("b/lib.sysml", B)],
        &[],
    )]);
    deps.step(&plan).unwrap();
    let done = deps.finish();
    let r = &done.reports[0];
    assert_eq!((r.uses, r.imports), (2, 1));
    assert!(!done.files[0].1.contains("import Lib::Wheel"));
    let Some(Followable::Delete { uri, start, end }) = plan.follows.first() else {
        panic!()
    };
    let seen = Dependents::preview_delete(
        vec![input(
            "A",
            &[("a/app.sysml", a)],
            &[("b/lib.sysml", B)],
            &[],
        )],
        uri,
        *start,
        *end,
    );
    assert_eq!(seen[0].uses, 2);
}

#[test]
fn apply_ops_keeps_the_dependents_texts_current_for_the_next_step() {
    // Two renames in a row: the second follows the name the first left in the dependent.
    let a = "package App {\n\tpart car : Lib::Wheel;\n}\n";
    let ops = crate::apply::parse_ops(
        r#"[{"tool":"sysml_rename_element","args":{"element":"Lib::Wheel","newName":"Tyre"}},
            {"tool":"sysml_rename_element","args":{"element":"Lib::Tyre","newName":"Rim"}}]"#,
    )
    .unwrap();
    let mk = |t: &str| {
        vec![SourceFile {
            uri: "file:///b/lib.sysml".into(),
            file: "lib.sysml".into(),
            text: t.into(),
        }]
    };
    let deps = Dependents::new(vec![input(
        "A",
        &[("a/app.sysml", a)],
        &[("b/lib.sysml", B)],
        &[],
    )]);
    let done = crate::apply::run_ops_following(
        "file:///b/",
        mk(B),
        Vec::new(),
        Vec::new(),
        &Sidecar::default(),
        &ops,
        true,
        Some(deps),
    )
    .unwrap();
    let app = done
        .files
        .iter()
        .find(|f| f.0.ends_with("app.sysml"))
        .unwrap();
    assert!(app.1.contains("Lib::Rim"), "{}", app.1);
    assert_eq!(done.followed[0].references, 2);
    assert!(done.plan.edits.iter().any(|e| e.uri.ends_with("app.sysml")));
}
