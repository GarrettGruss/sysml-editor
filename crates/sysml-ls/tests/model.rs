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

/// Writes the `model/documents` answer for the `test/fixtures/requirements` models to `src/requirements/rust-documents.snapshot.json`
/// (the workspace documents and the library documents they reach, library text left out) when `UPDATE_DOCUMENTS_SNAPSHOT`
/// is set. The TypeScript requirements tests (#620) feed it to `ServerIndex`, so the document, matrix and table they compare
/// come from the server's real output. Regenerate with `UPDATE_DOCUMENTS_SNAPSHOT=1 cargo test -p sysml-ls documents_snapshot_for_the_requirements`.
#[test]
fn documents_snapshot_for_the_requirements_tests() {
    if std::env::var_os("UPDATE_DOCUMENTS_SNAPSHOT").is_none() {
        return;
    }
    let repo = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../..");
    let dir = tmp("requirements-snapshot");
    for src in [
        repo.join("test/fixtures/requirements"),
        repo.join("src/requirements/testdata"),
    ] {
        for f in std::fs::read_dir(&src).unwrap().flatten() {
            let p = f.path();
            if p.is_file() && p.extension().is_some_and(|e| e == "sysml") {
                std::fs::copy(&p, dir.join(f.file_name())).unwrap();
            }
        }
    }
    let mut c = Client::start(&dir);
    let all = c.request("model/documents", json!({"library": true}));
    c.stop();
    let docs = all["documents"].as_array().unwrap();
    let by_uri: std::collections::HashMap<&str, &Value> = docs
        .iter()
        .map(|d| (d["uri"].as_str().unwrap(), d))
        .collect();
    let mut keep: Vec<&str> = docs
        .iter()
        .filter(|d| d["library"] == false)
        .map(|d| d["uri"].as_str().unwrap())
        .collect();
    // Only what the workspace documents resolve into directly: the requirements views need no deeper library.
    let workspace = keep.len();
    let mut i = 0;
    while i < workspace {
        for e in by_uri[keep[i]]["elements"].as_array().unwrap() {
            for hit in e["resolved"].as_object().unwrap().values() {
                let u = hit[0].as_str().unwrap();
                if !keep.contains(&u) {
                    keep.push(u);
                }
            }
        }
        i += 1;
    }
    let prefix = format!("file://{}", dir.display());
    let out: Vec<&Value> = docs
        .iter()
        .filter(|d| keep.contains(&d["uri"].as_str().unwrap()))
        .collect();
    let text = serde_json::to_string(
        &json!({"revision": all["revision"], "documents": out, "missing": []}),
    )
    .unwrap()
    .replace(&prefix, "file:///ws");
    std::fs::write(
        repo.join("src/requirements/rust-documents.snapshot.json"),
        text,
    )
    .unwrap();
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

fn id_of(c: &mut Client, parent: &Value, label: &str) -> String {
    let kids = c.request("model/tree", json!({"parent": parent}));
    kids["nodes"]
        .as_array()
        .unwrap()
        .iter()
        .find(|n| n["label"] == label)
        .unwrap_or_else(|| panic!("no {label} in {kids}"))["id"]
        .as_str()
        .unwrap()
        .to_string()
}

#[test]
fn rename_and_move_keep_ids_and_restart_reads_the_sidecar() {
    let dir = tmp("mids");
    let (a, b) = (dir.join("a.sysml"), dir.join("b.sysml"));
    std::fs::write(
        &a,
        "package A {\n  part def Car { part wheel : Wheel[4]; }\n  part def Wheel { attribute radius : Real; }\n}\n",
    )
    .unwrap();
    std::fs::write(&b, "package B {\n}\n").unwrap();
    let mut c = Client::start(&dir);
    let roots = c.request("model/tree", json!({}));
    let pa = roots["nodes"][0]["id"].clone();
    let car = id_of(&mut c, &pa, "Car");
    let wheel = id_of(&mut c, &pa, "Wheel");
    // Rename through didChange keeps the ID.
    let ua = format!("file://{}", a.display());
    c.notify(
        "textDocument/didOpen",
        json!({"textDocument": {"uri": ua, "languageId": "sysml", "version": 1,
            "text": "package A {\n  part def Auto { part wheel : Wheel[4]; }\n  part def Wheel { attribute radius : Real; }\n}\n"}}),
    );
    c.changed();
    assert_eq!(id_of(&mut c, &pa, "Auto"), car);
    // Moving Wheel from a.sysml to b.sysml in one revision keeps its ID. The disk catches up with
    // the buffer first, so closing it changes nothing.
    std::fs::write(
        &a,
        "package A {\n  part def Auto { part wheel : Wheel[4]; }\n  part def Wheel { attribute radius : Real; }\n}\n",
    )
    .unwrap();
    c.notify(
        "textDocument/didClose",
        json!({"textDocument": {"uri": ua}}),
    );
    c.request("model/tree", json!({})); // the close is processed before the disk changes again
                                        // The file watcher has reported the first write (it reports after a quiet moment) before the next writes,
                                        // so it cannot report the two files of the move as separate revisions.
    std::thread::sleep(std::time::Duration::from_millis(400));
    std::fs::write(
        &a,
        "package A {\n  part def Auto { part wheel : Wheel[4]; }\n}\n",
    )
    .unwrap();
    std::fs::write(
        &b,
        "package B {\n  part def Wheel { attribute radius : Real; }\n}\n",
    )
    .unwrap();
    let ub = format!("file://{}", b.display());
    c.notify(
        "workspace/didChangeWatchedFiles",
        json!({"changes": [{"uri": ua, "type": 2}, {"uri": ub, "type": 2}]}),
    );
    c.changed();
    let roots = c.request("model/tree", json!({}));
    let pb = roots["nodes"][1]["id"].clone();
    assert_eq!(id_of(&mut c, &pb, "Wheel"), wheel);
    let moved = c.request("model/element", json!({"id": wheel}));
    assert_eq!(moved["qualifiedName"], "B::Wheel");
    c.stop();
    // A new server reads the same IDs from .sysml/ids.json.
    assert!(dir.join(".sysml").join("ids.json").is_file());
    let mut c = Client::start(&dir);
    let roots = c.request("model/tree", json!({}));
    assert_eq!(roots["nodes"][0]["id"], pa);
    assert_eq!(id_of(&mut c, &roots["nodes"][0]["id"], "Auto"), car);
    let pb = roots["nodes"][1]["id"].clone();
    assert_eq!(id_of(&mut c, &pb, "Wheel"), wheel);
    c.stop();
}

#[test]
fn element_has_documentation() {
    let dir = tmp("mdoc");
    std::fs::write(
        dir.join("a.sysml"),
        "package A {\n  part def Car {\n    doc /* The car.\n     * Two lines. */\n  }\n}\n",
    )
    .unwrap();
    let mut c = Client::start(&dir);
    let roots = c.request("model/tree", json!({}));
    let car = id_of(&mut c, &roots["nodes"][0]["id"], "Car");
    let el = c.request("model/element", json!({"id": car}));
    assert_eq!(el["documentation"], "The car.\nTwo lines.");
    c.stop();
}

#[test]
fn move_split_over_two_watcher_events_keeps_id() {
    let dir = tmp("msplit");
    let (a, b) = (dir.join("a.sysml"), dir.join("b.sysml"));
    std::fs::write(
        &a,
        "package A {\n  part def Wheel { attribute radius : Real; }\n}\n",
    )
    .unwrap();
    std::fs::write(&b, "package B {\n}\n").unwrap();
    let mut c = Client::start(&dir);
    let roots = c.request("model/tree", json!({}));
    let wheel = id_of(&mut c, &roots["nodes"][0]["id"], "Wheel");
    let (ua, ub) = (
        format!("file://{}", a.display()),
        format!("file://{}", b.display()),
    );
    std::fs::write(&a, "package A {\n}\n").unwrap();
    c.notify(
        "workspace/didChangeWatchedFiles",
        json!({"changes": [{"uri": ua, "type": 2}]}),
    );
    c.changed();
    std::thread::sleep(std::time::Duration::from_millis(1000));
    std::fs::write(
        &b,
        "package B {\n  part def Wheel { attribute radius : Real; }\n}\n",
    )
    .unwrap();
    c.notify(
        "workspace/didChangeWatchedFiles",
        json!({"changes": [{"uri": ub, "type": 2}]}),
    );
    c.changed();
    let moved = c.request("model/element", json!({"id": wheel}));
    assert_eq!(moved["qualifiedName"], "B::Wheel");
    c.stop();
}

fn doc_of<'a>(v: &'a Value, suffix: &str) -> &'a Value {
    v["documents"]
        .as_array()
        .unwrap()
        .iter()
        .find(|d| d["uri"].as_str().unwrap().ends_with(suffix))
        .unwrap_or_else(|| panic!("no document {suffix}"))
}

