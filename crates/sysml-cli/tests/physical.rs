//! `sysml physical extract` and `sysml physical check`, and the drift rules in `sysml validate`,
//! run through the real binary (add-logical-physical-model, tasks C and D.1).

use assert_cmd::Command;
use serde_json::Value;
use std::fs;
use std::path::{Path, PathBuf};

fn sysml(dir: &Path) -> Command {
    let mut c = Command::cargo_bin("sysml").unwrap();
    c.current_dir(dir);
    c
}

fn run(dir: &Path, args: &[&str]) -> (i32, Value) {
    let out = sysml(dir)
        .args(args)
        .args(["--format", "json"])
        .output()
        .unwrap();
    let v: Value = serde_json::from_slice(&out.stdout)
        .unwrap_or_else(|e| panic!("not JSON ({e}): {}", String::from_utf8_lossy(&out.stdout)));
    (out.status.code().unwrap(), v)
}

fn text(dir: &Path, args: &[&str]) -> (i32, String) {
    let out = sysml(dir).args(args).output().unwrap();
    (
        out.status.code().unwrap(),
        String::from_utf8_lossy(&out.stdout).to_string(),
    )
}

struct Tmp(PathBuf);
impl Tmp {
    fn new(tag: &str) -> Self {
        let p = std::env::temp_dir().join(format!("sysml-physical-{}-{tag}", std::process::id()));
        let _ = fs::remove_dir_all(&p);
        fs::create_dir_all(p.join("src")).unwrap();
        Tmp(fs::canonicalize(p).unwrap())
    }
}
impl Drop for Tmp {
    fn drop(&mut self) {
        let _ = fs::remove_dir_all(&self.0);
    }
}

const LOGICAL: &str = "package Logical {\n    part engine { action compute; }\n    part storage { action keep; }\n    interface link connect engine to storage;\n}\n";

fn project(tag: &str) -> Tmp {
    let t = Tmp::new(tag);
    fs::write(
        t.0.join("sysml.toml"),
        "[project]\nname = \"p\"\nversion = \"1.0.0\"\n[physical]\nlanguages = [\"rust\"]\nroots = [\"src\"]\n",
    )
    .unwrap();
    fs::write(
        t.0.join("src/lib.rs"),
        "mod util;\nuse crate::util::helper;\npub fn run(n: i32) -> i32 { helper(n) }\n",
    )
    .unwrap();
    fs::write(
        t.0.join("src/util.rs"),
        "pub fn helper(x: i32) -> i32 { x }\n",
    )
    .unwrap();
    fs::write(t.0.join("logical.sysml"), LOGICAL).unwrap();
    t
}

fn codes(v: &Value) -> Vec<String> {
    v["diagnostics"]
        .as_array()
        .unwrap()
        .iter()
        .map(|d| d["code"].as_str().unwrap().to_string())
        .collect()
}

fn id_of(dir: &Path, file: &str, kind: &str, name: &str) -> String {
    let v: Value =
        serde_json::from_str(&fs::read_to_string(dir.join(".sysml/ids.json")).unwrap()).unwrap();
    let found = v["elements"].as_object().unwrap().iter().find(|(_, e)| {
        e["file"] == file
            && e["kind"] == kind
            && e["path"].as_array().unwrap().last().unwrap() == name
    });
    found
        .unwrap_or_else(|| panic!("no {kind} {name}"))
        .0
        .clone()
}

