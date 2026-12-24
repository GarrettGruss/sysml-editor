use lsp_server::{Connection, Message, Notification, Request};
use serde_json::{json, Value};
use std::time::Duration;

struct Client {
    conn: Connection,
    handle: Option<std::thread::JoinHandle<()>>,
    next: i32,
    /// Every `model/changed` `changed` URI seen while waiting for responses.
    announced: Vec<String>,
}

impl Client {
    fn start(root: &std::path::Path) -> Client {
        Client::start_with(root, Value::Null)
    }

    fn start_with(root: &std::path::Path, options: Value) -> Client {
        Client::start_folders(&[root], options)
    }

    /// Several workspace folders and initialization options.
    fn start_folders(roots: &[&std::path::Path], options: Value) -> Client {
        let (server, conn) = Connection::memory();
        let handle = std::thread::spawn(move || {
            sysml_ls::run(&server).unwrap();
        });
        let mut c = Client {
            conn,
            handle: Some(handle),
            next: 1,
            announced: Vec::new(),
        };
        let folders: Vec<Value> = roots
            .iter()
            .map(|r| json!({"uri": furi(r), "name": "w"}))
            .collect();
        c.request(
            "initialize",
            json!({"capabilities": {}, "workspaceFolders": folders, "initializationOptions": options}),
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
            match self
                .conn
                .receiver
                .recv_timeout(Duration::from_secs(20))
                .unwrap()
            {
                Message::Response(r) if r.id == id.into() => {
                    return r.response_result.map_err(|e| json!(e.message));
                }
                Message::Notification(n) if n.method == "model/changed" => {
                    self.note_changed(&n.params);
                }
                _ => {}
            }
        }
    }

    fn note_changed(&mut self, p: &Value) {
        for u in p["changed"].as_array().into_iter().flatten() {
            self.announced.push(u.as_str().unwrap().to_string());
        }
    }

    /// Root nodes of `model/tree`: (uri, id) pairs.
    fn tree(&mut self) -> Vec<(String, String)> {
        let t = self.request("model/tree", json!({}));
        t["nodes"]
            .as_array()
            .unwrap()
            .iter()
            .map(|n| {
                (
                    n["uri"].as_str().unwrap().to_string(),
                    n["id"].as_str().unwrap().to_string(),
                )
            })
            .collect()
    }

