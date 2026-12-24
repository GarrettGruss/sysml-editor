//! `sysml mcp` driven over stdio with JSON-RPC: headless on disk, connected to a server on the
//! discovery socket, and the ambiguity exit.

use serde_json::{json, Value};
use std::io::{BufRead, BufReader, Write};
use std::path::PathBuf;
use std::process::{Child, ChildStdin, ChildStdout, Command, Stdio};

struct Ws(PathBuf);

impl Ws {
    fn new(tag: &str) -> Ws {
        let p = std::env::temp_dir().join(format!("sysml-mcp-{}-{tag}", std::process::id()));
        let _ = std::fs::remove_dir_all(&p);
        std::fs::create_dir_all(&p).unwrap();
        std::fs::write(p.join("a.sysml"), "package P {\n    part def A;\n}\n").unwrap();
        Ws(std::fs::canonicalize(&p).unwrap())
    }
    fn path(&self) -> &str {
        self.0.to_str().unwrap()
    }
}

impl Drop for Ws {
    fn drop(&mut self) {
        let _ = std::fs::remove_dir_all(&self.0);
    }
}

struct Client {
    child: Child,
    stdin: ChildStdin,
    out: BufReader<ChildStdout>,
    id: i64,
}

fn spawn(ws: &Ws, extra: &[&str]) -> Client {
    spawn_env(ws, extra, None)
}

fn spawn_env(ws: &Ws, extra: &[&str], trusted: Option<&str>) -> Client {
    let mut cmd = Command::new(env!("CARGO_BIN_EXE_sysml"));
    cmd.env_remove("SYSML_WORKSPACE_TRUSTED");
    if let Some(t) = trusted {
        cmd.env("SYSML_WORKSPACE_TRUSTED", t);
    }
    let mut child = cmd
        .args(["mcp", "--workspace", ws.path()])
        .args(extra)
        .env_remove("SYSML_SERVER_PID")
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::null())
        .spawn()
        .unwrap();
    let stdin = child.stdin.take().unwrap();
    let out = BufReader::new(child.stdout.take().unwrap());
    Client {
        child,
        stdin,
        out,
        id: 0,
    }
}

impl Client {
    fn request(&mut self, method: &str, params: Value) -> Value {
        self.id += 1;
        let msg = json!({ "jsonrpc": "2.0", "id": self.id, "method": method, "params": params });
        writeln!(self.stdin, "{msg}").unwrap();
        let mut line = String::new();
        self.out.read_line(&mut line).unwrap();
        let v: Value = serde_json::from_str(&line).expect("one JSON line");
        assert_eq!(v["id"], self.id);
        v
    }

    fn tool(&mut self, name: &str, args: Value) -> Value {
        let r = self.request("tools/call", json!({ "name": name, "arguments": args }));
        r["result"].clone()
    }

    fn init(&mut self) {
        let r = self.request(
            "initialize",
            json!({ "protocolVersion": "2025-06-18", "capabilities": {},
                    "clientInfo": { "name": "test", "version": "0" } }),
        );
        assert_eq!(r["result"]["serverInfo"]["name"], "sysml-editor");
        writeln!(
            self.stdin,
            "{}",
            json!({ "jsonrpc": "2.0", "method": "notifications/initialized" })
        )
        .unwrap();
    }
}

impl Drop for Client {
    fn drop(&mut self) {
        let _ = self.child.kill();
        let _ = self.child.wait();
    }
}

fn text(r: &Value) -> String {
    r["content"][0]["text"].as_str().unwrap_or("").to_string()
}

#[test]
fn headless_lists_the_contract_and_reads() {
    let ws = Ws::new("read");
    let mut c = spawn(&ws, &[]);
    c.init();
    let list = c.request("tools/list", json!({}));
    let tools = list["result"]["tools"].as_array().unwrap();
    let contract: Value =
        serde_json::from_str(include_str!("../../../schemas/mcp-tools.schema.json")).unwrap();
    assert_eq!(tools.len(), contract["tools"].as_object().unwrap().len());
    assert!(tools.iter().any(|t| t["name"] == "sysml_get_element"));
    assert!(tools.iter().any(|t| t["name"] == "sysml_ui_state"));
    let r = c.tool("sysml_list_files", json!({}));
    assert_ne!(r["isError"], true, "{r}");
    assert!(text(&r).contains("a.sysml"), "{}", text(&r));
}

