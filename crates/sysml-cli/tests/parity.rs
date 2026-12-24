//! CLI/MCP parity contract (D136, task 5.2b): every model tool gives the same result through
//! `sysml tool` / the verbs and through `sysml mcp` (same data, same errors, same files on disk),
//! and the two surfaces expose the same tool set. Adding a tool to one surface only fails here.

use assert_cmd::Command;
use serde_json::{json, Value};
use std::collections::BTreeMap;
use std::io::{BufRead, BufReader, Write};
use std::path::{Path, PathBuf};
use std::process::{Child, ChildStdin, ChildStdout, Stdio};
use sysml_core::tools::{contract_tools, CORE_TOOLS};

const MODEL: &str = "package P {\n  part def Vehicle {\n    part engine : Engine;\n  }\n  part def Engine;\n  part def Truck :> Vehicle;\n  requirement def R1 { doc /* shall go */ }\n  state def S {\n    state a;\n    state b;\n  }\n  action def Act;\n}\n";

/// Contract tools that need the editor and have no CLI verb or `sysml tool` name.
fn editor_only(name: &str) -> bool {
    name.starts_with("sysml_ui_") || name == "sysml_get_editor_context"
}

/// Tools served by `sysml-physical` (not the core): `sysml physical` and `sysml tool NAME`.
fn physical(name: &str) -> bool {
    name.starts_with("sysml_physical_")
}

fn ws(tag: &str) -> PathBuf {
    let p = std::env::temp_dir().join(format!("sysml-parity-{}-{tag}", std::process::id()));
    let _ = std::fs::remove_dir_all(&p);
    std::fs::create_dir_all(&p).unwrap();
    std::fs::write(p.join("m.sysml"), MODEL).unwrap();
    std::fs::canonicalize(&p).unwrap()
}

fn snapshot(root: &Path) -> BTreeMap<String, String> {
    fn walk(root: &Path, dir: &Path, out: &mut BTreeMap<String, String>) {
        for e in std::fs::read_dir(dir).unwrap().flatten() {
            let p = e.path();
            if p.is_dir() {
                walk(root, &p, out);
            } else {
                let rel = p
                    .strip_prefix(root)
                    .unwrap()
                    .to_string_lossy()
                    .replace('\\', "/");
                // Minted IDs are random and the CLI mints on read (with the local hashes and the
                // ignore file); compare model files only.
                if rel.starts_with(".sysml/") {
                    continue;
                }
                out.insert(rel, std::fs::read_to_string(&p).unwrap_or_default());
            }
        }
    }
    let mut out = BTreeMap::new();
    walk(root, root, &mut out);
    out
}

struct Mcp {
    child: Child,
    stdin: ChildStdin,
    out: BufReader<ChildStdout>,
    id: i64,
}

impl Mcp {
    fn spawn(ws: &Path) -> Mcp {
        let mut child = std::process::Command::new(env!("CARGO_BIN_EXE_sysml"))
            .args(["mcp", "--workspace", ws.to_str().unwrap()])
            .env("SYSML_WORKSPACE_TRUSTED", "1")
            .env_remove("SYSML_SERVER_PID")
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .stderr(Stdio::null())
            .spawn()
            .unwrap();
        let stdin = child.stdin.take().unwrap();
        let out = BufReader::new(child.stdout.take().unwrap());
        let mut m = Mcp {
            child,
            stdin,
            out,
            id: 0,
        };
        m.request(
            "initialize",
            json!({"protocolVersion": "2025-06-18", "capabilities": {},
                   "clientInfo": {"name": "parity", "version": "0"}}),
        );
        let note = json!({"jsonrpc": "2.0", "method": "notifications/initialized"});
        writeln!(m.stdin, "{note}").unwrap();
        m
    }
    fn request(&mut self, method: &str, params: Value) -> Value {
        self.id += 1;
        let msg = json!({"jsonrpc": "2.0", "id": self.id, "method": method, "params": params});
        writeln!(self.stdin, "{msg}").unwrap();
        let mut line = String::new();
        self.out.read_line(&mut line).unwrap();
        serde_json::from_str::<Value>(&line).unwrap()["result"].clone()
    }
}

impl Drop for Mcp {
    fn drop(&mut self) {
        let _ = self.child.kill();
        let _ = self.child.wait();
    }
}

fn cli(ws: &Path, args: &[&str]) -> (i32, Value) {
    let out = Command::cargo_bin("sysml")
        .unwrap()
        .args(args)
        .args(["--format", "json", "--workspace"])
        .arg(ws)
        .env_remove("SYSML_SERVER_PID")
        .output()
        .unwrap();
    (
        out.status.code().unwrap(),
        serde_json::from_slice(&out.stdout).unwrap_or(Value::Null),
    )
}

