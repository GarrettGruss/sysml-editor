//! The model service of the tool handlers: the Rust counterpart of the parts of
//! `src/model-service/service.ts` and `src/agent-tools/edit-tools.ts` that the agent tools use.
//! It never applies anything; every write ends in one [`Plan`] for the caller to apply.
//!
//! Design:
//! - **Locators.** [`locate`] finds an element by qualified name, also through inheritance
//!   (`Model::vehicle1::engine` reaches the `engine` declared in `Vehicle`; the [`Target`] then
//!   carries `vehicle1` as its `context`), like `locate()` in `src/model/inherited.ts`.
//!   [`locate_edit`] adds the tool refusals (unknown name, library content is read-only).
//!   An unnamed statement is given as a `statement` locator `{ owner, kind, ends, index? }`;
//!   [`locate_statement`] finds it among the owner's members by kind and written ends (port of
//!   `resolveReference` in `src/diagram/resolve.ts`).
//! - **Inherited rule.** [`inherited_refusal`] is `ModelService.inheritedRefusal`: an edit of a
//!   feature that the context only inherits (or of anything beneath one) is refused with the same
//!   sentence, naming the declaring definition.
//! - **Names in tool input.** [`resolve_type`] is `ModelService.resolveType`: a qualified name, a
//!   name resolved by SysML scoping from the owner, or a bare `ScalarValues` name.
//! - **Plans.** [`planned`] runs one [`Op`] and maps a refusal to the tool sentence. Tools whose
//!   TypeScript handler runs several service operations in one save (properties, import insertion
//!   before a create, …) use [`compose`]: each step is planned on the project as the earlier steps
//!   left it (`Project::with_texts`), elements are found again by qualified name (IDs do not
//!   survive a re-parse), and the result is one plan with one whole-text edit per changed file and
//!   the step descriptions joined.
//! - **Results.** [`summary`] is `summary()` of the TypeScript tools.
//!
//! No LSP or VS Code types; IDs in plans are the project's (the server builds the project from its
//! IdTable sidecar).

use super::{rel_path, ToolContext};
use crate::edit::{apply_edits, Op, Plan, Project, TextEdit};
use crate::model::names::{is_simple_name, quote_name, split_qualified};
use crate::resolve::Resolver;
use crate::workspace::Eid;
use serde_json::{json, Map, Value};
use std::collections::HashMap;

/// A located element and, when the path went through an inherited member, the element it was
/// reached from.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Target {
    pub el: Eid,
    pub context: Option<Eid>,
}

/// Find an element by qualified name, also through inheritance.
pub fn locate(p: &Project, qn: &str) -> Option<Target> {
    if let Some(e) = p.ws.with_qualified_name(qn).first() {
        return Some(Target {
            el: *e,
            context: None,
        });
    }
    let segs = split_qualified(qn);
    let r = Resolver::new(&p.ws);
    for n in (1..segs.len()).rev() {
        let prefix: Vec<String> = segs[..n].iter().map(|s| quote_name(s)).collect();
        let Some(start) =
            p.ws.with_qualified_name(&prefix.join("::"))
                .first()
                .copied()
        else {
            continue;
        };
        let mut cur = start;
        let mut context = None;
        for name in &segs[n..] {
            if let Some(own) =
                p.ws.members(cur)
                    .find(|m| p.ws.el(*m).name.as_deref() == Some(name.as_str()))
            {
                cur = own;
                continue;
            }
            let inh = r
                .inherited_members(cur)
                .into_iter()
                .find(|i| p.ws.el(i.member).name.as_deref() == Some(name.as_str()))?;
            context = Some(cur);
            cur = inh.member;
        }
        return Some(Target { el: cur, context });
    }
    None
}

/// [`locate`] with the tool refusals; library content is read-only.
pub fn locate_edit(ctx: &ToolContext, qn: &str, what: &str) -> Result<Target, String> {
    let t = locate(ctx.project, qn).ok_or_else(|| {
        format!("No {what} with qualified name \"{qn}\". Use sysml_get_element_tree to find qualified names.")
    })?;
    if ctx.project.ws.is_library(t.el) {
        return Err(format!(
            "\"{qn}\" is standard library content, which is read-only."
        ));
    }
    Ok(t)
}

/// The target of a write: [`locate_edit`] plus the inherited-feature refusal (`verb` as the
/// TypeScript service words it: "renamed", "changed", "deleted", …). Tools that change the located
/// element itself use this, so a path through a usage (`Model::vehicle1::mass`) never edits the
/// definition's feature.
pub fn locate_write(ctx: &ToolContext, qn: &str, what: &str, verb: &str) -> Result<Target, String> {
    let t = locate_edit(ctx, qn, what)?;
    match inherited_refusal(ctx.project, &t, verb) {
        Some(r) => Err(r),
        None => Ok(t),
    }
}

