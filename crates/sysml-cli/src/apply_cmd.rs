//! `sysml apply --ops FILE|-` (D163): tool operations as one all-or-nothing transaction.
//!
//! With a live workspace server the operations go to it as one `sysml/applyOps` request, so they
//! run against the open buffers and the editor applies the result once; with none they run on the
//! files on disk.

use crate::args::ServerSel;
use crate::check_cmd::{self, io_error, usage};
use crate::commands::Outcome;
use crate::envelope::{EXIT_FINDINGS, EXIT_IO, EXIT_SERVER};
use crate::headless::{self, Headless};
use crate::mcp::{self, CallError};
use crate::verbs;
use serde_json::{json, Value};
use std::io::Read;
use std::path::Path;
use sysml_core::apply::{parse_ops, run_ops};
use sysml_core::check::{IdReport, Problem};
use sysml_core::edit::SourceFile;
use sysml_core::ids::Sidecar;

/// An operation failed: nothing was written, exit 1.
fn failed(index: u64, tool: &str, error: &str) -> Outcome {
    let msg = format!("operation {index} ({tool}) failed: {error} Nothing was written.");
    Outcome {
        exit: EXIT_FINDINGS,
        data: json!({
            "written": false,
            "failed": {"index": index, "tool": tool, "error": error},
        }),
        diagnostics: vec![json!({
            "file": "",
            "range": {"start": {"line": 0, "character": 0}, "end": {"line": 0, "character": 0}},
            "severity": "error",
            "code": "apply.failed",
            "message": msg,
        })],
        error: None,
        text: msg,
    }
}

/// Something failed after files were written (or may have been): exit 3 with `written` set.
fn after_write(msg: String, written: bool, files: &[String]) -> Outcome {
    Outcome {
        exit: EXIT_IO,
        data: json!({"written": written, "filesWritten": files}),
        diagnostics: vec![],
        error: Some(msg),
        text: String::new(),
    }
}

fn success(
    after: &Headless,
    problems: &[Problem],
    ids: &IdReport,
    operations: Vec<Value>,
    written: Vec<String>,
) -> Outcome {
    let mut text = format!(
        "{} operations applied, {} files written",
        operations.len(),
        written.len()
    );
    for o in &operations {
        text.push_str(&format!(
            "\n  {}. {}: {}",
            o["index"],
            o["tool"].as_str().unwrap_or(""),
            o["summary"].as_str().unwrap_or("")
        ));
    }
    let data = json!({"written": true, "operations": operations, "filesWritten": written});
    let (exit, data, diagnostics, list_text) = check_cmd::render(
        after.project.docs.len(),
        problems,
        ids,
        !after.project.docs.iter().all(|d| d.errors == 0),
        data,
    );
    Outcome {
        exit,
        data,
        diagnostics,
        error: None,
        text: format!("{text}\n{list_text}"),
    }
}

pub fn run(ws: &Path, ops: &str, sel: &ServerSel) -> Outcome {
    let raw = if ops == "-" {
        let mut s = String::new();
        if let Err(e) = std::io::stdin().read_to_string(&mut s) {
            return io_error(format!("stdin: {e}"));
        }
        s
    } else {
        match std::fs::read_to_string(ops) {
            Ok(t) => t,
            Err(e) => return io_error(format!("{ops}: {e}")),
        }
    };
    let list = match parse_ops(&raw) {
        Ok(l) => l,
        Err(e) => return usage(e),
    };
    let server = match verbs::pick_server(ws, sel) {
        Ok(s) => s,
        Err(o) => return o,
    };
    match server {
        Some((rec, root)) => via_server(&rec, &root, ws, &raw),
        None => headless_run(ws, &list),
    }
}