/// What a surface answered: failure message (if any), data, and the files left behind.
#[derive(Debug, PartialEq)]
struct Answer {
    error: Option<String>,
    data: Value,
    files: BTreeMap<String, String>,
}

fn via_cli_tool(ws: &Path, name: &str, args: &Value) -> Answer {
    let a = args.to_string();
    let (code, v) = cli(ws, &["tool", name, "--args", &a]);
    let error = (code != 0).then(|| {
        v["diagnostics"][0]["message"]
            .as_str()
            .or_else(|| v["error"].as_str())
            .unwrap_or("")
            .to_string()
    });
    Answer {
        error,
        data: if code == 0 {
            v["data"].clone()
        } else {
            Value::Null
        },
        files: snapshot(ws),
    }
}

fn via_mcp(m: &mut Mcp, ws: &Path, name: &str, args: &Value) -> Answer {
    let r = m.request("tools/call", json!({"name": name, "arguments": args}));
    let failed = r["isError"] == true;
    Answer {
        error: failed.then(|| r["content"][0]["text"].as_str().unwrap_or("").to_string()),
        data: if failed {
            Value::Null
        } else {
            r["structuredContent"].clone()
        },
        files: snapshot(ws),
    }
}

/// One tool call per core tool, valid on `MODEL` (a refusal is fine too, it must then match).
fn cases() -> Vec<(&'static str, Value)> {
    vec![
        ("sysml_list_files", json!({})),
        ("sysml_get_element_tree", json!({})),
        ("sysml_get_element", json!({"qualifiedName": "P::Vehicle"})),
        ("sysml_validate", json!({})),
        (
            "sysml_relationship_kinds",
            json!({"source": "P::Truck", "target": "P::Vehicle"}),
        ),
        ("sysml_delete_impact", json!({"element": "P::Engine"})),
        ("sysml_related_elements", json!({"element": "P::Vehicle"})),
        (
            "sysml_set_visibility",
            json!({"element": "P::Engine", "visibility": "private"}),
        ),
        (
            "sysml_rename_element",
            json!({"element": "P::Engine", "newName": "Motor"}),
        ),
        ("sysml_delete_element", json!({"element": "P::Truck"})),
        (
            "sysml_create_element",
            json!({"owner": "P", "kind": "part def", "name": "Wheel"}),
        ),
        (
            "sysml_set_element_properties",
            json!({"element": "P::Vehicle::engine", "multiplicity": "2"}),
        ),
        (
            "sysml_create_relationship",
            json!({"kind": "specialization", "source": "P::Engine", "target": "P::Vehicle"}),
        ),
        (
            "sysml_set_transition",
            json!({"state": "P::S", "from": "a", "to": "b", "trigger": "go"}),
        ),
        (
            "sysml_repair_element",
            json!({"op": "fixName", "element": "P::Vehicle"}),
        ),
        (
            "sysml_redefine_feature",
            json!({"usage": "P::Truck", "feature": "engine"}),
        ),
        (
            "sysml_duplicate_element",
            json!({"element": "P::Vehicle", "newName": "Car"}),
        ),
        (
            "sysml_state_action",
            json!({"state": "P::S", "kind": "entry", "op": "set", "action": "P::Act"}),
        ),
        (
            "sysml_add_case_member",
            json!({"owner": "P", "kind": "objective", "name": "o"}),
        ),
        ("sysml_create_variation", json!({"element": "P::Vehicle"})),
        (
            "sysml_set_variant",
            json!({"usage": "P::Vehicle::engine", "point": "P::Vehicle"}),
        ),
        (
            "sysml_requirement_part",
            json!({"op": "add", "requirement": "P::R1", "part": "assume", "text": "dry"}),
        ),
        (
            "sysml_set_expression",
            json!({"element": "P::Vehicle::engine", "text": "1 + 1"}),
        ),
        ("sysml_read_requirements_document", json!({"package": "P"})),
        (
            "sysml_create_requirement",
            json!({"owner": "P", "name": "R2", "text": "shall stop"}),
        ),
        ("sysml_read_verification_matrix", json!({"package": "P"})),
        (
            "sysml_export_package",
            json!({"package": "P", "file": "out.sysml"}),
        ),
        (
            "sysml_find_replace",
            json!({"find": "Engine", "replace": "Motor"}),
        ),
        ("sysml_guide", json!({})),
        ("sysml_list_diagrams", json!({})),
        ("sysml_read_diagram", json!({"path": "nope.sysmld"})),
        (
            "sysml_remove_from_diagram",
            json!({"path": "nope.sysmld", "ids": ["x"]}),
        ),
        ("sysml_layout_diagram", json!({"path": "nope.sysmld"})),
        ("sysml_build_diagrams", json!({})),
        (
            "sysml_apply_diagram_aspect",
            json!({"path": "nope.sysmld", "action": "show"}),
        ),
        ("sysml_diagram_view", json!({"path": "nope.sysmld"})),
        (
            "sysml_show_hide_diagram_members",
            json!({"path": "nope.sysmld", "node": "x"}),
        ),
        ("sysml_create_diagram", json!({"root": "P", "kind": "bdd"})),
        (
            "sysml_add_to_diagram",
            json!({"path": "nope.sysmld", "elements": ["P::Vehicle"]}),
        ),
        ("sysml_shown_in", json!({"element": "P::Vehicle"})),
        ("sysml_diagram_check", json!({})),
        ("sysml_dodaf_generate", json!({})),
        // Error parity: unknown element, bad input.
        ("sysml_get_element", json!({"qualifiedName": "P::Nope"})),
        (
            "sysml_rename_element",
            json!({"element": "P::Nope", "newName": "X"}),
        ),
        ("sysml_get_element", json!({})),
    ]
}

