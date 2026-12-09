//! Ports of `state-tools.ts`, `use-case-tool.ts`, `variability-tool.ts`,
//! `requirement-part-tool.ts` and `expression-tool.ts`: state actions, actors and subjects,
//! variability, requirement parts and expressions. Each tool plans with the edit planner.

use super::service::{
    self, compose, inherited_refusal, locate_edit, locate_statement, planned, resolve_type,
    summary, Step, Target,
};
use super::{Handled, ToolContext};
use crate::edit::{apply_edits, End, Op, Plan, Project, TextEdit};
use crate::edit::{requirement_part_kind, variant_name, variants_of};
use crate::model::names::quote_name;
use crate::resolve::Resolver;
use crate::workspace::Eid;
use serde_json::{json, Value};
use std::collections::{HashMap, HashSet};

pub(super) const UNTRUSTED: &str = "This workspace is not trusted, so model edits are disabled. Ask the user to trust the workspace (Workspace Trust) to allow them. Reading with sysml_get_element and sysml_get_element_tree still works.";

pub(super) fn guard(ctx: &ToolContext) -> Result<(), String> {
    if ctx.trusted {
        Ok(())
    } else {
        Err(UNTRUSTED.into())
    }
}

pub(super) fn call(ctx: &ToolContext, name: &str, a: &Value) -> Handled {
    guard(ctx)?;
    match name {
        "sysml_state_action" => state_action(ctx, a),
        "sysml_add_case_member" => add_case_member(ctx, a),
        "sysml_create_variation" => create_variation(ctx, a),
        "sysml_set_variant" => set_variant(ctx, a),
        "sysml_requirement_part" => requirement_part(ctx, a),
        "sysml_set_expression" => set_expression(ctx, a),
        _ => Err(format!("Unknown tool \"{name}\".")),
    }
}

/// The tool's `locate`: the target and the planner ID.
pub(super) fn locate(ctx: &ToolContext, qn: &str, what: &str) -> Result<(Target, String), String> {
    let t = locate_edit(ctx, qn, what)?;
    let id = service::id_of(ctx.project, t.el)?;
    Ok((t, id))
}

fn id(p: &Project, e: Eid) -> Result<String, String> {
    service::id_of(p, e)
}

/// `refuseIfInherited(t, what).reason + " No files were changed."`: the refusal without the
/// declaring element sentence that `refused()` adds.
pub(super) fn inherited_reason(p: &Project, t: &Target, what: &str) -> Option<String> {
    inherited_refusal(p, t, what).map(|m| {
        let cut = m.find(" (The declaring element is").unwrap_or(m.len());
        let mut s = m[..cut]
            .trim_end_matches(" No files were changed.")
            .to_string();
        s.push_str(" No files were changed.");
        s
    })
}

/// Plan one operation; a refusal gets the tool's closing sentence. The ops of these tools go
/// through `ModelService.plain`, which keeps the planner's own sentence for "already".
pub(super) fn raw(p: &Project, op: &Op) -> Result<Plan, String> {
    p.plan(op)
        .map_err(|r| format!("{} No files were changed.", r.refused))
}

fn nochange(msg: String) -> String {
    format!("{msg} No files were changed.")
}

fn qn_in(p: &Project, owner: Eid, name: &str) -> String {
    match &p.el(owner).qualified_name {
        Some(o) => format!("{o}::{}", quote_name(name)),
        None => quote_name(name),
    }
}

fn end_of(e: Eid, p: &Project) -> Result<End, String> {
    Ok(End {
        id: Some(id(p, e)?),
        text: None,
    })
}

fn s<'a>(a: &'a Value, k: &str) -> Option<&'a str> {
    a.get(k).and_then(Value::as_str)
}

