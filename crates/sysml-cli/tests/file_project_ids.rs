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
