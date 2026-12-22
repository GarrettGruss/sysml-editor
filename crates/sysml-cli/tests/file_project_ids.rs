use assert_cmd::Command;
use serde_json::Value;
use std::path::{Path, PathBuf};

fn repo(tag: &str) -> PathBuf {
    let p = std::env::temp_dir().join(format!("sysml-fproj-{}-{tag}", std::process::id()));
    let _ = std::fs::remove_dir_all(&p);
    std::fs::create_dir_all(p.join("arch/logical")).unwrap();
    std::fs::create_dir_all(p.join("other")).unwrap();
    std::fs::write(
        p.join("arch/sysml.toml"),
        "[project]\nname = \"arch\"\nversion = \"0.1.0\"\n",
    )
    .unwrap();
    std::fs::write(
        p.join("other/sysml.toml"),
        "[project]\nname = \"other\"\nversion = \"0.1.0\"\n",
    )
    .unwrap();
    std::fs::write(
        p.join("arch/logical/a.sysml"),
        "package   A {part def X;}\n",
    )
    .unwrap();
    std::fs::write(p.join("other/b.sysml"), "package   B {part def Y;}\n").unwrap();
    p
}

fn sysml(dir: &Path, args: &[&str]) -> (i32, String) {
    let out = Command::cargo_bin("sysml")
        .unwrap()
        .current_dir(dir)
        .args(args)
        .output()
        .unwrap();
    (
        out.status.code().unwrap(),
        String::from_utf8_lossy(&out.stdout).into_owned(),
    )
}

#[test]
fn fmt_uses_the_project_of_the_file() {
    let r = repo("fmt");
    let (code, out) = sysml(&r, &["fmt", "arch/logical/a.sysml"]);
    assert_eq!(code, 0, "{out}");
    assert!(std::fs::read_to_string(r.join("arch/logical/a.sysml"))
        .unwrap()
        .starts_with("package A {"));
    // untouched: the other project's file is not named
    assert!(std::fs::read_to_string(r.join("other/b.sysml"))
        .unwrap()
        .contains("package   B"));
}

#[test]
fn files_of_two_projects_are_grouped_with_one_summary_each() {
    let r = repo("two");
    let (code, out) = sysml(
        &r,
        &[
            "check",
            "arch/logical/a.sysml",
            "other/b.sysml",
            "--format",
            "json",
        ],
    );
    assert_eq!(code, 0, "{out}");
    let v: Value = serde_json::from_str(&out).unwrap();
    assert_eq!(v["data"]["projects"].as_array().unwrap().len(), 2, "{out}");
    let (_, text) = sysml(&r, &["check", "arch/logical/a.sysml", "other/b.sysml"]);
    assert_eq!(text.matches("1 files, 0 errors").count(), 2, "{text}");
}

#[test]
fn project_option_wins() {
    let r = repo("opt");
    let (code, out) = sysml(&r, &["fmt", "--project", "other", "arch/logical/a.sysml"]);
    assert_ne!(code, 0, "{out}");
}

#[test]
fn syntax_error_leaves_only_that_file_as_it_is() {
    let r = repo("ids");
    let a = r.join("arch");
    std::fs::write(a.join("broken.sysml"), "package Q { part def Z; }\n").unwrap();
    assert_eq!(sysml(&a, &["check"]).0, 0);
    let ids = std::fs::read_to_string(a.join(".sysml/ids.json")).unwrap();
    let z = ids.lines().filter(|l| l.contains("broken.sysml")).count();
    assert!(z > 0);
    std::fs::write(a.join("broken.sysml"), "package Q { part def Z;\n").unwrap();
    std::fs::write(a.join("logical/c.sysml"), "package C { part def N; }\n").unwrap();
    let (code, out) = sysml(&a, &["check", "--format", "json"]);
    assert_eq!(code, 1, "{out}");
    let v: Value = serde_json::from_str(&out).unwrap();
    assert_eq!(v["data"]["ids"]["leftAsIs"][0], "broken.sysml", "{out}");
    assert_eq!(v["data"]["ids"]["orphaned"], 0, "{out}");
    let after = std::fs::read_to_string(a.join(".sysml/ids.json")).unwrap();
    assert_eq!(
        after.lines().filter(|l| l.contains("broken.sysml")).count(),
        z
    );
    assert!(after.contains("logical/c.sysml"), "{after}");
}

fn err(dir: &Path, args: &[&str]) -> (i32, String) {
    let out = Command::cargo_bin("sysml")
        .unwrap()
        .current_dir(dir)
        .args(args)
        .output()
        .unwrap();
    (
        out.status.code().unwrap(),
        String::from_utf8_lossy(&out.stderr).into_owned(),
    )
}