#[test]
fn extract_writes_and_check_mode_reports_changes() {
    let t = project("extract");
    let (code, v) = run(&t.0, &["physical", "extract"]);
    assert_eq!(code, 0, "{v}");
    assert_eq!(v["command"], "physical");
    assert_eq!(v["data"]["changed"], true);
    assert_eq!(v["data"]["out"], "physical/model.sysml");
    let model = fs::read_to_string(t.0.join("physical/model.sysml")).unwrap();
    assert!(model.contains("@CodeRef"));
    assert!(t.0.join("physical/Physical.sysml").exists());
    assert!(t.0.join(".sysml/ids.json").exists());
    // Regeneration is stable.
    let (code, v) = run(&t.0, &["physical", "extract"]);
    assert_eq!((code, &v["data"]["changed"]), (0, &Value::Bool(false)));
    let (code, _) = run(&t.0, &["physical", "extract", "--check"]);
    assert_eq!(code, 0);
    // New code: --check exits 1 and writes nothing.
    fs::write(t.0.join("src/extra.rs"), "pub fn more() {}\n").unwrap();
    let (code, v) = run(&t.0, &["physical", "extract", "--check"]);
    assert_eq!((code, &v["data"]["changed"]), (1, &Value::Bool(true)));
    assert_eq!(
        fs::read_to_string(t.0.join("physical/model.sysml")).unwrap(),
        model
    );
}

#[test]
fn extract_takes_a_source_folder_and_lang() {
    let t = Tmp::new("src");
    fs::write(
        t.0.join("sysml.toml"),
        "[project]\nname = \"p\"\nversion = \"1.0.0\"\n",
    )
    .unwrap();
    fs::create_dir_all(t.0.join("code")).unwrap();
    fs::write(t.0.join("code/a.py"), "def go():\n    pass\n").unwrap();
    // No language: usage error.
    let (code, v) = run(&t.0, &["physical", "extract", "code"]);
    assert_eq!(code, 2, "{v}");
    assert!(v["error"].as_str().unwrap().contains("language"));
    let (code, v) = run(&t.0, &["physical", "extract", "code", "--lang", "cobol"]);
    assert_eq!(code, 2, "{v}");
    let (code, v) = run(&t.0, &["physical", "extract", "code", "--lang", "python"]);
    assert_eq!(code, 0, "{v}");
    let model = fs::read_to_string(t.0.join("physical/model.sysml")).unwrap();
    assert!(
        model.contains("path = \"a.py\"; symbol = \"a.go\""),
        "{model}"
    );
}

