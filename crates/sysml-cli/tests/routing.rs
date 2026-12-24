//! CLI verbs route through a live workspace server (#508), and run headless on disk when there is
//! none or the record is stale.

use assert_cmd::Command;
use serde_json::{json, Value};
use std::io::{BufRead, BufReader, Write};
use std::path::PathBuf;

const MODEL: &str = "package P {\n  part def Vehicle;\n  part def Engine;\n}\n";

/// Drop the `\\?\` verbatim prefix `canonicalize` adds on Windows.
fn plain(p: PathBuf) -> PathBuf {
    match p.to_string_lossy().strip_prefix(r"\\?\") {
        Some(s) => PathBuf::from(s),
        None => p,
    }
}

struct Ws(PathBuf);

impl Ws {
    fn new(tag: &str) -> Self {
        let p = std::env::temp_dir().join(format!("sysml-route-{}-{tag}", std::process::id()));
        let _ = std::fs::remove_dir_all(&p);
        std::fs::create_dir_all(&p).unwrap();
        std::fs::write(p.join("m.sysml"), MODEL).unwrap();
        Ws(plain(std::fs::canonicalize(&p).unwrap()))
    }
    /// A server address for `name`: a socket file here, or a named pipe on Windows.
    fn sock(&self, name: &str) -> PathBuf {
        if cfg!(windows) {
            let n = self.0.file_name().unwrap().to_string_lossy().to_string();
            PathBuf::from(format!(r"\\.\pipe\sysml-test-{n}-{name}"))
        } else {
            self.0.join(format!("{name}.sock"))
        }
    }
    fn run(&self, args: &[&str]) -> (i32, Value) {
        let out = Command::cargo_bin("sysml")
            .unwrap()
            .args(args)
            .args(["--format", "json", "--workspace"])
            .arg(&self.0)
            .env_remove("SYSML_SERVER_PID")
            .output()
            .unwrap();
        let v = serde_json::from_slice(&out.stdout).unwrap_or(Value::Null);
        (out.status.code().unwrap(), v)
    }
    fn run_in(&self, dir: &std::path::Path, args: &[&str]) -> (i32, Value) {
        let out = Command::cargo_bin("sysml")
            .unwrap()
            .args(args)
            .args(["--format", "json"])
            .current_dir(dir)
            .env_remove("SYSML_SERVER_PID")
            .output()
            .unwrap();
        let v = serde_json::from_slice(&out.stdout).unwrap_or(Value::Null);
        (out.status.code().unwrap(), v)
    }
    fn model(&self) -> String {
        std::fs::read_to_string(self.0.join("m.sysml")).unwrap()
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
            len = v.trim().parse().ok()?;
        }
    }
    let mut b = vec![0; len];
    r.read_exact(&mut b).ok()?;
    serde_json::from_slice(&b).ok()
}

type Half<T> = Box<T>;
type Conn = (Half<dyn std::io::Read + Send>, Half<dyn Write + Send>);

/// Listen on `sock`; the closure returns the next connection as (reader, writer).
#[cfg(unix)]
fn listen(sock: &std::path::Path) -> impl FnMut() -> Option<Conn> {
    let l = std::os::unix::net::UnixListener::bind(sock).unwrap();
    move || {
        let (s, _) = l.accept().ok()?;
        Some((Box::new(s.try_clone().ok()?), Box::new(s)))
    }
}

#[cfg(windows)]
fn listen(sock: &std::path::Path) -> impl FnMut() -> Option<Conn> {
    let mut l = sysml_ls::winpipe::Server::bind_at(sock.to_str().unwrap().to_string()).unwrap();
    move || {
        let p = l.accept().ok()?;
        Some((Box::new(p.clone()), Box::new(p)))
    }
}

/// A `file:` URI the way the server forms it (`file:///C:/x` on Windows).
fn file_uri(p: &std::path::Path) -> String {
    let s = p.to_string_lossy().replace('\\', "/");
    if s.starts_with('/') {
        format!("file://{s}")
    } else {
        format!("file:///{s}")
    }
}

/// A stand-in server that answers every `sysml/tool` and reports its params.
fn serve(sock: &std::path::Path) -> std::sync::mpsc::Receiver<Value> {
    serve_with(sock, None, false)
}

