//! The model requests: `model/tree`, `model/element`, `model/validate` (tasks 3.1, 3.1a).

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

fn labels(v: &Value) -> Vec<String> {
    v["nodes"]
        .as_array()
        .unwrap()
        .iter()
        .map(|n| n["label"].as_str().unwrap().to_string())
        .collect()
}

#[test]
fn tree_is_lazy_and_addressed_by_id() {
    let dir = tmp("mtree");
    std::fs::write(
        dir.join("a.sysml"),
        "package Vehicle { part def Car { part wheel : Wheel[4]; } part def Wheel; import X::*; }",
    )
    .unwrap();
    std::fs::write(
        dir.join("b.sysml"),
        "package Broken { part def A :> Missing; }",
    )
    .unwrap();
    let mut c = Client::start(&dir);
    let root = c.request("model/tree", json!({}));
    assert_eq!(labels(&root), ["Vehicle", "Broken"]);
    let veh = &root["nodes"][0];
    assert_eq!(veh["icon"], "package");
    assert_eq!(veh["hasChildren"], true);
    assert_eq!(veh["description"], "a.sysml");
    assert!(veh["id"].as_str().unwrap().starts_with("e_"));
    // The import is not listed.
    let kids = c.request("model/tree", json!({"parent": veh["id"]}));
    assert_eq!(labels(&kids), ["Car", "Wheel"]);
    assert_eq!(kids["nodes"][0]["icon"], "part-def");
    let grand = c.request("model/tree", json!({"parent": kids["nodes"][0]["id"]}));
    let wheel = &grand["nodes"][0];
    assert_eq!(wheel["description"], ": Wheel [4]");
    assert_eq!(wheel["hasChildren"], false);
    assert!(c
        .try_request("model/tree", json!({"parent": "e_000000000000"}))
        .is_err());
    c.stop();
}

#[test]
fn element_details_and_ids_survive_an_edit() {
    let dir = tmp("melement");
    let a = dir.join("a.sysml");
    std::fs::write(
        &a,
        "package Vehicle { part def Car { part wheel : Wheel[4]; } part def Wheel; }",
    )
    .unwrap();
    let mut c = Client::start(&dir);
    let root = c.request("model/tree", json!({}));
    let kids = c.request("model/tree", json!({"parent": root["nodes"][0]["id"]}));
    let car = kids["nodes"][0]["id"].clone();
    let grand = c.request("model/tree", json!({"parent": car}));
    let wheel = grand["nodes"][0]["id"].clone();
    let el = c.request("model/element", json!({"id": wheel}));
    assert_eq!(el["qualifiedName"], "Vehicle::Car::wheel");
    assert_eq!(el["types"], json!(["Wheel"]));
    assert_eq!(el["multiplicity"], "[4]");
    assert_eq!(el["owner"], car);
    assert_eq!(el["isUsage"], true);
    assert!(c
        .try_request("model/element", json!({"id": "e_000000000000"}))
        .is_err());
    // An edit that keeps the elements keeps their IDs and announces model/changed.
    let ua = format!("file://{}", a.display());
    c.notify(
        "textDocument/didOpen",
        json!({"textDocument": {"uri": ua, "languageId": "sysml", "version": 1,
            "text": "package Vehicle { part def Car { part wheel : Wheel[4]; part x; } part def Wheel; }"}}),
    );
    c.changed();
    let again = c.request("model/tree", json!({"parent": car}));
    assert_eq!(labels(&again), ["wheel", "x"]);
    assert_eq!(again["nodes"][0]["id"], wheel);
    c.stop();
}

#[test]
fn tree_follows_open_then_change() {
    let dir = tmp("mchange");
    let a = dir.join("a.sysml");
    std::fs::write(&a, "package A {\n}\n").unwrap();
    let mut c = Client::start(&dir);
    let ua = format!("file://{}", a.display());
    c.notify(
        "textDocument/didOpen",
        json!({"textDocument": {"uri": ua, "languageId": "sysml", "version": 1, "text": "package A {\n}\n"}}),
    );
    c.notify(
        "textDocument/didChange",
        json!({"textDocument": {"uri": ua, "version": 2}, "contentChanges": [{"text": "package A {\n}\npackage Extra;\n"}]}),
    );
    c.changed();
    let root = c.request("model/tree", json!({}));
    assert_eq!(labels(&root), ["A", "Extra"]);
    c.stop();
}

#[test]
fn validate_workspace_and_file() {
    let dir = tmp("mvalidate");
    let a = dir.join("a.sysml");
    std::fs::write(&a, "package P { part def A; }").unwrap();
    std::fs::write(dir.join("b.sysml"), "package Q { part def B :> Missing; }").unwrap();
    let mut c = Client::start(&dir);
    let all = c.request("model/validate", json!({}));
    assert_eq!(all["warnings"], 1, "{all}");
    assert_eq!(all["files"].as_array().unwrap().len(), 1);
    assert_eq!(all["files"][0]["diagnostics"][0]["code"], "unresolved-name");
    assert_eq!(all["files"][0]["diagnostics"][0]["severity"], "warning");
    let ua = format!("file://{}", a.display());
    let one = c.request("model/validate", json!({"uri": ua}));
    assert_eq!(one["warnings"], 0);
    assert!(one["files"].as_array().unwrap().is_empty());
    c.stop();
}
