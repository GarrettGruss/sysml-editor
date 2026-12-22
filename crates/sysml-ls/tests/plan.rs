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
        Client::start_folders(&[root], Value::Null)
    }

    fn start_folders(roots: &[&std::path::Path], options: Value) -> Client {
        let (server, conn) = Connection::memory();
        let handle = std::thread::spawn(move || {
            sysml_ls::run(&server).unwrap();
        });
        let mut c = Client {
            conn,
            handle: Some(handle),
            next: 1,
        };
        let folders: Vec<Value> = roots
            .iter()
            .map(|r| json!({"uri": format!("file://{}", r.display()), "name": "w"}))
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
        1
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
    // Planned in sequence: the second rename sees the first (by ID), so the element ends up as Rim.
    assert!(
        r.get("refused").is_none() && r["description"].as_str().unwrap().contains("Rim"),
        "{r}"
    );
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
        json!({"intent": {"op": "create", "owner": "App::Car", "kind": "part", "name": "w", "type": "Lib::Wheel", "resolveType": true, "documentation": "front"}}),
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
    let k = c.request(
        "model/preview",
        json!({"kind": "relationshipKinds", "source": "App::Car", "target": "Lib::Wheel"}),
    );
    assert!(
        k["kinds"]
            .as_array()
            .unwrap()
            .iter()
            .any(|e| e["kind"] == "dependency" && e["valid"] == true),
        "{k}"
    );
    let cand = c.request(
        "model/preview",
        json!({"kind": "relationshipKinds", "source": "App::Car"}),
    );
    let names: Vec<&str> = cand["candidates"]
        .as_array()
        .unwrap()
        .iter()
        .filter_map(|c| c["qualifiedName"].as_str())
        .collect();
    assert!(
        names.contains(&"Lib::Wheel") && !names.contains(&"App::Car"),
        "{cand}"
    );
    let bad = c.request(
        "model/preview",
        json!({"kind": "relationshipKinds", "source": "Nope::X"}),
    );
    assert!(bad["refused"].is_string(), "{bad}");
    assert!(c
        .try_request("model/preview", json!({"kind": "nope"}))
        .is_err());
    c.stop();
}

fn write(dir: &std::path::Path, name: &str, text: &str) -> std::path::PathBuf {
    let p = dir.join(name);
    std::fs::write(&p, text).unwrap();
    p
}

#[test]
fn several_operations_are_planned_one_after_the_other() {
    let dir = tmp("planseq");
    let a = write(
        &dir,
        "a.sysml",
        "package A {\n  part def Wheel;\n  part def Car { part w; part v; }\n}\n",
    );
    let d = write(
        &dir,
        "d.sysmld",
        &serde_json::to_string(
            &json!({"version": 1, "kind": "general", "root": "A", "sources": [], "nodes": [
            {"id": "n1", "ref": "A::Wheel"}, {"id": "n2", "ref": "A::Car"}], "edges": []}),
        )
        .unwrap(),
    );
    let mut c = Client::start(&dir);
    let r = c.request(
        "model/plan",
        json!({"intent": [
            {"op": "rename", "id": {"$el": "A::Wheel"}, "newName": "Tire"},
            {"op": "setType", "id": {"$el": "A::Car::w"}, "typeId": {"$el": "A::Wheel"}},
            {"op": "rename", "id": {"$el": "A::Car"}, "newName": "Auto"}
        ], "diagrams": [{"uri": format!("file://{}", d.display()), "text": std::fs::read_to_string(&d).unwrap()}]}),
    );
    assert!(r.get("refused").is_none(), "{r}");
    // One edit for the one file, relative to the original text.
    let edits = r["plan"]["edits"].as_array().unwrap();
    assert_eq!(edits.len(), 1, "{r}");
    let text = std::fs::read_to_string(&a).unwrap();
    let (s, e) = (
        edits[0]["range"]["start"].as_u64().unwrap() as usize,
        edits[0]["range"]["end"].as_u64().unwrap() as usize,
    );
    let out = format!(
        "{}{}{}",
        &text[..s],
        edits[0]["newText"].as_str().unwrap(),
        &text[e..]
    );
    assert!(out.contains("part def Tire"), "{out}");
    assert!(out.contains("part w : Tire"), "{out}");
    assert!(out.contains("part def Auto"), "{out}");
    // Both renames reach the one diagram update.
    let ups = r["plan"]["diagramUpdates"].as_array().unwrap();
    assert_eq!(ups.len(), 1, "{r}");
    let dt = ups[0]["text"].as_str().unwrap();
    assert!(dt.contains("A::Tire") && dt.contains("A::Auto"), "{dt}");
    c.stop();
}