/// The project after a plan's edits (to find what a tool created).
pub(super) fn after(p: &Project, plan: &Plan) -> Option<Project> {
    let mut texts: HashMap<String, String> = HashMap::new();
    let mut uris: Vec<&str> = plan.edits.iter().map(|e| e.uri.as_str()).collect();
    uris.sort();
    uris.dedup();
    for u in uris {
        let base = p.current_text(u)?;
        let group: Vec<&TextEdit> = plan.edits.iter().filter(|e| e.uri == u).collect();
        texts.insert(u.to_string(), apply_edits(&base, &group).ok()?);
    }
    Some(p.with_texts(&texts))
}

fn state_action(ctx: &ToolContext, a: &Value) -> Handled {
    let p = ctx.project;
    let qn = s(a, "state").unwrap_or_default();
    let (t, sid) = locate(ctx, qn, "state")?;
    let op = s(a, "op").unwrap_or_default();
    let kind = s(a, "kind").unwrap_or_default();
    let action = s(a, "action");
    if op != "remove" && action.is_none_or(|x| x.trim().is_empty()) {
        return Err(format!("`op: \"{op}\"` needs `action`."));
    }
    if let Some(r) = inherited_refusal(p, &t, "given another entry, do or exit action") {
        return Err(r);
    }
    let text = action.unwrap_or_default().to_string();
    let o = match op {
        "remove" => Op::RemoveStateAction {
            id: sid,
            kind: kind.into(),
        },
        "add" => Op::AddStateAction {
            id: sid,
            kind: kind.into(),
            text,
        },
        _ => Op::SetStateAction {
            id: sid,
            kind: kind.into(),
            text,
        },
    };
    let plan = raw(p, &o)?;
    let mut extra = vec![
        ("state", json!(qn)),
        ("kind", json!(kind)),
        ("op", json!(op)),
    ];
    if let (Some(x), true) = (action, op != "remove") {
        extra.push(("action", json!(x)));
    }
    Ok((super::Out::Json(summary(ctx, &plan, extra)), Some(plan)))
}

const DEFINITION_KINDS: [&str; 10] = [
    "package",
    "part def",
    "port def",
    "attribute def",
    "item def",
    "action def",
    "state def",
    "requirement def",
    "verification def",
    "use case def",
];
const USAGE_KINDS: [&str; 9] = [
    "part",
    "port",
    "attribute",
    "item",
    "action",
    "state",
    "requirement",
    "verification",
    "use case",
];
const CONTROL_KINDS: [&str; 4] = ["fork", "join", "decide", "merge"];
const PORTION_KINDS: [&str; 2] = ["timeslice", "snapshot"];
const PORTION_OWNERS: [&str; 8] = [
    "occurrence",
    "occurrence def",
    "item",
    "item def",
    "part",
    "part def",
    "timeslice",
    "snapshot",
];
const REQUIREMENT_PART_KINDS: [&str; 3] =
    ["require constraint", "assume constraint", "frame concern"];

/// `allowedChildKinds` of `src/model-service/kinds.ts`.
pub(super) fn allowed_child_kinds(p: &Project, owner: Eid) -> Vec<String> {
    let o = p.el(owner);
    let k = o.kind.as_str();
    let all = || {
        DEFINITION_KINDS
            .iter()
            .chain(USAGE_KINDS.iter())
            .map(|x| x.to_string())
            .chain(std::iter::once("exhibit state".to_string()))
    };
    if k == "package" || k.ends_with(" package") {
        return all().filter(|x| x != "exhibit state").collect();
    }
    if !(o.is_definition || o.is_usage) {
        return Vec::new();
    }
    let strs = |xs: &[&str]| xs.iter().map(|x| x.to_string()).collect::<Vec<_>>();
    let portions = if PORTION_OWNERS.contains(&k) {
        strs(&PORTION_KINDS)
    } else {
        Vec::new()
    };
    let mut out = strs(&USAGE_KINDS);
    if k == "action" || k == "action def" {
        out.extend(strs(&CONTROL_KINDS));
        out.extend(strs(&["start", "done"]));
    } else if matches!(k, "state" | "state def" | "exhibit state") {
        out.extend(strs(&["start", "done"]));
    } else if k == "use case" || k == "use case def" {
        out.extend(strs(&["actor", "subject"]));
        out.extend(portions);
    } else {
        if k == "part" || k == "part def" {
            out.push("exhibit state".into());
        }
        if k == "requirement" || k == "requirement def" {
            out.extend(strs(&REQUIREMENT_PART_KINDS));
        }
        out.extend(portions);
    }
    out
}

