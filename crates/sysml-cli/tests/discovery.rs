#![cfg(unix)]
mod schema;

use std::io::Write;
use std::path::{Path, PathBuf};
use std::process::{Child, Command, Stdio};
use std::time::{Duration, Instant};

/// A server for `ws`; it writes its record once a client initialized it (no roots named: `ws`).
fn spawn(ws: &Path) -> Child {
    let mut c = Command::new(env!("CARGO_BIN_EXE_sysml"))
        .args(["server", "--stdio", "--workspace"])
        .arg(ws)
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::null())
        .spawn()
        .unwrap();
    let stdin = c.stdin.as_mut().unwrap();
    for body in [
        r#"{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"capabilities":{}}}"#,
        r#"{"jsonrpc":"2.0","method":"initialized","params":{}}"#,
    ] {
        write!(stdin, "Content-Length: {}\r\n\r\n{body}", body.len()).unwrap();
    }
    stdin.flush().unwrap();
    let t = Instant::now();
    while !ws.join(".sysml/server.json").exists() {
        assert!(t.elapsed() < Duration::from_secs(10), "no record");
        std::thread::sleep(Duration::from_millis(20));
    }
    c
}

fn status(ws: &Path) -> serde_json::Value {
    let o = Command::new(env!("CARGO_BIN_EXE_sysml"))
        .args(["server", "status", "--format", "json", "--workspace"])
        .arg(ws)
        .output()
        .unwrap();
    serde_json::from_slice(&o.stdout).unwrap()
}

fn tempdir(n: &str) -> PathBuf {
    let d = std::env::temp_dir().join(format!("sysml-disc-{}-{n}", std::process::id()));
    std::fs::create_dir_all(&d).unwrap();
    d
}

#[test]
fn records_status_and_dead_cleanup() {
    let a = tempdir("a");
    let b = tempdir("b");
    let mut sa = spawn(&a);
    let mut sb = spawn(&b);
    let ra = status(&a);
    let servers = ra["data"]["servers"].as_array().unwrap();
    assert_eq!(servers.len(), 1);
    schema::assert_answer("server status", &ra, Some("ServerResult"));
    assert_eq!(servers[0]["pid"], sa.id());
    assert_eq!(servers[0]["devHost"], false);
    assert_eq!(status(&b)["data"]["servers"][0]["pid"], sb.id());
    let gi = std::fs::read_to_string(a.join(".sysml/.gitignore")).unwrap();
    assert!(gi.starts_with(".gitignore\nserver.json\n"), "{gi}");
    use std::os::unix::fs::PermissionsExt;
    let mode = std::fs::metadata(a.join(".sysml/server.json"))
        .unwrap()
        .permissions()
        .mode();
    assert_eq!(mode & 0o777, 0o600);
    sa.kill().unwrap();
    sa.wait().unwrap();
    assert_eq!(status(&a)["data"]["servers"].as_array().unwrap().len(), 0);
    assert!(!a.join(".sysml/server.json").exists());
    assert_eq!(status(&b)["data"]["servers"].as_array().unwrap().len(), 1);
    sb.kill().unwrap();
    sb.wait().unwrap();
}