#[test]
fn a_refused_file_names_its_project_and_nothing_is_written() {
    let r = repo("hint");
    let other = r.join("other").canonicalize().unwrap();
    // The project of the current folder decides, like `--project`.
    for cmd in ["fmt", "check"] {
        let (code, e) = err(&r.join("arch"), &[cmd, "../other/b.sysml"]);
        assert_eq!(code, 2, "{e}");
        let option = format!("--project {}", other.display());
        assert!(cfg!(windows) || e.contains(&option), "{e}");
    }
    // One refused file stops the run for the files of every project.
    std::fs::write(r.join("arch/notes.md"), "x").unwrap();
    let (code, _) = err(&r, &["fmt", "other/b.sysml", "arch/notes.md"]);
    assert_eq!(code, 2);
    assert!(std::fs::read_to_string(r.join("other/b.sysml"))
        .unwrap()
        .contains("package   B"));
}

#[test]
fn a_downloaded_dependency_is_not_a_project_of_its_own() {
    let r = repo("deps");
    let dep = r.join("arch/.sysml/deps/lib");
    std::fs::create_dir_all(&dep).unwrap();
    std::fs::copy(r.join("other/sysml.toml"), dep.join("sysml.toml")).unwrap();
    std::fs::write(dep.join("l.sysml"), "package   L {part def Y;}\n").unwrap();
    for cmd in ["fmt", "check"] {
        let (code, e) = err(&r, &[cmd, "arch/.sysml/deps/lib/l.sysml"]);
        assert_eq!(code, 2, "{e}");
    }
    assert!(!dep.join(".sysml").exists());
    assert!(std::fs::read_to_string(dep.join("l.sysml"))
        .unwrap()
        .contains("package   L"));
}

#[test]
fn from_a_folder_outside_with_an_absolute_path_and_exit_codes_over_projects() {
    let r = repo("abs");
    let elsewhere = r.join("elsewhere");
    std::fs::create_dir_all(&elsewhere).unwrap();
    let a = r.join("arch/logical/a.sysml");
    let b = r.join("other/b.sysml");
    let (a, b) = (a.to_str().unwrap(), b.to_str().unwrap());
    assert_eq!(sysml(&elsewhere, &["fmt", a]).0, 0);
    let (code, out) = sysml(&elsewhere, &["fmt", "--check", a, b]);
    assert_eq!(code, 1, "{out}");
    assert!(out.find("arch").unwrap() < out.find("other").unwrap());
    let (_, out) = sysml(&elsewhere, &["check", a, b, "--format", "json"]);
    let v: Value = serde_json::from_str(&out).unwrap();
    assert!(v["diagnostics"][0]["project"].is_string(), "{out}");
    assert!(!elsewhere.join(".sysml").exists());
}

#[test]
fn apply_and_fmt_keep_the_entries_of_a_broken_file() {
    let r = repo("apply").join("arch");
    std::fs::write(r.join("z.sysml"), "package Q { part def Z { part y; } }\n").unwrap();
    sysml(&r, &["check"]);
    let entries = || -> Vec<String> {
        std::fs::read_to_string(r.join(".sysml/ids.json"))
            .unwrap()
            .lines()
            .filter(|l| l.contains("z.sysml"))
            .map(|l| l.trim_end_matches(',').to_string())
            .collect()
    };
    let before = entries();
    std::fs::write(r.join("z.sysml"), "package Q { part (def Z { part y; } }\n").unwrap();
    std::fs::write(
        r.join("ops.json"),
        r#"[{"tool":"sysml_create_element","args":{"owner":"A","kind":"part def","name":"N"}}]"#,
    )
    .unwrap();
    let (_, out) = sysml(&r, &["apply", "--ops", "ops.json"]);
    assert!(out.contains("N") || out.contains("ids:"), "{out}");
    assert!(
        std::fs::read_to_string(r.join("logical/a.sysml"))
            .unwrap()
            .contains("part def N"),
        "{out}"
    );
    assert_eq!(entries(), before);
    sysml(&r, &["fmt", "logical/a.sysml"]);
    assert_eq!(entries(), before);
    sysml(&r, &["index", "--rebuild-ids"]);
    assert_eq!(entries(), before);
}

#[test]
fn a_new_project_with_only_a_broken_file_gets_no_id_file() {
    let r = repo("lone");
    let a = r.join("arch");
    std::fs::write(a.join("logical/a.sysml"), "package A { part def\n").unwrap();
    for cmd in ["check", "index"] {
        sysml(&a, &[cmd]);
        assert!(!a.join(".sysml/ids.json").exists(), "{cmd}");
    }
}
