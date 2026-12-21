//! Unit tests of the package operations: export, import, find and replace.

use super::tests::{apply, id_of, project};
use super::*;

const FLEET: &str = "package Fleet {\n    private import ScalarValues::*;\n    doc /* The Wheel fleet. */\n    package Tools {\n        part def Hammer;\n        part kit : Hammer;\n    }\n    part def Car { part tool : Tools::Hammer; attribute w : Real; }\n}\n";

#[test]
fn export_moves_a_nested_package_and_rewrites_qualified_references() {
    let p = project(&[("fleet.sysml", FLEET)]);
    let plan = p
        .plan(&Op::ExportPackage {
            id: id_of(&p, "Fleet::Tools"),
            target_uri: "file:///Tools.sysml".into(),
            mode: None,
        })
        .unwrap();
    assert_eq!(plan.new_files.len(), 1);
    assert_eq!(plan.new_files[0].uri, "file:///Tools.sysml");
    assert!(
        plan.new_files[0].text.starts_with("package Tools {"),
        "{}",
        plan.new_files[0].text
    );
    assert!(plan.new_files[0].text.ends_with("}\n"));
    let out = apply(&p, &plan).remove("fleet.sysml").unwrap();
    assert!(!out.contains("package Tools"), "{out}");
    assert!(out.contains("part tool : Tools::Hammer;"), "{out}");
}

#[test]
fn export_copy_keeps_the_declaration_and_refuses_top_level_copies() {
    let p = project(&[("fleet.sysml", FLEET)]);
    let plan = p
        .plan(&Op::ExportPackage {
            id: id_of(&p, "Fleet::Tools"),
            target_uri: "file:///Tools.sysml".into(),
            mode: Some("copy".into()),
        })
        .unwrap();
    assert!(plan.edits.is_empty());
    assert_eq!(plan.new_files.len(), 1);
    let err = p
        .plan(&Op::ExportPackage {
            id: id_of(&p, "Fleet"),
            target_uri: "file:///Fleet.sysml".into(),
            mode: Some("copy".into()),
        })
        .unwrap_err();
    assert!(err.refused.contains("declare it twice"), "{}", err.refused);
}

#[test]
fn export_refuses_bad_targets() {
    let p = project(&[("fleet.sysml", FLEET)]);
    let op = |id: &str, uri: &str| Op::ExportPackage {
        id: id_of(&p, id),
        target_uri: uri.into(),
        mode: None,
    };
    let e = p.plan(&op("Fleet::Tools", "file:///x.txt")).unwrap_err();
    assert!(e.refused.contains("extension"), "{}", e.refused);
    let e = p
        .plan(&op("Fleet::Tools", "file:///fleet.sysml"))
        .unwrap_err();
    assert!(e.refused.contains("already exists"), "{}", e.refused);
    let e = p.plan(&op("Fleet::Car", "file:///c.sysml")).unwrap_err();
    assert!(e.refused.contains("not a package"), "{}", e.refused);
}

#[test]
fn import_adds_a_private_wildcard_import_once() {
    let p = project(&[(
        "a.sysml",
        "package A { part def X; }\npackage B {\n    part def Y;\n}\n",
    )]);
    let op = || Op::ImportPackage {
        owner: id_of(&p, "B"),
        target: id_of(&p, "A"),
    };
    let plan = p.plan(&op()).unwrap();
    let out = apply(&p, &plan).remove("a.sysml").unwrap();
    assert!(out.contains("private import A::*;"), "{out}");
    let p2 = project(&[("a.sysml", &out)]);
    let e = p2
        .plan(&Op::ImportPackage {
            owner: id_of(&p2, "B"),
            target: id_of(&p2, "A"),
        })
        .unwrap_err();
    assert!(e.refused.contains("already imports"), "{}", e.refused);
    let e = p
        .plan(&Op::ImportPackage {
            owner: id_of(&p, "B"),
            target: id_of(&p, "B"),
        })
        .unwrap_err();
    assert!(e.refused.contains("itself"), "{}", e.refused);
}

