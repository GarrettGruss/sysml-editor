//! CLI verbs route through a live workspace server (#508), and run headless on disk when there is
//! none or the record is stale.
#![cfg(unix)]

use assert_cmd::Command;
use serde_json::{json, Value};
use std::io::{BufRead, BufReader, Write};
use std::os::unix::net::UnixListener;
use std::path::PathBuf;

const MODEL: &str = "package P {\n  part def Vehicle;\n  part def Engine;\n}\n";

struct Ws(PathBuf);

impl Ws {
    fn new(tag: &str) -> Self {
        let p = std::env::temp_dir().join(format!("sysml-route-{}-{tag}", std::process::id()));
        let _ = std::fs::remove_dir_all(&p);
        std::fs::create_dir_all(&p).unwrap();
        std::fs::write(p.join("m.sysml"), MODEL).unwrap();
        Ws(std::fs::canonicalize(&p).unwrap())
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

/// A stand-in server that answers every `sysml/tool` and reports its params.
fn serve(sock: &std::path::Path) -> std::sync::mpsc::Receiver<Value> {
    let l = UnixListener::bind(sock).unwrap();
    let (tx, rx) = std::sync::mpsc::channel();
    std::thread::spawn(move || {
        for s in l.incoming() {
            let Ok(s) = s else { return };
            let tx = tx.clone();
            std::thread::spawn(move || {
                let mut r = BufReader::new(s.try_clone().unwrap());
                let mut w = s;
                while let Some(m) = frame(&mut r) {
                    let Some(id) = m.get("id") else { continue };
                    let res = if m["method"] == "sysml/tool" {
                        let _ = tx.send(m["params"].clone());
                        json!({"text": "renamed in the editor", "isError": false,
                               "structured": {"via": "server"}})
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
    let dir = ws.0.join(".sysml");
    std::fs::create_dir_all(&dir).unwrap();
    let ms = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap()
        .as_millis() as u64;
    let v = json!({"pid": pid, "extension": "t", "serverVersion": "0.9.0",
        "startedAt": "2026-01-01T00:00:00.000Z", "startedMs": ms, "devHost": false,
        "workspace": ws.0.to_str().unwrap(), "transport": "socket", "socket": sock});
    std::fs::write(dir.join("server.json"), v.to_string()).unwrap();
}

const RENAME: [&str; 4] = ["rename", "--qualified-name", "P::Vehicle", "Car"];

#[test]
fn live_server_gets_the_call_and_disk_is_untouched() {
    let ws = Ws::new("live");
    let sock = ws.0.join("s.sock");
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
    record(&ws, 999_999_999, "/nonexistent/s.sock");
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
