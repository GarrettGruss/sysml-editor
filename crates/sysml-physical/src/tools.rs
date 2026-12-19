//! Agent tool handlers for the physical model (D179). They call the same functions as the
//! `sysml physical` subcommands and return the same data.

use crate::allocate::{allocate, AllocateOptions};
use crate::run::{check_dir, extract_to_disk, finding_json, ExtractOptions};
use serde_json::{json, Value};
use std::path::Path;

pub const TOOL_EXTRACT: &str = "sysml_physical_extract";
pub const TOOL_CHECK: &str = "sysml_physical_check";
pub const TOOL_ALLOCATE: &str = "sysml_physical_allocate";

pub fn is_physical_tool(name: &str) -> bool {
    name == TOOL_EXTRACT || name == TOOL_CHECK || name == TOOL_ALLOCATE
}

/// Result of a tool call: the JSON text and the structured value, or an error message.
pub struct ToolReply {
    pub text: String,
    pub structured: Value,
}

fn reply(v: Value) -> ToolReply {
    ToolReply {
        text: serde_json::to_string_pretty(&v).unwrap_or_default(),
        structured: v,
    }
}

fn strings(v: &Value) -> Vec<String> {
    v.as_array()
        .map(|a| {
            a.iter()
                .filter_map(|s| s.as_str().map(String::from))
                .collect()
        })
        .unwrap_or_default()
}

fn batch_args(v: &Value) -> Vec<crate::allocate::AllocateRequest> {
    v.as_array()
        .map(|a| {
            a.iter()
                .map(|r| crate::allocate::AllocateRequest {
                    logical: r["logical"].as_str().unwrap_or("").to_string(),
                    physical: strings(&r["physical"]),
                    globs: strings(&r["globs"]),
                })
                .collect()
        })
        .unwrap_or_default()
}

/// Run a physical tool in the project folder `root`. `trusted` false refuses writes.
pub fn call(
    workspace: &Path,
    name: &str,
    args: &Value,
    trusted: bool,
) -> Result<ToolReply, String> {
    let root_buf;
    let root: &Path = match args["project"].as_str() {
        Some(p) => {
            let rel = Path::new(p);
            if rel.is_absolute() || rel.components().any(|c| c.as_os_str() == "..") {
                return Err(format!(
                    "`project` must be a folder inside the workspace: {p}"
                ));
            }
            root_buf = workspace.join(rel);
            &root_buf
        }
        None => workspace,
    };
    match name {
        TOOL_EXTRACT => {
            let check = args["check"].as_bool().unwrap_or(false);
            if !check && !trusted {
                return Err("This workspace is not trusted, so sysml_physical_extract cannot write files. Ask the user to trust the workspace; `check: true` still works.".into());
            }
            let r = extract_to_disk(
                root,
                &ExtractOptions {
                    source: args["source"].as_str().map(|s| workspace.join(s)),
                    languages: strings(&args["languages"]),
                    out: args["out"].as_str().map(String::from),
                    package: args["package"].as_str().map(String::from),
                    check,
                },
            )?;
            let mut v = r.to_json();
            v["diagnostics"] = json!(r.findings.iter().map(finding_json).collect::<Vec<_>>());
            Ok(reply(v))
        }
        TOOL_CHECK => {
            let r = check_dir(root)?;
            let mut v = r.to_json();
            v["diagnostics"] = json!(r.findings.iter().map(finding_json).collect::<Vec<_>>());
            Ok(reply(v))
        }
        TOOL_ALLOCATE => {
            if !trusted {
                return Err("This workspace is not trusted, so sysml_physical_allocate cannot write files. Ask the user to trust the workspace.".into());
            }
            let logical = args["logical"].as_str().unwrap_or("");
            if logical.is_empty() && args["batch"].as_array().is_none_or(|b| b.is_empty()) {
                return Err("`logical` (a qualified name or e_ ID) or `batch` is required.".into());
            }
            let r = allocate(
                root,
                &AllocateOptions {
                    logical: logical.to_string(),
                    physical: strings(&args["physical"]),
                    globs: strings(&args["globs"]),
                    batch: batch_args(&args["batch"]),
                    remove: args["remove"].as_bool().unwrap_or(false),
                    file: args["file"].as_str().map(String::from),
                },
            )
            .map_err(|e| e.message().to_string())?;
            Ok(reply(r.to_json()))
        }
        _ => Err(format!("{name} is not a physical tool")),
    }
}
