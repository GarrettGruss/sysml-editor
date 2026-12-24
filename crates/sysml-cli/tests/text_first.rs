//! `sysml check` and `sysml apply --ops` (add-text-first-authoring, D159 to D163), headless on disk.

use assert_cmd::Command;
use serde_json::{json, Value};
use std::path::PathBuf;

const MODEL: &str = "package P {\n  part def Vehicle {\n    attribute mass;\n    part engine;\n  }\n  part def Engine;\n}\n";

struct Ws(PathBuf);

impl Ws {
    fn new(tag: &str) -> Self {
        let p = std::env::temp_dir().join(format!("sysml-textfirst-{}-{tag}", std::process::id()));
        let _ = std::fs::remove_dir_all(&p);
        std::fs::create_dir_all(&p).unwrap();
        std::fs::write(p.join("m.sysml"), MODEL).unwrap();
        Ws(p)
    }
    fn write(&self, name: &str, text: &str) {
        std::fs::write(self.0.join(name), text).unwrap();
    }
    fn read(&self, name: &str) -> String {
        std::fs::read_to_string(self.0.join(name)).unwrap_or_default()
    }
    fn cmd(&self, args: &[&str]) -> Command {
        let mut c = Command::cargo_bin("sysml").unwrap();
        c.args(args).arg("--workspace").arg(&self.0);
        c
    }
    fn run(&self, args: &[&str]) -> (i32, Value, String) {
        let out = self.cmd(args).output().unwrap();
        (
            out.status.code().unwrap(),
            serde_json::from_slice(&out.stdout).unwrap_or(Value::Null),
            String::from_utf8_lossy(&out.stdout).to_string()
                + &String::from_utf8_lossy(&out.stderr),
        )
    }
    fn json(&self, args: &[&str]) -> (i32, Value) {
        let mut a = args.to_vec();
        a.extend(["--format", "json"]);
        let (c, v, _) = self.run(&a);
        (c, v)
    }
    fn apply(&self, ops: &Value) -> (i32, Value) {
        self.write("ops.json", &ops.to_string());
        let p = self.0.join("ops.json");
        let (c, v) = self.json(&["apply", "--ops", p.to_str().unwrap()]);
        std::fs::remove_file(p).unwrap();
        (c, v)
    }
}

impl Drop for Ws {
    fn drop(&mut self) {
        let _ = std::fs::remove_dir_all(&self.0);
    }
}

fn codes(v: &Value) -> Vec<String> {
    v["diagnostics"]
        .as_array()
        .unwrap()
        .iter()
        .map(|d| d["code"].as_str().unwrap().to_string())
        .collect()
}

// ------------------------------------------------------------------------------------- check

#[test]
fn check_clean_exits_zero_with_ids() {
    let ws = Ws::new("clean");
    let (c, v) = ws.json(&["check"]);
    assert_eq!(c, 0);
    assert_eq!(v["command"], "check");
    assert_eq!(v["ok"], true);
    assert_eq!(v["data"]["summary"], json!({"errors": 0, "warnings": 0}));
    assert_eq!(v["data"]["ids"]["added"], 5);
    assert_eq!(v["data"]["ids"]["kept"], 0);
    assert!(ws.read(".sysml/ids.json").contains("Vehicle"));
    // A second run keeps every ID.
    let (_, v) = ws.json(&["check"]);
    assert_eq!(v["data"]["ids"]["kept"], 5);
    assert_eq!(v["data"]["ids"]["added"], 0);
}

#[test]
fn check_syntax_error_reports_position_and_hint() {
    let ws = Ws::new("syntax");
    ws.write("bad.sysml", "package Q {\n  part def X {\n");
    let (c, v) = ws.json(&["check"]);
    assert_eq!(c, 1);
    let d = v["diagnostics"]
        .as_array()
        .unwrap()
        .iter()
        .find(|d| d["file"] == "bad.sysml")
        .unwrap();
    assert_eq!(d["code"], "syntax-error");
    assert_eq!(d["severity"], "error");
    assert!(!d["hint"].as_str().unwrap().is_empty());
    assert!(d["range"]["start"]["line"].as_u64().is_some());
    // A broken file gets no IDs of its own.
    assert!(!ws.read(".sysml/ids.json").contains("bad.sysml"));
}

