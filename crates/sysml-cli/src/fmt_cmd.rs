//! `sysml fmt` (D238): format the project's own files in place, check them, or filter stdin.

use crate::check_cmd::{io_error, usage};
use crate::commands::Outcome;
use crate::envelope::{EXIT_FINDINGS, EXIT_OK};
use crate::headless;
use serde_json::json;
use std::io::{Read, Write};
use std::path::{Path, PathBuf};
use sysml_core::format::{format_text, FormatError, FormatOptions};
use sysml_core::ids::live::{now_secs, IdTable, Input};
use sysml_core::ids::Sidecar;
use sysml_core::model::ElementTree;
use sysml_core::parser::{parse_with, Dialect};

/// A file the formatter changes: path, text before, text after.
type Changed = (PathBuf, String, String);

fn dialect_of(p: &Path) -> Dialect {
    Dialect::from_extension(p.extension().and_then(|e| e.to_str()).unwrap_or(""))
}

/// The `[format]` table of the project at `root`.
fn options_of(root: &Path) -> FormatOptions {
    sysml_core::project::load_project(root)
        .and_then(|p| p.manifest)
        .map(|m| FormatOptions::from_config(&m.format))
        .unwrap_or_default()
}

fn describe(text: &str, e: &FormatError) -> String {
    match e {
        FormatError::Syntax { offset, message } => {
            let (l, c) = headless::line_col(text, *offset);
            format!("{}:{}: {message}", l + 1, c + 1)
        }
        FormatError::Internal(_) => e.to_string(),
    }
}

/// The project's own files, `[scope]` applied (all model files without a manifest).
fn own_files(root: &Path) -> Vec<PathBuf> {
    match sysml_core::project::load_project(root).and_then(|p| p.manifest) {
        Some(m) => sysml_core::project::collect_project_files(root, &m.scope, &[]),
        None => {
            let mut v = Vec::new();
            let _ = crate::commands::collect(root, &mut v);
            v
        }
    }
}

fn run_stdin(ws: &Path, json_out: bool) -> Outcome {
    let mut text = String::new();
    if let Err(e) = std::io::stdin().read_to_string(&mut text) {
        return io_error(format!("stdin: {e}"));
    }
    match format_text(&text, Dialect::SysML, &options_of(ws)) {
        Ok(out) => {
            if json_out {
                return Outcome {
                    exit: EXIT_OK,
                    text: String::new(),
                    data: json!({"text": out}),
                    diagnostics: vec![],
                    error: None,
                };
            }
            let mut so = std::io::stdout();
            let _ = so.write_all(out.as_bytes());
            let _ = so.flush();
            Outcome {
                exit: EXIT_OK,
                text: String::new(),
                data: json!({}),
                diagnostics: vec![],
                error: None,
            }
        }
        Err(e) => Outcome {
            exit: EXIT_FINDINGS,
            text: String::new(),
            data: json!({}),
            diagnostics: vec![],
            error: Some(describe(&text, &e)),
        },
    }
}

pub fn run(ws: &Path, paths: &[PathBuf], check: bool, stdin: bool, json_out: bool) -> Outcome {
    if stdin {
        if !paths.is_empty() {
            return usage("--stdin takes no path.".into());
        }
        return run_stdin(ws, json_out);
    }
    let root = match headless::canon(ws) {
        Ok(r) => r,
        Err(e) => return io_error(format!("{}: {e}", ws.display())),
    };
    let own = own_files(&root);
    let mut list: Vec<PathBuf> = Vec::new();
    if paths.is_empty() {
        list = own;
    } else {
        for p in paths {
            let abs = if p.is_absolute() {
                p.clone()
            } else {
                ws.join(p)
            };
            let Ok(c) = headless::canon(&abs) else {
                return usage(format!("{} does not exist.", p.display()));
            };
            if c.is_dir() {
                list.extend(own.iter().filter(|f| f.starts_with(&c)).cloned());
            } else {
                list.push(c);
            }
        }
        list.sort();
        list.dedup();
    }
    let opts = options_of(&root);
    let mut changed: Vec<Changed> = Vec::new();
    let mut skipped: Vec<(String, String)> = Vec::new();
    for f in &list {
        let rel = headless::rel(&root, f);
        let text = match std::fs::read_to_string(f) {
            Ok(t) => t,
            Err(e) => return io_error(format!("{}: {e}", f.display())),
        };
        match format_text(&text, dialect_of(f), &opts) {
            Ok(new) if new != text => changed.push((f.clone(), text, new)),
            Ok(_) => {}
            Err(e) => skipped.push((rel, describe(&text, &e))),
        }
    }
    if !check && !changed.is_empty() {
        if let Err(e) = write_with_ids(&root, &changed, &list) {
            return io_error(e);
        }
    }
    let changed_names: Vec<String> = changed.iter().map(|c| headless::rel(&root, &c.0)).collect();
    let mut lines: Vec<String> = changed_names
        .iter()
        .map(|n| format!("{} {n}", if check { "would change" } else { "formatted" }))
        .collect();
    lines.extend(skipped.iter().map(|(f, e)| format!("skipped {f}: {e}")));
    lines.push(format!(
        "{} checked, {} changed, {} skipped",
        list.len(),
        changed.len(),
        skipped.len()
    ));
    let bad = !skipped.is_empty() || (check && !changed.is_empty());
    Outcome {
        exit: if bad { EXIT_FINDINGS } else { EXIT_OK },
        text: lines.join("\n"),
        data: json!({
            "checked": list.len(),
            "changed": changed_names,
            "skipped": skipped.iter().map(|(f, e)| json!({"file": f, "error": e})).collect::<Vec<_>>(),
        }),
        diagnostics: vec![],
        error: None,
    }
}

/// Write the files, reconciling their IDs with the text before and after (D235). The sidecar is
/// only touched when the project already has one.
fn write_with_ids(root: &Path, changed: &[Changed], _all: &[PathBuf]) -> Result<(), String> {
    let sc_path = Sidecar::path_for(root);
    let mut table = if sc_path.exists() {
        let (prev, _) = Sidecar::load(&sc_path, root)?;
        let mut t = IdTable::new(prev);
        reconcile(&mut t, root, changed, |c| &c.1)?;
        Some(t)
    } else {
        None
    };
    let writes: Vec<(PathBuf, String)> =
        changed.iter().map(|c| (c.0.clone(), c.2.clone())).collect();
    headless::write_all(writes).map_err(|e| e.message)?;
    if let Some(t) = table.as_mut() {
        reconcile(t, root, changed, |c| &c.2)?;
        t.save(&sc_path, now_secs(), true)
            .map_err(|e| format!("{}: {e}", sc_path.display()))?;
    }
    Ok(())
}

fn reconcile(
    t: &mut IdTable,
    root: &Path,
    changed: &[Changed],
    text: impl Fn(&Changed) -> &String,
) -> Result<(), String> {
    let rels: Vec<String> = changed.iter().map(|c| headless::rel(root, &c.0)).collect();
    let trees: Vec<ElementTree> = changed
        .iter()
        .map(|c| ElementTree::build(&parse_with(text(c), dialect_of(&c.0)).cst))
        .collect();
    let inputs: Vec<Input> = changed
        .iter()
        .zip(&rels)
        .zip(&trees)
        .map(|((c, r), tree)| Input {
            key: r,
            rel: r,
            tree,
            source: text(c),
        })
        .collect();
    t.update(&inputs, &[], &[], now_secs())
}
