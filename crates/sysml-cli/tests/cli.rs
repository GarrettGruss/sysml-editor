use assert_cmd::Command;
use serde_json::Value;

fn sysml() -> Command {
    Command::cargo_bin("sysml").unwrap()
}

fn json_of(args: &[&str]) -> (i32, Value) {
    let out = sysml().args(args).output().unwrap();
    let v: Value = serde_json::from_slice(&out.stdout).expect("stdout is one JSON object");
    (out.status.code().unwrap(), v)
}

struct Ws(std::path::PathBuf);

impl Ws {
    fn new(tag: &str) -> Self {
        let p = std::env::temp_dir().join(format!("sysml-cli-{}-{tag}", std::process::id()));
        std::fs::create_dir_all(&p).unwrap();
        std::fs::write(p.join("a.sysml"), "part def A;\n").unwrap();
        Ws(p)
    }
    fn path(&self) -> &str {
        self.0.to_str().unwrap()
    }
}

impl Drop for Ws {
    fn drop(&mut self) {
        let _ = std::fs::remove_dir_all(&self.0);
    }
}

#[test]
fn parse_envelope() {
    let ws = Ws::new("parse");
    let (code, v) = json_of(&["parse", "--format", "json", "--workspace", ws.path()]);
    assert_eq!(code, 0);
    assert_eq!(v["schemaVersion"], "1.0");
    assert_eq!(v["command"], "parse");
    assert_eq!(v["ok"], true);
    assert_eq!(v["data"]["files"], 1);
    assert!(v["diagnostics"].as_array().unwrap().is_empty());
}

#[test]
fn format_check_clean() {
    let ws = Ws::new("format");
    let (code, v) = json_of(&[
        "format",
        "--check",
        "--format",
        "json",
        "--workspace",
        ws.path(),
    ]);
    assert_eq!(code, 0);
    assert_eq!(v["data"]["checked"], 1);
}

#[test]
fn missing_file_exits_3() {
    let (code, v) = json_of(&["parse", "nope.sysml", "--format", "json"]);
    assert_eq!(code, 3);
    assert_eq!(v["ok"], false);
    assert!(v["error"].is_string());
}

#[test]
fn edit_verbs_not_implemented() {
    let (code, v) = json_of(&["rename", "--id", "e_a1b2c3d4e5f6", "x", "--format", "json"]);
    assert_eq!(code, 3);
    assert_eq!(v["command"], "rename");
    assert!(v["error"].as_str().unwrap().contains("not implemented"));
}

#[test]
fn usage_errors_exit_2() {
    for args in [
        &["parse", "--bogus"][..],
        &["frobnicate"],
        &["rename", "x"],
        &["set", "--id", "e_a1b2c3d4e5f6", "novalue"],
        &["format", "--check", "--write"],
        &["tool", "n", "--args", "{}", "--args-file", "f"],
    ] {
        let out = sysml().args(args).output().unwrap();
        assert_eq!(out.status.code(), Some(2), "{args:?}");
        assert!(!out.stderr.is_empty());
    }
}

#[test]
fn help_ends_with_examples() {
    for (cmd, last) in [
        (
            "parse",
            "sysml parse model/vehicle.sysml --no-libraries --format json",
        ),
        (
            "format",
            "sysml format model/vehicle.sysml model/engine.sysml --write",
        ),
    ] {
        let out = sysml().args([cmd, "-h"]).output().unwrap();
        assert_eq!(out.status.code(), Some(0));
        let s = String::from_utf8(out.stdout).unwrap();
        assert!(s.contains("\nExamples:\n"), "{s}");
        assert!(s.trim_end().ends_with(last), "{s}");
    }
}
