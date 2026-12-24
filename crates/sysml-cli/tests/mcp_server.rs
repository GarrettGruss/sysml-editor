//! End to end (design D128, D137): a real `sysml server --stdio` driven by a fake editor on stdio
//! that answers the reverse requests, and `sysml mcp` reaching it over the discovery socket.

mod schema;

use serde_json::{json, Value};
use std::io::{BufRead, BufReader, Write};
use std::path::{Path, PathBuf};
use std::process::{Child, ChildStdin, Command, Stdio};
use std::sync::{mpsc, Arc, Mutex};
use std::time::{Duration, Instant};

const SRC: &str = "package P {\n    part def A;\n}\n";

/// A `file:` URI the way the server forms it (`file:///C:/x` on Windows).
fn file_uri(p: &Path) -> String {
    let s = p.to_string_lossy().replace('\\', "/");
    if s.starts_with('/') {
        format!("file://{s}")
    } else {
        format!("file:///{s}")
    }
}

/// Drop the `\\?\` verbatim prefix `canonicalize` adds on Windows.
fn plain(p: PathBuf) -> PathBuf {
    match p.to_string_lossy().strip_prefix(r"\\?\") {
        Some(s) => PathBuf::from(s),
        None => p,
    }
}

struct Ws(PathBuf);

impl Ws {
    fn new(tag: &str) -> Ws {
        let p = std::env::temp_dir().join(format!("sysml-mcpsrv-{}-{tag}", std::process::id()));
        let _ = std::fs::remove_dir_all(&p);
        std::fs::create_dir_all(&p).unwrap();
        std::fs::write(p.join("a.sysml"), SRC).unwrap();
        Ws(plain(std::fs::canonicalize(&p).unwrap()))
    }
    fn path(&self) -> &str {
        self.0.to_str().unwrap()
    }
    fn uri(&self) -> String {
        file_uri(&self.0.join("a.sysml"))
    }
}

impl Ws {
    /// A folder that another `Ws` deletes.
    fn leak(self) -> std::mem::ManuallyDrop<Ws> {
        std::mem::ManuallyDrop::new(self)
    }
}

impl Drop for Ws {
    fn drop(&mut self) {
        let _ = std::fs::remove_dir_all(&self.0);
    }
}

fn frame(r: &mut impl BufRead) -> Option<Value> {
    let mut len = 0;
    loop {
        let mut l = String::new();
        if r.read_line(&mut l).ok()? == 0 {
            return None;
        }
        if l.trim().is_empty() {
            break;
        }
        if let Some(v) = l.trim().strip_prefix("Content-Length:") {
            len = v.trim().parse().unwrap();
        }
    }
    let mut b = vec![0; len];
    r.read_exact(&mut b).ok()?;
    serde_json::from_slice(&b).ok()
}

fn send(w: &mut impl Write, v: &Value) {
    let b = v.to_string();
    write!(w, "Content-Length: {}\r\n\r\n{b}", b.len()).unwrap();
    w.flush().unwrap();
}

/// Apply byte-offset edits of one document.
fn apply(text: &str, edits: &[Value]) -> String {
    let mut es: Vec<&Value> = edits.iter().collect();
    es.sort_by_key(|e| std::cmp::Reverse(e["range"]["start"].as_u64().unwrap()));
    let mut out = text.to_string();
    for e in es {
        let (s, t) = (
            e["range"]["start"].as_u64().unwrap() as usize,
            e["range"]["end"].as_u64().unwrap() as usize,
        );
        out.replace_range(s..t, e["newText"].as_str().unwrap());
    }
    out
}

/// A fake editor: the LSP client of a real server. With `reverse` it answers `sysml/applyPlan`
/// (applies the plan to its buffer, saves it, tells the server) and `sysml/uiTool`.
struct Editor {
    child: Child,
    stdin: Arc<Mutex<ChildStdin>>,
    responses: mpsc::Receiver<Value>,
    reverse_seen: Arc<Mutex<Vec<Value>>>,
    next: i64,
}

impl Editor {
    fn start(ws: &Ws, reverse: bool, buffer: Option<&str>) -> Editor {
        let opts = if reverse {
            json!({ "reverseRequests": true, "trusted": true })
        } else {
            json!({})
        };
        Editor::start_with(ws, opts, buffer)
    }