    /// Poll (up to ~6 s) until `cond` holds over the tree and the announcements.
    fn until(&mut self, what: &str, cond: impl Fn(&[(String, String)], &[String]) -> bool) {
        for _ in 0..60 {
            let t = self.tree();
            // Drain notifications too.
            while let Ok(m) = self.conn.receiver.try_recv() {
                if let Message::Notification(n) = m {
                    if n.method == "model/changed" {
                        self.note_changed(&n.params);
                    }
                }
            }
            if cond(&t, &self.announced) {
                return;
            }
            std::thread::sleep(Duration::from_millis(100));
        }
        panic!(
            "timed out: {what}; tree {:?}, announced {:?}",
            self.tree(),
            self.announced
        );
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

    /// The diagnostics for `uri` that are the answer to the last step: published diagnostics
    /// are taken until `ok` holds (20 s at most). `diags` gives the next ones, which after a
    /// change of a file on disk may still be those of the content the server loaded first, when
    /// it was slow to start.
    fn diags_until(&self, uri: &str, ok: impl Fn(&[Value]) -> bool) -> Vec<Value> {
        let deadline = std::time::Instant::now() + Duration::from_secs(20);
        let mut seen: Vec<Vec<Value>> = Vec::new();
        loop {
            let left = deadline.saturating_duration_since(std::time::Instant::now());
            let m = self
                .conn
                .receiver
                .recv_timeout(left)
                .unwrap_or_else(|_| panic!("no diagnostics as expected; saw {seen:?}"));
            if let Message::Notification(n) = m {
                if n.method == "textDocument/publishDiagnostics" && n.params["uri"] == uri {
                    let d = n.params["diagnostics"].as_array().unwrap().clone();
                    if ok(&d) {
                        return d;
                    }
                    seen.push(d);
                }
            }
        }
    }

    /// Wait for the diagnostics of `uri` to have exactly these codes (see `diags_until`).
    fn diags_with_codes(&self, uri: &str, want: &[&str]) {
        self.diags_until(uri, |d| codes(d) == want);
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
    let uri = furi(&file);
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
    let (ua, ub) = (furi(&a), furi(&b));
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
        announced: Vec::new(),
    };
    c.request(
        "initialize",
        json!({"capabilities": {}, "workspaceFolders": [{"uri": furi(&dir), "name": "w"}]}),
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
    let (ua, ub) = (furi(&a), furi(&b));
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
    (c, furi(&dir.join("a.sysml")), furi(&dir.join("b.sysml")))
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
    let uri = |p: &std::path::Path| furi(p);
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
    let uri = furi(&a);
    // The client does not watch files (no dynamic registration): only the server's own watcher
    // can notice this write.
    let c = Client::start(&dir);
    std::thread::sleep(Duration::from_millis(300));
    std::fs::write(&a, BAD).unwrap();
    c.diags_with_codes(&uri, &["unresolved-name"]);
    std::fs::write(&a, GOOD).unwrap();
    c.diags_with_codes(&uri, &[]);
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
        deps.push(furi(&p));
    }
    let ua = furi(&a);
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

fn furi(p: &std::path::Path) -> String {
    url::Url::from_file_path(p).unwrap().to_string()
}

fn has(t: &[(String, String)], u: &str) -> bool {
    t.iter().any(|(x, _)| x == u)
}

#[test]
fn new_folder_with_file_is_loaded_and_announced() {
    let dir = tmp("wf-new");
    let mut c = Client::start(&dir);
    std::thread::sleep(Duration::from_millis(300));
    std::fs::create_dir_all(dir.join("sub")).unwrap();
    let f = dir.join("sub/n.sysml");
    std::fs::write(&f, GOOD).unwrap();
    let u = furi(&f);
    c.until("new file loaded and announced", |t, a| {
        has(t, &u) && a.contains(&u)
    });
    c.stop();
}

/// `rm` then re-create of the same path: the client's delete notice can arrive after the new file was read. It must
/// not drop the new file (the Model view search then found nothing in it, #548).
#[test]
fn late_delete_notice_of_a_recreated_file_keeps_it() {
    let dir = tmp("wf-late-del");
    let f = dir.join("m.sysml");
    std::fs::write(&f, GOOD).unwrap();
    let u = furi(&f);
    let mut c = Client::start(&dir);
    assert!(has(&c.tree(), &u));
    std::fs::remove_file(&f).unwrap();
    std::fs::write(&f, GOOD).unwrap();
    // The server's own watcher has seen both by now; the client's notice of the deletion arrives after that.
    std::thread::sleep(Duration::from_millis(1000));
    watched(&c, &u, 3);
    std::thread::sleep(Duration::from_millis(300));
    assert!(
        has(&c.tree(), &u),
        "the late delete notice dropped the re-created file"
    );
    c.stop();
}

/// A file read while still empty (created, then written) is announced again when its text arrives, though nothing
/// refers to it: the client's mirror must not keep the empty model.
#[test]
fn new_text_of_an_unreferenced_file_is_announced() {
    let dir = tmp("wf-text");
    let mut c = Client::start(&dir);
    std::thread::sleep(Duration::from_millis(300));
    let f = dir.join("late.sysml");
    std::fs::write(&f, "").unwrap();
    let u = furi(&f);
    c.until("empty file announced", |_, a| a.contains(&u));
    c.announced.clear();
    std::thread::sleep(Duration::from_millis(300));
    std::fs::write(&f, GOOD).unwrap();
    c.until("its text announced", |t, a| has(t, &u) && a.contains(&u));
    c.stop();
}

#[test]
fn deleted_folder_removes_and_announces() {
    let dir = tmp("wf-del");
    std::fs::create_dir_all(dir.join("sub")).unwrap();
    let f = dir.join("sub/n.sysml");
    std::fs::write(&f, GOOD).unwrap();
    let u = furi(&f);
    let mut c = Client::start(&dir);
    assert!(has(&c.tree(), &u));
    std::thread::sleep(Duration::from_millis(300));
    std::fs::remove_dir_all(dir.join("sub")).unwrap();
    c.until("folder removed", |t, a| !has(t, &u) && a.contains(&u));
    c.stop();
}

/// A folder that vanishes without any event reaching the server (removed with its files before a native watch existed;
/// the client's file glob never matches the folder itself) still leaves the model with the folder's scheduled rescans.
/// The folder lies outside the workspace root, so the server's own watcher cannot see it go.
#[test]
fn folder_removed_without_an_event_leaves_the_model_at_its_rescan() {
    let dir = tmp("wf-silent");
    let other = tmp("wf-silent-other");
    std::fs::write(other.join("n.sysml"), GOOD).unwrap();
    let u = furi(&other.join("n.sysml"));
    let mut c = Client::start(&dir);
    watched(&c, &furi(&other), 1);
    c.until("folder scanned", |t, _| has(t, &u));
    std::fs::remove_dir_all(&other).unwrap();
    let mut gone = false;
    for _ in 0..120 {
        if !has(&c.tree(), &u) {
            gone = true;
            break;
        }
        std::thread::sleep(Duration::from_millis(100));
    }
    assert!(gone, "the removed folder's file stays in the model");
    c.stop();
}

#[test]
fn deleting_open_files_clean_removed_dirty_kept_saved_removed() {
    let dir = tmp("wf-open");
    let (a, b) = (dir.join("a.sysml"), dir.join("b.sysml"));
    std::fs::write(&a, GOOD).unwrap();
    std::fs::write(&b, "package Q { part def B; }").unwrap();
    let (ua, ub) = (furi(&a), furi(&b));
    let mut c = Client::start(&dir);
    c.open(&ua, GOOD);
    c.open(&ub, "package Q { part def B; }");
    c.change(&ub, "package Q { part def B2; }");
    assert!(has(&c.tree(), &ua) && has(&c.tree(), &ub));
    std::thread::sleep(Duration::from_millis(300));
    std::fs::remove_file(&a).unwrap();
    std::fs::remove_file(&b).unwrap();
    c.until("clean open file removed", |t, _| !has(t, &ua));
    std::thread::sleep(Duration::from_millis(800));
    assert!(has(&c.tree(), &ub), "unsaved edits stay");
    c.notify("textDocument/didSave", json!({"textDocument": {"uri": ub}}));
    std::fs::write(&b, "package Q { part def B2; }").unwrap();
    std::fs::remove_file(&b).unwrap();
    c.until("saved file removed", |t, _| !has(t, &ub));
    c.stop();
}

#[test]
fn open_clean_file_in_deleted_then_recreated_folder_is_reloaded() {
    let dir = tmp("wf-recreate");
    std::fs::create_dir_all(dir.join("sub")).unwrap();
    let f = dir.join("sub/n.sysml");
    std::fs::write(&f, GOOD).unwrap();
    let u = furi(&f);
    let mut c = Client::start(&dir);
    c.open(&u, GOOD);
    std::thread::sleep(Duration::from_millis(300));
    std::fs::remove_dir_all(dir.join("sub")).unwrap();
    c.until("removed", |t, _| !has(t, &u));
    std::fs::create_dir_all(dir.join("sub")).unwrap();
    std::fs::write(&f, GOOD).unwrap();
    c.until("loaded again", |t, _| has(t, &u));
    c.stop();
}

#[test]
fn folder_rename_keeps_element_ids() {
    let dir = tmp("wf-rename");
    std::fs::create_dir_all(dir.join("old")).unwrap();
    std::fs::write(
        dir.join("old/n.sysml"),
        "package P { part def A; part def B; }",
    )
    .unwrap();
    let mut c = Client::start(&dir);
    let before_u = furi(&dir.join("old/n.sysml"));
    let before: Vec<String> = c
        .tree()
        .into_iter()
        .filter(|(u, _)| *u == before_u)
        .map(|(_, i)| i)
        .collect();
    assert!(!before.is_empty());
    std::thread::sleep(Duration::from_millis(300));
    std::fs::rename(dir.join("old"), dir.join("new")).unwrap();
    let after_u = furi(&dir.join("new/n.sysml"));
    c.until("renamed", |t, _| has(t, &after_u) && !has(t, &before_u));
    let after: Vec<String> = c
        .tree()
        .into_iter()
        .filter(|(u, _)| *u == after_u)
        .map(|(_, i)| i)
        .collect();
    assert_eq!(before, after, "IDs survive a folder rename");
    c.stop();
}

fn manifest(dir: &std::path::Path, body: &str) {
    std::fs::create_dir_all(dir).unwrap();
    std::fs::write(
        dir.join("sysml.toml"),
        format!("[project]\nname = \"p\"\nversion = \"0.1.0\"\n{body}"),
    )
    .unwrap();
}

fn put(p: &std::path::Path) {
    std::fs::create_dir_all(p.parent().unwrap()).unwrap();
    std::fs::write(p, GOOD).unwrap();
}

#[test]
fn opened_subfolder_loads_the_whole_project() {
    let dir = tmp("mf-sub");
    manifest(&dir, "");
    put(&dir.join("a.sysml"));
    put(&dir.join("sub/b.sysml"));
    let mut c = Client::start(&dir.join("sub"));
    let t = c.tree();
    assert!(has(&t, &furi(&dir.join("a.sysml"))), "{t:?}");
    assert!(has(&t, &furi(&dir.join("sub/b.sysml"))));
    c.stop();
}

#[test]
fn scope_and_nested_projects_filter_files() {
    let dir = tmp("mf-scope");
    manifest(
        &dir,
        "[scope]\ninclude = [\"src/**/*.sysml\"]\nexclude = [\"src/gen\"]\n",
    );
    put(&dir.join("src/a.sysml"));
    put(&dir.join("src/gen/g.sysml"));
    put(&dir.join("other/o.sysml"));
    manifest(&dir.join("src/inner"), "");
    put(&dir.join("src/inner/n.sysml"));
    let mut c = Client::start(&dir);
    let t = c.tree();
    assert!(has(&t, &furi(&dir.join("src/a.sysml"))));
    for out in ["src/gen/g.sysml", "other/o.sysml", "src/inner/n.sysml"] {
        assert!(!has(&t, &furi(&dir.join(out))), "{out} loaded");
    }
    c.stop();
}

#[test]
fn no_manifest_loads_everything_as_before() {
    let dir = tmp("mf-none");
    put(&dir.join("a.sysml"));
    manifest(&dir.join("nested"), "");
    put(&dir.join("nested/n.sysml"));
    let mut c = Client::start(&dir);
    let t = c.tree();
    assert!(has(&t, &furi(&dir.join("a.sysml"))));
    assert!(has(&t, &furi(&dir.join("nested/n.sysml"))));
    c.stop();
}

#[test]
fn path_dependency_files_are_loaded() {
    let dir = tmp("mf-dep");
    manifest(
        &dir.join("app"),
        "[dependencies]\nlib = { path = \"../lib\" }\n",
    );
    put(&dir.join("app/a.sysml"));
    std::fs::create_dir_all(dir.join("lib")).unwrap();
    std::fs::write(
        dir.join("lib/sysml.toml"),
        "[project]\nname = \"lib\"\nversion = \"1.0.0\"\n",
    )
    .unwrap();
    put(&dir.join("lib/l.sysml"));
    let mut c = Client::start(&dir.join("app"));
    assert!(has(&c.tree(), &furi(&dir.join("lib/l.sysml"))));
    c.stop();
}

#[test]
fn manifest_change_reloads_scope_and_publishes_diagnostics() {
    let dir = tmp("mf-reload");
    manifest(&dir, "[dependencies]\nghost = \"1\"\n");
    put(&dir.join("a.sysml"));
    put(&dir.join("b/c.sysml"));
    let (ua, uc, um) = (
        furi(&dir.join("a.sysml")),
        furi(&dir.join("b/c.sysml")),
        furi(&dir.join("sysml.toml")),
    );
    let mut c = Client::start(&dir);
    assert_eq!(codes(&c.diags(&um)), ["dependency-unresolved"]);
    assert!(has(&c.tree(), &uc));
    manifest(&dir, "[scope]\nexclude = [\"b\"]\n");
    watched(&c, &um, 2);
    assert!(c.diags(&um).is_empty());
    c.until("c.sysml leaves the scope", |t, _| {
        !has(t, &uc) && has(t, &ua)
    });
    manifest(&dir, "");
    watched(&c, &um, 2);
    c.until("c.sysml re-enters the scope", |t, _| has(t, &uc));
    c.stop();
}

#[test]
fn lock_stale_is_published_on_the_manifest_and_clears_when_relocked() {
    let dir = tmp("mf-lock");
    manifest(
        &dir.join("app"),
        "[dependencies]\nlib = { path = \"../lib\" }\n",
    );
    put(&dir.join("app/a.sysml"));
    std::fs::create_dir_all(dir.join("lib")).unwrap();
    std::fs::write(
        dir.join("lib/sysml.toml"),
        "[project]\nname = \"lib\"\nversion = \"1.0.0\"\n",
    )
    .unwrap();
    put(&dir.join("lib/l.sysml"));
    let um = furi(&dir.join("app/sysml.toml"));
    let c = Client::start(&dir.join("app"));
    // No lock yet: a warning, not an error.
    let d = c.diags(&um);
    assert_eq!(codes(&d), ["lock-stale"]);
    assert_eq!(d[0]["severity"], 2);
    // Write the lock: the warning goes.
    let m = sysml_core::project::load_project(&dir.join("app"))
        .unwrap()
        .manifest
        .unwrap();
    let res = sysml_core::resolver::resolve_dependencies(&dir.join("app"), &m, &[]);
    let lock = sysml_core::lock::lock_from_resolution(&res);
    sysml_core::lock::write_lock(&dir.join("app"), &lock).unwrap();
    watched(&c, &furi(&dir.join("app/sysml.lock")), 1);
    assert!(c.diags(&um).is_empty());
    // A dependency file changes: the hash differs.
    std::fs::write(dir.join("lib/l.sysml"), "package L { part x; }").unwrap();
    watched(&c, &um, 2);
    assert_eq!(codes(&c.diags(&um)), ["lock-stale"]);
    c.stop();
}

#[test]
fn dependency_file_change_recomputes_lock_stale() {
    let dir = tmp("mf-lock-dep");
    manifest(
        &dir.join("app"),
        "[dependencies]\nlib = { path = \"../lib\" }\n",
    );
    put(&dir.join("app/a.sysml"));
    std::fs::create_dir_all(dir.join("lib")).unwrap();
    std::fs::write(
        dir.join("lib/sysml.toml"),
        "[project]\nname = \"lib\"\nversion = \"1.0.0\"\n",
    )
    .unwrap();
    put(&dir.join("lib/l.sysml"));
    let um = furi(&dir.join("app/sysml.toml"));
    let c = Client::start(&dir.join("app"));
    assert_eq!(codes(&c.diags(&um)), ["lock-stale"]);
    let m = sysml_core::project::load_project(&dir.join("app"))
        .unwrap()
        .manifest
        .unwrap();
    let res = sysml_core::resolver::resolve_dependencies(&dir.join("app"), &m, &[]);
    sysml_core::lock::write_lock(
        &dir.join("app"),
        &sysml_core::lock::lock_from_resolution(&res),
    )
    .unwrap();
    watched(&c, &furi(&dir.join("app/sysml.lock")), 1);
    assert!(c.diags(&um).is_empty());
    // Only the dependency's file changes: no manifest event.
    std::fs::write(dir.join("lib/l.sysml"), "package L { part x; }").unwrap();
    watched(&c, &furi(&dir.join("lib/l.sysml")), 2);
    assert_eq!(codes(&c.diags(&um)), ["lock-stale"]);
    c.stop();
}

#[test]
fn bundled_project_text_comes_from_the_extension_folder() {
    let dir = tmp("mf-bundled");
    manifest(&dir.join("app"), "[dependencies]\ndodaf = \"2\"\n");
    put(&dir.join("app/a.sysml"));
    put(&dir.join("res/dodaf/D.sysml"));
    let mut c = Client::start_with(
        &dir.join("app"),
        json!({"bundledLibraries": {"dodaf": dir.join("res/dodaf").to_string_lossy()}}),
    );
    assert!(has(&c.tree(), &furi(&dir.join("res/dodaf/D.sysml"))));
    let r = c.request("sysml/projects", json!({}));
    assert_eq!(r["projects"][0]["dependencies"][0]["name"], "dodaf");
    assert_eq!(r["projects"][0]["dependencies"][0]["source"], "bundled");
    assert!(r["projects"][0]["dependencies"][0]["root"]
        .as_str()
        .unwrap()
        .ends_with("dodaf"));
    c.stop();
    // Without the option the bundled text is not a file of the tree.
    let mut c = Client::start(&dir.join("app"));
    assert!(!has(&c.tree(), &furi(&dir.join("res/dodaf/D.sysml"))));
    c.stop();
}

/// #813: without `bundledLibraries` a reference to a bundled project resolves in diagnostics and hover.
#[test]
fn bundled_project_resolves_without_a_client_folder() {
    let dir = tmp("mf-bundled-mem");
    manifest(&dir, "[dependencies]\ndodaf = \"*\"\n");
    let text = "package Arch {\n  private import DoDAF::*;\n  #Capability part def Respond;\n  part def Other :> Nope;\n}\n";
    std::fs::write(dir.join("m.sysml"), text).unwrap();
    let mut c = Client::start(&dir);
    let uri = furi(&dir.join("m.sysml"));
    c.open(&uri, text);
    let d = c.diags(&uri);
    let msgs: Vec<String> = d.iter().map(|x| x["message"].to_string()).collect();
    assert!(msgs.iter().any(|m| m.contains("Nope")), "{msgs:?}");
    assert!(
        !msgs
            .iter()
            .any(|m| m.contains("Capability") || m.contains("DoDAF")),
        "{msgs:?}"
    );
    let h = c.request(
        "textDocument/hover",
        json!({"textDocument": {"uri": uri}, "position": pos_of(text, "DoDAF::*")}),
    );
    assert!(
        h["contents"]["value"]
            .as_str()
            .unwrap_or("")
            .contains("DoDAF"),
        "{h}"
    );
    // Never listed, opened, renamed or announced as a file of the workspace.
    let at = |needle: &str| json!({"textDocument": {"uri": uri}, "position": pos_of(text, needle)});
    assert!(c
        .try_request("textDocument/prepareRename", at("Capability"))
        .is_err());
    let mut p = at("Capability");
    p["newName"] = json!("Ability");
    assert!(c.try_request("textDocument/rename", p).is_err());
    assert!(c
        .request("textDocument/definition", at("Capability"))
        .is_null());
    for (m, p) in [
        ("model/documents", json!({})),
        ("model/validate", json!({})),
        ("workspace/symbol", json!({"query": "Capability"})),
    ] {
        let r = c.request(m, p);
        let files = r["documents"]
            .as_array()
            .or(r["files"].as_array())
            .or(r.as_array());
        assert!(
            files.is_some_and(|f| !f.iter().any(|d| {
                let u = d["uri"].as_str().or(d["location"]["uri"].as_str());
                u.is_none_or(|u| u.contains("sysml-dependency"))
            })),
            "{m}: {r}"
        );
    }
    // Not a file of the tree, and no sidecar entry for it.
    assert!(!c.tree().iter().any(|(u, _)| u.contains("sysml-dependency")));
    c.stop();
    assert!(!std::fs::read_to_string(dir.join(".sysml/ids.json"))
        .unwrap_or_default()
        .contains("DoDAF"));
}

/// #728: a folder opened above a project (no manifest of its own) still loads that project's dependencies.
#[test]
fn nested_project_dependencies_load_when_a_parent_folder_is_opened() {
    let dir = tmp("mf-nested-dep");
    manifest(&dir.join("sub/app"), "[dependencies]\ndodaf = \"2\"\n");
    put(&dir.join("sub/app/a.sysml"));
    put(&dir.join("res/dodaf/D.sysml"));
    let mut c = Client::start_with(
        &dir,
        json!({"bundledLibraries": {"dodaf": dir.join("res/dodaf").to_string_lossy()}}),
    );
    assert!(has(&c.tree(), &furi(&dir.join("res/dodaf/D.sysml"))));
    let r = c.request("sysml/projects", json!({}));
    assert_eq!(r["projects"][0]["dependencies"][0]["name"], "dodaf", "{r}");
    c.stop();
}

/// #728: two sibling projects sharing a path dependency, one with a project inside it: each file is loaded once.
#[test]
fn sibling_projects_share_a_dependency_without_duplicates() {
    let dir = tmp("mf-siblings");
    for app in ["one", "two"] {
        manifest(
            &dir.join(app),
            "[dependencies]\nlib = { path = \"../lib\" }\n",
        );
        put(&dir.join(format!("{app}/a.sysml")));
    }
    manifest(&dir.join("one/inner"), "");
    put(&dir.join("one/inner/n.sysml"));
    std::fs::create_dir_all(dir.join("lib")).unwrap();
    std::fs::write(
        dir.join("lib/sysml.toml"),
        "[project]\nname = \"lib\"\nversion = \"1.0.0\"\n",
    )
    .unwrap();
    put(&dir.join("lib/l.sysml"));
    let mut c = Client::start(&dir);
    let t = c.tree();
    for f in ["one/a.sysml", "two/a.sysml", "lib/l.sysml"] {
        let u = furi(&dir.join(f));
        assert_eq!(t.iter().filter(|(x, _)| *x == u).count(), 1, "{f}: {t:?}");
    }
    let r = c.request("sysml/projects", json!({}));
    let roots: Vec<String> = r["projects"]
        .as_array()
        .unwrap()
        .iter()
        .map(|p| p["root"].to_string())
        .collect();
    let mut uniq = roots.clone();
    uniq.sort();
    uniq.dedup();
    assert_eq!(roots.len(), uniq.len(), "{r}");
    c.stop();
}

#[test]
fn kerml_files_stay_in_the_default_scope() {
    let dir = tmp("mf-kerml");
    manifest(&dir, "");
    put(&dir.join("a.sysml"));
    put(&dir.join("k.kerml"));
    let mut c = Client::start(&dir);
    let t = c.tree();
    assert!(has(&t, &furi(&dir.join("k.kerml"))), "{t:?}");
    c.stop();
}

/// `git checkout -- file` writes a temporary file and renames it over the closed file (#754): the model follows.
#[test]
fn closed_file_replaced_by_rename_is_reloaded() {
    let dir = tmp("wf-checkout");
    let f = dir.join("m.sysml");
    std::fs::write(&f, GOOD).unwrap();
    let u = furi(&f);
    let c = Client::start(&dir);
    std::thread::sleep(Duration::from_millis(300));
    let tmpf = dir.join("m.sysml.tmp-checkout");
    std::fs::write(&tmpf, BAD).unwrap();
    std::fs::rename(&tmpf, &f).unwrap();
    c.diags_with_codes(&u, &["unresolved-name"]);
    c.stop();
}

/// A folder deleted and re-created with the same files at once, then the client's late delete notices of the folder and
/// of its file (#635): the re-created file stays in the model.
#[test]
fn quick_folder_delete_and_recreate_keeps_the_files() {
    let dir = tmp("wf-quick");
    std::fs::create_dir_all(dir.join("sub")).unwrap();
    let f = dir.join("sub/n.sysml");
    std::fs::write(&f, GOOD).unwrap();
    let u = furi(&f);
    let mut c = Client::start(&dir);
    assert!(has(&c.tree(), &u));
    std::thread::sleep(Duration::from_millis(300));
    std::fs::remove_dir_all(dir.join("sub")).unwrap();
    std::fs::create_dir_all(dir.join("sub")).unwrap();
    std::fs::write(&f, GOOD).unwrap();
    std::thread::sleep(Duration::from_millis(1000));
    watched(&c, &furi(&dir.join("sub")), 3);
    watched(&c, &u, 3);
    std::thread::sleep(Duration::from_millis(500));
    assert!(
        has(&c.tree(), &u),
        "the late delete notices dropped the re-created file"
    );
    c.stop();
}

/// `git checkout -- file` on a closed file unlinks it and writes a new one at the same path (#754): the model follows,
/// from the server's own watcher alone (no client notice).
#[test]
fn closed_file_unlinked_and_rewritten_is_reloaded() {
    let dir = tmp("wf-unlink");
    let f = dir.join("m.sysml");
    std::fs::write(&f, GOOD).unwrap();
    let u = furi(&f);
    let c = Client::start(&dir);
    std::thread::sleep(Duration::from_millis(300));
    std::fs::remove_file(&f).unwrap();
    std::fs::write(&f, BAD).unwrap();
    c.diags_with_codes(&u, &["unresolved-name"]);
    c.stop();
}

#[test]
fn inlay_hints_for_a_range_and_settings() {
    let a = "package P {\n  part def Engine;\n  part def Car { part engine : Engine; }\n  part car : Car {\n    part :>> engine;\n  }\n}\n";
    let (mut c, ua, _) = nav_setup("inlay", a, B);
    let all = c.request(
        "textDocument/inlayHint",
        json!({"textDocument": {"uri": ua}, "range": {"start": {"line": 0, "character": 0}, "end": {"line": 7, "character": 0}}}),
    );
    let labels: Vec<String> = all
        .as_array()
        .unwrap()
        .iter()
        .map(|h| h["label"].as_str().unwrap().to_string())
        .collect();
    assert!(labels.contains(&": Engine".to_string()), "{labels:?}");
    assert!(labels.contains(&":> Parts::Part".to_string()), "{labels:?}");
    // Only the last body line.
    let part = c.request(
        "textDocument/inlayHint",
        json!({"textDocument": {"uri": ua}, "range": {"start": {"line": 4, "character": 0}, "end": {"line": 5, "character": 0}}}),
    );
    let arr = part.as_array().unwrap();
    assert_eq!(arr.len(), 1, "{part}");
    assert_eq!(arr[0]["position"]["line"], 4);
}

#[test]
fn inlay_hint_kinds_can_be_switched_off() {
    let a = "package P {\n  part def Engine;\n}\n";
    let dir = tmp("inlay-off");
    std::fs::write(dir.join("a.sysml"), a).unwrap();
    let mut c = Client::start_with(
        &dir,
        json!({"inlayHints": {"implicitSpecializations": false}}),
    );
    let h = c.request(
        "textDocument/inlayHint",
        json!({"textDocument": {"uri": furi(&dir.join("a.sysml"))}, "range": {"start": {"line": 0, "character": 0}, "end": {"line": 3, "character": 0}}}),
    );
    assert!(h.as_array().unwrap().is_empty(), "{h}");
}

#[test]
fn semantic_tokens_full_and_range() {
    let a = "package P {\n  part def Engine;\n  part e : Engine;\n}\n";
    let (mut c, ua, _) = nav_setup("sem", a, B);
    let init = c.request(
        "textDocument/semanticTokens/full",
        json!({"textDocument": {"uri": ua}}),
    );
    let d: Vec<u64> = init["data"]
        .as_array()
        .unwrap()
        .iter()
        .map(|v| v.as_u64().unwrap())
        .collect();
    // package P (namespace, declaration), Engine (type, declaration+definition),
    // e (property, declaration), Engine (type, none).
    assert_eq!(
        d,
        vec![
            0, 8, 1, 0, 1, //
            1, 11, 6, 1, 3, //
            1, 7, 1, 4, 1, //
            0, 4, 6, 1, 0,
        ]
    );
    let r = c.request(
        "textDocument/semanticTokens/range",
        json!({"textDocument": {"uri": ua}, "range": {"start": {"line": 2, "character": 0}, "end": {"line": 3, "character": 0}}}),
    );
    assert_eq!(r["data"].as_array().unwrap().len(), 10);
}

#[test]
fn unresolved_metadata_tag_is_a_warning_like_in_check() {
    let dir = tmp("tag");
    let file = dir.join("a.sysml");
    let src = "package P {\n  metadata def Known;\n  #Known part def A;\n  #Nope part def B;\n  part def C { @Missing; }\n}\n";
    std::fs::write(&file, src).unwrap();
    let uri = furi(&file);
    let c = Client::start(&dir);
    c.open(&uri, src);
    let d = c.diags(&uri);
    assert_eq!(codes(&d), ["unresolved-name", "unresolved-name"]);
    assert!(d.iter().all(|x| x["severity"] == 2), "{d:?}");
    let msgs: Vec<&str> = d.iter().map(|x| x["message"].as_str().unwrap()).collect();
    assert!(
        msgs[0].contains("'Nope'") && msgs[1].contains("'Missing'"),
        "{msgs:?}"
    );
}

// ---- one model per project (add-project-servers, D242 to D246) ----

fn named_manifest(dir: &std::path::Path, name: &str, body: &str) {
    std::fs::create_dir_all(dir).unwrap();
    std::fs::write(
        dir.join("sysml.toml"),
        format!("[project]\nname = \"{name}\"\nversion = \"0.1.0\"\n{body}"),
    )
    .unwrap();
}

fn write(p: &std::path::Path, text: &str) {
    std::fs::create_dir_all(p.parent().unwrap()).unwrap();
    std::fs::write(p, text).unwrap();
}

#[test]
fn equal_package_names_stay_in_their_projects() {
    let dir = tmp("pm-equal");
    let (a, b) = (dir.join("a"), dir.join("b"));
    named_manifest(&a, "pa", "");
    named_manifest(&b, "pb", "");
    write(&a.join("a.sysml"), "package Vehicle { part def Car; }");
    write(
        &b.join("b.sysml"),
        "package Vehicle { part def Truck; part def Van :> Truck; }",
    );
    let mut c = Client::start_folders(&[&a, &b], json!({"projects": true}));
    let kids = |c: &mut Client, project: &std::path::Path| {
        let root = c.request("model/tree", json!({"project": project.to_string_lossy()}));
        let nodes = root["nodes"].as_array().unwrap().clone();
        assert_eq!(nodes.len(), 1, "one Vehicle per project");
        let k = c.request(
            "model/tree",
            json!({"project": project.to_string_lossy(), "parent": nodes[0]["id"]}),
        );
        k["nodes"]
            .as_array()
            .unwrap()
            .iter()
            .map(|n| n["label"].as_str().unwrap().to_string())
            .collect::<Vec<_>>()
    };
    assert_eq!(kids(&mut c, &a), ["Car"]);
    assert_eq!(kids(&mut c, &b), ["Truck", "Van"]);
    // Names resolve in the project of the file: a rename in b changes no file of a.
    let ub = furi(&b.join("b.sysml"));
    let ua = furi(&a.join("a.sysml"));
    let r = c.request(
        "textDocument/rename",
        json!({"textDocument": {"uri": ub}, "position": {"line": 0, "character": 30}, "newName": "Lorry"}),
    );
    let changes = r["changes"].as_object().unwrap();
    assert!(changes.contains_key(&ub), "{r}");
    assert!(!changes.contains_key(&ua), "{r}");
    c.stop();
}

#[test]
fn projects_reply_lists_the_models_only_when_divided() {
    let dir = tmp("pm-models");
    let (a, b) = (dir.join("a"), dir.join("b"));
    named_manifest(&a, "pa", "");
    named_manifest(&b, "pb", "");
    write(&a.join("a.sysml"), "package A;");
    write(&b.join("b.sysml"), "package B;");
    let mut c = Client::start_folders(&[&a, &b], json!({"projects": true}));
    let r = c.request("sysml/projects", json!({}));
    let names: Vec<&str> = r["models"]
        .as_array()
        .unwrap()
        .iter()
        .map(|m| m["name"].as_str().unwrap())
        .collect();
    assert_eq!(names, ["pa", "pb"], "{r}");
    c.stop();
    let mut c = Client::start_folders(&[&a, &b], json!({}));
    let r = c.request("sysml/projects", json!({}));
    assert!(r.get("models").is_none(), "{r}");
    c.stop();
}

#[test]
fn nested_project_belongs_to_itself_and_the_rest_is_shared() {
    let dir = tmp("pm-nested");
    write(&dir.join("top.sysml"), "package Top;");
    named_manifest(&dir.join("proj"), "inner", "");
    write(&dir.join("proj/inner.sysml"), "package Inner;");
    let mut c = Client::start_folders(&[&dir], json!({"projects": true}));
    let (top, inner) = (
        furi(&dir.join("top.sysml")),
        furi(&dir.join("proj/inner.sysml")),
    );
    let proj = dir.join("proj").to_string_lossy().to_string();
    let missing = |c: &mut Client, params: Value| -> Vec<String> {
        c.request("model/documents", params)["missing"]
            .as_array()
            .unwrap()
            .iter()
            .map(|v| v.as_str().unwrap().to_string())
            .collect()
    };
    assert!(missing(&mut c, json!({"project": proj, "uris": [inner]})).is_empty());
    let gone = missing(&mut c, json!({"project": proj, "uris": [top]}));
    assert_eq!(gone, std::slice::from_ref(&top));
    // The file that names no project is found through its own file.
    assert!(missing(&mut c, json!({"uris": [top]})).is_empty());
    c.stop();
}

#[test]
fn folders_without_a_manifest_share_one_model() {
    let dir = tmp("pm-plain");
    let (p, x, y) = (dir.join("p"), dir.join("x"), dir.join("y"));
    named_manifest(&p, "proj", "");
    write(&p.join("p.sysml"), "package Vehicle;");
    write(&x.join("x.sysml"), "package A { part def Thing; }");
    write(
        &y.join("y.sysml"),
        "package B { part def Other :> A::Thing; }",
    );
    let mut c = Client::start_folders(&[&p, &x, &y], json!({"projects": true}));
    let uy = furi(&y.join("y.sysml"));
    let ux = furi(&x.join("x.sysml"));
    let d = c.request(
        "textDocument/definition",
        json!({"textDocument": {"uri": uy}, "position": {"line": 0, "character": 35}}),
    );
    assert_eq!(d["uri"], ux, "{d}");
    c.stop();
}

#[test]
fn a_file_from_elsewhere_changes_no_project() {
    let dir = tmp("pm-outside");
    let (a, elsewhere) = (dir.join("a"), dir.join("elsewhere"));
    named_manifest(&a, "pa", "");
    write(&a.join("a.sysml"), "package Vehicle { part def Car; }");
    write(
        &elsewhere.join("x.sysml"),
        "package Vehicle { part def Intruder; }",
    );
    let mut c = Client::start_folders(&[&a], json!({"projects": true}));
    let ux = furi(&elsewhere.join("x.sysml"));
    c.open(&ux, "package Vehicle { part def Intruder; }");
    let ua = furi(&a.join("a.sysml"));
    c.open(&ua, "package Vehicle { part def Car; }");
    assert!(c.diags(&ua).is_empty());
    let root = c.request("model/tree", json!({"project": a.to_string_lossy()}));
    let nodes = root["nodes"].as_array().unwrap();
    assert_eq!(nodes.len(), 1);
    let k = c.request(
        "model/tree",
        json!({"project": a.to_string_lossy(), "parent": nodes[0]["id"]}),
    );
    assert_eq!(k["nodes"].as_array().unwrap().len(), 1);
    c.stop();
}

#[test]
fn dependency_edited_in_a_buffer_reaches_the_dependent() {
    let dir = tmp("pm-dep");
    let (lib, app) = (dir.join("lib"), dir.join("app"));
    named_manifest(&lib, "lib", "");
    write(&lib.join("l.sysml"), "package Lib { part def Thing; }");
    named_manifest(&app, "app", "[dependencies]\nlib = { path = \"../lib\" }\n");
    write(&app.join("a.sysml"), "package App { part t : Lib::Thing; }");
    let c = Client::start_folders(&[&lib, &app], json!({"projects": true}));
    let (ul, ua) = (furi(&lib.join("l.sysml")), furi(&app.join("a.sysml")));
    c.open(&ua, "package App { part t : Lib::Thing; }");
    assert!(c.diags(&ua).is_empty());
    // The declaration is deleted in the editor; no restart, no save.
    c.open(&ul, "package Lib { part def Thing; }");
    c.change(&ul, "package Lib { }");
    let d = loop {
        let d = c.diags(&ua);
        if !d.is_empty() {
            break d;
        }
    };
    assert!(!d.is_empty());
    // Problems of the library file are shown once, and from its own project.
    c.change(&ul, "package Lib { part def Thing; }");
    assert!(c.diags(&ua).is_empty());
    c.stop();
}

#[test]
fn one_project_with_the_option_is_one_model() {
    let dir = tmp("pm-one");
    named_manifest(&dir, "solo", "");
    write(&dir.join("a.sysml"), "package A;");
    write(&dir.join("sub/b.sysml"), "package B;");
    let mut c = Client::start_folders(&[&dir], json!({"projects": true}));
    let t = c.tree();
    assert!(has(&t, &furi(&dir.join("a.sysml"))));
    assert!(has(&t, &furi(&dir.join("sub/b.sysml"))));
    c.stop();
}

// ---- ID files per project and the migration of a shared one (add-project-servers, group 3) ----

fn ids_of(root: &std::path::Path) -> sysml_core::ids::Sidecar {
    sysml_core::ids::Sidecar::load(&sysml_core::ids::Sidecar::path_for(root), root)
        .unwrap()
        .0
}

fn tree_ids(c: &mut Client, project: Option<&std::path::Path>) -> Vec<(String, String)> {
    let params = match project {
        Some(p) => json!({"project": p.to_string_lossy()}),
        None => json!({}),
    };
    let r = c.request("model/tree", params);
    r["nodes"]
        .as_array()
        .unwrap()
        .iter()
        .map(|n| {
            (
                n["label"].as_str().unwrap().to_string(),
                n["id"].as_str().unwrap().to_string(),
            )
        })
        .collect()
}

/// Two projects whose IDs the old server kept in one file at the first root.
fn shared_ids_workspace(
    tag: &str,
) -> (
    std::path::PathBuf,
    std::path::PathBuf,
    Vec<(String, String)>,
) {
    let dir = tmp(tag);
    let (a, b) = (dir.join("a"), dir.join("b"));
    named_manifest(&a, "pa", "");
    named_manifest(&b, "pb", "");
    write(&a.join("a.sysml"), "package Va { part def Car; }");
    write(&b.join("b.sysml"), "package Vb { part def Truck; }");
    // the old way: one model, one ID file at the first root
    let mut c = Client::start_folders(&[&a, &b], Value::Null);
    let before = tree_ids(&mut c, None);
    assert_eq!(before.len(), 2);
    c.stop();
    let old = ids_of(&a);
    assert!(
        old.elements.values().any(|e| e.file.starts_with("file:")),
        "{old:?}"
    );
    assert!(!b.join(".sysml/ids.json").exists());
    (a, b, before)
}

#[test]
fn a_shared_id_file_is_divided_with_the_ids_kept() {
    let (a, b, before) = shared_ids_workspace("ids-divide");
    let old = ids_of(&a);
    let mut c = Client::start_folders(&[&a, &b], json!({"projects": true}));
    assert_eq!(tree_ids(&mut c, Some(&a)), [before[0].clone()]);
    assert_eq!(tree_ids(&mut c, Some(&b)), [before[1].clone()]);
    c.stop();
    let (ia, ib) = (ids_of(&a), ids_of(&b));
    assert!(ia
        .elements
        .values()
        .all(|e| !e.file.starts_with("file:") && !e.file.contains("b.sysml")));
    assert!(ib.elements.values().all(|e| e.file == "b.sysml"), "{ib:?}");
    assert!(ib.tombstones.is_empty(), "{ib:?}");
    for (id, e) in &old.elements {
        let there = if e.file.contains("b.sysml") { &ib } else { &ia };
        assert!(there.elements.contains_key(id), "{id} lost");
    }
    assert!(a.join(".sysml/ids.json.bak").exists());
}

#[test]
fn a_second_start_changes_no_id_file() {
    let (a, b, _) = shared_ids_workspace("ids-twice");
    Client::start_folders(&[&a, &b], json!({"projects": true})).stop();
    let (ta, tb) = (ids_of(&a), ids_of(&b));
    let (ma, mb) = (
        std::fs::read_to_string(a.join(".sysml/ids.json")).unwrap(),
        std::fs::read_to_string(b.join(".sysml/ids.json")).unwrap(),
    );
    Client::start_folders(&[&a, &b], json!({"projects": true})).stop();
    assert_eq!((ids_of(&a), ids_of(&b)), (ta, tb));
    assert_eq!(
        std::fs::read_to_string(a.join(".sysml/ids.json")).unwrap(),
        ma
    );
    assert_eq!(
        std::fs::read_to_string(b.join(".sysml/ids.json")).unwrap(),
        mb
    );
}

#[test]
fn the_projects_own_id_file_wins_over_the_shared_one() {
    let (a, b, before) = shared_ids_workspace("ids-own");
    // b already has its own ID file, with other IDs for the same file
    let mut own = ids_of(&a);
    own.elements.retain(|_, e| e.file.starts_with("file:"));
    let elements: std::collections::BTreeMap<_, _> = own
        .elements
        .into_iter()
        .map(|(k, mut e)| {
            e.file = "b.sysml".into();
            let last = if k.ends_with('z') { 'y' } else { 'z' };
            (format!("{}{last}", &k[..k.len() - 1]), e)
        })
        .collect();
    let own = sysml_core::ids::Sidecar {
        elements,
        tombstones: Default::default(),
    };
    own.save(&b.join(".sysml/ids.json")).unwrap();
    let mut c = Client::start_folders(&[&a, &b], json!({"projects": true}));
    let got = tree_ids(&mut c, Some(&b));
    assert_ne!(got[0].1, before[1].1);
    assert!(own.elements.contains_key(&got[0].1), "{got:?}");
    c.stop();
    assert_eq!(
        ids_of(&b).elements.keys().collect::<Vec<_>>(),
        own.elements.keys().collect::<Vec<_>>(),
        "own {own:?}\nnow {:?}\nold {before:?}",
        ids_of(&b)
    );
}

#[test]
fn an_unwritable_target_keeps_the_entries_in_the_old_file() {
    let (a, b, _) = shared_ids_workspace("ids-ro");
    let old = ids_of(&a);
    std::fs::write(b.join(".sysml"), "a file where the folder should be").unwrap();
    let mut c = Client::start_folders(&[&a, &b], json!({"projects": true}));
    c.request("model/tree", json!({"project": b.to_string_lossy()}));
    c.stop();
    for (id, e) in &old.elements {
        assert_eq!(ids_of(&a).elements.get(id), Some(e), "{id}");
    }
}

#[test]
fn entries_of_a_folder_that_is_not_open_stay_unchanged() {
    let (a, b, _) = shared_ids_workspace("ids-closed");
    let mut old = ids_of(&a);
    let closed = sysml_core::ids::Entry {
        file: "file:///not-open/z.sysml".into(),
        path: vec!["Z".into()],
        kind: "package".into(),
        ordinal: 0,
        content_hash: "h".into(),
        place: Default::default(),
    };
    old.elements.insert("e_zzzzzzzzzzzz".into(), closed.clone());
    old.save(&a.join(".sysml/ids.json")).unwrap();
    Client::start_folders(&[&a, &b], json!({"projects": true})).stop();
    let after = ids_of(&a);
    assert_eq!(after.elements.get("e_zzzzzzzzzzzz"), Some(&closed));
    assert!(after.tombstones.is_empty());
}

#[test]
fn a_change_in_one_project_writes_only_its_id_file() {
    let (a, b, _) = shared_ids_workspace("ids-one");
    Client::start_folders(&[&a, &b], json!({"projects": true})).stop();
    let before = std::fs::read_to_string(a.join(".sysml/ids.json")).unwrap();
    let mut c = Client::start_folders(&[&a, &b], json!({"projects": true}));
    let ub = furi(&b.join("b.sysml"));
    c.open(&ub, "package Vb { part def Truck; part def Van; }");
    c.request("model/tree", json!({"project": b.to_string_lossy()}));
    c.stop();
    assert_eq!(
        std::fs::read_to_string(a.join(".sysml/ids.json")).unwrap(),
        before
    );
    assert!(ids_of(&b)
        .elements
        .values()
        .any(|e| e.path.last().map(String::as_str) == Some("Van")));
}

#[test]
fn a_manifest_change_reaches_a_dependent_of_an_open_project() {
    let dir = tmp("pm-manifest");
    let (lib, app) = (dir.join("lib"), dir.join("app"));
    named_manifest(&lib, "lib", "");
    write(&lib.join("l.sysml"), "package Lib { }");
    named_manifest(&app, "app", "");
    let text = "package App { part t : Lib::Thing; }";
    write(&app.join("a.sysml"), text);
    let c = Client::start_folders(&[&lib, &app], json!({"projects": true}));
    let (ul, ua) = (furi(&lib.join("l.sysml")), furi(&app.join("a.sysml")));
    c.open(&ua, text);
    assert_eq!(codes(&c.diags(&ua)), ["unresolved-name"]);
    // The dependent gets the text of the open buffer, not the file on disk.
    c.open(&ul, "package Lib { part def Thing; }");
    let toml = json!({"changes": [{"uri": furi(&app.join("sysml.toml")), "type": 2}]});
    named_manifest(&app, "app", "[dependencies]\nlib = { path = \"../lib\" }\n");
    c.notify("workspace/didChangeWatchedFiles", toml.clone());
    assert!(c.diags(&ua).is_empty());
    named_manifest(&app, "app", "");
    c.notify("workspace/didChangeWatchedFiles", toml);
    assert_eq!(codes(&c.diags(&ua)), ["unresolved-name"]);
    c.stop();
}

#[test]
fn a_project_inside_a_dependency_does_not_join_the_dependent() {
    let dir = tmp("pm-in-dep");
    let (lib, sub, app) = (dir.join("lib"), dir.join("lib/sub"), dir.join("app"));
    named_manifest(&lib, "lib", "");
    write(&lib.join("l.sysml"), "package Lib;");
    named_manifest(&sub, "sub", "");
    write(&sub.join("s.sysml"), "package Sub { part def Thing; }");
    named_manifest(&app, "app", "[dependencies]\nlib = { path = \"../lib\" }\n");
    write(&app.join("a.sysml"), "package App;");
    let mut c = Client::start_folders(&[&app, &lib, &sub], json!({"projects": true}));
    let us = furi(&sub.join("s.sysml"));
    c.open(&us, "package Sub { part def Thing; }");
    c.change(&us, "package Sub { part def Other; }");
    for (project, missing) in [(&app, 1), (&lib, 1), (&sub, 0)] {
        let r = c.request(
            "model/documents",
            json!({"project": project.to_string_lossy(), "uris": [us]}),
        );
        assert_eq!(r["missing"].as_array().unwrap().len(), missing, "{r}");
    }
    c.stop();
}

#[test]
fn a_write_that_names_no_project_is_refused() {
    let dir = tmp("pm-refuse");
    let (a, b) = (dir.join("a"), dir.join("b"));
    for (d, n) in [(&a, "pa"), (&b, "pb")] {
        named_manifest(d, n, "");
        write(&d.join("m.sysml"), "package Vehicle { part def Car; }");
    }
    let mut c = Client::start_folders(&[&a, &b], json!({"projects": true}));
    let args = json!({"element": "Vehicle::Car", "newName": "Van"});
    let call = |extra: Value| {
        let mut p = json!({"name": "sysml_rename_element", "arguments": args, "trusted": true});
        for (k, v) in extra.as_object().unwrap() {
            p[k] = v.clone();
        }
        p
    };
    // No project, an unknown one, and a file that both projects have.
    for extra in [
        json!({}),
        json!({"project": "nobody"}),
        json!({"file": "m.sysml"}),
    ] {
        let e = c.try_request("sysml/tool", call(extra)).unwrap_err();
        assert!(e.to_string().contains("project-ambiguous"), "{e}");
    }
    let plan = json!({"intent": {"op": "rename", "id": "Vehicle::Car", "newName": "Van"}});
    let e = c.try_request("model/plan", plan).unwrap_err();
    assert!(e.to_string().contains("project-ambiguous"), "{e}");
    let r = c.request("sysml/tool", call(json!({"project": "pb"})));
    assert_eq!(
        r["plan"]["edits"][0]["uri"],
        furi(&b.join("m.sysml")),
        "{r}"
    );
    c.stop();
}

#[test]
fn ids_are_written_to_the_project_of_the_file_only() {
    let dir = tmp("pm-ids");
    let (lib, app) = (dir.join("lib"), dir.join("app"));
    named_manifest(&lib, "lib", "");
    write(&lib.join("m.sysml"), "package Lib { part def Thing; }");
    named_manifest(&app, "app", "[dependencies]\nlib = { path = \"../lib\" }\n");
    write(&app.join("m.sysml"), "package App { part t : Lib::Thing; }");
    write(&dir.join("plain.sysml"), "package Plain;");
    let c = Client::start_folders(&[&dir], json!({"projects": true}));
    c.stop();
    let ids = |d: &std::path::Path| std::fs::read_to_string(d.join(".sysml/ids.json")).unwrap();
    let (l, a, p) = (ids(&lib), ids(&app), ids(&dir));
    assert!(l.contains("Thing") && !l.contains("App"), "{l}");
    assert!(a.contains("App") && !a.contains("Thing"), "{a}");
    assert!(p.contains("Plain") && !p.contains("m.sysml"), "{p}");
}

/// Every notification up to the answer of a request, in order.
fn transcript(c: &mut Client, method: &str, params: Value) -> Vec<Value> {
    let id = c.next;
    c.next += 1;
    c.conn
        .sender
        .send(Message::Request(Request::new(
            id.into(),
            method.into(),
            params,
        )))
        .unwrap();
    let mut out = Vec::new();
    loop {
        match c
            .conn
            .receiver
            .recv_timeout(Duration::from_secs(20))
            .unwrap()
        {
            Message::Response(r) => {
                out.push(r.response_result.unwrap_or_else(|e| json!(e.message)));
                return out;
            }
            Message::Notification(n) => out.push(json!([n.method, n.params])),
            Message::Request(_) => {}
        }
    }
}

#[test]
fn one_project_answers_the_same_with_and_without_the_option() {
    let dir = tmp("pm-same");
    let run = |on: bool| -> Vec<Value> {
        let _ = std::fs::remove_dir_all(&dir);
        named_manifest(&dir, "solo", "[dependencies]\ndodaf = \"^2\"\n");
        write(&dir.join("a.sysml"), "package A { part def Car; }");
        write(
            &dir.join("s/b.sysml"),
            "package B { part c : A::Car; part d : A::No; }",
        );
        let mut c = Client::start_folders(&[&dir], json!({"projects": on}));
        let ua = furi(&dir.join("a.sysml"));
        let mut out = transcript(&mut c, "model/validate", json!({}));
        c.open(&ua, "package A { part def Car; }");
        c.change(&ua, "package A { part def Truck; }");
        // The second pass runs in a quiet moment; wait for it before the next request.
        std::thread::sleep(Duration::from_millis(500));
        out.extend(transcript(&mut c, "model/documents", json!({})));
        out.extend(transcript(&mut c, "workspace/symbol", json!({"query": ""})));
        out.extend(transcript(&mut c, "sysml/projects", json!({})));
        for (name, args) in [
            ("sysml_list_files", json!({})),
            ("sysml_get_element_tree", json!({})),
            (
                "sysml_rename_element",
                json!({"element": "A::Truck", "newName": "Van"}),
            ),
        ] {
            let p = json!({"name": name, "arguments": args, "trusted": true});
            out.extend(transcript(&mut c, "sysml/tool", p));
        }
        c.stop();
        out
    };
    // IDs are random; everything else must be equal.
    let mask = |v: Vec<Value>| -> Vec<String> {
        v.iter()
            .map(|x| {
                x.to_string()
                    .split("e_")
                    .enumerate()
                    .map(|(i, s)| {
                        if i == 0 {
                            s.to_string()
                        } else {
                            s.trim_start_matches(|c: char| c.is_ascii_alphanumeric())
                                .to_string()
                        }
                    })
                    .collect::<Vec<_>>()
                    .join("e_")
            })
            .collect()
    };
    assert_eq!(mask(run(true)), mask(run(false)));
}

#[test]
fn problems_of_a_shared_dependency_are_published_once() {
    let dir = tmp("pm-once");
    let lib = dir.join("lib");
    named_manifest(&lib, "lib", "");
    write(&lib.join("l.sysml"), GOOD);
    let mut folders = vec![];
    for n in ["x", "y", "z"] {
        let d = dir.join(n);
        named_manifest(&d, n, "[dependencies]\nlib = { path = \"../lib\" }\n");
        write(&d.join("m.sysml"), "package M { part a : P::A; }");
        folders.push(d);
    }
    folders.push(lib.clone());
    let roots: Vec<&std::path::Path> = folders.iter().map(|p| p.as_path()).collect();
    let mut c = Client::start_folders(&roots, json!({"projects": true}));
    let ul = furi(&lib.join("l.sysml"));
    let count = |t: &[Value], uri: &str| {
        t.iter()
            .filter(|m| m[0] == "textDocument/publishDiagnostics" && m[1]["uri"] == uri)
            .count()
    };
    c.open(&ul, GOOD);
    transcript(&mut c, "model/validate", json!({}));
    // One edit: the problem of the library file once, and one in the file of each dependent.
    c.change(&ul, "package P { part def B :> Missing; }");
    std::thread::sleep(Duration::from_millis(500));
    let t = transcript(&mut c, "model/validate", json!({}));
    assert_eq!(count(&t, &ul), 1, "{t:?}");
    for f in &folders[..3] {
        assert_eq!(count(&t, &furi(&f.join("m.sysml"))), 1, "{t:?}");
    }
    c.stop();
}

#[test]
fn formatting_uses_the_open_buffer_and_range_filters_lines() {
    let disk = "package P {\n    part def A;\n}\n";
    let dir = tmp("fmt");
    let f = dir.join("a.sysml");
    std::fs::write(&f, disk).unwrap();
    let mut c = Client::start(&dir);
    let u = furi(&f);
    // The buffer differs from the disk: its text is formatted, not the file's.
    c.open(&u, "package P{\n part def A;\n  part def  B :>A;\n}\n");
    let opts = json!({"tabSize": 2, "insertSpaces": true});
    let all = c.request(
        "textDocument/formatting",
        json!({"textDocument": {"uri": u}, "options": opts}),
    );
    let edits = all.as_array().unwrap();
    assert!(!edits.is_empty(), "{all}");
    let new: String = edits
        .iter()
        .map(|e| e["newText"].as_str().unwrap())
        .collect();
    assert!(new.contains("package P {"), "{new}");
    assert!(new.contains("  part def B :> A;"), "{new}");
    // Range: only the last member line; the other edits are dropped, whole lines only.
    let part = c.request(
        "textDocument/rangeFormatting",
        json!({"textDocument": {"uri": u}, "options": opts,
               "range": {"start": {"line": 2, "character": 5}, "end": {"line": 2, "character": 9}}}),
    );
    let p = part.as_array().unwrap();
    assert_eq!(p.len(), 1, "{part}");
    assert_eq!(p[0]["range"]["start"], json!({"line": 2, "character": 0}));
    assert_eq!(p[0]["range"]["end"], json!({"line": 3, "character": 0}));
    assert_eq!(p[0]["newText"], "  part def B :> A;\n");
    // A file with a syntax error gets no edits.
    c.change(&u, "package P { part def A");
    let none = c.request(
        "textDocument/formatting",
        json!({"textDocument": {"uri": u}, "options": opts}),
    );
    assert!(none.as_array().unwrap().is_empty(), "{none}");
    c.stop();
}

#[test]
fn formatting_ignores_files_outside_the_project_and_project_request_reports() {
    let dir = tmp("fmt-proj");
    std::fs::write(dir.join("sysml.toml"), "[project]\nname = \"p\"\nversion = \"0.1.0\"\n\n[scope]\ninclude = [\"src/**/*.sysml\"]\n\n[format]\nindent = 2\n").unwrap();
    std::fs::create_dir_all(dir.join("src")).unwrap();
    std::fs::create_dir_all(dir.join("other")).unwrap();
    std::fs::write(dir.join("src/a.sysml"), "package A{ part def X; }\n").unwrap();
    std::fs::write(dir.join("src/bad.sysml"), "package B { part def A\n").unwrap();
    std::fs::write(dir.join("other/o.sysml"), "package O{ part def X; }\n").unwrap();
    let mut c = Client::start(&dir);
    let out = furi(&dir.join("other/o.sysml"));
    c.open(&out, "package O{ part def X; }\n");
    let none = c.request(
        "textDocument/formatting",
        json!({"textDocument": {"uri": out}, "options": {"tabSize": 8, "insertSpaces": false}}),
    );
    assert!(none.as_array().unwrap().is_empty(), "{none}");
    // Project indent wins over the editor's tab settings.
    let ina = furi(&dir.join("src/a.sysml"));
    let e = c.request(
        "textDocument/formatting",
        json!({"textDocument": {"uri": ina}, "options": {"tabSize": 8, "insertSpaces": false}}),
    );
    let text = e[0]["newText"].as_str().unwrap();
    assert!(text.contains("\n  part def X;\n"), "{text:?}");
    let r = c.request("sysml/format", json!({"root": furi(&dir)}));
    let files = r["files"].as_array().unwrap();
    assert_eq!(files.len(), 1, "{r}");
    assert_eq!(files[0]["file"], "src/a.sysml");
    let skipped = r["skipped"].as_array().unwrap();
    assert_eq!(skipped.len(), 1, "{r}");
    assert_eq!(skipped[0]["file"], "src/bad.sysml");
    assert_eq!(r["checked"], 2);
    assert_eq!(files[0]["version"], Value::Null);
    assert!(skipped[0]["error"].as_str().unwrap().contains(':'));
    c.stop();
}

#[test]
fn formatting_tells_once_why_a_file_was_refused() {
    let dir = tmp("fmt-why");
    let f = dir.join("a.sysml");
    std::fs::write(&f, "package P {\n}\n").unwrap();
    let mut c = Client::start(&dir);
    let u = furi(&f);
    c.open(&u, "package P { part def A");
    // Requests are answered in order, so everything told is received before the answer to the last.
    let told = |c: &mut Client| {
        for id in ["f1", "f2"] {
            c.conn
                .sender
                .send(Message::Request(Request::new(
                    id.to_string().into(),
                    "textDocument/formatting".into(),
                    json!({"textDocument": {"uri": u}, "options": {"tabSize": 4, "insertSpaces": true}}),
                )))
                .unwrap();
        }
        c.notify("$/none", json!({}));
        let mut out = Vec::new();
        loop {
            match c
                .conn
                .receiver
                .recv_timeout(Duration::from_secs(20))
                .unwrap()
            {
                Message::Notification(n) if n.method == "window/showMessage" => {
                    out.push(n.params["message"].as_str().unwrap().to_string());
                }
                Message::Response(r) if r.id == "f2".to_string().into() => return out,
                _ => {}
            }
        }
    };
    let first = told(&mut c);
    assert_eq!(first.len(), 1, "{first:?}");
    assert!(
        first[0].starts_with("a.sysml was not formatted: 1:"),
        "{first:?}"
    );
    assert!(told(&mut c).is_empty());
    // Formatted again in between: the next refusal is told.
    c.change(&u, "package P { part def A; }");
    assert!(told(&mut c).is_empty());
    c.change(&u, "package P { part def A");
    assert_eq!(told(&mut c).len(), 1);
    c.stop();
}

#[test]
fn formatting_leaves_nested_projects_and_dependencies_alone() {
    let dir = tmp("fmt-nested");
    let toml =
        |n: &str, more: &str| format!("[project]\nname = \"{n}\"\nversion = \"0.1.0\"\n{more}");
    std::fs::create_dir_all(dir.join("libs/l")).unwrap();
    std::fs::write(
        dir.join("sysml.toml"),
        toml("p", "\n[dependencies]\nl = { path = \"libs/l\" }\n"),
    )
    .unwrap();
    std::fs::write(dir.join("libs/l/sysml.toml"), toml("l", "")).unwrap();
    std::fs::write(dir.join("libs/l/x.sysml"), "package L{part def X;}\n").unwrap();
    std::fs::write(dir.join("a.sysml"), "package A{part def X;}\n").unwrap();
    let mut c = Client::start(&dir);
    let l = furi(&dir.join("libs/l/x.sysml"));
    c.open(&l, "package L{part def X;}\n");
    let e = c.request(
        "textDocument/formatting",
        json!({"textDocument": {"uri": l}, "options": {"tabSize": 4, "insertSpaces": true}}),
    );
    assert!(e.as_array().unwrap().is_empty(), "{e}");
    // A closed file changed on disk is formatted from its new text.
    std::fs::write(dir.join("a.sysml"), "package A{part def Changed;}\n").unwrap();
    let r = c.request("sysml/format", json!({"root": furi(&dir)}));
    assert_eq!(r["checked"], 1, "{r}");
    let text = r["files"][0]["edits"][0]["newText"].as_str().unwrap();
    assert!(text.contains("part def Changed;"), "{text}");
    c.stop();
}

#[test]
fn project_format_works_in_a_folder_without_a_manifest() {
    let dir = tmp("fmt-nomanifest");
    // A byte order mark is not part of the text an editor holds.
    std::fs::write(dir.join("a.sysml"), "\u{feff}package A{part def X;}").unwrap();
    let mut c = Client::start(&dir);
    let r = c.request("sysml/format", json!({"root": furi(&dir)}));
    assert_eq!(r["files"].as_array().unwrap().len(), 1, "{r}");
    let e = &r["files"][0]["edits"][0];
    assert_eq!(e["range"]["end"], json!({"line": 0, "character": 22}));
    assert_eq!(e["newText"], "package A {\n    part def X;\n}\n");
    // The hash is of the text an editor holds: no byte order mark, LF line endings.
    let hash = sysml_core::edit::hash_text("package A{part def X;}");
    assert_eq!(r["files"][0]["hash"], hash.as_str());
    c.stop();
}

#[test]
fn project_format_from_a_folder_inside_a_project() {
    let dir = tmp("fmt-inside");
    let sub = dir.join("sub");
    std::fs::create_dir_all(&sub).unwrap();
    std::fs::write(
        dir.join("sysml.toml"),
        "[project]\nname = \"p\"\nversion = \"0.1.0\"\n",
    )
    .unwrap();
    std::fs::write(sub.join("a.sysml"), "package A{part def X;}\r\n").unwrap();
    let mut c = Client::start(&sub);
    let r = c.request("sysml/format", json!({"root": furi(&sub)}));
    assert_eq!(r["checked"], 1, "{r}");
    let hash = sysml_core::edit::hash_text("package A{part def X;}\n");
    assert_eq!(r["files"][0]["hash"], hash.as_str());
    c.stop();
}

// ---- Requests, tools and the CLI across projects (add-project-servers, group 4) ----

fn two_projects(tag: &str) -> (std::path::PathBuf, std::path::PathBuf) {
    let dir = tmp(tag);
    let (a, b) = (dir.join("a"), dir.join("b"));
    named_manifest(&a, "pa", "");
    named_manifest(&b, "pb", "");
    write(&a.join("a.sysml"), "package Pa { part def Car; }");
    write(&b.join("b.sysml"), "package Pb { part def Truck; }");
    (a, b)
}

fn tool(c: &mut Client, name: &str, args: Value, extra: Value) -> Result<Value, Value> {
    let mut p = json!({"name": name, "arguments": args, "trusted": true});
    for (k, v) in extra.as_object().unwrap() {
        p[k] = v.clone();
    }
    c.try_request("sysml/tool", p)
}

#[test]
fn a_call_that_names_a_file_or_an_element_runs_in_its_project() {
    let (a, b) = two_projects("rq-names");
    let mut c = Client::start_folders(&[&a, &b], json!({"projects": true}));
    let r = tool(
        &mut c,
        "sysml_get_element",
        json!({"qualifiedName": "Pb::Truck"}),
        json!({}),
    )
    .unwrap();
    assert_eq!(r["isError"], false, "{r}");
    assert_eq!(r["project"]["name"], "pb", "{r}");
    let r = tool(
        &mut c,
        "sysml_validate",
        json!({"file": "a.sysml"}),
        json!({}),
    )
    .unwrap();
    assert_eq!(r["project"]["name"], "pa", "{r}");
    c.stop();
}

#[test]
fn an_unnamed_call_is_refused_with_the_projects_and_changes_nothing() {
    let (a, b) = two_projects("rq-ambiguous");
    let mut c = Client::start_folders(&[&a, &b], json!({"projects": true}));
    let before = (
        std::fs::read_to_string(a.join("a.sysml")).unwrap(),
        std::fs::read_to_string(b.join("b.sysml")).unwrap(),
    );
    // a write that names nothing, a read of the model, and a plan
    let e = tool(
        &mut c,
        "sysml_create_element",
        json!({"kind": "part def", "name": "X"}),
        json!({}),
    )
    .unwrap_err();
    assert!(e.to_string().contains("project-ambiguous"), "{e}");
    assert!(
        e.to_string().contains("pa") && e.to_string().contains("pb"),
        "{e}"
    );
    let e = c.try_request("model/tree", json!({})).unwrap_err();
    assert!(e.to_string().contains("project-ambiguous"), "{e}");
    c.stop();
    assert_eq!(
        before,
        (
            std::fs::read_to_string(a.join("a.sysml")).unwrap(),
            std::fs::read_to_string(b.join("b.sysml")).unwrap()
        )
    );
}

#[test]
fn a_listing_tool_answers_for_every_project_with_its_project() {
    let (a, b) = two_projects("rq-list");
    let mut c = Client::start_folders(&[&a, &b], json!({"projects": true}));
    let r = tool(&mut c, "sysml_list_files", json!({}), json!({})).unwrap();
    let list = r["structured"]["projects"].as_array().unwrap();
    assert_eq!(list.len(), 2, "{r}");
    let names: Vec<_> = list
        .iter()
        .map(|p| p["project"]["name"].as_str().unwrap())
        .collect();
    assert_eq!(names, ["pa", "pb"]);
    assert_eq!(list[1]["result"]["files"][0]["path"], "b.sysml", "{r}");
    // naming a project, a file or an element narrows it
    let r = tool(
        &mut c,
        "sysml_list_files",
        json!({}),
        json!({"project": "pa"}),
    )
    .unwrap();
    assert_eq!(r["project"]["name"], "pa", "{r}");
    assert!(r["structured"]["projects"].is_null());
    let r = tool(
        &mut c,
        "sysml_get_element_tree",
        json!({"root": "Pb"}),
        json!({}),
    )
    .unwrap();
    assert_eq!(r["project"]["name"], "pb", "{r}");
    c.stop();
}

#[test]
fn one_project_has_no_project_field_and_needs_no_argument() {
    let dir = tmp("rq-one");
    named_manifest(&dir, "solo", "");
    write(&dir.join("m.sysml"), "package S { part def X; }");
    let mut c = Client::start_folders(&[&dir], json!({"projects": true}));
    let r = tool(&mut c, "sysml_list_files", json!({}), json!({})).unwrap();
    assert!(r.get("project").is_none(), "{r}");
    assert!(r["structured"]["files"].is_array(), "{r}");
    let r = c.request("model/tree", json!({}));
    assert!(r.get("project").is_none(), "{r}");
    c.stop();
}

#[test]
fn items_of_two_projects_in_one_call_are_refused_naming_both() {
    let (a, b) = two_projects("rq-cross");
    let mut c = Client::start_folders(&[&a, &b], json!({"projects": true}));
    for (name, args) in [
        (
            "sysml_duplicate_element",
            json!({"element": "Pa::Car", "owner": "Pb"}),
        ),
        (
            "sysml_create_relationship",
            json!({"kind": "specialization", "source": "Pa::Car", "target": "Pb::Truck"}),
        ),
    ] {
        let e = tool(&mut c, name, args, json!({})).unwrap_err().to_string();
        assert!(
            e.contains("project-ambiguous") && e.contains("pa") && e.contains("pb"),
            "{e}"
        );
    }
    // a move in the planner
    let e = c
        .try_request(
            "model/plan",
            json!({"intent": {"op": "nest", "id": {"$el": "Pa::Car"}, "owner": {"$el": "Pb"}}}),
        )
        .unwrap_err()
        .to_string();
    assert!(
        e.contains("project-ambiguous") && e.contains("pa") && e.contains("pb"),
        "{e}"
    );
    assert_eq!(
        std::fs::read_to_string(b.join("b.sysml")).unwrap(),
        "package Pb { part def Truck; }"
    );
    c.stop();
}

#[test]
fn a_folder_inside_a_project_names_the_project() {
    let (a, b) = two_projects("rq-folder");
    std::fs::create_dir_all(b.join("deep/er")).unwrap();
    let mut c = Client::start_folders(&[&a, &b], json!({"projects": true}));
    let r = tool(
        &mut c,
        "sysml_list_files",
        json!({}),
        json!({"project": b.join("deep/er").to_string_lossy()}),
    )
    .unwrap();
    assert_eq!(r["project"]["name"], "pb", "{r}");
    c.stop();
}

#[test]
fn a_move_reports_the_references_it_leaves_unresolved_in_dependents() {
    let dir = tmp("rq-move");
    let (lib, app) = (dir.join("lib"), dir.join("app"));
    named_manifest(&lib, "lib", "");
    write(
        &lib.join("l.sysml"),
        "package Lib {\n    part def W;\n    part def Garage;\n    part def Car {\n        part body : W;\n    }\n}\n",
    );
    named_manifest(&app, "app", "[dependencies]\nlib = { path = \"../lib\" }\n");
    write(
        &app.join("a.sysml"),
        "package App { part def Q1 :> Lib::Car::body; part def Q2 :> Lib::Car::body; }",
    );
    let mut c = Client::start_folders(&[&lib, &app], json!({"projects": true}));
    let intent =
        json!({"op": "nest", "id": {"$el": "Lib::Car::body"}, "owner": {"$el": "Lib::Garage"}});
    for _ in 0..2 {
        // twice: the dependents' texts are put back each time
        let r = c.request(
            "model/plan",
            json!({"project": lib.to_string_lossy(), "intent": intent}),
        );
        assert!(r.get("refused").is_none(), "{r}");
        assert_eq!(r["unresolvedInDependents"][0]["unresolved"], 2, "{r}");
        assert_eq!(
            r["unresolvedInDependents"][0]["project"]["name"], "app",
            "{r}"
        );
    }
    let ua = furi(&app.join("a.sysml"));
    c.open(
        &ua,
        "package App { part def Q1 :> Lib::Car::body; part def Q2 :> Lib::Car::body; }",
    );
    let d = c.diags(&ua);
    assert!(d.is_empty(), "{d:?}");
    c.stop();
}

#[test]
fn discovery_records_are_written_for_each_project_root() {
    let (a, _b) = two_projects("rq-records");
    let (server, conn) = Connection::memory();
    let seen = std::sync::Arc::new(std::sync::Mutex::new(Vec::new()));
    let s2 = seen.clone();
    let handle = std::thread::spawn(move || {
        let on: sysml_ls::OnListen = Box::new(move |roots, _| {
            s2.lock().unwrap().push(roots.to_vec());
            Vec::new()
        });
        sysml_ls::run_with(&server, Some(on)).unwrap();
    });
    let mut c = Client {
        conn,
        handle: Some(handle),
        next: 1,
        announced: Vec::new(),
    };
    c.request(
        "initialize",
        json!({"capabilities": {}, "workspaceFolders": [{"uri": furi(a.parent().unwrap()), "name": "w"}], "initializationOptions": {"projects": true}}),
    );
    c.notify("initialized", json!({}));
    c.stop();
    let calls = seen.lock().unwrap().clone();
    // The first record is there before the model is read (#1071), so without the projects.
    assert_eq!(calls[0], [a.parent().unwrap().to_path_buf()]);
    let roots = calls.last().unwrap();
    assert!(
        roots.iter().any(|r| r.ends_with("a")) && roots.iter().any(|r| r.ends_with("b")),
        "{roots:?}"
    );
}

#[test]
fn the_folder_a_command_was_started_in_yields_to_what_the_call_names() {
    let dir = tmp("rq-parent");
    let (a, b) = (dir.join("a"), dir.join("b"));
    named_manifest(&a, "pa", "");
    named_manifest(&b, "pb", "");
    write(
        &a.join("m.sysml"),
        "package Same { part def X; }\npackage Pa { part def Car; }",
    );
    write(
        &b.join("m.sysml"),
        "package Same { part def X; }\npackage Pb { part def Truck; }",
    );
    let mut c = Client::start_folders(&[&dir], json!({"projects": true}));
    let w = json!({"folder": dir.to_string_lossy()});
    let rename = |qn: &str| json!({"element": qn, "newName": "New"});
    // Started in the parent folder, which is no project here: the element decides.
    let r = tool(
        &mut c,
        "sysml_rename_element",
        rename("Pb::Truck"),
        w.clone(),
    )
    .unwrap();
    assert_eq!(r["project"]["name"], "pb", "{r}");
    let e = tool(&mut c, "sysml_rename_element", rename("Same::X"), w.clone()).unwrap_err();
    assert!(e.to_string().contains("projects pa, pb"), "{e}");
    let r = tool(&mut c, "sysml_list_files", json!({}), w.clone()).unwrap();
    assert_eq!(
        r["structured"]["projects"].as_array().unwrap().len(),
        2,
        "{r}"
    );
    assert!(r.get("project").is_none(), "a listing has no project: {r}");
    // Started in a project: that project, unless the call gives another one.
    let in_a = json!({"folder": a.to_string_lossy()});
    let r = tool(
        &mut c,
        "sysml_rename_element",
        rename("Same::X"),
        in_a.clone(),
    )
    .unwrap();
    assert_eq!(
        r["plan"]["edits"][0]["uri"],
        furi(&a.join("m.sysml")),
        "{r}"
    );
    let mut other = rename("Same::X");
    other["project"] = json!("pb");
    let r = tool(&mut c, "sysml_rename_element", other.clone(), in_a).unwrap();
    assert_eq!(
        r["plan"]["edits"][0]["uri"],
        furi(&b.join("m.sysml")),
        "{r}"
    );
    // Two different projects in one request.
    let e = tool(
        &mut c,
        "sysml_rename_element",
        other,
        json!({"project": "pa"}),
    )
    .unwrap_err();
    assert!(e.to_string().contains("project-ambiguous"), "{e}");
    c.stop();
}

#[test]
fn a_nested_project_alone_answers_from_the_parent_folder() {
    let dir = tmp("rq-nested-one");
    named_manifest(&dir.join("arch"), "arch", "");
    write(&dir.join("arch/m.sysml"), "package S { part def X; }");
    let mut c = Client::start_folders(&[&dir], json!({"projects": true}));
    let w = json!({"folder": dir.to_string_lossy()});
    let r = tool(&mut c, "sysml_list_files", json!({}), w.clone()).unwrap();
    assert_eq!(r["structured"]["files"][0]["path"], "m.sysml", "{r}");
    let args = json!({"element": "S::X", "newName": "Y"});
    let r = tool(&mut c, "sysml_rename_element", args, w).unwrap();
    assert_eq!(r["isError"], false, "{r}");
    assert!(r.get("project").is_none(), "{r}");
    c.stop();
}

#[test]
fn a_folder_without_a_manifest_is_named_as_the_lists_name_it() {
    let dir = tmp("rq-plain");
    let plain = dir.join("plain");
    named_manifest(&dir.join("a"), "pa", "");
    write(&dir.join("a/m.sysml"), "package P { part def X; }");
    write(&plain.join("m.sysml"), "package P { part def X; }");
    let mut c = Client::start_folders(&[&dir.join("a"), &plain], json!({"projects": true}));
    let args = json!({"element": "P::X", "newName": "Y", "project": "plain"});
    let r = tool(&mut c, "sysml_rename_element", args, json!({})).unwrap();
    assert_eq!(
        r["plan"]["edits"][0]["uri"],
        furi(&plain.join("m.sysml")),
        "{r}"
    );
    // A command started there means that folder where the names are equal.
    let args = json!({"element": "P::X", "newName": "Y"});
    let w = json!({"folder": plain.to_string_lossy()});
    let r = tool(&mut c, "sysml_rename_element", args, w).unwrap();
    assert_eq!(r["project"]["name"], "plain", "{r}");
    c.stop();
}

#[test]
fn a_library_name_says_nothing_about_the_project() {
    let (a, b) = two_projects("rq-lib");
    let mut c = Client::start_folders(&[&a, &b], json!({"projects": true}));
    let args = json!({"op": "replace", "element": "Pa::Car", "from": "ScalarValues::Real", "with": "ScalarValues::Integer"});
    let r = tool(&mut c, "sysml_repair_element", args, json!({})).unwrap();
    assert_eq!(r["project"]["name"], "pa", "{r}");
    let args = json!({"kind": "derivation", "original": "Pb::Truck", "derived": ["Pb::Truck"]});
    let r = tool(&mut c, "sysml_create_relationship", args, json!({})).unwrap();
    assert_eq!(r["project"]["name"], "pb", "{r}");
    c.stop();
}

#[test]
fn an_id_two_copies_have_is_refused() {
    let (a, b) = (tmp("rq-copy-a"), tmp("rq-copy-b"));
    named_manifest(&a, "p", "");
    write(&a.join("m.sysml"), "package P { part def X; }");
    Client::start_folders(&[&a], json!({"projects": true})).stop();
    named_manifest(&b, "p", "");
    write(&b.join("m.sysml"), "package P { part def X; }");
    ids_of(&a).save(&b.join(".sysml/ids.json")).unwrap();
    let mut c = Client::start_folders(&[&a, &b], json!({"projects": true}));
    let id = tree_ids(&mut c, Some(&a))[0].1.clone();
    assert_eq!(tree_ids(&mut c, Some(&b))[0].1, id);
    let plan = |v: Value| json!({"intent": {"op": "rename", "id": v, "newName": "Q"}});
    for v in [json!(id), json!({"$el": "P"})] {
        let e = c.try_request("model/plan", plan(v)).unwrap_err();
        let e = e.to_string();
        // Equal names: the roots tell them apart.
        assert!(
            e.contains("project-ambiguous") && e.contains("rq-copy-a"),
            "{e}"
        );
    }
    let mut p = plan(json!(id));
    p["project"] = json!(b.to_string_lossy());
    let r = c.request("model/plan", p);
    assert_eq!(
        r["plan"]["edits"][0]["uri"],
        furi(&b.join("m.sysml")),
        "{r}"
    );
    c.stop();
}

#[test]
fn an_unresolved_name_of_another_project_says_so() {
    let dir = tmp("pm-hint");
    let (lib, app) = (dir.join("lib"), dir.join("app"));
    named_manifest(&lib, "lib", "");
    named_manifest(&app, "app", "");
    write(&lib.join("l.sysml"), "package Lib { part def Thing; }");
    let text = "package App { part t : Lib::Thing; part u : Nowhere; }";
    write(&app.join("a.sysml"), text);
    let messages = |o: Value| -> Vec<String> {
        let c = Client::start_folders(&[&lib, &app], o);
        let ua = furi(&app.join("a.sysml"));
        c.open(&ua, text);
        let d = c.diags(&ua);
        c.stop();
        d.iter()
            .map(|x| x["message"].as_str().unwrap().to_string())
            .collect()
    };
    let m = messages(json!({"projects": true}));
    assert_eq!(m.len(), 2, "{m:?}");
    assert!(
        m[0].ends_with("(Lib::Thing is in project lib, which is not a dependency of this one)"),
        "{m:?}"
    );
    assert!(!m[1].contains("project"), "{m:?}");
    assert_eq!(messages(Value::Null).len(), 1);
}

/// The way back: the option off reads every project's ID file, and switching on again finds the same IDs.
#[test]
fn ids_survive_the_option_off_and_on_again() {
    let dir = tmp("ids-both-ways");
    let (lib, app, other) = (dir.join("lib"), dir.join("app"), dir.join("other"));
    named_manifest(&lib, "lib", "");
    write(
        &lib.join("lib.sysml"),
        "package Vehicle { part def Engine; part def Wheel; }",
    );
    named_manifest(
        &app,
        "app",
        "\n[dependencies]\nlib = { path = \"../lib\" }\n",
    );
    write(&app.join("app.sysml"), "package App { part def Car; }");
    // first start with the option: IDs in each project's file; the copy has the same IDs as lib
    Client::start_folders(&[&lib, &app], json!({"projects": true})).stop();
    named_manifest(&other, "other", "");
    write(
        &other.join("lib.sysml"),
        "package Vehicle { part def Engine; part def Wheel; }",
    );
    ids_of(&lib).save(&other.join(".sysml/ids.json")).unwrap();
    let folders = [lib.as_path(), app.as_path(), other.as_path()];
    let on = |tag: &str| {
        let mut c = Client::start_folders(&folders, json!({"projects": true}));
        let got: Vec<_> = [&lib, &app, &other]
            .iter()
            .map(|p| tree_ids(&mut c, Some(p)))
            .collect();
        c.stop();
        eprintln!("{tag}: {got:?}");
        got
    };
    let start = on("on 1");
    assert_eq!(start[0], start[2], "the copy has the IDs of lib");
    let files_before = [
        std::fs::read_to_string(lib.join(".sysml/ids.json")).unwrap(),
        std::fs::read_to_string(app.join(".sysml/ids.json")).unwrap(),
        std::fs::read_to_string(other.join(".sysml/ids.json")).unwrap(),
    ];
    for round in 0..2 {
        // off: one model, the first folder's file first, then the others'
        let mut c = Client::start_folders(&folders, Value::Null);
        let all = tree_ids(&mut c, None);
        c.stop();
        let ids: std::collections::HashSet<_> = all.iter().map(|n| n.1.clone()).collect();
        assert_eq!(ids.len(), all.len(), "round {round}: no ID twice: {all:?}");
        for (label, id) in start[0]
            .iter()
            .chain(start[1].iter())
            .filter(|n| !n.1.is_empty())
        {
            assert!(
                all.contains(&(label.clone(), id.clone())),
                "round {round}: {label} keeps its ID {id}: {all:?}"
            );
        }
        // nothing was written into the folders the undivided server did not write to
        assert_eq!(
            std::fs::read_to_string(app.join(".sysml/ids.json")).unwrap(),
            files_before[1]
        );
        assert_eq!(
            std::fs::read_to_string(other.join(".sysml/ids.json")).unwrap(),
            files_before[2]
        );
        // on again: every element has the ID it had
        assert_eq!(on("on again"), start, "round {round}");
    }
}

/// Work done while the option is off, and IDs another machine gave meanwhile with it on.
#[test]
fn ids_of_edits_made_with_the_option_off_are_kept() {
    let dir = tmp("ids-off-edits");
    let (a, b) = (dir.join("a"), dir.join("b"));
    named_manifest(&a, "pa", "");
    named_manifest(&b, "pb", "");
    write(&a.join("a.sysml"), "package A { part def X; }");
    write(
        &b.join("b.sysml"),
        "package B { part def Engine; part def Wheel; }",
    );
    let run = |o: Value| Client::start_folders(&[&a, &b], o).stop();
    let on = || run(json!({"projects": true}));
    let id = |sc: &sysml_core::ids::Sidecar, name: &str| {
        let mut hits = sc.elements.iter().filter(|(_, e)| e.name() == name);
        let id = hits.next().unwrap_or_else(|| panic!("{name}: {sc:?}")).0;
        assert!(hits.next().is_none(), "{name} twice");
        id.clone()
    };
    on();
    let engine = id(&ids_of(&b), "Engine");
    // Off: renamed with other content, and a new element.
    write(
        &b.join("b.sysml"),
        "package B { part def Motor { part piston; } part def Wheel; part def Axle; }",
    );
    run(Value::Null);
    let off = ids_of(&a);
    let axle = id(&off, "Axle");
    let motor = id(&off, "Motor");
    // The rename and the new content came in one step, so the ID may be a new one; it stays from here.
    on();
    let sc = ids_of(&b);
    assert_eq!((id(&sc, "Motor"), id(&sc, "Axle")), (motor.clone(), axle));
    assert_ne!(engine, "");
    assert!(ids_of(&a).elements.values().all(|e| e.file == "a.sysml"));
    // Off again, so the first file has entries of b; then a pull brings an element with its ID.
    write(
        &b.join("b.sysml"),
        "package B { part def Motor { part piston; } part def Wheel; part def Axle; part def Own; }",
    );
    run(Value::Null);
    let mut pulled = ids_of(&b);
    let mut e = pulled.elements[&motor].clone();
    *e.path.last_mut().unwrap() = "Pulled".into();
    pulled.elements.insert("e_pppppppppppp".into(), e);
    pulled.save(&b.join(".sysml/ids.json")).unwrap();
    write(
        &b.join("b.sysml"),
        "package B { part def Motor { part piston; } part def Wheel; part def Axle; part def Own; part def Pulled; }",
    );
    run(Value::Null);
    let sc = ids_of(&a);
    assert_eq!(id(&sc, "Pulled"), "e_pppppppppppp");
    assert_eq!(id(&sc, "Motor"), motor);
    let own = id(&sc, "Own");
    on();
    let sc = ids_of(&b);
    assert_eq!(
        (id(&sc, "Pulled"), id(&sc, "Own")),
        ("e_pppppppppppp".into(), own)
    );
}

/// The messages the server sends before it answers its first request.
fn start_messages(roots: &[&std::path::Path]) -> Vec<String> {
    let (server, conn) = Connection::memory();
    let handle = std::thread::spawn(move || {
        sysml_ls::run_with(&server, None).unwrap();
    });
    let mut c = Client {
        conn,
        handle: Some(handle),
        next: 1,
        announced: Vec::new(),
    };
    let folders: Vec<Value> = roots
        .iter()
        .map(|r| json!({"uri": furi(r), "name": "w"}))
        .collect();
    c.request(
        "initialize",
        json!({"capabilities": {}, "workspaceFolders": folders, "initializationOptions": {"projects": true}}),
    );
    c.notify("initialized", json!({}));
    let t = transcript(&mut c, "sysml/projects", json!({}));
    c.stop();
    t.iter()
        .filter(|m| m[0] == "window/showMessage")
        .map(|m| m[1]["message"].as_str().unwrap().to_string())
        .collect()
}

#[test]
fn the_user_is_told_once_that_ids_moved() {
    let (a, b, _) = shared_ids_workspace("ids-told");
    let m = start_messages(&[&a, &b]);
    assert_eq!(m.len(), 1, "{m:?}");
    assert!(m[0].contains("ids.json.bak"), "{m:?}");
    assert!(start_messages(&[&a, &b]).is_empty());
}

#[test]
fn ids_survive_a_start_that_could_not_write_them() {
    let (a, b, before) = shared_ids_workspace("ids-later");
    // First start: the project's file cannot be written when the IDs are divided, but later.
    std::fs::write(b.join(".sysml"), "in the way").unwrap();
    let mut c = Client::start_folders(&[&a, &b], json!({"projects": true}));
    // (The file in the way is read as a model file: `.sysml`.)
    assert!(tree_ids(&mut c, Some(&b)).contains(&before[1]));
    std::fs::remove_file(b.join(".sysml")).unwrap();
    c.open(
        &furi(&b.join("b.sysml")),
        "package Vb { part def Truck; part def Van; }",
    );
    assert!(tree_ids(&mut c, Some(&b)).contains(&before[1]));
    c.stop();
    let mut c = Client::start_folders(&[&a, &b], json!({"projects": true}));
    assert_eq!(tree_ids(&mut c, Some(&b)), [before[1].clone()]);
    c.stop();
}

#[test]
fn an_old_file_that_comes_back_under_a_running_server_loses_no_id() {
    let (a, b, _) = shared_ids_workspace("ids-branch");
    let old = std::fs::read_to_string(a.join(".sysml/ids.json")).unwrap();
    let ids = ids_of(&a);
    let mut c = Client::start_folders(&[&a, &b], json!({"projects": true}));
    tree_ids(&mut c, Some(&b)); // the server has started
                                // git checks out a commit from before the division.
    std::fs::write(a.join(".sysml/ids.json"), old).unwrap();
    std::fs::remove_file(b.join(".sysml/ids.json")).unwrap();
    c.open(
        &furi(&a.join("a.sysml")),
        "package Va { part def Car; part def Bus; }",
    );
    c.request("model/tree", json!({"project": a.to_string_lossy()}));
    c.stop();
    let now = ids_of(&a);
    for id in ids.elements.keys() {
        assert!(now.elements.contains_key(id), "{id} lost");
    }
}

#[test]
fn a_closed_project_inside_a_project_keeps_its_entries() {
    let dir = tmp("ids-inner");
    named_manifest(&dir, "outer", "");
    write(&dir.join("m.sysml"), "package O;");
    write(&dir.join("inner/i.sysml"), "package I;");
    named_manifest(&dir.join("other"), "other", "");
    write(&dir.join("other/o.sysml"), "package Q;");
    let open = |d: &std::path::Path| {
        Client::start_folders(&[d, &d.join("other")], json!({"projects": true})).stop()
    };
    open(&dir);
    let before = ids_of(&dir);
    assert!(before.elements.values().any(|e| e.file == "inner/i.sysml"));
    named_manifest(&dir.join("inner"), "inner", "");
    open(&dir);
    for (id, e) in &before.elements {
        assert_eq!(ids_of(&dir).elements.get(id), Some(e));
    }
}

#[test]
#[ignore = "timing, run by hand"]
fn speed_of_a_call_with_four_projects() {
    let dir = tmp("rq-speed");
    let roots: Vec<_> = (0..4).map(|i| dir.join(format!("p{i}"))).collect();
    for (i, r) in roots.iter().enumerate() {
        named_manifest(r, &format!("p{i}"), "");
        for f in 0..100 {
            let body: String = (0..20).map(|k| format!("part def D{k};\n")).collect();
            write(
                &r.join(format!("f{f}.sysml")),
                &format!("package P{i}_{f} {{ {body} }}"),
            );
        }
    }
    let one: Vec<&std::path::Path> = vec![&roots[0]];
    let four: Vec<&std::path::Path> = roots.iter().map(|r| r.as_path()).collect();
    for set in [one, four] {
        let mut c = Client::start_folders(&set, json!({"projects": true}));
        for (name, args) in [
            ("sysml_get_element", json!({"qualifiedName": "P0_7::D3"})),
            (
                "sysml_rename_element",
                json!({"element": "P0_7::D3", "newName": "Z"}),
            ),
            ("sysml_list_files", json!({})),
        ] {
            let t = std::time::Instant::now();
            for _ in 0..10 {
                tool(&mut c, name, args.clone(), json!({})).unwrap();
            }
            eprintln!("{} projects {name}: {:?}", set.len(), t.elapsed() / 10);
        }
        c.stop();
    }
}

#[test]
fn no_way_to_write_into_another_project_with_the_project_given() {
    let dir = tmp("rq-force");
    let (lib, app) = (dir.join("lib"), dir.join("app"));
    named_manifest(&lib, "lib", "");
    write(&lib.join("l.sysml"), "package Lib { part def Thing; }");
    named_manifest(&app, "app", "[dependencies]\nlib = { path = \"../lib\" }\n");
    write(&app.join("a.sysml"), "package App { part def Own; }");
    let mut c = Client::start_folders(&[&dir], json!({"projects": true}));
    let in_lib = lib.join("new.sysml");
    for (name, args) in [
        (
            "sysml_rename_element",
            json!({"element": "Lib::Thing", "newName": "N"}),
        ),
        ("sysml_delete_element", json!({"element": "Lib::Thing"})),
        (
            "sysml_create_element",
            json!({"owner": "Lib", "kind": "part def", "name": "N"}),
        ),
        (
            "sysml_duplicate_element",
            json!({"element": "App::Own", "owner": "Lib"}),
        ),
        (
            "sysml_export_package",
            json!({"package": "App", "file": "../lib/new.sysml"}),
        ),
        (
            "sysml_export_package",
            json!({"package": "App", "file": in_lib.to_string_lossy()}),
        ),
        (
            "sysml_export_package",
            json!({"package": "Lib", "file": "new.sysml", "mode": "move"}),
        ),
        (
            "sysml_create_diagram",
            json!({"root": "App", "path": "../lib/d.sysmld"}),
        ),
        (
            "sysml_create_diagram",
            json!({"root": "App", "path": lib.join("d.sysmld").to_string_lossy()}),
        ),
        (
            "sysml_dodaf_generate",
            json!({"root": "App", "folder": "../lib/docs"}),
        ),
    ] {
        let r = tool(&mut c, name, args.clone(), json!({"project": "app"})).unwrap();
        assert!(
            r["isError"] == true && r["plan"].is_null(),
            "{name} {args}: {r}"
        );
    }
    // A reference to the dependency is an edit of the dependent.
    let args = json!({"kind": "specialization", "source": "App::Own", "target": "Lib::Thing"});
    let r = tool(
        &mut c,
        "sysml_create_relationship",
        args,
        json!({"project": "app"}),
    )
    .unwrap();
    assert_eq!(
        r["plan"]["edits"][0]["uri"],
        furi(&app.join("a.sysml")),
        "{r}"
    );
    c.stop();
}

// ---- folders and manifests while running (add-project-servers, group 6) ----

fn folders_event(c: &Client, added: &[&std::path::Path], removed: &[&std::path::Path]) {
    let f = |l: &[&std::path::Path]| -> Vec<Value> {
        l.iter()
            .map(|p| json!({"uri": furi(p), "name": "w"}))
            .collect()
    };
    c.notify(
        "workspace/didChangeWorkspaceFolders",
        json!({"event": {"added": f(added), "removed": f(removed)}}),
    );
}

fn watched_event(c: &Client, p: &std::path::Path, typ: u32) {
    c.notify(
        "workspace/didChangeWatchedFiles",
        json!({"changes": [{"uri": furi(p), "type": typ}]}),
    );
}

#[test]
fn a_folder_added_and_removed_adds_and_removes_its_project() {
    let dir = tmp("wf-add-remove");
    let (a, b) = (dir.join("a"), dir.join("b"));
    named_manifest(&a, "pa", "");
    named_manifest(&b, "pb", "");
    write(&a.join("a.sysml"), "package Pa { part def Car; }");
    write(
        &b.join("b.sysml"),
        "package Pb { part def Bad :> Missing; }",
    );
    let mut c = Client::start_folders(&[&a], json!({"projects": true}));
    let ub = furi(&b.join("b.sysml"));
    folders_event(&c, &[&b], &[]);
    // Its problems are published from its own model, and it answers requests by its root.
    assert!(!c.diags(&ub).is_empty());
    let t = tree_ids(&mut c, Some(&b));
    assert_eq!(t[0].0, "Pb");
    let id = t[0].1.clone();
    // Removing the folder clears its problems; its IDs are saved first.
    folders_event(&c, &[], &[&b]);
    assert!(c.diags(&ub).is_empty());
    assert!(
        ids_of(&b).elements.contains_key(&id),
        "IDs saved at removal"
    );
    // The other project is unchanged, and the folder can come back with the same IDs.
    assert_eq!(tree_ids(&mut c, Some(&a))[0].0, "Pa");
    folders_event(&c, &[&b], &[]);
    assert_eq!(tree_ids(&mut c, Some(&b))[0].1, id);
    c.stop();
}

#[test]
fn a_manifest_created_and_deleted_moves_files_and_keeps_their_ids() {
    let dir = tmp("wf-manifest");
    let (p, x) = (dir.join("p"), dir.join("x"));
    named_manifest(&p, "proj", "");
    write(&p.join("p.sysml"), "package P;");
    write(&x.join("top.sysml"), "package Top;");
    write(&x.join("sub/s.sysml"), "package S { part def Thing; }");
    let mut c = Client::start_folders(&[&p, &x], json!({"projects": true}));
    let shared = |c: &mut Client| tree_ids(c, Some(&x));
    let before = shared(&mut c);
    let s_id = before.iter().find(|n| n.0 == "S").unwrap().1.clone();
    // A manifest appears in the subfolder: its files form a project, with the same IDs.
    named_manifest(&x.join("sub"), "inner", "");
    watched_event(&c, &x.join("sub/sysml.toml"), 1);
    let sub = tree_ids(&mut c, Some(&x.join("sub")));
    assert_eq!(sub.iter().find(|n| n.0 == "S").unwrap().1, s_id, "{sub:?}");
    assert!(shared(&mut c).iter().all(|n| n.0 != "S"));
    // The manifest goes away again: the files return to the shared model, still with their IDs.
    std::fs::remove_file(x.join("sub/sysml.toml")).unwrap();
    watched_event(&c, &x.join("sub/sysml.toml"), 3);
    let back = shared(&mut c);
    assert_eq!(
        back.iter().find(|n| n.0 == "S").unwrap().1,
        s_id,
        "{back:?}"
    );
    c.stop();
}

#[test]
fn folders_change_without_the_option_as_before() {
    let dir = tmp("wf-plain");
    let (a, b) = (dir.join("a"), dir.join("b"));
    write(&a.join("a.sysml"), "package A;");
    write(&b.join("b.sysml"), "package B;");
    let mut c = Client::start_folders(&[&a], Value::Null);
    let (ua, ub) = (furi(&a.join("a.sysml")), furi(&b.join("b.sysml")));
    folders_event(&c, &[&b], &[]);
    let t = c.tree();
    assert!(has(&t, &ua) && has(&t, &ub), "{t:?}");
    folders_event(&c, &[], &[&b]);
    let t = c.tree();
    assert!(has(&t, &ua) && !has(&t, &ub), "{t:?}");
    c.stop();
}

#[test]
fn an_open_document_of_a_removed_folder_stays_in_the_shared_model() {
    let dir = tmp("wf-open");
    let (a, b) = (dir.join("a"), dir.join("b"));
    named_manifest(&a, "pa", "");
    named_manifest(&b, "pb", "");
    write(&a.join("a.sysml"), "package Pa;");
    write(&b.join("b.sysml"), "package Pb;");
    let mut c = Client::start_folders(&[&a, &b], json!({"projects": true}));
    let ub = furi(&b.join("b.sysml"));
    c.open(&ub, "package Pb { part def Open; }");
    folders_event(&c, &[], &[&b]);
    let r = c.request("model/documents", json!({"uris": [ub]}));
    assert!(r["missing"].as_array().unwrap().is_empty(), "{r}");
    c.stop();
}

#[test]
fn a_project_folder_that_is_renamed_keeps_its_ids() {
    let dir = tmp("wf-rename");
    let (ws, old, new) = (dir.join("ws"), dir.join("ws/one"), dir.join("ws/two"));
    named_manifest(&old, "one", "");
    write(&old.join("m.sysml"), "package M { part def Thing; }");
    write(&ws.join("plain/p.sysml"), "package P;");
    // A first run writes the IDs.
    Client::start_folders(&[&ws], json!({"projects": true})).stop();
    let mut c = Client::start_folders(&[&ws], json!({"projects": true}));
    let id = tree_ids(&mut c, Some(&old))[0].1.clone();
    // Only the folders are announced, as for a rename in the explorer; never the manifest.
    std::fs::rename(&old, &new).unwrap();
    watched_event(&c, &old, 3);
    watched_event(&c, &new, 1);
    let t = tree_ids(&mut c, Some(&new));
    assert_eq!(t, [("M".to_string(), id.clone())]);
    let l = tool(&mut c, "sysml_list_files", json!({}), json!({})).unwrap();
    let projects = l["structured"]["projects"].as_array().unwrap();
    assert_eq!(projects.len(), 2, "{l}");
    c.stop();
    assert!(!old.exists(), "the old folder was made again");
    assert!(ids_of(&new).elements.contains_key(&id));
}

#[test]
fn a_manifest_saved_with_an_error_and_fixed_changes_nothing_in_the_end() {
    let dir = tmp("wf-broken");
    let (a, b) = (dir.join("a"), dir.join("b"));
    named_manifest(&b, "pb", "");
    named_manifest(&a, "pa", "[dependencies]\npb = { path = \"../b\" }\n");
    write(&b.join("b.sysml"), "package Pb { part def Truck; }");
    write(&a.join("a.sysml"), "package Pa { part t : Pb::Truck; }");
    let mut c = Client::start_folders(&[&a, &b], json!({"projects": true}));
    let before = (tree_ids(&mut c, Some(&a)), tree_ids(&mut c, Some(&b)));
    let (ua, um) = (furi(&a.join("a.sysml")), furi(&b.join("sysml.toml")));
    let good = std::fs::read_to_string(b.join("sysml.toml")).unwrap();
    std::fs::write(b.join("sysml.toml"), "[project\nname = ").unwrap();
    watched_event(&c, &b.join("sysml.toml"), 2);
    assert!(!c.diags(&um).is_empty());
    assert_eq!(codes(&c.diags(&ua)), ["unresolved-name"]);
    std::fs::write(b.join("sysml.toml"), good).unwrap();
    watched_event(&c, &b.join("sysml.toml"), 2);
    assert!(c.diags(&um).is_empty());
    assert!(c.diags(&ua).is_empty());
    let after = (tree_ids(&mut c, Some(&a)), tree_ids(&mut c, Some(&b)));
    assert_eq!(before, after);
    c.stop();
}

#[test]
fn a_checkout_of_ten_projects_at_once_keeps_every_id() {
    let dir = tmp("wf-burst");
    let ws = dir.join("ws");
    write(&ws.join("top.sysml"), "package Top;");
    let at = |i: usize| ws.join(format!("p{i}"));
    for i in 0..10 {
        write(
            &at(i).join("m.sysml"),
            &format!("package M{i} {{ part def T; }}"),
        );
    }
    let mut c = Client::start_folders(&[&ws], json!({"projects": true}));
    let before: std::collections::BTreeMap<String, String> =
        tree_ids(&mut c, None).into_iter().collect();
    assert_eq!(before.len(), 11);
    let burst = |c: &Client, typ: u32| {
        for i in 0..10 {
            watched_event(c, &at(i).join("sysml.toml"), typ);
        }
    };
    for round in 0..2 {
        for i in 0..10 {
            named_manifest(&at(i), &format!("p{i}"), "");
        }
        burst(&c, 1);
        for i in 0..10 {
            let t = tree_ids(&mut c, Some(&at(i)));
            assert_eq!(t[0].1, before[&format!("M{i}")], "round {round}");
        }
        for i in 0..10 {
            std::fs::remove_file(at(i).join("sysml.toml")).unwrap();
        }
        burst(&c, 3);
        let back = tree_ids(&mut c, None).into_iter().collect();
        assert_eq!(before, back, "round {round}");
    }
    c.stop();
}

#[test]
fn a_removed_folder_does_not_come_back() {
    for options in [json!({"projects": true}), Value::Null] {
        let dir = tmp("wf-gone");
        let (a, b) = (dir.join("a"), dir.join("b"));
        write(&a.join("a.sysml"), "package A;");
        write(&b.join("b.sysml"), "package B;");
        write(&b.join("open.sysml"), "package O;");
        let mut c = Client::start_folders(&[&a, &b], options);
        let (ub, uo) = (furi(&b.join("b.sysml")), furi(&b.join("open.sysml")));
        c.open(&uo, BAD);
        assert!(!c.diags(&uo).is_empty());
        folders_event(&c, &[], &[&b]);
        // A tool call compares the files it knows with the disk, and a late event names one.
        write(&b.join("b.sysml"), "package B { part def New; }");
        watched_event(&c, &b.join("b.sysml"), 2);
        tool(&mut c, "sysml_list_files", json!({}), json!({})).unwrap();
        let t = c.tree();
        assert!(!has(&t, &ub), "{t:?}");
        // Its open document goes, with its problems, when it is closed.
        c.close(&uo);
        assert!(c.diags(&uo).is_empty());
        assert!(!has(&c.tree(), &uo));
        // The folder can be added again.
        folders_event(&c, &[&b], &[]);
        assert!(has(&c.tree(), &ub));
        c.stop();
    }
}

#[test]
fn a_folder_below_another_is_still_watched_when_it_is_removed() {
    let dir = tmp("wf-nested-watch");
    let (ws, sub) = (dir.join("ws"), dir.join("ws/sub"));
    let f = sub.join("s.sysml");
    write(&f, "package S;");
    write(&ws.join("w.sysml"), "package W;");
    let mut c = Client::start_folders(&[&ws, &sub], json!({"projects": true}));
    c.tree();
    folders_event(&c, &[], &[&sub]);
    let uf = furi(&f);
    assert!(has(&c.tree(), &uf));
    c.announced.clear();
    write(&f, "package S { part def New; }");
    c.until("the change below is seen", |_, seen| seen.contains(&uf));
    c.stop();
}

#[test]
fn ids_that_cannot_be_written_survive_a_folder_change() {
    let dir = tmp("wf-unwritable");
    let (a, b) = (dir.join("a"), dir.join("b"));
    named_manifest(&a, "pa", "");
    named_manifest(&b, "pb", "");
    write(&a.join("a.sysml"), "package Pa { part def Car; }");
    write(&b.join("b.sysml"), "package Pb;");
    std::fs::write(a.join(".sysml"), "a file, so no folder can be made").unwrap();
    let mut c = Client::start_folders(&[&a], json!({"projects": true}));
    let before = tree_ids(&mut c, Some(&a));
    folders_event(&c, &[&b], &[]);
    assert_eq!(tree_ids(&mut c, Some(&b))[0].0, "Pb");
    assert_eq!(tree_ids(&mut c, Some(&a)), before);
    c.stop();
}

#[test]
fn a_divided_id_file_stores_paths_as_they_are_on_disk() {
    let dir = tmp("ids-Case");
    let (a, b) = (dir.join("A"), dir.join("B"));
    named_manifest(&a, "pa", "");
    named_manifest(&b, "pb", "");
    write(&a.join("A.sysml"), "package Va;");
    // Equal declarations can only be told apart by the entries of their own file.
    let text = "package Vb { part def P { part x; } part def Q { part x; } }";
    write(&b.join("Sub/Truck.sysml"), text);
    Client::start_folders(&[&a, &b], Value::Null).stop();
    let old = ids_of(&a);
    Client::start_folders(&[&a, &b], json!({"projects": true})).stop();
    let (ia, ib) = (ids_of(&a), ids_of(&b));
    assert_eq!((ia.elements.len(), ib.elements.len()), (1, 5));
    for (id, e) in &ib.elements {
        assert_eq!(e.file, "Sub/Truck.sysml");
        assert_eq!(old.elements[id].path, e.path);
    }
    assert!(ia.tombstones.is_empty() && ib.tombstones.is_empty());
}
