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
fn diagram_migrate_writes_v2_and_backup() {
    let d = std::env::temp_dir().join(format!("sysml-cli-mig-{}", std::process::id()));
    let _ = std::fs::remove_dir_all(&d);
    std::fs::create_dir_all(&d).unwrap();
    std::fs::write(d.join("m.sysml"), "package P { part def A; }").unwrap();
    let v1 = r#"{"version":1,"kind":"general","root":"P","sources":["m.sysml"],"nodes":[{"id":"n1","ref":"P::A"},{"id":"n2","ref":"P::Gone"}],"edges":[]}"#;
    std::fs::write(d.join("x.sysmld"), v1).unwrap();
    let out = Command::cargo_bin("sysml")
        .unwrap()
        .args([
            "diagram",
            "migrate",
            "x.sysmld",
            "--allow-version-2",
            "--format",
            "json",
            "--workspace",
        ])
        .arg(&d)
        .output()
        .unwrap();
    assert_eq!(out.status.code(), Some(1));
    let v: serde_json::Value = serde_json::from_slice(&out.stdout).unwrap();
    assert_eq!(v["data"]["files"][0]["status"], "unresolved");
    assert_eq!(v["data"]["files"][0]["unresolvedRefs"], 1);
    assert_eq!(
        std::fs::read_to_string(d.join("x.sysmld.v1.bak")).unwrap(),
        v1
    );
    assert!(std::fs::read_to_string(d.join("x.sysmld"))
        .unwrap()
        .contains("\"version\": 2"));
    assert!(d.join(".sysml/ids.json").exists());
    let _ = std::fs::remove_dir_all(&d);
}

fn run_in(d: &std::path::Path, args: &[&str]) -> (Option<i32>, serde_json::Value, String) {
    let out = Command::cargo_bin("sysml")
        .unwrap()
        .args(args)
        .args(["--format", "json", "--workspace"])
        .arg(d)
        .output()
        .unwrap();
    let v = serde_json::from_slice(&out.stdout).unwrap_or(serde_json::Value::Null);
    (
        out.status.code(),
        v,
        String::from_utf8_lossy(&out.stderr).into(),
    )
}

#[test]
fn diagram_migrate_refuses_without_the_flag_and_goes_back_with_to_1() {
    let d = std::env::temp_dir().join(format!("sysml-cli-mig2-{}", std::process::id()));
    let _ = std::fs::remove_dir_all(&d);
    std::fs::create_dir_all(&d).unwrap();
    std::fs::write(d.join("m.sysml"), "package P { part def A; part a : A; }").unwrap();
    let v1 = r#"{"version":1,"kind":"general","root":"P","sources":["m.sysml"],"nodes":[{"id":"n1","ref":"P::a"}],"edges":[]}"#;
    std::fs::write(d.join("x.sysmld"), v1).unwrap();
    // no flag: a usage error, nothing written (no file changed, no backup, no ID sidecar)
    let (code, v, _) = run_in(&d, &["diagram", "migrate", "x.sysmld"]);
    assert_eq!(code, Some(2));
    assert!(v["error"].as_str().unwrap().contains("--allow-version-2"));
    assert_eq!(std::fs::read_to_string(d.join("x.sysmld")).unwrap(), v1);
    assert!(!d.join("x.sysmld.v1.bak").exists());
    assert!(!d.join(".sysml/ids.json").exists());
    // with the flag it writes version 2
    let (code, _, _) = run_in(&d, &["diagram", "migrate", "x.sysmld", "--allow-version-2"]);
    assert_eq!(code, Some(0));
    assert!(std::fs::read_to_string(d.join("x.sysmld"))
        .unwrap()
        .contains("\"version\": 2"));
    // diagram check names the file as unreadable by the editor
    let (code, v, _) = run_in(&d, &["diagram", "check"]);
    assert_eq!(code, Some(1));
    let msg = v["diagnostics"][0]["message"].as_str().unwrap();
    assert!(msg.contains("editor cannot open"), "{msg}");
    assert!(msg.contains("--to 1"), "{msg}");
    // the way back
    let (code, v, _) = run_in(&d, &["diagram", "migrate", "x.sysmld", "--to", "1"]);
    assert_eq!(code, Some(0), "{v}");
    let back: serde_json::Value =
        serde_json::from_str(&std::fs::read_to_string(d.join("x.sysmld")).unwrap()).unwrap();
    assert_eq!(back["version"], 1);
    assert_eq!(back["nodes"][0]["ref"], "P::a");
    assert!(d.join("x.sysmld.v2.bak").exists());
    let (code, _, _) = run_in(&d, &["diagram", "check"]);
    assert_eq!(code, Some(0));
    let _ = std::fs::remove_dir_all(&d);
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
        ("fmt", "sysml fmt model/parts model/vehicle.sysml"),
    ] {
        let out = sysml().args([cmd, "-h"]).output().unwrap();
        assert_eq!(out.status.code(), Some(0));
        let s = String::from_utf8(out.stdout).unwrap();
        assert!(s.contains("\nExamples:\n"), "{s}");
        assert!(s.trim_end().ends_with(last), "{s}");
    }
}

