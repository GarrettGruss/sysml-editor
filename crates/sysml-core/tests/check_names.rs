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
        project("package P {\n item def R;\n item def R;\n part def Q { part x; part y; }\n}\n");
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

fn dups(text: &str) -> Vec<sysml_core::check::Problem> {
    check_project(&project(text), None, false)
        .into_iter()
        .filter(|x| x.code == "duplicate-name")
        .collect()
}

#[test]
fn duplicate_usages_and_parameters_warn_at_the_second() {
    let d = dups("package P {\n part def B;\n part def A {\n  part x : B;\n  part x : B;\n }\n action def D {\n  in markdown : B;\n  out markdown : B;\n }\n}\n");
    assert_eq!(d.len(), 2, "{d:?}");
    assert_eq!(d[0].line, 4);
    assert_eq!(d[0].severity, Severity::Warning);
    assert!(d[0].message.contains("line 4"), "{}", d[0].message);
    assert_eq!(d[1].line, 8);
    assert!(d[1].hint.contains("inout"), "{}", d[1].hint);
}

#[test]
fn short_name_clash_warns() {
    let d = dups("package P { part def A { part <x> p1; part x; } }\n");
    assert_eq!(d.len(), 1, "{d:?}");
}

#[test]
fn allowed_repeats_do_not_warn() {
    let d = dups("package P {\n part def B { part q; }\n part def A { part x; part y : B; part z; }\n part def C :> A { part :>> x; part :>> z; }\n part s : B { part :>> q; part :>> q; }\n alias Al for A;\n import A::*;\n import A::*;\n part def E { in a : B; inout b : B; attribute v; part w; }\n}\n");
    assert!(d.is_empty(), "{d:?}");
}

#[test]
fn official_models_have_no_duplicate_name_warning() {
    let root =
        std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../../fixtures/sysml-v2-release");
    if !root.exists() {
        eprintln!("fixtures absent; skipped");
        return;
    }
    let mut files = Vec::new();
    fn walk(d: &std::path::Path, v: &mut Vec<std::path::PathBuf>) {
        let Ok(rd) = std::fs::read_dir(d) else { return };
        for e in rd.flatten() {
            let p = e.path();
            if p.is_dir() {
                walk(&p, v);
            } else if matches!(
                p.extension().and_then(|x| x.to_str()),
                Some("sysml" | "kerml")
            ) {
                v.push(p);
            }
        }
    }
    walk(&root, &mut files);
    files.sort();
    let mut bad = Vec::new();
    for f in files {
        let Ok(text) = std::fs::read_to_string(&f) else {
            continue;
        };
        let name = f.strip_prefix(&root).unwrap().display().to_string();
        let p = Project::new(
            &[SourceFile {
                uri: format!("file:///w/{name}"),
                file: name.clone(),
                text,
            }],
            &Sidecar::default(),
        );
        for x in check_project(&p, None, false) {
            if x.code == "duplicate-name" {
                bad.push(format!("{name}:{}: {}", x.line + 1, x.message));
            }
        }
    }
    assert!(bad.is_empty(), "{}", bad.join("\n"));
}
