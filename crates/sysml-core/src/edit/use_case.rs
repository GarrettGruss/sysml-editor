//! Use case planners (port of `src/edit/use-case.ts`, D121): `include use case i : U;`.

use super::connect::EndArg;
use super::insert::{build_decl, name_clash, MemberSpec};
use super::refs::insert_with_imports;
use super::{refuse, PlanResult, Position, Project, SidecarChange};
use crate::workspace::Eid;

pub(super) fn is_use_case(p: &Project, e: Eid) -> bool {
    matches!(p.el(e).kind.as_str(), "use case" | "use case def")
}

/// Why `source` cannot include `target`, or None.
pub(super) fn include_problem(p: &Project, source: Eid, target: Eid) -> Option<String> {
    if source == target {
        return Some("the two elements are the same".into());
    }
    if !is_use_case(p, source) {
        return Some(format!(
            "{} is a {}; only a use case can include another",
            p.describe(source),
            p.el(source).kind
        ));
    }
    if p.el(target).kind != "use case def" {
        return Some(format!(
            "{} is a {}; the included element must be a use case definition",
            p.describe(target),
            p.el(target).kind
        ));
    }
    None
}

/// The first of `base`, `base2`, ... that `owner` has no member of.
pub(super) fn free_name(p: &Project, owner: Eid, base: &str) -> String {
    let mut name = base.to_string();
    let mut i = 2;
    while name_clash(p, Some(owner), &[Some(&name)], None).is_some() && i < 1000 {
        name = format!("{base}{i}");
        i += 1;
    }
    name
}

/// `include use case <name> : <target>;` in the body of the use case `source`. The name defaults
/// to the target's name in lower camel case.
pub(super) fn plan_include(
    p: &Project,
    source: Eid,
    target: Eid,
    name: Option<&str>,
) -> PlanResult {
    p.check_element(source)?;
    if let Some(problem) = include_problem(p, source, target) {
        return refuse(format!(
            "An include cannot go from {} to {}: {problem}.",
            p.describe(source),
            p.describe(target)
        ));
    }
    let Some(tname) = p.el(target).name.clone() else {
        return refuse(format!("{} has no name.", p.describe(target)));
    };
    let mut chars = tname.chars();
    let base: String = chars
        .next()
        .map(|c| c.to_lowercase().collect::<String>() + chars.as_str())
        .unwrap_or_default();
    let chosen = match name {
        Some(n) => n.to_string(),
        None => free_name(p, source, &base),
    };
    if let Some(dup) = name_clash(p, Some(source), &[Some(&chosen)], None) {
        return refuse(dup);
    }
    let (text, needs) = build_decl(
        p,
        source,
        &MemberSpec {
            kind: "include use case".into(),
            name: Some(chosen.clone()),
            ty: Some(EndArg::El(target)),
            ..MemberSpec::default()
        },
    )?;
    let edits = insert_with_imports(p, source, &[text], &needs, &Position::End, None)?;
    let mut plan = p.finish(
        edits,
        &[source, target],
        format!("{} includes {}", p.describe(source), p.describe(target)),
    )?;
    plan.sidecar.push(SidecarChange::Create {
        owner: p.id_of(source).unwrap_or_default().to_string(),
        kind: "include use case".into(),
        name: Some(chosen),
    });
    Ok(plan)
}
