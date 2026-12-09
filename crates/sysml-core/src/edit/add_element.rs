//! `sysml_create_element` (port of `ModelService.addElement`): one declaration built from parts,
//! with the type written through the reference writer (adding an import) and optional
//! documentation, metadata usages and attribute value in the same edit.

use super::comment::{escape_terminator, new_comment_decl};
use super::connect::EndArg;
use super::insert::{build_decl, name_clash, MemberSpec};
use super::refs::insert_with_imports;
use super::tagging::{metadata_parts, value_text};
use super::text::detect_indent_unit;
use super::{refuse, Op, Plan, PlanResult, Position, Project, Refused, SidecarChange};
use crate::workspace::Eid;

pub(super) fn plan_add_element(p: &Project, owner: Eid, op: &Op) -> PlanResult {
    let Op::AddElement {
        kind,
        name,
        short_name,
        type_id,
        multiplicity,
        direction,
        is_ref,
        documentation,
        metadata,
        value,
        ..
    } = op
    else {
        unreachable!()
    };
    let is_ref = *is_ref == Some(true);
    let oe = p.el(owner);
    if is_ref && !oe.is_definition && !oe.is_usage {
        return refuse("A ref usage can only be added to a definition or a usage.");
    }
    let ty = match type_id {
        Some(t) => Some(EndArg::El(p.eid_of_id(t).ok_or_else(|| Refused {
            refused: format!("No element has the ID {t}; refresh and try again."),
        })?)),
        None => None,
    };
    let member_kind = if is_ref {
        format!("ref {kind}")
    } else {
        kind.clone()
    };
    let spec = MemberSpec {
        kind: member_kind.clone(),
        name: name.clone(),
        short_name: short_name.clone().filter(|s| !s.is_empty()),
        ty,
        multiplicity: multiplicity.clone().filter(|s| !s.is_empty()),
        visibility: None,
        direction: direction.clone().filter(|s| !s.is_empty()),
    };
    let doc = p.check_element(owner)?;
    let simple =
        documentation.as_deref().unwrap_or("").is_empty() && metadata.is_empty() && value.is_none();
    let clash = || {
        name_clash(
            p,
            Some(owner),
            &[spec.name.as_deref(), spec.short_name.as_deref()],
            None,
        )
    };
    let (edits, label) = if simple {
        if let Some(c) = clash() {
            return refuse(c);
        }
        let (text, needs) = build_decl(p, owner, &spec)?;
        (
            insert_with_imports(p, owner, &[text], &needs, &Position::End, None)?,
            member_kind,
        )
    } else {
        let (mut decl, mut needs) = build_decl(p, owner, &spec)?;
        if let Some(c) = clash() {
            return refuse(c);
        }
        let md = if metadata.is_empty() {
            None
        } else {
            Some(metadata_parts(p, owner, metadata)?)
        };
        let unit = detect_indent_unit(&doc.text);
        let mut inner: Vec<String> = md.as_ref().map(|m| m.body.clone()).unwrap_or_default();
        if let Some(d) = documentation.as_deref().filter(|d| !d.is_empty()) {
            inner.push(new_comment_decl(
                "doc",
                &escape_terminator(d.replace("\r\n", "\n").trim()),
                "\n",
                "",
            ));
        }
        if let Some(v) = value {
            let Some(vt) = value_text(v) else {
                return refuse("The value is not valid (give a string, number, boolean or { raw: \"source text\" } without a semicolon).");
            };
            if decl.ends_with(';') {
                decl.pop();
                decl.push_str(&format!(" = {vt};"));
            }
        }
        if let Some(m) = md.as_ref().filter(|m| !m.prefix.is_empty()) {
            let mut at = 0;
            for w in ["public ", "private ", "protected "] {
                if decl.starts_with(w) {
                    at = w.len();
                    break;
                }
            }
            if decl[at..].starts_with("ref ") {
                at += 4;
            }
            decl.insert_str(at, &m.prefix);
        }
        if !inner.is_empty() && decl.ends_with(';') {
            decl.pop();
            let sep = format!("\n{unit}");
            let body: Vec<String> = inner
                .iter()
                .map(|x| format!("{unit}{}", x.split('\n').collect::<Vec<_>>().join(&sep)))
                .collect();
            decl.push_str(&format!(" {{\n{}\n}}", body.join("\n")));
        }
        if let Some(m) = &md {
            needs.extend(m.needs.iter().cloned());
        }
        (
            insert_with_imports(p, owner, &[decl], &needs, &Position::End, None)?,
            kind.clone(),
        )
    };
    p.validate(&edits)?;
    let owner_id = p.id_of(owner).unwrap_or_default().to_string();
    let desc = format!(
        "Add {label} {} to {}",
        name.as_deref().unwrap_or(""),
        if simple {
            p.describe(owner)
        } else {
            oe.name.clone().unwrap_or_else(|| oe.kind.clone())
        }
    );
    Ok(Plan {
        description: desc.split_whitespace().collect::<Vec<_>>().join(" "),
        edits,
        affected_ids: vec![owner_id.clone()],
        sidecar: vec![SidecarChange::Create {
            owner: owner_id,
            kind: kind.clone(),
            name: name.clone(),
        }],
        ..Plan::default()
    })
}
