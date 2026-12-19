use assert_cmd::Command;
use serde_json::{json, Value};
use std::path::PathBuf;

fn ws(tag: &str) -> PathBuf {
    let p = std::env::temp_dir().join(format!("sysml-dcheck-{}-{tag}", std::process::id()));
    let _ = std::fs::remove_dir_all(&p);
    std::fs::create_dir_all(p.join("sub/deep")).unwrap();
    std::fs::write(
        p.join("m.sysml"),
        "package P { part def A; part def B; part def C; part x : A; part y : A; }\n",
    )
    .unwrap();
    p
}

fn node(id: &str, r: &str, x: i32, y: i32) -> Value {
    json!({"id": id, "ref": r, "x": x, "y": y, "w": 100, "h": 60})
}

fn diagram(nodes: Vec<Value>, edges: Vec<Value>) -> String {
    json!({"version": 1, "kind": "general", "root": "P", "sources": ["m.sysml"], "nodes": nodes, "edges": edges})
        .to_string()
}

fn edge(id: &str, s: &str, t: &str, pts: Value) -> Value {
    json!({"id": id, "ref": if id == "e2" { "P::y" } else { "P::x" }, "source": s, "target": t, "points": pts})
}

fn run(w: &std::path::Path, args: &[&str]) -> (i32, Value) {
    let out = Command::cargo_bin("sysml")
        .unwrap()
        .args(["diagram", "check"])
        .args(args)
        .args(["--format", "json", "--workspace", w.to_str().unwrap()])
        .output()
        .unwrap();
    (
        out.status.code().unwrap(),
        serde_json::from_slice(&out.stdout).unwrap(),
    )
}

fn codes(v: &Value) -> Vec<String> {
    v["diagnostics"]
        .as_array()
        .unwrap()
        .iter()
        .map(|d| d["code"].as_str().unwrap().to_string())
        .collect()
}

#[test]
fn clean_diagram_passes() {
    let w = ws("clean");
    let a = node("a", "P::A", 0, 0);
    let b = node("b", "P::B", 300, 0);
    let e = edge(
        "e",
        "a",
        "b",
        json!([{"x": 100, "y": 30}, {"x": 300, "y": 30}]),
    );
    std::fs::write(w.join("ok.sysmld"), diagram(vec![a, b], vec![e])).unwrap();
    let (code, v) = run(&w, &[]);
    assert_eq!((code, codes(&v)), (0, vec![]));
    assert_eq!(v["data"]["files"], 1);
}

#[test]
fn errors_exit_one() {
    let w = ws("errors");
    std::fs::write(w.join("bad.sysmld"), "not json").unwrap();
    std::fs::write(
        w.join("gone.sysmld"),
        diagram(vec![node("a", "P::Gone", 0, 0)], vec![]),
    )
    .unwrap();
    let ends = diagram(
        vec![node("a", "P::A", 0, 0)],
        vec![edge("e", "a", "zz", json!([]))],
    );
    std::fs::write(w.join("ends.sysmld"), ends).unwrap();
    let (code, v) = run(&w, &[]);
    assert_eq!(code, 1);
    let c = codes(&v);
    for want in ["diagram-unreadable", "unknown-element", "edge-missing-end"] {
        assert!(c.contains(&want.to_string()), "{want} in {c:?}");
    }
    assert_eq!(v["data"]["summary"]["errors"], 3);
}

#[test]
fn warnings_and_strict() {
    let w = ws("warn");
    let (a, b, c) = (
        node("a", "P::A", 0, 0),
        node("b", "P::B", 300, 0),
        node("c", "P::C", 50, 20),
    );
    // Stale route: ends far from the boxes. Overlap: a and c.
    let stale = edge(
        "s",
        "a",
        "b",
        json!([{"x": 1000, "y": 1000}, {"x": 1100, "y": 1000}]),
    );
    std::fs::write(w.join("warn.sysmld"), diagram(vec![a, b, c], vec![stale])).unwrap();
    // Crossing: two lines forming an X between four nodes.
    let n = vec![
        node("a", "P::A", 0, 0),
        node("b", "P::B", 300, 200),
        node("c", "P::C", 300, 0),
        node("d", "P::A", 0, 200),
    ];
    let e1 = edge(
        "e1",
        "a",
        "b",
        json!([{"x": 100, "y": 30}, {"x": 300, "y": 230}]),
    );
    let e2 = edge(
        "e2",
        "c",
        "d",
        json!([{"x": 300, "y": 30}, {"x": 100, "y": 230}]),
    );
    std::fs::write(w.join("sub/deep/x.sysmld"), diagram(n, vec![e1, e2])).unwrap();
    let (code, v) = run(&w, &[]);
    assert_eq!(code, 0, "warnings alone exit 0");
    let cs = codes(&v);
    for want in ["stale-route", "node-overlap", "edge-crossings"] {
        assert!(cs.contains(&want.to_string()), "{want} in {cs:?}");
    }
    assert_eq!(v["data"]["files"], 2, "the run recursed into sub/deep");
    let (code, _) = run(&w, &["--strict"]);
    assert_eq!(code, 1);
    // A path limits the run.
    let (code, v) = run(&w, &["sub", "--strict"]);
    assert_eq!((code, v["data"]["files"].clone()), (1, json!(1)));
}

#[test]
fn derived_edge_without_ends_warns() {
    let w = ws("derived");
    let mut d: Value =
        serde_json::from_str(&diagram(vec![node("a", "P::A", 0, 0)], vec![])).unwrap();
    d["derivedEdges"] = json!({"d:subsetting:a:nope": {"points": []}});
    std::fs::write(w.join("d.sysmld"), d.to_string()).unwrap();
    let (code, v) = run(&w, &[]);
    assert_eq!(
        (code, codes(&v)),
        (0, vec!["unresolved-derived-edge".to_string()])
    );
}

#[test]
fn usage_errors() {
    let w = ws("usage");
    let (code, _) = run(&w, &["missing.sysmld"]);
    assert_eq!(code, 2);
}

#[test]
fn server_without_stdio_is_a_usage_error() {
    for args in [
        vec!["server"],
        vec!["server", "--socket", "x"],
        vec!["server", "--log-level", "debug"],
    ] {
        let out = Command::cargo_bin("sysml")
            .unwrap()
            .args(&args)
            .output()
            .unwrap();
        assert_eq!(out.status.code(), Some(2), "{args:?}");
    }
}

#[test]
fn check_reports_ids_not_updated_on_syntax_errors() {
    let w = ws("ids");
    std::fs::write(w.join("broken.sysml"), "package Q {\n").unwrap();
    let out = Command::cargo_bin("sysml")
        .unwrap()
        .args(["check", "--workspace", w.to_str().unwrap()])
        .output()
        .unwrap();
    let text = String::from_utf8_lossy(&out.stdout);
    assert!(text.contains("ids: not updated (syntax errors)"), "{text}");
    assert!(!text.contains("0 kept"), "{text}");
}