/// `kindProblem` of `src/model-service/kinds.ts`.
pub(super) fn kind_problem(p: &Project, owner: Eid, kind: &str) -> Option<String> {
    if kind.trim().is_empty() {
        return Some("Choose what to add.".into());
    }
    let allowed = allowed_child_kinds(p, owner);
    let o = p.el(owner);
    if allowed.iter().any(|k| k == kind) {
        let has_subject = p.ws.members(owner).any(|m| p.el(m).kind == "subject");
        return (kind == "subject" && has_subject).then(|| {
            format!(
                "{} {} already has a subject; a use case has one.",
                o.kind,
                o.name.clone().unwrap_or_default()
            )
            .split_whitespace()
            .collect::<Vec<_>>()
            .join(" ")
        });
    }
    let where_ = match &o.name {
        Some(n) => format!("{} '{n}'", o.kind),
        None => o.kind.clone(),
    };
    Some(if allowed.is_empty() {
        format!("A {} cannot have members.", o.kind)
    } else {
        format!(
            "A {} cannot be added to {where_}. Allowed: {}.",
            if kind.chars().count() > 40 {
                "kind of element".to_string()
            } else {
                format!("'{kind}'")
            },
            allowed.join(", ")
        )
    })
}

fn add_case_member(ctx: &ToolContext, a: &Value) -> Handled {
    let p = ctx.project;
    let oq = s(a, "owner").unwrap_or_default();
    let (owner, oid) = locate(ctx, oq, "use case")?;
    let okind = p.el(owner.el).kind.clone();
    if okind != "use case" && okind != "use case def" {
        return Err(format!(
            "{oq} is a {okind}; an actor or subject goes into a use case or use case definition. No files were changed."
        ));
    }
    if owner.context.is_some() {
        if let Some(r) = inherited_reason(p, &owner, "extended") {
            return Err(r);
        }
    }
    let kind = s(a, "kind").unwrap_or_default();
    if kind != "actor" && kind != "subject" {
        return Err("`kind` must be actor or subject.".into());
    }
    let name = s(a, "name").unwrap_or_default();
    let ty = s(a, "type");
    if let Some(ty) = ty {
        let r = Resolver::new(&p.ws);
        let t =
            p.ws.with_qualified_name(ty)
                .first()
                .copied()
                .or_else(|| r.resolve(ty, owner.el));
        if let Some(t) = t {
            if !p.el(t).is_definition {
                return Err(format!(
                    "'{ty}' is a {}; the type of an {kind} must be a definition. No files were changed.",
                    p.el(t).kind
                ));
            }
        }
    }
    if let Some(r) = kind_problem(p, owner.el, kind) {
        return Err(nochange(r));
    }
    let type_end = match ty.map(str::trim).filter(|t| !t.is_empty()) {
        Some(t) => Some(end_of(resolve_type(p, t, owner.el).map_err(nochange)?, p)?),
        None => None,
    };
    let plan = raw(
        p,
        &Op::AddMember {
            owner: oid,
            kind: kind.into(),
            name: Some(name.into()),
            short_name: None,
            type_end,
            documentation: None,
        },
    )?;
    let created = json!({ "qualifiedName": qn_in(p, owner.el, name), "kind": kind, "name": name });
    Ok((
        super::Out::Json(summary(ctx, &plan, vec![("created", created)])),
        Some(plan),
    ))
}

