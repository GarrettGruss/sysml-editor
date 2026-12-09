//! Parts of a requirement (port of `src/edit/requirement-parts.ts`, D117): `require constraint`
//! and `assume constraint`, `stakeholder` and `frame concern` members. Removal is a plain delete
//! of the member.

use super::connect::EndArg;
use super::insert::{build_decl, name_clash, MemberSpec};
use super::refs::{insert_with_imports, reference_text};
use super::requirements::is_requirement;
use super::{refuse, PlanResult, Position, Project, SidecarChange};
use crate::workspace::Eid;

/// The part a member of a requirement is (`require`, `assume`, `stakeholder`, `frame`), or None
/// for any other member.
#[allow(dead_code)]
pub(crate) fn requirement_part_kind(kind: &str) -> Option<&'static str> {
    match kind {
        "require constraint" => Some("require"),
        "assume constraint" => Some("assume"),
        "stakeholder" => Some("stakeholder"),
        "frame concern" => Some("frame"),
        _ => None,
    }
}

fn is_concern(kind: &str) -> bool {
    matches!(kind, "concern" | "concern def" | "frame concern")
}

/// The first of `base`, `base2`, ... that `owner` has no member (own or inherited) of.
fn free_name(p: &Project, owner: Eid, base: &str) -> String {
    let mut name = base.to_string();
    let mut i = 2;
    while name_clash(p, Some(owner), &[Some(&name)], None).is_some() && i < 1000 {
        name = format!("{base}{i}");
        i += 1;
    }
    name
}

/// Insert one declaration built from `spec` at the end of `owner`.
fn insert(
    p: &Project,
    owner: Eid,
    spec: &MemberSpec,
    body: Option<&str>,
    description: String,
) -> PlanResult {
    let (text, needs) = build_decl(p, owner, spec)?;
    let text = match body {
        None => text,
        Some(b) => {
            let inner = format!(" {{ {b} }}").replace("{  }", "{ }");
            format!("{}{inner}", text.strip_suffix(';').unwrap_or(&text))
        }
    };
    let edits = insert_with_imports(p, owner, &[text], &needs, &Position::End, None)?;
    let mut plan = p.finish(edits, &[owner], description)?;
    plan.sidecar.push(SidecarChange::Create {
        owner: p.id_of(owner).unwrap_or_default().to_string(),
        kind: spec.kind.clone(),
        name: spec.name.clone(),
    });
    Ok(plan)
}

fn requirement_owner(p: &Project, owner: Eid, what: &str) -> Result<(), super::Refused> {
    p.check_element(owner)?;
    if !is_requirement(p.el(owner)) {
        return refuse(format!(
            "{} is a {}; {what} goes into a requirement or requirement definition.",
            p.describe(owner),
            p.el(owner).kind
        ));
    }
    Ok(())
}

/// Why `expression` cannot go between the braces of a constraint, or None: it must be one line
/// with balanced braces, so it cannot close the constraint and add members.
pub(super) fn constraint_expression_problem(expression: &str) -> Option<String> {
    if expression
        .chars()
        .any(|c| (c as u32) < 0x20 || c as u32 == 0x7f)
    {
        return Some("The constraint expression must be a single line of text.".into());
    }
    let code = blank_strings(&blank_strings(expression, '"'), '\'');
    let mut depth = 0i32;
    for ch in code.chars() {
        if ch == '{' {
            depth += 1;
        } else if ch == '}' {
            depth -= 1;
            if depth < 0 {
                return Some(
                    "The constraint expression has a closing brace without an opening one.".into(),
                );
            }
        }
    }
    if depth != 0 {
        return Some("The constraint expression has unbalanced braces.".into());
    }
    if code.contains("*/") || code.contains("/*") || code.contains("//") {
        return Some("The constraint expression cannot contain comments.".into());
    }
    None
}

/// Replace each `q...q` string (with backslash escapes) by an empty one.
fn blank_strings(s: &str, q: char) -> String {
    let c: Vec<char> = s.chars().collect();
    let mut out = String::new();
    let mut i = 0;
    while i < c.len() {
        if c[i] == q {
            let mut j = i + 1;
            let mut closed = None;
            while j < c.len() {
                if c[j] == '\\' {
                    if j + 1 < c.len() {
                        j += 2;
                        continue;
                    }
                    break;
                }
                if c[j] == q {
                    closed = Some(j);
                    break;
                }
                j += 1;
            }
            if let Some(end) = closed {
                out.push(q);
                out.push(q);
                i = end + 1;
                continue;
            }
        }
        out.push(c[i]);
        i += 1;
    }
    out
}