/// `plan` is returned with a dry run; `hang_up` closes the connection instead of answering.
fn serve_with(
    sock: &std::path::Path,
    plan: Option<Value>,
    hang_up: bool,
) -> std::sync::mpsc::Receiver<Value> {
    let mut l = listen(sock);
    let (tx, rx) = std::sync::mpsc::channel();
    std::thread::spawn(move || {
        while let Some((r, mut w)) = l() {
            let tx = tx.clone();
            let plan = plan.clone();
            std::thread::spawn(move || {
                let mut r = BufReader::new(r);
                while let Some(m) = frame(&mut r) {
                    let Some(id) = m.get("id") else { continue };
                    let res = if m["method"] == "sysml/tool" {
                        let _ = tx.send(m["params"].clone());
                        if hang_up {
                            return;
                        }
                        let mut r = json!({"text": "renamed in the editor", "isError": false,
                               "structured": {"via": "server"}});
                        if m["params"]["apply"] == false {
                            r["plan"] = plan.clone().unwrap_or(Value::Null);
                        }
                        r
                    } else if m["method"] == "sysml/unsaved" {
                        let _ = tx.send(m["params"].clone());
                        if hang_up {
                            std::thread::sleep(std::time::Duration::from_secs(60));
                        }
                        let b = json!({"jsonrpc":"2.0","id":id,
                            "error":{"code":-32601,"message":"unhandled"}})
                        .to_string();
                        let _ = write!(w, "Content-Length: {}\r\n\r\n{b}", b.len());
                        continue;
                    } else {
                        json!({"capabilities": {}})
                    };
                    let b = json!({"jsonrpc":"2.0","id":id,"result":res}).to_string();
                    let _ = write!(w, "Content-Length: {}\r\n\r\n{b}", b.len());
                }
            });
        }
    });
    rx
}

fn record(ws: &Ws, pid: u32, sock: &str) {
    record_as(ws, "server.json", pid, sock, false);
}

fn record_as(ws: &Ws, file: &str, pid: u32, sock: &str, dev: bool) {
    let dir = ws.0.join(".sysml");
    std::fs::create_dir_all(&dir).unwrap();
    let ms = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap()
        .as_millis() as u64;
    let mut v = json!({"pid": pid, "extension": "t", "serverVersion": "0.9.0",
        "startedAt": "2026-01-01T00:00:00.000Z", "startedMs": ms, "devHost": dev,
        "workspace": ws.0.to_str().unwrap(), "transport": "socket", "socket": sock});
    if sock.is_empty() {
        v.as_object_mut().unwrap().remove("socket");
    }
    std::fs::write(dir.join(file), v.to_string()).unwrap();
}

const RENAME: [&str; 4] = ["rename", "--qualified-name", "P::Vehicle", "Car"];

#[test]
fn live_server_gets_the_call_and_disk_is_untouched() {
    let ws = Ws::new("live");
    let sock = ws.sock("s");
    let rx = serve(&sock);
    record(&ws, std::process::id(), sock.to_str().unwrap());
    let (c, v) = ws.run(&RENAME);
    assert_eq!(c, 0, "{v}");
    assert_eq!(v["data"]["via"], "server");
    let p = rx.recv().unwrap();
    assert_eq!(p["name"], "sysml_rename_element");
    assert_eq!(p["apply"], true);
    assert_eq!(ws.model(), MODEL);
    let mut a = RENAME.to_vec();
    a.push("--dry-run");
    assert_eq!(ws.run(&a).0, 0);
    assert_eq!(rx.recv().unwrap()["apply"], false);
}

#[test]
fn stale_record_is_ignored_and_runs_headless() {
    let ws = Ws::new("stale");
    // In the form of this system: a Unix path on Windows is a record of the other side of WSL.
    let sock = if cfg!(windows) {
        r"\\.\pipe\sysml-nonexistent"
    } else {
        "/nonexistent/s.sock"
    };
    record(&ws, 999_999_999, sock);
    assert_eq!(ws.run(&RENAME).0, 0);
    assert!(ws.model().contains("Car"));
    assert!(!ws.0.join(".sysml/server.json").exists());
}

#[test]
fn no_server_runs_headless() {
    let ws = Ws::new("none");
    assert_eq!(ws.run(&RENAME).0, 0);
    assert!(ws.model().contains("Car"));
}

#[test]
fn a_subfolder_of_the_workspace_reaches_its_server() {
    let ws = Ws::new("sub");
    let sub = ws.0.join("src/deep");
    std::fs::create_dir_all(&sub).unwrap();
    let sock = ws.sock("s");
    let rx = serve(&sock);
    record(&ws, std::process::id(), sock.to_str().unwrap());
    let (c, v) = ws.run_in(&sub, &RENAME);
    assert_eq!(c, 0, "{v}");
    assert_eq!(v["data"]["via"], "server");
    assert_eq!(rx.recv().unwrap()["name"], "sysml_rename_element");
    assert_eq!(ws.model(), MODEL);
}