    fn start_with(ws: &Ws, opts: Value, buffer: Option<&str>) -> Editor {
        let mut child = Command::new(env!("CARGO_BIN_EXE_sysml"))
            .args(["server", "--stdio"])
            .current_dir(&ws.0)
            .env("SYSML_NO_CACHE", "1")
            .env_remove("SYSML_WORKSPACE_TRUSTED")
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .stderr(Stdio::inherit())
            .spawn()
            .unwrap();
        let stdin = Arc::new(Mutex::new(child.stdin.take().unwrap()));
        let mut out = BufReader::new(child.stdout.take().unwrap());
        let (tx, rx) = mpsc::channel();
        let seen = Arc::new(Mutex::new(Vec::new()));
        let buf = Arc::new(Mutex::new(buffer.unwrap_or(SRC).to_string()));
        {
            let stdin = stdin.clone();
            let seen = seen.clone();
            let path = ws.0.join("a.sysml");
            let uri = ws.uri();
            let drop_manifests: Vec<PathBuf> = opts["testDropManifests"]
                .as_array()
                .into_iter()
                .flatten()
                .map(|m| PathBuf::from(m.as_str().unwrap()))
                .collect();
            std::thread::spawn(move || {
                while let Some(m) = frame(&mut out) {
                    let (Some(method), Some(id)) = (m["method"].as_str(), m.get("id")) else {
                        if m.get("method").is_none() {
                            let _ = tx.send(m);
                        }
                        continue;
                    };
                    seen.lock().unwrap().push(m.clone());
                    let result = match method {
                        // The manifests go away while the plan is with the editor, which refuses it.
                        "sysml/applyPlan" if !drop_manifests.is_empty() => {
                            let mut changes = Vec::new();
                            for m in &drop_manifests {
                                std::fs::remove_file(m).unwrap();
                                changes.push(json!({ "uri": file_uri(m), "type": 3 }));
                            }
                            send(
                                &mut *stdin.lock().unwrap(),
                                &json!({ "jsonrpc": "2.0",
                                    "method": "workspace/didChangeWatchedFiles",
                                    "params": { "changes": changes } }),
                            );
                            json!({ "ok": false, "reason": "not now" })
                        }
                        "sysml/applyPlan" => {
                            let edits = m["params"]["plan"]["edits"].as_array().unwrap().clone();
                            let mut b = buf.lock().unwrap();
                            *b = apply(&b, &edits);
                            std::fs::write(&path, b.as_str()).unwrap();
                            let mut w = stdin.lock().unwrap();
                            send(
                                &mut *w,
                                &json!({ "jsonrpc": "2.0", "method": "textDocument/didChange",
                                    "params": { "textDocument": { "uri": uri, "version": 2 },
                                                "contentChanges": [{ "text": b.as_str() }] } }),
                            );
                            json!({ "ok": true })
                        }
                        "sysml/uiTool" if m["params"]["name"] == "sysml_build_diagrams" => json!({
                            "text": "built",
                            "isError": false,
                            "structured": {
                                "ok": false,
                                "summary": "2 diagrams: 1 ok (1 laid out), 1 FAIL",
                                "lines": [
                                    "FAIL d2.sysmld nodes=3 crossings=14 laid out - crossings: 14 line crossings",
                                    "2 diagrams: 1 ok (1 laid out), 1 FAIL"
                                ],
                            },
                        }),
                        "sysml/uiTool" => json!({
                            "text": format!("ui from editor: {}", m["params"]["name"].as_str().unwrap()),
                            "isError": false,
                        }),
                        _ => Value::Null,
                    };
                    let mut w = stdin.lock().unwrap();
                    send(
                        &mut *w,
                        &json!({ "jsonrpc": "2.0", "id": id, "result": result }),
                    );
                }
            });
        }
        let mut e = Editor {
            child,
            stdin,
            responses: rx,
            reverse_seen: seen,
            next: 0,
        };
        e.request(
            "initialize",
            json!({ "capabilities": {}, "initializationOptions": opts,
                    "workspaceFolders": [{ "uri": file_uri(&ws.0), "name": "w" }] }),
        );
        e.notify("initialized", json!({}));
        if let Some(text) = buffer {
            e.notify(
                "textDocument/didOpen",
                json!({ "textDocument": { "uri": ws.uri(), "languageId": "sysml",
                                          "version": 1, "text": text } }),
            );
        }
        e
    }

    fn notify(&mut self, method: &str, params: Value) {
        let mut w = self.stdin.lock().unwrap();
        send(
            &mut *w,
            &json!({ "jsonrpc": "2.0", "method": method, "params": params }),
        );
    }

    fn request(&mut self, method: &str, params: Value) -> Value {
        self.next += 1;
        let id = self.next;
        {
            let mut w = self.stdin.lock().unwrap();
            send(
                &mut *w,
                &json!({ "jsonrpc": "2.0", "id": id, "method": method, "params": params }),
            );
        }
        loop {
            let r = self
                .responses
                .recv_timeout(Duration::from_secs(60))
                .expect("response");
            if r["id"] == id {
                return r;
            }
        }
    }

    fn pid(&self) -> u32 {
        self.child.id()
    }

    fn stop(mut self) {
        self.request("shutdown", Value::Null);
        self.notify("exit", Value::Null);
        let _ = self.child.wait();
    }
}

impl Drop for Editor {
    fn drop(&mut self) {
        let _ = self.child.kill();
        let _ = self.child.wait();
    }
}

/// Wait until the server of `pid` has written its discovery record with a socket.
fn wait_record(ws: &Path, pid: u32) -> Value {
    let start = Instant::now();
    loop {
        if let Ok(rd) = std::fs::read_dir(ws.join(".sysml")) {
            for e in rd.flatten() {
                let n = e.file_name().to_string_lossy().to_string();
                if !n.starts_with("server") || !n.ends_with(".json") {
                    continue;
                }
                if let Some(v) = std::fs::read_to_string(e.path())
                    .ok()
                    .and_then(|t| serde_json::from_str::<Value>(&t).ok())
                {
                    if v["pid"] == pid && v["socket"].is_string() {
                        return v;
                    }
                }
            }
        }
        assert!(
            start.elapsed() < Duration::from_secs(30),
            "no discovery record"
        );
        std::thread::sleep(Duration::from_millis(20));
    }
}

struct Mcp {
    child: Child,
    stdin: ChildStdin,
    out: BufReader<std::process::ChildStdout>,
    id: i64,
}

impl Mcp {
    fn start(ws: &Ws) -> Mcp {
        let mut child = Command::new(env!("CARGO_BIN_EXE_sysml"))
            .args(["mcp", "--workspace", ws.path()])
            .env_remove("SYSML_SERVER_PID")
            .env_remove("SYSML_WORKSPACE_TRUSTED")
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
        m.request("initialize", json!({ "protocolVersion": "2025-06-18" }));
        m
    }

    fn request(&mut self, method: &str, params: Value) -> Value {
        self.id += 1;
        let msg = json!({ "jsonrpc": "2.0", "id": self.id, "method": method, "params": params });
        writeln!(self.stdin, "{msg}").unwrap();
        let mut line = String::new();
        self.out.read_line(&mut line).unwrap();
        serde_json::from_str(&line).expect("one JSON line")
    }

    fn tool(&mut self, name: &str, args: Value) -> Value {
        self.request("tools/call", json!({ "name": name, "arguments": args }))["result"].clone()
    }
}

impl Drop for Mcp {
    fn drop(&mut self) {
        let _ = self.child.kill();
        let _ = self.child.wait();
    }
}

fn text(r: &Value) -> String {
    r["content"][0]["text"].as_str().unwrap_or("").to_string()
}