fn fr(find: &str, replace: &str, scope: &str) -> Op {
    Op::FindReplace {
        find: find.into(),
        replace: replace.into(),
        scope: Some(scope.into()),
        match_case: None,
        whole_word: None,
        only: None,
    }
}

#[test]
fn find_replace_renames_names_and_references() {
    let p = project(&[("fleet.sysml", FLEET)]);
    let plan = p.plan(&fr("Hammer", "Mallet", "names")).unwrap();
    let out = apply(&p, &plan).remove("fleet.sysml").unwrap();
    assert!(out.contains("part def Mallet;"), "{out}");
    assert!(out.contains("part kit : Mallet;"), "{out}");
    assert!(out.contains("Tools::Mallet"), "{out}");
    assert_eq!(plan.sidecar.len(), 1);
}

#[test]
fn find_replace_documentation_only_touches_comment_text() {
    let p = project(&[("fleet.sysml", FLEET)]);
    let plan = p
        .plan(&fr("Wheel fleet", "Car fleet", "documentation"))
        .unwrap();
    let out = apply(&p, &plan).remove("fleet.sysml").unwrap();
    assert!(out.contains("/* The Car fleet. */"), "{out}");
    let e = p
        .plan(&fr("Hammer", "Mallet", "documentation"))
        .unwrap_err();
    assert_eq!(e.refused, "Nothing to replace.");
}

#[test]
fn find_replace_options_and_refusals() {
    let p = project(&[("fleet.sysml", FLEET)]);
    let mut op = fr("hammer", "Mallet", "names");
    if let Op::FindReplace { match_case, .. } = &mut op {
        *match_case = Some(true);
    }
    assert_eq!(p.plan(&op).unwrap_err().refused, "Nothing to replace.");
    let mut op = fr("Hamm", "Mallet", "names");
    if let Op::FindReplace { whole_word, .. } = &mut op {
        *whole_word = Some(true);
    }
    assert_eq!(p.plan(&op).unwrap_err().refused, "Nothing to replace.");
    assert_eq!(
        p.plan(&fr("", "x", "names")).unwrap_err().refused,
        "Give the text to find."
    );
    assert!(p
        .plan(&fr("Hammer", "a\nb", "names"))
        .unwrap_err()
        .refused
        .contains("single line"));
    let e = p.plan(&fr("Car", "Tools", "names")).unwrap_err();
    assert!(e.refused.contains("Cannot replace"), "{}", e.refused);
}

#[test]
fn find_replace_preview_lists_items_and_clashes() {
    let p = project(&[("fleet.sysml", FLEET)]);
    let o = FindReplaceOptions {
        find: "Hammer".into(),
        replace: "Mallet".into(),
        ..FindReplaceOptions::default()
    };
    let FindReplacePreview::Items { items, .. } = p.preview_find_replace(&o) else {
        panic!("expected items");
    };
    assert_eq!(items.len(), 1);
    assert_eq!(items[0].id, "name:Fleet::Tools::Hammer");
    let clash = FindReplaceOptions {
        find: "Car".into(),
        replace: "Tools".into(),
        ..FindReplaceOptions::default()
    };
    match p.preview_find_replace(&clash) {
        FindReplacePreview::Refused { clashes, .. } => assert_eq!(clashes.unwrap().len(), 1),
        other => panic!("{other:?}"),
    }
}

#[test]
fn export_clash_refusal_says_it_becomes_top_level_and_suggests_a_rename() {
    let src = "package Fleet {\n    package UseCases { part def A; }\n}\npackage UseCases;\n";
    let p = project(&[("fleet.sysml", src)]);
    let err = p
        .plan(&Op::ExportPackage {
            id: id_of(&p, "Fleet::UseCases"),
            target_uri: "file:///UseCases2.sysml".into(),
            mode: None,
        })
        .unwrap_err();
    assert!(
        err.refused.contains("top-level package")
            && err.refused.contains("clash with UseCases")
            && err.refused.contains("Rename"),
        "{}",
        err.refused
    );
}
