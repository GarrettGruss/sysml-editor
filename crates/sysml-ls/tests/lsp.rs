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

    /// The next publishDiagnostics for `uri`.
    fn diags(&self, uri: &str) -> Vec<Value> {
        loop {
            let m = self
                .conn
                .receiver
                .recv_timeout(Duration::from_secs(20))
                .expect("no diagnostics");
            if let Message::Notification(n) = m {
                if n.method == "textDocument/publishDiagnostics" && n.params["uri"] == uri {
                    return n.params["diagnostics"].as_array().unwrap().clone();
                }
            }
        }
    }

    fn open(&self, uri: &str, text: &str) {
        self.notify(
            "textDocument/didOpen",
            json!({"textDocument": {"uri": uri, "languageId": "sysml", "version": 1, "text": text}}),
        );
    }

    fn change(&self, uri: &str, text: &str) {
        self.notify(
            "textDocument/didChange",
            json!({"textDocument": {"uri": uri, "version": 2}, "contentChanges": [{"text": text}]}),
        );
    }

    fn close(&self, uri: &str) {
        self.notify(
            "textDocument/didClose",
            json!({"textDocument": {"uri": uri}}),
        );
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

const BAD: &str = "package P { part def A :> Missing; }";
const GOOD: &str = "package P { part def A; }";

fn codes(d: &[Value]) -> Vec<&str> {
    d.iter().map(|x| x["code"].as_str().unwrap()).collect()
}

#[test]
fn open_change_close() {
    let dir = tmp("occ");
    let file = dir.join("a.sysml");
    std::fs::write(&file, GOOD).unwrap();
    let uri = format!("file://{}", file.display());
    let c = Client::start(&dir);
    c.open(&uri, BAD);
    assert_eq!(codes(&c.diags(&uri)), ["unresolved-name"]);
    c.change(&uri, GOOD);
    assert!(c.diags(&uri).is_empty());
    c.change(&uri, BAD);
    assert_eq!(codes(&c.diags(&uri)), ["unresolved-name"]);
    // Closing falls back to the (valid) disk content.
    c.close(&uri);
    assert!(c.diags(&uri).is_empty());
    c.stop();
}

fn watched(c: &Client, uri: &str, typ: u32) {
    c.notify(
        "workspace/didChangeWatchedFiles",
        json!({"changes": [{"uri": uri, "type": typ}]}),
    );
}

#[test]
fn watched_files_reload_and_delete() {
    let dir = tmp("watch");
    let a = dir.join("a.sysml");
    let b = dir.join("b.sysml");
    std::fs::write(
        &b,
        "package App { private import Lib::*; part e : Engine; }",
    )
    .unwrap();
    let (ua, ub) = (
        format!("file://{}", a.display()),
        format!("file://{}", b.display()),
    );
    let c = Client::start(&dir);
    assert!(!c.diags(&ub).is_empty());
    std::fs::write(&a, "package Lib { part def Engine; }").unwrap();
    watched(&c, &ua, 1);
    assert!(c.diags(&ub).is_empty());
    std::fs::remove_file(&a).unwrap();
    watched(&c, &ua, 3);
    assert!(!c.diags(&ub).is_empty());
    std::fs::remove_file(&b).unwrap();
    watched(&c, &ub, 3);
    assert!(c.diags(&ub).is_empty());
    c.stop();
}

#[test]
fn exit_without_shutdown_is_code_1() {
    let dir = tmp("exit");
    let (server, conn) = Connection::memory();
    let handle = std::thread::spawn(move || sysml_ls::run(&server).unwrap());
    let mut c = Client {
        conn,
        handle: None,
        next: 1,
    };
    c.request(
        "initialize",
        json!({"capabilities": {}, "workspaceFolders": [{"uri": format!("file://{}", dir.display()), "name": "w"}]}),
    );
    c.notify("initialized", json!({}));
    c.notify("exit", Value::Null);
    assert_eq!(handle.join().unwrap(), 1);
}

#[test]
fn dependent_file_updates() {
    let dir = tmp("dep");
    let a = dir.join("a.sysml");
    let b = dir.join("b.sysml");
    std::fs::write(&a, "package Lib { part def Engine; }").unwrap();
    std::fs::write(
        &b,
        "package App { private import Lib::*; part e : Engine; }",
    )
    .unwrap();
    let (ua, ub) = (
        format!("file://{}", a.display()),
        format!("file://{}", b.display()),
    );
    let c = Client::start(&dir);
    c.open(&ua, "package Lib { part def Engine; }");
    c.change(&ua, "package Lib { part def Motor; }");
    assert_eq!(codes(&c.diags(&ub)), ["unresolved-name"]);
    c.change(&ua, "package Lib { part def Engine; }");
    assert!(c.diags(&ub).is_empty());
    c.stop();
}

fn pos_of(text: &str, needle: &str) -> Value {
    let i = text.find(needle).unwrap() + 1;
    let line = text[..i].matches('\n').count();
    let col = i - text[..i].rfind('\n').map_or(0, |n| n + 1);
    json!({"line": line, "character": col})
}

fn nav_setup(name: &str, a: &str, b: &str) -> (Client, String, String) {
    let dir = tmp(name);
    std::fs::write(dir.join("a.sysml"), a).unwrap();
    std::fs::write(dir.join("b.sysml"), b).unwrap();
    let c = Client::start(&dir);
    (
        c,
        format!("file://{}/a.sysml", dir.display()),
        format!("file://{}/b.sysml", dir.display()),
    )
}

const A: &str = "package Lib {\n  part def Engine;\n  part def 'My Part';\n}\n";
const B: &str = "package App {\n  private import Lib::*;\n  part e : Engine;\n}\n";

#[test]
fn definition_references_rename() {
    let (mut c, ua, ub) = nav_setup("nav", A, B);
    let d = c.request(
        "textDocument/definition",
        json!({"textDocument": {"uri": ub}, "position": pos_of(B, "Engine")}),
    );
    assert_eq!(d["uri"], ua);
    assert_eq!(d["range"]["start"], json!({"line": 1, "character": 11}));
    let r = c.request(
        "textDocument/references",
        json!({"textDocument": {"uri": ua}, "position": pos_of(A, "Engine"),
               "context": {"includeDeclaration": true}}),
    );
    assert_eq!(r.as_array().unwrap().len(), 2);
    let pkg = c.request(
        "textDocument/references",
        json!({"textDocument": {"uri": ua}, "position": pos_of(A, "Lib"),
               "context": {"includeDeclaration": false}}),
    );
    assert_eq!(pkg.as_array().unwrap().len(), 1);
    let prep = c.request(
        "textDocument/prepareRename",
        json!({"textDocument": {"uri": ub}, "position": pos_of(B, "Engine")}),
    );
    assert_eq!(prep["start"]["line"], 2);
    let ed = c.request(
        "textDocument/rename",
        json!({"textDocument": {"uri": ub}, "position": pos_of(B, "Engine"), "newName": "Big Motor"}),
    );
    assert_eq!(ed["changes"][&ua][0]["newText"], "'Big Motor'");
    assert_eq!(ed["changes"][&ub][0]["newText"], "'Big Motor'");
    c.stop();
}

#[test]
fn library_rename_rejected_and_no_definition() {
    let src = "package P {\n  part x : ScalarValues::Real;\n}\n";
    let (mut c, ua, ub) = nav_setup("navlib", src, B);
    let p = json!({"textDocument": {"uri": ua}, "position": pos_of(src, "Real")});
    assert!(c
        .try_request("textDocument/prepareRename", p.clone())
        .is_err());
    assert_eq!(c.request("textDocument/definition", p), Value::Null);
    let _ = ub;
    c.stop();
}

#[test]
fn symbols() {
    let (mut c, ua, _) = nav_setup("navsym", A, B);
    let s = c.request(
        "textDocument/documentSymbol",
        json!({"textDocument": {"uri": ua}}),
    );
    assert_eq!(s[0]["name"], "Lib");
    assert_eq!(s[0]["children"].as_array().unwrap().len(), 2);
    assert_eq!(s[0]["children"][1]["name"], "My Part");
    let w = c.request("workspace/symbol", json!({"query": "eng"}));
    assert_eq!(w[0]["name"], "Engine");
    assert_eq!(w[0]["containerName"], "Lib");
    c.stop();
}

#[test]
fn hover_and_completion() {
    let a = "package P {\n  part def Engine {\n    doc /* Makes torque. */\n    attribute power;\n  }\n  part e : Engine;\n  part def Car {\n    \n  }\n  part y : P::\n  part z : ScalarValues::\n  part w : ScalarV\n}\n";
    let (mut c, ua, _) = nav_setup("hov", a, B);
    let h = c.request(
        "textDocument/hover",
        json!({"textDocument": {"uri": ua}, "position": pos_of(a, "e : Engine")}),
    );
    let v = h["contents"]["value"].as_str().unwrap();
    assert!(v.contains("part e") && v.contains("Engine"), "{v}");
    let h = c.request(
        "textDocument/hover",
        json!({"textDocument": {"uri": ua}, "position": pos_of(a, "Engine {")}),
    );
    assert!(h["contents"]["value"]
        .as_str()
        .unwrap()
        .contains("Makes torque\\."));
    let labels = |v: &Value| -> Vec<String> {
        v["items"]
            .as_array()
            .unwrap()
            .iter()
            .map(|i| i["label"].as_str().unwrap().to_string())
            .collect()
    };
    let at_end = |needle: &str| {
        let i = a.find(needle).unwrap() + needle.len();
        let line = a[..i].matches('\n').count();
        let col = i - a[..i].rfind('\n').map_or(0, |n| n + 1);
        json!({"line": line, "character": col})
    };
    let q = c.request(
        "textDocument/completion",
        json!({"textDocument": {"uri": ua}, "position": at_end("part y : P::")}),
    );
    let l = labels(&q);
    assert!(l.contains(&"Engine".to_string()) && l.contains(&"Car".to_string()));
    let body = c.request(
        "textDocument/completion",
        json!({"textDocument": {"uri": ua}, "position": {"line": 7, "character": 4}}),
    );
    let l = labels(&body);
    assert!(l.contains(&"part".to_string()) && l.contains(&"attribute".to_string()));
    assert!(!l.contains(&"entry".to_string()));
    let lib = c.request(
        "textDocument/completion",
        json!({"textDocument": {"uri": ua}, "position": at_end("part z : ScalarValues::")}),
    );
    let l = labels(&lib);
    if !l.is_empty() {
        assert!(l.contains(&"Real".to_string()), "{l:?}");
    }
    let root = c.request(
        "textDocument/completion",
        json!({"textDocument": {"uri": ua}, "position": at_end("part w : ScalarV")}),
    );
    let l = labels(&root);
    if l.iter().any(|x| x == "ScalarValues") {
        assert!(l.contains(&"ScalarValues::Real".to_string()));
    }
    let colon = c.request(
        "textDocument/completion",
        json!({"textDocument": {"uri": ua}, "position": at_end("part y : P:"),
               "context": {"triggerKind": 2, "triggerCharacter": ":"}}),
    );
    assert!(labels(&colon).is_empty());
    c.stop();
}

impl Client {
    /// The next `model/changed` notification.
    fn model_changed(&self) -> Value {
        loop {
            let m = self
                .conn
                .receiver
                .recv_timeout(Duration::from_secs(20))
                .expect("no model/changed");
            if let Message::Notification(n) = m {
                if n.method == "model/changed" {
                    return n.params;
                }
            }
        }
    }
}

#[test]
fn did_change_announces_model_changed_with_dependents() {
    let dir = tmp("mc");
    let a = dir.join("a.sysml");
    let b = dir.join("b.sysml");
    let z = dir.join("z.sysml");
    std::fs::write(&a, "package Lib { part def Engine; }").unwrap();
    std::fs::write(
        &b,
        "package App { private import Lib::*; part e : Engine; }",
    )
    .unwrap();
    std::fs::write(&z, "package Other { part def Q; }").unwrap();
    let uri = |p: &std::path::Path| format!("file://{}", p.display());
    let c = Client::start(&dir);
    c.open(&uri(&a), "package Lib { part def Engine; }");
    c.change(&uri(&a), "package Lib { part def Motor; }");
    let mut seen = None;
    for _ in 0..3 {
        let p = c.model_changed();
        if p["changed"] == json!([uri(&a)]) && p["affected"].as_array().unwrap().len() == 2 {
            seen = Some(p);
            break;
        }
    }
    let p = seen.expect("model/changed for the edit");
    assert_eq!(p["affected"], json!([uri(&a), uri(&b)]));
    c.stop();
}

#[test]
fn native_watcher_picks_up_disk_changes() {
    let dir = tmp("nw");
    let a = dir.join("a.sysml");
    std::fs::write(&a, GOOD).unwrap();
    let uri = format!("file://{}", a.display());
    // The client does not watch files (no dynamic registration): only the server's own watcher
    // can notice this write.
    let c = Client::start(&dir);
    std::thread::sleep(Duration::from_millis(300));
    std::fs::write(&a, BAD).unwrap();
    assert_eq!(codes(&c.diags(&uri)), ["unresolved-name"]);
    std::fs::write(&a, GOOD).unwrap();
    assert!(c.diags(&uri).is_empty());
    c.stop();
}

#[test]
fn dependents_are_published_in_a_second_pass_and_converge() {
    let dir = tmp("pass2");
    let a = dir.join("a.sysml");
    std::fs::write(&a, "package Lib { part def Engine; }").unwrap();
    let mut deps = Vec::new();
    for i in 0..20 {
        let p = dir.join(format!("b{i:02}.sysml"));
        std::fs::write(
            &p,
            format!("package B{i} {{ private import Lib::*; part e : Engine; }}"),
        )
        .unwrap();
        deps.push(format!("file://{}", p.display()));
    }
    let ua = format!("file://{}", a.display());
    let c = Client::start(&dir);
    c.open(&ua, "package Lib { part def Engine; }");
    // Three quick edits: stale passes must not leave a dependent with an old answer.
    c.change(&ua, "package Lib { part def Motor; }");
    c.change(&ua, "package Lib { part def Engine; }");
    c.change(&ua, "package Lib { part def Gear; }");
    let mut last: std::collections::HashMap<String, usize> = Default::default();
    while let Ok(m) = c.conn.receiver.recv_timeout(Duration::from_millis(1500)) {
        if let Message::Notification(n) = m {
            if n.method == "textDocument/publishDiagnostics" {
                let uri = n.params["uri"].as_str().unwrap().to_string();
                last.insert(uri, n.params["diagnostics"].as_array().unwrap().len());
            }
        }
    }
    for d in &deps {
        assert_eq!(last.get(d), Some(&1), "{d} converges to the fresh result");
    }
    c.stop();
}
