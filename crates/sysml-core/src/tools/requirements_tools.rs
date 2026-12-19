//! Ports of `requirements-tools.ts`: read a package as a specification document, create a
//! requirement, read the verification matrix.

use super::behavior_tools::{guard, locate, raw};
use super::requirements_model::{document_markdown, export_markdown, matrix_text, Cx};
use super::service::summary;
use super::{Handled, Out, ToolContext};
use crate::edit::Op;
use crate::model::names::quote_name;
use crate::workspace::Eid;
use serde_json::{json, Value};

/// `sysml export requirements` and the editor's Export Document: the package as Markdown, whole.
pub fn export_requirements(
    ctx: &ToolContext,
    package: &str,
    matrix: bool,
    generated: &str,
) -> Result<String, String> {
    let (cx, pkg) = package_of(ctx, package)?;
    Ok(export_markdown(&cx, pkg, package, matrix, generated))
}

pub(super) fn call(ctx: &ToolContext, name: &str, a: &Value) -> Handled {
    match name {
        "sysml_read_requirements_document" => {
            let (cx, pkg) = package(ctx, a)?;
            if a["export"].as_bool() == Some(true) {
                let qn = a["package"].as_str().unwrap_or_default();
                let at = crate::kpar::created_now();
                return Ok((Out::Text(export_markdown(&cx, pkg, qn, false, &at)), None));
            }
            Ok((Out::Text(document_markdown(&cx, pkg)), None))
        }
        "sysml_read_verification_matrix" => {
            let (cx, pkg) = package(ctx, a)?;
            let qn = a["package"].as_str().unwrap_or_default();
            let format = a["format"].as_str().unwrap_or("json");
            let requested = a["attributes"].as_array().map(|v| {
                v.iter()
                    .filter_map(|x| x.as_str().map(String::from))
                    .collect::<Vec<_>>()
            });
            Ok((
                Out::Text(matrix_text(&cx, pkg, qn, format, requested)?),
                None,
            ))
        }
        "sysml_create_requirement" => {
            guard(ctx)?;
            create_requirement(ctx, a)
        }
        _ => Err(format!("Unknown tool \"{name}\".")),
    }
}

fn package<'a>(ctx: &'a ToolContext, a: &Value) -> Result<(Cx<'a>, Eid), String> {
    package_of(ctx, a["package"].as_str().unwrap_or_default())
}

fn package_of<'a>(ctx: &'a ToolContext, qn: &str) -> Result<(Cx<'a>, Eid), String> {
    let found = ctx
        .project
        .ws
        .with_qualified_name(qn)
        .into_iter()
        .find(|&e| {
            matches!(
                ctx.project.el(e).kind.as_str(),
                "package" | "library package"
            )
        });
    match found {
        Some(e) => Ok((Cx::new(ctx.project), e)),
        None => Err(format!(
            "No package with qualified name \"{qn}\". Use sysml_get_element_tree to find qualified names."
        )),
    }
}

fn create_requirement(ctx: &ToolContext, a: &Value) -> Handled {
    let p = ctx.project;
    let (owner, oid) = locate(
        ctx,
        a["owner"].as_str().unwrap_or_default(),
        "owner element",
    )?;
    let name = a["name"].as_str().unwrap_or_default();
    let id = a["id"].as_str().filter(|s| !s.is_empty());
    let doc = a["documentation"].as_str().filter(|s| !s.is_empty());
    let definition = a["definition"] == Value::Bool(true);
    let kind = if definition {
        "requirement def"
    } else {
        "requirement"
    };
    let plan = raw(
        p,
        &Op::AddMember {
            owner: oid,
            kind: kind.into(),
            name: Some(name.into()),
            short_name: id.map(String::from),
            type_end: None,
            documentation: doc.map(String::from),
        },
    )?;
    let qn = match &p.el(owner.el).qualified_name {
        Some(o) => format!("{o}::{}", quote_name(name)),
        None => quote_name(name),
    };
    let mut created = serde_json::Map::new();
    created.insert("qualifiedName".into(), json!(qn));
    created.insert("kind".into(), json!(kind));
    created.insert("name".into(), json!(name));
    if let Some(i) = id {
        created.insert("id".into(), json!(i));
        created.insert("shortName".into(), json!(i));
    }
    let out = summary(ctx, &plan, vec![("created", Value::Object(created))]);
    Ok((Out::Json(out), Some(plan)))
}
