//! `sysml diagrams init|check|build`: the diagram list `diagrams.toml` (add-layout-groups D218).
//!
//! The list, `check` and `init` and the file steps of `build` (create the file, add and remove
//! nodes and lines, leave an unchanged diagram alone) are `sysml-core`; none of them needs the
//! editor. The layout (steps 3 and 4) is done by the diagram view of the running editor; this
//! command does not reach it yet, so a diagram that needs a layout is reported, the command
//! prints how to finish and exits with code 3 and never starts VS Code.

use crate::args::DiagramsAction;
use crate::check_cmd::{io_error, usage};
use crate::commands::Outcome;
use crate::envelope::{EXIT_FINDINGS, EXIT_IO, EXIT_OK};
use crate::verbs::refused;
use serde_json::json;
use std::path::Path;
use sysml_core::diagram_list::{list_text, DiagramList, DiagramReport, FILE_NAME};
use sysml_core::tools::{
    list_build, list_check, list_init, reports_json, BuildOptions, ToolContext,
};

fn read_list(root: &Path) -> Result<DiagramList, Outcome> {
    let p = root.join(FILE_NAME);
    let text = match std::fs::read_to_string(&p) {
        Ok(t) => t,
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => {
            return Err(usage(format!(
                "{FILE_NAME} not found in {}. Run `sysml diagrams init` to write it from the existing diagrams.",
                root.display()
            )))
        }
        Err(e) => return Err(io_error(format!("{}: {e}", p.display()))),
    };
    DiagramList::parse(&text).map_err(|errs| {
        usage(format!(
            "{FILE_NAME} is not valid:\n  {}",
            errs.join("\n  ")
        ))
    })
}

fn text_of(reports: &[DiagramReport]) -> Vec<String> {
    reports.iter().map(DiagramReport::line).collect()
}

pub fn run(ws: &Path, action: &DiagramsAction) -> Outcome {
    let root = crate::headless::canon(ws).unwrap_or_else(|_| ws.to_path_buf());
    match action {
        DiagramsAction::Init { folder, force } => init(&root, folder.as_deref(), *force),
        DiagramsAction::Check { patterns } => check(&root, patterns),
        DiagramsAction::Build {
            patterns,
            force,
            remove_surplus,
        } => build(&root, patterns, *force, *remove_surplus),
    }
}

fn init(root: &Path, folder: Option<&str>, force: bool) -> Outcome {
    let target = root.join(FILE_NAME);
    if target.exists() && !force {
        return usage(format!(
            "{FILE_NAME} already exists; use --force to replace it."
        ));
    }
    let h = match crate::headless::load(root, false, false) {
        Ok(h) => h,
        Err(e) => return io_error(e),
    };
    let ctx = ToolContext {
        project: &h.project,
        trusted: true,
    };
    let (list, left_out) = match list_init(&ctx, folder) {
        Ok(l) => l,
        Err(e) => return refused(e),
    };
    if let Err(e) = std::fs::write(&target, list_text(&list)) {
        return io_error(format!("{}: {e}", target.display()));
    }
    let mut text = format!("Wrote {FILE_NAME} with {} diagrams.", list.entries.len());
    for (p, why) in &left_out {
        text.push_str(&format!("\nleft out {p}: {why}"));
    }
    Outcome {
        exit: EXIT_OK,
        data: json!({
            "path": FILE_NAME,
            "diagrams": list.entries.len(),
            "leftOut": left_out.iter()
                .map(|(p, why)| json!({"path": p, "message": why}))
                .collect::<Vec<_>>(),
        }),
        diagnostics: vec![],
        error: None,
        text,
    }
}

fn check(root: &Path, patterns: &[String]) -> Outcome {
    let list = match read_list(root) {
        Ok(l) => l,
        Err(o) => return o,
    };
    let h = match crate::headless::load(root, false, false) {
        Ok(h) => h,
        Err(e) => return io_error(e),
    };
    let ctx = ToolContext {
        project: &h.project,
        trusted: true,
    };
    let reports = match list_check(&ctx, &list, patterns) {
        Ok(r) => r,
        Err(e) => return refused(e),
    };
    let failing = reports.iter().filter(|r| !r.ok()).count();
    let mut lines = text_of(&reports);
    lines.push(format!("{} diagrams, {failing} failing", reports.len()));
    Outcome {
        exit: if failing > 0 { EXIT_FINDINGS } else { EXIT_OK },
        data: reports_json(&reports),
        diagnostics: vec![],
        error: None,
        text: lines.join("\n"),
    }
}

fn build(root: &Path, patterns: &[String], force: bool, remove_surplus: bool) -> Outcome {
    let list = match read_list(root) {
        Ok(l) => l,
        Err(o) => return o,
    };
    let h = match crate::headless::load(root, false, false) {
        Ok(h) => h,
        Err(e) => return io_error(e),
    };
    let ctx = ToolContext {
        project: &h.project,
        trusted: true,
    };
    // Until the build runs in the editor, this process cannot see what is open there with unsaved
    // changes: with a live server for the project only new files are written.
    let live = !crate::discovery::live_records(&crate::verbs::server_root(root)).is_empty();
    let blocked = |_: &str| {
        live.then(|| "left alone: the project is open in an editor, where the diagram may have unsaved changes; close it and build again.".to_string())
    };
    let opts = BuildOptions {
        force,
        remove_surplus,
        blocked: Some(&blocked),
    };
    let run = match list_build(&ctx, &list, patterns, &opts) {
        Ok(r) => r,
        Err(e) => return refused(e),
    };
    if let Some(plan) = &run.plan {
        if let Err(e) = crate::headless::apply(&h, plan) {
            return io_error(e);
        }
    }
    let failing = run.reports.iter().filter(|r| !r.ok()).count();
    let mut lines = text_of(&run.reports);
    let mut data = reports_json(&run.reports);
    data["needsLayout"] = json!(run.needs_layout);
    // The editor does the layout; without it the build stops here.
    lines.push(format!("{} diagrams, {failing} failing", run.reports.len()));
    let exit = if !run.needs_layout.is_empty() {
        let n = run.needs_layout.len();
        lines.push(format!(
            "{n} diagram{} layout: open the project in VS Code and run this again",
            if n == 1 { " needs" } else { "s need" }
        ));
        EXIT_IO
    } else if failing > 0 {
        EXIT_FINDINGS
    } else {
        EXIT_OK
    };
    Outcome {
        exit,
        data,
        diagnostics: vec![],
        error: None,
        text: lines.join("\n"),
    }
}
