//! Redefinition of inherited features in a usage (port of `src/edit/redefine.ts`, designs D100
//! and D109). The file that declares the inherited feature is never edited.

use super::connect::EndArg;
use super::insert::normalize_multiplicity;
use super::refs::{insert_with_imports, reference_text, ImportNeed};
use super::{refuse, PlanResult, Position, Project};
use crate::model::names::{quote_name, split_qualified};
use crate::resolve::Resolver;
use crate::workspace::Eid;

/// Optional parts of the redefining member.
#[derive(Default)]
pub(super) struct RedefineSpec {
    pub ty: Option<EndArg>,
    pub multiplicity: Option<String>,
    pub value: Option<String>,
}

/// Kinds written with `:>>` in a usage body.
const REDEFINABLE: [&str; 20] = [
    "ref",
    "part",
    "port",
    "attribute",
    "item",
    "action",
    "state",
    "requirement",
    "verification",
    "constraint",
    "calc",
    "analysis",
    "use case",
    "view",
    "viewpoint",
    "rendering",
    "concern",
    "occurrence",
    "event",
    "individual",
];

fn redefinable(kind: &str) -> bool {
    REDEFINABLE.contains(&kind)
}

/// Why `member` cannot be redefined in `usage`, or None when it can.
fn redefine_problem(p: &Project, usage: Eid, member: Eid) -> Option<String> {
    let (u, m) = (p.el(usage), p.el(member));
    if !u.is_usage {
        return Some(format!(
            "{} is a {}; a feature can only be redefined in a usage.",
            p.describe(usage),
            u.kind
        ));
    }
    if p.ws.is_library(member) {
        return Some(format!(
            "{} is a library or read-only member and cannot be redefined.",
            p.describe(member)
        ));
    }
    if p.ws.is_library(usage) {
        return Some(format!("{} is in a read-only file.", p.describe(usage)));
    }
    let Some(name) = &m.name else {
        return Some("An unnamed feature cannot be redefined.".into());
    };
    let inherited = Resolver::new(&p.ws)
        .inherited_members(usage)
        .iter()
        .any(|i| i.member == member);
    if !inherited {
        let redefined = p.ws.members(usage).any(|x| {
            p.el(x)
                .redefines
                .iter()
                .any(|r| split_qualified(r).pop().as_deref() == Some(name.as_str()))
        });
        return Some(if redefined {
            format!("{} already redefines '{name}'.", p.describe(usage))
        } else {
            format!(
                "{} is not inherited by {}.",
                p.describe(member),
                p.describe(usage)
            )
        });
    }
    if m.ends.len() >= 2 || !redefinable(&m.kind) {
        return Some(format!(
            "A {} such as {} cannot be redefined.",
            m.kind,
            p.describe(member)
        ));
    }
    None
}

pub(super) fn plan_redefine(
    p: &Project,
    usage: Eid,
    member: Eid,
    spec: &RedefineSpec,
) -> PlanResult {
    p.check_element(usage)?;
    if let Some(problem) = redefine_problem(p, usage, member) {
        return refuse(problem);
    }
    let name = quote_name(p.el(member).name.as_deref().unwrap_or(""));
    redefine_plan(p, usage, member, &name, spec)
}

/// The feature a nested path such as `engine.power` names for `usage`.
fn resolve_redefine_path(p: &Project, usage: Eid, path: &str) -> Result<Eid, String> {
    let segs: Vec<String> = path
        .split('.')
        .map(|s| {
            let s = s.trim();
            match s.strip_prefix('\'').and_then(|x| x.strip_suffix('\'')) {
                Some(inner) => inner.to_string(),
                None => s.to_string(),
            }
        })
        .collect();
    if segs.is_empty() || segs.iter().any(String::is_empty) {
        return Err(format!(
            "'{path}' is not a feature path such as engine.power."
        ));
    }
    let r = Resolver::new(&p.ws);
    let mut cur = usage;
    for (i, seg) in segs.iter().enumerate() {
        let pool: Vec<Eid> = if i == 0 {
            r.inherited_members(usage)
                .into_iter()
                .map(|x| x.member)
                .collect()
        } else {
            p.ws.members(cur)
                .chain(r.inherited_members(cur).into_iter().map(|x| x.member))
                .collect()
        };
        let hit = pool.into_iter().find(|&m| {
            p.el(m).name.as_deref() == Some(seg.as_str())
                || p.el(m).short_name.as_deref() == Some(seg.as_str())
        });
        match hit {
            Some(h) => cur = h,
            None => {
                return Err(if i == 0 {
                    format!(
                        "{} does not inherit a feature named '{seg}'.",
                        p.describe(usage)
                    )
                } else {
                    format!("{} has no feature named '{seg}'.", p.describe(cur))
                })
            }
        }
    }
    Ok(cur)
}