#[test]
fn tool_sets_match_across_surfaces() {
    let contract = contract_tools();
    // The core serves exactly the contract minus the editor-only tools; a tool added to the
    // contract (so to MCP) without a core handler and CLI name fails here, and vice versa.
    let mut expected: Vec<&str> = contract
        .iter()
        .map(String::as_str)
        .filter(|n| !editor_only(n) && !physical(n))
        .collect();
    let mut core: Vec<&str> = CORE_TOOLS.to_vec();
    expected.sort_unstable();
    core.sort_unstable();
    assert_eq!(
        core, expected,
        "CORE_TOOLS (CLI `tool`) and the MCP contract differ"
    );
    // The live MCP surface lists the whole contract.
    let w = ws("list");
    let mut m = Mcp::spawn(&w);
    let list = m.request("tools/list", json!({}));
    let mut listed: Vec<String> = list["tools"]
        .as_array()
        .unwrap()
        .iter()
        .map(|t| t["name"].as_str().unwrap().to_string())
        .collect();
    let mut all = contract.clone();
    listed.sort();
    all.sort();
    assert_eq!(listed, all);
    // Every core tool has a parity case below.
    for t in CORE_TOOLS {
        assert!(
            cases().iter().any(|(n, _)| n == t),
            "no parity case for {t}"
        );
    }
    let _ = std::fs::remove_dir_all(&w);
}

#[test]
fn each_tool_gives_the_same_result_via_cli_and_mcp() {
    let wm = ws("mcp-all");
    let mut m = Mcp::spawn(&wm);
    let mut succeeded = 0;
    for (i, (name, args)) in cases().into_iter().enumerate() {
        let wc = ws(&format!("cli{i}"));
        // Fresh MCP workspace per case: reset the files to the starting model.
        for f in std::fs::read_dir(&wm).unwrap().flatten() {
            let p = f.path();
            let _ = if p.is_dir() {
                std::fs::remove_dir_all(&p)
            } else {
                std::fs::remove_file(&p)
            };
        }
        std::fs::write(wm.join("m.sysml"), MODEL).unwrap();
        let a = via_cli_tool(&wc, name, &args);
        let b = via_mcp(&mut m, &wm, name, &args);
        assert_eq!(a, b, "CLI and MCP differ for {name} {args}");
        if a.error.is_none() {
            succeeded += 1;
        }
        let _ = std::fs::remove_dir_all(&wc);
    }
    assert!(
        succeeded >= 20,
        "only {succeeded} cases succeeded; the cases are too weak"
    );
    let _ = std::fs::remove_dir_all(&wm);
}

