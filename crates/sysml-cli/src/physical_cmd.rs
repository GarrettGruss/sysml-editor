//! `sysml physical extract` and `sysml physical check` (D179). The logic is in `sysml-physical`;
//! this module maps it to the CLI envelope and exit codes (0 ok, 1 findings, 2 usage, 3 I/O).

use crate::args::PhysicalAction;
use crate::check_cmd::{io_error, usage};
use crate::commands::Outcome;
use crate::envelope::{EXIT_FINDINGS, EXIT_OK};
use serde_json::{json, Value};
use std::path::Path;
use sysml_core::Severity;
use sysml_physical::allocate::{AllocateError, AllocateOptions};
use sysml_physical::run::{
    check_dir, extract_to_disk, finding_json, CheckReport, ExtractOptions, ExtractReport,
};
use sysml_physical::Finding;

pub fn run(ws: &Path, base: &Path, action: &PhysicalAction) -> Outcome {
    match action {
        PhysicalAction::Extract {
            src,
            lang,
            out,
            package,
            check,
        } => extract(
            ws,
            ExtractOptions {
                source: src.as_ref().map(|s| {
                    if s.is_absolute() {
                        s.clone()
                    } else {
                        base.join(s)
                    }
                }),
                languages: lang.clone(),
                out: Some(out.clone()),
                package: Some(package.clone()),
                check: *check,
            },
        ),
        PhysicalAction::Allocate {
            logical,
            physical,
            glob,
            batch,
            remove,
            file,
        } => {
            let batch = match batch {
                None => Vec::new(),
                Some(f) => {
                    let text = if f == "-" {
                        let mut t = String::new();
                        if let Err(e) = std::io::Read::read_to_string(&mut std::io::stdin(), &mut t)
                        {
                            return io_error(format!("stdin: {e}"));
                        }
                        t
                    } else {
                        match std::fs::read_to_string(base.join(f)) {
                            Ok(t) => t,
                            Err(e) => return io_error(format!("{f}: {e}")),
                        }
                    };
                    match sysml_physical::allocate::parse_batch(&text) {
                        Ok(b) => b,
                        Err(e) => return usage(e),
                    }
                }
            };
            allocate(
                ws,
                AllocateOptions {
                    logical: logical.clone().unwrap_or_default(),
                    physical: physical.clone(),
                    globs: glob.clone(),
                    batch,
                    remove: *remove,
                    file: Some(file.clone()),
                },
            )
        }
        PhysicalAction::Check { strict } => check(ws, *strict),
    }
}

fn lines(findings: &[Finding]) -> Vec<String> {
    findings.iter().map(Finding::to_line).collect()
}

fn extract(ws: &Path, opts: ExtractOptions) -> Outcome {
    let check = opts.check;
    let r: ExtractReport = match extract_to_disk(ws, &opts) {
        Ok(r) => r,
        // Missing language or an unknown one is a usage error; anything else is I/O.
        Err(e) if e.starts_with("no language") || e.starts_with("unsupported language") => {
            return usage(e)
        }
        Err(e) => return io_error(e),
    };
    let mut text = lines(&r.findings);
    for x in &r.reused {
        text.push(format!(
            "{} kept its ID ({}): {} -> {}",
            x["change"].as_str().unwrap_or(""),
            x["id"].as_str().unwrap_or(""),
            x["from"]["symbol"].as_str().unwrap_or(""),
            x["to"]["symbol"].as_str().unwrap_or("")
        ));
    }
    for x in &r.removed {
        text.push(format!(
            "removed: {} in {} ({}); allocations to it are now errors",
            x["symbol"].as_str().unwrap_or(""),
            x["path"].as_str().unwrap_or(""),
            x["id"].as_str().unwrap_or("")
        ));
    }
    if check {
        text.extend(r.structural.iter().map(|l| format!("  {l}")));
    }
    let verb = match (check, r.changed) {
        (true, true) => "differs structurally",
        (true, false) => "up to date",
        (false, true) => "wrote",
        (false, false) => "unchanged",
    };
    text.push(format!(
        "{}: {verb} ({} elements){}",
        r.out,
        r.elements,
        if check && r.hash_only > 0 {
            format!("; {} hash-only differences ignored", r.hash_only)
        } else if r.changed && !r.written.is_empty() {
            format!(" [{}]", r.written.join(", "))
        } else {
            String::new()
        }
    ));
    Outcome {
        exit: if check && r.changed {
            EXIT_FINDINGS
        } else {
            EXIT_OK
        },
        data: r.to_json(),
        diagnostics: r.findings.iter().map(finding_json).collect(),
        error: None,
        text: text.join("\n"),
    }
}

fn allocate(ws: &Path, opts: AllocateOptions) -> Outcome {
    let remove = opts.remove;
    let r = match sysml_physical::allocate::allocate(ws, &opts) {
        Ok(r) => r,
        Err(AllocateError::Usage(e)) => return usage(e),
        Err(AllocateError::Io(e)) => return io_error(e),
    };
    let name = |v: &Value| {
        v["targetGlob"]
            .as_str()
            .or_else(|| v["target"].as_str())
            .unwrap_or("")
            .to_string()
    };
    let mut text: Vec<String> = Vec::new();
    for v in &r.added {
        text.push(format!(
            "allocated {} -> {}",
            v["source"].as_str().unwrap_or(""),
            name(v)
        ));
    }
    for v in &r.removed {
        text.push(format!(
            "removed {} -> {}",
            v["source"].as_str().unwrap_or(""),
            name(v)
        ));
    }
    for v in &r.unchanged {
        text.push(format!(
            "already {}: {} -> {}",
            if remove { "absent" } else { "allocated" },
            v["source"].as_str().unwrap_or(""),
            name(v)
        ));
    }
    text.push(format!(
        "{}: {} ({} allocations)",
        r.file,
        if r.changed { "wrote" } else { "unchanged" },
        r.total
    ));
    Outcome {
        exit: EXIT_OK,
        data: r.to_json(),
        diagnostics: vec![],
        error: None,
        text: text.join("\n"),
    }
}

fn check(ws: &Path, strict: bool) -> Outcome {
    let r: CheckReport = match check_dir(ws) {
        Ok(r) => r,
        Err(e) => return io_error(e),
    };
    let (errors, warnings) = (r.errors(), r.warnings());
    let mut text = lines(&r.findings);
    text.push(format!(
        "{} files, {errors} errors, {warnings} warnings",
        r.files
    ));
    let data: Value = r.to_json();
    let fail = errors > 0 || (strict && r.findings.iter().any(|f| f.severity != Severity::Error));
    Outcome {
        exit: if fail { EXIT_FINDINGS } else { EXIT_OK },
        data: json!(data),
        diagnostics: r.findings.iter().map(finding_json).collect(),
        error: None,
        text: text.join("\n"),
    }
}