#[test]
fn check_reports_each_rule_with_codes_and_exit_codes() {
    let t = project("check");
    run(&t.0, &["physical", "extract"]);
    let (code, v) = run(&t.0, &["physical", "check"]);
    assert_eq!(code, 1, "{v}");
    let c = codes(&v);
    assert!(
        c.contains(&"physical-unallocated-function".to_string()),
        "{c:?}"
    );
    assert!(c.contains(&"physical-untraced-element".to_string()));
    assert_eq!(v["data"]["summary"]["errors"], 2);
    let d = v["diagnostics"]
        .as_array()
        .unwrap()
        .iter()
        .find(|d| d["code"] == "physical-unallocated-function")
        .unwrap();
    assert_eq!(d["file"], "logical.sysml");
    assert_eq!(d["severity"], "error");
    assert_eq!(d["range"]["start"]["line"], 1);

    // Allocate everything: clean, exit 0.
    run(&t.0, &["index"]);
    let run_id = id_of(&t.0, "physical/model.sysml", "action", "run");
    let helper_id = id_of(&t.0, "physical/model.sysml", "action", "helper");
    let alloc = format!(
        "package Allocations {{\n    allocation a1 {{\n        @Allocation {{ source = \"{}\"; target = \"{run_id}\"; }}\n    }}\n    allocation a2 {{\n        @Allocation {{ source = \"{}\"; target = \"{helper_id}\"; targetPath = \"src/util.rs\"; targetSymbol = \"crate::util::helper\"; }}\n    }}\n}}\n",
        id_of(&t.0, "logical.sysml", "action", "compute"),
        id_of(&t.0, "logical.sysml", "action", "keep"),
    );
    fs::write(t.0.join("allocations.sysml"), alloc).unwrap();
    run(&t.0, &["index"]);
    let (code, v) = run(&t.0, &["physical", "check"]);
    assert_eq!(code, 0, "{v}");
    assert_eq!(
        v["data"]["summary"],
        serde_json::json!({"errors": 0, "warnings": 0})
    );
    let (code, out) = text(&t.0, &["physical", "check"]);
    assert_eq!(code, 0);
    assert!(out.contains("0 errors, 0 warnings"), "{out}");

    // New code is untraced: a warning (exit 0), and an error with --strict (exit 1).
    let compute = id_of(&t.0, "logical.sysml", "action", "compute");
    fs::write(t.0.join("src/extra.rs"), "pub fn more() {}\n").unwrap();
    run(&t.0, &["physical", "extract"]);
    // Extract replaces only the generated file's entries of ids.json.
    assert_eq!(id_of(&t.0, "logical.sysml", "action", "compute"), compute);
    assert!(fs::read_to_string(t.0.join(".sysml/ids.json"))
        .unwrap()
        .contains("allocations.sysml"));
    let (code, v) = run(&t.0, &["physical", "check"]);
    assert_eq!(code, 0, "{v}");
    assert_eq!(v["data"]["summary"]["warnings"], 2);
    let (code, _) = run(&t.0, &["physical", "check", "--strict"]);
    assert_eq!(code, 1);
    let (_, out) = text(&t.0, &["physical", "check"]);
    assert!(out.contains("physical/model.sysml:"), "{out}");
    assert!(out.contains("warning physical-untraced-element"), "{out}");

    // Remove a source file: the allocation to its symbol is an error naming symbol and path.
    fs::remove_file(t.0.join("src/util.rs")).unwrap();
    fs::write(t.0.join("src/lib.rs"), "pub fn run(n: i32) -> i32 { n }\n").unwrap();
    let (code, v) = run(&t.0, &["physical", "extract"]);
    assert_eq!(code, 0, "{v}");
    assert!(!v["data"]["removed"].as_array().unwrap().is_empty());
    run(&t.0, &["index"]);
    let (code, v) = run(&t.0, &["physical", "check"]);
    assert_eq!(code, 1, "{v}");
    let d = v["diagnostics"]
        .as_array()
        .unwrap()
        .iter()
        .find(|d| d["code"] == "physical-allocation-removed")
        .unwrap_or_else(|| panic!("{v}"));
    assert_eq!(d["file"], "allocations.sysml");
    assert!(d["message"].as_str().unwrap().contains("helper"), "{d}");
}

#[test]
fn architecture_rule_is_enabled_by_config() {
    let t = project("arch");
    fs::write(
        t.0.join("logical.sysml"),
        "package Logical {\n    part engine { action compute; }\n    part storage { action keep; }\n}\n",
    )
    .unwrap();
    run(&t.0, &["physical", "extract"]);
    run(&t.0, &["index"]);
    let alloc = format!(
        "package Allocations {{\n    allocation a1 {{ @Allocation {{ source = \"{}\"; target = \"{}\"; }} }}\n    allocation a2 {{ @Allocation {{ source = \"{}\"; target = \"{}\"; }} }}\n}}\n",
        id_of(&t.0, "logical.sysml", "action", "compute"),
        id_of(&t.0, "physical/model.sysml", "action", "run"),
        id_of(&t.0, "logical.sysml", "action", "keep"),
        id_of(&t.0, "physical/model.sysml", "action", "helper"),
    );
    fs::write(t.0.join("allocations.sysml"), alloc).unwrap();
    run(&t.0, &["index"]);
    let (_, v) = run(&t.0, &["physical", "check"]);
    assert!(codes(&v).is_empty(), "off by default: {v}");
    let toml = fs::read_to_string(t.0.join("sysml.toml")).unwrap();
    fs::write(
        t.0.join("sysml.toml"),
        format!("{toml}architecture-check = true\n"),
    )
    .unwrap();
    let (code, v) = run(&t.0, &["physical", "check"]);
    assert_eq!(code, 0, "{v}");
    assert_eq!(codes(&v), vec!["physical-architecture-violation"]);
}