#[test]
fn editor_attached_unsaved_buffer_write_and_ui() {
    let ws = Ws::new("attached");
    let unsaved = "package P {\n    part def A;\n    part def Unsaved;\n}\n";
    let ed = Editor::start(&ws, true, Some(unsaved));
    let rec = wait_record(&ws.0, ed.pid());
    let sock = rec["socket"].as_str().unwrap().to_string();
    // The socket is the user's only.
    #[cfg(windows)]
    assert!(sock.starts_with(r"\\.\pipe\sysml-"), "{sock}");
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        let mode = std::fs::metadata(&sock).unwrap().permissions().mode();
        assert_eq!(mode & 0o077, 0, "socket mode {mode:o}");
        let dir = Path::new(&sock).parent().unwrap();
        assert_eq!(
            std::fs::metadata(dir).unwrap().permissions().mode() & 0o077,
            0
        );
    }

    // Two socket clients at once see the same state, unsaved buffer included.
    let mut m = Mcp::start(&ws);
    let mut m2 = Mcp::start(&ws);
    let r = m.tool(
        "sysml_get_element",
        json!({ "qualifiedName": "P::Unsaved" }),
    );
    assert_ne!(r["isError"], true, "{r}");
    let r = m2.tool(
        "sysml_get_element",
        json!({ "qualifiedName": "P::Unsaved" }),
    );
    assert_ne!(r["isError"], true, "{r}");

    // A write tool goes back to the editor as `sysml/applyPlan`; the editor saved it.
    let r = m.tool(
        "sysml_rename_element",
        json!({ "element": "P::A", "newName": "Body" }),
    );
    assert_ne!(r["isError"], true, "{r}");
    let seen = ed.reverse_seen.lock().unwrap().clone();
    assert!(
        seen.iter()
            .any(|s| s["method"] == "sysml/applyPlan"
                && s["params"]["tool"] == "sysml_rename_element"),
        "{seen:?}"
    );
    let disk = std::fs::read_to_string(ws.0.join("a.sysml")).unwrap();
    assert!(
        disk.contains("part def Body") && disk.contains("Unsaved"),
        "{disk}"
    );
    // The next read (other client) sees the change.
    let r = m2.tool("sysml_get_element", json!({ "qualifiedName": "P::Body" }));
    assert_ne!(r["isError"], true, "{r}");

    // UI tools are forwarded to the editor.
    let r = m.tool("sysml_ui_state", json!({}));
    assert_eq!(text(&r), "ui from editor: sysml_ui_state", "{r}");

    drop(m);
    drop(m2);
    ed.stop();
    // The record is cleaned on exit, the socket removed.
    assert!(!ws.0.join(".sysml/server.json").exists());
    assert!(!Path::new(&sock).exists());
}

#[test]
fn no_editor_attached_refuses_ui_and_writes_to_disk() {
    let ws = Ws::new("detached");
    let ed = Editor::start(&ws, false, None);
    wait_record(&ws.0, ed.pid());
    let mut m = Mcp::start(&ws);
    let r = m.tool("sysml_ui_state", json!({}));
    assert_eq!(r["isError"], true, "{r}");
    assert!(text(&r).contains("VS Code must be open"), "{}", text(&r));
    // The server applies the plan to disk itself and keeps the IDs.
    let r = m.tool(
        "sysml_create_element",
        json!({ "owner": "P", "kind": "part def", "name": "Wheel" }),
    );
    assert_ne!(r["isError"], true, "{r}");
    assert!(std::fs::read_to_string(ws.0.join("a.sysml"))
        .unwrap()
        .contains("part def Wheel"));
    let r = m.tool("sysml_get_element", json!({ "qualifiedName": "P::Wheel" }));
    assert_ne!(r["isError"], true, "{r}");
    assert!(ed.reverse_seen.lock().unwrap().is_empty());
    // A file written from outside just before the call: the server's older text never replaces it.
    let p = ws.0.join("a.sysml");
    let outside = std::fs::read_to_string(&p)
        .unwrap()
        .replace("package P {", "package P {\n    part def Outside;");
    std::fs::write(&p, &outside).unwrap();
    let call = json!({ "owner": "P", "kind": "part def", "name": "Hub" });
    let mut r = m.tool("sysml_create_element", call.clone());
    if r["isError"] == true {
        assert!(text(&r).contains("differs from the text"), "{r}");
        assert_eq!(std::fs::read_to_string(&p).unwrap(), outside);
        r = m.tool("sysml_create_element", call);
    }
    assert_ne!(r["isError"], true, "{r}");
    let now = std::fs::read_to_string(&p).unwrap();
    assert!(
        now.contains("part def Outside;") && now.contains("part def Hub"),
        "{now}"
    );
    drop(m);
    ed.stop();
    let ids = std::fs::read_to_string(ws.0.join(".sysml/ids.json")).unwrap();
    assert!(ids.contains("Wheel"), "{ids}");
}

#[test]
fn two_servers_on_one_workspace_exit_4() {
    let ws = Ws::new("two");
    let a = Editor::start(&ws, true, None);
    wait_record(&ws.0, a.pid());
    let b = Editor::start(&ws, true, None);
    wait_record(&ws.0, b.pid());
    let out = Command::new(env!("CARGO_BIN_EXE_sysml"))
        .args(["mcp", "--workspace", ws.path()])
        .env_remove("SYSML_SERVER_PID")
        .stdin(Stdio::null())
        .output()
        .unwrap();
    assert_eq!(out.status.code(), Some(4));
    let err = String::from_utf8_lossy(&out.stderr);
    assert!(
        err.contains(&format!("pid {}", a.pid())) && err.contains(&format!("pid {}", b.pid())),
        "{err}"
    );
    a.stop();
    b.stop();
}

/// `sysml apply --ops` with the ops file `ops`, as the CLI user would run it.
fn cli_apply(ws: &Ws, ops: &Value) -> (i32, Value) {
    let f = ws.0.join("ops.json");
    std::fs::write(&f, ops.to_string()).unwrap();
    let out = Command::new(env!("CARGO_BIN_EXE_sysml"))
        .args(["apply", "--ops", f.to_str().unwrap(), "--format", "json"])
        .args(["--workspace", ws.path()])
        .env_remove("SYSML_SERVER_PID")
        .env_remove("SYSML_WORKSPACE_TRUSTED")
        .output()
        .unwrap();
    let _ = std::fs::remove_file(f);
    (
        out.status.code().unwrap(),
        serde_json::from_slice(&out.stdout).unwrap_or(Value::Null),
    )
}