/// The planner ID of an element (`None` for library content).
pub fn id_of(p: &Project, e: Eid) -> Result<String, String> {
    p.id_of(e)
        .map(str::to_string)
        .ok_or_else(|| "That element cannot be edited.".to_string())
}

/// How an operation refers to an element: its planner ID, or `qn:<qualified name>` for library
/// content (which has no ID and can only be referred to).
pub fn ref_id(p: &Project, e: Eid) -> Result<String, String> {
    if let Some(id) = p.id_of(e) {
        return Ok(id.to_string());
    }
    p.el(e)
        .qualified_name
        .as_ref()
        .map(|q| format!("qn:{q}"))
        .ok_or_else(|| "That element cannot be referred to.".to_string())
}

/// An unnamed statement by its locator: a member of `owner` of `kind` whose written ends match
/// `ends` (port of `resolveReference` in `src/diagram/resolve.ts`). With no `index` the match must
/// be unique; `allocate` is accepted for `allocation`; `A::x` and `A.x` match when nothing matches
/// exactly. An `import` is found by its one end too.
pub fn locate_statement(
    p: &Project,
    owner: &str,
    kind: &str,
    ends: &[String],
    index: Option<usize>,
) -> Option<Eid> {
    let o = locate(p, owner)?.el;
    let kind = if kind == "allocate" {
        "allocation"
    } else {
        kind
    };
    let flat = |s: &str| s.split_whitespace().collect::<String>();
    let key: Vec<String> = ends.iter().map(|e| flat(e)).collect();
    let loose: Vec<String> = key.iter().map(|e| e.replace("::", ".")).collect();
    let cands: Vec<Eid> =
        p.ws.members(o)
            .filter(|m| {
                let e = p.ws.el(*m);
                e.qualified_name.is_none() && e.kind == kind
            })
            .collect();
    let exact = |c: &Eid| {
        let e = p.ws.el(*c);
        e.ends.iter().map(|x| flat(x)).collect::<Vec<_>>() == key
            || (e.kind == "import"
                && ends.len() == 1
                && e.import_info.as_ref().is_some_and(|i| {
                    let full = format!(
                        "{}{}",
                        i.target,
                        match (i.wildcard, i.recursive) {
                            (true, true) => "::*::**",
                            (true, false) => "::*",
                            (false, true) => "::**",
                            _ => "",
                        }
                    );
                    full == ends[0] || i.target == ends[0]
                }))
    };
    let mut matches: Vec<Eid> = cands.iter().copied().filter(exact).collect();
    if matches.is_empty() && kind == "allocation" {
        matches = cands
            .iter()
            .copied()
            .filter(|c| {
                p.ws.el(*c)
                    .ends
                    .iter()
                    .map(|x| flat(x).replace("::", "."))
                    .collect::<Vec<_>>()
                    == loose
            })
            .collect();
    }
    match index {
        None if matches.len() == 1 => Some(matches[0]),
        None => None,
        Some(i) => matches.get(i).copied(),
    }
}

/// `statementFingerprint` (`src/diagram/resolve.ts`): the first 12 hex digits of the SHA-1 of the
/// statement's source text with whitespace collapsed, a NUL and its ordinal.
pub fn statement_fingerprint(p: &Project, el: Eid, ordinal: usize) -> String {
    let e = p.el(el);
    let text = p
        .doc_of(el)
        .and_then(|d| d.text.get(e.span.start..e.span.end))
        .unwrap_or("");
    let norm = text.split_whitespace().collect::<Vec<_>>().join(" ");
    let digest = sha1(format!("{norm}\u{0}{ordinal}").as_bytes());
    digest
        .iter()
        .map(|b| format!("{b:02x}"))
        .collect::<String>()[..12]
        .to_string()
}

