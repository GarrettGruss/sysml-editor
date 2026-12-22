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

/// Projects by name, each with one file and the names of the projects it holds; the first is the
/// edited one. The final texts of the others by name.
struct Net(Vec<(&'static str, &'static str, Vec<&'static str>)>);

impl Net {
    fn file(&self, n: &str) -> SourceFile {
        let p = self.0.iter().find(|p| p.0 == n).unwrap();
        SourceFile {
            uri: format!("file:///{n}/{n}.sysml"),
            file: format!("{n}.sysml"),
            text: p.1.to_string(),
        }
    }
    fn edited(&self) -> Project {
        let f = self.file(self.0[0].0);
        Project::new(&[f], &Sidecar::default())
    }
    fn dependents(&self) -> Dependents {
        let of = |p: &(&str, &str, Vec<&str>)| {
            let mut i = input(p.0, &[], &[], &[]);
            i.sources = vec![self.file(p.0)];
            i.dependencies = p.2.iter().map(|d| self.file(d)).collect();
            i
        };
        Dependents::new(self.0[1..].iter().map(of).collect())
    }
    fn run(&self, op: impl Fn(&Project) -> Op) -> Result<Followed, String> {
        let p = self.edited();
        let plan = p.plan(&op(&p)).map_err(|r| r.refused)?;
        let mut d = self.dependents();
        d.step(&plan).map_err(|r| r.refused)?;
        Ok(d.finish())
    }
    fn rename(&self, qn: &str, new: &str) -> Result<Followed, String> {
        self.run(|p| Op::Rename {
            id: id_of(p, qn),
            new_name: new.into(),
        })
    }
}

fn text_of(f: &Followed, name: &str) -> String {
    let end = format!("/{name}.sysml");
    let found = f.files.iter().find(|x| x.0.ends_with(&end));
    found.map(|x| x.1.clone()).unwrap_or_default()
}

const BASE: &str =
    "package Plant {\n\tpart def Engine { part pump; }\n\tpart def Car { part motor : Engine; }\n}\n";

#[test]
fn a_name_that_comes_through_another_dependent_is_followed() {
    // Mid imports Engine by name and redefines `motor` without a name; Top uses both through Mid.
    let net = Net(vec![
        ("base", BASE, vec![]),
        (
            "mid",
            "package Mid {\n\tpublic import Plant::Engine;\n\tpart def Truck :> Plant::Car { part :>> motor; }\n}\n",
            vec!["base"],
        ),
        (
            "top",
            "package Top {\n\tpart e : Mid::Engine;\n\tpart t : Mid::Truck;\n\tref part m :> t.motor;\n\tref part q :> t.motor.pump;\n}\n",
            vec!["base", "mid"],
        ),
    ]);
    let f = net.rename("Plant::Engine", "Drive").unwrap();
    assert!(text_of(&f, "mid").contains("import Plant::Drive;"));
    assert!(text_of(&f, "top").contains("e : Mid::Drive;"), "{f:?}");
    let f = net.rename("Plant::Car::motor", "drive").unwrap();
    assert!(text_of(&f, "mid").contains(":>> drive;"), "{f:?}");
    let top = text_of(&f, "top");
    assert!(
        top.contains(":> t.drive;") && top.contains(":> t.drive.pump;"),
        "{top}"
    );
    // A delete counts the use that goes through the import Mid loses.
    let f = net
        .run(|p| Op::Delete {
            id: id_of(p, "Plant::Engine"),
        })
        .unwrap();
    let top = f.reports.iter().find(|r| r.name == "top").unwrap();
    // Its type through Mid, and the member of Engine in the chain.
    assert_eq!(top.uses, 2, "{f:?}");
}

#[test]
fn a_diamond_is_followed_once_in_each_project() {
    let net = Net(vec![
        ("base", BASE, vec![]),
        ("left", "package Left { public import Plant::Engine; alias L for Engine; }\n", vec!["base"]),
        ("right", "package Right { public import Plant::*; part r : Engine; }\n", vec!["base"]),
        (
            "top",
            "package Top {\n\tpart a : Left::Engine;\n\tpart b : Right::Engine;\n\tpart c : Left::L;\n}\n",
            vec!["base", "left", "right"],
        ),
    ]);
    let f = net.rename("Plant::Engine", "a b").unwrap();
    assert_eq!(f.edits.len(), 3);
    assert!(text_of(&f, "left").contains("import Plant::'a b'; alias L for 'a b';"));
    assert!(text_of(&f, "right").contains("r : 'a b';"));
    let top = text_of(&f, "top");
    assert!(top.contains("Left::'a b'") && top.contains("Right::'a b'"));
    assert!(top.contains("Left::L;"), "{top}");
}

#[test]
fn a_renamed_package_is_followed_in_imports_and_names() {
    let net = Net(vec![
        ("base", BASE, vec![]),
        (
            "top",
            "package Top {\n\tprivate import Plant::*;\n\tprivate import Plant::Car::**;\n\tpart a : Plant::Engine;\n}\n",
            vec!["base"],
        ),
    ]);
    let f = net.rename("Plant", "My Plant").unwrap();
    let top = text_of(&f, "top");
    assert!(top.contains("import 'My Plant'::*;"), "{top}");
    assert!(top.contains("import 'My Plant'::Car::**;"), "{top}");
    assert!(top.contains("a : 'My Plant'::Engine;"), "{top}");
}

#[test]
fn a_new_name_that_a_dependent_already_has_is_refused() {
    // Whichever file comes first, and whether or not a reference shows it.
    for name in ["aaa", "zzz"] {
        let net = Net(vec![
            ("base", BASE, vec![]),
            (
                name,
                "package Other;\npackage Use { part e : Plant::Engine; }\n",
                vec!["base"],
            ),
        ]);
        let e = net.rename("Plant", "Other").unwrap_err();
        assert!(e.contains(&format!("Project {name} cannot follow")), "{e}");
        assert!(net.rename("Plant", "Free").is_ok());
    }
}

#[test]
fn an_element_of_the_same_name_in_another_dependency_is_not_taken_for_it() {
    let net = Net(vec![
        ("base", BASE, vec![]),
        (
            "top",
            "package Top { part e : Plant::Engine; }\n",
            vec!["base", "other"],
        ),
        ("other", "package Plant { part def Engine; }\n", vec![]),
    ]);
    let e = net.rename("Plant::Engine", "Drive").unwrap_err();
    assert!(e.contains("also declared at other.sysml:1"), "{e}");
}

#[test]
fn a_dependent_file_with_a_syntax_error_is_reported() {
    let net = Net(vec![
        ("base", BASE, vec![]),
        (
            "bad",
            "package Bad { part e : Plant::Engine; part ; def }\n",
            vec!["base"],
        ),
    ]);
    let f = net.rename("Plant::Engine", "Drive").unwrap();
    assert!(f.edits.is_empty());
    assert_eq!(f.reports[0].not_examined, ["file:///bad/bad.sysml"]);
    // A file that does not have the name is no news.
    let f = net.rename("Plant::Car", "Auto").unwrap();
    assert!(f.reports.is_empty(), "{f:?}");
}

#[test]
fn a_rename_with_other_properties_is_checked_in_the_dependents_too() {
    let run = |top: &'static str| {
        let net = Net(vec![("base", BASE, vec![]), ("top", top, vec!["base"])]);
        let ops = crate::apply::parse_ops(
            r#"[{"tool":"sysml_set_element_properties","args":{"element":"Plant::Engine","name":"Drive","documentation":"Drives."}}]"#,
        )
        .unwrap();
        crate::apply::run_ops_following(
            "file:///base/",
            vec![net.file("base")],
            Vec::new(),
            Vec::new(),
            &Sidecar::default(),
            &ops,
            true,
            Some(net.dependents()),
        )
        .map_err(|e| e.error)
    };
    let done = run("package Top { private import Plant::*; part e : Engine; }\n").unwrap();
    assert!(done.follows);
    let top = done.files.iter().find(|f| f.0.ends_with("top.sysml"));
    assert!(top.unwrap().1.contains("e : Drive;"));
    // `Drive` in Top is Top's own: the reference would change what it means.
    let e = run("package Top { private import Plant::*; part def Drive; part e : Engine; }\n");
    assert!(e.err().unwrap().contains("Project top cannot follow"));
}

#[test]
fn the_diagrams_that_show_a_deleted_element_are_named() {
    let v2 = r#"{"version":2,"kind":"general","root":{"hint":"App"},"sources":[],"nodes":[{"key":"n1","hint":"Lib::Wheel::size"}],"edges":[]}"#;
    let mk = || {
        let a = [("a/app.sysml", "package App;\n")];
        vec![input(
            "A",
            &a,
            &[("b/lib.sysml", B)],
            &[("a/two.sysmld", v2)],
        )]
    };
    let pb = project(&[("b/lib.sysml", B)]);
    let of = |qn: &str| match pb.follow_of_delete(&id_of(&pb, qn)) {
        Some(Followable::Delete { uri, start, end }) => {
            Dependents::preview_delete(mk(), &uri, start, end)
        }
        _ => panic!(),
    };
    assert_eq!(of("Lib::Wheel")[0].diagrams, ["file:///a/two.sysmld"]);
    assert!(of("Lib::Axle").is_empty());
}

const LIST: &str = "[[diagram]]\npath = \"w.sysmld\"\nkind = \"general\"\nroot = \"App\"\nelements = [\"Lib::Wheel\", \"Lib::Axle\"]\n";

#[test]
fn a_rename_follows_the_names_in_the_list_of_a_dependent_in_one_plan() {
    let a = "package App {\n\tpart car : Lib::Wheel;\n}\n";
    let (out, first) = follow(
        &[("a/app.sysml", a)],
        "Lib::Wheel",
        "Tyre",
        &[("a/diagrams.toml", LIST)],
    )
    .unwrap();
    let t = &out["a/diagrams.toml"];
    assert!(t.contains("\"Lib::Tyre\", \"Lib::Axle\""), "{t}");
    assert!(first.diagram_list_notes.is_empty());
    let pat = LIST.replace("\"Lib::Wheel\", ", "\"Lib::Wh*\", ");
    let (_, done) = follow(
        &[("a/app.sysml", a)],
        "Lib::Wheel",
        "Tyre",
        &[("a/diagrams.toml", &pat)],
    )
    .unwrap();
    // The pattern matched Wheel and no longer matches the new name.
    assert_eq!(
        done.diagram_list_notes.len(),
        1,
        "{:?}",
        done.diagram_list_notes
    );
    assert!(done.diagram_list_notes[0].starts_with("In project A:"));
    assert!(done.diagram_list_notes[0].contains("Lib::Wh*"));
    // One plan, one undo: the list and its old text are in the plan of the edited project.
    let pb = project(&[("b/lib.sysml", B)]);
    let mut plan = pb
        .plan(&Op::Rename {
            id: id_of(&pb, "Lib::Wheel"),
            new_name: "Tyre".into(),
        })
        .unwrap();
    first.merge_into(&mut plan);
    assert!(plan
        .diagram_updates
        .iter()
        .any(|u| u.uri.ends_with("diagrams.toml")));
    assert!(plan
        .sources
        .iter()
        .any(|s| s.uri.ends_with("diagrams.toml")));
    assert_eq!(plan.diagram_list_notes.len(), 0);
}

#[test]
fn a_list_with_unsaved_changes_is_followed_from_its_editor_text() {
    let unsaved = LIST.replace("Lib::Axle", "Lib::Wheel::size");
    let a = "package App {\n\tpart car : Lib::Wheel;\n}\n";
    let (out, done) = follow(
        &[("a/app.sysml", a)],
        "Lib::Wheel",
        "Tyre",
        &[("a/diagrams.toml", &unsaved)],
    )
    .unwrap();
    assert!(out["a/diagrams.toml"].contains("Lib::Tyre::size"));
    let src = done
        .sources
        .iter()
        .find(|s| s.uri.ends_with("diagrams.toml"))
        .unwrap();
    assert_eq!(
        src.hash,
        source_of("file:///a/diagrams.toml", &unsaved).hash
    );
}

#[test]
fn a_dependent_without_a_list_gets_no_list_change() {
    let a = "package App {\n\tpart car : Lib::Wheel;\n}\n";
    let (_, done) = follow(&[("a/app.sysml", a)], "Lib::Wheel", "Tyre", &[]).unwrap();
    assert!(done.diagram_updates.is_empty() && done.diagram_list_notes.is_empty());
}

#[test]
fn a_delete_drops_the_deleted_names_from_the_list_of_a_dependent() {
    let a = "package App {\n\tpart car : Lib::Wheel;\n}\n";
    let list = LIST.replace("\"Lib::Axle\"", "\"Lib::Axle\", \"Lib::Wh*\"");
    let pb = project(&[("b/lib.sysml", B)]);
    let plan = pb
        .plan(&Op::Delete {
            id: id_of(&pb, "Lib::Wheel"),
        })
        .unwrap();
    let mut deps = Dependents::new(vec![input(
        "A",
        &[("a/app.sysml", a)],
        &[("b/lib.sysml", B)],
        &[("a/diagrams.toml", &list)],
    )]);
    deps.step(&plan).unwrap();
    let done = deps.finish();
    let t = &done
        .files
        .iter()
        .find(|f| f.0.ends_with("diagrams.toml"))
        .unwrap()
        .1;
    assert!(!t.contains("\"Lib::Wheel\""), "{t}");
    assert!(t.contains("Lib::Axle"));
    // The pattern matches nothing now; the uses the dependent keeps are in the report.
    assert!(
        done.diagram_list_notes
            .iter()
            .any(|n| n.contains("Lib::Wh*")),
        "{:?}",
        done.diagram_list_notes
    );
    assert_eq!(done.reports[0].uses, 1);
}

#[test]
fn find_replace_of_names_follows_like_a_rename_and_text_only_does_not() {
    let pb = project(&[("b/lib.sysml", B)]);
    let op = |scope: &str| Op::FindReplace {
        find: "Wheel".into(),
        replace: "Tyre".into(),
        scope: Some(scope.into()),
        match_case: None,
        whole_word: None,
        only: None,
    };
    let plan = pb.plan(&op("names")).unwrap();
    assert_eq!(plan.follows.len(), 1);
    let a = "package App {\n\tpart car : Lib::Wheel;\n}\n";
    let mut deps = Dependents::new(vec![input(
        "A",
        &[("a/app.sysml", a)],
        &[("b/lib.sysml", B)],
        &[],
    )]);
    deps.step(&plan).unwrap();
    let done = deps.finish();
    assert_eq!(done.reports[0].references, 1);
    assert!(done.files[0].1.contains("Lib::Tyre"), "{:?}", done.files);
    // Text in documentation alone follows nowhere.
    let with_doc = "package Lib {\n\tpart def Wheel { doc /* a Wheel here */ }\n}\n";
    let pd = project(&[("b/lib.sysml", with_doc)]);
    let plan = pd.plan(&op("documentation")).unwrap();
    assert!(plan.follows.is_empty());
}

#[test]
fn find_replace_follows_several_names_in_one_reference() {
    let b = "package MotorLib {\n\tpart def Motor { part motorShaft; }\n\tpart def Axle;\n}\n";
    let pb = project(&[("b/lib.sysml", b)]);
    let plan = pb
        .plan(&Op::FindReplace {
            find: "motor".into(),
            replace: "engine".into(),
            scope: Some("names".into()),
            match_case: None,
            whole_word: None,
            only: None,
        })
        .unwrap();
    let a = "package App {\n\tpart m : MotorLib::Motor;\n\tref part s :> m.motorShaft;\n\tref part t :> MotorLib::Motor::motorShaft;\n}\n";
    let v1 = r#"{"version":1,"kind":"general","root":"App","sources":[],"nodes":[{"id":"n1","ref":"MotorLib::Motor::motorShaft","x":0,"y":0}],"edges":[]}"#;
    let v2 = r#"{"version":2,"kind":"general","root":{"hint":"App"},"sources":[],"nodes":[{"key":"n1","hint":"MotorLib::Motor::motorShaft"}],"edges":[]}"#;
    let mut deps = Dependents::new(vec![input(
        "A",
        &[("a/app.sysml", a)],
        &[("b/lib.sysml", b)],
        &[("a/one.sysmld", v1), ("a/two.sysmld", v2)],
    )]);
    deps.step(&plan).map_err(|r| r.refused).unwrap();
    let done = deps.finish();
    assert_eq!(done.reports[0].references, 6);
    let all: String = done.files.iter().map(|f| f.1.as_str()).collect();
    assert!(!all.to_lowercase().contains("motor"), "{all}");
}

#[test]
fn a_rename_leaves_the_diagram_nodes_of_an_own_element_with_the_same_name() {
    let b = "package Core {\n\tpart def Frame;\n\tpart def Leg;\n}\n";
    let a = "package Core {\n\tpart def Frame;\n}\n";
    let d = r#"{"version":1,"kind":"general","root":"Core","sources":[],"nodes":[{"id":"n1","ref":"Core::Frame","x":0,"y":0},{"id":"n2","ref":"Core::Leg","x":0,"y":0}],"edges":[]}"#;
    let pb = project(&[("b/lib.sysml", b)]);
    let after = |qn: &str, new: &str| {
        let plan = pb
            .plan(&Op::Rename {
                id: id_of(&pb, qn),
                new_name: new.into(),
            })
            .unwrap();
        let mut deps = Dependents::new(vec![input(
            "A",
            &[("a/app.sysml", a)],
            &[("b/lib.sysml", b)],
            &[("a/one.sysmld", d)],
        )]);
        deps.step(&plan).map_err(|r| r.refused).unwrap();
        deps.finish().files
    };
    assert!(after("Core::Frame", "Chassis").is_empty());
    // The package: only the node of the dependency's element follows.
    let files = after("Core", "Kern");
    assert!(files[0].1.contains("Kern::Leg"), "{files:?}");
    assert!(files[0].1.contains("\"Core::Frame\""), "{files:?}");
}

#[test]
fn a_reference_to_an_own_element_with_the_same_name_does_not_block_a_rename() {
    let b = "package Core {\n\tpart def Frame;\n}\n";
    let a = "package Core {\n\tpart def Frame;\n\tpart def Body :> Frame;\n\tpart c : Core::Frame;\n}\n";
    let pb = project(&[("b/lib.sysml", b)]);
    let plan = pb
        .plan(&Op::Rename {
            id: id_of(&pb, "Core::Frame"),
            new_name: "Chassis".into(),
        })
        .unwrap();
    let mut deps = Dependents::new(vec![input(
        "A",
        &[("a/app.sysml", a)],
        &[("b/lib.sysml", b)],
        &[],
    )]);
    deps.step(&plan).map_err(|r| r.refused).unwrap();
    assert!(deps.finish().edits.is_empty());
    // Nor is it a use that a delete leaves behind.
    let plan = pb
        .plan(&Op::Delete {
            id: id_of(&pb, "Core::Frame"),
        })
        .unwrap();
    let mut deps = Dependents::new(vec![input(
        "A",
        &[("a/app.sysml", a)],
        &[("b/lib.sysml", b)],
        &[],
    )]);
    deps.step(&plan).map_err(|r| r.refused).unwrap();
    assert!(deps.finish().reports.is_empty());
}
