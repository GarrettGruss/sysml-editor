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
    model_documents_cached(root, paths, library, &mut LibraryCache::default())
}

/// Library documents already serialized, by URI. The embedded library never changes, so a caller
/// that answers many requests (`sysml model documents --serve`) keeps one cache for all of them.
#[derive(Default)]
pub struct LibraryCache(std::collections::HashMap<String, Value>);

/// [`model_documents`] with library documents taken from, and added to, `cache`.
pub fn model_documents_cached(
    root: &Path,
    paths: &[String],
    library: bool,
    cache: &mut LibraryCache,
) -> Result<Value, String> {
    let root = std::fs::canonicalize(root).map_err(|e| format!("{}: {e}", root.display()))?;
    let (server, conn) = Connection::memory();
    let handle = std::thread::spawn(move || crate::run(&server).map_err(|e| e.to_string()));
    let result = (|| {
        let uri = file_uri(&root)?;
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
        // Only the workspace documents first: serializing the whole library costs seconds, so the
        // library documents the chosen ones resolve into are fetched by URI afterwards.
        let all = call(&conn, 2, "model/documents", json!({"library": false}))?;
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
                file_uri(&abs)
            })
            .collect::<Result<_, _>>()?;
        let mut missing: Vec<String> = Vec::new();
        let mut out: Vec<Value> = if wanted.is_empty() {
            docs
        } else {
            let mut out = Vec::new();
            for w in &wanted {
                match docs.iter().find(|d| d["uri"].as_str() == Some(w)) {
                    Some(d) => out.push(d.clone()),
                    None => missing.push(w.clone()),
                }
            }
            out
        };
        if library {
            let mut id = 3;
            let mut done = 0;
            while done < out.len() {
                let mut next: Vec<String> = Vec::new();
                for d in &out[done..] {
                    for e in d["elements"].as_array().into_iter().flatten() {
                        for hit in e["resolved"]
                            .as_object()
                            .into_iter()
                            .flat_map(|m| m.values())
                        {
                            if let Some(u) = hit[0].as_str() {
                                let known = out.iter().any(|d| d["uri"].as_str() == Some(u));
                                if !known && !next.iter().any(|n| n == u) {
                                    next.push(u.to_string());
                                }
                            }
                        }
                    }
                }
                done = out.len();
                if next.is_empty() {
                    break;
                }
                let fetch: Vec<&String> =
                    next.iter().filter(|u| !cache.0.contains_key(*u)).collect();
                if !fetch.is_empty() {
                    let got = call(
                        &conn,
                        id,
                        "model/documents",
                        json!({"uris": fetch, "library": false}),
                    )?;
                    id += 1;
                    for d in got["documents"].as_array().into_iter().flatten() {
                        if let Some(u) = d["uri"].as_str() {
                            cache.0.insert(u.to_string(), d.clone());
                        }
                    }
                }
                out.extend(next.iter().filter_map(|u| cache.0.get(u).cloned()));
            }
        }
        Ok(json!({"revision": all["revision"], "documents": out, "missing": missing}))
    })();
    let _ = call(&conn, 99, "shutdown", Value::Null);
    let _ = conn.sender.send(Message::Notification(Notification::new(
        "exit".into(),
        Value::Null,
    )));
    let ended = handle.join();
    // When the server thread failed, its own error says why the calls went unanswered.
    result.map_err(|e| match ended {
        Err(panic) => format!("{e} (language server panicked: {})", panic_text(&panic)),
        Ok(Err(cause)) => format!("{e} (language server stopped: {cause})"),
        Ok(Ok(_)) => e,
    })
}

/// The `file:` URI of an absolute path, as the server forms it (`file:///C:/...` on Windows, also
/// for the `\\?\` paths that `canonicalize` returns there).
fn file_uri(path: &Path) -> Result<String, String> {
    url::Url::from_file_path(path)
        .map(|u| u.to_string())
        .map_err(|()| format!("{}: not an absolute file path", path.display()))
}

fn panic_text(panic: &(dyn std::any::Any + Send)) -> String {
    panic
        .downcast_ref::<&str>()
        .map(|s| (*s).to_string())
        .or_else(|| panic.downcast_ref::<String>().cloned())
        .unwrap_or_else(|| "unknown panic".into())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn file_uri_is_the_uri_the_server_forms() {
        #[cfg(windows)]
        assert_eq!(
            file_uri(Path::new(r"\\?\C:\w\a b.sysml")).unwrap(),
            "file:///C:/w/a%20b.sysml"
        );
        #[cfg(not(windows))]
        assert_eq!(
            file_uri(Path::new("/w/a b.sysml")).unwrap(),
            "file:///w/a%20b.sysml"
        );
        assert!(file_uri(Path::new("relative")).is_err());
    }
}
