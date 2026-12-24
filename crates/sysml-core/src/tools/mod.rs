//! The agent tools of the MCP contract (`schemas/mcp-tools.schema.json`, design D128) as
//! `tools::call(ctx, name, input)`. Ports the handlers of `src/agent-tools/`: the same input
//! schema, the same result JSON and the same refusal sentences. No LSP or VS Code types.
//!
//! Read tools answer from the [`Project`] (the workspace documents plus the embedded library).
//! Write tools never apply anything: they plan with the edit planner and return the plan next to
//! the result, so the caller (the server, which owns the buffers and the sidecar) applies the edits.
//! The result text of a write tool describes the edit as the TypeScript tools do.
//!
//! Left to the editor and not served by the core (design D128): `sysml_ui_*`, screenshots,
//! editor context and diagram images (`includeImage`), which only the webview renders. Diagram
//! files are read from `Project::diagrams` as closed diagrams; see [`CORE_TOOLS`].

mod behavior_tools;
mod diagram_model;
mod diagram_tools;
mod dodaf;
pub use dodaf::dodaf_tagged;
mod dodaf_checks;
mod dodaf_gen;
mod dodaf_tables;
pub(crate) use dodaf_tables::tag_names;
mod edit_tools;
mod guide_tool;
mod package_tools;
mod planning_values;
pub(crate) use planning_values::about_names;
mod read;
mod requirements_model;
mod requirements_tools;
pub use read::lines as element_lines;
pub use requirements_tools::export_requirements;
mod schema;
pub mod service;
mod write;

use crate::edit::{Plan, Project};
use serde_json::{json, Value};
use std::sync::OnceLock;

pub use diagram_tools::check::{check_diagrams, diagnostic_json};
pub use diagram_tools::list::{
    list_build, list_check, list_init, missing_list, reports_json, BuildOptions, ListRun,
};
pub use schema::validate_schema;

/// What a tool handler can use: the project and the trust state of the workspace.
pub struct ToolContext<'a> {
    pub project: &'a Project,
    /// False in an untrusted workspace: the write tools refuse.
    pub trusted: bool,
}

/// A tool result: `text` is JSON (or Markdown or CSV for a few tools).
#[derive(Debug, Clone, PartialEq)]
pub struct ToolResult {
    pub text: String,
    pub is_error: bool,
}

impl ToolResult {
    /// The result as an object matching the tool's output schema: the JSON text parsed when it
    /// is an object, else `{ text }`. `None` for an error.
    pub fn structured(&self) -> Option<Value> {
        if self.is_error {
            return None;
        }
        match serde_json::from_str::<Value>(&self.text) {
            Ok(v @ Value::Object(_)) => Some(v),
            _ => Some(json!({ "text": self.text })),
        }
    }
}

/// The result of a call and, for a write tool that succeeded, the plan the caller applies.
#[derive(Debug)]
pub struct ToolOutcome {
    pub result: ToolResult,
    pub plan: Option<Plan>,
}

pub(crate) enum Out {
    Json(Value),
    /// Markdown, CSV or other plain text.
    Text(String),
}

/// A handler result: the output, and the plan to apply for a write tool.
pub(crate) type Handled = Result<(Out, Option<Plan>), String>;

pub(crate) fn json_out(v: Value) -> Handled {
    Ok((Out::Json(v), None))
}

fn contract() -> &'static Value {
    static C: OnceLock<Value> = OnceLock::new();
    C.get_or_init(|| {
        serde_json::from_str(include_str!("../../../../schemas/mcp-tools.schema.json"))
            .expect("schemas/mcp-tools.schema.json is valid JSON")
    })
}

/// The published contract entry (description, inputSchema, ...) of one tool.
pub fn contract_tool(name: &str) -> Option<Value> {
    contract()["tools"].get(name).cloned()
}

/// The tools of the published contract, in contract order.
pub fn contract_tools() -> Vec<String> {
    contract()["tools"]
        .as_object()
        .map(|t| t.keys().cloned().collect())
        .unwrap_or_default()
}

/// Whether the core refused `name` with `args` only because it needs the open editor (`sysml_ui_*`,
/// diagram images). A structured test: the refusal text is never searched, since it may echo input.
pub fn needs_editor(name: &str, args: &Value) -> bool {
    name.starts_with("sysml_ui_")
        || (name == "sysml_read_diagram" && args["includeImage"].as_bool() == Some(true))
}