#[test]
fn validate_reports_the_drift_rules_too() {
    let t = project("validate");
    // Nothing physical yet: validate is as before.
    let (code, v) = run(&t.0, &["validate"]);
    assert_eq!(code, 0, "{v}");
    assert!(!codes(&v).iter().any(|c| c.starts_with("physical-")));
    run(&t.0, &["physical", "extract"]);
    let (code, v) = run(&t.0, &["validate"]);
    assert_eq!(code, 1, "{v}");
    assert!(
        codes(&v).contains(&"physical-unallocated-function".to_string()),
        "{v}"
    );
    let (code, v) = run(&t.0, &["validate", "--rule", "physical-untraced-element"]);
    assert_eq!(code, 0, "warnings only: {v}");
    assert!(codes(&v).iter().all(|c| c == "physical-untraced-element"));
    assert!(v["data"]["summary"]["warnings"].as_i64().unwrap() > 0);
}

#[test]
fn physical_help_has_examples() {
    let t = Tmp::new("help");
    let (code, out) = text(&t.0, &["physical", "extract", "-h"]);
    assert_eq!(code, 0);
    assert!(out.contains("Examples"), "{out}");
    assert!(out.contains("sysml physical extract"), "{out}");
}

#[test]
fn sysml_tool_runs_the_physical_tools() {
    let t = project("tool");
    let (code, v) = run(&t.0, &["tool", "sysml_physical_extract", "--args", "{}"]);
    assert_eq!(code, 0, "{v}");
    assert_eq!(v["data"]["changed"], true);
    let (code, v) = run(&t.0, &["tool", "sysml_physical_check"]);
    assert_eq!(code, 1, "{v}");
    assert_eq!(v["data"]["summary"]["errors"], 2);
}

#[test]
fn allocate_verb_and_tool_write_the_allocation_file() {
    let t = project("allocate");
    run(&t.0, &["physical", "extract"]);
    run(&t.0, &["index"]);
    let (code, v) = run(
        &t.0,
        &[
            "physical",
            "allocate",
            "Logical::engine::compute",
            "src/lib.rs",
            "src/util.rs",
        ],
    );
    assert_eq!(code, 0, "{v}");
    assert_eq!(v["data"]["changed"], true);
    assert_eq!(v["data"]["added"].as_array().unwrap().len(), 2);
    let file = fs::read_to_string(t.0.join("allocations.sysml")).unwrap();
    assert!(file.contains("@Allocation") && file.contains("targetPath = \"src/lib.rs\""));
    let (code, v) = run(
        &t.0,
        &[
            "physical",
            "allocate",
            "Logical::engine::compute",
            "src/lib.rs",
        ],
    );
    assert_eq!((code, &v["data"]["changed"]), (0, &Value::Bool(false)));
    // Tool: a glob for the other function, then check.
    let (code, v) = run(
        &t.0,
        &[
            "tool",
            "sysml_physical_allocate",
            "--args",
            r#"{"logical":"Logical::storage::keep","physical":["src/**"]}"#,
        ],
    );
    assert_eq!(code, 0, "{v}");
    run(&t.0, &["index"]);
    let (code, v) = run(&t.0, &["physical", "check"]);
    assert_eq!(code, 0, "{v}");
    assert!(codes(&v).is_empty(), "{v}");
    // Unknown elements are usage errors; --remove works.
    let (code, _) = run(
        &t.0,
        &["physical", "allocate", "Logical::nope", "src/lib.rs"],
    );
    assert_eq!(code, 2);
    let (code, v) = run(
        &t.0,
        &[
            "physical",
            "allocate",
            "Logical::storage::keep",
            "src/**",
            "--remove",
        ],
    );
    assert_eq!(code, 0, "{v}");
    assert_eq!(v["data"]["removed"].as_array().unwrap().len(), 1);
}

fn model_ids(dir: &Path) -> String {
    let v: Value =
        serde_json::from_str(&fs::read_to_string(dir.join(".sysml/ids.json")).unwrap()).unwrap();
    let mut ids: Vec<String> = v["elements"]
        .as_object()
        .unwrap()
        .iter()
        .filter(|(_, e)| e["file"] == "physical/model.sysml")
        .map(|(k, _)| k.clone())
        .collect();
    ids.sort();
    ids.join(",")
}