#[test]
fn ambiguous_and_unresolved_references_are_refused() {
    let dir = tmp("planamb");
    write(&dir, "a.sysml", "package A { part def X; }\n");
    write(&dir, "b.sysml", "package A { part def X; }\n");
    let mut c = Client::start(&dir);
    let r = c.request(
        "model/plan",
        json!({"intent": {"op": "rename", "id": {"$el": "A::X"}, "newName": "Y"}}),
    );
    let why = r["refused"].as_str().unwrap();
    assert!(
        why.contains("ambiguous") && why.contains("a.sysml") && why.contains("b.sysml"),
        "{r}"
    );
    let r = c.request(
        "model/plan",
        json!({"intent": {"op": "rename", "id": {"$el": "A::Nope"}, "newName": "Y"}}),
    );
    assert!(
        r["refused"]
            .as_str()
            .unwrap()
            .contains("does not name an element"),
        "{r}"
    );
    c.stop();
}

#[test]
fn typed_create_refuses_unresolved_and_ambiguous_types_and_adds_no_existing_import() {
    let dir = tmp("plantypes");
    write(&dir, "a.sysml", "package Lib {\n  part def Wheel;\n}\n");
    write(
        &dir,
        "c.sysml",
        "package Other {\n  part def Gear;\n}\npackage Other2 {\n  part def Gear;\n}\n",
    );
    write(&dir, "b.sysml", "package App {\n  private import Lib::*;\n  part def Car;\n}\npackage App2 {\n  private import Other::*;\n  private import Other2::*;\n  part def Bus;\n}\n");
    let mut c = Client::start(&dir);
    let r = c.request("model/plan", json!({"intent": {"op": "create", "owner": {"$el": "App::Car"}, "kind": "part", "name": "w", "type": "Wheel", "resolveType": true}}));
    assert!(r.get("refused").is_none(), "{r}");
    let all: String = r["plan"]["edits"]
        .as_array()
        .unwrap()
        .iter()
        .map(|e| e["newText"].as_str().unwrap())
        .collect();
    assert!(all.contains("part w : Wheel"), "{all}");
    assert!(
        !all.contains("import"),
        "an existing import is not added again: {all}"
    );
    let r = c.request("model/plan", json!({"intent": {"op": "create", "owner": {"$el": "App::Car"}, "kind": "part", "name": "w", "type": "Nope", "resolveType": true}}));
    assert!(
        r["refused"].as_str().unwrap().contains("does not resolve"),
        "{r}"
    );
    let r = c.request("model/plan", json!({"intent": {"op": "create", "owner": {"$el": "App2::Bus"}, "kind": "part", "name": "g", "type": "Gear", "resolveType": true}}));
    let why = r["refused"].as_str().unwrap_or("");
    assert!(
        why.contains("ambiguous") && why.contains("Other::Gear") && why.contains("Other2::Gear"),
        "{r}"
    );
    c.stop();
}

#[test]
fn a_plan_for_an_open_or_changed_document_is_checked_against_what_the_server_holds() {
    let dir = tmp("planstale");
    let a = write(&dir, "a.sysml", "package A {\n  part def Wheel;\n}\n");
    let mut c = Client::start(&dir);
    let rename = json!({"op": "rename", "id": {"$el": "A::Wheel"}, "newName": "Tire"});
    // An open document needs the version the client planned against.
    let ua = format!("file://{}", a.display());
    c.notify(
        "textDocument/didOpen",
        json!({"textDocument": {"uri": ua, "languageId": "sysml", "version": 1, "text": "package A {\n  part def Wheel;\n}\n"}}),
    );
    c.changed();
    let r = c.request("model/plan", json!({"intent": rename}));
    assert_eq!(r["stale"], true, "{r}");
    let r = c.request(
        "model/plan",
        json!({"intent": rename, "docVersions": {ua: 1}}),
    );
    assert!(r["edit"].is_object(), "{r}");
    c.stop();
}