/// Whether the tool changes the model (the contract's `readOnly: false`).
pub fn is_write_tool(name: &str) -> bool {
    contract()["tools"][name]["readOnly"] == Value::Bool(false)
}

/// The tools the core serves: the model tools that need no editor, no diagram files and no
/// DoDAF library text.
pub const CORE_TOOLS: &[&str] = &[
    "sysml_list_files",
    "sysml_get_element_tree",
    "sysml_get_element",
    "sysml_validate",
    "sysml_relationship_kinds",
    "sysml_delete_impact",
    "sysml_related_elements",
    "sysml_set_visibility",
    "sysml_rename_element",
    "sysml_delete_element",
    "sysml_create_element",
    "sysml_set_element_properties",
    "sysml_create_relationship",
    "sysml_set_transition",
    "sysml_repair_element",
    "sysml_redefine_feature",
    "sysml_duplicate_element",
    "sysml_state_action",
    "sysml_add_case_member",
    "sysml_create_variation",
    "sysml_set_variant",
    "sysml_requirement_part",
    "sysml_set_expression",
    "sysml_read_requirements_document",
    "sysml_create_requirement",
    "sysml_read_verification_matrix",
    "sysml_export_package",
    "sysml_find_replace",
    "sysml_guide",
    "sysml_list_diagrams",
    "sysml_read_diagram",
    "sysml_remove_from_diagram",
    "sysml_layout_diagram",
    "sysml_build_diagrams",
    "sysml_apply_diagram_aspect",
    "sysml_diagram_view",
    "sysml_show_hide_diagram_members",
    "sysml_create_diagram",
    "sysml_add_to_diagram",
    "sysml_shown_in",
    "sysml_diagram_check",
    "sysml_dodaf_generate",
];

fn err(message: impl Into<String>) -> ToolOutcome {
    ToolOutcome {
        result: ToolResult {
            text: message.into(),
            is_error: true,
        },
        plan: None,
    }
}

/// `qualifiedName` is accepted as an alias of the target element parameter (`element` or `root`)
/// of tools that name it differently. Mirrors the TypeScript core.
fn with_qualified_name_alias(args: &Value, schema: &Value) -> Value {
    let (Some(obj), Some(props)) = (args.as_object(), schema["properties"].as_object()) else {
        return args.clone();
    };
    if props.contains_key("qualifiedName") || !obj.contains_key("qualifiedName") {
        return args.clone();
    }
    let Some(target) = ["element", "root"]
        .into_iter()
        .find(|k| props.contains_key(*k) && !obj.contains_key(*k))
    else {
        return args.clone();
    };
    let mut out = obj.clone();
    if let Some(v) = out.remove("qualifiedName") {
        out.insert(target.to_string(), v);
    }
    Value::Object(out)
}