#[test]
fn headless_write_applies_to_disk_and_ids() {
    let ws = Ws::new("write");
    let mut c = spawn(&ws, &[]);
    c.init();
    let r = c.tool(
        "sysml_create_element",
        json!({ "owner": "P", "kind": "part def", "name": "Wheel" }),
    );
    assert_ne!(r["isError"], true, "{r}");
    let src = std::fs::read_to_string(ws.0.join("a.sysml")).unwrap();
    assert!(src.contains("part def Wheel"), "{src}");
    let ids = std::fs::read_to_string(ws.0.join(".sysml/ids.json")).unwrap();
    assert!(ids.contains("Wheel"), "{ids}");
    // The next read sees the written element.
    let r = c.tool("sysml_get_element", json!({ "qualifiedName": "P::Wheel" }));
    assert_ne!(r["isError"], true, "{r}");
}

#[test]
fn headless_export_honours_create_only() {
    let ws = Ws::new("createonly");
    std::fs::write(ws.0.join("b.sysml"), "keep\n").unwrap();
    let mut c = spawn(&ws, &[]);
    c.init();
    let r = c.tool(
        "sysml_export_package",
        json!({ "package": "P", "file": "b.sysml", "mode": "copy" }),
    );
    assert_eq!(r["isError"], true, "{r}");
    assert_eq!(
        std::fs::read_to_string(ws.0.join("b.sysml")).unwrap(),
        "keep\n"
    );
}

#[test]
fn headless_refusals() {
    let ws = Ws::new("refuse");
    let mut c = spawn_env(&ws, &[], Some("0"));
    c.init();
    // Opted out of trust (SYSML_WORKSPACE_TRUSTED=0): write tools are refused and nothing changes.
    let r = c.tool(
        "sysml_create_element",
        json!({ "owner": "P", "kind": "part def", "name": "Wheel" }),
    );
    assert_eq!(r["isError"], true, "{r}");
    assert!(!std::fs::read_to_string(ws.0.join("a.sysml"))
        .unwrap()
        .contains("Wheel"));
    // UI tools need VS Code.
    let r = c.tool("sysml_ui_state", json!({}));
    assert_eq!(r["isError"], true);
    assert!(text(&r).contains("VS Code must be open"), "{}", text(&r));
    // Unknown method.
    let r = c.request("nope", json!({}));
    assert_eq!(r["error"]["code"], -32601);
}

// ---- connected mode (unix sockets) ----

#[cfg(unix)]
mod connected {
    use super::*;
    use std::os::unix::net::UnixListener;
    use std::sync::mpsc;

    fn now_ms() -> u64 {
        std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap()
            .as_millis() as u64
    }

    fn record(ws: &Ws, file: &str, pid: u32, dev: bool, socket: Option<&str>) {
        let dir = ws.0.join(".sysml");
        std::fs::create_dir_all(&dir).unwrap();
        let mut v = json!({
            "pid": pid, "extension": "test", "serverVersion": "0.9.0",
            "startedAt": "2026-01-01T00:00:00.000Z", "startedMs": now_ms(),
            "devHost": dev, "workspace": ws.path(), "transport": "socket",
        });
        if let Some(s) = socket {
            v["socket"] = json!(s);
        }
        std::fs::write(dir.join(file), v.to_string()).unwrap();
    }

    fn send(w: &mut impl Write, v: &Value) {
        let b = v.to_string();
        write!(w, "Content-Length: {}\r\n\r\n{b}", b.len()).unwrap();
        w.flush().unwrap();
    }

    /// A stand-in for the workspace server: answers `initialize` and `sysml/tool`, and reports
    /// the tool calls it saw.
    fn fake_server(sock: &std::path::Path) -> mpsc::Receiver<Value> {
        serve_on(UnixListener::bind(sock).unwrap())
    }

