//! `sysml check` (D159, D160, D161): the one problem list after writing SysML text.

use crate::commands::Outcome;
use crate::envelope::{EXIT_FINDINGS, EXIT_OK};
use crate::headless::{self, Headless};
use serde_json::{json, Value};
use std::path::{Path, PathBuf};
use sysml_core::check::{self, IdReport, Problem};
use sysml_core::ids::Sidecar;
use sysml_core::validate::Severity;

/// Usage error of `check` and `apply` (D160); an I/O failure is exit 3.
pub const EXIT_USAGE: i32 = 2;

pub fn usage(msg: String) -> Outcome {
    Outcome {
        exit: EXIT_USAGE,
        data: json!({}),
        diagnostics: vec![],
        error: Some(msg),
        text: String::new(),
    }
}

/// An I/O failure: exit 3, as for every command (`ExitCodes` of the schema).
pub fn io_error(msg: String) -> Outcome {
    Outcome {
        exit: crate::envelope::EXIT_IO,
        data: json!({}),
        diagnostics: vec![],
        error: Some(msg),
        text: String::new(),
    }
}

/// Problems (with probable renames) and the ID report of a loaded workspace.
pub fn analyse(
    h: &Headless,
    prev: &Sidecar,
    only: Option<&[String]>,
    dodaf: bool,
    text_edits: bool,
) -> (Vec<Problem>, IdReport) {
    let mut problems = check::check_project(&h.project, only, dodaf);
    let mut ids = check::id_report(prev, &h.sidecar);
    // After tool operations (`apply`) a name change is a rename the tools did, not a text edit.
    if !text_edits {
        ids.probable_renames.clear();
    }
    for p in check::rename_problems(&h.project, &ids) {
        if only.is_none_or(|o| o.contains(&p.file)) {
            problems.push(p);
        }
    }
    problems.sort_by(|a, b| {
        (&a.file, a.line, a.column, &a.code).cmp(&(&b.file, b.line, b.column, &b.code))
    });
    (problems, ids)
}

/// The outcome shared by `check` and `apply`: exit code, data, diagnostics and the text list.
pub fn render(
    files: usize,
    problems: &[Problem],
    ids: &IdReport,
    ids_left: &[String],
    mut data: Value,
) -> (i32, Value, Vec<Value>, String) {
    let errors = problems
        .iter()
        .filter(|p| p.severity == Severity::Error)
        .count();
    let hints = problems
        .iter()
        .filter(|p| p.severity == Severity::Hint)
        .count();
    let warnings = problems.len() - errors - hints;
    data["files"] = json!(files);
    data["summary"] = json!({"errors": errors, "warnings": warnings});
    if hints > 0 {
        data["summary"]["hints"] = json!(hints);
    }
    data["ids"] = ids.to_json();
    let mut id_line = format!(
        "ids: {} kept, {} added, {} orphaned",
        ids.kept, ids.added, ids.orphaned
    );
    if !ids_left.is_empty() {
        data["ids"]["leftAsIs"] = json!(ids_left);
        let n = ids_left.len();
        id_line.push_str(&format!(
            ", {n} file{} with syntax errors left as {}",
            if n == 1 { "" } else { "s" },
            if n == 1 { "it is" } else { "they are" }
        ));
    }
    let mut lines: Vec<String> = problems.iter().map(Problem::to_line).collect();
    let hint_part = if hints > 0 {
        format!(", {hints} hints")
    } else {
        String::new()
    };
    if problems.iter().any(|p| p.code == check::FORMAT_DRIFT_CODE) {
        lines.push(
            "`sysml fmt` formats these files; `check = \"off\"` under [format] in sysml.toml hides the hints"
                .into(),
        );
    }
    lines.push(format!(
        "{files} files, {errors} errors, {warnings} warnings{hint_part}; {id_line}"
    ));
    (
        if errors > 0 { EXIT_FINDINGS } else { EXIT_OK },
        data,
        problems.iter().map(Problem::to_json).collect(),
        lines.join("\n"),
    )
}

