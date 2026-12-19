//! The structural write tools: create, set properties, relationships, transitions, repair,
//! redefine and duplicate. Ports of `src/agent-tools/edit-tools.ts` and `duplicate-tool.ts`, with
//! the service operations they call (`src/model-service/service.ts`) planned by the edit planner.
//! The `diagram` option places the new element on a diagram, which needs the editor; it is
//! accepted and ignored here (nothing is drawn, the result carries no `diagram` note).
//! The DoDAF allocation-direction warning of `sysml_create_relationship` is not produced (it
//! needs the DoDAF metadata library).

use super::service::{
    compose, id_of, inherited_refusal, locate, locate_edit, planned, ref_id, resolve_type,
    statement_arg, summary, Step, Target,
};
use super::{Handled, Out, ToolContext};
use crate::edit::{End, MetadataSpec, MetadataValue, Op, Plan, Project};
use crate::model::names::{quote_name, split_qualified};
use crate::resolve::Resolver;
use crate::workspace::Eid;
use serde_json::{json, Map, Value};
use std::cell::Cell;

const NO_FILES: &str = " No files were changed.";

pub(super) fn call(ctx: &ToolContext, name: &str, a: &Value) -> Handled {
    if !ctx.trusted {
        return Err("This workspace is not trusted, so model edits are disabled. Ask the user to trust the workspace (Workspace Trust) to allow them. Reading with sysml_get_element and sysml_get_element_tree still works.".into());
    }
    match name {
        "sysml_create_element" => create_element(ctx, a),
        "sysml_set_element_properties" => set_properties(ctx, a),
        "sysml_create_relationship" => create_relationship(ctx, a),
        "sysml_set_transition" => set_transition(ctx, a),
        "sysml_repair_element" => repair_element(ctx, a),
        "sysml_redefine_feature" => redefine_feature(ctx, a),
        "sysml_duplicate_element" => duplicate_element(ctx, a),
        _ => Err(format!("Unknown tool \"{name}\".")),
    }
}

fn done(ctx: &ToolContext, plan: Plan, extra: Vec<(&str, Value)>) -> Handled {
    Ok((Out::Json(summary(ctx, &plan, extra)), Some(plan)))
}

fn s<'a>(a: &'a Value, k: &str) -> Option<&'a str> {
    a.get(k).and_then(Value::as_str)
}

fn nonempty<'a>(a: &'a Value, k: &str) -> Option<&'a str> {
    s(a, k).filter(|x| !x.is_empty())
}

fn elname(p: &Project, e: Eid) -> String {
    let el = p.el(e);
    el.name.clone().unwrap_or_else(|| el.kind.clone())
}

fn refuse_inherited(p: &Project, t: &Target, what: &str) -> Result<(), String> {
    match inherited_refusal(p, t, what) {
        Some(r) if t.context.is_some() => Err(r),
        _ => Ok(()),
    }
}

/// `fail(reason)` of the service reaches the agent as the reason and the closing sentence.
fn fail<T>(reason: impl Into<String>) -> Result<T, String> {
    Err(format!("{}{NO_FILES}", reason.into()))
}

fn end_el(p: &Project, e: Eid) -> Result<End, String> {
    Ok(End {
        id: Some(ref_id(p, e)?),
        text: None,
    })
}

fn end_text(t: &str) -> End {
    End {
        id: None,
        text: Some(t.to_string()),
    }
}

// ------------------------------------------------------------------ inputs

/// `valueInput`: a string, number, boolean or `{ raw }`; absent or null is no value.
fn value_input(a: &Value, k: &str) -> Result<Option<Value>, String> {
    match a.get(k) {
        None | Some(Value::Null) => Ok(None),
        Some(v @ (Value::String(_) | Value::Number(_) | Value::Bool(_))) => Ok(Some(v.clone())),
        Some(v) if v.get("raw").is_some_and(Value::is_string) => Ok(Some(json!({"raw": v["raw"]}))),
        _ => Err("`value` must be a string, number, boolean or { raw: \"source text\" }.".into()),
    }
}

/// `metadataInput`: the list of `{ name, hash?, values? }`.
fn metadata_input(a: &Value, k: &str) -> Result<Vec<MetadataSpec>, String> {
    let Some(v) = a.get(k) else {
        return Ok(Vec::new());
    };
    let Some(list) = v.as_array() else {
        return Err("`metadata` must be a list of { name, hash?, values? }.".into());
    };
    let mut out = Vec::new();
    for m in list {
        let Some(name) = m
            .get("name")
            .and_then(Value::as_str)
            .filter(|n| !n.is_empty())
        else {
            return Err("Each metadata entry needs a `name`.".into());
        };
        let mut o = Map::new();
        o.insert("name".into(), json!(name));
        if m.get("hash") == Some(&Value::Bool(true)) {
            o.insert("hash".into(), json!(true));
        }
        if let Some(vals) = m.get("values").filter(|v| v.is_object()) {
            o.insert("values".into(), vals.clone());
        }
        out.push(serde_json::from_value(Value::Object(o)).map_err(|e| e.to_string())?);
    }
    Ok(out)
}

// ------------------------------------------------------------------ kinds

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
const PSEUDO_KINDS: [&str; 2] = ["start", "done"];
const REQUIREMENT_PART_KINDS: [&str; 3] =
    ["require constraint", "assume constraint", "frame concern"];
const CASE_MEMBER_KINDS: [&str; 2] = ["actor", "subject"];
const EXHIBIT_KIND: &str = "exhibit state";
const PORTION_OWNERS: [&str; 9] = [
    "occurrence",
    "occurrence def",
    "item",
    "item def",
    "part",
    "part def",
    "timeslice",
    "snapshot",
    "snapshot",
];

fn all_kinds() -> Vec<&'static str> {
    let mut v: Vec<&str> = DEFINITION_KINDS.to_vec();
    v.extend(USAGE_KINDS);
    v.push(EXHIBIT_KIND);
    v
}