#[test]
fn a_live_record_without_a_socket_is_not_run_headless() {
    let ws = Ws::new("nosock");
    record(&ws, std::process::id(), "");
    let (c, v) = ws.run(&RENAME);
    assert_eq!(c, 4, "{v}");
    assert!(v["error"].to_string().contains("not reachable"), "{v}");
    assert_eq!(ws.model(), MODEL);
}

#[test]
fn a_connection_lost_after_the_request_is_outcome_unknown() {
    let ws = Ws::new("lost");
    let sock = ws.sock("s");
    let rx = serve_with(&sock, None, true);
    record(&ws, std::process::id(), sock.to_str().unwrap());
    let (c, v) = ws.run(&RENAME);
    assert_eq!(c, 4, "{v}");
    assert!(v["error"].to_string().contains("outcome is unknown"), "{v}");
    assert!(rx.recv().is_ok());
}

#[test]
fn dry_run_through_the_server_matches_the_headless_format() {
    let ws = Ws::new("dry");
    let args = [
        "rename",
        "--qualified-name",
        "P::Vehicle",
        "Car",
        "--dry-run",
    ];
    let (c, headless) = ws.run(&args);
    assert_eq!(c, 0, "{headless}");
    let start = MODEL.find("Vehicle").unwrap();
    let plan = json!({"edits": [{"uri": file_uri(&ws.0.join("m.sysml")),
        "start": start, "end": start + 7, "newText": "Car"}]});
    let sock = ws.sock("s");
    let _rx = serve_with(&sock, Some(plan), false);
    record(&ws, std::process::id(), sock.to_str().unwrap());
    let (c, via) = ws.run(&args);
    assert_eq!(c, 0, "{via}");
    assert_eq!(via["data"]["dryRun"], true);
    assert_eq!(via["data"]["changes"], headless["data"]["changes"]);
    assert_eq!(ws.model(), MODEL);
}

fn two_servers(tag: &str) -> (Ws, std::process::Child, u32) {
    let ws = Ws::new(tag);
    #[cfg(unix)]
    let mut sleeper = std::process::Command::new("sleep");
    #[cfg(unix)]
    sleeper.arg("60");
    #[cfg(windows)]
    let mut sleeper = std::process::Command::new("ping");
    #[cfg(windows)]
    sleeper.args(["-n", "60", "127.0.0.1"]);
    let child = sleeper.stdout(std::process::Stdio::null()).spawn().unwrap();
    let other = child.id();
    let (s1, s2) = (ws.sock("a"), ws.sock("b"));
    std::mem::forget(serve(&s1));
    std::mem::forget(serve(&s2));
    record_as(
        &ws,
        "server.json",
        std::process::id(),
        s1.to_str().unwrap(),
        false,
    );
    record_as(
        &ws,
        &format!("server.{other}.json"),
        other,
        s2.to_str().unwrap(),
        true,
    );
    (ws, child, other)
}

#[cfg_attr(windows, ignore)]
#[test]
fn two_servers_without_a_choice_exit_4_with_a_listing() {
    let (ws, mut child, _) = two_servers("two");
    let (c, v) = ws.run(&RENAME);
    let _ = child.kill();
    assert_eq!(c, 4, "{v}");
    let e = v["error"].to_string();
    assert!(e.contains("dev host") && e.contains("installed"), "{e}");
    assert_eq!(ws.model(), MODEL);
}

// The stand-in servers live in the test process, so a pid check on Windows rejects them.
#[cfg_attr(windows, ignore)]
#[test]
fn pid_and_prefer_dev_choose_a_server() {
    let (ws, mut child, other) = two_servers("choose");
    let mut a = RENAME.to_vec();
    let pid = other.to_string();
    a.extend(["--pid", &pid]);
    let (c1, v1) = ws.run(&a);
    let mut b = RENAME.to_vec();
    b.push("--prefer-dev");
    let (c2, v2) = ws.run(&b);
    let _ = child.kill();
    assert_eq!((c1, c2), (0, 0), "{v1} {v2}");
    assert_eq!(v1["data"]["via"], "server");
    assert_eq!(v2["data"]["via"], "server");
    assert_eq!(ws.model(), MODEL);
}