#[test]
fn several_changes_of_one_renamed_element_keep_finding_it() {
    // Rename, short name, multiplicity and subsetting of one element (the shorthand label of the editors).
    let dir = tmp("planone");
    let a = write(
        &dir,
        "a.sysml",
        "package A {\n  part def E;\n  part def V { part spare; part engine : E; }\n}\n",
    );
    let mut c = Client::start(&dir);
    let id = json!({"$el": "A::V::engine"});
    let r = c.request(
        "model/plan",
        json!({"intent": [
            {"op": "rename", "id": id, "newName": "motor"},
            {"op": "setMultiplicity", "id": id, "multiplicity": "[0..2]"},
            {"op": "setSubsetting", "id": id, "refs": ["spare"]},
            {"op": "setShortName", "id": id, "shortName": "m1"}
        ]}),
    );
    assert!(r.get("refused").is_none(), "{r}");
    let edits = r["plan"]["edits"].as_array().unwrap();
    assert_eq!(edits.len(), 1, "{r}");
    let text = std::fs::read_to_string(&a).unwrap();
    let (s, e) = (
        edits[0]["range"]["start"].as_u64().unwrap() as usize,
        edits[0]["range"]["end"].as_u64().unwrap() as usize,
    );
    let out = format!(
        "{}{}{}",
        &text[..s],
        edits[0]["newText"].as_str().unwrap(),
        &text[e..]
    );
    assert!(out.contains("part <m1> motor : E[0..2] :> spare;"), "{out}");
    c.stop();
}

// ---- rename and delete across open projects (add-project-servers, group 5) ----

fn project(
    dir: &std::path::Path,
    name: &str,
    deps: &str,
    file: &str,
    text: &str,
) -> std::path::PathBuf {
    let root = dir.join(name);
    std::fs::create_dir_all(&root).unwrap();
    std::fs::write(
        root.join("sysml.toml"),
        format!("[project]\nname = \"{name}\"\nversion = \"0.1.0\"\n{deps}"),
    )
    .unwrap();
    std::fs::write(root.join(file), text).unwrap();
    root
}

/// base <- mid <- top, and top also depends on base directly.
fn chain(tag: &str, top_text: &str) -> (std::path::PathBuf, [std::path::PathBuf; 3]) {
    let dir = tmp(tag);
    let base = project(
        &dir,
        "base",
        "",
        "base.sysml",
        "package Base {\n\tpart def Engine;\n}\n",
    );
    let mid = project(
        &dir,
        "mid",
        "[dependencies]\nbase = { path = \"../base\" }\n",
        "mid.sysml",
        "package Mid {\n\talias E for Base::Engine;\n}\n",
    );
    let top = project(
        &dir,
        "top",
        "[dependencies]\nbase = { path = \"../base\" }\nmid = { path = \"../mid\" }\n",
        "top.sysml",
        top_text,
    );
    (dir, [base, mid, top])
}

fn changed_files(r: &Value) -> Vec<String> {
    let mut v: Vec<String> = r["edit"]["documentChanges"]
        .as_array()
        .unwrap()
        .iter()
        .map(|c| {
            let u = c["textDocument"]["uri"].as_str().unwrap();
            u.rsplit('/').next().unwrap().to_string()
        })
        .collect();
    v.sort();
    v
}

