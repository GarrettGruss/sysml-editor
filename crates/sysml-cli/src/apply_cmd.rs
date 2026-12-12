//! `sysml apply --ops FILE|-` (D163): tool operations as one all-or-nothing transaction.

use crate::check_cmd::{self, usage};
use crate::commands::Outcome;
use crate::envelope::EXIT_FINDINGS;
use crate::headless;
use serde_json::{json, Value};
use std::io::Read;
use std::path::Path;
use sysml_core::apply::{parse_ops, run_ops};
use sysml_core::edit::{NewFile, Plan, SourceFile};
use sysml_core::ids::Sidecar;

pub fn run(ws: &Path, ops: &str) -> Outcome {
    let raw = if ops == "-" {
        let mut s = String::new();
        if let Err(e) = std::io::stdin().read_to_string(&mut s) {
            return usage(format!("stdin: {e}"));
        }
        s
    } else {
        match std::fs::read_to_string(ops) {
            Ok(t) => t,
            Err(e) => return usage(format!("{ops}: {e}")),
        }
    };
    let list = match parse_ops(&raw) {
        Ok(l) => l,
        Err(e) => return usage(e),
    };
    let h = match headless::load(ws, false, false) {
        Ok(h) => h,
        Err(e) => return usage(e),
    };
    let (prev, _) = match Sidecar::load(&Sidecar::path_for(&h.root), &h.root) {
        Ok(p) => p,
        Err(e) => return usage(e),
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
    let applied = match run_ops(&root_uri, sources, diagrams, &prev, &list, true) {
        Ok(a) => a,
        Err(f) => {
            let msg = format!(
                "operation {} ({}) failed: {} Nothing was written.",
                f.index, f.tool, f.error
            );
            return Outcome {
                exit: EXIT_FINDINGS,
                data: json!({
                    "written": false,
                    "failed": {"index": f.index, "tool": f.tool, "error": f.error},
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
            };
        }
    };
    // Write every changed file together (temporary files first, then the renames).
    let plan = Plan {
        new_files: applied
            .files
            .iter()
            .map(|(uri, text)| NewFile {
                uri: uri.clone(),
                text: text.clone(),
                create_only: false,
            })
            .collect(),
        ..Plan::default()
    };
    if let Err(e) = headless::apply(&h, &plan) {
        return usage(e);
    }
    let after = match headless::load(ws, false, false) {
        Ok(a) => a,
        Err(e) => return usage(e),
    };
    let (problems, ids) = check_cmd::analyse(&after, &prev, None, false);
    if let Err(e) = check_cmd::save_sidecar_if_clean(&after) {
        return usage(e);
    }
    let written: Vec<String> = applied
        .files
        .iter()
        .map(|(u, _)| headless::rel(&after.root, &headless::path_of(u)))
        .collect();
    let operations: Vec<Value> = applied
        .results
        .iter()
        .map(|r| json!({"index": r.index, "tool": r.tool, "summary": r.summary}))
        .collect();
    let mut text = format!(
        "{} operations applied, {} files written",
        operations.len(),
        written.len()
    );
    for r in &applied.results {
        text.push_str(&format!("\n  {}. {}: {}", r.index, r.tool, r.summary));
    }
    let data = json!({"written": true, "operations": operations, "filesWritten": written});
    let (exit, data, diagnostics, list_text) =
        check_cmd::render(after.project.docs.len(), &problems, &ids, data);
    Outcome {
        exit,
        data,
        diagnostics,
        error: None,
        text: format!("{text}\n{list_text}"),
    }
}
