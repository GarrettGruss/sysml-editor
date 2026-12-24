//! Two git branches that edit (or add to) the same package merge without a conflict in
//! `.sysml/ids.json` (#1039): the ID file holds no content hashes, so a text edit does not change it,
//! and its lines stand in the order of the text, so additions meet only where those in the text do.
#![cfg(unix)]
use std::path::{Path, PathBuf};
use std::process::Command;

fn git(dir: &Path, args: &[&str]) -> (bool, String) {
    let o = Command::new("git")
        .current_dir(dir)
        .args(["-c", "user.name=t", "-c", "user.email=t@example.com"])
        .args([
            "-c",
            "commit.gpgsign=false",
            "-c",
            "core.hooksPath=/dev/null",
        ])
        .args(args)
        .output()
        .expect("git");
    let text = format!(
        "{}{}",
        String::from_utf8_lossy(&o.stdout),
        String::from_utf8_lossy(&o.stderr)
    );
    (o.status.success(), text)
}

fn git_ok(dir: &Path, args: &[&str]) -> String {
    let (ok, t) = git(dir, args);
    assert!(ok, "git {args:?}: {t}");
    t
}

fn check(dir: &Path) {
    let o = Command::new(env!("CARGO_BIN_EXE_sysml"))
        .args(["check", "--project"])
        .arg(dir)
        .output()
        .unwrap();
    assert!(o.status.success(), "{}", String::from_utf8_lossy(&o.stdout));
}

fn req(name: &str, text: &str) -> String {
    format!("  requirement def {name} {{\n    doc /* {text} */\n  }}\n")
}

/// `extra` requirements go to the end of the package, or to its start for a name of `Seventh`.
fn package(extra: &[&str], edited: Option<(&str, &str)>) -> String {
    let mut s = String::from("package R {\n");
    for n in extra.iter().filter(|n| **n == "Seventh") {
        s.push_str(&req(n, "new text"));
    }
    for n in ["First", "Second", "Third", "Fourth", "Fifth", "Sixth"] {
        let text = match edited {
            Some((e, t)) if e == n => t,
            _ => "original text",
        };
        s.push_str(&req(n, text));
    }
    for n in extra.iter().filter(|n| **n != "Seventh") {
        s.push_str(&req(n, "new text"));
    }
    s.push_str("}\n");
    s
}

fn repo(tag: &str) -> PathBuf {
    let d = std::env::temp_dir().join(format!("sysml-merge-{}-{tag}", std::process::id()));
    let _ = std::fs::remove_dir_all(&d);
    std::fs::create_dir_all(&d).unwrap();
    git_ok(&d, &["init", "-q", "-b", "main"]);
    std::fs::write(d.join("r.sysml"), package(&[], None)).unwrap();
    check(&d);
    git_ok(&d, &["add", "r.sysml", ".sysml/ids.json"]);
    git_ok(&d, &["commit", "-q", "-m", "base"]);
    d
}

fn branch(d: &Path, name: &str, edit: Option<(&str, &str)>, add: Option<&str>) {
    git_ok(d, &["checkout", "-q", "-b", name, "main"]);
    std::fs::write(d.join("r.sysml"), package(add.as_slice(), edit)).unwrap();
    check(d);
    git_ok(d, &["add", "r.sysml", ".sysml/ids.json"]);
    git_ok(d, &["commit", "-q", "-m", name]);
}

fn merge_both_orders(tag: &str, one: impl Fn(&Path), two: impl Fn(&Path)) {
    for (first, second) in [("one", "two"), ("two", "one")] {
        let d = repo(&format!("{tag}-{first}"));
        one(&d);
        two(&d);
        git_ok(&d, &["checkout", "-q", first]);
        let t = git_ok(&d, &["merge", "--no-edit", second]);
        assert!(!t.contains("CONFLICT"), "{t}");
        // The merged project is consistent: `check` changes nothing, in the ID file or the text.
        check(&d);
        assert_eq!(
            git_ok(&d, &["status", "--porcelain"]).trim(),
            "",
            "{tag} {first}+{second}"
        );
        std::fs::remove_dir_all(&d).unwrap();
    }
}

#[test]
fn edits_of_two_requirements_of_one_package_merge() {
    merge_both_orders(
        "edit",
        |d| branch(d, "one", Some(("First", "changed on one")), None),
        |d| branch(d, "two", Some(("Fourth", "changed on two")), None),
    );
}

#[test]
fn a_new_requirement_on_each_branch_merges() {
    merge_both_orders(
        "add",
        |d| branch(d, "one", None, Some("Seventh")),
        |d| branch(d, "two", None, Some("Eighth")),
    );
}

#[test]
fn an_edit_and_a_new_requirement_merge() {
    merge_both_orders(
        "mixed",
        |d| branch(d, "one", Some(("Third", "changed on one")), None),
        |d| branch(d, "two", None, Some("Eighth")),
    );
}