#[test]
fn check_unresolved_name_is_a_warning_and_exits_zero() {
    let ws = Ws::new("unresolved");
    ws.write("u.sysml", "package U {\n  part x : Missing;\n}\n");
    let (c, v) = ws.json(&["check", "u.sysml"]);
    assert_eq!(c, 0);
    assert_eq!(codes(&v), ["unresolved-name"]);
    assert_eq!(v["diagnostics"][0]["severity"], "warning");
    assert_eq!(v["diagnostics"][0]["range"]["start"]["line"], 1);
    assert_eq!(v["data"]["files"], 1);
}

#[test]
fn check_strict_fails_on_warnings_only() {
    let ws = Ws::new("strict");
    ws.write("u.sysml", "package U {\n  part x : Missing;\n}\n");
    let (c, _) = ws.json(&["check", "u.sysml"]);
    assert_eq!(c, 0);
    let (c, v) = ws.json(&["check", "--strict", "u.sysml"]);
    assert_eq!(c, 1);
    assert_eq!(codes(&v), ["unresolved-name"]);
}

#[test]
fn check_strict_clean_exits_zero() {
    let ws = Ws::new("strict-clean");
    ws.write("c.sysml", "package C {\n  part def A;\n}\n");
    let (c, _) = ws.json(&["check", "--strict"]);
    assert_eq!(c, 0);
}

#[test]
fn check_inherited_feature_changed_by_a_usage_is_an_error() {
    let ws = Ws::new("inherit");
    ws.write(
        "u.sysml",
        "package U {\n  part car : P::Vehicle {\n    attribute mass;\n    part ok : P::Engine;\n  }\n}\n",
    );
    let (c, v, text) = ws.run(&["check"]);
    assert_eq!(c, 1, "{text}");
    assert!(
        text.contains("u.sysml:3:15 error inherited-feature"),
        "{text}"
    );
    assert!(
        text.contains("(hint: change 'mass' in its definition 'P::Vehicle'"),
        "{text}"
    );
    let _ = v;
    let (_, v) = ws.json(&["check"]);
    assert_eq!(codes(&v), ["inherited-feature"]);
}

#[test]
fn check_redefinition_of_an_inherited_feature_is_fine() {
    let ws = Ws::new("redefine");
    ws.write(
        "u.sysml",
        "package U {\n  part car : P::Vehicle {\n    :>> mass = 5;\n  }\n}\n",
    );
    let (c, v) = ws.json(&["check"]);
    assert_eq!(c, 0, "{v}");
    assert!(codes(&v).is_empty());
}

#[test]
fn check_specification_rule_has_a_hint() {
    let ws = Ws::new("rule");
    ws.write(
        "sysml.toml",
        "[project]\nname = \"t\"\nversion = \"0.1.0\"\n\n[format]\ncheck = \"off\"\n",
    );
    ws.write(
        "r.sysml",
        "package R {\n  part def A { attribute n [5..2]; }\n}\n",
    );
    let (c, v) = ws.json(&["check"]);
    assert_eq!(c, 1);
    assert_eq!(codes(&v), ["validateMultiplicityBounds"]);
    assert!(v["diagnostics"][0]["hint"]
        .as_str()
        .unwrap()
        .contains("lower bound"));
}

#[test]
fn check_named_files_only_but_context_of_all() {
    let ws = Ws::new("named");
    ws.write("bad.sysml", "package Q {\n  part y : Nope;\n}\n");
    ws.write("ok.sysml", "package O {\n  part z : P::Engine;\n}\n");
    // ok.sysml resolves P::Engine from m.sysml; bad.sysml is not reported.
    let (c, v) = ws.json(&["check", "ok.sysml"]);
    assert_eq!(c, 0);
    assert!(codes(&v).is_empty());
    let (_, v) = ws.json(&["check"]);
    assert_eq!(codes(&v), ["unresolved-name"]);
}

#[test]
fn check_unknown_file_is_a_usage_error() {
    let ws = Ws::new("unknown");
    let (c, v) = ws.json(&["check", "nope.sysml"]);
    assert_eq!(c, 2);
    assert!(v["error"].as_str().unwrap().contains("nope.sysml"));
}