#[test]
fn rename_follows_a_chain_of_three_projects_in_one_edit() {
    let (_dir, [base, mid, top]) = chain(
        "follow-chain",
        "package Top {\n\tpart m : Base::Engine;\n\tpart e : Mid::E;\n}\n",
    );
    let mut c = Client::start_folders(&[&base, &mid, &top], json!({"projects": true}));
    let r = c.request(
        "model/plan",
        json!({"project": base.to_string_lossy(),
            "intent": {"op": "rename", "id": "Base::Engine", "newName": "Motor"}}),
    );
    assert!(r.get("refused").is_none(), "{r}");
    assert_eq!(
        changed_files(&r),
        ["base.sysml", "mid.sysml", "top.sysml"],
        "{r}"
    );
    let names: Vec<String> = r["followed"]
        .as_array()
        .unwrap()
        .iter()
        .map(|f| f["name"].as_str().unwrap().to_string())
        .collect();
    assert_eq!(names, ["mid", "top"], "{r}");
    c.stop();
}

#[test]
fn a_plan_refers_to_a_dependency_but_never_edits_it() {
    let (_dir, [base, mid, top]) = chain("dep-ref", "package Top {\n\tpart m;\n}\n");
    let mut c = Client::start_folders(&[&base, &mid, &top], json!({"projects": true}));
    let mut plan = |intent: Value| {
        c.request(
            "model/plan",
            json!({"project": top.to_string_lossy(), "intent": intent}),
        )
    };
    let r =
        plan(json!({"op": "setType", "id": {"$el": "Top::m"}, "typeId": {"$el": "Base::Engine"}}));
    assert_eq!(changed_files(&r), ["top.sysml"], "{r}");
    for intent in [
        json!({"op": "rename", "id": {"$el": "Base::Engine"}, "newName": "Motor"}),
        json!({"op": "delete", "id": {"$el": "Base::Engine"}}),
        json!({"op": "setShortName", "id": {"$el": "Base::Engine"}, "shortName": "e"}),
        json!({"op": "moveMember", "id": {"$el": "Top::m"}, "owner": {"$el": "Base"}}),
        json!({"op": "moveMember", "id": {"$el": "Base::Engine"}, "owner": {"$el": "Top"}}),
        json!({"op": "specialize", "source": {"$el": "Base::Engine"}, "target": {"$el": "Base::Engine"}}),
    ] {
        let r = plan(intent);
        assert!(r["refused"].is_string() && r.get("edit").is_none(), "{r}");
    }
    c.stop();
}

#[test]
fn rename_is_refused_whole_when_a_dependent_cannot_follow() {
    let (_dir, [base, mid, top]) = chain(
        "follow-refuse",
        "package Top {\n\tprivate import Base::*;\n\tpart def Motor;\n\tpart m : Engine;\n}\n",
    );
    let mut c = Client::start_folders(&[&base, &mid, &top], json!({"projects": true}));
    let r = c.request(
        "model/plan",
        json!({"project": base.to_string_lossy(),
            "intent": {"op": "rename", "id": "Base::Engine", "newName": "Motor"}}),
    );
    let why = r["refused"].as_str().unwrap_or_default();
    assert!(why.contains("Project top cannot follow"), "{r}");
    assert!(r.get("edit").is_none(), "{r}");
    c.stop();
}

#[test]
fn delete_lists_the_uses_in_dependents_and_f2_follows() {
    let (_dir, [base, mid, top]) = chain(
        "follow-delete",
        "package Top {\n\tpart m : Base::Engine;\n\tpart n : Base::Engine;\n}\n",
    );
    let mut c = Client::start_folders(&[&base, &mid, &top], json!({"projects": true}));
    let r = c.request(
        "model/preview",
        json!({"project": base.to_string_lossy(), "kind": "deleteImpact", "id": "Base::Engine"}),
    );
    let deps = r["dependents"].as_array().unwrap();
    let top_use = deps.iter().find(|d| d["name"] == "top").unwrap();
    assert_eq!(top_use["uses"], 2, "{r}");
    // F2 on the reference in top gives the same edit in all three projects.
    let ut = format!("file://{}", top.join("top.sysml").display());
    let r = c.request(
        "textDocument/rename",
        json!({"textDocument": {"uri": ut}, "position": {"line": 1, "character": 18}, "newName": "Motor"}),
    );
    let changes = r["changes"].as_object().unwrap();
    assert_eq!(changes.len(), 3, "{r}");
    c.stop();
}

