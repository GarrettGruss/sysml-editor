//! Integration tests of `create`, `index`, `query` and the edit verbs, headless on disk.

use assert_cmd::Command;
use serde_json::{json, Value};
use std::path::PathBuf;

const MODEL: &str = "package P {\n  part def Vehicle;\n  part def Engine;\n}\n";

struct Ws(PathBuf);

impl Ws {
    fn new(tag: &str) -> Self {
        let p = std::env::temp_dir().join(format!("sysml-verbs-{}-{tag}", std::process::id()));
        let _ = std::fs::remove_dir_all(&p);
        std::fs::create_dir_all(&p).unwrap();
        std::fs::write(p.join("m.sysml"), MODEL).unwrap();
        Ws(p)
    }
    fn run(&self, args: &[&str]) -> (i32, Value, String) {
        let out = Command::cargo_bin("sysml")
            .unwrap()
            .args(args)
            .arg("--workspace")
            .arg(&self.0)
            .output()
            .unwrap();
        let v = serde_json::from_slice(&out.stdout).unwrap_or(Value::Null);
        (
            out.status.code().unwrap(),
            v,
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
    fn text(&self) -> String {
        std::fs::read_to_string(self.0.join("m.sysml")).unwrap()
    }
    fn ids(&self) -> String {
        std::fs::read_to_string(self.0.join(".sysml/ids.json")).unwrap_or_default()
    }
}

impl Drop for Ws {
    fn drop(&mut self) {
        let _ = std::fs::remove_dir_all(&self.0);
    }
}

fn envelope_ok(v: &Value, command: &str, exit: i64) {
    assert_eq!(v["schemaVersion"], "1.0");
    assert_eq!(v["command"], command);
    assert_eq!(v["exitCode"], exit);
    assert_eq!(v["ok"], exit == 0);
    assert!(v["diagnostics"].is_array());
    assert!(v["data"].is_object());
}

#[test]
fn index_mints_ids_and_check_does_not_write() {
    let ws = Ws::new("index");
    let (c, v) = ws.json(&["index", "--check"]);
    assert_eq!(c, 0);
    envelope_ok(&v, "index", 0);
    assert_eq!(v["data"]["elements"], 3);
    assert_eq!(v["data"]["minted"], 3);
    assert!(!ws.0.join(".sysml/ids.json").exists());
    let (c, v) = ws.json(&["index"]);
    assert_eq!(c, 0);
    assert_eq!(v["data"]["files"], 1);
    assert!(ws.ids().contains("Vehicle"));
    let (_, v) = ws.json(&["index"]);
    assert_eq!(v["data"]["minted"], 0);
    let (c, v) = ws.json(&["index", "--rebuild-ids"]);
    assert_eq!(c, 0);
    assert_eq!(v["data"]["minted"], 3);
}

#[test]
fn query_by_name_kind_qn_and_id() {
    let ws = Ws::new("query");
    let (c, v) = ws.json(&["query", "--name", "E*"]);
    assert_eq!(c, 0);
    envelope_ok(&v, "query", 0);
    assert_eq!(v["data"]["matches"][0]["qualifiedName"], "P::Engine");
    assert_eq!(v["data"]["truncated"], false);
    let id = v["data"]["matches"][0]["id"].as_str().unwrap().to_string();
    let (_, v) = ws.json(&["query", "--kind", "PartDefinition", "--limit", "1"]);
    assert_eq!(v["data"]["matches"].as_array().unwrap().len(), 1);
    assert_eq!(v["data"]["truncated"], true);
    let (_, v) = ws.json(&["query", "--id", &id]);
    assert_eq!(v["data"]["matches"][0]["name"], "Engine");
    let (_, v) = ws.json(&["query", "--qualified-name", "P::Vehicle"]);
    assert_eq!(v["data"]["matches"][0]["kind"], "PartDefinition");
    let (c, _, text) = ws.run(&["query", "--name", "V*"]);
    assert_eq!(c, 0);
    assert!(text.contains("P::Vehicle") && text.contains("1 match"));
    // The kind as written in SysML and the lines counted from 1 (CLI-07.2).
    assert!(text.contains("(part def)"), "{text}");
    let first = text.lines().next().unwrap();
    let (a, b) = first.rsplit_once(':').unwrap().1.split_once('-').unwrap();
    assert!(
        a.parse::<u32>().unwrap() >= 1 && b.parse::<u32>().unwrap() >= a.parse::<u32>().unwrap()
    );
}

#[test]
fn create_dry_run_leaves_files_then_writes_and_updates_ids() {
    let ws = Ws::new("create");
    let (c, v) = ws.json(&[
        "create",
        "part",
        "engine",
        "--in",
        "P::Vehicle",
        "--dry-run",
    ]);
    assert_eq!(c, 0);
    envelope_ok(&v, "create", 0);
    assert_eq!(v["data"]["dryRun"], true);
    assert_eq!(v["data"]["element"]["qualifiedName"], "P::Vehicle::engine");
    assert!(v["data"]["changes"][0]["newText"]
        .as_str()
        .unwrap()
        .contains("part engine"));
    assert_eq!(ws.text(), MODEL);
    assert_eq!(ws.ids(), "");
    let (c, v) = ws.json(&[
        "create",
        "part",
        "engine",
        "--in",
        "P::Vehicle",
        "--file",
        "m.sysml",
    ]);
    assert_eq!(c, 0);
    assert_eq!(v["data"]["dryRun"], false);
    assert!(ws.text().contains("part engine;"));
    let id = v["data"]["element"]["id"].as_str().unwrap();
    assert!(ws.ids().contains(id));
}

#[test]
fn create_takes_doc_metadata_value_and_ref() {
    let ws = Ws::new("create-extras");
    let meta_lib = "package L {\n  metadata def Cap;\n  metadata def Vision { attribute text : ScalarValues::String; }\n}\n";
    std::fs::write(ws.0.join("l.sysml"), meta_lib).unwrap();
    let (c, v) = ws.json(&[
        "create",
        "part def",
        "Dispatcher",
        "--in",
        "P",
        "--doc",
        "Routes calls.",
        "--metadata",
        "#Cap",
        "--metadata",
        "Vision:text=Fast",
    ]);
    assert_eq!(c, 0, "{v}");
    let text = ws.text();
    assert!(text.contains("#Cap part def Dispatcher"), "{text}");
    assert!(text.contains("Routes calls."), "{text}");
    assert!(text.contains("@Vision"), "{text}");
    let (c, v) = ws.json(&[
        "create",
        "attribute",
        "id",
        "--in",
        "P::Vehicle",
        "--value",
        "NENA-i3",
    ]);
    assert_eq!(c, 0, "{v}");
    assert!(ws.text().contains("attribute id = \"NENA-i3\""));
    let (c, v) = ws.json(&[
        "create",
        "item",
        "std",
        "--in",
        "P::Vehicle",
        "--type",
        "P::Engine",
        "--ref",
    ]);
    assert_eq!(c, 0, "{v}");
    assert!(ws.text().contains("ref item std"));
    let (c, _, _) = ws.run(&["create", "part", "z", "--in", "P", "--metadata", "#"]);
    assert_eq!(c, 2);
}

#[test]
fn create_metadata_and_value_typing() {
    let ws = Ws::new("create-typing");
    let lib = "package L {\n  metadata def Vision { attribute text : ScalarValues::String; attribute n : ScalarValues::Integer; }\n}\n";
    std::fs::write(ws.0.join("l.sysml"), lib).unwrap();
    let (c, v) = ws.json(&[
        "create",
        "part",
        "a",
        "--in",
        "P",
        "--dry-run",
        "--metadata",
        "L::Vision:text=\"a;b\";n=007",
    ]);
    assert_eq!(c, 0, "{v}");
    let t = v["data"]["changes"].to_string();
    assert!(t.contains("a;b"), "{t}");
    assert!(t.contains("007"), "{t}");
    let (c, v) = ws.json(&[
        "create",
        "attribute",
        "m",
        "--in",
        "P::Vehicle",
        "--value-raw",
        "10 [kg]",
    ]);
    assert_eq!(c, 0, "{v}");
    assert!(ws.text().contains("m = 10 [kg]"), "{}", ws.text());
    let (c, v) = ws.json(&[
        "create",
        "attribute",
        "z",
        "--in",
        "P::Vehicle",
        "--value",
        "007",
    ]);
    assert_eq!(c, 0, "{v}");
    assert!(ws.text().contains("z = \"007\""), "{}", ws.text());
    let (_, _, text) = ws.run(&["tool", "sysml_validate", "--quiet"]);
    assert_eq!(text.trim(), "");
}

#[test]
fn quiet_prints_only_the_created_qualified_name() {
    let ws = Ws::new("create-quiet");
    let (c, _, text) = ws.run(&["create", "part", "engine", "--in", "P::Vehicle", "--quiet"]);
    assert_eq!(c, 0);
    assert_eq!(text.trim(), "P::Vehicle::engine");
    let (c, _, text) = ws.run(&["validate", "--quiet"]);
    assert_eq!(c, 0);
    assert_eq!(text.trim(), "");
}

#[test]
fn create_refuses_with_exit_1() {
    let ws = Ws::new("create-refuse");
    let (c, v) = ws.json(&["create", "part", "x", "--in", "P::Nope"]);
    assert_eq!(c, 1);
    envelope_ok(&v, "create", 1);
    assert_eq!(v["diagnostics"][0]["code"], "refused");
    assert_eq!(ws.text(), MODEL);
    let (c, _) = ws.json(&[
        "create",
        "part",
        "x",
        "--in",
        "P::Vehicle",
        "--file",
        "other.sysml",
    ]);
    assert_eq!(c, 1);
}

#[test]
fn rename_by_qn_and_id_keeps_the_id() {
    let ws = Ws::new("rename");
    let (_, q) = ws.json(&["query", "--name", "Engine"]);
    let id = q["data"]["matches"][0]["id"].as_str().unwrap().to_string();
    let (c, v) = ws.json(&[
        "rename",
        "--qualified-name",
        "P::Engine",
        "Motor",
        "--dry-run",
    ]);
    assert_eq!(c, 0);
    envelope_ok(&v, "rename", 0);
    assert_eq!(ws.text(), MODEL);
    let (c, _) = ws.json(&["rename", "--id", &id, "Motor"]);
    assert_eq!(c, 0);
    assert!(ws.text().contains("part def Motor;"));
    let (_, q) = ws.json(&["query", "--name", "Motor"]);
    assert_eq!(q["data"]["matches"][0]["id"], id.as_str());
    let (c, v) = ws.json(&["rename", "--id", "e_000000000000", "X"]);
    assert_eq!(c, 1);
    assert_eq!(v["diagnostics"][0]["code"], "refused");
}

#[test]
fn set_delete_relate() {
    let ws = Ws::new("set");
    ws.json(&["create", "part", "engine", "--in", "P::Vehicle"]);
    let (c, v) = ws.json(&[
        "set",
        "--qualified-name",
        "P::Vehicle::engine",
        "multiplicity=2",
        "type=P::Engine",
    ]);
    assert_eq!(c, 0, "{v}");
    assert!(ws.text().contains("[2]"));
    let (c, _, _) = ws.run(&["set", "--qualified-name", "P::Vehicle::engine", "bogus=1"]);
    assert_eq!(c, 2);
    let args = [
        "relate",
        "specialization",
        "--from",
        "P::Engine",
        "--to",
        "P::Vehicle",
    ];
    let mut dry = args.to_vec();
    dry.push("--dry-run");
    let (c, v) = ws.json(&dry);
    assert_eq!(c, 0, "{v}");
    assert!(!ws.text().contains(":>"));
    let (c, v) = ws.json(&args);
    assert_eq!(c, 0, "{v}");
    assert!(ws.text().contains(":>"));
    let (c, v) = ws.json(&["delete", "--qualified-name", "P::Vehicle"]);
    assert_eq!(c, 1, "{v}");
    assert!(ws.text().contains("Vehicle"));
    let (c, v) = ws.json(&["delete", "--qualified-name", "P::Vehicle", "--force"]);
    assert_eq!(c, 0, "{v}");
    assert!(!ws.text().contains("part def Vehicle"));
}

#[test]
fn syntax_error_file_is_refused() {
    let ws = Ws::new("syntax");
    std::fs::write(ws.0.join("m.sysml"), "package P { part def ; ").unwrap();
    let (c, _) = ws.json(&["rename", "--qualified-name", "P", "Q"]);
    assert_eq!(c, 1);
    assert_eq!(ws.text(), "package P { part def ; ");
}

#[test]
fn tool_runs_and_rejects_mcp_only_names() {
    let ws = Ws::new("tool");
    let (c, v) = ws.json(&[
        "tool",
        "sysml_get_element",
        "--args",
        r#"{"qualifiedName":"P::Vehicle"}"#,
    ]);
    assert_eq!(c, 0, "{v}");
    envelope_ok(&v, "tool", 0);
    let (c, v) = ws.json(&[
        "tool",
        "sysml_rename_element",
        "--args",
        r#"{"element":"P::Vehicle","newName":"Car"}"#,
    ]);
    assert_eq!(c, 0, "{v}");
    assert!(ws.text().contains("part def Car"));
    let (c, v) = ws.json(&["tool", "sysml_ui_state"]);
    assert_eq!(c, 2);
    assert!(v["error"].as_str().unwrap().contains("sysml_get_element"));
    let (c, _) = ws.json(&["tool", "sysml_get_element", "--args", "{nope"]);
    assert_eq!(c, 2);
    let (c, _) = ws.json(&["tool", "sysml_get_element", "--args", "{}"]);
    assert_eq!(c, 2);
}

#[test]
fn help_has_examples() {
    for (cmd, example) in [
        (
            "create",
            "sysml create part engine --in Vehicle --file model/vehicle.sysml",
        ),
        ("index", "sysml index --rebuild-ids"),
        ("query", "sysml query --name 'Engine*'"),
        (
            "rename",
            "sysml rename --qualified-name Vehicle::engine motor",
        ),
        (
            "delete",
            "sysml delete --qualified-name Vehicle::engine --force",
        ),
        (
            "set",
            "sysml set --qualified-name Vehicle::engine type=Engine",
        ),
        (
            "relate",
            "sysml relate satisfy --from Vehicle --to Reqs::MaxMass",
        ),
        (
            "tool",
            "sysml tool sysml_find_replace --args-file find.json --format json",
        ),
    ] {
        let out = Command::cargo_bin("sysml")
            .unwrap()
            .args([cmd, "--help"])
            .output()
            .unwrap();
        let t = String::from_utf8_lossy(&out.stdout);
        assert!(t.contains("Examples:") && t.contains(example), "{cmd}: {t}");
    }
}

#[test]
fn query_by_kind_includes_unnamed_statements() {
    let ws = Ws::new("unnamed");
    std::fs::write(
        ws.0.join("m.sysml"),
        "package Q {\n part def A { port p; }\n requirement def R;\n part s { part a : A; part b : A;\n  satisfy R by s;\n  perform act;\n  action act;\n  connect a.p to b.p;\n } }\n",
    )
    .unwrap();
    for (kind, want) in [
        ("SatisfyRequirementUsage", "SatisfyUsage"),
        ("PerformActionUsage", "PerformUsage"),
        ("ConnectorAsUsage", "ConnectUsage"),
    ] {
        let (_, v) = ws.json(&["query", "--kind", kind]);
        let m = v["data"]["matches"].as_array().unwrap();
        assert_eq!(m.len(), 1, "{kind}: {v}");
        assert_eq!(m[0]["kind"], want);
        assert_eq!(m[0]["unnamed"], true);
        assert!(m[0]["qualifiedName"]
            .as_str()
            .unwrap()
            .starts_with("Q::s::<"));
    }
    let (_, v) = ws.json(&["query", "--name", "*"]);
    assert!(v["data"]["matches"]
        .as_array()
        .unwrap()
        .iter()
        .all(|m| m["unnamed"].is_null()));
}

#[test]
fn model_documents_prints_the_language_server_payload() {
    let ws = Ws::new("model-documents");
    let (code, v) = ws.json(&["model", "documents"]);
    assert_eq!(code, 0, "{v}");
    let data = &v["data"];
    assert!(data["revision"].is_number());
    let docs = data["documents"].as_array().unwrap();
    assert_eq!(docs.len(), 1);
    assert_eq!(docs[0]["library"], false);
    assert!(docs[0]["uri"].as_str().unwrap().ends_with("/m.sysml"));
    let names: Vec<&str> = docs[0]["elements"]
        .as_array()
        .unwrap()
        .iter()
        .filter_map(|e| e["name"].as_str())
        .collect();
    assert!(
        names.contains(&"Vehicle") && names.contains(&"Engine"),
        "{names:?}"
    );
    // A named document; one that is not in the workspace is reported as missing.
    let (code, v) = ws.json(&["model", "documents", "m.sysml", "--library"]);
    assert_eq!(code, 0, "{v}");
    assert!(!v["data"]["documents"].as_array().unwrap().is_empty());
    let (code, v) = ws.json(&["model", "documents", "nope.sysml"]);
    assert_eq!(code, 1, "{v}");
    assert_eq!(v["data"]["missing"].as_array().unwrap().len(), 1);
}

#[test]
fn model_documents_serve_answers_one_line_per_request_like_the_single_call() {
    let ws = Ws::new("model-documents-serve");
    std::fs::write(
        ws.0.join("lib.sysml"),
        "package L { private import ScalarValues::*; attribute x : Real; }",
    )
    .unwrap();
    let (code, single) = ws.json(&["model", "documents", "--library"]);
    assert_eq!(code, 0, "{single}");
    let req = format!(
        "{}\n{}\nnot json\n",
        json!({"workspace": ws.0, "library": true}),
        json!({"workspace": ws.0, "library": true})
    );
    let out = Command::cargo_bin("sysml")
        .unwrap()
        .args(["model", "documents", "--serve"])
        .write_stdin(req)
        .output()
        .unwrap();
    assert_eq!(out.status.code(), Some(0));
    let lines: Vec<Value> = String::from_utf8_lossy(&out.stdout)
        .lines()
        .map(|l| serde_json::from_str(l).unwrap())
        .collect();
    assert_eq!(lines.len(), 3);
    // The second answer comes from the library cache and is the same as the first and the single call.
    assert_eq!(lines[0]["data"], single["data"]);
    assert_eq!(lines[1]["data"], single["data"]);
    assert!(lines[2]["error"].is_string());
    // Only the library documents the workspace reaches, not the whole library.
    let docs = single["data"]["documents"].as_array().unwrap();
    assert!(docs
        .iter()
        .any(|d| d["uri"].as_str().unwrap().ends_with("ScalarValues.kerml")));
    assert!(!docs
        .iter()
        .any(|d| d["uri"].as_str().unwrap().ends_with("ISQ.sysml")));
}

#[test]
fn dry_run_note_says_nothing_was_written() {
    let ws = Ws::new("dry-note");
    for args in [
        vec![
            "rename",
            "--qualified-name",
            "P::Engine",
            "Motor",
            "--dry-run",
        ],
        vec![
            "delete",
            "--qualified-name",
            "P::Engine",
            "--force",
            "--dry-run",
        ],
    ] {
        let (c, v) = ws.json(&args);
        assert_eq!(c, 0, "{args:?}");
        assert_eq!(v["data"]["dryRun"], true);
        let note = v["data"]["note"].as_str().unwrap();
        assert!(note.contains("nothing was written"), "{note}");
        assert!(!note.contains("saved"), "{note}");
        assert_eq!(ws.text(), MODEL);
    }
}

#[test]
fn rename_and_delete_keep_diagrams_toml_in_step() {
    let ws = Ws::new("list");
    let list = "# my list\n[[diagram]]\npath = \"d.sysmld\" # keep\nkind = \"general\"\nroot = \"P\"\nelements = [\"P::Vehicle\", \"P::Engine\"]\n";
    std::fs::write(ws.0.join("diagrams.toml"), list).unwrap();
    let toml = || std::fs::read_to_string(ws.0.join("diagrams.toml")).unwrap();
    let (c, _) = ws.json(&["rename", "--qualified-name", "P::Vehicle", "Car"]);
    assert_eq!(c, 0);
    assert_eq!(toml(), list.replace("P::Vehicle", "P::Car"));
    let (c, _) = ws.json(&["delete", "--qualified-name", "P::Engine"]);
    assert_eq!(c, 0);
    assert_eq!(
        toml(),
        list.replace("P::Vehicle", "P::Car")
            .replace(", \"P::Engine\"", "")
    );
}

/// The list of a project below the opened folder follows too, a list is no diagram, and what a
/// pattern lost is in the answer.
#[test]
fn a_list_in_a_subfolder_follows_and_is_not_listed_as_a_diagram() {
    let ws = Ws::new("sublist");
    let sub = ws.0.join("sub");
    std::fs::create_dir_all(&sub).unwrap();
    std::fs::write(sub.join("sysml.toml"), "[project]\nname = \"sub\"\n").unwrap();
    let list = "[[diagram]]\r\npath = \"d.sysmld\"\r\nkind = \"general\"\r\nroot = \"P\"\r\nelements = [\"P::Vehicle\", \"P::En*\"]";
    std::fs::write(sub.join("diagrams.toml"), list).unwrap();
    let toml = || std::fs::read_to_string(sub.join("diagrams.toml")).unwrap();
    let (c, _) = ws.json(&["rename", "--qualified-name", "P::Vehicle", "Car"]);
    assert_eq!(c, 0);
    assert_eq!(toml(), list.replace("P::Vehicle", "P::Car"));
    let (c, v, out) = ws.run(&[
        "rename",
        "--qualified-name",
        "P::Engine",
        "Motor",
        "--format",
        "json",
    ]);
    assert_eq!(c, 0);
    assert!(
        v.to_string().contains("no longer matches P::Motor"),
        "{out}"
    );
    let (_, _, out) = ws.run(&["tool", "sysml_list_diagrams"]);
    assert!(!out.contains("diagrams.toml"), "{out}");
}