/// A pipe served by a process other than the record's pid is an impostor: the record is dead.
#[cfg(windows)]
#[test]
fn a_pipe_served_by_another_process_is_not_used() {
    let (ws, mut child, _) = two_servers("impostor");
    std::fs::remove_file(ws.0.join(".sysml/server.json")).unwrap();
    let (c, v) = ws.run(&RENAME);
    let _ = child.kill();
    assert_eq!(c, 0, "{v}");
    assert_ne!(v["data"]["via"], "server", "{v}");
    assert!(ws.model().contains("Car"));
}

/// `query` of a server that is too old for `sysml/unsaved`, has no socket or never answers.
#[test]
fn query_with_a_server_that_cannot_tell_reads_the_disk_and_a_silent_one_exits_4_soon() {
    let ws = Ws::new("oldserver");
    let sock = ws.sock("s");
    let rx = serve(&sock);
    record(&ws, std::process::id(), sock.to_str().unwrap());
    let (c, v) = ws.run(&["query", "--name", "Vehicle"]);
    assert_eq!(
        (c, v["data"]["matches"][0]["name"].as_str()),
        (0, Some("Vehicle")),
        "{v}"
    );
    assert!(v["data"].get("unsaved").is_none(), "{v}");
    assert!(rx.recv().unwrap()["folder"].is_string());
    assert!(!ws.0.join(".sysml/ids.json").exists());

    record(&ws, std::process::id(), "");
    assert_eq!(ws.run(&["validate"]).0, 0);

    let quiet = ws.sock("quiet");
    let _rx = serve_with(&quiet, None, true);
    record(&ws, std::process::id(), quiet.to_str().unwrap());
    let t = std::time::Instant::now();
    let (c, v) = ws.run(&["validate"]);
    assert_eq!(c, 4, "{v}");
    assert!(v["error"].to_string().contains("did not answer"), "{v}");
    assert!(t.elapsed().as_secs() < 30);
}

/// A folder the server of an outer workspace does not read (a worktree in `.claude/`) is not its.
#[test]
fn a_hidden_folder_below_an_open_workspace_does_not_use_its_server() {
    let ws = Ws::new("hidden");
    let sock = ws.sock("s");
    let rx = serve(&sock);
    record(&ws, std::process::id(), sock.to_str().unwrap());
    let sub = ws.0.join(".claude/worktrees/w");
    std::fs::create_dir_all(&sub).unwrap();
    std::fs::write(sub.join("m.sysml"), MODEL).unwrap();
    let (c, v) = ws.run_in(&sub, &["query", "--name", "Vehicle"]);
    assert_eq!(c, 0, "{v}");
    let (c, v) = ws.run_in(&sub, &RENAME);
    assert_eq!(c, 0, "{v}");
    assert_ne!(v["data"]["via"], "server", "{v}");
    assert!(rx.try_recv().is_err());
}

#[test]
fn query_and_validate_without_a_server_read_the_disk() {
    let ws = Ws::new("readdisk");
    let (c, v) = ws.run(&["query", "--name", "Unsaved"]);
    assert_eq!(
        (c, v["data"]["matches"].as_array().map(Vec::len)),
        (0, Some(0))
    );
    assert_eq!(ws.run(&["validate"]).0, 0);
}

#[test]
fn query_and_validate_follow_pid_and_exit_4() {
    let ws = Ws::new("readpid");
    let (c, v) = ws.run(&["query", "--name", "*", "--pid", "999999999"]);
    assert_eq!(c, 4, "{v}");
    assert_eq!(ws.run(&["validate", "--pid", "999999999"]).0, 4);
    let sock = ws.sock("s");
    std::mem::forget(serve(&sock));
    record(&ws, std::process::id(), sock.to_str().unwrap());
    assert_eq!(ws.run(&["query", "--name", "*", "--pid", "999999999"]).0, 4);
}

#[cfg_attr(windows, ignore)]
#[test]
fn query_with_two_servers_and_no_choice_exits_4() {
    let (ws, mut child, other) = two_servers("readtwo");
    let (c, v) = ws.run(&["query", "--name", "*"]);
    let pid = other.to_string();
    let (c2, _) = ws.run(&["query", "--name", "Vehicle", "--prefer-dev"]);
    let (c3, v3) = ws.run(&["validate", "--pid", &pid]);
    let _ = child.kill();
    assert_eq!(c, 4, "{v}");
    assert_eq!(c2, 0);
    assert_eq!(c3, 0, "{v3}");
}