/// #779: `extract --check` ignores symbol-hash-only differences, lists renames, and a stale
/// committed hash does not lose IDs on the next full regeneration (matching is by @CodeRef
/// first).
#[test]
fn extract_check_ignores_hash_only_changes() {
    let t = project("hashonly");
    run(&t.0, &["physical", "extract"]);
    let before = fs::read_to_string(t.0.join("physical/model.sysml")).unwrap();
    let ids = model_ids(&t.0);
    // Body-only change: passes, one summary line, nothing written.
    fs::write(
        t.0.join("src/util.rs"),
        "pub fn helper(x: i32) -> i32 { x + 100 }\n",
    )
    .unwrap();
    let (code, v) = run(&t.0, &["physical", "extract", "--check"]);
    assert_eq!(code, 0, "{v}");
    assert_eq!(v["data"]["changed"], false);
    assert!(v["data"]["hashOnly"].as_u64().unwrap() >= 1, "{v}");
    let (code, out) = text(&t.0, &["physical", "extract", "--check"]);
    assert_eq!(code, 0, "{out}");
    assert!(out.contains("hash-only differences ignored"), "{out}");
    assert_eq!(
        fs::read_to_string(t.0.join("physical/model.sysml")).unwrap(),
        before
    );
    // IDs and the model survive the next full regeneration.
    run(&t.0, &["physical", "extract"]);
    assert_eq!(model_ids(&t.0), ids);
    // Converted line endings and a reordered source are no drift.
    for f in ["physical/model.sysml", "physical/Physical.sysml"] {
        let crlf = fs::read_to_string(t.0.join(f))
            .unwrap()
            .replace("\r\n", "\n")
            .replace('\n', "\r\n");
        fs::write(t.0.join(f), crlf).unwrap();
    }
    let (code, out) = text(&t.0, &["physical", "extract", "--check"]);
    assert_eq!(code, 0, "{out}");
}

#[test]
fn extract_check_fails_on_library_and_id_drift() {
    let t = project("sidecar");
    run(&t.0, &["physical", "extract"]);
    let lib = t.0.join("physical/Physical.sysml");
    let lib_text = fs::read_to_string(&lib).unwrap();
    fs::write(&lib, format!("{lib_text}// edited\n")).unwrap();
    let (code, out) = text(&t.0, &["physical", "extract", "--check"]);
    assert_eq!(code, 1, "{out}");
    assert!(
        out.contains("library file physical/Physical.sysml"),
        "{out}"
    );
    fs::write(&lib, lib_text).unwrap();
    // The entry of one function is gone from the sidecar: it would get a new ID.
    let helper = id_of(&t.0, "physical/model.sysml", "action", "helper");
    let ids = t.0.join(".sysml/ids.json");
    let mut v: Value = serde_json::from_str(&fs::read_to_string(&ids).unwrap()).unwrap();
    v["elements"].as_object_mut().unwrap().remove(&helper);
    fs::write(&ids, v.to_string()).unwrap();
    let (code, out) = text(&t.0, &["physical", "extract", "--check"]);
    assert_eq!(code, 1, "{out}");
    assert!(out.contains(".sysml/ids.json does not match"), "{out}");
}

/// A project whose committed hash of `helper` is stale, with an allocation to `helper`.
fn stale_helper(tag: &str) -> (Tmp, String) {
    let t = project(tag);
    run(&t.0, &["check"]);
    run(&t.0, &["physical", "extract"]);
    let helper = id_of(&t.0, "physical/model.sysml", "action", "helper");
    let (code, v) = run(
        &t.0,
        &["physical", "allocate", "Logical::engine::compute", &helper],
    );
    assert_eq!(code, 0, "{v}");
    (t, helper)
}

