//! The write tools. They plan with the edit planner and return the plan next to the result JSON
//! (the caller applies it). Ports of `impact-tools.ts` (visibility) and `edit-tools.ts` (rename,
//! delete) with the result of `summary()`.

use super::service::{self, planned, summary};
use super::{rel_path, Handled, ToolContext};
use crate::edit::Op;
use crate::model::names::quote_name;
use crate::workspace::Eid;
use serde_json::{json, Value};

pub(super) fn call(ctx: &ToolContext, name: &str, a: &Value) -> Handled {
    if !ctx.trusted {
        return Err("This workspace is not trusted, so model edits are disabled. Ask the user to trust the workspace (Workspace Trust) to allow them. Reading with sysml_get_element and sysml_get_element_tree still works.".into());
    }
    match name {
        "sysml_set_visibility" => set_visibility(ctx, a),
        "sysml_rename_element" => rename(ctx, a),
        "sysml_delete_element" => delete(ctx, a),
        _ => Err(format!("Unknown tool \"{name}\".")),
    }
}

fn locate(ctx: &ToolContext, qn: &str, what: &str) -> Result<(Eid, String), String> {
    let t = service::locate_edit(ctx, qn, what)?;
    let id = ctx
        .project
        .id_of(t.el)
        .ok_or_else(|| format!("No {what} with qualified name \"{qn}\"."))?
        .to_string();
    Ok((t.el, id))
}

fn set_visibility(ctx: &ToolContext, a: &Value) -> Handled {
    let qn = a["element"].as_str().unwrap_or_default();
    let (_, id) = locate(ctx, qn, "element")?;
    let v = a["visibility"].as_str().unwrap_or_default();
    let visibility = (v != "none").then(|| v.to_string());
    let plan = planned(ctx.project, &Op::SetVisibility { id, visibility })?;
    let out = summary(ctx, &plan, vec![("qualifiedName", json!(qn))]);
    Ok((super::Out::Json(out), Some(plan)))
}

fn keyword_warning(name: &str) -> Option<String> {
    crate::syntax_kind::KEYWORDS.iter().any(|k| k.0 == name).then(|| format!("\"{name}\" is a SysML keyword, so it is written quoted as '{name}' in the .sysml source; consider a different name."))
}

fn rename(ctx: &ToolContext, a: &Value) -> Handled {
    let p = ctx.project;
    let qn = a["element"].as_str().unwrap_or_default();
    let (e, id) = locate(ctx, qn, "element")?;
    let new_name = a
        .get("newName")
        .or_else(|| a.get("name"))
        .and_then(Value::as_str)
        .ok_or("Give `newName` (or its alias `name`).")?
        .to_string();
    if let (Some(x), Some(y)) = (a.get("newName"), a.get("name")) {
        if x != y {
            return Err("`newName` and `name` differ; give only one (they are aliases).".into());
        }
    }
    let plan = planned(
        p,
        &Op::Rename {
            id,
            new_name: new_name.clone(),
        },
    )?;
    let owner_qn = p.ws.owner(e).and_then(|o| p.el(o).qualified_name.clone());
    let new_qn = match owner_qn {
        Some(o) => format!("{o}::{}", quote_name(&new_name)),
        None => quote_name(&new_name),
    };
    let mut extra = vec![
        ("oldQualifiedName", json!(qn)),
        ("qualifiedName", json!(new_qn)),
        (
            "referencesUpdated",
            json!(plan.edits.len().saturating_sub(1)),
        ),
        ("couldNotJudge", json!(plan.unjudged)),
    ];
    if let Some(w) = keyword_warning(&new_name) {
        extra.push(("warning", json!(w)));
    }
    if plan.unjudged > 0 || !plan.skipped_documents.is_empty() {
        let at: Vec<String> = plan
            .unjudged_at
            .iter()
            .map(|(u, l, c)| format!("{}:{}:{}", rel_path(ctx, u), l + 1, c + 1))
            .collect();
        let skipped: Vec<String> = plan
            .skipped_documents
            .iter()
            .map(|u| rel_path(ctx, u))
            .collect();
        extra.push(("couldNotJudgeLocations", json!(at)));
        extra.push(("filesNotExamined", json!(skipped)));
    }
    let out = summary(ctx, &plan, extra);
    Ok((super::Out::Json(out), Some(plan)))
}

fn delete(ctx: &ToolContext, a: &Value) -> Handled {
    let p = ctx.project;
    if a.get("statement").is_some() && a.get("element").is_some() {
        return Err("Give either `element` or `statement`, not both.".into());
    }
    let (qn, id): (String, String) = if let Some(st) = a.get("statement").filter(|v| v.is_object())
    {
        let el = service::statement_arg(ctx, st, true)?;
        let ends: Vec<String> = st["ends"]
            .as_array()
            .map(|l| {
                l.iter()
                    .filter_map(|x| x.as_str().map(String::from))
                    .collect()
            })
            .unwrap_or_default();
        let (kind, owner) = (
            st["kind"].as_str().unwrap_or_default(),
            st["owner"].as_str().unwrap_or_default(),
        );
        let Some(el) = el else {
            return Err(format!("No {kind} with ends [{}] in \"{owner}\". Use the locator from sysml_read_diagram exactly as listed (an allocate statement has kind \"allocation\", or \"allocate\", and ends such as [\"A::x\", \"B.y\"] as written) (add `index` when several are alike).", ends.join(", ")));
        };
        if p.ws.is_library(el) {
            return Err("That statement is standard library content, which is read-only.".into());
        }
        (
            format!("{kind} {} in {owner}", ends.join(" to ")),
            service::id_of(p, el)?,
        )
    } else {
        let qn = match a.get("element").and_then(Value::as_str) {
            Some(q) if !q.is_empty() => q,
            _ => return Err("Give `element` (a qualified name) or `statement` (the locator of an unnamed relationship).".into()),
        };
        let t = service::locate_edit(ctx, qn, "element")?;
        if let Some(r) = service::inherited_refusal(p, &t, "deleted") {
            return Err(r);
        }
        let (_, id) = locate(ctx, qn, "element")?;
        (qn.to_string(), id)
    };
    let qn = qn.as_str();
    let plan = planned(p, &Op::DeleteBehavior { id: id.clone() })?;
    let mut extra: Vec<(&str, Value)> = vec![("deleted", json!(qn))];
    if plan.description.contains(" and ") && plan.description.contains("statement") {
        extra.push(("alsoDeleted", json!(plan.description)));
    }
    if let Some(r) = &plan.remaining_references {
        if r.unjudged > 0 {
            extra.push(("remainingMentionsNotChecked", json!(r.unjudged)));
        }
        if r.count > 0 {
            let locations: Vec<String> = p
                .delete_impact(&id, &[])
                .map(|rep| {
                    rep.direct
                        .locations
                        .iter()
                        .map(|l| {
                            format!("{}:{}:{}", rel_path(ctx, &l.uri), l.line + 1, l.column + 1)
                        })
                        .collect()
                })
                .unwrap_or_default();
            extra.push(("remainingReferences", json!(r.count)));
            extra.push(("remainingReferenceLocations", json!(locations)));
            extra.push(("warning", json!("References to the deleted element (or to elements it owned) remain and no longer resolve; fix or remove them (see sysml_validate).")));
        }
    }
    Ok((super::Out::Json(summary(ctx, &plan, extra)), Some(plan)))
}
