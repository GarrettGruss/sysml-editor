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

/// A version 1 diagram of `P` showing `P::Car` and `P::Wheel`.
fn open_diagram(car_x: i32) -> String {
    serde_json::to_string(
        &json!({"version": 1, "kind": "general", "root": "P", "sources": [],
        "nodes": [
            {"id": "n1", "ref": "P::Car", "x": car_x, "y": 5},
            {"id": "n2", "ref": "P::Wheel", "x": 40, "y": 5}
        ], "edges": []}),
    )
    .unwrap()
}

#[test]
fn write_tool_plans_against_the_open_diagram_content() {
    let dir = tmp("topen");
    std::fs::write(
        dir.join("a.sysml"),
        "package P { part def Car; part def Wheel; }",
    )
    .unwrap();
    let d = dir.join("d.sysmld");
    let on_disk = open_diagram(10);
    std::fs::write(&d, &on_disk).unwrap();
    let uri = format!("file://{}", d.display());
    let mut c = Client::start(&dir);
    // The editor holds the diagram with the Car node moved to x = 777 (unsaved layout).
    let open = json!([{"uri": uri, "text": open_diagram(777)}]);
    let r = c.request(
        "sysml/tool",
        json!({"name": "sysml_rename_element", "arguments": {"element": "P::Car", "newName": "Auto"},
               "trusted": true, "apply": false, "diagrams": open}),
    );
    assert_eq!(r["isError"], false, "{}", r["text"]);
    let ups = r["plan"]["diagramUpdates"]
        .as_array()
        .expect("diagram update");
    assert_eq!(ups.len(), 1, "{r}");
    let text = ups[0]["text"].as_str().unwrap();
    assert!(
        text.contains("P::Auto") && !text.contains("P::Car"),
        "{text}"
    );
    assert!(
        text.contains("777"),
        "planned from the open content: {text}"
    );
    // Delete: the plan names the node of the deleted element in the open diagram (the editor drops it in memory).
    let on_open_only = serde_json::to_string(
        &json!({"version": 1, "kind": "general", "root": "P", "sources": [],
        "nodes": [{"id": "only-open", "ref": "P::Wheel"}], "edges": []}),
    )
    .unwrap();
    let r = c.request(
        "sysml/tool",
        json!({"name": "sysml_delete_element", "arguments": {"element": "P::Wheel"},
               "trusted": true, "apply": false, "diagrams": [{"uri": uri, "text": on_open_only}]}),
    );
    assert_eq!(r["isError"], false, "{}", r["text"]);
    let items = r["plan"]["diagramItems"].as_array().expect("diagram items");
    assert_eq!(items[0]["nodes"], json!(["only-open"]), "{r}");
    // The file on disk is untouched.
    assert_eq!(std::fs::read_to_string(&d).unwrap(), on_disk);
    c.stop();
}

#[test]
fn closed_file_edited_on_disk_is_seen_by_the_next_tool_call() {
    // #895: no watcher event is sent; the server compares the disk before it answers.
    let dir = tmp("tdisk");
    std::fs::write(dir.join("a.sysml"), "package P { part def Car; }").unwrap();
    let mut c = Client::start(&dir);
    let get = |c: &mut Client, q: &str| {
        c.request(
            "sysml/tool",
            json!({"name": "sysml_get_element", "arguments": {"qualifiedName": q}}),
        )
    };
    assert_eq!(get(&mut c, "P::Car")["isError"], false);
    assert_eq!(get(&mut c, "P::Bike")["isError"], true);
    std::fs::write(
        dir.join("a.sysml"),
        "package P { part def Car; part def Bike; }",
    )
    .unwrap();
    assert_eq!(get(&mut c, "P::Bike")["isError"], false);
    // An added file is found, a deleted one is dropped.
    std::fs::write(dir.join("b.sysml"), "package Q { part def Van; }").unwrap();
    assert_eq!(get(&mut c, "Q::Van")["isError"], false);
    std::fs::remove_file(dir.join("b.sysml")).unwrap();
    assert_eq!(get(&mut c, "Q::Van")["isError"], true);
    c.stop();
}

fn found(c: &mut Client, q: &str) -> bool {
    c.request(
        "sysml/tool",
        json!({"name": "sysml_get_element", "arguments": {"qualifiedName": q}}),
    )["isError"]
        == false
}

/// The stable ID of `P::name`, after a tool call that compares the disk.
fn id_of(c: &mut Client, name: &str) -> String {
    assert!(found(c, &format!("P::{name}")), "{name}");
    let root = c.request("model/tree", json!({}))["nodes"][0]["id"].clone();
    let kids = c.request("model/tree", json!({"parent": root}));
    let kid = kids["nodes"]
        .as_array()
        .unwrap()
        .iter()
        .find(|n| n.to_string().contains(&format!("\"{name}\"")));
    kid.unwrap_or_else(|| panic!("no {name} in {kids}"))["id"]
        .as_str()
        .unwrap()
        .to_string()
}

