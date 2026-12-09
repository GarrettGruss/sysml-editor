//! Command behaviour. Only `parse` and `format` run; the edit verbs only parse their arguments.

use crate::args::{Cli, Command, DiagramAction, Format};
use crate::envelope::{self, EXIT_FINDINGS, EXIT_IO, EXIT_OK};
use serde_json::{json, Value};
use std::path::{Path, PathBuf};
use std::time::Instant;
use sysml_core::Severity;

struct Outcome {
    exit: i32,
    data: Value,
    diagnostics: Vec<Value>,
    error: Option<String>,
    text: String,
}

pub fn run(cli: &Cli) -> i32 {
    let ws = cli.workspace.clone().unwrap_or_else(|| PathBuf::from("."));
    let out = match &cli.command {
        Command::Parse { files, tree, .. } => parse(&ws, files, *tree),
        Command::Format {
            files,
            check,
            write,
        } => format(&ws, files, *check, *write),
        Command::Diagram {
            action: DiagramAction::Migrate { files },
        } => diagram_migrate(&ws, files),
        other => Outcome {
            exit: EXIT_IO,
            data: json!({}),
            diagnostics: vec![],
            error: Some(format!("sysml {} is not implemented yet", other.name())),
            text: String::new(),
        },
    };
    let name = cli.command.name();
    match cli.format {
        Format::Json => {
            let env = envelope::build(
                name,
                out.exit,
                out.data,
                out.diagnostics,
                out.error.as_deref(),
            );
            println!("{env}");
        }
        Format::Text => {
            if !cli.quiet && !out.text.is_empty() {
                println!("{}", out.text);
            }
            if let Some(e) = &out.error {
                eprintln!("error: {e}");
            }
        }
    }
    out.exit
}

fn io_error(msg: String) -> Outcome {
    Outcome {
        exit: EXIT_IO,
        data: json!({}),
        diagnostics: vec![],
        error: Some(msg),
        text: String::new(),
    }
}

fn collect(dir: &Path, out: &mut Vec<PathBuf>) -> std::io::Result<()> {
    let mut entries: Vec<_> = std::fs::read_dir(dir)?.collect::<Result<_, _>>()?;
    entries.sort_by_key(|e| e.file_name());
    for e in entries {
        let p = e.path();
        let name = e.file_name().to_string_lossy().to_string();
        if p.is_dir() {
            if !name.starts_with('.') && name != "node_modules" && name != "target" {
                collect(&p, out)?;
            }
        } else if matches!(
            p.extension().and_then(|x| x.to_str()),
            Some("sysml" | "kerml")
        ) {
            out.push(p);
        }
    }
    Ok(())
}

fn files_of(ws: &Path, files: &[PathBuf]) -> std::io::Result<Vec<PathBuf>> {
    if files.is_empty() {
        let mut v = Vec::new();
        collect(ws, &mut v)?;
        Ok(v)
    } else {
        Ok(files
            .iter()
            .map(|f| {
                if f.is_absolute() {
                    f.clone()
                } else {
                    ws.join(f)
                }
            })
            .collect())
    }
}

fn rel(ws: &Path, p: &Path) -> String {
    p.strip_prefix(ws)
        .unwrap_or(p)
        .to_string_lossy()
        .replace('\\', "/")
}

fn severity(s: Severity) -> &'static str {
    match s {
        Severity::Error => "error",
        Severity::Warning => "warning",
        Severity::Information => "information",
        Severity::Hint => "hint",
    }
}

