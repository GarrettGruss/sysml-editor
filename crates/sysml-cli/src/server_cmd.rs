//! `sysml server --stdio` and `sysml server status`.

use crate::discovery;
use serde_json::json;
use std::path::PathBuf;

fn flag_value(args: &[String], name: &str) -> Option<String> {
    args.iter()
        .position(|a| a == name)
        .and_then(|i| args.get(i + 1))
        .cloned()
}

fn workspace(args: &[String]) -> PathBuf {
    let ws = flag_value(args, "--workspace")
        .map(PathBuf::from)
        .unwrap_or_else(|| std::env::current_dir().unwrap_or_default());
    std::fs::canonicalize(&ws).unwrap_or(ws)
}

/// Handle `sysml server ARGS`; returns the process exit code.
pub fn run(args: &[String]) -> i32 {
    if args.first().map(String::as_str) == Some("status") {
        return status(args);
    }
    if args.iter().any(|a| a == "--stdio") {
        let ws = workspace(args);
        let rec = discovery::write_record(&ws, "stdio", None).ok();
        let result = sysml_ls::run_stdio();
        if let Some(p) = rec {
            discovery::remove_record(&p);
        }
        return match result {
            Ok(code) => code,
            Err(e) => {
                eprintln!("sysml server: {e}");
                3
            }
        };
    }
    eprintln!("usage: sysml server [--stdio | status] [--workspace DIR] [--format json]");
    2
}

fn status(args: &[String]) -> i32 {
    let records = discovery::live_records(&workspace(args));
    if flag_value(args, "--format").as_deref() == Some("json") {
        let servers: Vec<_> = records.iter().map(|r| r.to_json()).collect();
        let env = json!({
            "schemaVersion": "1.0",
            "cliVersion": env!("CARGO_PKG_VERSION"),
            "command": "server",
            "ok": true,
            "exitCode": 0,
            "data": { "transport": "stdio", "servers": servers },
            "diagnostics": [],
        });
        println!("{env}");
    } else if records.is_empty() {
        println!("No live servers.");
    } else {
        for r in &records {
            println!(
                "pid {}  server {}  started {}  {}  {}  {}",
                r.pid,
                r.server_version,
                r.started_at,
                if r.dev_host { "dev host" } else { "installed" },
                r.socket.as_deref().unwrap_or(&r.transport),
                r.workspace
            );
        }
    }
    0
}
