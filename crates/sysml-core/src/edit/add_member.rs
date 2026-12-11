//! `ModelService.addElement` for a member with a resolved type, an import where the type needs
//! one and an optional doc comment (used by the actor, subject and requirement tools).

use super::comment::{escape_terminator, new_comment_decl};
use super::connect::EndArg;
use super::insert::{build_decl, name_clash, MemberSpec};
use super::refs::insert_with_imports;
use super::text::detect_indent_unit;
use super::{refuse, PlanResult, Position, Project, SidecarChange};
use crate::workspace::Eid;

pub(super) struct AddMember {
    pub kind: String,
    pub name: Option<String>,
    pub short_name: Option<String>,
    pub ty: Option<EndArg>,
    pub documentation: Option<String>,
}

pub(super) fn plan_add_member(p: &Project, owner: Eid, spec: &AddMember) -> PlanResult {
    let doc = p.check_element(owner)?;
    let (head, needs) = build_decl(
        p,
        owner,
        &MemberSpec {
            kind: spec.kind.clone(),
            name: spec.name.clone(),
            short_name: spec.short_name.clone(),
            ty: spec.ty.as_ref().map(|e| match e {
                EndArg::El(x) => EndArg::El(*x),
                EndArg::Text(t) => EndArg::Text(t.clone()),
            }),
            ..MemberSpec::default()
        },
    )?;
    if let Some(reason) = name_clash(
        p,
        Some(owner),
        &[spec.name.as_deref(), spec.short_name.as_deref()],
        None,
    ) {
        return refuse(reason);
    }
    let el = p.el(owner);
    let (decl, description) = match spec.documentation.as_deref().filter(|d| !d.is_empty()) {
        Some(d) => {
            let unit = detect_indent_unit(&doc.text);
            let text = d.replace("\r\n", "\n");
            let c = new_comment_decl("doc", &escape_terminator(text.trim()), "\n", "");
            let inner = c
                .split('\n')
                .map(|l| format!("{unit}{l}"))
                .collect::<Vec<_>>()
                .join("\n");
            let decl = match head.strip_suffix(';') {
                Some(h) => format!("{h} {{\n{inner}\n}}"),
                None => head.clone(),
            };
            let label = format!(
                "Add {} {} to {}",
                spec.kind,
                spec.name.as_deref().unwrap_or(""),
                el.name.clone().unwrap_or_else(|| el.kind.clone())
            );
            (decl, label.split_whitespace().collect::<Vec<_>>().join(" "))
        }
        None => (
            head,
            format!(
                "Add {}{} to {}",
                spec.kind,
                spec.name
                    .as_deref()
                    .map(|n| format!(" {n}"))
                    .unwrap_or_default(),
                p.describe(owner)
            ),
        ),
    };
    let edits = insert_with_imports(p, owner, &[decl], &needs, &Position::End, None)?;
    let mut plan = p.finish(edits, &[owner], description)?;
    plan.sidecar.push(SidecarChange::Create {
        owner: p.id_of(owner).unwrap_or_default().to_string(),
        kind: spec.kind.clone(),
        name: spec.name.clone(),
    });
    Ok(plan)
}
