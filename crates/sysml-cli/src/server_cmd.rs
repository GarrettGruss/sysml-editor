//! `sysml server --stdio` and `sysml server status`.

use crate::commands::Outcome;
use crate::discovery;
use crate::envelope::{EXIT_IO, EXIT_OK};
use serde_json::json;
use std::path::{Path, PathBuf};

/// Run the language server on stdio. Once the client named the workspace roots, the server
/// listens on its local socket and writes a discovery record with that socket for each root
/// (`ws` when the client named none); the records are removed when the server exits.
pub fn serve_stdio(ws: &Path) -> i32 {
    let ws = crate::headless::canon(ws).unwrap_or_else(|_| ws.to_path_buf());
    let on_listen: sysml_ls::OnListen = Box::new(move |roots, socket| {
        let roots: Vec<PathBuf> = if roots.is_empty() {
            vec![ws.clone()]
        } else {
            roots
                .iter()
                .map(|r| crate::headless::canon(r).unwrap_or_else(|_| r.clone()))
                .collect()
        };
        roots
            .iter()
            .filter_map(|r| {
                discovery::write_record(r, "stdio", socket)
                    .map_err(|e| {
                        eprintln!("sysml server: no record in {}, the CLI and `sysml mcp` cannot find this server: {e}", r.display());
                    })
                    .ok()
            })
            .collect()
    });
    match sysml_ls::run_stdio_with(Some(on_listen)) {
        Ok(code) => code,
        Err(e) => {
            eprintln!("sysml server: {e}");
            EXIT_IO
        }
    }
}

/// `sysml server status`: every live server of the workspace; dead records are cleaned up.
pub fn status(ws: &Path) -> Outcome {
    let ws = crate::headless::canon(ws).unwrap_or_else(|_| ws.to_path_buf());
    let found = discovery::scan(&crate::verbs::server_root(&ws));
    let records = &found.live;
    let text = if records.is_empty() {
        discovery::no_live_note(&found)
    } else {
        records
            .iter()
            .map(|r| {
                format!(
                    "pid {}  server {}  started {}  {}  {}  {}",
                    r.pid,
                    r.server_version,
                    r.started_at,
                    if r.dev_host { "dev host" } else { "installed" },
                    r.socket.as_deref().unwrap_or(&r.transport),
                    r.workspace
                )
            })
            .collect::<Vec<_>>()
            .join("\n")
    };
    Outcome {
        exit: EXIT_OK,
        data: json!({
            "transport": "stdio",
            "servers": records.iter().map(|r| r.to_json()).collect::<Vec<_>>(),
        }),
        diagnostics: vec![],
        error: None,
        text,
    }
}