struct Variant {
    name: String,
    ty: Option<String>,
}

fn variants_input(a: &Value) -> Vec<Variant> {
    a.get("variants")
        .and_then(Value::as_array)
        .map(|v| {
            v.iter()
                .map(|x| match x {
                    Value::String(n) => Variant {
                        name: n.clone(),
                        ty: None,
                    },
                    o => Variant {
                        name: s(o, "name").unwrap_or_default().to_string(),
                        ty: s(o, "type").filter(|t| !t.is_empty()).map(String::from),
                    },
                })
                .collect()
        })
        .unwrap_or_default()
}

fn optional_end(p: &Project, ty: Option<&str>, from: Eid) -> Result<Option<End>, String> {
    match ty.map(str::trim).filter(|t| !t.is_empty()) {
        Some(t) => Ok(Some(end_of(
            resolve_type(p, t, from).map_err(nochange)?,
            p,
        )?)),
        None => Ok(None),
    }
}

fn create_variation(ctx: &ToolContext, a: &Value) -> Handled {
    let p = ctx.project;
    let variants = variants_input(a);
    if let Some(el) = s(a, "element") {
        let (_, eid) = locate(ctx, el, "element")?;
        if let Some(on) = a.get("asVariation").and_then(Value::as_bool) {
            let plan = raw(p, &Op::SetVariation { id: eid, on })?;
            let out = summary(
                ctx,
                &plan,
                vec![("qualifiedName", json!(el)), ("variation", json!(on))],
            );
            return Ok((super::Out::Json(out), Some(plan)));
        }
        if a.get("asVariant") == Some(&Value::Bool(true)) {
            let plan = raw(p, &Op::MarkVariant { id: eid })?;
            let out = summary(
                ctx,
                &plan,
                vec![("qualifiedName", json!(el)), ("variant", json!(true))],
            );
            return Ok((super::Out::Json(out), Some(plan)));
        }
        return Err(
            "With `element`, give `asVariation` (true or false) or `asVariant: true`.".into(),
        );
    }
    if let Some(vq) = s(a, "variation") {
        if variants.is_empty() {
            return Err("Give `variants` to add to the variation.".into());
        }
        locate(ctx, vq, "variation")?;
        let mut steps: Vec<Step> = Vec::new();
        for v in &variants {
            let (name, ty) = (v.name.clone(), v.ty.clone());
            let vq = vq.to_string();
            steps.push(Box::new(move |proj: &Project| {
                let t = service::locate(proj, &vq)
                    .ok_or_else(|| format!("No variation with qualified name \"{vq}\"."))?;
                let type_end = optional_end(proj, ty.as_deref(), t.el)?;
                Ok(Some(Op::AddVariant {
                    variation: id(proj, t.el)?,
                    name: name.clone(),
                    type_end,
                }))
            }));
        }
        let mut plan = compose(p, &steps)?.ok_or("Nothing to change.")?;
        let t = service::locate(p, vq).ok_or("The variation is gone.")?;
        plan.description = format!(
            "Add variant {} to {}",
            variants.last().map(|v| v.name.as_str()).unwrap_or(""),
            p.describe(t.el)
        );
        let added: Vec<&str> = variants.iter().map(|v| v.name.as_str()).collect();
        let out = summary(
            ctx,
            &plan,
            vec![("qualifiedName", json!(vq)), ("added", json!(added))],
        );
        return Ok((super::Out::Json(out), Some(plan)));
    }
    let (Some(oq), Some(name)) = (s(a, "owner"), s(a, "name")) else {
        return Err("Give `owner` and `name` to create a variation, `variation` and `variants` to add variants, or `element` with `asVariation` or `asVariant`.".into());
    };
    let (owner, oid) = locate(ctx, oq, "owner element")?;
    if owner.context.is_some() {
        if let Some(r) = inherited_reason(p, &owner, "extended") {
            return Err(r);
        }
    }
    let kind = s(a, "kind").unwrap_or("part");
    let type_end = optional_end(p, s(a, "type"), owner.el)?;
    let mut vargs = Vec::new();
    for v in &variants {
        vargs.push(crate::edit::VariantArg {
            name: v.name.clone(),
            type_end: optional_end(p, v.ty.as_deref(), owner.el)?,
        });
    }
    let definition = a.get("definition") == Some(&Value::Bool(true));
    let plan = raw(
        p,
        &Op::CreateVariation {
            owner: oid,
            kind: kind.into(),
            definition: definition.then_some(true),
            name: name.into(),
            type_end,
            variants: vargs,
        },
    )?;
    let qn = qn_in(p, owner.el, name);
    let names: Vec<&str> = variants.iter().map(|v| v.name.as_str()).collect();
    let created = json!({
        "qualifiedName": match &p.el(owner.el).qualified_name { Some(_) => qn, None => name.to_string() },
        "kind": format!("variation {kind}{}", if definition { " def" } else { "" }),
        "name": name,
        "variants": names,
    });
    Ok((
        super::Out::Json(summary(ctx, &plan, vec![("created", created)])),
        Some(plan),
    ))
}