fn via_server(rec: &crate::discovery::Record, root: &Path, ws: &Path, raw: &str) -> Outcome {
    let h = match headless::load(root, false, false) {
        Ok(h) => h,
        Err(e) => return io_error(e),
    };
    let (prev, _) = match Sidecar::load(&Sidecar::path_for(&h.root), &h.root) {
        Ok(p) => p,
        Err(e) => return io_error(e),
    };
    let ops: Value = serde_json::from_str(raw).unwrap_or(Value::Null);
    let r = match mcp::apply_ops_once(
        rec,
        root,
        &headless::canon(ws).unwrap_or_else(|_| ws.to_path_buf()),
        ops,
    ) {
        Ok(r) => r,
        Err(CallError::Unreachable(m) | CallError::OutcomeUnknown(m)) => {
            return Outcome {
                exit: EXIT_SERVER,
                data: json!({}),
                diagnostics: vec![],
                error: Some(m),
                text: String::new(),
            }
        }
        Err(CallError::InvalidInput(m)) => return usage(m),
        Err(CallError::Server(m)) => return refused(m),
    };
    let s = r.structured.clone().unwrap_or(Value::Null);
    if r.is_error {
        if let Some(f) = s.get("failed") {
            return failed(
                f["index"].as_u64().unwrap_or(0),
                f["tool"].as_str().unwrap_or(""),
                f["error"].as_str().unwrap_or(""),
            );
        }
        return refused(r.text);
    }
    // The editor (or the server) saved the files: read the result from disk.
    let after = match headless::load(root, false, false) {
        Ok(a) => a,
        Err(e) => return after_write(e, true, &[]),
    };
    let (problems, ids) = check_cmd::analyse(&after, &prev, None, false, false);
    let operations = s["operations"].as_array().cloned().unwrap_or_default();
    let written: Vec<String> = s["filesWritten"]
        .as_array()
        .into_iter()
        .flatten()
        .filter_map(Value::as_str)
        .map(|u| headless::rel(&after.root, &headless::path_of(u)))
        .collect();
    success(&after, &problems, &ids, operations, written)
}

fn refused(reason: String) -> Outcome {
    Outcome {
        exit: EXIT_FINDINGS,
        data: json!({"written": false}),
        diagnostics: vec![json!({
            "file": "",
            "range": {"start": {"line": 0, "character": 0}, "end": {"line": 0, "character": 0}},
            "severity": "error",
            "code": "refused",
            "message": reason,
        })],
        error: None,
        text: format!("refused: {reason}"),
    }
}

fn headless_run(ws: &Path, list: &[sysml_core::apply::Op]) -> Outcome {
    for op in list {
        if let Err(e) = headless::check_project(ws, &op.args) {
            return verbs::refused(e);
        }
    }
    let h = match headless::load(ws, false, false) {
        Ok(h) => h,
        Err(e) => return io_error(e),
    };
    let (prev, _) = match Sidecar::load(&Sidecar::path_for(&h.root), &h.root) {
        Ok(p) => p,
        Err(e) => return io_error(e),
    };
    let sources: Vec<SourceFile> = h
        .project
        .docs
        .iter()
        .map(|d| SourceFile {
            uri: d.uri.clone(),
            file: d.file.clone(),
            text: d.text.clone(),
        })
        .collect();
    let deps: Vec<SourceFile> = h.project.dependencies.clone();
    let diagrams = h
        .project
        .diagrams
        .iter()
        .map(|d| (d.uri.clone(), d.text.clone()))
        .collect();
    let mut root_uri = headless::uri_of(&h.root);
    if !root_uri.ends_with('/') {
        root_uri.push('/');
    }
    let applied = match run_ops(&root_uri, sources, deps, diagrams, &prev, list, true) {
        Ok(a) => a,
        Err(f) => return failed(f.index as u64, &f.tool, &f.error),
    };
    let written: Vec<String> = applied
        .files
        .iter()
        .map(|(u, _)| headless::rel(&h.root, &headless::path_of(u)))
        .collect();
    let writes = applied
        .files
        .iter()
        .map(|(u, t)| (headless::path_of(u), t.clone()))
        .collect();
    if let Err(f) = headless::write_all(writes) {
        return after_write(f.message, f.partial, if f.partial { &written } else { &[] });
    }
    // Reconcile against the sidecar the operations ended with, so the IDs they minted (and the
    // diagrams written with them) are the stored ones. Elements deleted by the operations are
    // tombstoned now (the in-memory reconcile has no clock).
    let mut basis = applied.sidecar.clone();
    let now = sysml_core::ids::live::now_secs();
    for t in basis.tombstones.values_mut() {
        if t.deleted_at == 0 {
            t.deleted_at = now;
        }
    }
    let after = match headless::load_with(ws, false, false, Some(basis)) {
        Ok(a) => a,
        Err(e) => return after_write(e, true, &written),
    };
    let (problems, ids) = check_cmd::analyse(&after, &prev, None, false, false);
    if let Err(e) = check_cmd::save_sidecar_if_clean(&after) {
        return after_write(e, true, &written);
    }
    success(
        &after,
        &problems,
        &ids,
        applied
            .results
            .iter()
            .map(|r| json!({"index": r.index, "tool": r.tool, "summary": r.summary}))
            .collect(),
        written,
    )
}