/// `allowedChildKinds` of `src/model-service/kinds.ts`.
fn allowed_child_kinds(p: &Project, owner: Eid) -> Vec<&'static str> {
    let o = p.el(owner);
    let k = o.kind.as_str();
    if k == "package" || k.ends_with(" package") {
        return all_kinds()
            .into_iter()
            .filter(|x| *x != EXHIBIT_KIND)
            .collect();
    }
    if !(o.is_definition || o.is_usage) {
        return Vec::new();
    }
    let portions: Vec<&str> = if PORTION_OWNERS.contains(&k) {
        PORTION_KINDS.to_vec()
    } else {
        Vec::new()
    };
    let mut v: Vec<&str> = USAGE_KINDS.to_vec();
    if k == "action" || k == "action def" {
        v.extend(CONTROL_KINDS);
        v.extend(PSEUDO_KINDS);
    } else if matches!(k, "state" | "state def" | "exhibit state") {
        v.extend(PSEUDO_KINDS);
    } else if k == "use case" || k == "use case def" {
        v.extend(CASE_MEMBER_KINDS);
        v.extend(portions);
    } else {
        if k == "part" || k == "part def" {
            v.push(EXHIBIT_KIND);
        }
        if k == "requirement" || k == "requirement def" {
            v.extend(REQUIREMENT_PART_KINDS);
            v.push("subject");
        }
        v.extend(portions);
    }
    v
}

/// `kindProblem`: why `kind` cannot be added to `owner`.
fn kind_problem(p: &Project, owner: Eid, kind: &str) -> Option<String> {
    let allowed = allowed_child_kinds(p, owner);
    let o = p.el(owner);
    if allowed.contains(&kind) {
        return if kind == "subject" {
            super::behavior_tools::subject_problem(p, owner)
        } else {
            None
        };
    }
    let place = format!(
        "{}{}",
        o.kind,
        o.name
            .as_ref()
            .map(|n| format!(" '{n}'"))
            .unwrap_or_default()
    );
    Some(if allowed.is_empty() {
        format!("A {} cannot have members.", o.kind)
    } else {
        let what = if kind.chars().count() > 40 {
            "kind of element".to_string()
        } else {
            format!("'{kind}'")
        };
        format!(
            "A {what} cannot be added to {place}. Allowed: {}.",
            allowed.join(", ")
        )
    })
}

fn keyword_warning(name: &str) -> Option<String> {
    crate::syntax_kind::KEYWORDS.iter().any(|k| k.0 == name).then(|| format!("\"{name}\" is a SysML keyword, so it is written quoted as '{name}' in the .sysml source; consider a different name."))
}

// ------------------------------------------------------------------ sysml_create_element

fn create_element(ctx: &ToolContext, a: &Value) -> Handled {
    let p = ctx.project;
    let kind = s(a, "kind").unwrap_or_default();
    let pseudo = kind == "start" || kind == "done";
    if !pseudo && nonempty(a, "name").is_none() {
        return Err("`name` is required for every kind except start and done.".into());
    }
    let owner = locate_edit(ctx, s(a, "owner").unwrap_or_default(), "owner element")?;
    refuse_inherited(p, &owner, "extended")?;
    let name = if pseudo { None } else { nonempty(a, "name") };
    metadata_input(a, "metadata")?;
    let value = value_input(a, "value")?;
    if value.is_some() && kind != "attribute" {
        return Err(format!("`value` applies to attribute usages (kind attribute), not to {kind}. To set a standard's id, create `attribute id = \"...\"` inside it: kind \"attribute\", name \"id\", owner the standard's item def (qualified name), value the text without quotes."));
    }
    let is_ref = a.get("ref") == Some(&Value::Bool(true));
    if is_ref && !USAGE_KINDS.contains(&kind) {
        return Err("`ref` applies to usage kinds only (part, port, attribute, item, ...).".into());
    }
    if let Some(problem) = kind_problem(p, owner.el, kind) {
        return fail(problem);
    }
    let owner_id = id_of(p, owner.el)?;
    let target = nonempty(a, "target");
    let plan = if pseudo {
        let into = match (kind, target) {
            ("start", Some(t)) => match p
                .ws
                .members(owner.el)
                .find(|m| p.el(*m).name.as_deref() == Some(t))
            {
                Some(m) => Some(id_of(p, m)?),
                None => {
                    return fail(format!(
                        "{} has no member named '{t}' for the start to lead into.",
                        elname(p, owner.el)
                    ))
                }
            },
            _ => None,
        };
        planned(
            p,
            &Op::AddPseudoNode {
                owner: owner_id,
                kind: kind.to_string(),
                target: into,
            },
        )?
    } else {
        let type_id = match nonempty(a, "type") {
            Some(t) => {
                let e = resolve_type(p, t.trim(), owner.el).or_else(fail)?;
                Some(ref_id(p, e)?)
            }
            None => None,
        };
        let op: Op = serde_json::from_value(json!({
            "op": "addElement",
            "owner": owner_id,
            "kind": kind,
            "name": name,
            "shortName": nonempty(a, "shortName"),
            "typeId": type_id,
            "multiplicity": nonempty(a, "multiplicity"),
            "direction": s(a, "direction").filter(|d| matches!(*d, "in" | "out" | "inout")),
            "ref": is_ref,
            "documentation": nonempty(a, "documentation"),
            "metadata": metadata_json(a),
            "value": value,
        }))
        .map_err(|e| e.to_string())?;
        planned(p, &op)?
    };
    let owner_qn = p.el(owner.el).qualified_name.clone();
    let mut created = Map::new();
    created.insert(
        "qualifiedName".into(),
        match (&owner_qn, name) {
            (Some(o), Some(n)) => json!(format!("{o}::{}", quote_name(n))),
            _ => Value::Null,
        },
    );
    created.insert("kind".into(), json!(kind));
    if let Some(n) = name {
        created.insert("name".into(), json!(n));
    }
    let mut extra = vec![("created", Value::Object(created))];
    if let Some(w) = name.and_then(keyword_warning) {
        extra.push(("warning", json!(w)));
    }

    done(ctx, plan, extra)
}

/// The validated `metadata` input as the JSON the planner reads.
fn metadata_json(a: &Value) -> Value {
    let list: Vec<Value> = a
        .get("metadata")
        .and_then(Value::as_array)
        .map(|l| {
            l.iter()
                .map(|m| {
                    let mut o = Map::new();
                    o.insert("name".into(), m["name"].clone());
                    if m.get("hash") == Some(&Value::Bool(true)) {
                        o.insert("hash".into(), json!(true));
                    }
                    if let Some(v) = m.get("values").filter(|v| v.is_object()) {
                        o.insert("values".into(), v.clone());
                    }
                    Value::Object(o)
                })
                .collect()
        })
        .unwrap_or_default();
    Value::Array(list)
}

// ------------------------------------------------------------------ sysml_set_element_properties