    fn serve_on(l: UnixListener) -> mpsc::Receiver<Value> {
        let (tx, rx) = mpsc::channel();
        // Every connection is served (discovery probes the socket with one that closes at once).
        std::thread::spawn(move || {
            for s in l.incoming() {
                let Ok(s) = s else { return };
                let tx = tx.clone();
                std::thread::spawn(move || serve_conn(s, tx));
            }
        });
        rx
    }

    fn serve_conn(s: std::os::unix::net::UnixStream, tx: mpsc::Sender<Value>) {
        {
            let mut r = BufReader::new(s.try_clone().unwrap());
            let mut w = s;
            loop {
                let Some(m) = try_frame(&mut r) else { return };
                let Some(id) = m.get("id") else { continue };
                match m["method"].as_str().unwrap() {
                    "initialize" => send(
                        &mut w,
                        &json!({ "jsonrpc": "2.0", "id": id, "result": { "capabilities": {} } }),
                    ),
                    "sysml/tool" => {
                        let name = m["params"]["name"].as_str().unwrap().to_string();
                        let _ = tx.send(m["params"].clone());
                        send(
                            &mut w,
                            &json!({ "jsonrpc": "2.0", "id": id, "result": {
                                "text": format!("from server: {name}"), "isError": false,
                                "structured": { "via": "server" }, "plan": null } }),
                        );
                    }
                    _ => {}
                }
            }
        }
    }

    fn try_frame(r: &mut impl BufRead) -> Option<Value> {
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
                len = v.trim().parse().ok()?;
            }
        }
        let mut b = vec![0; len];
        r.read_exact(&mut b).ok()?;
        serde_json::from_slice(&b).ok()
    }

    #[test]
    fn calls_go_to_the_server_including_ui_tools() {
        let ws = Ws::new("conn");
        let sock = ws.0.join("s.sock");
        let rx = fake_server(&sock);
        record(&ws, "server.json", std::process::id(), false, sock.to_str());
        let mut c = spawn(&ws, &[]);
        c.init();
        let r = c.tool("sysml_get_element", json!({ "qualifiedName": "P::A" }));
        assert_eq!(text(&r), "from server: sysml_get_element");
        assert_eq!(r["structuredContent"]["via"], "server");
        let p = rx.recv().unwrap();
        assert_eq!(p["arguments"]["qualifiedName"], "P::A");
        assert_eq!(p["apply"], true);
        // UI tools are forwarded, not refused.
        let r = c.tool("sysml_ui_state", json!({}));
        assert_eq!(text(&r), "from server: sysml_ui_state");
        // Nothing was written to disk by the bridge.
        assert!(!ws.0.join(".sysml/ids.json").exists());
    }

    #[test]
    fn status_lists_the_live_server() {
        let ws = Ws::new("status");
        record(&ws, "server.json", std::process::id(), true, None);
        let out = Command::new(env!("CARGO_BIN_EXE_sysml"))
            .args([
                "mcp",
                "status",
                "--format",
                "json",
                "--workspace",
                ws.path(),
            ])
            .output()
            .unwrap();
        assert_eq!(out.status.code(), Some(0));
        let v: Value = serde_json::from_slice(&out.stdout).unwrap();
        assert_eq!(v["data"]["serverRunning"], true);
        assert_eq!(v["data"]["servers"][0]["devHost"], true);
    }

    /// Two live records whose sockets accept (a record whose socket does not is dead).
    fn two_servers(tag: &str) -> (Ws, Child, UnixListener, UnixListener) {
        let ws = Ws::new(tag);
        let other = Command::new("sleep").arg("60").spawn().unwrap();
        let (s1, s2) = (ws.0.join("one.sock"), ws.0.join("two.sock"));
        let (l1, l2) = (
            UnixListener::bind(&s1).unwrap(),
            UnixListener::bind(&s2).unwrap(),
        );
        record(&ws, "server.json", std::process::id(), false, s1.to_str());
        record(
            &ws,
            &format!("server.{}.json", other.id()),
            other.id(),
            true,
            s2.to_str(),
        );
        (ws, other, l1, l2)
    }

    #[test]
    fn ambiguity_exits_4_with_a_listing() {
        let (ws, mut other, _l1, _l2) = two_servers("amb");
        let out = Command::new(env!("CARGO_BIN_EXE_sysml"))
            .args(["mcp", "--workspace", ws.path()])
            .env_remove("SYSML_SERVER_PID")
            .stdin(Stdio::null())
            .output()
            .unwrap();
        let _ = other.kill();
        let _ = other.wait();
        assert_eq!(out.status.code(), Some(4));
        let err = String::from_utf8_lossy(&out.stderr);
        assert!(
            err.contains(&format!("pid {}", std::process::id())),
            "{err}"
        );
        assert!(
            err.contains("dev host") && err.contains("installed"),
            "{err}"
        );
    }

    #[test]
    fn prefer_dev_and_pid_choose() {
        let (ws, mut other, l1, l2) = two_servers("choose");
        let rx2 = serve_on(l2);
        let mut c = spawn(&ws, &["--prefer-dev"]);
        c.init();
        let r = c.tool("sysml_list_files", json!({}));
        assert_eq!(text(&r), "from server: sysml_list_files");
        assert!(rx2.recv().is_ok());
        drop(c);
        // By pid: the installed one, listening on s1.
        let rx1 = serve_on(l1);
        let pid = std::process::id().to_string();
        let mut c = spawn(&ws, &["--pid", &pid]);
        c.init();
        let r = c.tool("sysml_list_files", json!({}));
        assert_eq!(text(&r), "from server: sysml_list_files");
        assert!(rx1.recv().is_ok());
        drop(c);
        let _ = other.kill();
        let _ = other.wait();
    }
}

