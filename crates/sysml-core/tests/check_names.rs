//! `sysml check`: duplicate definition names and paths through redefined parts.
use sysml_core::check::check_project;
use sysml_core::edit::{Project, SourceFile};
use sysml_core::ids::Sidecar;
use sysml_core::validate::Severity;

fn project(text: &str) -> Project {
    let f = SourceFile {
        uri: "file:///w/a.sysml".into(),
        file: "a.sysml".into(),
        text: text.into(),
    };
    Project::new(&[f], &Sidecar::default())
}

#[test]
fn duplicate_definitions_in_a_package_warn() {
    let p =
        project("package P {\n item def R;\n item def R;\n part def Q { part x; part x; }\n}\n");
    let probs = check_project(&p, None, false);
    let d: Vec<_> = probs
        .iter()
        .filter(|x| x.code == "duplicate-name")
        .collect();
    assert_eq!(d.len(), 1, "{probs:?}");
    assert_eq!(d[0].line, 2);
    assert_eq!(d[0].severity, Severity::Warning);
}

#[test]
fn dotted_path_through_redefined_part_resolves_like_double_colon() {
    let p = project("package P { part def H; action def T; part def S {\n part host : H;\n part :>> host { perform action a : T; perform action b : T; }\n first host.a then host.b;\n message m from host.a to host.b;\n first host::a then host::b;\n} }\n");
    let probs = check_project(&p, None, false);
    assert!(probs.is_empty(), "{probs:?}");
}

#[test]
fn keyword_as_name_error_says_how_to_quote() {
    let p = project("package P { attribute state : String; }\n");
    let probs = check_project(&p, None, false);
    assert!(
        probs
            .iter()
            .any(|x| x.message.contains("reserved keyword") && x.message.contains("'state'")),
        "{probs:?}"
    );
}

#[test]
fn keyword_in_parameter_name_says_how_to_quote() {
    let p = project("package P { action def A { in type : String; } }\n");
    let probs = check_project(&p, None, false);
    assert!(
        probs.iter().any(|x| x.message.contains("'type'")),
        "{probs:?}"
    );
}

#[test]
fn no_keyword_hint_for_an_unrelated_error() {
    let p = project("package P { part def D { ref part : D = ; } }\n");
    let probs = check_project(&p, None, false);
    assert!(!probs.is_empty());
    assert!(
        probs
            .iter()
            .all(|x| !x.message.contains("reserved keyword")),
        "{probs:?}"
    );
}

#[test]
fn duplicate_definitions_split_across_files_warn() {
    let f = |n: &str, t: &str| SourceFile {
        uri: format!("file:///w/{n}"),
        file: n.into(),
        text: t.into(),
    };
    let p = Project::new(
        &[
            f("a.sysml", "package P { item def R; part def Ok; }\n"),
            f("b.sysml", "package P { item def R; part def Other; }\n"),
        ],
        &Sidecar::default(),
    );
    let d: Vec<_> = check_project(&p, None, false)
        .into_iter()
        .filter(|x| x.code == "duplicate-name")
        .collect();
    assert_eq!(d.len(), 1, "{d:?}");
    assert_eq!(d[0].file, "b.sysml");
}