fn set_properties(ctx: &ToolContext, a: &Value) -> Handled {
    let p = ctx.project;
    let t = locate_edit(ctx, s(a, "element").unwrap_or_default(), "element")?;
    let name = s(a, "name");
    let ty = s(a, "type");
    let what = if name.is_some() {
        "renamed"
    } else if ty.is_some() {
        "retyped"
    } else {
        "changed"
    };
    // Gather the input first, as the handler does before it calls the service.
    let short_name = s(a, "shortName");
    let multiplicity = s(a, "multiplicity");
    let direction = match s(a, "direction") {
        Some(d @ ("in" | "out" | "inout")) => Some(Some(d)),
        Some("") => Some(None),
        _ => None,
    };
    let documentation = s(a, "documentation");
    let value: Option<Option<Value>> = match a.get("value") {
        None | Some(Value::Null) => None,
        Some(Value::String(x)) if x.is_empty() => Some(None),
        Some(_) => Some(value_input(a, "value")?),
    };
    let add_meta = metadata_input(a, "addMetadata")?;
    let remove_meta: Vec<String> = a
        .get("removeMetadata")
        .and_then(Value::as_array)
        .map(|l| {
            l.iter()
                .map(|x| {
                    x.as_str()
                        .map(String::from)
                        .unwrap_or_else(|| x.to_string())
                })
                .collect()
        })
        .unwrap_or_default();
    if name.is_none()
        && short_name.is_none()
        && ty.is_none()
        && multiplicity.is_none()
        && direction.is_none()
        && documentation.is_none()
        && value.is_none()
        && add_meta.is_empty()
        && remove_meta.is_empty()
    {
        return Err("Give at least one property to change: name, shortName, type, multiplicity, direction, documentation, value, addMetadata or removeMetadata.".into());
    }
    refuse_inherited(p, &t, what)?;
    let el0 = p.el(t.el);
    let qn0 = el0
        .qualified_name
        .clone()
        .ok_or_else(|| "That element cannot be edited.".to_string())?;
    let renamed = name.is_some_and(|n| Some(n) != el0.name.as_deref());
    let qn = match (renamed, name) {
        (true, Some(n)) => {
            let segs = split_qualified(&qn0);
            let mut parts: Vec<String> = segs[..segs.len() - 1]
                .iter()
                .map(|x| quote_name(x))
                .collect();
            parts.push(quote_name(n));
            parts.join("::")
        }
        _ => qn0.clone(),
    };
    let refs_updated = Cell::new(0usize);
    let unjudged = Cell::new(0usize);
    let find = |proj: &Project, qn: &str| -> Result<(Eid, String), String> {
        let t = locate(proj, qn)
            .ok_or_else(|| format!("The element {qn} no longer exists.{NO_FILES}"))?;
        Ok((t.el, id_of(proj, t.el)?))
    };
    let mut steps: Vec<Step> = Vec::new();
    if let (true, Some(n)) = (renamed, name) {
        let (qn0, n) = (qn0.clone(), n.to_string());
        let (ru, uj) = (&refs_updated, &unjudged);
        steps.push(Box::new(move |proj| {
            let (_, id) = find(proj, &qn0)?;
            let op = Op::Rename {
                id,
                new_name: n.clone(),
            };
            if let Ok(plan) = proj.plan(&op) {
                ru.set(plan.edits.len().saturating_sub(1));
                uj.set(plan.unjudged);
            }
            Ok(Some(op))
        }));
    }
    if let Some(ty) = ty {
        let qn = qn.clone();
        let ty = ty.to_string();
        steps.push(Box::new(move |proj| {
            let (e, id) = find(proj, &qn)?;
            let el = proj.el(e);
            if ty.trim().is_empty() {
                return Ok((!el.types.is_empty()).then_some(Op::SetType {
                    id,
                    type_text: None,
                    type_id: None,
                    conjugated: None,
                }));
            }
            let found = resolve_type(proj, ty.trim(), e).or_else(fail)?;
            let same = el.type_names.len() == 1
                && Resolver::new(&proj.ws).resolve(&el.type_names[0], e) == Some(found);
            Ok((!same).then(|| Op::SetType {
                id,
                type_text: None,
                type_id: ref_id(proj, found).ok(),
                conjugated: None,
            }))
        }));
    }
    if let Some(m) = multiplicity {
        let qn = qn.clone();
        let m = (!m.trim().is_empty()).then(|| m.to_string());
        steps.push(Box::new(move |proj| {
            let (e, id) = find(proj, &qn)?;
            let norm = m.as_ref().map(|m| {
                let t = m.trim();
                let t = t.strip_prefix('[').unwrap_or(t);
                let t = t.strip_suffix(']').unwrap_or(t);
                format!("[{}]", t.split_whitespace().collect::<String>())
            });
            Ok(
                (norm != proj.el(e).multiplicity).then(|| Op::SetMultiplicity {
                    id,
                    multiplicity: m.clone(),
                }),
            )
        }));
    }
    if let Some(d) = direction {
        let qn = qn.clone();
        steps.push(Box::new(move |proj| {
            let (e, id) = find(proj, &qn)?;
            let cur = proj.el(e).direction.map(|x| x.as_str());
            Ok((d != cur).then(|| Op::SetDirection {
                id,
                direction: d.map(String::from),
            }))
        }));
    }
    if let Some(sn) = short_name {
        let qn = qn.clone();
        let sn = (!sn.is_empty()).then(|| sn.to_string());
        steps.push(Box::new(move |proj| {
            let (e, id) = find(proj, &qn)?;
            Ok((sn != proj.el(e).short_name).then(|| Op::SetShortName {
                id,
                short_name: sn.clone(),
            }))
        }));
    }
    if let Some(v) = value {
        let qn = qn.clone();
        steps.push(Box::new(move |proj| {
            let (_, id) = find(proj, &qn)?;
            let value = v
                .as_ref()
                .map(|v| serde_json::from_value::<MetadataValue>(v.clone()))
                .transpose()
                .map_err(|e| e.to_string())?;
            Ok(Some(Op::SetValue { id, value }))
        }));
    }
    if let Some(d) = documentation {
        let qn = qn.clone();
        let d = (!d.is_empty()).then(|| d.to_string());
        steps.push(Box::new(move |proj| {
            let (e, id) = find(proj, &qn)?;
            let el = proj.el(e);
            let doc = proj.doc_of(e);
            let cur = doc
                .and_then(|dc| crate::model_api::documentation(&dc.tree, &dc.text, e.el as usize));
            let body_start = el.body_span.map(|b| b.start);
            let has_doc = body_start.is_some_and(|bs| {
                proj.ws
                    .members(e)
                    .any(|m| proj.el(m).kind == "doc" && proj.el(m).span.start >= bs)
            });
            if d.as_deref().is_some_and(|x| x.trim().is_empty()) && !has_doc {
                return Ok(None);
            }
            Ok(
                (d.clone().unwrap_or_default() != cur.unwrap_or_default()).then(|| {
                    Op::SetDocumentation {
                        id,
                        documentation: d.clone(),
                    }
                }),
            )
        }));
    }
    if !remove_meta.is_empty() {
        let qn = qn.clone();
        let names = remove_meta.clone();
        steps.push(Box::new(move |proj| {
            let (_, id) = find(proj, &qn)?;
            Ok(Some(Op::RemoveMetadata {
                id,
                names: names.clone(),
            }))
        }));
    }
    if !add_meta.is_empty() {
        let qn = qn.clone();
        let specs = add_meta.clone();
        steps.push(Box::new(move |proj| {
            let (_, id) = find(proj, &qn)?;
            Ok(Some(Op::AddMetadata {
                id,
                specs: specs.clone(),
            }))
        }));
    }
    let Some(mut plan) = compose(p, &steps)? else {
        // A no-op is not an error: the element already has these values.
        return Ok((
            Out::Json(json!({
                "description": "No change.",
                "filesChanged": [],
                "qualifiedName": qn,
                "note": "Info: the element already has these values, so nothing was changed.",
            })),
            None,
        ));
    };
    if renamed {
        // The service plans every property on the element as it was before the rename.
        let mut parts = plan.description.split("; ").map(String::from);
        let first = parts.next().unwrap_or_default();
        let rest: Vec<String> = parts.map(|d| d.replace(&qn, &qn0)).collect();
        plan.description = std::iter::once(first)
            .chain(rest)
            .collect::<Vec<_>>()
            .join("; ");
    }
    let mut extra = vec![("qualifiedName", json!(qn))];
    if name.is_some() {
        extra.push(("referencesUpdated", json!(refs_updated.get())));
        extra.push(("couldNotJudge", json!(unjudged.get())));
    }
    done(ctx, plan, extra)
}