#[test]
fn a_project_that_is_not_open_is_reported_as_not_updated() {
    let dir = tmp("follow-unloaded");
    let base = project(
        &dir,
        "base",
        "",
        "base.sysml",
        "package Base { part def Engine; }\n",
    );
    // A project below another project is not loaded, but depends on base.
    let outer = project(&dir, "outer", "", "outer.sysml", "package Outer;\n");
    let inner = project(
        &outer,
        "inner",
        "[dependencies]\nbase = { path = \"../../base\" }\n",
        "inner.sysml",
        "package Inner { part e : Base::Engine; }\n",
    );
    let _ = inner;
    let mut c = Client::start_folders(&[&base, &outer], json!({"projects": true}));
    let r = c.request(
        "model/plan",
        json!({"project": base.to_string_lossy(),
            "intent": {"op": "rename", "id": "Base::Engine", "newName": "Motor"}}),
    );
    let nu = r["notUpdated"].as_array().unwrap();
    assert!(nu[0].as_str().unwrap().starts_with("inner"), "{r}");
    c.stop();
}

#[test]
fn an_open_dependent_is_followed_in_its_buffer_and_only_at_a_known_version() {
    let (_dir, [base, mid, top]) = chain(
        "follow-buffer",
        "package Top {\n\tpart m : Base::Engine;\n}\n",
    );
    let mut c = Client::start_folders(&[&base, &mid, &top], json!({"projects": true}));
    let ut = format!("file://{}", top.join("top.sysml").display());
    c.notify(
        "textDocument/didOpen",
        json!({"textDocument": {"uri": ut, "languageId": "sysml", "version": 7,
            "text": "package Top {\n\tpart unsaved;\n\tpart m : Base::Engine;\n}\n"}}),
    );
    let ask = |c: &mut Client, versions: Value| {
        c.request(
            "model/plan",
            json!({"project": base.to_string_lossy(), "docVersions": versions,
                "intent": {"op": "rename", "id": "Base::Engine", "newName": "Motor"}}),
        )
    };
    let r = ask(&mut c, json!({}));
    assert!(r["refused"].as_str().unwrap().contains("top.sysml"), "{r}");
    let r = ask(&mut c, json!({ (ut.clone()): 7 }));
    let edits = r["edit"]["documentChanges"].as_array().unwrap();
    let t = edits
        .iter()
        .find(|e| e["textDocument"]["uri"] == ut.as_str())
        .unwrap();
    assert_eq!(t["edits"][0]["range"]["start"]["line"], 2, "{r}");
    // A closed dependent written from outside is read again first, not overwritten.
    std::fs::write(
        mid.join("mid.sysml"),
        "package Mid {\n\n\talias E for Base::Engine;\n}\n",
    )
    .unwrap();
    let r = ask(&mut c, json!({ (ut.clone()): 7 }));
    let edits = r["edit"]["documentChanges"].as_array().unwrap();
    let m = edits
        .iter()
        .find(|e| {
            e["textDocument"]["uri"]
                .as_str()
                .unwrap()
                .ends_with("mid.sysml")
        })
        .unwrap();
    assert_eq!(m["edits"][0]["range"]["start"]["line"], 2, "{r}");
    c.stop();
}

#[test]
fn a_diagram_of_a_project_that_does_not_depend_on_it_is_left_alone() {
    let dir = tmp("follow-unrelated");
    let text = "package Lib {\n\tpart def Wheel;\n}\n";
    let a = project(&dir, "a", "", "a.sysml", text);
    let b = project(&dir, "b", "", "b.sysml", text);
    let v1 = r#"{"version":1,"kind":"general","root":"Lib","sources":[],"nodes":[{"id":"n1","ref":"Lib::Wheel","x":0,"y":0}],"edges":[]}"#;
    let uri = |p: &std::path::Path| format!("file://{}", p.join("d.sysmld").display());
    let mut c = Client::start_folders(&[&a, &b], json!({"projects": true}));
    let r = c.request(
        "model/plan",
        json!({"project": a.to_string_lossy(),
            "intent": {"op": "rename", "id": "Lib::Wheel", "newName": "Tyre"},
            "diagrams": [{"uri": uri(&a), "text": v1}, {"uri": uri(&b), "text": v1}]}),
    );
    let u = r["plan"]["diagramUpdates"].as_array().unwrap();
    assert_eq!(u.len(), 1, "{r}");
    assert_eq!(u[0]["uri"], uri(&a).as_str());
    c.stop();
}