#[test]
fn a_rewrite_with_the_same_size_and_time_is_seen() {
    let dir = tmp("tsame");
    let f = dir.join("a.sysml");
    std::fs::write(&f, "package P { part def Aaa; }").unwrap();
    let mut c = Client::start(&dir);
    let time = std::fs::metadata(&f).unwrap().modified().unwrap();
    for name in ["Bbb", "Ccc", "Ddd"] {
        std::fs::write(&f, format!("package P {{ part def {name}; }}")).unwrap();
        std::fs::File::options()
            .write(true)
            .open(&f)
            .unwrap()
            .set_modified(time)
            .unwrap();
        assert!(found(&mut c, &format!("P::{name}")), "{name}");
    }
    c.stop();
}

#[test]
fn a_half_written_file_keeps_the_ids() {
    let dir = tmp("thalf");
    let f = dir.join("a.sysml");
    let full = "package P { part def Car; part def Bike; doc /* \u{e9} */ }";
    std::fs::write(&f, full).unwrap();
    let mut c = Client::start(&dir);
    let (car, bike) = (id_of(&mut c, "Car"), id_of(&mut c, "Bike"));
    // Cut in the middle of a character: not text yet, the model held stays.
    let cut = full.find('\u{e9}').unwrap() + 1;
    std::fs::write(&f, &full.as_bytes()[..cut]).unwrap();
    assert_eq!(id_of(&mut c, "Bike"), bike);
    // Truncated, then gone, then complete again.
    std::fs::write(&f, "package P { part def Car;").unwrap();
    assert!(!found(&mut c, "P::Bike"));
    std::fs::remove_file(&f).unwrap();
    assert!(!found(&mut c, "P::Car"));
    std::fs::write(&f, full).unwrap();
    assert_eq!(id_of(&mut c, "Car"), car);
    assert_eq!(id_of(&mut c, "Bike"), bike);
    c.stop();
}

#[test]
fn an_open_document_wins_over_the_disk() {
    let dir = tmp("topen");
    let f = dir.join("a.sysml");
    std::fs::write(&f, "package P { part def Disk; }").unwrap();
    let mut c = Client::start(&dir);
    let uri = format!("file://{}", f.display());
    c.notify(
        "textDocument/didOpen",
        json!({"textDocument": {"uri": uri, "languageId": "sysml", "version": 1, "text": "package P { part def Buffer; }"}}),
    );
    std::fs::write(&f, "package P { part def Disk2; }").unwrap();
    assert!(found(&mut c, "P::Buffer") && !found(&mut c, "P::Disk2"));
    c.notify(
        "textDocument/didClose",
        json!({"textDocument": {"uri": uri}}),
    );
    assert!(found(&mut c, "P::Disk2"));
    std::fs::write(&f, "package P { part def Disk3; }").unwrap();
    assert!(found(&mut c, "P::Disk3"));
    c.stop();
}

#[cfg(unix)]
#[test]
fn a_change_behind_a_symbolic_link_is_seen() {
    let (dir, out) = (tmp("tlink"), tmp("tlink-out"));
    std::fs::write(out.join("t.sysml"), "package P { part def One; }").unwrap();
    std::os::unix::fs::symlink(out.join("t.sysml"), dir.join("a.sysml")).unwrap();
    let mut c = Client::start(&dir);
    assert!(found(&mut c, "P::One"));
    std::fs::write(out.join("t.sysml"), "package P { part def Two; }").unwrap();
    assert!(found(&mut c, "P::Two"));
    // The link's target goes away.
    std::fs::remove_file(out.join("t.sysml")).unwrap();
    assert!(!found(&mut c, "P::Two"));
    c.stop();
}

#[test]
fn a_changed_manifest_is_seen_by_the_next_tool_call() {
    let dir = tmp("tmanifest");
    let toml = "[project]\nname = \"p\"\nversion = \"0.1.0\"\n";
    std::fs::write(dir.join("sysml.toml"), toml).unwrap();
    std::fs::create_dir_all(dir.join("old")).unwrap();
    std::fs::write(dir.join("a.sysml"), "package P;").unwrap();
    std::fs::write(dir.join("old/b.sysml"), "package Q;").unwrap();
    let mut c = Client::start(&dir);
    assert!(found(&mut c, "Q"));
    std::fs::write(
        dir.join("sysml.toml"),
        format!("{toml}[scope]\nexclude = [\"old/**\"]\n"),
    )
    .unwrap();
    assert!(!found(&mut c, "Q") && found(&mut c, "P"));
    std::fs::write(dir.join("sysml.toml"), toml).unwrap();
    assert!(found(&mut c, "Q"));
    c.stop();
}