fn parse(ws: &Path, files: &[PathBuf], tree: bool) -> Outcome {
    let start = Instant::now();
    let list = match files_of(ws, files) {
        Ok(l) => l,
        Err(e) => return io_error(e.to_string()),
    };
    let (mut elements, mut diagnostics, mut errors) = (0, Vec::new(), 0);
    let mut lines = Vec::new();
    for f in &list {
        let text = match std::fs::read_to_string(f) {
            Ok(t) => t,
            Err(e) => return io_error(format!("{}: {e}", f.display())),
        };
        let r = sysml_core::parse_stub(&text);
        elements += r.elements;
        for d in r.diagnostics {
            if d.severity == Severity::Error {
                errors += 1;
            }
            lines.push(format!(
                "{}:{}:{}: {} {}: {}",
                rel(ws, f),
                d.start.line + 1,
                d.start.character + 1,
                severity(d.severity),
                d.code,
                d.message
            ));
            diagnostics.push(json!({
                "file": rel(ws, f),
                "range": {
                    "start": {"line": d.start.line, "character": d.start.character},
                    "end": {"line": d.end.line, "character": d.end.character},
                },
                "severity": severity(d.severity),
                "code": d.code,
                "message": d.message,
            }));
        }
    }
    let mut data = json!({
        "files": list.len(),
        "elements": elements,
        "elapsedMs": start.elapsed().as_secs_f64() * 1000.0,
    });
    if tree {
        data["tree"] = json!([]);
    }
    Outcome {
        exit: if errors > 0 { EXIT_FINDINGS } else { EXIT_OK },
        text: {
            lines.push(format!(
                "{} files, {elements} elements, {errors} errors",
                list.len()
            ));
            lines.join("\n")
        },
        data,
        diagnostics,
        error: None,
    }
}

fn format(ws: &Path, files: &[PathBuf], check: bool, write: bool) -> Outcome {
    let list = match files_of(ws, files) {
        Ok(l) => l,
        Err(e) => return io_error(e.to_string()),
    };
    let mut changed = Vec::new();
    for f in &list {
        let text = match std::fs::read_to_string(f) {
            Ok(t) => t,
            Err(e) => return io_error(format!("{}: {e}", f.display())),
        };
        let new = sysml_core::format_stub(&text);
        if new != text {
            if write {
                if let Err(e) = std::fs::write(f, &new) {
                    return io_error(format!("{}: {e}", f.display()));
                }
            }
            changed.push(rel(ws, f));
        }
    }
    Outcome {
        exit: if check && !changed.is_empty() {
            EXIT_FINDINGS
        } else {
            EXIT_OK
        },
        text: format!("{} checked, {} changed", list.len(), changed.len()),
        data: json!({"checked": list.len(), "changed": changed}),
        diagnostics: vec![],
        error: None,
    }
}

fn diagram_migrate(ws: &Path, files: &[PathBuf]) -> Outcome {
    use sysml_core::diagram::{migrate_file, FileStatus, Loaded};
    let now = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map_or(0, |d| d.as_secs());
    let loaded = match Loaded::load(ws, now) {
        Ok(l) => l,
        Err(e) => return io_error(e),
    };
    let dir = loaded.directory();
    let (mut out, mut lines, mut worst) = (Vec::new(), Vec::new(), EXIT_OK);
    let mut any_ok = false;
    for f in files {
        let path = if f.is_absolute() {
            f.clone()
        } else {
            ws.join(f)
        };
        let o = migrate_file(&path, &dir, true);
        let name = rel(ws, &path);
        match o.status {
            FileStatus::Error => worst = EXIT_IO,
            FileStatus::Unresolved if worst == EXIT_OK => worst = EXIT_FINDINGS,
            _ => {}
        }
        any_ok |= o.status != FileStatus::Error;
        for u in &o.report.unresolved {
            lines.push(format!("{name}: unresolved {} ({})", u.key, u.hint));
        }
        for r in &o.report.rebound {
            lines.push(format!("{name}: rebound {} to {}", r.key, r.new_id));
        }
        if let Some(e) = &o.error {
            lines.push(format!("{name}: error: {e}"));
        }
        lines.push(format!("{name}: {}", o.status.as_str()));
        out.push(json!({"file": name, "status": o.status.as_str(),
                        "unresolvedRefs": o.report.unresolved.len()}));
    }
    if any_ok {
        if let Err(e) = loaded.save_sidecar(ws) {
            return io_error(format!("{}: {e}", ws.display()));
        }
    }
    Outcome {
        exit: worst,
        text: lines.join("\n"),
        data: json!({ "files": out }),
        diagnostics: vec![],
        error: None,
    }
}
