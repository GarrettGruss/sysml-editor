//! Command behaviour. Only `parse` and `format` run; the edit verbs only parse their arguments.

use crate::args::{Cli, Command, Format};
use crate::envelope::{self, EXIT_FINDINGS, EXIT_IO, EXIT_OK};
use serde_json::{json, Value};
use std::path::{Path, PathBuf};
use std::time::Instant;
use sysml_core::Severity;

pub struct Outcome {
    pub exit: i32,
    pub data: Value,
    pub diagnostics: Vec<Value>,
    pub error: Option<String>,
    pub text: String,
}

pub fn run(cli: &Cli) -> i32 {
    let ws = cli.workspace.clone().unwrap_or_else(|| PathBuf::from("."));
    if let Command::Server {
        stdio: true,
        sub: None,
        ..
    } = &cli.command
    {
        return crate::server_cmd::serve_stdio(&ws);
    }
    let out = match &cli.command {
        Command::Server { sub: Some(_), .. } => crate::server_cmd::status(&ws),
        Command::Parse { files, tree, .. } => parse(&ws, files, *tree),
        Command::Format {
            files,
            check,
            write,
        } => format(&ws, files, *check, *write),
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