#[test]
fn documents_resolve_the_head_of_chained_ends() {
    let dir = tmp("mchain");
    std::fs::write(
        dir.join("a.sysml"),
        "package P {\n  part def Eng { port out1; }\n  part def Gb { port in1; }\n  part sys {\n    part e : Eng;\n    part g : Gb;\n    connect e.out1 to g.in1;\n    flow of Real from e.out1 to g.in1;\n  }\n  part def Sq {\n    part a : Eng;\n    part b : Gb;\n    message m of Real from a.out1 to b.in1;\n  }\n}\n",
    )
    .unwrap();
    let mut c = Client::start(&dir);
    let all = c.request("model/documents", json!({}));
    let a = doc_of(&all, "a.sysml");
    let mut checked = 0;
    for e in a["elements"].as_array().unwrap() {
        for n in e["ends"]
            .as_array()
            .unwrap()
            .iter()
            .filter_map(Value::as_str)
        {
            if !n.contains('.') {
                continue;
            }
            let head = n.split('.').next().unwrap();
            assert!(
                !e["resolved"][head].is_null(),
                "head {head} of end {n} of {} {} not resolved: {}",
                e["kind"],
                e["name"],
                e["resolved"]
            );
            let hit = &e["resolved"][head];
            let target = &a["elements"][hit[1].as_u64().unwrap() as usize];
            assert_eq!(
                target["name"], head,
                "head {head} resolves to the wrong element"
            );
            checked += 1;
        }
    }
    assert!(checked >= 4, "only {checked} chained ends seen");
    c.stop();
}