/// A branch that deletes the requirements `gone` (each with its doc comment: two IDs).
fn branch_without(d: &Path, name: &str, gone: &[&str]) {
    git_ok(d, &["checkout", "-q", "-b", name, "main"]);
    let mut text = package(&[], None);
    for n in gone {
        text = text.replace(&req(n, "original text"), "");
    }
    std::fs::write(d.join("r.sysml"), text).unwrap();
    check(d);
    git_ok(d, &["add", "r.sysml", ".sysml/ids.json"]);
    git_ok(d, &["commit", "-q", "-m", name]);
}

/// #1055: the line of a deleted element leaves `ids.json`, so two branches that each delete an
/// element merge without a conflict there (before: both added to a list of deleted elements).
#[test]
fn a_deletion_on_each_branch_merges() {
    merge_both_orders(
        "delete",
        |d| branch_without(d, "one", &["First"]),
        |d| branch_without(d, "two", &["Fifth"]),
    );
    // Both gone, and the IDs of the other requirements are the same.
    let d = repo("delete-after");
    let before = std::fs::read_to_string(d.join(".sysml/ids.json")).unwrap();
    branch_without(&d, "one", &["First"]);
    git_ok(&d, &["checkout", "-q", "main"]);
    branch_without(&d, "two", &["Fifth"]);
    git_ok(&d, &["merge", "--no-edit", "one"]);
    let after = std::fs::read_to_string(d.join(".sysml/ids.json")).unwrap();
    assert!(!after.contains("deletedAt"), "{after}");
    assert!(after.contains("\"tombstones\": {}"), "{after}");
    let ids = |t: &str| -> Vec<String> {
        t.lines()
            .filter(|l| l.starts_with("    \"e_"))
            .map(|l| l[5..l.find("\":").unwrap()].to_string())
            .collect()
    };
    let (b, a) = (ids(&before), ids(&after));
    assert_eq!(a.len(), b.len() - 4);
    assert!(a.iter().all(|i| b.contains(i)));
    // A check after the merge has nothing to repair.
    check(&d);
    assert_eq!(
        std::fs::read_to_string(d.join(".sysml/ids.json")).unwrap(),
        after
    );
    std::fs::remove_dir_all(&d).unwrap();
}

/// A deletion on one branch and an addition on the other merge too.
#[test]
fn a_deletion_and_a_new_requirement_merge() {
    merge_both_orders(
        "delete-add",
        |d| branch_without(d, "one", &["First"]),
        |d| branch(d, "two", None, Some("Eighth")),
    );
}

fn clone(d: &Path, tag: &str) -> PathBuf {
    let c = std::env::temp_dir().join(format!("sysml-merge-{}-{tag}", std::process::id()));
    let _ = std::fs::remove_dir_all(&c);
    git_ok(
        d,
        &["clone", "-q", d.to_str().unwrap(), c.to_str().unwrap()],
    );
    c
}

/// A fresh clone followed by `sysml check` leaves `git status` empty: `.sysml/.gitignore` lists the
/// local files and itself. Nothing is written into `.git`.
#[test]
fn clone_and_check_leaves_git_status_empty() {
    let d = repo("clone");
    let c = clone(&d, "clone2");
    let exclude = || std::fs::read_to_string(c.join(".git/info/exclude")).unwrap_or_default();
    let excluded = exclude();
    check(&c);
    assert_eq!(git_ok(&c, &["status", "--porcelain"]).trim(), "");
    assert_eq!(exclude(), excluded);
    // A rename in a clone that has loaded the model keeps the ID.
    let before = std::fs::read_to_string(c.join(".sysml/ids.json")).unwrap();
    let text = std::fs::read_to_string(c.join("r.sysml")).unwrap();
    std::fs::write(c.join("r.sysml"), text.replace("Sixth", "Last")).unwrap();
    check(&c);
    let after = std::fs::read_to_string(c.join(".sysml/ids.json")).unwrap();
    assert_eq!(before.replace("Sixth", "Last"), after);
    std::fs::remove_dir_all(&d).unwrap();
    std::fs::remove_dir_all(&c).unwrap();
}

/// A committed `.sysml/.gitignore` that covers the local hash file is left alone; one of 0.14.0,
/// which does not, gets the missing lines once, as a change to commit.
#[test]
fn a_committed_gitignore_is_completed_once() {
    let d = repo("committed");
    let gi = d.join(".sysml/.gitignore");
    for (old, status) in [
        ("server.json\nserver.*.json\nids.local.json\n", ""),
        ("server.json\nserver.*.json\n", "M .sysml/.gitignore"),
    ] {
        std::fs::write(&gi, old).unwrap();
        git_ok(&d, &["add", "-f", ".sysml/.gitignore"]);
        git_ok(&d, &["commit", "-q", "-m", "ignore"]);
        let c = clone(&d, "committed2");
        check(&c);
        assert_eq!(git_ok(&c, &["status", "--porcelain"]).trim(), status);
        git_ok(&c, &["commit", "-q", "--allow-empty", "-a", "-m", "once"]);
        check(&c);
        assert_eq!(git_ok(&c, &["status", "--porcelain"]).trim(), "");
        std::fs::remove_dir_all(&c).unwrap();
    }
    std::fs::remove_dir_all(&d).unwrap();
}