#[test]
fn check_text_lines_and_count() {
    let ws = Ws::new("text");
    ws.write("u.sysml", "package U {\n  part x : Missing;\n}\n");
    let (c, _, text) = ws.run(&["check"]);
    assert_eq!(c, 0);
    let first = text.lines().next().unwrap();
    assert!(first.starts_with("u.sysml:2:"), "{first}");
    assert!(first.contains(" warning unresolved-name "), "{first}");
    assert!(first.contains("(hint: "), "{first}");
    assert!(
        text.contains("2 files, 0 errors, 1 warnings; ids:"),
        "{text}"
    );
}

#[test]
fn check_dodaf_without_library_warns_and_exits_zero() {
    let ws = Ws::new("dodaf-lib");
    let (c, v) = ws.json(&["check", "--dodaf"]);
    assert_eq!(c, 0);
    assert_eq!(codes(&v), ["dodaf.library-missing"]);
    assert_eq!(v["diagnostics"][0]["severity"], "warning");
}

#[test]
fn check_dodaf_gaps_are_warnings_and_do_not_fail() {
    let ws = Ws::new("dodaf-gaps");
    let (c, v) = ws.apply(&json!([
        {"tool": "sysml_dodaf_generate", "args": {"addLibrary": true}},
    ]));
    assert_eq!(c, 0, "{v}");
    assert!(ws.0.join("DoDAF.sysml").exists());
    let (c, v) = ws.json(&["check", "--dodaf"]);
    assert_eq!(c, 0, "{v}");
    let list = codes(&v);
    assert!(!list.is_empty());
    assert!(list.iter().all(|c| c.starts_with("dodaf.")), "{list:?}");
    assert!(v["diagnostics"]
        .as_array()
        .unwrap()
        .iter()
        .all(|d| d["severity"] == "warning"));
    // Without --dodaf the same model has no problems.
    let (_, v) = ws.json(&["check"]);
    assert!(codes(&v).is_empty());
}

#[test]
fn check_dodaf_skips_untagged_packages_when_an_architecture_is_tagged() {
    let ws = Ws::new("dodaf-scope");
    let (c, v) = ws.apply(&json!([
        {"tool": "sysml_dodaf_generate", "args": {"addLibrary": true}},
    ]));
    assert_eq!(c, 0, "{v}");
    ws.write(
        "arch.sysml",
        "package Arch {\n  private import DoDAF::*;\n  #Capability part def Sys;\n}\n",
    );
    ws.write("rules.sysml", "package RuleCheck {\n  part def R;\n}\n");
    ws.write("uc.sysml", "package UseCases {\n  part def U;\n}\n");
    let (_, v) = ws.json(&["check", "--dodaf"]);
    for d in v["diagnostics"].as_array().unwrap() {
        let f = d["file"].as_str().unwrap_or("");
        assert!(f != "rules.sysml" && f != "uc.sysml", "{d}");
    }
}

#[test]
fn check_errors_still_fail_with_dodaf() {
    let ws = Ws::new("dodaf-err");
    ws.write(
        "r.sysml",
        "package R {\n  part def A { attribute n [5..2]; }\n}\n",
    );
    let (c, _) = ws.json(&["check", "--dodaf"]);
    assert_eq!(c, 1);
}

#[test]
fn check_new_elements_get_ids_and_a_text_rename_is_reported() {
    let ws = Ws::new("rename");
    ws.json(&["check"]);
    let before = ws.read(".sysml/ids.json");
    // Add an element: the old IDs stay, one is added.
    ws.write(
        "m.sysml",
        &format!("{}package N {{ part def New; }}\n", MODEL),
    );
    let (_, v) = ws.json(&["check"]);
    assert_eq!(v["data"]["ids"]["added"], 2);
    assert_eq!(v["data"]["ids"]["kept"], 5);
    assert!(ws.read(".sysml/ids.json").len() > before.len());
    // Rename Engine to Motor in the text.
    ws.write(
        "m.sysml",
        &format!(
            "{}package N {{ part def New; }}\n",
            MODEL.replace("Engine", "Motor")
        ),
    );
    let (c, v) = ws.json(&["check"]);
    assert_eq!(c, 0);
    let rn: Vec<&Value> = v["diagnostics"]
        .as_array()
        .unwrap()
        .iter()
        .filter(|d| d["code"] == "probable-rename")
        .collect();
    assert_eq!(rn.len(), 1, "{v}");
    assert!(rn[0]["hint"].as_str().unwrap().contains("sysml rename"));
    assert_eq!(
        v["data"]["ids"]["probableRenames"][0],
        json!({"file": "m.sysml", "from": "Engine", "to": "Motor"})
    );
}

