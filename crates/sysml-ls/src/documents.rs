//! `model/documents` for a folder without a running server: the same payload the language server
//! returns, produced by an in-memory server (used by `sysml model documents`).

use lsp_server::{Connection, Message, Notification, Request};
use serde_json::{json, Value};
use std::path::Path;
use std::time::Duration;

const TIMEOUT: Duration = Duration::from_secs(120);

fn call(conn: &Connection, id: i32, method: &str, params: Value) -> Result<Value, String> {
    conn.sender
        .send(Message::Request(Request::new(
            id.into(),
            method.into(),
            params,
        )))
        .map_err(|e| e.to_string())?;
    loop {
        match conn
            .receiver
            .recv_timeout(TIMEOUT)
            .map_err(|e| format!("{method}: {e}"))?
        {
            Message::Response(r) if r.id == id.into() => {
                return r.response_result.map_err(|e| e.message);
            }
            _ => {}
        }
    }
}

/// The `model/documents` answer for the workspace at `root`. `paths` (absolute or relative to
/// `root`) limit the workspace documents; none means all of them. With `library`, the library
/// documents that the chosen documents resolve into (transitively) are included.
pub fn model_documents(root: &Path, paths: &[String], library: bool) -> Result<Value, String> {
    let root = std::fs::canonicalize(root).map_err(|e| format!("{}: {e}", root.display()))?;
    let (server, conn) = Connection::memory();
    let handle = std::thread::spawn(move || {
        let _ = crate::run(&server);
    });
    let result = (|| {
        let uri = format!("file://{}", root.display());
        call(
            &conn,
            1,
            "initialize",
            json!({"capabilities": {}, "workspaceFolders": [{"uri": uri, "name": "w"}]}),
        )?;
        conn.sender
            .send(Message::Notification(Notification::new(
                "initialized".into(),
                json!({}),
            )))
            .map_err(|e| e.to_string())?;
        let all = call(&conn, 2, "model/documents", json!({"library": true}))?;
        let docs = all["documents"].as_array().cloned().unwrap_or_default();
        let wanted: Vec<String> = paths
            .iter()
            .map(|p| {
                let p = Path::new(p);
                let abs = if p.is_absolute() {
                    p.to_path_buf()
                } else {
                    root.join(p)
                };
                let abs = std::fs::canonicalize(&abs).unwrap_or(abs);
                format!("file://{}", abs.display())
            })
            .collect();
        let mut missing: Vec<String> = Vec::new();
        let mut keep: Vec<String> = Vec::new();
        if wanted.is_empty() {
            keep.extend(
                docs.iter()
                    .filter(|d| d["library"] == false)
                    .filter_map(|d| d["uri"].as_str().map(str::to_string)),
            );
        } else {
            for w in &wanted {
                if docs
                    .iter()
                    .any(|d| d["uri"].as_str() == Some(w) && d["library"] == false)
                {
                    keep.push(w.clone());
                } else {
                    missing.push(w.clone());
                }
            }
        }
        if library {
            let mut i = 0;
            while i < keep.len() {
                let doc = docs.iter().find(|d| d["uri"].as_str() == Some(&keep[i]));
                for e in doc
                    .and_then(|d| d["elements"].as_array())
                    .into_iter()
                    .flatten()
                {
                    for hit in e["resolved"]
                        .as_object()
                        .into_iter()
                        .flat_map(|m| m.values())
                    {
                        if let Some(u) = hit[0].as_str() {
                            if !keep.iter().any(|k| k == u) {
                                keep.push(u.to_string());
                            }
                        }
                    }
                }
                i += 1;
            }
        }
        let out: Vec<&Value> = docs
            .iter()
            .filter(|d| {
                d["uri"]
                    .as_str()
                    .is_some_and(|u| keep.iter().any(|k| k == u))
            })
            .collect();
        Ok(json!({"revision": all["revision"], "documents": out, "missing": missing}))
    })();
    let _ = call(&conn, 99, "shutdown", Value::Null);
    let _ = conn.sender.send(Message::Notification(Notification::new(
        "exit".into(),
        Value::Null,
    )));
    let _ = handle.join();
    result
}
