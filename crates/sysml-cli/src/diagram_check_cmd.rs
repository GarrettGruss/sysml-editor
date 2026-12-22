//! `sysml diagram check [PATHS...]`: problems of `.sysmld` files, recursively (#677).

use crate::check_cmd::{io_error, usage};
use crate::commands::Outcome;
use crate::envelope::{EXIT_FINDINGS, EXIT_OK};
use serde_json::json;
use std::path::{Path, PathBuf};
use sysml_core::tools::{check_diagrams, diagnostic_json, ToolContext};
use sysml_core::validate::Severity;

fn collect(p: &Path, out: &mut Vec<PathBuf>) -> std::io::Result<()> {
    if p.is_dir() {
        let mut entries: Vec<_> = std::fs::read_dir(p)?.collect::<Result<_, _>>()?;
        entries.sort_by_key(|e| e.file_name());
        for e in entries {
            let name = e.file_name().to_string_lossy().to_string();
            let q = e.path();
            if q.is_dir() {
                if !name.starts_with('.') && name != "node_modules" && name != "target" {
                    collect(&q, out)?;
                }
            } else if q.extension().is_some_and(|x| x == "sysmld") {
                out.push(q);
            }
        }
    } else {
        out.push(p.to_path_buf());
    }
    Ok(())
}

pub fn run(ws: &Path, paths: &[PathBuf], strict: bool) -> Outcome {
    let root = crate::headless::canon(ws).unwrap_or_else(|_| ws.to_path_buf());
    let mut files = Vec::new();
    if paths.is_empty() {
        if let Err(e) = collect(&root, &mut files) {
            return io_error(format!("{}: {e}", root.display()));
        }
    }
    for p in paths {
        let abs = if p.is_absolute() {
            p.clone()
        } else {
            root.join(p)
        };
        if !abs.exists() {
            return usage(format!("{} does not exist.", p.display()));
        }
        if abs.is_file() && abs.extension().is_none_or(|x| x != "sysmld") {
            return usage(format!("{} is not a .sysmld file.", p.display()));
        }
        if let Err(e) = collect(&abs, &mut files) {
            return io_error(format!("{}: {e}", abs.display()));
        }
    }
    let h = match crate::headless::load(&root, false, false) {
        Ok(h) => h,
        Err(e) => return io_error(e),
    };
    let ctx = ToolContext {
        project: &h.project,
        trusted: true,
    };
    let rels: Vec<String> = files
        .iter()
        .map(|f| {
            crate::headless::rel(
                &h.root,
                &crate::headless::canon(f).unwrap_or_else(|_| f.clone()),
            )
        })
        .collect();
    let (_, problems) = if rels.is_empty() {
        (0, Vec::new())
    } else {
        match check_diagrams(&ctx, &rels) {
            Ok(r) => r,
            Err(e) => return usage(e),
        }
    };
    let (mut diags, mut lines, mut errors, mut warnings) = (Vec::new(), Vec::new(), 0, 0);
    for (name, p) in &problems {
        match p.severity {
            Severity::Error => errors += 1,
            Severity::Warning => warnings += 1,
            Severity::Hint => {}
        }
        let item = p
            .item
            .as_deref()
            .map(|i| format!(" [{i}]"))
            .unwrap_or_default();
        lines.push(format!(
            "{name}{item} {} {} {}",
            p.severity.as_str(),
            p.code,
            p.message
        ));
        diags.push(diagnostic_json(name, p));
    }
    lines.push(format!(
        "{} diagrams, {errors} errors, {warnings} warnings",
        files.len()
    ));
    let bad = errors > 0 || (strict && warnings > 0);
    Outcome {
        exit: if bad { EXIT_FINDINGS } else { EXIT_OK },
        data: json!({"files": files.len(), "summary": {"errors": errors, "warnings": warnings}}),
        diagnostics: diags,
        error: None,
        text: lines.join("\n"),
    }
}