// ------------------------------------------------------------------------------------- apply

#[test]
fn apply_runs_all_operations_and_later_ones_see_earlier_results() {
    let ws = Ws::new("apply-ok");
    let (c, v) = ws.apply(&json!([
        {"tool": "sysml_create_element", "args": {"owner": "P", "kind": "part def", "name": "Wheel"}},
        {"tool": "sysml_create_element", "args": {"owner": "P::Wheel", "kind": "attribute", "name": "radius"}},
        {"tool": "sysml_create_element", "args": {"owner": "P::Vehicle", "kind": "part", "name": "wheel", "type": "P::Wheel"}},
    ]));
    assert_eq!(c, 0, "{v}");
    assert_eq!(v["command"], "apply");
    assert_eq!(v["data"]["written"], true);
    assert_eq!(v["data"]["operations"].as_array().unwrap().len(), 3);
    assert_eq!(v["data"]["filesWritten"], json!(["m.sysml"]));
    assert_eq!(v["data"]["summary"]["errors"], 0);
    let text = ws.read("m.sysml");
    assert!(text.contains("part def Wheel"), "{text}");
    assert!(text.contains("attribute radius"), "{text}");
    assert!(
        text.contains("part wheel : P::Wheel") || text.contains("part wheel : Wheel"),
        "{text}"
    );
    assert!(ws.read(".sysml/ids.json").contains("radius"));
    // The problem list of check follows the result.
    assert!(v["data"]["ids"]["added"].as_u64().unwrap() >= 3);
}

#[test]
fn apply_failure_at_operation_three_changes_nothing() {
    let ws = Ws::new("apply-fail");
    ws.json(&["check"]);
    let (text_before, ids_before) = (ws.read("m.sysml"), ws.read(".sysml/ids.json"));
    let (c, v) = ws.apply(&json!([
        {"tool": "sysml_create_element", "args": {"owner": "P", "kind": "part def", "name": "Wheel"}},
        {"tool": "sysml_create_element", "args": {"owner": "P::Wheel", "kind": "attribute", "name": "radius"}},
        {"tool": "sysml_create_element", "args": {"owner": "P::DoesNotExist", "kind": "part", "name": "x"}},
        {"tool": "sysml_create_element", "args": {"owner": "P", "kind": "part def", "name": "Never"}},
    ]));
    assert_eq!(c, 1, "{v}");
    assert_eq!(v["data"]["written"], false);
    assert_eq!(v["data"]["failed"]["index"], 3);
    assert_eq!(v["data"]["failed"]["tool"], "sysml_create_element");
    assert!(!v["data"]["failed"]["error"].as_str().unwrap().is_empty());
    assert_eq!(codes(&v), ["apply.failed"]);
    assert!(v["diagnostics"][0]["message"]
        .as_str()
        .unwrap()
        .contains("operation 3"));
    assert_eq!(ws.read("m.sysml"), text_before);
    assert_eq!(ws.read(".sysml/ids.json"), ids_before);
    assert!(!ws.read("m.sysml").contains("Wheel"));
}

#[test]
fn apply_failure_after_a_new_file_creates_no_file() {
    let ws = Ws::new("apply-newfile");
    let (c, v) = ws.apply(&json!([
        {"tool": "sysml_dodaf_generate", "args": {"addLibrary": true}},
        {"tool": "sysml_create_element", "args": {"owner": "Nope", "kind": "part", "name": "x"}},
    ]));
    assert_eq!(c, 1, "{v}");
    assert_eq!(v["data"]["failed"]["index"], 2);
    assert!(!ws.0.join("DoDAF.sysml").exists());
}

#[test]
fn apply_reads_stdin() {
    let ws = Ws::new("apply-stdin");
    let ops = json!([
        {"tool": "sysml_create_element", "args": {"owner": "P", "kind": "part def", "name": "Wheel"}},
    ])
    .to_string();
    let out = ws
        .cmd(&["apply", "--ops", "-", "--format", "json"])
        .write_stdin(ops)
        .output()
        .unwrap();
    assert_eq!(out.status.code(), Some(0));
    let v: Value = serde_json::from_slice(&out.stdout).unwrap();
    assert_eq!(v["data"]["written"], true);
    assert!(ws.read("m.sysml").contains("Wheel"));
}

