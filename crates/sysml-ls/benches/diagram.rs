//! Budget of design D130 for `model/diagram`: a diagram of 100 nodes in under 80 ms of server time
//! (the 500 ms open budget of #395 keeps the rest for the two hops and the webview). The budget is
//! asserted once before the criterion run; set `SYSML_BENCH_NO_ASSERT=1` to only print it on a
//! slower machine.

use criterion::{criterion_group, criterion_main, Criterion};
use lsp_server::{Connection, Message, Request};
use serde_json::{json, Value};
use std::time::Duration;

fn request(c: &Connection, id: i32, method: &str, params: Value) -> Value {
    c.sender
        .send(Message::Request(Request::new(
            id.into(),
            method.into(),
            params,
        )))
        .unwrap();
    loop {
        if let Message::Response(r) = c.receiver.recv_timeout(Duration::from_secs(30)).unwrap() {
            if r.id == id.into() {
                return r.response_result.expect("request failed");
            }
        }
    }
}

fn diagram(c: &mut Criterion) {
    let dir = std::path::PathBuf::from(env!("CARGO_TARGET_TMPDIR")).join("bench-diagram");
    let _ = std::fs::remove_dir_all(&dir);
    std::fs::create_dir_all(&dir).unwrap();
    let mut model = String::from("package A {\n");
    for i in 0..100 {
        model.push_str(&format!("  part def P{i} {{ part sub{i}; }}\n"));
    }
    model.push_str("}\n");
    std::fs::write(dir.join("a.sysml"), model).unwrap();
    let nodes: Vec<Value> = (0..100)
        .map(|i| json!({"id": format!("n{i}"), "ref": format!("A::P{i}"), "x": i * 10, "y": 5}))
        .collect();
    let text = serde_json::to_string(&json!({"version": 1, "kind": "general", "root": "A", "sources": [], "nodes": nodes, "edges": []})).unwrap();
    std::fs::write(dir.join("d.sysmld"), &text).unwrap();

    let (server, conn) = Connection::memory();
    let handle = std::thread::spawn(move || {
        sysml_ls::run(&server).unwrap();
    });
    let root = format!("file://{}", dir.display());
    request(
        &conn,
        1,
        "initialize",
        json!({"capabilities": {}, "workspaceFolders": [{"uri": root, "name": "w"}]}),
    );
    conn.sender
        .send(Message::Notification(lsp_server::Notification::new(
            "initialized".into(),
            json!({}),
        )))
        .unwrap();
    let params = json!({"uri": format!("{root}/d.sysmld")});
    let mut id = 10;
    // The first call after the index is built is the budget (a version 1 file upgraded in memory).
    let first = request(&conn, id, "model/diagram", params.clone());
    let ms = first["server_ms"].as_f64().unwrap();
    println!("budget model/diagram 100 nodes: {ms:.2} ms server time (limit 80 ms)");
    if std::env::var_os("SYSML_BENCH_NO_ASSERT").is_none() {
        assert!(ms < 80.0, "model/diagram took {ms} ms, budget 80 ms");
    }
    let mut g = c.benchmark_group("model_diagram");
    g.sample_size(20);
    g.bench_function("diagram_100_nodes", |b| {
        b.iter(|| {
            id += 1;
            request(&conn, id, "model/diagram", params.clone())
        })
    });
    g.finish();
    request(&conn, 999_999, "shutdown", Value::Null);
    conn.sender
        .send(Message::Notification(lsp_server::Notification::new(
            "exit".into(),
            Value::Null,
        )))
        .unwrap();
    handle.join().unwrap();
}

criterion_group!(benches, diagram);
criterion_main!(benches);