// ------------------------------------------------------------------ statements and ends

/// `relationshipEnd`: names relative to the owner first, then the name as given.
fn relationship_end(
    ctx: &ToolContext,
    qn: &str,
    what: &str,
    owner: Option<Eid>,
) -> Result<Target, String> {
    let p = ctx.project;
    if let Some(oqn) = owner.and_then(|o| p.el(o).qualified_name.clone()) {
        if let Some(rel) = locate(p, &format!("{oqn}::{}", qn.replace('.', "::"))) {
            if p.ws.with_qualified_name(qn).is_empty() {
                return Ok(rel);
            }
        }
    }
    locate_edit(ctx, qn, what)
}

/// The names of a dotted path (`operating.'high speed'`); empty when it is not a plain path.
fn dotted_path(text: &str) -> Vec<String> {
    let c: Vec<char> = text.chars().collect();
    let mut names = Vec::new();
    let mut i = 0;
    let skip = |i: &mut usize| {
        while *i < c.len() && c[*i].is_whitespace() {
            *i += 1;
        }
    };
    loop {
        skip(&mut i);
        if i >= c.len() {
            return Vec::new();
        }
        if c[i] == '\'' {
            let start = i + 1;
            i += 1;
            while i < c.len() && c[i] != '\'' {
                i += 1;
            }
            if i >= c.len() {
                return Vec::new();
            }
            names.push(c[start..i].iter().collect::<String>());
            i += 1;
        } else {
            let start = i;
            while i < c.len() && (c[i].is_alphanumeric() || c[i] == '_') {
                i += 1;
            }
            if i == start {
                return Vec::new();
            }
            names.push(c[start..i].iter().collect::<String>());
        }
        skip(&mut i);
        if i >= c.len() {
            return names;
        }
        if c[i] != '.' {
            return Vec::new();
        }
        i += 1;
    }
}

/// A connector end reached through inheritance, written as a chain from the owner.
fn path_from(p: &Project, owner: Eid, t: &Target) -> String {
    let mut names: Vec<String> = Vec::new();
    let mut e = Some(t.el);
    while let Some(x) = e {
        if Some(x) == t.context {
            break;
        }
        names.insert(0, quote_name(p.el(x).name.as_deref().unwrap_or("")));
        e = p.ws.owner(x);
    }
    let mut ctx_names: Vec<String> = Vec::new();
    let mut e = t.context;
    while let Some(x) = e {
        if x == owner {
            break;
        }
        ctx_names.insert(0, quote_name(p.el(x).name.as_deref().unwrap_or("")));
        e = p.ws.owner(x);
    }
    ctx_names.extend(names);
    ctx_names.join(".")
}

/// `chainEnd` and the service's `freshEnd`: the connector end as text or element.
fn chain_end(p: &Project, owner: Eid, text: &str, found: &Target) -> Result<End, String> {
    let as_found = |p: &Project| -> Result<End, String> {
        if found.context.is_some() {
            Ok(end_text(&path_from(p, owner, found)))
        } else {
            end_el(p, found.el)
        }
    };
    let t = text.trim();
    if t.is_empty() || t.contains([';', '{', '}']) || t.chars().any(char::is_whitespace) {
        return as_found(p);
    }
    let chain: String;
    if !t.contains("::") {
        if !t.contains('.') {
            return as_found(p);
        }
        chain = t.to_string();
    } else {
        let Some(oqn) = p.el(owner).qualified_name.as_deref() else {
            return as_found(p);
        };
        let Some(rest) = t.strip_prefix(&format!("{oqn}::")) else {
            return as_found(p);
        };
        chain = rest.split("::").collect::<Vec<_>>().join(".");
        if !chain.contains('.') {
            return as_found(p);
        }
    }
    let r = Resolver::new(&p.ws);
    let segs: Vec<&str> = chain.split('.').collect();
    for i in 1..=segs.len() {
        match r.resolve(&segs[..i].join("."), owner) {
            Some(e) if p.el(e).is_usage => {}
            _ => return as_found(p),
        }
    }
    if r.resolve(&chain, owner) == Some(found.el) {
        Ok(end_text(&chain))
    } else {
        as_found(p)
    }
}

