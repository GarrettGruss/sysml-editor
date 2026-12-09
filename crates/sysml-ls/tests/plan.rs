//! `model/plan` and `model/diagram` (tasks 4.2, 4.2a, 4.3).

use lsp_server::{Connection, Message, Notification, Request};
use serde_json::{json, Value};
use std::time::Duration;

struct Client {
    conn: Connection,
    handle: Option<std::thread::JoinHandle<()>>,
    next: i32,
}

impl Client {
    fn start(root: &std::path::Path) -> Client {
        let (server, conn) = Connection::memory();
        let handle = std::thread::spawn(move || {
            sysml_ls::run(&server).unwrap();
        });
        let mut c = Client {
            conn,
            handle: Some(handle),
            next: 1,
        };
        let uri = format!("file://{}", root.display());
        c.request(
            "initialize",
            json!({"capabilities": {}, "workspaceFolders": [{"uri": uri, "name": "w"}]}),
        );
        c.notify("initialized", json!({}));
        c
    }

    fn request(&mut self, method: &str, params: Value) -> Value {
        self.try_request(method, params).expect("request failed")
    }

    fn try_request(&mut self, method: &str, params: Value) -> Result<Value, Value> {
        let id = self.next;
        self.next += 1;
        self.conn
            .sender
            .send(Message::Request(Request::new(
                id.into(),
                method.into(),
                params,
            )))
            .unwrap();
        loop {
            if let Message::Response(r) = self
                .conn
                .receiver
                .recv_timeout(Duration::from_secs(20))
                .unwrap()
            {
                if r.id == id.into() {
                    return r.response_result.map_err(|e| json!(e.message));
                }
            }
        }
    }

    fn notify(&self, method: &str, params: Value) {
        self.conn
            .sender
            .send(Message::Notification(Notification::new(
                method.into(),
                params,
            )))
            .unwrap();
    }

    /// Wait for the next `model/changed`.
    fn changed(&self) -> Value {
        loop {
            if let Message::Notification(n) = self
                .conn
                .receiver
                .recv_timeout(Duration::from_secs(20))
                .expect("no model/changed")
            {
                if n.method == "model/changed" {
                    return n.params;
                }
            }
        }
    }

    fn stop(mut self) {
        self.request("shutdown", Value::Null);
        self.notify("exit", Value::Null);
        self.handle.take().unwrap().join().unwrap();
    }
}

fn tmp(name: &str) -> std::path::PathBuf {
    let d = std::env::temp_dir().join(format!("sysml-ls-{name}-{}", std::process::id()));
    let _ = std::fs::remove_dir_all(&d);
    std::fs::create_dir_all(&d).unwrap();
    d
}

#[test]
fn plan_returns_an_edit_without_changing_the_file() {
    let dir = tmp("plan");
    let a = dir.join("a.sysml");
    let text = "package A {\n  part def Car { part wheel : Wheel; }\n  part def Wheel;\n}\n";
    std::fs::write(&a, text).unwrap();
    let mut c = Client::start(&dir);
    // By qualified name or by ID.
    let r = c.request(
        "model/plan",
        json!({"intent": {"op": "rename", "id": "A::Wheel", "newName": "Tire"}}),
    );
    assert!(r.get("refused").is_none(), "{r}");
    let changes = r["edit"]["documentChanges"].as_array().unwrap();
    assert_eq!(changes.len(), 1);
    assert!(changes[0]["textDocument"]["uri"]
        .as_str()
        .unwrap()
        .ends_with("a.sysml"));
    assert_eq!(changes[0]["edits"].as_array().unwrap().len(), 2);
    assert_eq!(changes[0]["edits"][0]["newText"], "Tire");
    assert!(r["plan"]["edits"][0]["range"]["start"].is_u64());
    assert!(r["selection"].as_array().is_some());
    assert_eq!(std::fs::read_to_string(&a).unwrap(), text);
    c.stop();
}

#[test]
fn plan_refuses_with_the_reason_and_detects_a_stale_version() {
    let dir = tmp("planref");
    let a = dir.join("a.sysml");
    std::fs::write(&a, "package A {\n  part def Car;\n  part def Wheel;\n}\n").unwrap();
    let mut c = Client::start(&dir);
    let r = c.request(
        "model/plan",
        json!({"intent": {"op": "rename", "id": "A::Wheel", "newName": "Car"}}),
    );
    assert!(r["refused"].as_str().is_some_and(|s| !s.is_empty()), "{r}");
    assert!(r.get("edit").is_none());
    let r = c.request(
        "model/plan",
        json!({"intent": {"op": "rename", "id": "A::Nope", "newName": "X"}}),
    );
    assert!(r["refused"].is_string(), "{r}");
    assert!(c
        .try_request("model/plan", json!({"intent": {"op": "nonsense"}}))
        .is_err());
    let ua = format!("file://{}", a.display());
    c.notify(
        "textDocument/didOpen",
        json!({"textDocument": {"uri": ua, "languageId": "sysml", "version": 3,
            "text": "package A {\n  part def Car;\n  part def Wheel;\n}\n"}}),
    );
    c.changed();
    let ok = c.request("model/plan", json!({"intent": {"op": "rename", "id": "A::Wheel", "newName": "Tire"}, "docVersions": {ua.clone(): 3}}));
    assert!(ok["edit"].is_object(), "{ok}");
    assert_eq!(
        ok["edit"]["documentChanges"][0]["textDocument"]["version"],
        3
    );
    let stale = c.request("model/plan", json!({"intent": {"op": "rename", "id": "A::Wheel", "newName": "Tire"}, "docVersions": {ua: 2}}));
    assert_eq!(stale["stale"], true);
    assert!(stale["refused"].is_string());
    c.stop();
}