/// `findVariationPoint` of `src/model/variability.ts`.
fn find_variation_point(p: &Project, usage: Eid, name: &str) -> Option<Eid> {
    let hit = |m: Eid| p.el(m).name.as_deref() == Some(name) && !variants_of(p, m).is_empty();
    let r = Resolver::new(&p.ws);
    if let Some(i) = r
        .inherited_members(usage)
        .into_iter()
        .map(|i| i.member)
        .find(|&m| hit(m))
    {
        return Some(i);
    }
    let mut seen: HashSet<Eid> = HashSet::from([usage]);
    let mut level = r.supertypes_of(usage);
    let mut depth = 0;
    while !level.is_empty() && depth < 32 {
        let mut next = Vec::new();
        for sup in level {
            if !seen.insert(sup) {
                continue;
            }
            if let Some(m) = p.ws.members(sup).find(|&m| hit(m)) {
                return Some(m);
            }
            next.extend(r.supertypes_of(sup));
        }
        level = next;
        depth += 1;
    }
    None
}

fn set_variant(ctx: &ToolContext, a: &Value) -> Handled {
    let p = ctx.project;
    let uq = s(a, "usage").unwrap_or_default();
    let (usage, uid) = locate(ctx, uq, "usage")?;
    let point_name = s(a, "point").unwrap_or_default();
    let last = point_name.rsplit("::").next().unwrap_or(point_name);
    let Some(point) = find_variation_point(p, usage.el, last) else {
        return Err(format!(
            "{uq} does not inherit a variation point '{point_name}'. No files were changed."
        ));
    };
    let choices = variants_of(p, point);
    let mut variant = None;
    if let Some(v) = s(a, "variant") {
        variant = choices
            .iter()
            .copied()
            .find(|&c| variant_name(p, c).as_deref() == Some(v));
        if variant.is_none() {
            let names: Vec<String> = choices.iter().filter_map(|&c| variant_name(p, c)).collect();
            return Err(format!(
                "'{v}' is not a variant of {point_name}. Its variants: {}. No files were changed.",
                if names.is_empty() {
                    "none".to_string()
                } else {
                    names.join(", ")
                }
            ));
        }
    }
    let plan = raw(
        p,
        &Op::SetVariant {
            usage: uid,
            point: id(p, point)?,
            variant: variant.map(|v| id(p, v)).transpose()?,
        },
    )?;
    let mut extra = vec![("qualifiedName", json!(uq)), ("point", json!(point_name))];
    match variant {
        Some(v) => extra.push(("variant", json!(variant_name(p, v)))),
        None => extra.push(("cleared", json!(true))),
    }
    Ok((super::Out::Json(summary(ctx, &plan, extra)), Some(plan)))
}

