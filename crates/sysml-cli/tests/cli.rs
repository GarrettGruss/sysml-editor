mod schema;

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

/// The help of every command and subcommand ends with the two or three examples of the schema.
#[test]
fn help_ends_with_examples() {
    let schema = schema::schema();
    let all = schema["$defs"]["HelpExamples"]["properties"]
        .as_object()
        .unwrap();
    assert!(all.contains_key("query"));
    for (path, entry) in all {
        let out = sysml().args(path.split(' ')).arg("-h").output().unwrap();
        assert_eq!(out.status.code(), Some(0), "{path}");
        let s = String::from_utf8(out.stdout).unwrap();
        let (_, shown) = s
            .split_once("\nExamples:\n")
            .unwrap_or_else(|| panic!("{path}: no Examples: {s}"));
        let list = entry["const"].as_array().unwrap();
        assert!((2..=3).contains(&list.len()), "{path}");
        let expected: Vec<String> = list
            .iter()
            .flat_map(|e| {
                [
                    e["description"].as_str().unwrap().to_string(),
                    e["command"].as_str().unwrap().to_string(),
                ]
            })
            .collect();
        let lines: Vec<&str> = shown
            .lines()
            .map(str::trim)
            .filter(|l| !l.is_empty())
            .collect();
        assert_eq!(lines, expected, "{path}");
        if path == "query" {
            assert!(shown.contains("sysml query"), "{shown}");
            assert!(shown.contains("--format json"), "{shown}");
        }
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

/// Every command prints one JSON object that validates against the published schema, and its data
/// against the definition of its result. The table runs in order in one small project; a command
/// that is missing in it fails the test. The answers with a live server are checked in
/// `discovery.rs` and `mcp_server.rs`.
#[test]
fn every_command_answer_validates_against_the_schema() {
    let dir = std::env::temp_dir().join(format!("sysml-cli-schema-{}", std::process::id()));
    let _ = std::fs::remove_dir_all(&dir);
    let ws = dir.join("p");
    for (file, text) in [
        ("dep/sysml.toml", "[project]\nname = \"dep\"\nversion = \"0.1.0\"\n"),
        ("dep/dep.sysml", "package Dep;\n"),
        ("p/m.sysml", "package P {\n    part def Vehicle {\n        part engine : Engine;\n    }\n    part def Engine;\n    part def Truck;\n    requirement def R1 {\n        doc /* shall go */\n    }\n}\n"),
        ("p/src/lib.rs", "pub fn f() {}\n"),
        ("p/ops.json", r#"[{"tool": "sysml_create_element", "args": {"owner": "P", "kind": "part def", "name": "Wheel"}}]"#),
        ("p/bad.json", r#"[{"tool": "sysml_delete_element", "args": {"element": "P::Nope"}}]"#),
        ("p/list.json", r#"[{"path": "d.sysmld", "kind": "general", "root": "P"}]"#),
    ] {
        let f = dir.join(file);
        std::fs::create_dir_all(f.parent().unwrap()).unwrap();
        std::fs::write(f, text).unwrap();
    }
    // (command, exit code, definition of its data; "": an answer with `error`)
    let calls = [
        ("init --name demo", 0, "InitResult"),
        ("physical init", 0, "InitResult"),
        ("planning init", 0, "InitResult"),
        ("project check", 0, "ProjectResult"),
        ("parse --tree", 0, "ParseResult"),
        ("validate", 0, "ValidateResult"),
        ("check", 0, "CheckResult"),
        ("index", 0, "IndexResult"),
        ("query --name Vehicle", 0, "QueryResult"),
        ("create part wheel --in P::Vehicle", 0, "CreateResult"),
        (
            "set --qualified-name P::Vehicle::engine multiplicity=2",
            0,
            "ToolResult",
        ),
        (
            "relate specialization --from P::Truck --to P::Vehicle",
            0,
            "ToolResult",
        ),
        ("rename --qualified-name P::Engine Motor", 0, "ToolResult"),
        ("delete --qualified-name P::Motor", 1, "ToolResult"),
        ("delete --qualified-name P::R1", 0, "ToolResult"),
        ("tool sysml_get_element_tree", 0, "ToolResult"),
        ("apply --ops ops.json", 0, "CheckResult"),
        ("apply --ops bad.json", 1, "ApplyFailure"),
        ("fmt --check", 0, "FormatResult"),
        ("fmt --stdin", 0, "FormatStdinResult"),
        ("diagrams init --from list.json", 0, "DiagramsResult"),
        ("diagrams check", 1, "DiagramsResult"),
        ("diagrams build", 3, "DiagramsResult"),
        ("diagrams init --force", 0, "DiagramsResult"),
        ("diagram check", 0, "DiagramCheckResult"),
        (
            "diagram migrate d.sysmld --allow-version-2",
            0,
            "DiagramMigrateResult",
        ),
        ("add dep --path ../dep", 0, "DependencyResult"),
        ("lock", 0, "LockResult"),
        ("sync", 0, "LockResult"),
        ("tree", 0, "TreeResult"),
        ("remove dep", 0, "DependencyResult"),
        ("export --kpar -o out.kpar", 0, "ExportResult"),
        ("import out.kpar -d ../imported", 0, "ImportResult"),
        ("physical extract --lang rust", 0, "PhysicalResult"),
        (
            "physical allocate P::Truck src/lib.rs::f",
            0,
            "PhysicalResult",
        ),
        ("physical check", 0, "PhysicalResult"),
        ("model documents", 0, "ModelResult"),
        ("mcp install", 0, "McpResult"),
        ("mcp status", 0, "McpResult"),
        ("server status", 0, "ServerResult"),
        ("skills -d ../skills", 0, "SkillsResult"),
        ("parse nope.sysml", 3, ""),
        ("parse --no-such-flag", 2, ""),
        ("server", 2, ""),
    ];
    let mut seen = std::collections::BTreeSet::new();
    for (line, exit, definition) in calls {
        let out = sysml()
            .args(line.split(' '))
            .args(["--format", "json"])
            .current_dir(&ws)
            .env_remove("SYSML_SERVER_PID")
            .write_stdin("part def  A;")
            .output()
            .unwrap();
        let v: Value = serde_json::from_slice(&out.stdout)
            .unwrap_or_else(|e| panic!("{line}: stdout is not one JSON object: {e}"));
        assert_eq!(out.status.code(), Some(exit), "{line}: {v}");
        assert_eq!(v["command"], line.split(' ').next().unwrap(), "{line}");
        schema::assert_answer(line, &v, (!definition.is_empty()).then_some(definition));
        seen.insert(v["command"].as_str().unwrap().to_string());
    }
    let schema = schema::schema();
    for c in schema["$defs"]["Envelope"]["properties"]["command"]["enum"]
        .as_array()
        .unwrap()
    {
        assert!(
            seen.contains(c.as_str().unwrap()),
            "{c} is not in the table"
        );
    }
    let _ = std::fs::remove_dir_all(&dir);
}
