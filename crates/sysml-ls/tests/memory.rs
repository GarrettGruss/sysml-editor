//! Memory of the server with N projects (task 1.1 of `add-project-servers`, D242).
//! Run by hand: `SYSML_MEM_N=4 SYSML_MEM_SRC=architecture cargo test -j 1 -p sysml-ls --test memory -- --ignored --nocapture`
//! Prints the resident set after the workspace is loaded. With `SYSML_MEM_PROJECTS=1` the client asks
//! for one model per project (initialization option `projects`). `SYSML_MEM_KEYS=20` also prints the
//! time from an edit of a file to the announcement of the change (one keystroke), and with
//! `SYSML_MEM_DEPS=1` every project depends on a small library project, whose file is then edited.

use lsp_server::{Connection, Message, Notification, Request};
use serde_json::{json, Value};
use std::path::Path;
use std::time::Duration;

fn copy_sysml(from: &Path, to: &Path) {
    for e in std::fs::read_dir(from).unwrap().flatten() {
        let p = e.path();
        let name = e.file_name();
        if name == ".sysml" {
            continue;
        }
        if p.is_dir() {
            copy_sysml(&p, &to.join(&name));
        } else if p.extension().is_some_and(|x| x == "sysml") {
            std::fs::create_dir_all(to).unwrap();
            std::fs::copy(&p, to.join(&name)).unwrap();
        }
    }
}

/// The edited file after keystroke `i`: 200 definitions, the last one being renamed.
fn key_text(i: usize) -> String {
    let parts: String = (0..200)
        .map(|k| format!("  part def D{k} {{ attribute a{k}; }}\n"))
        .collect();
    format!("package Keys {{\n{parts}  part def Last{i};\n}}\n")
}

fn rss_kb() -> u64 {
    let s = std::fs::read_to_string("/proc/self/status").unwrap();
    s.lines()
        .find(|l| l.starts_with("VmRSS:"))
        .and_then(|l| l.split_whitespace().nth(1))
        .and_then(|v| v.parse().ok())
        .unwrap()
}

#[test]
#[ignore]
fn resident_set_with_n_projects() {
    let n: usize = std::env::var("SYSML_MEM_N")
        .ok()
        .and_then(|v| v.parse().ok())
        .unwrap_or(1);
    let src = std::env::var("SYSML_MEM_SRC").unwrap_or_else(|_| "../../architecture".into());
    let projects = std::env::var("SYSML_MEM_PROJECTS").is_ok();
    let tmp = std::env::temp_dir().join(format!("sysml-mem-{}", std::process::id()));
    let mut folders = Vec::new();
    let deps = std::env::var("SYSML_MEM_DEPS").is_ok();
    let uses = if deps {
        "[dependencies]\nlib = { path = \"../lib\" }\n"
    } else {
        ""
    };
    let edited = tmp.join(if deps { "lib/k.sysml" } else { "p0/k.sysml" });
    for i in 0..n {
        let dir = tmp.join(format!("p{i}"));
        copy_sysml(Path::new(&src), &dir);
        std::fs::write(
            dir.join("sysml.toml"),
            format!("[project]\nname = \"p{i}\"\nversion = \"0.1.0\"\n{uses}"),
        )
        .unwrap();
        folders.push(json!({"uri": format!("file://{}", dir.display()), "name": format!("p{i}")}));
    }
    std::fs::create_dir_all(edited.parent().unwrap()).unwrap();
    std::fs::write(&edited, key_text(0)).unwrap();
    if deps {
        std::fs::write(
            tmp.join("lib/sysml.toml"),
            "[project]\nname = \"lib\"\nversion = \"0.1.0\"\n",
        )
        .unwrap();
        folders
            .push(json!({"uri": format!("file://{}", tmp.join("lib").display()), "name": "lib"}));
    }
    let before = rss_kb();
    let (server, conn) = Connection::memory();
    let handle = std::thread::spawn(move || {
        sysml_ls::run(&server).unwrap();
    });
    let send = |m: Message| conn.sender.send(m).unwrap();
    send(Message::Request(Request::new(
        1.into(),
        "initialize".into(),
        json!({"capabilities": {}, "workspaceFolders": folders, "initializationOptions": {"projects": projects}}),
    )));
    wait(&conn, 1);
    send(Message::Notification(Notification::new(
        "initialized".into(),
        json!({}),
    )));
    send(Message::Request(Request::new(
        2.into(),
        "model/tree".into(),
        json!({}),
    )));
    wait(&conn, 2);
    std::thread::sleep(Duration::from_secs(3));
    let after = rss_kb();
    println!(
        "MEMORY projects={n} option={projects} before_kb={before} after_kb={after} delta_kb={}",
        after - before
    );
    let keys: usize = std::env::var("SYSML_MEM_KEYS")
        .ok()
        .and_then(|v| v.parse().ok())
        .unwrap_or(0);
    let uri = format!("file://{}", edited.display());
    send(Message::Notification(Notification::new(
        "textDocument/didOpen".into(),
        json!({"textDocument": {"uri": uri, "languageId": "sysml", "version": 1, "text": key_text(0)}}),
    )));
    while conn.receiver.recv_timeout(Duration::from_secs(1)).is_ok() {}
    let mut times = Vec::new();
    for i in 1..=keys {
        let start = std::time::Instant::now();
        send(Message::Notification(Notification::new(
            "textDocument/didChange".into(),
            json!({"textDocument": {"uri": uri, "version": i + 1}, "contentChanges": [{"text": key_text(i)}]}),
        )));
        loop {
            let m = conn.receiver.recv_timeout(Duration::from_secs(120));
            if matches!(m, Ok(Message::Notification(n)) if n.method == "model/changed") {
                break;
            }
        }
        times.push(start.elapsed());
        while conn
            .receiver
            .recv_timeout(Duration::from_millis(100))
            .is_ok()
        {}
    }
    times.sort();
    if let Some(t) = times.get(times.len() / 2) {
        println!("KEYSTROKE projects={n} option={projects} deps={deps} median={t:?}");
    }
    send(Message::Request(Request::new(
        3.into(),
        "shutdown".into(),
        Value::Null,
    )));
    wait(&conn, 3);
    send(Message::Notification(Notification::new(
        "exit".into(),
        Value::Null,
    )));
    let _ = handle.join();
    let _ = std::fs::remove_dir_all(&tmp);
}

fn wait(conn: &Connection, id: i32) {
    loop {
        if let Message::Response(r) = conn
            .receiver
            .recv_timeout(Duration::from_secs(120))
            .unwrap()
        {
            if r.id == id.into() {
                return;
            }
        }
    }
}