fn el_named<'a>(d: &'a Value, name: &str) -> (usize, &'a Value) {
    d["elements"]
        .as_array()
        .unwrap()
        .iter()
        .enumerate()
        .find(|(_, e)| e["name"] == name)
        .unwrap_or_else(|| panic!("no element {name}"))
}

#[test]
fn documents_mirror_the_model() {
    let dir = tmp("mdocs");
    // A non-ASCII name before an element: bytes and UTF-16 units differ.
    std::fs::write(
        dir.join("a.sysml"),
        "package P {\n  part def 'Caf\u{e9}'; part <s1> car : Q::Wheel; attribute m : ScalarValues::Real;\n}\n",
    )
    .unwrap();
    std::fs::write(dir.join("b.sysml"), "package Q { part def Wheel; }").unwrap();
    std::fs::write(dir.join("bad.sysml"), "package Z {\n  part def ;\n").unwrap();
    let mut c = Client::start(&dir);
    let all = c.request("model/documents", json!({}));
    assert_eq!(all["documents"].as_array().unwrap().len(), 3);
    assert_eq!(all["missing"], json!([]));
    let a = doc_of(&all, "a.sysml");
    assert_eq!(a["library"], false);
    assert!(a["text"].as_str().unwrap().contains("Caf\u{e9}"));
    assert_eq!(a["errors"], json!([]));
    let (pi, p) = el_named(a, "P");
    assert_eq!(a["roots"], json!([pi]));
    let (ci, car) = el_named(a, "car");
    assert_eq!(car["owner"], pi);
    assert!(p["members"].as_array().unwrap().contains(&json!(ci)));
    let text = a["text"].as_str().unwrap();
    let utf16 = |b: usize| text[..b].encode_utf16().count() as u64;
    let byte = text.find("car").unwrap();
    assert_eq!(car["nameRange"]["start"]["offset"], utf16(byte));
    assert_eq!(car["nameRange"]["start"]["line"], 1);
    assert_eq!(
        car["nameRange"]["start"]["column"],
        utf16(byte) - utf16(text.find('\n').unwrap() + 1)
    );
    assert_eq!(car["shortName"], "s1");
    let sbyte = text.find("s1").unwrap();
    assert_eq!(car["shortNameRange"]["start"]["offset"], utf16(sbyte));
    assert_eq!(car["shortNameRange"]["end"]["offset"], utf16(sbyte + 2));
    // A type in another file, and a library element.
    let b = doc_of(&all, "b.sysml");
    let (wi, _) = el_named(b, "Wheel");
    assert_eq!(car["resolved"]["Q::Wheel"], json!([b["uri"], wi]));
    let (_, m) = el_named(a, "m");
    let target = &m["resolved"]["ScalarValues::Real"];
    assert!(target[0].as_str().unwrap().starts_with("sysml-library:///"));
    // Each `::` prefix of a written name is resolved too (the client's reference scan asks for them).
    let (qi, _) = el_named(b, "Q");
    assert_eq!(car["resolved"]["Q"], json!([b["uri"], qi]));
    assert!(m["resolved"]["ScalarValues"][0]
        .as_str()
        .unwrap()
        .starts_with("sysml-library:///"));
    // Syntax errors.
    let bad = doc_of(&all, "bad.sysml");
    assert!(!bad["errors"].as_array().unwrap().is_empty());
    assert!(bad["errors"][0]["message"].is_string());
    assert!(bad["errors"][0]["line"].is_u64());
    // The uris filter and missing; the library on request.
    let ub = b["uri"].clone();
    let one = c.request(
        "model/documents",
        json!({"uris": [ub, "file:///nowhere/x.sysml"]}),
    );
    assert_eq!(one["documents"].as_array().unwrap().len(), 1);
    assert_eq!(one["missing"], json!(["file:///nowhere/x.sysml"]));
    let t = std::time::Instant::now();
    let lib = c.request("model/documents", json!({"library": true}));
    eprintln!("model/documents library:true took {:?}", t.elapsed());
    assert!(lib["documents"].as_array().unwrap().len() > 3);
    assert!(lib["documents"]
        .as_array()
        .unwrap()
        .iter()
        .any(|d| d["library"] == true && d["text"].is_null()));
    c.stop();
}

