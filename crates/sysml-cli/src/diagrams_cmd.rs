//! `sysml diagrams init|check|build`: the diagram list `diagrams.toml` (add-layout-groups D218).
//!
//! The list, `check` and `init` and the file steps of `build` (create the file, add and remove
//! nodes and lines, leave an unchanged diagram alone) are `sysml-core`; none of them needs the
//! editor. The layout (steps 3 and 4) is done by the diagram view of the running editor: with one
//! open on the project, `build` sends it the request (the tool `sysml_build_diagrams`) and prints
//! its answer. Without one the file steps run here, a diagram that needs a layout is reported, the
//! command says how to finish and exits with code 3. It never starts VS Code.

use crate::args::{DiagramsAction, ServerSel};
use crate::check_cmd::{io_error, usage};
use crate::commands::Outcome;
use crate::envelope::{EXIT_FINDINGS, EXIT_IO, EXIT_OK, EXIT_SERVER};
use crate::mcp::CallError;
use crate::verbs::refused;
use serde_json::json;
use std::path::Path;
use sysml_core::diagram_list::{
    build_lines, entries_of_json, list_text, merged_text, DiagramList, DiagramReport, FILE_NAME,
};
use sysml_core::tools::{
    list_build, list_check, list_init, missing_list, reports_json, BuildOptions, ToolContext,
};

fn read_list(root: &Path) -> Result<DiagramList, Outcome> {
    let p = root.join(FILE_NAME);
    let text = match std::fs::read_to_string(&p) {
        Ok(t) => t,
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => return Err(usage(missing_list())),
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
        DiagramsAction::Init {
            from: Some(file), ..
        } => init_from(&root, file),
        DiagramsAction::Init { folder, force, .. } => init(&root, folder.as_deref(), *force),
        DiagramsAction::Check { patterns } => check(&root, patterns),
        DiagramsAction::Build {
            patterns,
            force,
            remove_surplus,
            replace_placed,
            all,
            server,
        } => build(
            &root,
            patterns,
            *force,
            *remove_surplus,
            *replace_placed,
            *all,
            server,
        ),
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

/// `init --from FILE`: the entries of a JSON list, put into `diagrams.toml`.
fn init_from(root: &Path, file: &Path) -> Outcome {
    let read = if file.as_os_str() == "-" {
        std::io::read_to_string(std::io::stdin())
    } else {
        std::fs::read_to_string(file)
    };
    let text = match read {
        Ok(t) => t,
        Err(e) => return io_error(format!("{}: {e}", file.display())),
    };
    let invalid = |name: &str, errs: Vec<String>| {
        usage(format!("{name} is not valid:\n  {}", errs.join("\n  ")))
    };
    let (entries, ignored) = match entries_of_json(&text) {
        Ok(e) => e,
        Err(errs) => return invalid(&file.display().to_string(), errs),
    };
    let target = root.join(FILE_NAME);
    let old = match std::fs::read_to_string(&target) {
        Ok(t) => t,
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => String::new(),
        Err(e) => return io_error(format!("{}: {e}", target.display())),
    };
    let new = match merged_text(&old, &entries) {
        Ok(t) => t,
        Err(errs) => return invalid(FILE_NAME, errs),
    };
    if let Err(e) = std::fs::write(&target, new) {
        return io_error(format!("{}: {e}", target.display()));
    }
    let mut out = format!(
        "{} diagrams put into {FILE_NAME}. Next: sysml diagrams build",
        entries.len()
    );
    if !ignored.is_empty() {
        out.push_str(&format!("\nignored keys: {}", ignored.join(", ")));
    }
    Outcome {
        exit: EXIT_OK,
        data: json!({ "path": FILE_NAME, "diagrams": entries.len(), "ignored": ignored }),
        diagnostics: vec![],
        error: None,
        text: out,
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

#[allow(clippy::too_many_arguments)]
fn build(
    root: &Path,
    patterns: &[String],
    force: bool,
    remove_surplus: bool,
    replace_placed: bool,
    all: bool,
    server: &ServerSel,
) -> Outcome {
    let list = match read_list(root) {
        Ok(l) => l,
        Err(o) => return o,
    };
    // With the editor open on the project it does the whole build: the files, the layout, and it
    // leaves alone what it holds unsaved. Without one the file steps run here.
    match crate::verbs::pick_server(root, server) {
        Err(o) => return o,
        Ok(Some((rec, sroot))) => {
            let args = json!({
                "paths": patterns,
                "force": force,
                "removeSurplus": remove_surplus,
                "replacePlaced": replace_placed,
                "all": all,
            });
            return match crate::mcp::call_once(
                &rec,
                &sroot,
                root,
                "sysml_build_diagrams",
                args,
                true,
            ) {
                Ok((r, _)) => answer_of(r),
                Err(CallError::Unreachable(m) | CallError::OutcomeUnknown(m)) => {
                    failed(EXIT_SERVER, m)
                }
                Err(CallError::InvalidInput(m)) => usage(m),
                Err(CallError::Server(m)) => refused(m),
            };
        }
        Ok(None) => {}
    }
    let h = match crate::headless::load(root, false, false) {
        Ok(h) => h,
        Err(e) => return io_error(e),
    };
    let ctx = ToolContext {
        project: &h.project,
        trusted: true,
    };
    let opts = BuildOptions {
        force,
        remove_surplus,
        blocked: None,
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
    let mut lines = build_lines(&run.reports, all);
    let mut data = reports_json(&run.reports);
    data["needsLayout"] = json!(run.needs_layout);
    let exit = if !run.needs_layout.is_empty() {
        lines.push(no_editor(run.needs_layout.len()));
        EXIT_IO
    } else if failing > 0 {
        EXIT_FINDINGS
    } else {
        lines.push(sysml_core::diagram_list::NO_FURTHER_CHECK.to_string());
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

fn no_editor(n: usize) -> String {
    format!(
        "{n} diagram{} layout: no editor is open on the project. Open it in VS Code and run this again.",
        if n == 1 { " needs" } else { "s need" }
    )
}

/// The outcome of the editor's answer: its lines, and the exit code from what they say.
fn answer_of(r: crate::mcp::Reply) -> Outcome {
    if r.is_error {
        if r.text.starts_with("Invalid input for") {
            return usage(r.text);
        }
        return refused(r.text);
    }
    let data = r.structured.unwrap_or_else(|| json!({}));
    let mut lines: Vec<String> = data["lines"]
        .as_array()
        .map(|a| {
            a.iter()
                .filter_map(|l| l.as_str().map(str::to_string))
                .collect()
        })
        .unwrap_or_default();
    let needs = data["needsLayout"].as_array().map_or(0, Vec::len);
    let exit = if needs > 0 {
        lines.push(no_editor(needs));
        EXIT_IO
    } else if data["ok"].as_bool() == Some(true) {
        EXIT_OK
    } else {
        EXIT_FINDINGS
    };
    Outcome {
        exit,
        data,
        diagnostics: vec![],
        error: None,
        text: lines.join("\n"),
    }
}

fn failed(exit: i32, msg: String) -> Outcome {
    Outcome {
        exit,
        data: json!({}),
        diagnostics: vec![],
        error: Some(msg.clone()),
        text: msg,
    }
}