#[test]
fn apply_prints_check_problems_after_writing() {
    let ws = Ws::new("apply-problems");
    ws.write("u.sysml", "package U {\n  part x : Missing;\n}\n");
    let (c, v) = ws.apply(&json!([
        {"tool": "sysml_create_element", "args": {"owner": "P", "kind": "part def", "name": "Wheel"}},
    ]));
    assert_eq!(c, 0, "{v}");
    assert_eq!(codes(&v), ["unresolved-name"]);
    assert_eq!(v["data"]["summary"]["warnings"], 1);
}

#[test]
fn apply_bad_operation_lists_are_usage_errors() {
    let ws = Ws::new("apply-usage");
    for bad in [
        "not json",
        "{}",
        "[]",
        "[{\"args\":{}}]",
        "[{\"tool\":\"sysml_ui_state\",\"args\":{}}]",
        "[{\"tool\":\"sysml_get_element\",\"args\":5}]",
    ] {
        ws.write("ops.json", bad);
        let p = ws.0.join("ops.json");
        let (c, v) = ws.json(&["apply", "--ops", p.to_str().unwrap()]);
        assert_eq!(c, 2, "{bad}: {v}");
        assert!(v["error"].is_string());
    }
    let (c, _) = ws.json(&["apply", "--ops", "/no/such/file.json"]);
    assert_eq!(c, 3);
    assert_eq!(ws.read("m.sysml"), MODEL);
}

// ------------------------------------------------------------- review fixes (#644)

fn id_of(ws: &Ws, qn: &str) -> String {
    let (_, v) = ws.json(&["query", "--qualified-name", qn]);
    v["data"]["matches"][0]["id"].as_str().unwrap().to_string()
}

#[test]
fn apply_keeps_the_ids_the_operations_minted_and_kept() {
    let ws = Ws::new("apply-ids");
    ws.json(&["check"]);
    let engine = id_of(&ws, "P::Engine");
    let (c, v) = ws.apply(&json!([
        {"tool": "sysml_create_element", "args": {"owner": "P", "kind": "part def", "name": "Wheel"}},
        {"tool": "sysml_create_diagram", "args": {"root": "P", "kind": "general", "path": "d.sysmld", "elements": ["P::Wheel"]}},
        {"tool": "sysml_rename_element", "args": {"element": "P::Engine", "newName": "Motor"}},
    ]));
    assert_eq!(c, 0, "{v}");
    // The rename keeps the ID and is no probable text rename.
    assert_eq!(id_of(&ws, "P::Motor"), engine);
    assert!(codes(&v).is_empty(), "{v}");
    assert_eq!(v["data"]["ids"]["probableRenames"], json!([]));
    // The ID stored for the new element is the one a later check keeps.
    let wheel = id_of(&ws, "P::Wheel");
    assert!(ws.read(".sysml/ids.json").contains(&wheel));
    assert!(ws.read("d.sysmld").contains("P::Wheel"));
    let (_, v) = ws.json(&["check"]);
    assert_eq!(v["data"]["ids"]["added"], 0, "{v}");
    assert_eq!(v["data"]["ids"]["orphaned"], 0, "{v}");
    assert_eq!(id_of(&ws, "P::Wheel"), wheel);
}

#[test]
fn apply_delete_tombstones_the_element() {
    let ws = Ws::new("apply-delete");
    ws.json(&["check"]);
    let engine = id_of(&ws, "P::Engine");
    let (c, v) = ws.apply(&json!([
        {"tool": "sysml_delete_element", "args": {"element": "P::Engine"}},
    ]));
    assert_eq!(c, 0, "{v}");
    assert_eq!(v["data"]["ids"]["orphaned"], 1);
    let ids = ws.read(".sysml/ids.json");
    assert!(ids.contains(&engine), "{ids}");
    assert!(
        ids.contains("tombstones") || ids.contains("deletedAt"),
        "{ids}"
    );
}