#[test]
fn install_registers_in_mcp_json_and_keeps_other_servers() {
    let ws = Ws::new("install");
    std::fs::write(
        ws.0.join(".mcp.json"),
        r#"{"mcpServers":{"other":{"command":"x"}}}"#,
    )
    .unwrap();
    let run = |args: &[&str]| -> Value {
        let out = Command::new(env!("CARGO_BIN_EXE_sysml"))
            .args(["mcp"])
            .args(args)
            .args(["--format", "json", "--workspace", ws.path()])
            .output()
            .unwrap();
        assert_eq!(out.status.code(), Some(0));
        serde_json::from_slice(&out.stdout).unwrap()
    };
    assert_eq!(run(&["status"])["data"]["registered"], false);
    assert_eq!(run(&["install"])["data"]["registered"], true);
    assert_eq!(run(&["status"])["data"]["registered"], true);
    let cfg: Value =
        serde_json::from_str(&std::fs::read_to_string(ws.0.join(".mcp.json")).unwrap()).unwrap();
    assert_eq!(cfg["mcpServers"]["other"]["command"], "x");
    assert_eq!(cfg["mcpServers"]["sysml"]["args"][0], "mcp");
}

#[test]
fn install_never_overwrites_an_unreadable_or_invalid_config() {
    let ws = Ws::new("install-bad");
    let cfg = ws.0.join(".mcp.json");
    let run = || {
        Command::new(env!("CARGO_BIN_EXE_sysml"))
            .args(["mcp", "install", "--workspace", ws.path()])
            .output()
            .unwrap()
    };
    std::fs::write(&cfg, "{ not json").unwrap();
    assert_ne!(run().status.code(), Some(0));
    assert_eq!(std::fs::read_to_string(&cfg).unwrap(), "{ not json");
    // A read error other than "not found" (here: a directory) is refused too.
    std::fs::remove_file(&cfg).unwrap();
    std::fs::create_dir(&cfg).unwrap();
    assert_ne!(run().status.code(), Some(0));
    assert!(cfg.is_dir());
}

