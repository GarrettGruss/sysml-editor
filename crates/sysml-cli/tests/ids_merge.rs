//! Two git branches that edit (or add to) the same package merge without a conflict in
//! `.sysml/ids.json` (#1039): the ID file holds no content hashes, so a text edit does not change it.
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

/// The added requirements have no `doc` (a doc comment is an element with its own random ID, which
/// would land in a random place of the file: two branches that add at the same place still conflict).
/// `extra` requirements go to the end of the package, or to its start for a name of `Seventh`.
fn package(extra: &[&str], edited: Option<(&str, &str)>) -> String {
    let mut s = String::from("package R {\n");
    for n in extra.iter().filter(|n| **n == "Seventh") {
        s.push_str(&format!("  requirement def {n};\n"));
    }
    for n in ["First", "Second", "Third", "Fourth", "Fifth", "Sixth"] {
        let text = match edited {
            Some((e, t)) if e == n => t,
            _ => "original text",
        };
        s.push_str(&req(n, text));
    }
    for n in extra.iter().filter(|n| **n != "Seventh") {
        s.push_str(&format!("  requirement def {n};\n"));
    }
    s.push_str("}\n");
    s
}

/// Seed an ID for a requirement that the branch is about to add, at the start or the end of the
/// sorted ID file, so the two branches insert lines in different places (no random collisions).
fn seed_id(dir: &Path, id: &str, name: &str, last: bool) {
    let p = dir.join(".sysml/ids.json");
    let text = std::fs::read_to_string(&p).unwrap();
    let mut lines: Vec<String> = text.lines().map(String::from).collect();
    let first = lines
        .iter()
        .position(|l| l.contains("\"elements\""))
        .unwrap()
        + 1;
    let pkg_line = lines
        .iter()
        .find(|l| l.contains("\"path\":[\"R\"]"))
        .unwrap();
    let pkg = pkg_line.trim().split('"').nth(1).unwrap().to_string();
    let entry = |comma: &str| {
        format!(
            "    \"{id}\": {{\"contentHash\":\"\",\"file\":\"r.sysml\",\"kind\":\"requirement def\",\"ordinal\":0,\"path\":[\"{pkg}\",\"{name}\"]}}{comma}"
        )
    };
    if last {
        let end = lines.iter().position(|l| l.starts_with("  },")).unwrap();
        lines[end - 1].push(',');
        lines.insert(end, entry(""));
    } else {
        lines.insert(first, entry(","));
    }
    std::fs::write(&p, lines.join("\n") + "\n").unwrap();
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

fn branch(d: &Path, name: &str, edit: Option<(&str, &str)>, add: Option<(&str, &str, bool)>) {
    git_ok(d, &["checkout", "-q", "-b", name, "main"]);
    if let Some((n, id, last)) = add {
        seed_id(d, id, n, last);
    }
    let extra: Vec<&str> = add.iter().map(|a| a.0).collect();
    std::fs::write(d.join("r.sysml"), package(&extra, edit)).unwrap();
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
        |d| branch(d, "one", None, Some(("Seventh", "e_00000000000a", false))),
        |d| branch(d, "two", None, Some(("Eighth", "e_zzzzzzzzzzzz", true))),
    );
}

#[test]
fn an_edit_and_a_new_requirement_merge() {
    merge_both_orders(
        "mixed",
        |d| branch(d, "one", Some(("Third", "changed on one")), None),
        |d| branch(d, "two", None, Some(("Eighth", "e_zzzzzzzzzzzz", true))),
    );
}

/// A fresh clone followed by `sysml check` leaves `git status` empty (the local files are
/// excluded through `.git/info/exclude`, not by a new `.gitignore` in the project).
#[test]
fn clone_and_check_leaves_git_status_empty() {
    let d = repo("clone");
    let c = std::env::temp_dir().join(format!("sysml-merge-{}-clone2", std::process::id()));
    let _ = std::fs::remove_dir_all(&c);
    git_ok(
        &d,
        &["clone", "-q", d.to_str().unwrap(), c.to_str().unwrap()],
    );
    check(&c);
    assert_eq!(git_ok(&c, &["status", "--porcelain"]).trim(), "");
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