#[test]
fn check_inherited_rule_ignores_private_and_library_features() {
    let ws = Ws::new("inherit-scope");
    ws.write(
        "sysml.toml",
        "[project]\nname = \"t\"\nversion = \"0.1.0\"\n\n[format]\ncheck = \"off\"\n",
    );
    ws.write(
        "u.sysml",
        "package U {\n  part def Base { private attribute secret; attribute shown; }\n  part a : Base { attribute secret; }\n  part d : Parts::Part { attribute ownedStates; }\n  part b : Base { attribute shown; }\n}\n",
    );
    let (c, v) = ws.json(&["check"]);
    assert_eq!(c, 1, "{v}");
    // Only the public inherited `shown` is reported: not the private `secret`, not the library's `ownedStates`.
    assert_eq!(codes(&v), ["inherited-feature"]);
    assert_eq!(v["diagnostics"][0]["range"]["start"]["line"], 4);
}

#[test]
fn io_failures_exit_3() {
    let ws = Ws::new("io");
    let (c, v) = ws.json(&["apply", "--ops", "/no/such/file.json"]);
    assert_eq!(c, 3, "{v}");
    assert!(v["error"].is_string());
}

#[test]
fn a_failed_write_leaves_every_file_as_it_was() {
    let ws = Ws::new("atomic");
    // `m.sysml` becomes a directory target that cannot be replaced by a file rename.
    let ops = json!([
        {"tool": "sysml_create_element", "args": {"owner": "P", "kind": "part def", "name": "Wheel"}},
        {"tool": "sysml_export_package", "args": {"qualifiedName": "P", "path": "out/p.sysml", "mode": "copy"}},
    ]);
    std::fs::create_dir_all(ws.0.join("out/p.sysml")).unwrap();
    let before = ws.read("m.sysml");
    let (c, v) = ws.apply(&ops);
    // Either the operation refused the occupied path (exit 1) or the write failed (exit 3);
    // in both cases the model file is unchanged.
    assert!(c == 1 || c == 3, "{c} {v}");
    if c == 3 {
        assert_eq!(v["data"]["written"], false, "{v}");
    }
    assert_eq!(ws.read("m.sysml"), before);
}

#[test]
fn dodaf_generate_document_links_the_live_sysmld_diagrams() {
    let ws = Ws::new("dodaf-links");
    ws.write(
        "Model.sysml",
        include_str!("../../../test/fixtures/dodaf-dispatch/Model.sysml"),
    );
    let (c, v) = ws.apply(&json!([
        {"tool": "sysml_dodaf_generate", "args": {"addLibrary": true}},
        {"tool": "sysml_dodaf_generate", "args": {"root": "Model", "diagramLinks": "sysmld"}},
    ]));
    assert_eq!(c, 0, "{v}");
    let doc = ws.read("docs/dodaf/Model.md");
    assert!(doc.contains("](../../Model-OV-2.sysmld)"), "{doc}");
    assert!(!doc.contains("](images/"), "{doc}");
}

#[test]
fn delete_removes_the_nodes_from_a_closed_diagram() {
    let ws = Ws::new("delete-diagram");
    ws.json(&["check"]);
    let d = json!({"version": 1, "kind": "general", "root": "P", "sources": ["m.sysml"],
        "nodes": [{"id": "n1", "ref": "P::Vehicle"}, {"id": "n2", "ref": "P::Vehicle::engine", "parent": "n1"}, {"id": "n3", "ref": "P::Engine"}],
        "edges": [{"id": "e1", "ref": "P::Vehicle::engine", "source": "n1", "target": "n3"}]});
    ws.write("d.sysmld", &d.to_string());
    let (c, v) = ws.json(&[
        "tool",
        "sysml_delete_impact",
        "--args",
        r#"{"element":"P::Vehicle"}"#,
    ]);
    assert_eq!(c, 0, "{v}");
    assert_eq!(v["data"]["indirect"]["diagramNodes"][0]["count"], 2, "{v}");
    let (c, v) = ws.json(&["delete", "--qualified-name", "P::Vehicle", "--force"]);
    assert_eq!(c, 0, "{v}");
    let text = ws.read("d.sysmld");
    assert!(
        !text.contains("Vehicle") && !text.contains("\"e1\""),
        "{text}"
    );
    assert!(text.contains("P::Engine"), "{text}");
    let (c, v) = ws.json(&["diagram", "check"]);
    assert_eq!(c, 0, "{v}");
}