fn sha1(data: &[u8]) -> [u8; 20] {
    let mut h: [u32; 5] = [0x67452301, 0xEFCDAB89, 0x98BADCFE, 0x10325476, 0xC3D2E1F0];
    let mut msg = data.to_vec();
    msg.push(0x80);
    while msg.len() % 64 != 56 {
        msg.push(0);
    }
    msg.extend_from_slice(&((data.len() as u64) * 8).to_be_bytes());
    for chunk in msg.chunks(64) {
        let mut w = [0u32; 80];
        for (i, word) in chunk.chunks(4).enumerate() {
            w[i] = u32::from_be_bytes([word[0], word[1], word[2], word[3]]);
        }
        for i in 16..80 {
            w[i] = (w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16]).rotate_left(1);
        }
        let [mut a, mut b, mut c, mut d, mut e] = h;
        for (i, wi) in w.iter().enumerate() {
            let (f, k) = match i {
                0..=19 => ((b & c) | (!b & d), 0x5A827999u32),
                20..=39 => (b ^ c ^ d, 0x6ED9EBA1),
                40..=59 => ((b & c) | (b & d) | (c & d), 0x8F1BBCDC),
                _ => (b ^ c ^ d, 0xCA62C1D6),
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
        h = [
            h[0].wrapping_add(a),
            h[1].wrapping_add(b),
            h[2].wrapping_add(c),
            h[3].wrapping_add(d),
            h[4].wrapping_add(e),
        ];
    }
    let mut out = [0u8; 20];
    for (i, v) in h.iter().enumerate() {
        out[4 * i..4 * i + 4].copy_from_slice(&v.to_be_bytes());
    }
    out
}

/// The statement of a `statement` tool argument (`{ owner, kind, ends, index?, fingerprint? }`):
/// `Ok(None)` when it names no statement. With `check_stale` a given `fingerprint` must still match
/// (`staleCheck`).
pub fn statement_arg(
    ctx: &ToolContext,
    s: &Value,
    check_stale: bool,
) -> Result<Option<Eid>, String> {
    let p = ctx.project;
    let owner = s["owner"].as_str().unwrap_or_default();
    let kind = s["kind"].as_str().unwrap_or_default();
    let ends: Vec<String> = s["ends"]
        .as_array()
        .map(|a| {
            a.iter()
                .filter_map(|x| x.as_str().map(String::from))
                .collect()
        })
        .unwrap_or_default();
    let index = s["index"].as_u64().map(|i| i as usize);
    let Some(el) = locate_statement(p, owner, kind, &ends, index) else {
        return Ok(None);
    };
    if check_stale {
        if let Some(f) = s["fingerprint"].as_str() {
            if f != statement_fingerprint(p, el, index.unwrap_or(0)) {
                return Err("That statement is no longer the one that was read (the model changed since the locator was listed). Read the diagram again with sysml_read_diagram and use the new locator and fingerprint. Nothing was changed.".into());
            }
        }
    }
    Ok(Some(el))
}

/// `ModelService.inheritedRefusal`: the refusal for an edit of a feature `t.context` only inherits.
pub fn inherited_refusal(p: &Project, t: &Target, what: &str) -> Option<String> {
    let context = t.context?;
    let r = Resolver::new(&p.ws);
    let inherited = r.inherited_members(context);
    let mut e = Some(t.el);
    let mut via = None;
    for _ in 0..200 {
        let Some(cur) = e else { break };
        if cur == context || p.ws.owner(cur) == Some(context) {
            break;
        }
        if let Some(h) = inherited.iter().find(|i| i.member == cur) {
            via = Some(*h);
            break;
        }
        e = p.ws.owner(cur);
    }
    let via = via?;
    let from = p.ws.el(via.declared_in);
    let def = from.name.clone().unwrap_or_else(|| from.kind.clone());
    let me = p.ws.el(t.el);
    let name = me.name.clone().unwrap_or_else(|| me.kind.clone());
    let where_ = if via.member == t.el {
        format!("'{name}' is inherited")
    } else {
        let m = p.ws.el(via.member);
        format!(
            "'{name}' lies beneath '{}', which is inherited",
            m.name.clone().unwrap_or_else(|| m.kind.clone())
        )
    };
    let c = p.ws.el(context);
    let ctx_name = c
        .qualified_name
        .clone()
        .or_else(|| c.name.clone())
        .unwrap_or_else(|| "this element".into());
    let qn = from
        .qualified_name
        .as_ref()
        .map(|q| format!(" ({q})"))
        .unwrap_or_default();
    let declaring = from.qualified_name.clone().unwrap_or_else(|| def.clone());
    Some(format!(
        "{where_} from {def}{qn}, so it cannot be {what} from {ctx_name}. Change it in {def} instead (Go to Definition); that changes every usage of {def}. (The declaring element is {declaring}.) No files were changed."
    ))
}

/// `ModelService.resolveType`: the element a type name in tool input names.
pub fn resolve_type(p: &Project, text: &str, from: Eid) -> Result<Eid, String> {
    let r = Resolver::new(&p.ws);
    p.ws.with_qualified_name(text)
        .first()
        .copied()
        .or_else(|| r.resolve(text, from))
        .or_else(|| {
            is_simple_name(text)
                .then(|| {
                    p.ws.with_qualified_name(&format!("ScalarValues::{text}"))
                        .first()
                        .copied()
                })
                .flatten()
        })
        .ok_or_else(|| format!("No element named '{text}' was found to use as a type."))
}

/// Plan one operation; a refusal becomes the tool sentence.
pub fn planned(p: &Project, op: &Op) -> Result<Plan, String> {
    p.plan(op).map_err(|r| {
        let same_visibility = r.refused.contains(" is already ")
            && [
                "public.",
                "private.",
                "protected.",
                "without a visibility keyword.",
            ]
            .iter()
            .any(|v| r.refused.ends_with(v));
        if same_visibility {
            "Nothing to change: the element already has these values. No files were changed."
                .to_string()
        } else {
            format!("{} No files were changed.", r.refused)
        }
    })
}

/// One step of a composed edit: the operation to plan on the project as the earlier steps left it,
/// or `None` to skip the step.
pub type Step<'a> = Box<dyn Fn(&Project) -> Result<Option<Op>, String> + 'a>;

/// Run the steps one after another, each on the texts the earlier ones produced, and merge them
/// into one plan: one whole-text edit per changed document, the descriptions joined with "; ".
/// The first step's plan keeps its other fields (sidecar, remaining references, created, …).
/// Fails with the first refusal; `Ok(None)` when no step planned anything.
pub fn compose(p: &Project, steps: &[Step]) -> Result<Option<Plan>, String> {
    let mut texts: HashMap<String, String> = HashMap::new();
    let mut cur: Option<Project> = None;
    let mut first: Option<Plan> = None;
    let mut descriptions: Vec<String> = Vec::new();
    for step in steps {
        let proj = cur.as_ref().unwrap_or(p);
        let Some(op) = step(proj)? else { continue };
        let plan = planned(proj, &op)?;
        let mut uris: Vec<&str> = plan.edits.iter().map(|e| e.uri.as_str()).collect();
        uris.sort();
        uris.dedup();
        for u in uris {
            let base = proj.current_text(u).unwrap_or_default();
            let group: Vec<&TextEdit> = plan.edits.iter().filter(|e| e.uri == u).collect();
            texts.insert(u.to_string(), apply_edits(&base, &group)?);
        }
        if !plan.description.is_empty() {
            descriptions.push(plan.description.clone());
        }
        cur = Some(p.with_texts(&texts));
        if first.is_none() {
            first = Some(plan);
        }
    }
    let Some(mut plan) = first else {
        return Ok(None);
    };
    let mut uris: Vec<&String> = texts.keys().collect();
    uris.sort();
    plan.edits = uris
        .into_iter()
        .filter_map(|u| {
            let old = p.current_text(u)?;
            Some(TextEdit {
                uri: u.clone(),
                start: 0,
                end: old.len(),
                new_text: texts[u].clone(),
            })
        })
        .collect();
    plan.description = descriptions.join("; ");
    Ok(Some(plan))
}

/// `summary()` of the TypeScript tools: the description, the files changed and the note.
pub fn summary(ctx: &ToolContext, plan: &Plan, extra: Vec<(&str, Value)>) -> Value {
    let mut files: Vec<String> = Vec::new();
    for u in plan
        .edits
        .iter()
        .map(|e| &e.uri)
        .chain(plan.new_files.iter().map(|n| &n.uri))
    {
        let f = rel_path(ctx, u);
        if !files.contains(&f) {
            files.push(f);
        }
    }
    let mut diagrams: Vec<String> = Vec::new();
    for d in &plan.diagram_updates {
        let f = rel_path(ctx, &d.uri);
        if !diagrams.contains(&f) {
            diagrams.push(f);
        }
    }
    let mut m = Map::new();
    m.insert("description".into(), json!(plan.description));
    m.insert("filesChanged".into(), json!(files));
    if !diagrams.is_empty() {
        m.insert("diagramFilesChanged".into(), json!(diagrams));
    }
    let skipped: Vec<String> = plan
        .skipped_diagrams
        .iter()
        .map(|u| rel_path(ctx, u))
        .collect();
    if !skipped.is_empty() {
        m.insert("diagramFilesNotUpdated".into(), json!(skipped));
    }
    if !plan.diagram_list_notes.is_empty() {
        m.insert("diagramListNotes".into(), json!(plan.diagram_list_notes));
    }
    for (k, v) in extra {
        m.insert(k.to_string(), v);
    }
    m.insert("note".into(), json!("The .sysml files were changed and saved. The user can undo the edit in one step with Ctrl+Z."));
    Value::Object(m)
}
