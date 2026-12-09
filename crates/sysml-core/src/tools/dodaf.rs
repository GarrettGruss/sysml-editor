//! `sysml_dodaf_generate`: the library copy (`addLibrary`) and the checks that precede generation
//! (port of `src/agent-tools/dodaf-tools.ts`). Generating the views writes diagram files and
//! renders images; that is not ported yet (the call is refused after the checks).

use super::{json_out, Handled, Out, ToolContext};
use crate::edit::{source_of, NewFile, Plan};
use serde_json::{json, Value};

/// `resources/dodaf/DoDAF.sysml`, the same file the extension copies.
const LIBRARY: &str = include_str!("../../../../resources/dodaf/DoDAF.sysml");

fn validate_folder(f: &str) -> Option<&'static str> {
    if f.trim().is_empty() {
        return Some("path is empty");
    }
    if f.contains('\0') {
        return Some("path contains a NUL character");
    }
    if f.contains('\\') {
        return Some("path must use forward slashes");
    }
    let b = f.as_bytes();
    if f.starts_with('/') || (b.len() >= 2 && b[0].is_ascii_alphabetic() && b[1] == b':') {
        return Some("path must be relative to the workspace root");
    }
    if f.split('/').any(|s| s == ".." || s == "." || s.is_empty()) {
        return Some("path must not contain empty, . or .. segments");
    }
    None
}

pub(super) fn call(ctx: &ToolContext, a: &Value) -> Handled {
    let p = ctx.project;
    if a["addLibrary"] == true {
        if !ctx.trusted {
            return Err("This workspace is not trusted, so the DoDAF library cannot be added. Ask the user to trust the workspace.".into());
        }
        if p.docs.iter().any(|d| d.file == "DoDAF.sysml") {
            return json_out(json!({"library": "exists", "path": "DoDAF.sysml"}));
        }
        let root = p
            .docs
            .iter()
            .find_map(|d| d.uri.strip_suffix(d.file.as_str()))
            .unwrap_or("file:///")
            .to_string();
        let uri = format!("{root}DoDAF.sysml");
        let plan = Plan {
            description: "Add the DoDAF library".into(),
            new_files: vec![NewFile {
                uri: uri.clone(),
                text: LIBRARY.to_string(),
            }],
            sources: vec![source_of(&uri, "")],
            ..Plan::default()
        };
        return Ok((
            Out::Json(json!({"library": "copied", "path": "DoDAF.sysml"})),
            Some(plan),
        ));
    }
    let Some(qn) = a["root"].as_str().filter(|r| !r.is_empty()) else {
        return Err("`root` is required unless `addLibrary` is true.".into());
    };
    let plan = a["plan"] == true;
    if !plan && !ctx.trusted {
        return Err("This workspace is not trusted, so the DoDAF generator is disabled. Ask the user to trust the workspace (Workspace Trust) to allow it. `plan: true` still works.".into());
    }
    let folder = a["folder"]
        .as_str()
        .map_or("docs/dodaf", |f| f.trim_end_matches('/'));
    if let Some(bad) = validate_folder(folder) {
        let short: String = folder.chars().take(100).collect();
        return Err(format!("Invalid folder \"{short}\": {bad}."));
    }
    let Some(root) = p.ws.with_qualified_name(qn).first().copied() else {
        return Err(format!(
            "No element with qualified name \"{qn}\". Use sysml_get_element_tree to find qualified names."
        ));
    };
    if p.ws.is_library(root) {
        return Err(format!(
            "\"{qn}\" is standard library content and cannot be the architecture root."
        ));
    }
    Err(
        "sysml_dodaf_generate (generating the views) is not available in the core server yet."
            .into(),
    )
}
