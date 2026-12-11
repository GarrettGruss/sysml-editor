//! `sysml index`: build or refresh `.sysml/ids.json` (stable element IDs).

use crate::commands::Outcome;
use crate::envelope::{EXIT_FINDINGS, EXIT_IO, EXIT_OK};
use crate::headless;
use serde_json::{json, Value};
use std::path::Path;
use sysml_core::ids::Sidecar;

fn io(msg: String) -> Outcome {
    Outcome {
        exit: EXIT_IO,
        data: json!({}),
        diagnostics: vec![],
        error: Some(msg),
        text: String::new(),
    }
}

pub fn run(ws: &Path, check: bool, rebuild: bool) -> Outcome {
    let h = match headless::load(ws, rebuild, false) {
        Ok(h) => h,
        Err(e) => return io(e),
    };
    let elements: usize = h.project.docs.iter().map(|d| d.ids.len()).sum();
    let minted = h
        .project
        .docs
        .iter()
        .flat_map(|d| &d.ids)
        .filter(|i| !h.prev_ids.contains(*i))
        .count();
    let tombstoned = h
        .sidecar
        .tombstones
        .keys()
        .filter(|i| !h.prev_tombstones.contains(*i))
        .count();
    let mut ambiguous: Vec<Value> = Vec::new();
    for a in &h.ambiguities {
        for (di, d) in h.project.docs.iter().enumerate() {
            if d.file != a.file {
                continue;
            }
            for (ei, e) in d.tree.elements.iter().enumerate() {
                if e.kind == a.kind && e.name.clone().unwrap_or_default() == a.name {
                    if let Some(v) = headless::element_json(&h, di, ei) {
                        ambiguous.push(v);
                    }
                }
            }
        }
    }
    if !check {
        let path = Sidecar::path_for(&h.root);
        if let Err(e) = h.sidecar.save(&path) {
            return io(format!("{}: {e}", path.display()));
        }
    }
    let mut text = format!(
        "{elements} elements in {} files, {minted} minted, {tombstoned} tombstoned",
        h.project.docs.len()
    );
    for a in &ambiguous {
        text.push_str(&format!(
            "\nambiguous: {} ({}:{})",
            a["qualifiedName"].as_str().unwrap_or(""),
            a["file"].as_str().unwrap_or(""),
            a["range"]["start"]["line"].as_u64().unwrap_or(0) + 1
        ));
    }
    Outcome {
        exit: if check && !ambiguous.is_empty() {
            EXIT_FINDINGS
        } else {
            EXIT_OK
        },
        data: json!({
            "elements": elements,
            "files": h.project.docs.len(),
            "minted": minted,
            "tombstoned": tombstoned,
            "ambiguous": ambiguous,
        }),
        diagnostics: vec![],
        error: None,
        text,
    }
}