/// `format-drift` for the files `sysml fmt` would change: the project's own ones only. The
/// command it names works from the current folder.
fn drift(h: &headless::Headless, only: Option<&[String]>) -> Vec<Problem> {
    // A manifest that does not parse is reported elsewhere; `fmt` refuses it.
    let Ok(own) = crate::fmt_cmd::own_files(&h.root) else {
        return Vec::new();
    };
    let own_rels: Vec<String> = own
        .files
        .iter()
        .map(|(p, _)| headless::rel(&h.root, p))
        .filter(|r| only.is_none_or(|o| o.contains(r)))
        .collect();
    let mut found = check::format_drift(&h.project, Some(&own_rels), &own.format);
    let cwd = std::env::current_dir().and_then(|c| headless::canon(&c));
    let elsewhere = match &cwd {
        Ok(c) if *c == h.root => None,
        Ok(c) => Some(h.root.strip_prefix(c).unwrap_or(&h.root)),
        Err(_) => Some(h.root.as_path()),
    };
    let quote = |s: &str| {
        if s.contains(char::is_whitespace) {
            format!("\"{s}\"")
        } else {
            s.to_string()
        }
    };
    for p in &mut found {
        let project = elsewhere
            .map(|r| format!("--project {} ", quote(&r.to_string_lossy())))
            .unwrap_or_default();
        p.hint = format!("run `sysml fmt {project}{}`", quote(&p.file));
    }
    found
}

/// The hint that `[physical]` has no language yet, as `sysml init --with physical` writes it
/// where there is no source code (D275).
fn physical_waits(root: &Path) -> Vec<Problem> {
    let (_, found) = sysml_physical::run::load_config(root);
    found
        .into_iter()
        .filter(|f| f.code == sysml_physical::CODE_PHYSICAL_NO_LANGUAGE)
        .map(|f| Problem {
            file: f.file,
            line: f.line,
            column: f.column,
            end_line: f.line,
            end_column: f.column,
            severity: Severity::Hint,
            code: f.code,
            message: f.message,
            hint: "the comments in the table say what to fill in".into(),
        })
        .collect()
}

pub fn run(ws: &Path, files: &[PathBuf], dodaf: bool, strict: bool) -> Outcome {
    let h = match headless::load(ws, false, false) {
        Ok(h) => h,
        Err(e) => return io_error(e),
    };
    let only: Option<Vec<String>> = if files.is_empty() {
        None
    } else {
        let mut v = Vec::new();
        for f in files {
            let abs = if f.is_absolute() {
                f.clone()
            } else {
                ws.join(f)
            };
            let rel = headless::canon(&abs)
                .map(|c| headless::rel(&h.root, &c))
                .unwrap_or_else(|_| headless::rel(&h.root, &abs));
            if !h.project.docs.iter().any(|d| d.file == rel) {
                return usage(format!(
                    "{} is not a .sysml or .kerml file of the project at {}.{}",
                    f.display(),
                    h.root.display(),
                    crate::commands::project_hint(&abs, &h.root)
                ));
            }
            v.push(rel);
        }
        Some(v)
    };
    let (prev, _) = match Sidecar::load(&Sidecar::path_for(&h.root), &h.root) {
        Ok(p) => p,
        Err(e) => return io_error(e),
    };
    let (mut problems, ids) = analyse(&h, &prev, only.as_deref(), dodaf, true);
    // Layout drift (D239): `check` only, never `apply`; a hint unless `[format] check` says more.
    problems.extend(drift(&h, only.as_deref()));
    if only.is_none() {
        problems.extend(physical_waits(&h.root));
    }
    problems.sort_by(|a, b| {
        (&a.file, a.line, a.column, &a.code).cmp(&(&b.file, b.line, b.column, &b.code))
    });
    if let Err(e) = headless::save_sidecar(&h.root, &h.sidecar, &h.broken) {
        return io_error(e);
    }
    let n = only.as_ref().map_or(h.project.docs.len(), Vec::len);
    let (mut exit, data, diagnostics, text) = render(n, &problems, &ids, &h.broken, json!({}));
    if strict && exit == EXIT_OK && problems.iter().any(|p| p.severity != Severity::Hint) {
        exit = EXIT_FINDINGS;
    }
    Outcome {
        exit,
        data,
        diagnostics,
        error: None,
        text,
    }
}
