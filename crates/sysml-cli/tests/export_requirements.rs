//! `sysml export requirements` (#687): the whole document or matrix as Markdown.

use assert_cmd::Command;
use std::fs;

fn model(n: usize) -> String {
    let mut s = String::from("package Spec {\n");
    for i in 0..n {
        s.push_str(&format!(
            "  requirement <'R{i}'> r{i} {{ doc /* The system shall {} (TBR). */ }}\n",
            "do something useful ".repeat(8)
        ));
    }
    s.push_str("}\n");
    s
}

#[test]
fn export_writes_the_whole_document_with_a_header() {
    let dir = std::env::temp_dir().join(format!("sysml-exp-{}", std::process::id()));
    let _ = fs::remove_dir_all(&dir);
    fs::create_dir_all(&dir).unwrap();
    fs::write(dir.join("m.sysml"), model(600)).unwrap();
    let out = dir.join("spec.md");
    let r = Command::cargo_bin("sysml")
        .unwrap()
        .current_dir(&dir)
        .args(["export", "requirements", "Spec", "--format", "md", "-o"])
        .arg(&out)
        .output()
        .unwrap();
    assert_eq!(
        r.status.code(),
        Some(0),
        "{}",
        String::from_utf8_lossy(&r.stderr)
    );
    let md = fs::read_to_string(&out).unwrap();
    assert!(
        md.starts_with("_Exported from package `Spec` on "),
        "{}",
        &md[..80]
    );
    assert!(!md.contains("[Truncated"), "never truncated");
    assert!(md.chars().count() > 60_000, "{}", md.chars().count());
    assert!(md.contains("R599"));
    let m = Command::cargo_bin("sysml")
        .unwrap()
        .current_dir(&dir)
        .args([
            "export",
            "requirements",
            "Spec",
            "--format",
            "md",
            "--matrix",
        ])
        .output()
        .unwrap();
    let text = String::from_utf8_lossy(&m.stdout);
    assert!(text.contains("R599") && text.contains("| "), "{text}");
    let _ = fs::remove_dir_all(&dir);
}

#[test]
fn format_md_is_refused_by_other_commands() {
    let dir = std::env::temp_dir().join(format!("sysml-exp-md-{}", std::process::id()));
    let _ = fs::remove_dir_all(&dir);
    fs::create_dir_all(&dir).unwrap();
    fs::write(dir.join("m.sysml"), model(1)).unwrap();
    let r = Command::cargo_bin("sysml")
        .unwrap()
        .current_dir(&dir)
        .args(["check", "--format", "md"])
        .output()
        .unwrap();
    assert_eq!(r.status.code(), Some(2));
    assert!(r.stdout.is_empty());
    assert!(String::from_utf8_lossy(&r.stderr).contains("--format md is only supported"));
    let _ = fs::remove_dir_all(&dir);
}