#[test]
fn apply_through_an_attached_editor_is_one_transaction_on_the_open_buffer() {
    let ws = Ws::new("apply-attached");
    let unsaved = "package P {\n    part def A;\n    part def Unsaved;\n}\n";
    let ed = Editor::start(&ws, true, Some(unsaved));
    wait_record(&ws.0, ed.pid());
    let (c, v) = cli_apply(
        &ws,
        &json!([
            {"tool": "sysml_create_element", "args": {"owner": "P", "kind": "part def", "name": "Wheel"}},
            {"tool": "sysml_create_element", "args": {"owner": "P::Wheel", "kind": "attribute", "name": "radius"}},
        ]),
    );
    assert_eq!(c, 0, "{v}");
    assert_eq!(v["data"]["written"], true);
    assert_eq!(v["data"]["operations"].as_array().unwrap().len(), 2);
    // One reverse request carries the whole transaction, planned on the unsaved buffer.
    let seen = ed.reverse_seen.lock().unwrap().clone();
    let plans: Vec<&Value> = seen
        .iter()
        .filter(|s| s["method"] == "sysml/applyPlan")
        .collect();
    assert_eq!(plans.len(), 1, "{seen:?}");
    assert_eq!(plans[0]["params"]["tool"], "sysml/applyOps");
    let disk = std::fs::read_to_string(ws.0.join("a.sysml")).unwrap();
    assert!(
        disk.contains("Unsaved") && disk.contains("part def Wheel") && disk.contains("radius"),
        "{disk}"
    );
    ed.stop();
}

#[test]
fn apply_failure_through_a_server_changes_nothing() {
    let ws = Ws::new("apply-fail");
    let ed = Editor::start(&ws, true, None);
    wait_record(&ws.0, ed.pid());
    let (c, v) = cli_apply(
        &ws,
        &json!([
            {"tool": "sysml_create_element", "args": {"owner": "P", "kind": "part def", "name": "Wheel"}},
            {"tool": "sysml_create_element", "args": {"owner": "P::Nope", "kind": "part", "name": "x"}},
        ]),
    );
    assert_eq!(c, 1, "{v}");
    assert_eq!(v["data"]["written"], false);
    assert_eq!(v["data"]["failed"]["index"], 2);
    assert!(ed
        .reverse_seen
        .lock()
        .unwrap()
        .iter()
        .all(|s| s["method"] != "sysml/applyPlan"));
    assert_eq!(std::fs::read_to_string(ws.0.join("a.sysml")).unwrap(), SRC);
    ed.stop();
}

#[test]
fn apply_through_a_server_without_an_editor_writes_to_disk_and_keeps_ids() {
    let ws = Ws::new("apply-detached");
    let ed = Editor::start(&ws, false, None);
    wait_record(&ws.0, ed.pid());
    let (c, v) = cli_apply(
        &ws,
        &json!([
            {"tool": "sysml_create_element", "args": {"owner": "P", "kind": "part def", "name": "Wheel"}},
            {"tool": "sysml_create_element", "args": {"owner": "P::Wheel", "kind": "attribute", "name": "radius"}},
        ]),
    );
    assert_eq!(c, 0, "{v}");
    let disk = std::fs::read_to_string(ws.0.join("a.sysml")).unwrap();
    assert!(
        disk.contains("part def Wheel") && disk.contains("radius"),
        "{disk}"
    );
    assert!(ed.reverse_seen.lock().unwrap().is_empty());
    ed.stop();
    let ids = std::fs::read_to_string(ws.0.join(".sysml/ids.json")).unwrap();
    assert!(ids.contains("Wheel") && ids.contains("radius"), "{ids}");
}

#[test]
fn apply_with_two_servers_and_no_choice_exits_4() {
    let ws = Ws::new("apply-two");
    let a = Editor::start(&ws, true, None);
    wait_record(&ws.0, a.pid());
    let b = Editor::start(&ws, true, None);
    wait_record(&ws.0, b.pid());
    let (c, _) = cli_apply(
        &ws,
        &json!([{"tool": "sysml_get_element", "args": {"qualifiedName": "P"}}]),
    );
    assert_eq!(c, 4);
    a.stop();
    b.stop();
}

/// Two projects `a` and `b` with the same names below the workspace folder, and a server that
/// keeps them apart.
fn two_projects(tag: &str) -> (Ws, Editor, impl Fn(&str) -> String) {
    let ws = Ws::new(tag);
    std::fs::remove_file(ws.0.join("a.sysml")).unwrap();
    for n in ["a", "b"] {
        let d = ws.0.join(n);
        std::fs::create_dir_all(&d).unwrap();
        let toml = format!("[project]\nname = \"p{n}\"\nversion = \"0.1.0\"\n");
        std::fs::write(d.join("sysml.toml"), toml).unwrap();
        let text = format!("package Same {{ part def X; }}\npackage P{n} {{ part def Y; }}\n");
        std::fs::write(d.join("m.sysml"), text).unwrap();
    }
    let (ed, model) = open_projects(&ws, json!({ "projects": true }));
    (ws, ed, model)
}

fn open_projects(ws: &Ws, opts: Value) -> (Editor, impl Fn(&str) -> String) {
    let ed = Editor::start_with(ws, opts, None);
    wait_record(&ws.0, ed.pid());
    let root = ws.0.clone();
    let model = move |n: &str| std::fs::read_to_string(root.join(n).join("m.sysml")).unwrap();
    (ed, model)
}

#[test]
fn mcp_writes_land_in_the_project_the_agent_names() {
    let (ws, ed, model) = two_projects("mcp-projects");
    let in_a = Ws(ws.0.join("a"));
    let mut m = Mcp::start(&in_a);
    let new = |name: &str| json!({ "owner": "Same", "kind": "part def", "name": name });
    // The agent's `project` wins over the folder `sysml mcp` was started in.
    let mut args = new("ToB");
    args["project"] = json!("pb");
    let r = m.tool("sysml_create_element", args);
    assert!(text(&r).contains("Project: pb"), "{r}");
    assert!(model("b").contains("ToB") && !model("a").contains("ToB"));
    let r = m.tool("sysml_create_element", new("ToA"));
    assert_ne!(r["isError"], true, "{r}");
    assert!(model("a").contains("ToA") && !model("b").contains("ToA"));
    drop(m);
    // Started in the parent folder nothing decides between equal names.
    let (a, b) = (model("a"), model("b"));
    let mut m = Mcp::start(&ws);
    let r = m.tool("sysml_create_element", new("Lost"));
    assert_eq!(r["isError"], true, "{r}");
    assert!(text(&r).contains("project-ambiguous"), "{r}");
    assert_eq!((a, b), (model("a"), model("b")));
    drop(m);
    ed.stop();
    std::mem::forget(in_a);
}