#[test]
fn help_with_global_flags_before_subcommand() {
    for args in [
        &["--format", "json", "parse", "-h"][..],
        &["--workspace", "d", "parse", "-h"],
        &["--format=json", "parse", "--help"],
    ] {
        let out = sysml().args(args).output().unwrap();
        let s = String::from_utf8(out.stdout).unwrap();
        assert!(
            s.trim_end().ends_with("--no-libraries --format json"),
            "{args:?}: {s}"
        );
    }
}

#[test]
fn usage_error_json_envelope() {
    let out = sysml()
        .args(["parse", "--bogus", "--format", "json"])
        .output()
        .unwrap();
    assert_eq!(out.status.code(), Some(2));
    assert!(!out.stderr.is_empty());
    let v: Value = serde_json::from_slice(&out.stdout).unwrap();
    assert_eq!(v["exitCode"], 2);
    assert_eq!(v["command"], "parse");
    assert!(v["error"].is_string());
    let out = sysml()
        .args(["nonsense", "--format", "json"])
        .output()
        .unwrap();
    assert_eq!(out.status.code(), Some(2));
    assert!(out.stdout.is_empty());
}

#[test]
fn bad_pid_env_does_not_affect_parse() {
    let ws = Ws::new("pid");
    let out = sysml()
        .env("SYSML_SERVER_PID", "abc")
        .args(["parse", "--workspace", ws.path()])
        .output()
        .unwrap();
    assert_eq!(out.status.code(), Some(0));
}

#[test]
fn files_resolve_in_workspace() {
    let ws = Ws::new("rel");
    let (code, v) = json_of(&[
        "parse",
        "a.sysml",
        "--format",
        "json",
        "--workspace",
        ws.path(),
    ]);
    assert_eq!(code, 0);
    assert_eq!(v["data"]["files"], 1);
}

fn validate_fixture(dir: &str) -> String {
    format!(
        "{}/../../test/cli-validate/{dir}",
        env!("CARGO_MANIFEST_DIR")
    )
}

fn validate_json(dir: &str, extra: &[&str]) -> (i32, Value) {
    let d = validate_fixture(dir);
    let mut a = vec!["validate", "--format", "json", "--workspace", d.as_str()];
    a.extend_from_slice(extra);
    json_of(&a)
}

#[test]
fn validate_clean_exits_zero() {
    let (code, v) = validate_json("clean", &[]);
    assert_eq!(code, 0);
    assert_eq!(v["data"]["summary"]["errors"], 0);
    assert_eq!(v["data"]["files"], 1);
}

#[test]
fn validate_error_exits_one_unless_never() {
    let (code, v) = validate_json("error", &[]);
    assert_eq!(code, 1);
    assert_eq!(v["diagnostics"][0]["severity"], "error");
    assert_eq!(validate_json("error", &["--fail-on", "never"]).0, 0);
}

#[test]
fn validate_warnings_follow_fail_on() {
    let (code, v) = validate_json("warning", &[]);
    assert_eq!(code, 0);
    assert_eq!(v["data"]["summary"]["warnings"], 2);
    assert_eq!(validate_json("warning", &["--fail-on", "warning"]).0, 1);
}

#[test]
fn validate_rule_filters_and_max_truncates() {
    let (_, v) = validate_json("warning", &["--rule", "no-such-rule"]);
    assert_eq!(v["data"]["summary"]["warnings"], 0);
    let (_, v) = validate_json(
        "warning",
        &["--rule", "unresolved-name", "--max-diagnostics", "1"],
    );
    assert_eq!(v["diagnostics"].as_array().unwrap().len(), 1);
    assert_eq!(v["data"]["truncated"], true);
    assert_eq!(v["data"]["summary"]["warnings"], 2);
}

#[test]
fn validate_text_format() {
    let d = validate_fixture("error");
    let out = sysml()
        .args(["validate", "--workspace", &d])
        .output()
        .unwrap();
    let text = String::from_utf8(out.stdout).unwrap();
    assert!(text.starts_with("syntax.sysml:"), "{text}");
    assert!(text.contains(": error syntax-error: "), "{text}");
}

#[test]
fn tool_help_prints_the_argument_schema() {
    let out = sysml()
        .args(["tool", "sysml_delete_element", "-h"])
        .output()
        .unwrap();
    let text = String::from_utf8(out.stdout).unwrap();
    assert!(text.starts_with("sysml_delete_element\n"), "{text}");
    assert!(text.contains("Arguments (JSON schema"), "{text}");
    assert!(text.contains("\"properties\""), "{text}");
}

/// Every answer that `--format json` prints, success or failure, validates against the published schema.
#[test]
fn every_command_answer_validates_against_the_schema() {
    let schema: Value = serde_json::from_str(include_str!(
        "../../../architecture/logical/requirements/cli/cli.schema.json"
    ))
    .unwrap();
    let validator = jsonschema::validator_for(&schema).unwrap();
    let ws = Ws::new("schema");
    let calls: [&[&str]; 4] = [
        &["parse", "--format", "json", "--workspace", ws.path()],
        &["validate", "--format", "json", "--workspace", ws.path()],
        &["check", "--format", "json", "--workspace", ws.path()],
        &["parse", "--no-such-flag", "--format", "json"],
    ];
    for args in calls {
        let (_, v) = json_of(args);
        let errors: Vec<String> = validator.iter_errors(&v).map(|e| e.to_string()).collect();
        assert!(errors.is_empty(), "{args:?}: {errors:?}\n{v}");
    }
}