#[test]
fn verbs_write_what_the_mcp_tool_writes() {
    let verbs: Vec<(Vec<&str>, &str, Value)> = vec![
        (
            vec!["create", "part", "wheel", "--in", "P::Vehicle"],
            "sysml_create_element",
            json!({"owner": "P::Vehicle", "kind": "part", "name": "wheel"}),
        ),
        (
            vec!["rename", "--qualified-name", "P::Engine", "Motor"],
            "sysml_rename_element",
            json!({"element": "P::Engine", "newName": "Motor"}),
        ),
        (
            vec!["delete", "--qualified-name", "P::Truck"],
            "sysml_delete_element",
            json!({"element": "P::Truck"}),
        ),
        (
            vec![
                "set",
                "--qualified-name",
                "P::Vehicle::engine",
                "multiplicity=2",
            ],
            "sysml_set_element_properties",
            json!({"element": "P::Vehicle::engine", "multiplicity": "2"}),
        ),
        (
            vec!["set", "--qualified-name", "P::Engine", "visibility=private"],
            "sysml_set_visibility",
            json!({"element": "P::Engine", "visibility": "private"}),
        ),
        (
            vec![
                "relate",
                "specialization",
                "--from",
                "P::Engine",
                "--to",
                "P::Vehicle",
            ],
            "sysml_create_relationship",
            json!({"kind": "specialization", "source": "P::Engine", "target": "P::Vehicle"}),
        ),
        (
            vec!["rename", "--qualified-name", "P::Nope", "X"],
            "sysml_rename_element",
            json!({"element": "P::Nope", "newName": "X"}),
        ),
    ];
    for (i, (args, tool, input)) in verbs.into_iter().enumerate() {
        let wc = ws(&format!("verb{i}"));
        let wm = ws(&format!("vmcp{i}"));
        let (code, v) = cli(&wc, &args);
        let mut m = Mcp::spawn(&wm);
        let b = via_mcp(&mut m, &wm, tool, &input);
        assert_eq!(
            snapshot(&wc),
            b.files,
            "verb {args:?} and {tool} wrote different files"
        );
        assert_eq!(
            code != 0,
            b.error.is_some(),
            "verb {args:?} and {tool} disagree on failure"
        );
        if let Some(e) = &b.error {
            assert_eq!(v["diagnostics"][0]["message"].as_str().unwrap_or(""), e);
        } else if args[0] != "create" {
            // `create` has a result object of its own (CreateResult in the CLI schema).
            assert_eq!(v["data"], b.data, "verb {args:?} and {tool}: data");
        }
        let _ = std::fs::remove_dir_all(&wc);
        let _ = std::fs::remove_dir_all(&wm);
    }
}

/// CLI-07.2: for one element `sysml query` and `sysml_get_element` report equal `qualifiedName`,
/// `file`, the kind as written in SysML (`keyword` against `kind`) and `startLine`/`endLine`;
/// `kind` (the type name) and `range` (counted from 0) of `query` stay as they were.
#[test]
fn query_and_get_element_report_the_same_facts() {
    let wc = ws("q-cli");
    let wm = ws("q-mcp");
    let (code, v) = cli(&wc, &["query", "--qualified-name", "P::Vehicle"]);
    assert_eq!(code, 0);
    let found = &v["data"]["matches"][0];
    let mut m = Mcp::spawn(&wm);
    let b = via_mcp(
        &mut m,
        &wm,
        "sysml_get_element",
        &json!({"qualifiedName": "P::Vehicle"}),
    );
    assert!(b.error.is_none(), "{:?}", b.error);
    let e = &b.data["elements"][0];
    assert_eq!(found["qualifiedName"], e["qualifiedName"], "{found} {e}");
    assert_eq!(found["file"], e["file"], "{found} {e}");
    assert_eq!(found["keyword"], e["kind"], "{found} {e}");
    assert_eq!(found["keyword"], "part def");
    assert_eq!(found["startLine"], e["startLine"], "{found} {e}");
    assert_eq!(found["endLine"], e["endLine"], "{found} {e}");
    // Nothing that was there changed.
    assert_eq!(found["kind"], "PartDefinition");
    assert_eq!(
        found["range"]["start"]["line"].as_u64().unwrap() + 1,
        found["startLine"].as_u64().unwrap()
    );
    let _ = std::fs::remove_dir_all(&wc);
    let _ = std::fs::remove_dir_all(&wm);
}