#[test]
fn f2_on_a_feature_without_a_name_changes_every_project_or_none() {
    let dir = tmp("follow-f2-implicit");
    let base = project(
        &dir,
        "base",
        "",
        "base.sysml",
        "package Lib {\n\tpart def Car { part motor; }\n\tpart def Truck :> Car { part :>> motor; }\n}\n",
    );
    let top = project(
        &dir,
        "top",
        "[dependencies]\nbase = { path = \"../base\" }\n",
        "top.sysml",
        "package Top {\n\tpart t : Lib::Truck;\n\tref part m :> t.motor;\n}\n",
    );
    let mut c = Client::start_folders(&[&base, &top], json!({"projects": true}));
    let ut = format!("file://{}", top.join("top.sysml").display());
    let r = c.try_request(
        "textDocument/rename",
        json!({"textDocument": {"uri": ut}, "position": {"line": 2, "character": 18}, "newName": "drive"}),
    );
    match r {
        Ok(v) => {
            let n: usize = v["changes"]
                .as_object()
                .unwrap()
                .values()
                .map(|e| e.as_array().unwrap().len())
                .sum();
            assert_eq!(n, 3, "{v}");
        }
        Err(e) => assert!(e.to_string().contains("no name of its own"), "{e}"),
    }
    c.stop();
}

// ---- two project folders with equal names (#995) ----

/// `lib` and `app` both declare package Core with Frame; `app` depends on `lib` and uses its Motor.
fn lib_app(tag: &str) -> (std::path::PathBuf, std::path::PathBuf, std::path::PathBuf) {
    let dir = tmp(tag);
    let lib = project(
        &dir,
        "lib",
        "",
        "lib.sysml",
        "package Core {\n\tpart def Motor {\n\t\tdoc /* some text */\n\t}\n\tpart def Frame;\n}\npackage Other;\n",
    );
    let app = project(
        &dir,
        "app",
        "[dependencies]\nlib = { path = \"../lib\" }\n",
        "app.sysml",
        "package Core {\n\tpart def Frame;\n\tpart def Body :> Frame;\n}\npackage Use {\n\tpart m : Core::Motor;\n}\n",
    );
    (dir, lib, app)
}

#[test]
fn find_replace_of_names_follows_into_dependents() {
    let (_d, lib, app) = lib_app("fr-follow");
    let mut c = Client::start_folders(&[&lib, &app], json!({"projects": true}));
    let r = c.request(
        "model/plan",
        json!({"project": lib.to_string_lossy(),
            "intent": {"op": "findReplace", "find": "Motor", "replace": "Engine"}}),
    );
    assert!(r.get("refused").is_none(), "{r}");
    assert_eq!(changed_files(&r), ["app.sysml", "lib.sysml"], "{r}");
    assert_eq!(r["followed"][0]["name"], "app", "{r}");
    assert_eq!(r["followed"][0]["references"], 1, "{r}");
    let p = c.request(
        "model/preview",
        json!({"project": lib.to_string_lossy(), "kind": "findReplace",
            "options": {"find": "Motor", "replace": "Engine"}}),
    );
    assert_eq!(p["dependents"][0]["name"], "app", "{p}");
    assert_eq!(p["dependents"][0]["references"], 1, "{p}");
    // Text only: nothing follows.
    let t = c.request(
        "model/plan",
        json!({"project": lib.to_string_lossy(),
            "intent": {"op": "findReplace", "find": "text", "replace": "words", "scope": "documentation"}}),
    );
    assert!(t.get("followed").is_none(), "{t}");
    c.stop();
}