#[test]
fn apply_is_one_transaction_in_one_project() {
    let (ws, ed, model) = two_projects("apply-projects");
    let op = |owner: &str, project: Option<&str>| {
        let mut args = json!({ "owner": owner, "kind": "part def", "name": "N" });
        if let Some(p) = project {
            args["project"] = json!(p);
        }
        json!({ "tool": "sysml_create_element", "args": args })
    };
    let before = (model("a"), model("b"));
    for ops in [
        json!([op("Pa", None), op("Pb", None)]),
        json!([op("Same", Some("pa")), op("Same", Some("pb"))]),
        json!([op("Same", None)]),
    ] {
        let (code, v) = cli_apply(&ws, &ops);
        assert_ne!(code, 0, "{v}");
        assert!(v.to_string().contains("project-ambiguous"), "{v}");
        assert_eq!((model("a"), model("b")), before);
    }
    let (code, v) = cli_apply(&ws, &json!([op("Pb", None), op("Same", None)]));
    assert_eq!(code, 0, "{v}");
    assert_eq!(model("a"), before.0);
    assert_eq!(model("b").matches("part def N").count(), 2);
    // In the folder of a project, an operation that gives another project is not run here.
    let in_a = Ws(ws.0.join("a"));
    let ops = json!([op("Same", None), op("Same", Some("pb"))]);
    let (code, v) = cli_apply(&in_a, &ops);
    assert_ne!(code, 0, "{v}");
    assert_eq!(model("a"), before.0);
    ed.stop();
    // Without a server only the project here can be used.
    let (code, v) = cli_apply(&in_a, &json!([op("Same", Some("pb"))]));
    assert_ne!(code, 0, "{v}");
    assert!(v.to_string().contains("No SysML server"), "{v}");
    assert_eq!(model("a"), before.0);
    std::mem::forget(in_a);
}

#[test]
fn projects_that_go_away_while_an_edit_is_with_the_editor_do_no_harm() {
    let (ws, ed, _) = two_projects("inflight");
    ed.stop();
    let gone: Vec<PathBuf> = ["a", "b"].map(|n| ws.0.join(n).join("sysml.toml")).into();
    let (mut ed, model) = open_projects(
        &ws,
        json!({ "projects": true, "reverseRequests": true, "trusted": true, "testDropManifests": gone }),
    );
    let before = (model("a"), model("b"));
    let op = json!([{ "tool": "sysml_create_element",
        "args": { "owner": "Pb", "kind": "part def", "name": "N", "project": "pb" } }]);
    let (code, v) = cli_apply(&ws, &op);
    assert_eq!(code, 1, "{v}");
    assert!(v.to_string().contains("not now"), "{v}");
    assert_eq!(before, (model("a"), model("b")));
    // The server lives on with one model, which has the files of both.
    let r = ed.request("model/tree", json!({}));
    assert_eq!(r["result"]["nodes"].as_array().unwrap().len(), 4, "{r}");
    ed.stop();
}

fn cli_build(ws: &Ws, extra: &[&str]) -> (i32, Value) {
    let out = Command::new(env!("CARGO_BIN_EXE_sysml"))
        .args(["diagrams", "build", "--format", "json"])
        .args(extra)
        .args(["--workspace", ws.path()])
        .env_remove("SYSML_SERVER_PID")
        .env_remove("SYSML_WORKSPACE_TRUSTED")
        .output()
        .unwrap();
    (
        out.status.code().unwrap(),
        serde_json::from_slice(&out.stdout).unwrap_or(Value::Null),
    )
}

const LIST: &str = "[[diagram]]\npath = \"d.sysmld\"\nkind = \"general\"\nroot = \"P\"\n";

#[test]
fn diagrams_build_goes_to_the_editor_that_is_open_on_the_project() {
    let ws = Ws::new("build-attached");
    std::fs::write(ws.0.join("diagrams.toml"), LIST).unwrap();
    let ed = Editor::start(&ws, true, None);
    wait_record(&ws.0, ed.pid());
    let (c, v) = cli_build(&ws, &["--force", "d*", "--replace-placed"]);
    // The editor's answer is printed as it is, and the exit code says the bar was missed.
    assert_eq!(c, 1, "{v}");
    assert_eq!(v["data"]["lines"].as_array().unwrap().len(), 2, "{v}");
    schema::assert_answer("diagrams build", &v, Some("DiagramsResult"));
    let seen = ed.reverse_seen.lock().unwrap().clone();
    let call = seen
        .iter()
        .find(|s| s["method"] == "sysml/uiTool")
        .unwrap_or_else(|| panic!("{seen:?}"));
    assert_eq!(call["params"]["name"], "sysml_build_diagrams");
    assert_eq!(call["params"]["arguments"]["force"], true);
    assert_eq!(call["params"]["arguments"]["replacePlaced"], true);
    assert_eq!(call["params"]["arguments"]["paths"], json!(["d*"]));
    // Nothing was written by the CLI itself: the editor owns the files.
    assert!(!ws.0.join("d.sysmld").exists());
    ed.stop();
}

/// What the editor runs for a socket call gets the project of the call, or the call is refused.
#[test]
fn a_tool_handed_to_the_editor_names_its_project() {
    let (ws, ed, _) = two_projects("build-projects");
    ed.stop();
    let opts = json!({"projects": true, "reverseRequests": true, "trusted": true});
    let (ed, _) = open_projects(&ws, opts);
    let mut mcp = Mcp::start(&ws);
    let r = mcp.tool("sysml_build_diagrams", json!({}));
    assert!(text(&r).contains("project-ambiguous"), "{r}");
    assert!(ed.reverse_seen.lock().unwrap().is_empty());
    let r = mcp.tool("sysml_build_diagrams", json!({"project": "pb"}));
    assert!(text(&r).contains("built"), "{r}");
    let seen = ed.reverse_seen.lock().unwrap().clone();
    let root = seen[0]["params"]["arguments"]["project"].as_str().unwrap();
    assert!(
        Path::new(root).is_absolute() && root.ends_with('b'),
        "{root}"
    );
    drop(mcp);
    ed.stop();
}