fn requirement_part(ctx: &ToolContext, a: &Value) -> Handled {
    let p = ctx.project;
    let op = s(a, "op").unwrap_or_default();
    if op == "remove" {
        let Some(el) = s(a, "element") else {
            return Err("`remove` needs `element`.".into());
        };
        let (t, tid) = locate(ctx, el, "requirement part")?;
        let kind = p.el(t.el).kind.clone();
        if requirement_part_kind(&kind).is_none() {
            return Err(format!("{el} is a {kind}, not a require or assume constraint, stakeholder or framed concern. Use sysml_delete_element for other elements. No files were changed."));
        }
        if let Some(r) = inherited_reason(p, &t, "deleted") {
            return Err(r);
        }
        let plan = raw(p, &Op::Delete { id: tid })?;
        let out = summary(ctx, &plan, vec![("removed", json!(el))]);
        return Ok((super::Out::Json(out), Some(plan)));
    }
    let (Some(rq), Some(part)) = (s(a, "requirement"), s(a, "part")) else {
        return Err("`add` needs `requirement` and `part`.".into());
    };
    let (owner, oid) = locate(ctx, rq, "requirement")?;
    if owner.context.is_some() {
        if let Some(r) = inherited_reason(p, &owner, "extended") {
            return Err(r);
        }
    }
    let name = s(a, "name").map(String::from);
    let before: Vec<Option<String>> =
        p.ws.members(owner.el)
            .map(|m| p.el(m).name.clone())
            .collect();
    let plan = match part {
        "require" | "assume" => raw(
            p,
            &Op::AddRequirementConstraint {
                id: oid,
                which: part.into(),
                name,
                expression: s(a, "expression").map(String::from),
            },
        )?,
        "stakeholder" => {
            let Some(pu) = s(a, "partUsage") else {
                return Err("A stakeholder needs `partUsage`, the qualified name of an existing part usage.".into());
            };
            let (_, uid) = locate(ctx, pu, "part usage")?;
            raw(
                p,
                &Op::AddStakeholder {
                    id: oid,
                    part_usage: uid,
                    name,
                },
            )?
        }
        "concern" => {
            let concern = match s(a, "concernDefinition") {
                Some(c) => Some(locate(ctx, c, "concern definition")?.1),
                None => None,
            };
            raw(
                p,
                &Op::AddFramedConcern {
                    id: oid,
                    name,
                    concern,
                },
            )?
        }
        _ => return Err("`part` must be require, assume, stakeholder or concern.".into()),
    };
    let okind = p.el(owner.el).kind.clone();
    let made = after(p, &plan).and_then(|p2| {
        let o = p2
            .ws
            .with_qualified_name(rq)
            .into_iter()
            .find(|&e| p2.el(e).kind == okind)?;
        let m = p2.ws.members(o).find(|&m| {
            let e = p2.el(m);
            e.name.is_some()
                && !before.contains(&e.name)
                && requirement_part_kind(&e.kind).is_some()
        })?;
        let e = p2.el(m);
        Some((e.qualified_name.clone(), e.name.clone()))
    });
    let (mqn, mname) = made.unwrap_or((None, None));
    let created = json!({ "qualifiedName": mqn, "part": part, "name": mname });
    Ok((
        super::Out::Json(summary(ctx, &plan, vec![("created", created)])),
        Some(plan),
    ))
}

// ---- set_expression ---------------------------------------------------------------------