fn need<'a>(a: &'a Value, kind: &str, k: &str) -> Result<&'a str, String> {
    nonempty(a, k).ok_or_else(|| format!("A {kind} relationship needs `{k}`."))
}

fn enclosing_package(p: &Project, from: Eid) -> Option<Eid> {
    let mut e = Some(from);
    while let Some(x) = e {
        if matches!(p.el(x).kind.as_str(), "package" | "library package") {
            return Some(x);
        }
        e = p.ws.owner(x);
    }
    None
}

/// A node end of a succession or transition: the owner's start or done node, or an element.
#[derive(Clone, Copy, PartialEq)]
enum Node {
    Virtual(&'static str),
    El(Eid),
}

fn node_chain(p: &Project, n: Node, owner: Eid) -> Vec<Eid> {
    let mut out = Vec::new();
    let mut x = match n {
        Node::Virtual(_) => Some(owner),
        Node::El(e) => p.ws.owner(e),
    };
    while let Some(y) = x {
        out.push(y);
        x = p.ws.owner(y);
    }
    out
}

/// `ModelService.commonOwner` without a context: where the statement between two nodes is written.
fn common_owner(p: &Project, owner: Eid, a: Node, b: Node, what: &str) -> Result<Eid, String> {
    let (ca, cb) = (node_chain(p, a, owner), node_chain(p, b, owner));
    let label = |n: Node| match n {
        Node::Virtual(k) => k.to_string(),
        Node::El(e) => elname(p, e),
    };
    let Some(shared) = ca.iter().copied().find(|x| cb.contains(x)) else {
        return fail(format!("The {what} ends {} and {} are in different parts of the model (they have no common owner), so no {what} can connect them.", label(a), label(b)));
    };
    let mut up = vec![shared];
    let mut x = p.ws.owner(shared);
    while let Some(y) = x {
        up.push(y);
        x = p.ws.owner(y);
    }
    if shared != owner && !up.contains(&owner) {
        return fail(format!(
            "The {what} ends {} and {} are not both inside {}; their common owner is {}.",
            label(a),
            label(b),
            elname(p, owner),
            elname(p, shared)
        ));
    }
    Ok(shared)
}

/// `resolveNode`: the node as an end of the statement written in `shared`.
fn node_end(p: &Project, shared: Eid, n: Node, tool_owner: Eid, role: &str) -> Result<End, String> {
    match n {
        Node::Virtual(k) => {
            let (a, b) = (
                p.el(tool_owner).qualified_name.as_deref(),
                p.el(shared).qualified_name.as_deref(),
            );
            if a.is_some() && a != b {
                return fail(format!(
                    "The {role} {k} node belongs to {}, not to {}.",
                    elname(p, tool_owner),
                    elname(p, shared)
                ));
            }
            Ok(end_text(k))
        }
        Node::El(e) => end_el(p, e),
    }
}

fn metadata_wrapped(base: Value, owner_id: String, keyword: &str, a: &Value) -> Result<Op, String> {
    serde_json::from_value(json!({
        "op": "withMetadata",
        "base": base,
        "owner": owner_id,
        "keyword": keyword,
        "specs": metadata_json(a),
    }))
    .map_err(|e| e.to_string())
}

// ------------------------------------------------------------------ sysml_create_relationship

fn create_relationship(ctx: &ToolContext, a: &Value) -> Handled {
    let p = ctx.project;
    let kind = s(a, "kind").unwrap_or_default();
    // `connect` is an alias of `connection`.
    let kind = if kind == "connect" {
        "connection"
    } else {
        kind
    };
    let rel_meta = metadata_input(a, "metadata")?;
    if !rel_meta.is_empty() && !matches!(kind, "flow" | "allocate" | "connection") {
        return Err(
            "`metadata` on a relationship applies to flow, allocate and connection.".into(),
        );
    }
    let owner_arg = nonempty(a, "owner");
    let opt_owner = |what: &str| -> Result<Option<Target>, String> {
        owner_arg.map(|o| locate_edit(ctx, o, what)).transpose()
    };
    let given = |k: &str| a.get(k).cloned().unwrap_or(Value::Null);
    match kind {
        "succession" | "transition" => {
            let owner = locate_edit(ctx, need(a, kind, "owner")?, "owner element")?;
            refuse_inherited(p, &owner, "extended")?;
            let end_of = |key: &str| -> Result<Node, String> {
                let text = need(a, kind, key)?;
                if text == "start" || text == "done" {
                    return Ok(Node::Virtual(if text == "start" {
                        "start"
                    } else {
                        "done"
                    }));
                }
                let mut own = Some(owner.el);
                if !text.contains("::") {
                    for seg in dotted_path(text) {
                        own = own.and_then(|o| {
                            p.ws.members(o)
                                .find(|m| p.el(*m).name.as_deref() == Some(seg.as_str()))
                        });
                    }
                }
                if own == Some(owner.el) {
                    own = None;
                }
                match own {
                    Some(e) => Ok(Node::El(e)),
                    None => Ok(Node::El(locate_edit(ctx, text, key)?.el)),
                }
            };
            let (na, nb) = (end_of("source")?, end_of("target")?);
            let guard = nonempty(a, "guard");
            let shared = common_owner(p, owner.el, na, nb, kind)?;
            let (ea, eb) = (
                node_end(p, shared, na, owner.el, "source")?,
                node_end(p, shared, nb, owner.el, "target")?,
            );
            let sid = id_of(p, shared)?;
            let op = if kind == "succession" {
                Op::AddSuccession {
                    owner: sid,
                    source: ea,
                    target: eb,
                    guard: guard.map(String::from),
                }
            } else {
                Op::AddTransition {
                    owner: sid,
                    source: ea,
                    target: eb,
                    trigger: s(a, "trigger").map(String::from),
                    guard: guard.map(String::from),
                    effect: s(a, "effect").map(String::from),
                }
            };
            let plan = planned(p, &op)?;
            let mut created = Map::new();
            created.insert("kind".into(), json!(kind));
            created.insert("owner".into(), given("owner"));
            created.insert("source".into(), given("source"));
            created.insert("target".into(), given("target"));
            if let Some(g) = guard {
                created.insert("guard".into(), json!(g));
            }
            done(ctx, plan, vec![("created", Value::Object(created))])
        }
        "message" => {
            let owner = locate_edit(ctx, need(a, kind, "owner")?, "owner element")?;
            refuse_inherited(p, &owner, "extended")?;
            let item_type = match nonempty(a, "itemType") {
                Some(t) => Some(type_end(p, t.trim(), owner.el)?),
                None => None,
            };
            let (from, to) = (need(a, kind, "from")?, need(a, kind, "to")?);
            let plan = planned(
                p,
                &Op::AddMessage {
                    owner: id_of(p, owner.el)?,
                    from: from.to_string(),
                    to: to.to_string(),
                    name: nonempty(a, "name").map(String::from),
                    item_type,
                    new_part: false,
                    after: None,
                },
            )?;
            let mut created = Map::new();
            created.insert("kind".into(), json!("message"));
            created.insert("owner".into(), given("owner"));
            created.insert("from".into(), given("from"));
            created.insert("to".into(), given("to"));
            if let Some(n) = nonempty(a, "name") {
                created.insert("name".into(), json!(n));
            }
            if let Some(n) = nonempty(a, "itemType") {
                created.insert("itemType".into(), json!(n));
            }
            done(ctx, plan, vec![("created", Value::Object(created))])
        }
        "flow" => {
            let owner = locate_edit(ctx, need(a, kind, "owner")?, "owner element")?;
            refuse_inherited(p, &owner, "extended")?;
            let (from, to) = (need(a, kind, "from")?, need(a, kind, "to")?);
            let item_type = match nonempty(a, "itemType") {
                Some(t) => Some(type_end(p, t.trim(), owner.el)?),
                None => None,
            };
            let oid = id_of(p, owner.el)?;
            let end_json = |e: &End| json!({"id": e.id, "text": e.text});
            let base = json!({
                "op": "flow", "owner": oid, "from": from, "to": to,
                "name": nonempty(a, "name"),
                "itemType": item_type.as_ref().map(end_json),
                "documentation": nonempty(a, "documentation"),
            });
            let op = if rel_meta.is_empty() {
                serde_json::from_value(base).map_err(|e| e.to_string())?
            } else {
                metadata_wrapped(base, oid, "flow", a)?
            };
            let plan = planned(p, &op)?;
            let mut created = Map::new();
            created.insert("kind".into(), json!("flow"));
            created.insert("owner".into(), given("owner"));
            created.insert("from".into(), given("from"));
            created.insert("to".into(), given("to"));
            for k in ["name", "itemType", "documentation"] {
                if let Some(v) = nonempty(a, k) {
                    created.insert(k.into(), json!(v));
                }
            }
            done(ctx, plan, vec![("created", Value::Object(created))])
        }
        "allocate" => {
            let ta = relationship_end(ctx, need(a, kind, "source")?, "source", None)?;
            let tb = relationship_end(ctx, need(a, kind, "target")?, "target", None)?;
            let owner_t = opt_owner("owner element")?;
            if let Some(o) = &owner_t {
                refuse_inherited(p, o, "extended")?;
            }
            let (ia, ib) = (ref_id(p, ta.el)?, ref_id(p, tb.el)?);
            let io = owner_t.as_ref().map(|o| id_of(p, o.el)).transpose()?;
            let op = if rel_meta.is_empty() {
                Op::Allocate {
                    source: ia,
                    target: ib,
                    owner: io,
                }
            } else {
                let holder = match &owner_t {
                    Some(o) => o.el,
                    None => {
                        let from = p.ws.owner(ta.el).unwrap_or(ta.el);
                        enclosing_package(p, from).unwrap_or(ta.el)
                    }
                };
                let base = json!({"op": "allocate", "source": ia, "target": ib, "owner": io});
                metadata_wrapped(base, id_of(p, holder)?, "allocate", a)?
            };
            let plan = planned(p, &op)?;
            done(
                ctx,
                plan,
                vec![(
                    "created",
                    json!({"kind": "allocate", "source": given("source"), "target": given("target")}),
                )],
            )
        }
        "specialization" | "dependency" => {
            let ta = relationship_end(ctx, need(a, kind, "source")?, "source", None)?;
            let tb = relationship_end(ctx, need(a, kind, "target")?, "target", None)?;
            if kind == "specialization" {
                refuse_inherited(p, &ta, "specialized")?;
                let plan = planned(
                    p,
                    &Op::Specialize {
                        source: ref_id(p, ta.el)?,
                        target: ref_id(p, tb.el)?,
                    },
                )?;
                return done(
                    ctx,
                    plan,
                    vec![(
                        "created",
                        json!({"kind": "specialization", "source": given("source"), "target": given("target")}),
                    )],
                );
            }
            let owner_el = opt_owner("owner element")?;
            let plan = planned(
                p,
                &Op::Dependency {
                    client: ref_id(p, ta.el)?,
                    supplier: ref_id(p, tb.el)?,
                    owner: owner_el.map(|o| id_of(p, o.el)).transpose()?,
                },
            )?;
            done(
                ctx,
                plan,
                vec![(
                    "created",
                    json!({"kind": "dependency", "source": given("source"), "target": given("target")}),
                )],
            )
        }
        "include" => {
            let ta = relationship_end(ctx, need(a, kind, "source")?, "source", None)?;
            let tb = relationship_end(ctx, need(a, kind, "target")?, "target", None)?;
            refuse_inherited(p, &ta, "extended")?;
            let entry = crate::edit::relationship_kinds(p, ta.el, tb.el, true)
                .into_iter()
                .find(|k| k.kind == "include");
            if let Some(e) = entry.filter(|e| !e.valid) {
                return fail(
                    e.reason
                        .unwrap_or_else(|| "A include is not valid for this pair.".into()),
                );
            }
            let plan = planned(
                p,
                &Op::Include {
                    source: id_of(p, ta.el)?,
                    target: ref_id(p, tb.el)?,
                    name: None,
                },
            )?;
            done(
                ctx,
                plan,
                vec![(
                    "created",
                    json!({"kind": "include", "source": given("source"), "target": given("target")}),
                )],
            )
        }
        "connection" | "interface" | "binding" => {
            let owner = locate_edit(ctx, need(a, kind, "owner")?, "owner element")?;
            let ta = relationship_end(ctx, need(a, kind, "source")?, "source", Some(owner.el))?;
            let tb = relationship_end(ctx, need(a, kind, "target")?, "target", Some(owner.el))?;
            let form = match kind {
                "interface" => "interface",
                "binding" => "bind",
                _ => "connect",
            };
            if form != "connect" {
                let want = if kind == "binding" {
                    "binding"
                } else {
                    "interface"
                };
                let entry = crate::edit::relationship_kinds(p, ta.el, tb.el, false)
                    .into_iter()
                    .find(|k| k.kind == want);
                if let Some(e) = entry.filter(|e| !e.valid) {
                    return Err(e
                        .reason
                        .unwrap_or_else(|| format!("A {kind} is not valid for this pair.")));
                }
            }
            let ea = chain_end(p, owner.el, need(a, kind, "source")?, &ta)?;
            let eb = chain_end(p, owner.el, need(a, kind, "target")?, &tb)?;
            let oid = id_of(p, owner.el)?;
            let op = if rel_meta.is_empty() {
                Op::Connect {
                    owner: oid,
                    a: ea,
                    b: eb,
                    form: Some(form.to_string()),
                    documentation: nonempty(a, "documentation").map(String::from),
                }
            } else {
                let ej = |e: &End| json!({"id": e.id, "text": e.text});
                let base = json!({"op": "connect", "owner": oid, "a": ej(&ea), "b": ej(&eb), "form": form, "documentation": nonempty(a, "documentation")});
                metadata_wrapped(base, oid, form, a)?
            };
            let plan = planned(p, &op)?;
            done(
                ctx,
                plan,
                vec![("created", {
                    let mut c = json!({"kind": kind, "owner": given("owner"), "source": given("source"), "target": given("target")});
                    if let Some(d) = nonempty(a, "documentation") {
                        c["documentation"] = json!(d);
                    }
                    c
                })],
            )
        }
        "subsetting" => {
            let ta = relationship_end(ctx, need(a, kind, "source")?, "source", None)?;
            let tb = relationship_end(ctx, need(a, kind, "target")?, "target", None)?;
            refuse_inherited(p, &ta, "made to subset another feature")?;
            let plan = planned(
                p,
                &Op::Subset {
                    source: ref_id(p, ta.el)?,
                    target: ref_id(p, tb.el)?,
                },
            )?;
            done(
                ctx,
                plan,
                vec![(
                    "created",
                    json!({"kind": "subsetting", "source": given("source"), "target": given("target")}),
                )],
            )
        }
        "verify" => {
            let req = relationship_end(ctx, need(a, kind, "requirement")?, "requirement", None)?;
            let has_case = nonempty(a, "verificationCase");
            let has_new = nonempty(a, "newVerificationCase");
            if has_case.is_some() == has_new.is_some() {
                return Err("A verify relationship needs exactly one of `verificationCase` (an existing case) or `newVerificationCase` (a name for a new one).".into());
            }
            let owner_el = opt_owner("owner element")?;
            let to = match has_case {
                Some(c) => Some(locate_edit(ctx, c, "verification case")?.el),
                None => None,
            };
            let plan = planned(
                p,
                &Op::Verify {
                    requirement: id_of(p, req.el)?,
                    to: to.map(|t| id_of(p, t)).transpose()?,
                    create: has_new.map(String::from),
                    owner: owner_el.map(|o| id_of(p, o.el)).transpose()?,
                },
            )?;
            done(
                ctx,
                plan,
                vec![(
                    "created",
                    json!({"kind": "verify", "requirement": given("requirement"), "verificationCase": has_case.or(has_new)}),
                )],
            )
        }
        "derivation" => {
            let orig = relationship_end(
                ctx,
                need(a, kind, "original")?,
                "original requirement",
                None,
            )?;
            let list: Vec<&str> = a
                .get("derived")
                .and_then(Value::as_array)
                .map(|l| {
                    l.iter()
                        .filter_map(Value::as_str)
                        .filter(|x| !x.is_empty())
                        .collect()
                })
                .unwrap_or_default();
            if list.is_empty() {
                return Err("A derivation needs `derived` with at least one requirement.".into());
            }
            let mut derived = Vec::new();
            for qn in &list {
                derived.push(id_of(
                    p,
                    relationship_end(ctx, qn, "derived requirement", None)?.el,
                )?);
            }
            let owner_el = opt_owner("owner element")?;
            let plan = planned(
                p,
                &Op::Derivation {
                    original: id_of(p, orig.el)?,
                    derived,
                    owner: owner_el.map(|o| id_of(p, o.el)).transpose()?,
                },
            )?;
            done(
                ctx,
                plan,
                vec![(
                    "created",
                    json!({"kind": "derivation", "original": given("original"), "derived": list}),
                )],
            )
        }
        _ => {
            let req = relationship_end(ctx, need(a, kind, "requirement")?, "requirement", None)?;
            let by = relationship_end(ctx, need(a, kind, "by")?, "satisfying element", None)?;
            let owner = opt_owner("owner element")?;
            let plan = planned(
                p,
                &Op::Satisfy {
                    requirement: id_of(p, req.el)?,
                    by: id_of(p, by.el)?,
                    owner: owner.map(|o| id_of(p, o.el)).transpose()?,
                },
            )?;
            done(
                ctx,
                plan,
                vec![(
                    "created",
                    json!({"kind": "satisfy", "requirement": given("requirement"), "by": given("by")}),
                )],
            )
        }
    }
}

/// An item type: the element of a qualified name or one resolved from `owner`, else the text.
fn type_end(p: &Project, t: &str, owner: Eid) -> Result<End, String> {
    let found =
        p.ws.with_qualified_name(t)
            .first()
            .copied()
            .or_else(|| Resolver::new(&p.ws).resolve(t, owner));
    match found {
        Some(e) => end_el(p, e),
        None => Ok(end_text(t)),
    }
}

// ------------------------------------------------------------------ sysml_set_transition

fn set_transition(ctx: &ToolContext, a: &Value) -> Handled {
    let p = ctx.project;
    let el: Option<Eid> = if let Some(q) = nonempty(a, "element") {
        Some(locate_edit(ctx, q, "transition")?.el)
    } else if let Some(st) = a.get("statement").filter(|v| v.is_object()) {
        statement_arg(ctx, st, true)?
    } else {
        None
    };
    let Some(el) = el.filter(|e| p.el(*e).kind == "transition") else {
        return Err(
            "Give `element` (qualified name) or `statement` (locator) of an existing transition."
                .into(),
        );
    };
    let mut parts = Map::new();
    for k in ["trigger", "guard", "effect"] {
        if let Some(v) = s(a, k) {
            parts.insert(k.into(), json!(v));
        }
    }
    if parts.is_empty() {
        return Err("Give at least one of trigger, guard or effect.".into());
    }
    let plan = planned(
        p,
        &Op::SetTransition {
            id: id_of(p, el)?,
            trigger: s(a, "trigger").map(String::from),
            guard: s(a, "guard").map(String::from),
            effect: s(a, "effect").map(String::from),
        },
    )?;
    done(ctx, plan, vec![("changed", Value::Object(parts))])
}

// ------------------------------------------------------------------ sysml_repair_element

fn repair_element(ctx: &ToolContext, a: &Value) -> Handled {
    let p = ctx.project;
    let t: Target = if let Some(st) = a.get("statement").filter(|v| v.is_object()) {
        let ends: Vec<&str> = st["ends"]
            .as_array()
            .map(|l| l.iter().filter_map(Value::as_str).collect())
            .unwrap_or_default();
        let Some(e) = statement_arg(ctx, st, false)? else {
            return Err(format!(
                "No {} with ends [{}] in \"{}\". Use the locator from sysml_read_diagram exactly as listed (an allocate statement has kind \"allocation\", or \"allocate\", and ends such as [\"A::x\", \"B.y\"] as written).",
                st["kind"].as_str().unwrap_or_default(),
                ends.join(", "),
                st["owner"].as_str().unwrap_or_default()
            ));
        };
        statement_arg(ctx, st, true)?;
        if p.ws.is_library(e) {
            return Err("That statement is standard library content, which is read-only.".into());
        }
        Target {
            el: e,
            context: None,
        }
    } else if let Some(q) = nonempty(a, "element") {
        locate_edit(ctx, q, "element")?
    } else {
        return Err("Give `element` (a qualified name) or `statement` (a locator).".into());
    };
    refuse_inherited(p, &t, "changed")?;
    let op_name = s(a, "op").unwrap_or_default();
    let need = |k: &str| -> Result<&str, String> {
        nonempty(a, k).ok_or_else(|| format!("The {op_name} operation needs `{k}`."))
    };
    let op = match op_name {
        "convert" => Op::Convert {
            id: id_of(p, t.el)?,
            kind: need("kind")?.to_string(),
        },
        "replace" => {
            let from = locate_edit(ctx, need("from")?, "from element")?;
            let with = locate_edit(ctx, need("with")?, "with element")?;
            Op::ReplaceReference {
                holder: id_of(p, t.el)?,
                from: ref_id(p, from.el)?,
                to: ref_id(p, with.el)?,
            }
        }
        "reverse" => Op::Reverse {
            id: id_of(p, t.el)?,
        },
        _ => return Err("`op` must be convert, replace or reverse.".into()),
    };
    let plan = planned(p, &op)?;
    let d = plan.description.clone();
    done(
        ctx,
        plan,
        vec![("op", json!(op_name)), ("description", json!(d))],
    )
}

// ------------------------------------------------------------------ sysml_redefine_feature

fn redefine_feature(ctx: &ToolContext, a: &Value) -> Handled {
    let p = ctx.project;
    let usage_name = s(a, "usage").unwrap_or_default();
    let usage = locate_edit(ctx, usage_name, "usage")?;
    refuse_inherited(p, &usage, "changed")?;
    let name = s(a, "feature").unwrap_or_default();
    let inherited = Resolver::new(&p.ws).inherited_members(usage.el);
    let member = inherited
        .iter()
        .find(|i| p.el(i.member).qualified_name.as_deref() == Some(name))
        .or_else(|| {
            inherited.iter().find(|i| {
                let m = p.el(i.member);
                m.name.as_deref() == Some(name) || m.short_name.as_deref() == Some(name)
            })
        })
        .map(|i| i.member)
        .or_else(|| locate(p, name).map(|t| t.el));
    let Some(member) = member else {
        let names: Vec<String> = inherited
            .iter()
            .filter_map(|i| p.el(i.member).name.clone())
            .collect();
        return Err(format!(
            "No feature \"{name}\" found. Inherited by {usage_name}: {}.",
            if names.is_empty() {
                "nothing".to_string()
            } else {
                names.join(", ")
            }
        ));
    };
    let type_end = match nonempty(a, "type") {
        Some(t) => Some(match locate(p, t) {
            Some(f) => end_el(p, f.el)?,
            None => end_text(t),
        }),
        None => None,
    };
    let plan = planned(
        p,
        &Op::Redefine {
            usage: id_of(p, usage.el)?,
            member: ref_id(p, member)?,
            type_end,
            multiplicity: nonempty(a, "multiplicity").map(String::from),
            value: nonempty(a, "value").map(String::from),
        },
    )?;
    let mut red = Map::new();
    red.insert("usage".into(), json!(usage_name));
    red.insert(
        "feature".into(),
        json!(p
            .el(member)
            .qualified_name
            .clone()
            .unwrap_or_else(|| name.to_string())),
    );
    for k in ["type", "multiplicity", "value"] {
        if let Some(v) = nonempty(a, k) {
            red.insert(k.into(), json!(v));
        }
    }
    done(ctx, plan, vec![("redefined", Value::Object(red))])
}

// ------------------------------------------------------------------ sysml_duplicate_element

fn duplicate_element(ctx: &ToolContext, a: &Value) -> Handled {
    let p = ctx.project;
    let mut names: Vec<String> = a
        .get("elements")
        .and_then(Value::as_array)
        .map(|l| {
            l.iter()
                .filter_map(|x| x.as_str().map(String::from))
                .collect()
        })
        .unwrap_or_default();
    if let Some(e) = s(a, "element") {
        names.push(e.to_string());
    }
    if names.is_empty() {
        return Err("Give `elements` (qualified names) or `element`.".into());
    }
    let mut targets = Vec::new();
    for n in &names {
        targets.push(locate_edit(ctx, n, "element")?);
    }
    for t in &targets {
        refuse_inherited(p, t, "duplicated")?;
    }
    let owner = match s(a, "owner") {
        Some(o) => Some(locate_edit(ctx, o, "owner")?.el),
        None => None,
    };
    let ids = targets
        .iter()
        .map(|t| id_of(p, t.el))
        .collect::<Result<Vec<_>, _>>()?;
    let plan = planned(
        p,
        &Op::Duplicate {
            ids,
            owner: owner.map(|o| id_of(p, o)).transpose()?,
            with_contents: Some(a.get("withContents") != Some(&Value::Bool(false))),
            with_references: Some(a.get("withReferences") != Some(&Value::Bool(false))),
            name: s(a, "name").map(String::from),
        },
    )?;
    let mut extra = vec![("duplicated", json!(names))];
    if !plan.created.is_empty() {
        extra.push(("created", json!(plan.created)));
    }
    done(ctx, plan, extra)
}