#[test]
fn diagrams_build_through_a_server_without_an_editor_writes_the_files_and_exits_3() {
    let ws = Ws::new("build-detached");
    std::fs::write(ws.0.join("diagrams.toml"), LIST).unwrap();
    let ed = Editor::start(&ws, false, None);
    wait_record(&ws.0, ed.pid());
    let (c, v) = cli_build(&ws, &[]);
    assert_eq!(c, 3, "{v}");
    assert_eq!(v["data"]["needsLayout"], json!(["d.sysmld"]), "{v}");
    assert!(ws.0.join("d.sysmld").exists());
    assert!(ed.reverse_seen.lock().unwrap().is_empty());
    ed.stop();
}

fn cli_read(ws: &Ws, args: &[&str]) -> (i32, Value) {
    let out = Command::new(env!("CARGO_BIN_EXE_sysml"))
        .args(args)
        .args(["--format", "json", "--workspace", ws.path()])
        .env_remove("SYSML_SERVER_PID")
        .output()
        .unwrap();
    (
        out.status.code().unwrap(),
        serde_json::from_slice(&out.stdout).unwrap_or(Value::Null),
    )
}

#[test]
fn query_and_validate_see_the_unsaved_buffer_of_a_real_server() {
    let ws = Ws::new("readlive");
    let unsaved = "package P {\n    part def A;\n    part def Unsaved;\n    part def B {\n}\n";
    let ed = Editor::start(&ws, true, Some(unsaved));
    wait_record(&ws.0, ed.pid());
    let (c, v) = cli_read(&ws, &["query", "--name", "Unsaved"]);
    assert_eq!(c, 0, "{v}");
    assert_eq!(
        v["data"]["matches"][0]["qualifiedName"], "P::Unsaved",
        "{v}"
    );
    let (c, v) = cli_read(&ws, &["validate"]);
    assert_eq!(c, 1, "{v}");
    assert!(v["diagnostics"].to_string().contains("syntax-error"), "{v}");
    assert_eq!(v["data"]["unsaved"], json!(["a.sysml"]), "{v}");
    assert_eq!(std::fs::read_to_string(ws.0.join("a.sysml")).unwrap(), SRC);
    let (c, v) = cli_read(&ws, &["query", "--name", "A", "--pid", "999999999"]);
    assert_eq!(c, 4, "{v}");
    drop(ed);
}

impl Editor {
    fn open(&mut self, p: &Path, text: &str) {
        self.notify(
            "textDocument/didOpen",
            json!({ "textDocument": { "uri": file_uri(p), "languageId": "sysml",
                                      "version": 1, "text": text } }),
        );
        self.sync();
    }
    fn change(&mut self, p: &Path, text: &str) {
        self.notify(
            "textDocument/didChange",
            json!({ "textDocument": { "uri": file_uri(p), "version": 2 },
                    "contentChanges": [{ "text": text }] }),
        );
        self.sync();
    }
    /// The server has handled everything sent before.
    fn sync(&mut self) {
        self.request("sysml/projects", json!({}));
    }
}

fn found(ws: &Ws, name: &str) -> Vec<(String, String)> {
    let (c, v) = cli_read(ws, &["query", "--name", name]);
    assert_eq!(c, 0, "{v}");
    let s = |m: &Value, k: &str| m[k].as_str().unwrap().to_string();
    v["data"]["matches"]
        .as_array()
        .unwrap()
        .iter()
        .map(|m| (s(m, "id"), s(m, "file")))
        .collect()
}

/// CLI-07.2 with an editor: both read its unsaved text, so the lines are those of the editor.
#[test]
fn query_and_get_element_report_the_same_facts_of_unsaved_text() {
    let ws = Ws::new("samefacts");
    let unsaved =
        "\n\npackage P {\n    part def A;\n    part def Unsaved {\n        part q;\n    }\n}\n";
    let ed = Editor::start(&ws, true, Some(unsaved));
    wait_record(&ws.0, ed.pid());
    let mut m = Mcp::start(&ws);
    let r = m.tool(
        "sysml_get_element",
        json!({ "qualifiedName": "P::Unsaved" }),
    );
    let e = &r["structuredContent"]["elements"][0];
    let (c, v) = cli_read(&ws, &["query", "--qualified-name", "P::Unsaved"]);
    assert_eq!(c, 0, "{v}");
    let f = &v["data"]["matches"][0];
    assert_eq!((&f["startLine"], &f["endLine"]), (&json!(5), &json!(7)));
    assert_eq!(f["keyword"], e["kind"]);
    for k in ["qualifiedName", "file", "startLine", "endLine"] {
        assert_eq!(f[k], e[k], "{k}: {f} {e}");
    }
    drop(m);
    ed.stop();
}

#[test]
fn reads_with_an_editor_take_only_its_unsaved_text() {
    let ws = Ws::new("readmix");
    std::fs::write(ws.0.join("z.sysml"), "package Z { part def Q; }\n").unwrap();
    cli_read(&ws, &["query", "--name", "A"]); // writes the IDs
    let all = [
        vec!["query", "--name", "*"],
        vec!["validate"],
        vec!["validate", "z.sysml", "a.sysml"],
    ];
    let before: Vec<_> = all.iter().map(|a| cli_read(&ws, a)).collect();
    let mut ed = Editor::start(&ws, true, Some(SRC));
    wait_record(&ws.0, ed.pid());
    ed.sync();
    let with: Vec<_> = all.iter().map(|a| cli_read(&ws, a)).collect();
    assert_eq!(before, with);

    // Written on disk just now: the text on disk counts, for a closed file and for an open one
    // the editor has not read again yet.
    std::fs::write(ws.0.join("z.sysml"), "package Z { part def Fresh; }\n").unwrap();
    std::fs::write(ws.0.join("a.sysml"), "package P { part def Fresh; }\n").unwrap();
    assert_eq!(found(&ws, "Fresh").len(), 2);

    // The editor reads it again (a change without a save), then it is written once more.
    ed.change(&ws.0.join("a.sysml"), "package P { part def Fresh; }\n");
    std::fs::write(ws.0.join("a.sysml"), "package P { part def Newer; }\n").unwrap();
    assert_eq!(found(&ws, "Newer").len(), 1);

    // A document that is only in the editor, in the place its file will have; its ID stays.
    let new = ws.0.join("m.sysml");
    let text = "package M { part def OnlyHere; }\n";
    ed.open(&new, text);
    let one = found(&ws, "OnlyHere");
    assert_eq!(one[0].1, "m.sysml");
    assert_eq!(found(&ws, "OnlyHere"), one);
    let (c, v) = cli_read(&ws, &["validate", "m.sysml"]);
    assert_eq!((c, &v["data"]["unsaved"]), (0, &json!(["m.sysml"])), "{v}");
    std::fs::write(&new, text).unwrap();
    ed.notify(
        "textDocument/didSave",
        json!({ "textDocument": { "uri": file_uri(&new) } }),
    );
    ed.sync();
    assert_eq!(found(&ws, "OnlyHere"), one);

    // Unsaved edits of a file that is deleted on disk are still the editor's.
    ed.change(&new, "package M { part def Kept; }\n");
    std::fs::remove_file(&new).unwrap();
    assert_eq!(found(&ws, "Kept").len(), 1);
    ed.stop();
    assert_eq!(found(&ws, "Kept").len(), 0);
}