fn sha1_hex(data: &[u8]) -> String {
    let mut h: [u32; 5] = [0x67452301, 0xEFCDAB89, 0x98BADCFE, 0x10325476, 0xC3D2E1F0];
    let mut msg = data.to_vec();
    msg.push(0x80);
    while msg.len() % 64 != 56 {
        msg.push(0);
    }
    msg.extend(((data.len() as u64) * 8).to_be_bytes());
    for chunk in msg.chunks(64) {
        let mut w = [0u32; 80];
        for i in 0..16 {
            w[i] = u32::from_be_bytes([
                chunk[4 * i],
                chunk[4 * i + 1],
                chunk[4 * i + 2],
                chunk[4 * i + 3],
            ]);
        }
        for i in 16..80 {
            w[i] = (w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16]).rotate_left(1);
        }
        let [mut a, mut b, mut c, mut d, mut e] = h;
        for (i, wi) in w.iter().enumerate() {
            let (f, k) = match i {
                0..=19 => ((b & c) | (!b & d), 0x5A827999),
                20..=39 => (b ^ c ^ d, 0x6ED9EBA1),
                40..=59 => ((b & c) | (b & d) | (c & d), 0x8F1BBCDC),
                _ => (b ^ c ^ d, 0xCA62C1D6u32),
            };
            let t = a
                .rotate_left(5)
                .wrapping_add(f)
                .wrapping_add(e)
                .wrapping_add(k)
                .wrapping_add(*wi);
            e = d;
            d = c;
            c = b.rotate_left(30);
            b = a;
            a = t;
        }
        for (x, y) in h.iter_mut().zip([a, b, c, d, e]) {
            *x = x.wrapping_add(y);
        }
    }
    h.iter().map(|x| format!("{x:08x}")).collect()
}

/// `statementFingerprint` of `src/diagram/resolve.ts`.
fn fingerprint(p: &Project, e: Eid, ordinal: usize) -> String {
    let el = p.el(e);
    let text = p
        .doc_by_uri(p.ws.uri(e.doc))
        .map(|d| {
            d.text
                .get(el.span.start..el.span.end)
                .unwrap_or("")
                .to_string()
        })
        .unwrap_or_default();
    let norm = text.split_whitespace().collect::<Vec<_>>().join(" ");
    sha1_hex(format!("{norm}\0{ordinal}").as_bytes())[..12].to_string()
}

fn set_expression(ctx: &ToolContext, a: &Value) -> Handled {
    let p = ctx.project;
    let Some(text) = s(a, "text") else {
        return Err("Give `text`.".into());
    };
    let mut target: Option<(Target, String)> = None;
    if let Some(el) = s(a, "element").filter(|e| !e.is_empty()) {
        target = Some(locate(ctx, el, "element")?);
    }
    if target.is_none() {
        if let Some(st) = a.get("statement").filter(|v| v.is_object()) {
            let ends: Vec<String> = st["ends"]
                .as_array()
                .map(|v| {
                    v.iter()
                        .filter_map(|x| x.as_str().map(String::from))
                        .collect()
                })
                .unwrap_or_default();
            let index = st.get("index").and_then(Value::as_u64).map(|i| i as usize);
            let found = locate_statement(
                p,
                s(st, "owner").unwrap_or_default(),
                s(st, "kind").unwrap_or_default(),
                &ends,
                index.unwrap_or(0),
            );
            if let Some(e) = found {
                if let Some(fp) = s(st, "fingerprint") {
                    if fp != fingerprint(p, e, index.unwrap_or(0)) {
                        return Err("That statement is no longer the one that was read (the model changed since the locator was listed). Read the diagram again with sysml_read_diagram and use the new locator and fingerprint. Nothing was changed.".into());
                    }
                }
                target = Some((
                    Target {
                        el: e,
                        context: None,
                    },
                    id(p, e)?,
                ));
            }
        }
    }
    let Some((t, tid)) = target else {
        return Err(
            "Give `element` (qualified name) or `statement` (locator) of an existing element."
                .into(),
        );
    };
    if let Some(r) = inherited_reason(p, &t, "changed") {
        return Err(r);
    }
    let plan = planned(
        p,
        &Op::SetExpression {
            id: tid,
            expression: text.into(),
        },
    )?;
    let out = summary(ctx, &plan, vec![("expression", json!(text.trim()))]);
    Ok((super::Out::Json(out), Some(plan)))
}