fn redefine_path_problem(p: &Project, usage: Eid, member: Eid, path: &str) -> Option<String> {
    let (u, m) = (p.el(usage), p.el(member));
    if !u.is_usage {
        return Some(format!(
            "{} is a {}; a feature can only be redefined in a usage.",
            p.describe(usage),
            u.kind
        ));
    }
    if p.ws.is_library(usage) {
        return Some(format!("{} is in a read-only file.", p.describe(usage)));
    }
    if p.ws.is_library(member) {
        return Some(format!(
            "{} is a library or read-only member and cannot be redefined.",
            p.describe(member)
        ));
    }
    if m.ends.len() >= 2 || !redefinable(&m.kind) {
        return Some(format!(
            "A {} such as {} cannot be redefined.",
            m.kind,
            p.describe(member)
        ));
    }
    let flat: String = path.split_whitespace().collect();
    if p.ws.members(usage).any(|x| {
        p.el(x)
            .redefines
            .iter()
            .any(|r| r.split_whitespace().collect::<String>() == flat)
    }) {
        return Some(format!("{} already redefines '{path}'.", p.describe(usage)));
    }
    None
}

pub(super) fn plan_redefine_path(
    p: &Project,
    usage: Eid,
    path: &str,
    spec: &RedefineSpec,
) -> PlanResult {
    p.check_element(usage)?;
    if !p.el(usage).is_usage {
        return refuse(format!(
            "{} is a {}; a feature can only be redefined in a usage.",
            p.describe(usage),
            p.el(usage).kind
        ));
    }
    let member =
        resolve_redefine_path(p, usage, path).map_err(|r| super::Refused { refused: r })?;
    if let Some(problem) = redefine_path_problem(p, usage, member, path) {
        return refuse(problem);
    }
    let flat: String = path.split_whitespace().collect();
    redefine_plan(p, usage, member, &flat, spec)
}

fn redefine_plan(
    p: &Project,
    usage: Eid,
    member: Eid,
    name_text: &str,
    spec: &RedefineSpec,
) -> PlanResult {
    let m = p.el(member);
    let mut needs: Vec<ImportNeed> = Vec::new();
    let mut text = format!(
        "{}{}{} :>> {name_text}",
        m.direction
            .map_or(String::new(), |d| format!("{} ", d.as_str())),
        if m.is_reference && m.kind != "ref" {
            "ref "
        } else {
            ""
        },
        m.kind
    );
    if let Some(ty) = &spec.ty {
        let t = match ty {
            EndArg::Text(s) => s.trim().to_string(),
            EndArg::El(e) => {
                let r = reference_text(p, *e, usage)?;
                needs.extend(r.need);
                r.text
            }
        };
        if t.is_empty() || t.contains([';', '{', '}', '\n']) {
            return refuse("The type is not a valid reference.");
        }
        text.push_str(&format!(" : {t}"));
    }
    if let Some(mu) = &spec.multiplicity {
        let Some(n) = normalize_multiplicity(mu) else {
            return refuse(format!("'{mu}' is not a valid multiplicity."));
        };
        text.push_str(&n);
    }
    if let Some(v) = &spec.value {
        let v = v.trim();
        if v.is_empty() || v.contains([';', '{', '}', '\n']) {
            return refuse("The value is not a valid expression.");
        }
        text.push_str(&format!(" = {v}"));
    }
    text.push(';');
    let edits = insert_with_imports(p, usage, &[text], &needs, &Position::End, None)?;
    p.finish(
        edits,
        &[usage, member],
        format!("Redefine {name_text} in {}", p.describe(usage)),
    )
}