/// Writes the `model/documents` answer for `test/fixtures/workspace-basic` to `src/diagram/rust-documents.snapshot.json`
/// (the workspace documents and the library documents they reach, library text left out) when `UPDATE_DOCUMENTS_SNAPSHOT`
/// is set. The TypeScript diagram tests (#618) feed it to `ServerIndex`, so the view models they compare come from the
/// server's real output. Regenerate with `UPDATE_DOCUMENTS_SNAPSHOT=1 cargo test -p sysml-ls documents_snapshot`.
#[test]
fn documents_snapshot_for_the_diagram_tests() {
    if std::env::var_os("UPDATE_DOCUMENTS_SNAPSHOT").is_none() {
        return;
    }
    let repo = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../..");
    let src = repo.join("test/fixtures/workspace-basic");
    let dir = tmp("documents-snapshot");
    for f in std::fs::read_dir(&src).unwrap().flatten() {
        let p = f.path();
        if p.is_file() && p.extension().is_some_and(|e| e == "sysml") {
            std::fs::copy(&p, dir.join(f.file_name())).unwrap();
        }
    }
    let mut c = Client::start(&dir);
    let all = c.request("model/documents", json!({"library": true}));
    c.stop();
    let docs = all["documents"].as_array().unwrap();
    let by_uri: std::collections::HashMap<&str, &Value> = docs
        .iter()
        .map(|d| (d["uri"].as_str().unwrap(), d))
        .collect();
    // The workspace documents, then every library document reachable through `resolved`.
    let mut keep: Vec<&str> = docs
        .iter()
        .filter(|d| d["library"] == false)
        .map(|d| d["uri"].as_str().unwrap())
        .collect();
    let mut i = 0;
    while i < keep.len() {
        for e in by_uri[keep[i]]["elements"].as_array().unwrap() {
            for hit in e["resolved"].as_object().unwrap().values() {
                let u = hit[0].as_str().unwrap();
                if !keep.contains(&u) {
                    keep.push(u);
                }
            }
        }
        i += 1;
    }
    let prefix = format!("file://{}", dir.display());
    let out: Vec<&Value> = docs
        .iter()
        .filter(|d| keep.contains(&d["uri"].as_str().unwrap()))
        .collect();
    let text = serde_json::to_string(
        &json!({"revision": all["revision"], "documents": out, "missing": []}),
    )
    .unwrap()
    .replace(&prefix, "file:///ws");
    std::fs::write(repo.join("src/diagram/rust-documents.snapshot.json"), text).unwrap();
}