fn rename_caller(t: &Tmp) {
    let lib = fs::read_to_string(t.0.join("src/lib.rs")).unwrap();
    fs::write(t.0.join("src/lib.rs"), lib.replace("helper", "assist")).unwrap();
}

#[test]
fn stale_hash_rename_keeps_the_id_and_says_so() {
    let (t, helper) = stale_helper("stale-rename");
    let body = "pub fn assist(x: i32) -> i32 { x + 200 }\n";
    fs::write(t.0.join("src/util.rs"), body).unwrap();
    rename_caller(&t);
    let (code, out) = text(&t.0, &["physical", "extract", "--check"]);
    assert_eq!(code, 1, "{out}");
    assert!(out.contains("Matched by structure"), "{out}");
    let (code, v) = run(&t.0, &["physical", "extract"]);
    assert_eq!(code, 0, "{v}");
    let r = &v["data"]["reused"][0];
    assert_eq!(r["matchedBy"], "structure", "{v}");
    assert_eq!(r["allocations"][0]["name"], "compute", "{v}");
    assert_eq!(
        id_of(&t.0, "physical/model.sysml", "action", "assist"),
        helper
    );
}

#[test]
fn stale_hash_ambiguous_rename_names_the_allocations() {
    let (t, helper) = stale_helper("stale-ambiguous");
    let body =
        "pub fn assist(x: i32) -> i32 { x + 200 }\npub fn other(x: i32) -> i32 { x + 300 }\n";
    fs::write(t.0.join("src/util.rs"), body).unwrap();
    rename_caller(&t);
    let (code, out) = text(&t.0, &["physical", "extract"]);
    assert_eq!(code, 0, "{out}");
    let line = out.lines().find(|l| l.contains("removed:")).unwrap();
    for part in [
        "helper",
        "util::assist",
        "util::other",
        "compute (e_",
        "allocations.sysml:",
    ] {
        assert!(line.contains(part), "{part}: {line}");
    }
    assert!(!model_ids(&t.0).contains(&helper));
}

#[test]
fn extract_check_lists_a_rename() {
    let t = project("renamed");
    run(&t.0, &["physical", "extract"]);
    let helper = id_of(&t.0, "physical/model.sysml", "action", "helper");
    fs::write(
        t.0.join("src/util.rs"),
        "pub fn assist(x: i32) -> i32 { x }\n",
    )
    .unwrap();
    let (code, out) = text(&t.0, &["physical", "extract", "--check"]);
    assert_eq!(code, 1, "{out}");
    assert!(out.contains("renamed (ID e_"), "{out}");
    assert!(out.contains("assist"), "{out}");
    // Regenerating keeps the ID of the renamed function.
    run(&t.0, &["physical", "extract"]);
    assert_eq!(
        id_of(&t.0, "physical/model.sysml", "action", "assist"),
        helper
    );
}

#[test]
fn validate_skips_open_functions_and_warns_when_built() {
    let t = project("planned");
    fs::write(
        t.0.join("logical.sysml"),
        "package L {\n    action def Plan { @StatusInfo { status = StatusKind::open; } }\n}\n",
    )
    .unwrap();
    run(&t.0, &["physical", "extract"]);
    let (_, v) = run(&t.0, &["validate"]);
    assert!(
        !codes(&v).contains(&"physical-unallocated-function".to_string()),
        "{v}"
    );
    run(&t.0, &["index"]);
    let run_id = id_of(&t.0, "physical/model.sysml", "action", "run");
    let plan_id = id_of(&t.0, "logical.sysml", "action def", "Plan");
    fs::write(
        t.0.join("allocations.sysml"),
        format!("package Allocations {{\n    allocation a1 {{\n        @Allocation {{ source = \"{plan_id}\"; target = \"{run_id}\"; }}\n    }}\n}}\n"),
    )
    .unwrap();
    run(&t.0, &["index"]);
    let (_, v) = run(&t.0, &["validate"]);
    assert!(
        codes(&v).contains(&"physical-planned-function-built".to_string()),
        "{v}"
    );
}
