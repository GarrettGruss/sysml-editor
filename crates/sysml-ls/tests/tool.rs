//! The `sysml/tool` request (design D128): tools run on the server's model, write tools honour the
//! workspace trust the client passes and their plans carry the server's element IDs.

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
fn read_tool_answers_from_the_server_model() {
    let dir = tmp("tread");
    std::fs::write(dir.join("a.sysml"), "package P { part def Car; }").unwrap();
    let mut c = Client::start(&dir);
    let r = c.request(
        "sysml/tool",
        json!({"name": "sysml_get_element", "arguments": {"qualifiedName": "P::Car"}}),
    );
    assert_eq!(r["isError"], false, "{}", r["text"]);
    assert!(r["text"].as_str().unwrap().contains("\"P::Car\""));
    assert!(r["plan"].is_null());
    let bad = c.request("sysml/tool", json!({"name": "sysml_nope", "arguments": {}}));
    assert_eq!(bad["isError"], true);
    assert!(c.try_request("sysml/tool", json!({})).is_err());
    c.stop();
}

#[test]
fn write_tool_honours_trust_and_uses_server_ids() {
    let dir = tmp("twrite");
    std::fs::write(dir.join("a.sysml"), "package P { part def Car; }").unwrap();
    let mut c = Client::start(&dir);
    let args = json!({"element": "P::Car", "newName": "Auto"});
    // No trust given: untrusted, refused.
    for trust in [Value::Null, json!(false)] {
        let r = c.request(
            "sysml/tool",
            json!({"name": "sysml_rename_element", "arguments": args, "trusted": trust}),
        );
        assert_eq!(r["isError"], true);
        assert!(r["text"].as_str().unwrap().contains("not trusted"));
    }
    let r = c.request(
        "sysml/tool",
        json!({"name": "sysml_rename_element", "arguments": args, "trusted": true}),
    );
    assert_eq!(r["isError"], false, "{}", r["text"]);
    assert_eq!(r["structured"]["qualifiedName"], "P::Auto");
    let plan = &r["plan"];
    assert!(!plan["edits"].as_array().unwrap().is_empty());
    // The plan's IDs are the ones the server hands out in model/tree.
    let root = c.request("model/tree", json!({}));
    let kids = c.request("model/tree", json!({"parent": root["nodes"][0]["id"]}));
    let car = kids["nodes"][0]["id"].as_str().unwrap().to_string();
    let ids: Vec<&str> = plan["affectedIds"]
        .as_array()
        .unwrap()
        .iter()
        .filter_map(Value::as_str)
        .collect();
    assert!(ids.contains(&car.as_str()), "{ids:?} lacks {car}");
    // `tsPlan` is the same plan with UTF-16 offset ranges, the shape the editor's apply path takes.
    let ts = &r["tsPlan"]["edits"];
    assert_eq!(
        ts.as_array().unwrap().len(),
        plan["edits"].as_array().unwrap().len()
    );
    assert!(ts[0]["range"]["start"].is_u64() && ts[0]["newText"].is_string());
    c.stop();
}

#[test]
fn read_tool_has_no_plan() {
    let dir = tmp("tnoplan");
    std::fs::write(dir.join("a.sysml"), "package P { part def Car; }").unwrap();
    let mut c = Client::start(&dir);
    let r = c.request(
        "sysml/tool",
        json!({"name": "sysml_validate", "arguments": {}}),
    );
    assert_eq!(r["isError"], false, "{}", r["text"]);
    assert!(r["tsPlan"].is_null());
    assert_eq!(r["needsEditor"], false);
    let ui = c.request(
        "sysml/tool",
        json!({"name": "sysml_ui_state", "arguments": {}}),
    );
    assert_eq!(ui["needsEditor"], true, "{}", ui["text"]);
    // A refusal that merely echoes the phrase is not a request for the editor.
    let echo = c.request(
        "sysml/tool",
        json!({"name": "sysml_get_element", "arguments": {"qualifiedName": "VS Code must be open"}}),
    );
    assert_eq!(echo["isError"], true);
    assert_eq!(echo["needsEditor"], false);
    c.stop();
}

#[test]
fn bundled_dependency_resolves_for_tools_but_is_not_editable() {
    // #704: no bundledLibraries folder from the client, so the core's built-in text is used.
    let dir = tmp("tdep");
    std::fs::write(
        dir.join("sysml.toml"),
        "[project]\nname = \"app\"\nversion = \"0.1.0\"\n\n[dependencies]\ndodaf = \"*\"\n",
    )
    .unwrap();
    std::fs::write(
        dir.join("model.sysml"),
        "package Arch {\n  private import DoDAF::*;\n  #Capability part def Respond;\n}\n",
    )
    .unwrap();
    let mut c = Client::start(&dir);
    let r = c.request(
        "sysml/tool",
        json!({"name": "sysml_get_element", "arguments": {"qualifiedName": "DoDAF::Capability"}}),
    );
    assert_eq!(r["isError"], false, "{}", r["text"]);
    let r = c.request(
        "sysml/tool",
        json!({"name": "sysml_dodaf_generate", "arguments": {"root": "Arch"}, "trusted": true}),
    );
    assert!(
        !r["text"]
            .as_str()
            .unwrap_or("")
            .contains("not in the model"),
        "{}",
        r["text"]
    );
    let r = c.request(
        "sysml/tool",
        json!({"name": "sysml_rename_element", "arguments": {"element": "DoDAF::Capability", "newName": "X"}, "trusted": true}),
    );
    let plan = r["plan"].to_string();
    assert!(
        r["isError"] == true || !plan.contains("sysml-dependency"),
        "{r}"
    );
    c.stop();
}