/// CLI-07.3: `create` and `validate` have result objects of their own; they report the same
/// element, the same files edited and the same diagnostics as the tools they compose.
#[test]
fn create_and_validate_report_what_the_tools_report() {
    let wc = ws("cv-cli");
    let wm = ws("cv-mcp");
    // A name that does not resolve gives a diagnostic on both sides.
    for w in [&wc, &wm] {
        std::fs::write(
            w.join("bad.sysml"),
            "package Bad {\n    part z : Missing;\n}\n",
        )
        .unwrap();
    }
    let mut m = Mcp::spawn(&wm);

    let (code, v) = cli(&wc, &["validate"]);
    assert_eq!(code, 0);
    let b = via_mcp(&mut m, &wm, "sysml_validate", &json!({}));
    let ours = v["diagnostics"].as_array().unwrap();
    let theirs = b.data["problems"].as_array().unwrap();
    assert!(!theirs.is_empty(), "the model must have a diagnostic");
    assert_eq!(ours.len(), theirs.len(), "{ours:?} {theirs:?}");
    for (o, t) in ours.iter().zip(theirs) {
        assert_eq!(o["message"], t["message"]);
        assert_eq!(o["severity"], t["severity"]);
        assert_eq!(o["file"], t["file"]);
        // 0-based in the CLI diagnostic object, 1-based in the tool.
        assert_eq!(o["range"]["start"]["line"].as_u64().unwrap() + 1, t["line"]);
    }

    let (code, v) = cli(&wc, &["create", "part", "wheel", "--in", "P::Vehicle"]);
    assert_eq!(code, 0);
    let b = via_mcp(
        &mut m,
        &wm,
        "sysml_create_element",
        &json!({"owner": "P::Vehicle", "kind": "part", "name": "wheel"}),
    );
    assert!(b.error.is_none(), "{:?}", b.error);
    assert_eq!(
        v["data"]["element"]["qualifiedName"],
        b.data["created"]["qualifiedName"]
    );
    let files: Vec<&Value> = v["data"]["changes"]
        .as_array()
        .unwrap()
        .iter()
        .map(|c| &c["file"])
        .collect();
    let tool_files: Vec<&Value> = b.data["filesChanged"].as_array().unwrap().iter().collect();
    assert_eq!(files, tool_files);
    assert_eq!(snapshot(&wc), b.files);
    let _ = std::fs::remove_dir_all(&wc);
    let _ = std::fs::remove_dir_all(&wm);
}

/// CLI-07.2 for each kind of element: definitions, usages, keywords of several words, KerML, names
/// in quotes, a file with CRLF, a declaration over several lines; and unnamed statements, which
/// the tool lists with their owner.
#[test]
fn query_and_get_element_agree_on_every_kind_of_element() {
    let w = ws("facts");
    let more = "package Q {\n  requirement def R;\n  requirement <'R-1'> r : R {\n    doc /* a\n b */\n  }\n  use case def U;\n  use case u : U;\n  abstract part def 'My Part' {\n    ref part other : 'My Part';\n    in item i;\n    attribute a = 1;\n  }\n  enum def E { enum one; two; }\n  part x : 'My Part';\n  satisfy r by x;\n  verification def V;\n  alias Al for x;\n}\n";
    std::fs::write(w.join("more.sysml"), more).unwrap();
    std::fs::write(
        w.join("crlf.sysml"),
        "package C {\r\n  part def A {\r\n    part b;\r\n  }\r\n\r\n  port def Po;\r\n}\r\n",
    )
    .unwrap();
    std::fs::write(
        w.join("k.kerml"),
        "package K {\n  classifier Cl {\n    feature f;\n  }\n  datatype D;\n  assoc struct As;\n}\n",
    )
    .unwrap();
    let (code, v) = cli(&w, &["query", "--name", "*", "--limit", "500"]);
    assert_eq!(code, 0, "{v}");
    let found = v["data"]["matches"].as_array().unwrap();
    assert!(found.len() > 25, "{found:?}");
    let mut m = Mcp::spawn(&w);
    for f in found {
        let b = via_mcp(
            &mut m,
            &w,
            "sysml_get_element",
            &json!({"qualifiedName": f["qualifiedName"]}),
        );
        assert!(b.error.is_none(), "{f} {:?}", b.error);
        let same = b.data["elements"].as_array().unwrap().iter().any(|e| {
            e["kind"] == f["keyword"]
                && ["qualifiedName", "file", "startLine", "endLine"]
                    .iter()
                    .all(|k| e[*k] == f[*k])
        });
        assert!(same, "{f} {}", b.data);
    }
    let at = |q: &str| {
        let f = found.iter().find(|f| f["qualifiedName"] == q).unwrap();
        (f["startLine"].as_u64(), f["endLine"].as_u64())
    };
    assert_eq!(at("C::A"), (Some(2), Some(4)), "CRLF");
    assert_eq!(at("K::Cl"), (Some(2), Some(4)), "KerML");

    let (code, v) = cli(&w, &["query", "--kind", "satisfy"]);
    assert_eq!(code, 0, "{v}");
    let f = &v["data"]["matches"][0];
    let b = via_mcp(
        &mut m,
        &w,
        "sysml_get_element",
        &json!({"qualifiedName": "Q"}),
    );
    let e = &b.data["elements"][0]["relationships"][0];
    assert_eq!(f["keyword"], e["kind"], "{f} {e}");
    assert_eq!(f["startLine"], e["startLine"], "{f} {e}");
    assert_eq!(f["endLine"], e["endLine"], "{f} {e}");
    let _ = std::fs::remove_dir_all(&w);
}