#[test]
fn headless_refuses_to_write_outside_the_workspace() {
    let ws = Ws::new("contain");
    let mut c = spawn(&ws, &[]);
    c.init();
    let outside =
        ws.0.parent()
            .unwrap()
            .join(format!("sysml-mcp-{}-escape.sysml", std::process::id()));
    let _ = std::fs::remove_file(&outside);
    for file in [
        format!("../{}", outside.file_name().unwrap().to_string_lossy()),
        outside.to_string_lossy().to_string(),
    ] {
        let r = c.tool(
            "sysml_export_package",
            json!({ "package": "P", "file": file, "mode": "copy" }),
        );
        assert_eq!(r["isError"], true, "{r}");
        assert!(!outside.exists(), "wrote {}", outside.display());
    }
}

#[cfg(target_os = "linux")]
#[test]
fn a_record_whose_pid_belongs_to_another_program_is_removed_with_its_socket_directory() {
    let ws = Ws::new("deadsock");
    let sockdir = std::env::temp_dir().join(format!("sysml-deadsock-{}", std::process::id()));
    std::fs::create_dir_all(&sockdir).unwrap();
    let sock = sockdir.join("server.sock");
    drop(std::os::unix::net::UnixListener::bind(&sock).unwrap()); // bound, then closed
    let dir = ws.0.join(".sysml");
    std::fs::create_dir_all(&dir).unwrap();
    // The pid runs, but it started long after the record was written: it was given to another
    // program (a live server whose socket is only slow is kept, #1071).
    let written = 1u64;
    std::fs::write(
        dir.join("server.json"),
        json!({ "pid": std::process::id(), "extension": "t", "serverVersion": "0",
                "startedAt": "x", "startedMs": written, "devHost": false,
                "workspace": ws.path(), "transport": "stdio", "socket": sock })
        .to_string(),
    )
    .unwrap();
    let out = Command::new(env!("CARGO_BIN_EXE_sysml"))
        .args([
            "mcp",
            "status",
            "--format",
            "json",
            "--workspace",
            ws.path(),
        ])
        .output()
        .unwrap();
    let v: Value = serde_json::from_slice(&out.stdout).unwrap();
    assert_eq!(v["data"]["serverRunning"], false);
    assert!(!dir.join("server.json").exists());
    assert!(!sockdir.exists());
}

#[test]
fn headless_physical_tools_extract_and_check() {
    let ws = Ws::new("physical");
    let root = std::path::Path::new(ws.path());
    std::fs::create_dir_all(root.join("src")).unwrap();
    std::fs::write(
        root.join("sysml.toml"),
        "[project]\nname = \"p\"\nversion = \"1.0.0\"\n[physical]\nlanguages = [\"rust\"]\nroots = [\"src\"]\n",
    )
    .unwrap();
    std::fs::write(root.join("src/lib.rs"), "pub fn run() {}\n").unwrap();
    let mut c = spawn(&ws, &[]);
    c.init();
    let list = c.request("tools/list", json!({}));
    let names: Vec<&str> = list["result"]["tools"]
        .as_array()
        .unwrap()
        .iter()
        .filter_map(|t| t["name"].as_str())
        .collect();
    assert!(names.contains(&"sysml_physical_extract") && names.contains(&"sysml_physical_check"));
    let r = c.tool("sysml_physical_extract", json!({ "check": true }));
    assert_ne!(r["isError"], true, "{r}");
    assert_eq!(r["structuredContent"]["changed"], true);
    assert!(!root.join("physical").exists(), "check writes nothing");
    let r = c.tool("sysml_physical_extract", json!({}));
    assert_eq!(r["structuredContent"]["changed"], true, "{r}");
    assert!(root.join("physical/model.sysml").exists());
    let r = c.tool("sysml_physical_check", json!({}));
    assert_ne!(r["isError"], true, "{r}");
    assert_eq!(r["structuredContent"]["summary"]["errors"], 0);
    assert!(
        r["structuredContent"]["summary"]["warnings"]
            .as_i64()
            .unwrap()
            > 0
    );
    let r = c.tool("sysml_physical_check", json!({ "project": "../x" }));
    assert_eq!(r["isError"], true);
}
