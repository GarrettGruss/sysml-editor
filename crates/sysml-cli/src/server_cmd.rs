//! `sysml server --stdio` and `sysml server status`.

use crate::commands::Outcome;
use crate::discovery;
use crate::envelope::{EXIT_IO, EXIT_OK};
use serde_json::json;
use std::path::Path;

/// Run the language server on stdio, with a discovery record for the workspace.
pub fn serve_stdio(ws: &Path) -> i32 {
    let ws = std::fs::canonicalize(ws).unwrap_or_else(|_| ws.to_path_buf());
    let rec = discovery::write_record(&ws, "stdio", None).ok();
    let result = sysml_ls::run_stdio();
    if let Some(p) = rec {
        discovery::remove_record(&p);
    }
    match result {
        Ok(code) => code,
        Err(e) => {
            eprintln!("sysml server: {e}");
            EXIT_IO
        }
    }
}

/// `sysml server status`: every live server of the workspace; dead records are cleaned up.
pub fn status(ws: &Path) -> Outcome {
    let ws = std::fs::canonicalize(ws).unwrap_or_else(|_| ws.to_path_buf());
    let records = discovery::live_records(&ws);
    let text = if records.is_empty() {
        "No live servers.".to_string()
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