#[test]
fn reads_in_a_window_with_several_projects() {
    let (ws, mut ed, _) = two_projects("readprojects");
    let b = ws.0.join("b/m.sysml");
    let text = "package Same { part def X; }\npackage Pb { part def Unsaved; }\n";
    ed.open(&b, &std::fs::read_to_string(&b).unwrap());
    ed.change(&b, text);
    // From the folder above both, which is no project, and from each project.
    assert_eq!(found(&ws, "Unsaved")[0].1, "b/m.sysml");
    for (dir, n) in [("a", 0), ("b", 1)] {
        let (c, v) = cli_read(&Ws(ws.0.join(dir)).leak(), &["query", "--name", "Unsaved"]);
        assert_eq!(c, 0, "{v}");
        assert_eq!(v["data"]["matches"].as_array().unwrap().len(), n, "{v}");
        assert_eq!(v["data"].get("unsaved").is_some(), n == 1, "{v}");
    }
    ed.stop();
}

#[test]
fn a_folder_below_the_workspace_has_the_ids_of_the_workspace() {
    let ws = Ws::new("readbelow");
    let sub = ws.0.join("sub");
    std::fs::create_dir_all(&sub).unwrap();
    std::fs::write(sub.join("s.sysml"), "package S { part def Low; }\n").unwrap();
    let ed = Editor::start(&ws, true, None);
    wait_record(&ws.0, ed.pid());
    let whole = found(&ws, "Low");
    let part = found(&Ws(sub.clone()).leak(), "Low");
    assert_eq!(whole[0].0, part[0].0);
    assert!(!sub.join(".sysml").exists());
    ed.stop();
}

/// #1071: a record of a running process whose socket takes no connection is not "no server". The
/// command and `sysml mcp` stop with a message that says what to do and write nothing; a record of
/// a dead process is ignored and the work goes on disk.
#[cfg(target_os = "linux")]
#[test]
fn a_server_that_does_not_answer_is_not_the_same_as_no_server() {
    use std::os::unix::net::UnixListener;
    let ws = Ws::new("no-answer");
    let sock = ws.0.join("stale.sock");
    drop(UnixListener::bind(&sock).unwrap());
    let mut alive = Command::new("sleep").arg("120").spawn().unwrap();
    let ms = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap()
        .as_millis() as u64;
    let write = |pid: u32| {
        let rec = json!({
            "pid": pid, "extension": "t", "serverVersion": "0", "startedAt": "x",
            "startedMs": ms, "devHost": false, "socket": sock.to_str().unwrap(),
            "workspace": ws.path(), "transport": "stdio",
        });
        std::fs::create_dir_all(ws.0.join(".sysml")).unwrap();
        std::fs::write(ws.0.join(".sysml/server.json"), rec.to_string()).unwrap();
    };
    write(alive.id());
    let create = || {
        let out = Command::new(env!("CARGO_BIN_EXE_sysml"))
            .args(["create", "part", "wheel", "--in", "P", "--format", "json"])
            .args(["--workspace", ws.path()])
            .env_remove("SYSML_SERVER_PID")
            .env_remove("SYSML_WORKSPACE_TRUSTED")
            .output()
            .unwrap();
        (
            out.status.code().unwrap(),
            serde_json::from_slice::<Value>(&out.stdout).unwrap_or(Value::Null),
        )
    };
    let (code, v) = create();
    assert_eq!(code, 4, "{v}");
    assert!(v.to_string().contains("does not answer"), "{v}");
    let mut m = Mcp::start(&ws);
    let r = m.tool(
        "sysml_create_element",
        json!({ "owner": "P", "kind": "part def", "name": "Wheel" }),
    );
    assert_eq!(r["isError"], true, "{r}");
    assert!(text(&r).contains("does not answer"), "{r}");
    drop(m);
    assert_eq!(std::fs::read_to_string(ws.0.join("a.sysml")).unwrap(), SRC);
    assert!(
        ws.0.join(".sysml/server.json").exists(),
        "the record of a running server stays"
    );
    // The process dies: its record is ignored and removed, and the edit goes to the file.
    alive.kill().unwrap();
    alive.wait().unwrap();
    let (code, v) = create();
    assert_eq!(code, 0, "{v}");
    assert!(std::fs::read_to_string(ws.0.join("a.sysml"))
        .unwrap()
        .contains("wheel"));
    assert!(!ws.0.join(".sysml/server.json").exists());
}

/// CLI-14.1: `sysml mcp` started in a project whose own record is not there (yet) uses the server
/// of the folder above, as the commands do; before, it wrote the files behind the open editor.
#[test]
fn mcp_in_a_folder_without_a_record_uses_the_server_above() {
    let (ws, ed, model) = two_projects("mcp-above");
    let in_a = Ws(ws.0.join("a"));
    ed_wait_all(&ws, ed.pid());
    std::fs::remove_dir_all(in_a.0.join(".sysml")).unwrap();
    let mut m = Mcp::start(&in_a);
    // Only a server knows the other project.
    let r = m.tool(
        "sysml_create_element",
        json!({ "owner": "Same", "kind": "part def", "name": "ToB", "project": "pb" }),
    );
    assert!(text(&r).contains("Project: pb"), "{r}");
    assert!(model("b").contains("ToB") && !model("a").contains("ToB"));
    drop(m);
    ed.stop();
    std::mem::forget(in_a);
}

/// The records of the projects `a` and `b` are there too: they come after the one of the folder.
fn ed_wait_all(ws: &Ws, pid: u32) {
    for n in ["a", "b"] {
        wait_record(&ws.0.join(n), pid);
    }
}