/// `require constraint name { expression }` or the `assume` form in a requirement; the
/// expression may be empty (`{ }`).
pub(super) fn plan_add_requirement_constraint(
    p: &Project,
    requirement: Eid,
    which: &str,
    name: Option<&str>,
    expression: Option<&str>,
) -> PlanResult {
    if !matches!(which, "require" | "assume") {
        return refuse("A constraint is either require or assume.");
    }
    requirement_owner(p, requirement, &format!("a {which} constraint"))?;
    let expression = expression.map_or("", str::trim);
    if let Some(bad) = constraint_expression_problem(expression) {
        return refuse(bad);
    }
    let name = match name {
        Some(n) => n.to_string(),
        None => free_name(
            p,
            requirement,
            if which == "require" {
                "required"
            } else {
                "assumed"
            },
        ),
    };
    if let Some(dup) = name_clash(p, Some(requirement), &[Some(&name)], None) {
        return refuse(dup);
    }
    insert(
        p,
        requirement,
        &MemberSpec {
            kind: format!("{which} constraint"),
            name: Some(name.clone()),
            ..MemberSpec::default()
        },
        Some(expression),
        format!(
            "Add {which} constraint {name} to {}",
            p.describe(requirement)
        ),
    )
}

/// Why `usage` cannot be a stakeholder, or None.
pub(super) fn stakeholder_problem(p: &Project, usage: Eid) -> Option<String> {
    let e = p.el(usage);
    if e.kind != "part" || !e.is_usage {
        return Some(format!(
            "{} is a {}; a stakeholder refers to a part usage.",
            p.describe(usage),
            e.kind
        ));
    }
    if e.name.is_none() {
        return Some(format!(
            "{} has no name, so it cannot be referred to.",
            p.describe(usage)
        ));
    }
    None
}

/// `stakeholder name ::> partUsage;` in a requirement or concern; the name defaults to the part
/// usage's name followed by `Role`.
pub(super) fn plan_add_stakeholder(
    p: &Project,
    owner: Eid,
    part_usage: Eid,
    name: Option<&str>,
) -> PlanResult {
    p.check_element(owner)?;
    let oe = p.el(owner);
    if !is_requirement(oe) && !is_concern(&oe.kind) {
        return refuse(format!(
            "{} is a {}; a stakeholder goes into a requirement or a concern.",
            p.describe(owner),
            oe.kind
        ));
    }
    if let Some(problem) = stakeholder_problem(p, part_usage) {
        return refuse(problem);
    }
    let chosen = match name {
        Some(n) => n.to_string(),
        None => free_name(
            p,
            owner,
            &format!("{}Role", p.el(part_usage).name.as_deref().unwrap_or("")),
        ),
    };
    if let Some(dup) = name_clash(p, Some(owner), &[Some(&chosen)], None) {
        return refuse(dup);
    }
    let spec = MemberSpec {
        kind: "stakeholder".into(),
        name: Some(chosen.clone()),
        ..MemberSpec::default()
    };
    let (text, mut needs) = build_decl(p, owner, &spec)?;
    // `::>` (references) cannot be written by the declaration builder: refer to the part usage through the reference writer.
    let r = reference_text(p, part_usage, owner)?;
    needs.extend(r.need);
    let text = format!(
        "{} ::> {};",
        text.strip_suffix(';').unwrap_or(&text),
        r.text
    );
    let edits = insert_with_imports(p, owner, &[text], &needs, &Position::End, None)?;
    let mut plan = p.finish(
        edits,
        &[owner, part_usage],
        format!(
            "Add stakeholder {chosen} ({}) to {}",
            p.describe(part_usage),
            p.describe(owner)
        ),
    )?;
    plan.sidecar.push(SidecarChange::Create {
        owner: p.id_of(owner).unwrap_or_default().to_string(),
        kind: "stakeholder".into(),
        name: Some(chosen),
    });
    Ok(plan)
}

/// `frame concern name;` (optionally typed by a concern definition) in a requirement.
pub(super) fn plan_add_framed_concern(
    p: &Project,
    requirement: Eid,
    name: Option<&str>,
    concern: Option<Eid>,
) -> PlanResult {
    requirement_owner(p, requirement, "a framed concern")?;
    if let Some(c) = concern {
        if p.el(c).kind != "concern def" {
            return refuse(format!(
                "{} is a {}; a framed concern is typed by a concern definition.",
                p.describe(c),
                p.el(c).kind
            ));
        }
    }
    let name = match name {
        Some(n) => n.to_string(),
        None => free_name(p, requirement, "framed"),
    };
    if let Some(dup) = name_clash(p, Some(requirement), &[Some(&name)], None) {
        return refuse(dup);
    }
    insert(
        p,
        requirement,
        &MemberSpec {
            kind: "frame concern".into(),
            name: Some(name.clone()),
            ty: concern.map(EndArg::El),
            ..MemberSpec::default()
        },
        None,
        format!("Add framed concern {name} to {}", p.describe(requirement)),
    )
}