fn diagram_text(n: usize, qn_prefix: &str) -> String {
    let nodes: Vec<Value> = (0..n)
        .map(|i| json!({"id": format!("n{i}"), "ref": format!("{qn_prefix}::P{i}"), "x": i * 10, "y": 5}))
        .collect();
    serde_json::to_string(&json!({"version": 1, "kind": "general", "root": qn_prefix, "sources": [], "nodes": nodes, "edges": []})).unwrap()
}

#[test]
fn diagram_serves_a_v2_diagram_within_the_budget() {
    let dir = tmp("diag");
    let mut model = String::from("package A {\n");
    for i in 0..100 {
        model.push_str(&format!("  part def P{i};\n"));
    }
    model.push_str("}\n");
    std::fs::write(dir.join("a.sysml"), model).unwrap();
    let d = dir.join("d.sysmld");
    std::fs::write(&d, diagram_text(100, "A")).unwrap();
    let mut c = Client::start(&dir);
    let uri = format!("file://{}", d.display());
    let _ = c.request("model/tree", json!({}));
    let t = std::time::Instant::now();
    let r = c.request("model/diagram", json!({"uri": uri}));
    let wall = t.elapsed().as_secs_f64() * 1000.0;
    assert_eq!(r["diagram"]["version"], 2, "{r}");
    assert_eq!(r["migrated"], true);
    assert_eq!(r["diagram"]["nodes"].as_array().unwrap().len(), 100);
    assert!(r["diagram"]["nodes"][0]["id"]
        .as_str()
        .unwrap()
        .starts_with("e_"));
    assert_eq!(r["elements"].as_object().unwrap().len(), 100);
    assert!(r["unresolved"].as_array().unwrap().is_empty());
    // Budget (design): model/diagram for 100 nodes in under 80 ms of server time.
    let server_ms = r["server_ms"].as_f64().unwrap();
    assert!(server_ms < 80.0, "server_ms {server_ms}");
    assert!(wall < 500.0, "wall {wall}");
    // Nothing was written.
    assert!(std::fs::read_to_string(&d)
        .unwrap()
        .contains("\"version\":1"));
    assert!(c
        .try_request(
            "model/diagram",
            json!({"uri": format!("file://{}", dir.join("none.sysmld").display())})
        )
        .is_err());
    c.stop();
}

#[test]
fn plan_merges_several_operations_and_addresses_elements_by_offset() {
    let dir = tmp("planmany");
    let a = dir.join("a.sysml");
    std::fs::write(
        &a,
        "package A {\n  part def Car { part wheel : Wheel; }\n  part def Wheel;\n}\n",
    )
    .unwrap();
    let mut c = Client::start(&dir);
    let r = c.request(
        "model/plan",
        json!({"intent": [
            {"op": "setShortName", "id": {"$el": "A::Car"}, "shortName": "C1"},
            {"op": "setDocumentation", "id": "A::Wheel", "documentation": "round"}
        ]}),
    );
    assert!(r.get("refused").is_none(), "{r}");
    assert_eq!(
        r["edit"]["documentChanges"][0]["edits"]
            .as_array()
            .unwrap()
            .len(),
        2
    );
    assert!(r["description"].as_str().unwrap().contains(';'));
    let text = std::fs::read_to_string(&a).unwrap();
    let offset = text.find("part wheel").unwrap();
    let uri = format!("file://{}", a.display());
    let r = c.request(
        "model/plan",
        json!({"intent": {"op": "setMultiplicity", "id": {"$el": {"uri": uri, "offset": offset}}, "multiplicity": "[2]"}}),
    );
    assert!(r.get("refused").is_none(), "{r}");
    assert!(
        r["edit"]["documentChanges"][0]["edits"][0]["newText"]
            .as_str()
            .unwrap()
            .contains("[2]"),
        "{r}"
    );
    let r = c.request(
        "model/plan",
        json!({"intent": [
            {"op": "rename", "id": "A::Wheel", "newName": "Tire"},
            {"op": "rename", "id": "A::Wheel", "newName": "Rim"}
        ]}),
    );
    assert!(r["refused"].is_string(), "{r}");
    c.stop();
}

#[test]
fn create_with_a_type_adds_the_import_and_previews_are_served() {
    let dir = tmp("plantype");
    std::fs::write(dir.join("a.sysml"), "package Lib {\n  part def Wheel;\n}\n").unwrap();
    std::fs::write(dir.join("b.sysml"), "package App {\n  part def Car;\n}\n").unwrap();
    let mut c = Client::start(&dir);
    let r = c.request(
        "model/plan",
        json!({"intent": {"op": "create", "owner": "App::Car", "kind": "part", "name": "w", "type": "Lib::Wheel", "documentation": "front"}}),
    );
    assert!(r.get("refused").is_none(), "{r}");
    let edits = r["plan"]["edits"].as_array().unwrap();
    let all: String = edits
        .iter()
        .map(|e| e["newText"].as_str().unwrap().to_string())
        .collect();
    assert!(
        all.contains("import Lib::Wheel") || all.contains("import Lib::*"),
        "{r}"
    );
    assert!(all.contains("part w : "), "{r}");
    assert!(all.contains("doc"), "{r}");
    let p = c.request(
        "model/preview",
        json!({"kind": "findReplace", "options": {"find": "Wheel", "replace": "Tyre"}}),
    );
    assert_eq!(p["ok"], true, "{p}");
    assert!(!p["items"].as_array().unwrap().is_empty());
    let d = c.request(
        "model/preview",
        json!({"kind": "deleteImpact", "id": {"$el": "Lib::Wheel"}}),
    );
    assert!(d["direct"].is_object(), "{d}");
    assert!(c
        .try_request("model/preview", json!({"kind": "nope"}))
        .is_err());
    c.stop();
}