/// CLI-14.2: a server that could not open a socket still has its editor.
#[test]
fn a_server_without_a_socket_is_not_worked_around() {
    let ws = Ws::new("no-socket");
    let ms = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap()
        .as_millis() as u64;
    let rec = json!({
        "pid": std::process::id(), "extension": "t", "serverVersion": "0", "startedAt": "x",
        "startedMs": ms, "devHost": false, "workspace": ws.path(), "transport": "stdio",
    });
    std::fs::create_dir_all(ws.0.join(".sysml")).unwrap();
    std::fs::write(ws.0.join(".sysml/server.json"), rec.to_string()).unwrap();
    let out = Command::new(env!("CARGO_BIN_EXE_sysml"))
        .args(["create", "part", "wheel", "--in", "P"])
        .args(["--workspace", ws.path()])
        .env_remove("SYSML_SERVER_PID")
        .output()
        .unwrap();
    assert_eq!(out.status.code(), Some(4));
    let mut m = Mcp::start(&ws);
    let r = m.tool(
        "sysml_create_element",
        json!({ "owner": "P", "kind": "part def", "name": "Wheel" }),
    );
    assert_eq!(r["isError"], true, "{r}");
    assert!(text(&r).contains("has no socket"), "{r}");
    assert_eq!(std::fs::read_to_string(ws.0.join("a.sysml")).unwrap(), SRC);
}

/// CLI-15.1 and CLI-15.2: a record of a server on the other side of a border does not lock the
/// files, and the answer of the command and of the tool says so.
#[test]
fn the_answer_says_that_a_server_on_the_other_side_was_not_asked() {
    let ws = Ws::new("other-side");
    let ms = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap()
        .as_millis() as u64;
    let rec = json!({
        "pid": 4_000_000, "extension": "t", "serverVersion": "0", "startedAt": "x",
        "startedMs": ms, "devHost": false, "workspace": ws.path(), "transport": "stdio",
        "host": "another-machine", "processStart": 1,
    });
    std::fs::create_dir_all(ws.0.join(".sysml")).unwrap();
    std::fs::write(ws.0.join(".sysml/server.json"), rec.to_string()).unwrap();
    let out = Command::new(env!("CARGO_BIN_EXE_sysml"))
        .args(["create", "part", "wheel", "--in", "P", "--format", "json"])
        .args(["--workspace", ws.path()])
        .env_remove("SYSML_SERVER_PID")
        .output()
        .unwrap();
    assert_eq!(out.status.code(), Some(0), "{out:?}");
    let v: Value = serde_json::from_slice(&out.stdout).unwrap();
    let note = v["note"].as_str().unwrap_or_default();
    assert!(
        note.contains("server.json") && note.contains("behind it"),
        "{v}"
    );
    assert!(std::fs::read_to_string(ws.0.join("a.sysml"))
        .unwrap()
        .contains("wheel"));
    // Also from a folder below the one with the record.
    std::fs::create_dir_all(ws.0.join("sub")).unwrap();
    std::fs::write(ws.0.join("sub/b.sysml"), "package Q {\n}\n").unwrap();
    let out = Command::new(env!("CARGO_BIN_EXE_sysml"))
        .args(["create", "part", "hub", "--in", "Q", "--format", "json"])
        .args(["--workspace", ws.0.join("sub").to_str().unwrap()])
        .env_remove("SYSML_SERVER_PID")
        .output()
        .unwrap();
    let v: Value = serde_json::from_slice(&out.stdout).unwrap();
    assert!(v["note"].is_string(), "{v}");
    let mut m = Mcp::start(&ws);
    let mut add = |name: &str| {
        m.tool(
            "sysml_create_element",
            json!({ "owner": "P", "kind": "part def", "name": name }),
        )
    };
    let r = add("Wheel");
    let items = r["content"].as_array().unwrap();
    assert!(
        !text(&r).contains("Note:"),
        "the answer stays as it is: {r}"
    );
    assert_eq!(items.len(), 2, "{r}");
    let note = items[1]["text"].as_str().unwrap();
    assert!(
        note.starts_with("Note: a SysML server in a container"),
        "{r}"
    );
    // Once, not with each call.
    let r = add("Tyre");
    assert_eq!(r["content"].as_array().unwrap().len(), 1, "{r}");
}

/// CLI-16.3: servers that start at the same moment are all found, also when a record of a dead
/// server lies there, and none leaves a file behind.
#[test]
fn servers_that_start_together_are_all_found_and_leave_nothing() {
    let ws = Ws::new("together");
    std::fs::create_dir_all(ws.0.join(".sysml")).unwrap();
    let dead = json!({
        "pid": 4_000_000, "extension": "t", "serverVersion": "0", "startedAt": "x",
        "startedMs": 1, "devHost": false, "workspace": ws.path(), "transport": "stdio",
    });
    std::fs::write(ws.0.join(".sysml/server.json"), dead.to_string()).unwrap();
    let editors: Vec<Editor> = std::thread::scope(|s| {
        let all: Vec<_> = (0..4)
            .map(|_| s.spawn(|| Editor::start(&ws, true, None)))
            .collect();
        all.into_iter().map(|t| t.join().unwrap()).collect()
    });
    for e in &editors {
        wait_record(&ws.0, e.pid());
    }
    let out = Command::new(env!("CARGO_BIN_EXE_sysml"))
        .args(["server", "status", "--format", "json", "--workspace"])
        .arg(ws.path())
        .output()
        .unwrap();
    let v: Value = serde_json::from_slice(&out.stdout).unwrap();
    let mut found: Vec<u64> = v["data"]["servers"]
        .as_array()
        .unwrap()
        .iter()
        .map(|s| s["pid"].as_u64().unwrap())
        .collect();
    let mut started: Vec<u64> = editors.iter().map(|e| u64::from(e.pid())).collect();
    found.sort_unstable();
    started.sort_unstable();
    assert_eq!(found, started, "{v}");
    std::thread::scope(|s| {
        for e in editors {
            s.spawn(|| e.stop());
        }
    });
    let left: Vec<String> = std::fs::read_dir(ws.0.join(".sysml"))
        .unwrap()
        .flatten()
        .map(|e| e.file_name().to_string_lossy().to_string())
        .filter(|n| n.starts_with("server"))
        .collect();
    assert!(left.is_empty(), "{left:?}");
}
