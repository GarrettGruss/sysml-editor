//! Ports of `export-tool.ts` and `find-replace-tool.ts`: export a package to its own file, and
//! find and replace over names and documentation.

use super::behavior_tools::{guard, inherited_reason, locate, raw};
use super::service::summary;
use super::{rel_path, Handled, Out, ToolContext};
use crate::edit::{FindReplaceOptions, FindReplacePreview, Op, Scope};
use serde_json::{json, Value};

const ITEM_CAP: usize = 200;

pub(super) fn call(ctx: &ToolContext, name: &str, a: &Value) -> Handled {
    match name {
        "sysml_export_package" => {
            guard(ctx)?;
            export_package(ctx, a)
        }
        "sysml_find_replace" => find_replace(ctx, a),
        _ => Err(format!("Unknown tool \"{name}\".")),
    }
}

/// JavaScript `encodeURIComponent`.
fn encode_component(s: &str) -> String {
    let mut out = String::new();
    for b in s.bytes() {
        if b.is_ascii_alphanumeric() || b"-_.!~*'()".contains(&b) {
            out.push(b as char);
        } else {
            out.push_str(&format!("%{b:02X}"));
        }
    }
    out
}

fn encode_path(p: &str) -> String {
    p.split('/')
        .map(encode_component)
        .collect::<Vec<_>>()
        .join("/")
}

fn export_package(ctx: &ToolContext, a: &Value) -> Handled {
    let p = ctx.project;
    let (Some(pkg), Some(file)) = (a["package"].as_str(), a["file"].as_str()) else {
        return Err(
            "Give `package` (qualified name) and `file` (path of the new .sysml file).".into(),
        );
    };
    let (t, id) = locate(ctx, pkg, "package")?;
    if let Some(r) = inherited_reason(p, &t, "exported") {
        return Err(r);
    }
    let first = file.chars().next();
    let drive =
        file.len() >= 2 && file.as_bytes()[0].is_ascii_alphabetic() && file.as_bytes()[1] == b':';
    if matches!(first, Some('/') | Some('\\'))
        || drive
        || file.contains('\\')
        || file.split('/').any(|s| s == "..")
    {
        return Err("`file` must be a path inside the workspace: no `..` segments and not absolute. No files were changed.".into());
    }
    let mode = if a["mode"].as_str() == Some("copy") {
        "copy"
    } else {
        "move"
    };
    let uri = p.ws.uri(t.el.doc).to_string();
    let target = if !file.contains('/') {
        let cut = uri.rfind('/').map(|i| i + 1).unwrap_or(0);
        format!("{}{}", &uri[..cut], encode_component(file))
    } else {
        let rel = p.doc_by_uri(&uri).map(|d| d.file.clone());
        let enc = rel.as_deref().map(encode_path);
        match enc {
            Some(e) if uri.ends_with(&e) => format!(
                "{}{}",
                &uri[..uri.len() - e.len()],
                encode_path(file.trim_start_matches('/'))
            ),
            _ => return Err("The package's file is not inside the workspace, so a workspace-relative path cannot be used; give a bare file name.".into()),
        }
    };
    let plan = raw(
        p,
        &Op::ExportPackage {
            id,
            target_uri: target,
            mode: Some(mode.into()),
        },
    )?;
    let out = summary(
        ctx,
        &plan,
        vec![
            ("exported", json!(pkg)),
            ("mode", json!(mode)),
            ("file", json!(file)),
        ],
    );
    Ok((Out::Json(out), Some(plan)))
}

fn find_replace(ctx: &ToolContext, a: &Value) -> Handled {
    let p = ctx.project;
    let o = FindReplaceOptions {
        find: a["find"].as_str().unwrap_or_default().to_string(),
        replace: a["replace"].as_str().unwrap_or_default().to_string(),
        scope: Scope::parse(a["scope"].as_str().or(Some("names"))),
        match_case: a["matchCase"] == Value::Bool(true),
        whole_word: a["wholeWord"] == Value::Bool(true),
    };
    let apply = a["apply"] == Value::Bool(true);
    if apply {
        guard(ctx)?;
    }
    let pre = p.preview_find_replace(&o);
    let FindReplacePreview::Items {
        items,
        skipped_read_only,
        ..
    } = pre
    else {
        let FindReplacePreview::Refused {
            reason, clashes, ..
        } = pre
        else {
            unreachable!()
        };
        let clash = match clashes.filter(|c| !c.is_empty()) {
            Some(c) => format!(
                " Clashes: {}",
                c.iter().take(10).cloned().collect::<Vec<_>>().join(" ")
            ),
            None => String::new(),
        };
        return Err(format!(
            "{reason}{clash} {}",
            if apply {
                "No files were changed."
            } else {
                "Nothing would be changed."
            }
        ));
    };
    if apply {
        if items.is_empty() {
            return Err(format!("Nothing to replace: no match for \"{}\" in the files that can be edited. No files were changed.", o.find));
        }
        let plan = raw(
            p,
            &Op::FindReplace {
                find: o.find.clone(),
                replace: o.replace.clone(),
                scope: a["scope"].as_str().map(String::from),
                match_case: Some(o.match_case),
                whole_word: Some(o.whole_word),
                only: None,
            },
        )?;
        let out = summary(
            ctx,
            &plan,
            vec![("replaced", json!(items.len())), ("applied", json!(true))],
        );
        return Ok((Out::Json(out), Some(plan)));
    }
    let listed: Vec<Value> = items
        .iter()
        .take(ITEM_CAP)
        .map(|i| {
            json!({
                "kind": i.kind,
                "element": i.element,
                "file": rel_path(ctx, &i.uri),
                "line": i.line + 1,
                "old": i.old_text,
                "new": i.new_text,
            })
        })
        .collect();
    let mut out = json!({
        "applied": false,
        "count": items.len(),
        "items": listed,
    });
    if items.len() > ITEM_CAP {
        out["truncated"] = json!(true);
    }
    out["skippedReadOnly"] = json!(skipped_read_only);
    out["note"] = json!(if items.is_empty() {
        "Nothing matches."
    } else {
        "Nothing was changed. Call again with apply: true to apply all of these as one edit."
    });
    Ok((Out::Json(out), None))
}