#[test]
fn equal_names_in_two_projects_edit_the_named_one() {
    let (_d, lib, app) = lib_app("eq-names");
    let mut c = Client::start_folders(&[&lib, &app], json!({"projects": true}));
    let app_s = app.to_string_lossy().to_string();
    for (tool, args) in [
        (
            "sysml_rename_element",
            json!({"element": "Core::Frame", "newName": "Chassis"}),
        ),
        (
            "sysml_set_element_properties",
            json!({"element": "Core::Frame", "shortName": "fr"}),
        ),
        (
            "sysml_duplicate_element",
            json!({"element": "Core::Frame", "name": "Frame2"}),
        ),
        (
            "sysml_set_visibility",
            json!({"element": "Core::Frame", "visibility": "private"}),
        ),
        ("sysml_delete_element", json!({"element": "Core::Frame"})),
    ] {
        let r = c
            .try_request(
                "sysml/tool",
                json!({"name": tool, "project": app_s, "arguments": args, "trusted": true}),
            )
            .unwrap_or_else(|e| json!({"error": e}));
        let t = r.to_string();
        assert!(!t.contains("not loaded"), "{tool}: {t}");
        assert!(!t.contains("\"isError\":true"), "{tool}: {t}");
        assert!(!t.contains("lib.sysml"), "{tool}: {t}");
    }
    c.stop();
}

#[test]
fn a_move_names_the_references_that_break_in_other_projects() {
    let (_d, lib, app) = lib_app("mv-break");
    let mut c = Client::start_folders(&[&lib, &app], json!({"projects": true}));
    let r = c.request(
        "model/plan",
        json!({"project": lib.to_string_lossy(),
            "intent": {"op": "moveMember", "id": {"$el": "Core::Motor"}, "owner": {"$el": "Other"}}}),
    );
    assert!(r.get("refused").is_none(), "{r}");
    assert_eq!(changed_files(&r), ["lib.sysml"], "{r}");
    assert_eq!(r["followed"][0]["name"], "app", "{r}");
    assert_eq!(r["followed"][0]["uses"], 1, "{r}");
    c.stop();
}

#[test]
fn one_model_for_all_folders_never_writes_into_the_other_project() {
    let (_d, lib, app) = lib_app("one-model");
    let mut c = Client::start_folders(&[&lib, &app], json!({"projects": false}));
    let r = c
        .try_request(
            "sysml/tool",
            json!({"name": "sysml_create_element", "project": "lib", "trusted": true,
                "arguments": {"owner": "Core", "kind": "part def", "name": "Wheel"}}),
        )
        .unwrap_or_else(|e| json!({"error": e}));
    let t = r.to_string();
    assert!(
        !t.contains("app.sysml") || t.contains("\"isError\":true"),
        "{t}"
    );
    let bad = c
        .try_request(
            "sysml/tool",
            json!({"name": "sysml_create_element", "project": "nobody", "trusted": true,
                "arguments": {"owner": "Core", "kind": "part def", "name": "Wheel"}}),
        )
        .unwrap_or_else(|e| json!({"error": e}));
    assert!(
        bad.to_string().contains("isError\":true") || bad["error"].is_object(),
        "{bad}"
    );
    c.stop();
}

#[test]
fn f2_on_an_element_whose_name_a_dependency_has_too_changes_its_own_project_only() {
    let (_d, lib, app) = lib_app("f2-equal");
    let mut c = Client::start_folders(&[&lib, &app], json!({"projects": true}));
    // The declaration, a reference, and the declaration in lib: always the file of that project alone.
    for (root, file, line, character) in [
        (&app, "app.sysml", 1, 11),
        (&app, "app.sysml", 2, 20),
        (&lib, "lib.sysml", 4, 11),
    ] {
        let uri = format!("file://{}", root.join(file).display());
        let r = c
            .try_request(
                "textDocument/rename",
                json!({"textDocument": {"uri": uri}, "position": {"line": line, "character": character}, "newName": "Renamed"}),
            )
            .unwrap_or_else(|e| json!({"error": e}));
        let changed: Vec<&String> = r["changes"]
            .as_object()
            .map(|m| m.keys().collect())
            .unwrap_or_default();
        assert_eq!(changed, [&uri], "{file}:{line}: {r}");
    }
    c.stop();
}