/// Validate `input` against the tool's schema and run its handler. Never panics on bad input.
pub fn call(ctx: &ToolContext, name: &str, input: &Value) -> ToolOutcome {
    let tools = contract()["tools"].as_object().expect("tools object");
    let Some(def) = tools.get(name) else {
        let names: Vec<&str> = tools.keys().map(String::as_str).collect();
        return err(format!(
            "Unknown tool \"{name}\". Available tools: {}.",
            names.join(", ")
        ));
    };
    let empty = json!({});
    let args = if input.is_null() { &empty } else { input };
    let schema = &def["inputSchema"];
    let aliased = with_qualified_name_alias(args, schema);
    let args = &aliased;
    let problems = validate_schema(args, schema, "input", schema);
    if !problems.is_empty() {
        return err(format!(
            "Invalid input for {name}: {}.",
            problems.join("; ")
        ));
    }
    if name.starts_with("sysml_ui_") {
        return err(format!(
            "{name} drives the editor: VS Code must be open on the workspace. The core does not serve it."
        ));
    }
    let handled = match name {
        "sysml_list_files"
        | "sysml_get_element_tree"
        | "sysml_get_element"
        | "sysml_validate"
        | "sysml_relationship_kinds"
        | "sysml_delete_impact"
        | "sysml_related_elements" => read::call(ctx, name, args),
        "sysml_set_visibility" | "sysml_rename_element" | "sysml_delete_element" => {
            write::call(ctx, name, args)
        }
        "sysml_create_element"
        | "sysml_set_element_properties"
        | "sysml_create_relationship"
        | "sysml_set_transition"
        | "sysml_repair_element"
        | "sysml_redefine_feature"
        | "sysml_duplicate_element" => edit_tools::call(ctx, name, args),
        "sysml_state_action"
        | "sysml_add_case_member"
        | "sysml_create_variation"
        | "sysml_set_variant"
        | "sysml_requirement_part"
        | "sysml_set_expression" => behavior_tools::call(ctx, name, args),
        "sysml_read_requirements_document"
        | "sysml_create_requirement"
        | "sysml_read_verification_matrix" => requirements_tools::call(ctx, name, args),
        "sysml_export_package" | "sysml_find_replace" => package_tools::call(ctx, name, args),
        "sysml_guide" => guide_tool::call(ctx, args),
        "sysml_list_diagrams"
        | "sysml_read_diagram"
        | "sysml_remove_from_diagram"
        | "sysml_layout_diagram"
        | "sysml_build_diagrams"
        | "sysml_apply_diagram_aspect"
        | "sysml_diagram_view"
        | "sysml_show_hide_diagram_members"
        | "sysml_create_diagram"
        | "sysml_add_to_diagram"
        | "sysml_shown_in"
        | "sysml_diagram_check"
        | "sysml_dodaf_generate" => diagram_tools::call(ctx, name, args),
        _ => {
            return err(format!(
                "{name} is not available in the core server yet; it needs the editor."
            ))
        }
    };
    match handled {
        Ok((out, plan)) => ToolOutcome {
            result: ToolResult {
                text: match out {
                    // The aspect tool reports `activeAspect: null`.
                    Out::Json(v) if name == "sysml_apply_diagram_aspect" => {
                        serde_json::to_string_pretty(&v).unwrap_or_default()
                    }
                    Out::Json(v) => {
                        serde_json::to_string_pretty(&strip_nulls(v)).unwrap_or_default()
                    }
                    Out::Text(t) => t,
                },
                is_error: false,
            },
            plan,
        },
        Err(m) => err(m),
    }
}

/// A short path of a document for results: its workspace-relative path.
pub(crate) fn rel_path(ctx: &ToolContext, uri: &str) -> String {
    ctx.project
        .doc_by_uri(uri)
        .map(|d| d.file.clone())
        .or_else(|| new_file_path(ctx, uri))
        .unwrap_or_else(|| uri.to_string())
}

/// The workspace-relative path of a file that is not loaded yet (one a plan creates): the URI
/// without the workspace root, which a loaded document shows (its URI ends with its path).
fn new_file_path(ctx: &ToolContext, uri: &str) -> Option<String> {
    for d in &ctx.project.docs {
        for suffix in [d.file.clone(), encode_path(&d.file)] {
            if let Some(root) = d.uri.strip_suffix(&suffix) {
                if let Some(rest) = uri.strip_prefix(root) {
                    return Some(decode_path(rest));
                }
            }
        }
    }
    None
}

fn encode_path(p: &str) -> String {
    let mut out = String::new();
    for b in p.bytes() {
        if b.is_ascii_alphanumeric() || b"-_.!~*'()/".contains(&b) {
            out.push(b as char);
        } else {
            out.push_str(&format!("%{b:02X}"));
        }
    }
    out
}

pub(crate) fn decode_path(p: &str) -> String {
    let b = p.as_bytes();
    let mut out = Vec::new();
    let mut i = 0;
    while i < b.len() {
        if b[i] == b'%' && i + 2 < b.len() {
            if let Ok(v) = u8::from_str_radix(&p[i + 1..i + 3], 16) {
                out.push(v);
                i += 3;
                continue;
            }
        }
        out.push(b[i]);
        i += 1;
    }
    String::from_utf8(out).unwrap_or_else(|_| p.to_string())
}

/// JSON.stringify leaves out undefined members; the tools here have no other null.
fn strip_nulls(v: Value) -> Value {
    match v {
        Value::Object(m) => Value::Object(
            m.into_iter()
                .filter(|(_, x)| !x.is_null())
                .map(|(k, x)| (k, strip_nulls(x)))
                .collect(),
        ),
        Value::Array(a) => Value::Array(a.into_iter().map(strip_nulls).collect()),
        other => other,
    }
}
