//! The diagram tools: ports of `src/agent-tools/diagram-tools.ts` (list, read, remove, layout,
//! aspect, view, show/hide members, create, add) and of `sysml_shown_in` (`query-tools.ts`, `src/diagram/shown-in.ts`).
//!
//! The core has no editor, so every diagram is "closed": a write tool reads the diagram file
//! (`Project::diagrams`), changes it as the TypeScript service does for a file that is not open,
//! and returns the new text in the plan (`Plan::diagram_updates`); `applied` is `file`, or `none`
//! when nothing changed. Only version 1 files are read (as the TypeScript parser).
//!
//! What the view model knows (relations, derived lines, adding elements) is in `diagram_model`.
//! Left out: the image of `sysml_read_diagram` (it needs the diagram editor).

use super::diagram_model::{Relation, Stated};
use super::{json_out, Handled, Out, ToolContext};
use crate::alloc_record::AllocRecord;

pub mod check;
pub mod list;
use crate::edit::behavior_model::{self as bm, N};
use crate::edit::{serialize_v1, source_of, DiagramUpdate, NewFile, Plan, Project};
use crate::workspace::Eid;
use serde_json::{json, Map, Value};
use std::cell::RefCell;
use std::collections::{HashMap, HashSet};
use std::marker::PhantomData;
use std::rc::Rc;

const FILE_CAP: usize = 500;
const ELEMENT_CAP: usize = 200;
const ID_CAP: usize = 200;
const MAX_NODES: usize = 500;
const MAX_EDGES: usize = 1000;
const MAX_UNRESOLVED: usize = 500;
const LAYOUT_NOTE: &str = "This is a layout edit: only the diagram changed (unsaved until the diagram is saved); the model text did not change.";

/// The sentence for what only the open editor can do.
pub(super) fn needs_editor(tool: &str) -> String {
    format!("{tool} needs the diagram editor: VS Code must be open on the workspace. The core does not serve it.")
}

/// A member of an owner with the ends a locator compares.
pub(super) type Owned = (N, Vec<String>);

/// The unnamed members of an owner by kind and ends (`ends_key`), as a locator finds them.
type Unnamed = HashMap<(String, String), Vec<N>>;

/// What is computed from the model once for a whole tool call or a whole `sysml diagrams` run
/// and not again for every diagram, node and line. It belongs to one project, which cannot change
/// while the guard borrows it.
#[derive(Default)]
struct RunCache {
    /// The project the answers are about (its address, only compared); 0 when no guard is live.
    project: usize,
    owned: HashMap<Eid, Rc<Vec<Owned>>>,
    unnamed: HashMap<Eid, Rc<Unnamed>>,
    allocations: Option<Rc<Vec<Eid>>>,
    allocation_ends: Option<Rc<Vec<(Eid, Eid)>>>,
    records: HashMap<Eid, Option<AllocRecord>>,
    relations: HashMap<N, Option<Relation>>,
    stated: HashMap<Eid, Rc<Vec<Stated>>>,
    first: HashMap<(Eid, String), Option<Eid>>,
    requirement_stated: Option<Rc<Vec<Stated>>>,
}

thread_local! {
    static RUN: RefCell<RunCache> = RefCell::default();
}

/// Keeps the per-run cache while it lives. A guard inside another shares its cache when it is about
/// the same project; otherwise it starts an empty one and puts the outer one back when dropped
/// (after an error or a panic too).
pub(super) struct RunGuard<'a> {
    outer: Option<RunCache>,
    _project: PhantomData<&'a Project>,
}

impl<'a> RunGuard<'a> {
    pub(super) fn start(p: &'a Project) -> RunGuard<'a> {
        let project = std::ptr::from_ref(p) as usize;
        let outer = RUN.with_borrow_mut(|c| {
            (c.project != project).then(|| {
                std::mem::replace(
                    c,
                    RunCache {
                        project,
                        ..RunCache::default()
                    },
                )
            })
        });
        RunGuard {
            outer,
            _project: PhantomData,
        }
    }
}

impl Drop for RunGuard<'_> {
    fn drop(&mut self) {
        if let Some(outer) = self.outer.take() {
            RUN.set(outer);
        }
    }
}

/// The answer kept for this run, or `compute` (kept when a guard for this project is live).
fn cached<T: Clone>(
    p: &Project,
    get: impl FnOnce(&RunCache) -> Option<T>,
    put: impl FnOnce(&mut RunCache, T),
    compute: impl FnOnce() -> T,
) -> T {
    let live = |c: &RunCache| c.project == std::ptr::from_ref(p) as usize;
    if let Some(v) = RUN.with_borrow(|c| live(c).then(|| get(c)).flatten()) {
        return v;
    }
    // Not borrowed here: `compute` may ask for other answers.
    let v = compute();
    RUN.with_borrow_mut(|c| {
        if live(c) {
            put(c, v.clone());
        }
    });
    v
}

/// The relationship an element expresses (`relation_of`).
pub(super) fn cached_relation(
    p: &Project,
    n: N,
    compute: impl FnOnce() -> Option<Relation>,
) -> Option<Relation> {
    cached(
        p,
        |c| c.relations.get(&n).cloned(),
        |c, v| {
            c.relations.insert(n, v);
        },
        compute,
    )
}

/// The relationship statements of an owner with the candidates of their ends.
pub(super) fn cached_stated(
    p: &Project,
    owner: Eid,
    compute: impl FnOnce() -> Vec<Stated>,
) -> Rc<Vec<Stated>> {
    cached(
        p,
        |c| c.stated.get(&owner).cloned(),
        |c, v| {
            c.stated.insert(owner, v);
        },
        || Rc::new(compute()),
    )
}

/// The satisfy, verify and derivation statements of the workspace with the candidates of their ends.
pub(super) fn cached_requirement_stated(
    p: &Project,
    compute: impl FnOnce() -> Vec<Stated>,
) -> Rc<Vec<Stated>> {
    cached(
        p,
        |c| c.requirement_stated.clone(),
        |c, v| c.requirement_stated = Some(v),
        || Rc::new(compute()),
    )
}

/// Every allocation of the workspace's documents.
pub(super) fn workspace_allocations(p: &Project) -> Rc<Vec<Eid>> {
    fn walk(p: &Project, e: Eid, out: &mut Vec<Eid>) {
        if bm::eff_kind(p.ws.el(e)) == "allocation" {
            out.push(e);
        }
        for m in bm::members_of(p, e) {
            walk(p, m, out);
        }
    }
    cached(
        p,
        |c| c.allocations.clone(),
        |c, v| c.allocations = Some(v),
        || {
            let mut all = Vec::new();
            for d in &p.docs {
                for root in p.ws.doc_roots(d.slot) {
                    walk(p, root, &mut all);
                }
            }
            Rc::new(all)
        },
    )
}

/// What the first name of an end means in its scope: the statements of one owner share a few.
pub(super) fn cached_first(
    p: &Project,
    scope: Eid,
    name: &str,
    compute: impl FnOnce() -> Option<Eid>,
) -> Option<Eid> {
    let key = (scope, name.to_string());
    cached(
        p,
        |c| c.first.get(&key).copied(),
        |c, v| {
            c.first.insert(key.clone(), v);
        },
        compute,
    )
}

/// What the two ends of each allocation name.
pub(super) fn cached_allocation_ends(
    p: &Project,
    compute: impl FnOnce() -> Vec<(Eid, Eid)>,
) -> Rc<Vec<(Eid, Eid)>> {
    cached(
        p,
        |c| c.allocation_ends.clone(),
        |c, v| c.allocation_ends = Some(v),
        || Rc::new(compute()),
    )
}

/// The `@Allocation { ... }` record written in the text of an allocation.
pub(super) fn allocation_record(p: &Project, m: Eid) -> Option<AllocRecord> {
    cached(
        p,
        |c| c.records.get(&m).cloned(),
        |c, v| {
            c.records.insert(m, v);
        },
        || {
            let d = p.doc_of(m)?;
            let sp = &p.ws.el(m).span;
            crate::alloc_record::record_in(d.text.get(sp.start..sp.end)?)
        },
    )
}

pub(super) fn call(ctx: &ToolContext, name: &str, a: &Value) -> Handled {
    let _run = RunGuard::start(ctx.project);
    match name {
        "sysml_list_diagrams" => list(ctx),
        "sysml_read_diagram" => read(ctx, a),
        "sysml_remove_from_diagram" => remove(ctx, a),
        "sysml_layout_diagram" => layout(ctx, a),
        "sysml_build_diagrams" => list::build_tool(ctx, a),
        "sysml_apply_diagram_aspect" => aspect(ctx, a),
        "sysml_diagram_view" => view(ctx, a),
        "sysml_show_hide_diagram_members" => show_hide(ctx, a),
        "sysml_create_diagram" => create(ctx, a),
        "sysml_add_to_diagram" => add(ctx, a),
        "sysml_shown_in" => shown_in(ctx, a),
        "sysml_diagram_check" => check::tool(ctx, a),
        "sysml_dodaf_generate" => super::dodaf::call(ctx, a),
        _ => Err(format!("Unknown tool \"{name}\".")),
    }
}

// ---------------------------------------------------------------- paths and files

fn validate_path(path: &str) -> Option<String> {
    if path.trim().is_empty() {
        return Some("path is empty".into());
    }
    if path.contains('\0') {
        return Some("path contains a NUL character".into());
    }
    if !path.ends_with(".sysmld") || path.len() == ".sysmld".len() {
        return Some("path must name a .sysmld file".into());
    }
    if path.contains('\\') {
        return Some("path must use forward slashes".into());
    }
    let b = path.as_bytes();
    if path.starts_with('/') || (b.len() >= 2 && b[0].is_ascii_alphabetic() && b[1] == b':') {
        return Some("path must be relative to the workspace root".into());
    }
    if path
        .split('/')
        .any(|s| s == ".." || s == "." || s.is_empty())
    {
        return Some("path must not contain empty, . or .. segments".into());
    }
    None
}

fn checked_path(a: &Value) -> Result<String, String> {
    let path = a["path"].as_str().unwrap_or_default();
    match validate_path(path) {
        Some(p) => Err(format!("Invalid diagram path \"{path}\": {p}. Use sysml_list_diagrams for the available paths.")),
        None => Ok(path.to_string()),
    }
}

fn writable(ctx: &ToolContext) -> Result<(), String> {
    if ctx.trusted {
        Ok(())
    } else {
        Err("This workspace is not trusted, so diagram edits are disabled. Ask the user to trust the workspace (Workspace Trust) to allow them. Reading diagrams with sysml_list_diagrams and sysml_read_diagram still works.".into())
    }
}

/// The URI prefix that turns a workspace-relative path into a URI, from any workspace document.
pub(super) fn root_of(ctx: &ToolContext) -> Option<String> {
    ctx.project
        .docs
        .iter()
        .find_map(|d| d.uri.strip_suffix(d.file.as_str()).map(str::to_string))
}

/// A diagram file: its workspace-relative path, URI, text and (for a readable one) document.
struct File {
    path: String,
    uri: String,
    text: String,
    doc: Result<Value, String>,
}

fn files(ctx: &ToolContext) -> Vec<File> {
    let root = root_of(ctx);
    let mut out: Vec<File> = ctx
        .project
        .diagrams
        .iter()
        .filter(|d| !crate::diagram_list::is_list(&d.uri))
        .filter_map(|d| {
            let path = match &root {
                Some(r) => d.uri.strip_prefix(r.as_str())?.to_string(),
                None => d.uri.rsplit('/').next()?.to_string(),
            };
            let doc = match d.v1() {
                Some(v) => Ok(v.clone()),
                None => Err(problem_of(&d.text)),
            };
            Some(File {
                path,
                uri: d.uri.clone(),
                text: d.text.clone(),
                doc,
            })
        })
        .filter(|f| f.path.ends_with(".sysmld"))
        .collect();
    out.sort_by(|a, b| a.path.cmp(&b.path));
    out
}

/// Workspace-relative paths of the diagram files.
pub(super) fn diagram_paths(ctx: &ToolContext) -> Vec<String> {
    files(ctx).into_iter().map(|f| f.path).collect()
}

/// Said of a version 2 file (written by `sysml diagram migrate`): the editor reads version 1 only.
/// The same words as `parseDiagram` in `src/shared/diagram-format.ts`.
const VERSION_2_MESSAGE: &str = "Version 2 diagram (written by `sysml diagram migrate`): the editor cannot open it yet. Run `sysml diagram migrate --to 1 FILE` to write version 1 again, or restore the .v1.bak file next to it.";

/// Why a file is not a readable diagram, as `$.path message`.
fn problem_of(text: &str) -> String {
    let t = text.strip_prefix('\u{feff}').unwrap_or(text);
    match serde_json::from_str::<Value>(t) {
        Err(e) => format!("$ Not valid JSON: {e}"),
        Ok(v) => match v.get("version") {
            None => "$.version Missing required field".into(),
            Some(x) if x.as_u64() == Some(2) => format!("$.version {VERSION_2_MESSAGE}"),
            Some(x) if x.as_u64() != Some(1) => {
                format!("$.version Unsupported version {x} (expected 1)")
            }
            _ => "$ Not a valid diagram".into(),
        },
    }
}

fn load(ctx: &ToolContext, path: &str) -> Result<File, String> {
    let f = files(ctx)
        .into_iter()
        .find(|f| f.path == path)
        .ok_or_else(|| {
            format!("No diagram file \"{path}\". Use sysml_list_diagrams for the available paths.")
        })?;
    match &f.doc {
        Ok(_) => Ok(f),
        Err(p) => Err(format!("\"{path}\" is not a valid diagram file: {p}")),
    }
}

// ---------------------------------------------------------------- resolution

fn norm_end(s: &str) -> String {
    s.chars().filter(|c| !c.is_whitespace()).collect()
}

pub(super) fn ends_key(ends: &[String]) -> String {
    ends.iter()
        .map(|e| norm_end(e))
        .collect::<Vec<_>>()
        .join("\0")
}

fn loose_key(ends: &[String]) -> String {
    ends.iter()
        .map(|e| norm_end(e).replace("::", "."))
        .collect::<Vec<_>>()
        .join("\0")
}

fn shared_dirs(a: &str, b: &str) -> usize {
    let da: Vec<&str> = a.split('/').collect();
    let db: Vec<&str> = b.split('/').collect();
    let (da, db) = (&da[..da.len() - 1], &db[..db.len() - 1]);
    da.iter().zip(db).take_while(|(x, y)| x == y).count()
}

/// `preferSources`: candidates in precedence order (sources, then nearest folder, then declaration order).
fn prefer(ctx: &ToolContext, cands: Vec<Eid>, sources: &[String], diagram_uri: &str) -> Vec<Eid> {
    if cands.len() < 2 {
        return cands;
    }
    let p = ctx.project;
    let rank = |e: Eid| {
        let src = p.doc_of(e).map(|d| d.file.as_str());
        let listed = src.is_some_and(|s| sources.iter().any(|x| x == s));
        (
            usize::from(!listed),
            std::cmp::Reverse(shared_dirs(p.ws.uri(e.doc), diagram_uri)),
        )
    };
    let mut v: Vec<(usize, Eid)> = cands.into_iter().enumerate().collect();
    v.sort_by(|a, b| rank(a.1).cmp(&rank(b.1)).then(a.0.cmp(&b.0)));
    v.into_iter().map(|x| x.1).collect()
}

/// Members of `owner` as the TypeScript model has them (`ownedCandidates`): its synthetic members
/// (`start`, `done`, successions implied by `then`), then its members, looking through unnamed
/// members. Each with the ends a locator compares.
pub(super) fn owned(ctx: &ToolContext, owner: Eid) -> Rc<Vec<Owned>> {
    cached(
        ctx.project,
        |c| c.owned.get(&owner).cloned(),
        |c, v| {
            c.owned.insert(owner, v);
        },
        || Rc::new(owned_uncached(ctx, owner)),
    )
}

/// The unnamed ones of [`owned`], indexed: an owner can hold thousands of statements.
fn unnamed_of(ctx: &ToolContext, owner: Eid) -> Rc<Unnamed> {
    cached(
        ctx.project,
        |c| c.unnamed.get(&owner).cloned(),
        |c, v| {
            c.unnamed.insert(owner, v);
        },
        || {
            let mut out = Unnamed::new();
            for (n, ends) in owned(ctx, owner).iter() {
                if qn_of(ctx, *n).is_none() {
                    let key = (bm::kind(ctx.project, *n).to_string(), ends_key(ends));
                    out.entry(key).or_default().push(*n);
                }
            }
            Rc::new(out)
        },
    )
}

fn owned_uncached(ctx: &ToolContext, owner: Eid) -> Vec<Owned> {
    let p = ctx.project;
    let mut out = bm::synthetic_members(p, owner);
    fn walk(p: &crate::edit::Project, e: Eid, out: &mut Vec<(N, Vec<String>)>) {
        for m in bm::members_of(p, e) {
            out.push((N::El(m), p.ws.el(m).ends.clone()));
            if p.ws.el(m).qualified_name.is_none() {
                walk(p, m, out);
            }
        }
    }
    walk(p, owner, &mut out);
    out
}

/// The qualified name of a resolved item (synthetic nodes have none).
pub(super) fn qn_of<'a>(ctx: &ToolContext<'a>, n: N) -> Option<&'a str> {
    n.el()
        .and_then(|e| ctx.project.ws.el(e).qualified_name.as_deref())
}

/// The ends of a resolved item as a locator names them.
pub(super) fn ends_of(ctx: &ToolContext, n: N) -> Vec<String> {
    match n {
        N::El(e) => ctx.project.ws.el(e).ends.clone(),
        _ => bm::owner_of(ctx.project, n)
            .and_then(|o| {
                bm::synthetic_members(ctx.project, o)
                    .into_iter()
                    .find(|x| x.0 == n)
            })
            .map(|x| x.1)
            .unwrap_or_default(),
    }
}

fn import_end(e: &crate::model::Element) -> Option<String> {
    e.import_info.as_ref().map(|i| {
        let tail = match (i.wildcard, i.recursive) {
            (true, true) => "::*::**",
            (true, false) => "::*",
            (false, true) => "::**",
            _ => "",
        };
        format!("{}{tail}", i.target)
    })
}

pub(super) fn strs(v: &Value) -> Vec<String> {
    v.as_array()
        .map(|a| {
            a.iter()
                .filter_map(|x| x.as_str().map(str::to_string))
                .collect()
        })
        .unwrap_or_default()
}

/// The match a locator means: the one its `index` counts, or the only one.
fn pick(matches: &[N], loc: &Value) -> Option<N> {
    match loc.get("index").and_then(Value::as_u64) {
        None => (matches.len() == 1).then(|| matches[0]),
        Some(i) => matches.get(i as usize).copied(),
    }
}

/// `resolveReference` of one node or edge entry.
pub(super) fn resolve_item(
    ctx: &ToolContext,
    item: &Value,
    sources: &[String],
    diagram_uri: &str,
) -> Option<N> {
    let p = ctx.project;
    if let Some(r) = item.get("ref").and_then(Value::as_str) {
        return prefer(ctx, p.ws.with_qualified_name(r), sources, diagram_uri)
            .first()
            .map(|&e| N::El(e));
    }
    let loc = item.get("locator")?;
    let ends = strs(&loc["ends"]);
    let key = ends_key(&ends);
    let kind = match loc["kind"].as_str()? {
        "allocate" => "allocation",
        k => k,
    };
    let loose = (kind == "allocation").then(|| loose_key(&ends));
    let owners = prefer(
        ctx,
        p.ws.with_qualified_name(loc["owner"].as_str()?),
        sources,
        diagram_uri,
    );
    let at = (kind.to_string(), key.clone());
    for owner in owners {
        // An import is also found by what it imports, below.
        let exact = (kind != "import")
            .then(|| unnamed_of(ctx, owner).get(&at).cloned())
            .flatten();
        if let Some(matches) = exact {
            return pick(&matches, loc);
        }
        if kind != "import" && loose.is_none() {
            continue;
        }
        let cands: Vec<Owned> = owned(ctx, owner)
            .iter()
            .filter(|(c, _)| qn_of(ctx, *c).is_none() && bm::kind(p, *c) == kind)
            .cloned()
            .collect();
        let mut matches: Vec<N> = cands
            .iter()
            .filter(|(c, c_ends)| {
                ends_key(c_ends) == key
                    || c.el().is_some_and(|c| {
                        let e = p.ws.el(c);
                        e.kind == "import"
                            && ends.len() == 1
                            && (import_end(e).as_deref() == Some(ends[0].as_str())
                                || e.import_info.as_ref().map(|i| i.target.as_str())
                                    == Some(ends[0].as_str()))
                    })
            })
            .map(|x| x.0)
            .collect();
        if matches.is_empty() {
            if let Some(l) = &loose {
                matches = cands
                    .iter()
                    .filter(|(_, c_ends)| &loose_key(c_ends) == l)
                    .map(|x| x.0)
                    .collect();
            }
        }
        if !matches.is_empty() {
            return pick(&matches, loc);
        }
    }
    None
}

pub(super) fn items<'a>(doc: &'a Value, key: &str) -> &'a [Value] {
    doc.get(key).and_then(Value::as_array).map_or(&[], |v| v)
}

/// Every node and edge id to its element.
fn resolve_diagram(ctx: &ToolContext, f: &File, doc: &Value) -> HashMap<String, Option<N>> {
    let sources = strs(&doc["sources"]);
    items(doc, "nodes")
        .iter()
        .chain(items(doc, "edges"))
        .map(|i| {
            (
                i["id"].as_str().unwrap_or_default().to_string(),
                resolve_item(ctx, i, &sources, &f.uri),
            )
        })
        .collect()
}

// ---------------------------------------------------------------- description

fn sha1_hex12(data: &[u8]) -> String {
    let mut h: [u32; 5] = [0x67452301, 0xEFCDAB89, 0x98BADCFE, 0x10325476, 0xC3D2E1F0];
    let mut msg = data.to_vec();
    msg.push(0x80);
    while msg.len() % 64 != 56 {
        msg.push(0);
    }
    msg.extend_from_slice(&((data.len() as u64) * 8).to_be_bytes());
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
    h.iter().map(|x| format!("{x:08x}")).collect::<String>()[..12].to_string()
}

/// The reference that names an element: `ref` when named, else a locator (`referenceFor`).
pub(super) fn locator_of(ctx: &ToolContext, n: N) -> Option<Value> {
    let p = ctx.project;
    if qn_of(ctx, n).is_some() {
        return None;
    }
    let mut o = bm::owner_of(p, n);
    while let Some(x) = o {
        if p.ws.el(x).qualified_name.is_some() {
            break;
        }
        o = p.ws.owner(x);
    }
    let owner = o?;
    let kind = bm::kind(p, n);
    let my_ends = ends_of(ctx, n);
    let unnamed = unnamed_of(ctx, owner);
    let twins = unnamed
        .get(&(kind.to_string(), ends_key(&my_ends)))
        .map_or(&[][..], |v| v);
    let mut loc = json!({"owner": p.ws.el(owner).qualified_name, "kind": kind, "ends": my_ends});
    if twins.len() > 1 {
        loc["index"] = json!(twins.iter().position(|t| *t == n).unwrap_or(0));
    }
    Some(loc)
}

fn fingerprint(ctx: &ToolContext, n: N, ordinal: u64) -> String {
    let p = ctx.project;
    let (s, e) = bm::range_of(p, n);
    let at = n.el().or_else(|| bm::owner_of(p, n));
    let text = at
        .and_then(|x| p.doc_of(x))
        .and_then(|d| d.text.get(s..e))
        .unwrap_or("");
    let norm = text.split_whitespace().collect::<Vec<_>>().join(" ");
    sha1_hex12(format!("{norm}\0{ordinal}").as_bytes())
}

fn describe_item(ctx: &ToolContext, id: &str, el: Option<N>) -> Map<String, Value> {
    let mut m = Map::new();
    m.insert("id".into(), json!(id));
    let Some(n) = el else {
        m.insert("resolved".into(), json!(false));
        return m;
    };
    let p = ctx.project;
    let mut d = Map::new();
    d.insert("kind".into(), json!(bm::kind(p, n)));
    match n.el() {
        Some(e) => {
            let x = p.ws.el(e);
            d.insert("types".into(), json!(x.types));
            if let Some(nm) = &x.name {
                d.insert("name".into(), json!(nm));
            }
            if let Some(q) = &x.qualified_name {
                d.insert("qualifiedName".into(), json!(q));
            }
        }
        None => {
            d.insert("types".into(), json!([]));
        }
    }
    let ends = ends_of(ctx, n);
    if !ends.is_empty() {
        d.insert("ends".into(), json!(ends));
    }
    if n.is_synthetic() {
        d.insert("implied".into(), json!(true));
    }
    if let Some(loc) = locator_of(ctx, n) {
        let ord = loc.get("index").and_then(Value::as_u64).unwrap_or(0);
        d.insert("fingerprint".into(), json!(fingerprint(ctx, n, ord)));
        d.insert("locator".into(), loc);
    }
    m.insert("element".into(), Value::Object(d));
    m.insert("resolved".into(), json!(true));
    m
}

/// `behaviorOf`: guard, trigger, effect or order of a behaviour statement drawn as an edge.
fn behavior_of(ctx: &ToolContext, n: N) -> Option<Value> {
    let p = ctx.project;
    let owner = bm::owner_of(p, n)?;
    match bm::kind(p, n) {
        "succession" => {
            let a = bm::analyze(p, owner);
            let s = a.successions.iter().find(|s| s.statement == n)?;
            let mut o = json!({"type": "succession"});
            if let Some(g) = &s.guard {
                o["guard"] = json!(g);
            }
            if s.implied {
                o["implied"] = json!(true);
            }
            Some(o)
        }
        "transition" => {
            let a = bm::analyze(p, owner);
            let t = a.transitions.iter().find(|t| Some(t.statement) == n.el())?;
            let mut o = json!({"type": "transition"});
            for (k, v) in [
                ("trigger", &t.trigger),
                ("guard", &t.guard),
                ("effect", &t.effect),
            ] {
                if let Some(v) = v {
                    o[k] = json!(v);
                }
            }
            Some(o)
        }
        "flow" => {
            let a = bm::analyze(p, owner);
            let f = a.flows.iter().find(|f| Some(f.statement) == n.el())?;
            let ends = &p.ws.el(f.statement).ends;
            let mut o = json!({"type": "flow"});
            if let Some(i) = &f.item {
                o["item"] = json!(i);
            }
            o["from"] = json!(ends.first());
            o["to"] = json!(ends.last());
            Some(o)
        }
        "message" => {
            let i = bm::interaction_of(p, owner);
            let m = i.messages.iter().find(|m| Some(m.statement) == n.el())?;
            let mut o = json!({"type": "message"});
            if let Some(t) = &m.item_type {
                o["itemType"] = json!(t);
            }
            o["from"] = json!(m.from_participant);
            o["to"] = json!(m.to_participant);
            o["order"] = json!(m.order);
            o["unordered"] = json!(m.unordered);
            Some(o)
        }
        _ => None,
    }
}

// ---- route-fit.ts
type Bx = (f64, f64, f64, f64);

fn num(v: &Value, k: &str) -> Option<f64> {
    v.get(k).and_then(Value::as_f64)
}

fn on_border(p: (f64, f64), b: Bx, tol: f64) -> bool {
    let in_x = p.0 >= b.0 - tol && p.0 <= b.0 + b.2 + tol;
    let in_y = p.1 >= b.1 - tol && p.1 <= b.1 + b.3 + tol;
    in_x && in_y
        && ((p.0 - b.0).abs() <= tol
            || (p.0 - b.0 - b.2).abs() <= tol
            || (p.1 - b.1).abs() <= tol
            || (p.1 - b.1 - b.3).abs() <= tol)
}

fn through(p: (f64, f64), q: (f64, f64), b: Bx) -> bool {
    let (x0, y0, x1, y1) = (b.0 + 1.0, b.1 + 1.0, b.0 + b.2 - 1.0, b.1 + b.3 - 1.0);
    if x1 <= x0 || y1 <= y0 {
        return false;
    }
    p.0.max(q.0) > x0 && p.0.min(q.0) < x1 && p.1.max(q.1) > y0 && p.1.min(q.1) < y1
}

fn contains(o: Bx, i: Bx) -> bool {
    let t = 0.5;
    i.0 >= o.0 - t && i.1 >= o.1 - t && i.0 + i.2 <= o.0 + o.2 + t && i.1 + i.3 <= o.1 + o.3 + t
}

fn route_fits(pts: &[(f64, f64)], src: Bx, tgt: Bx) -> bool {
    if pts.len() < 2 {
        return false;
    }
    let eq = |a: f64, b: f64| (a - b).abs() < 0.01;
    if !pts
        .windows(2)
        .all(|w| eq(w[1].0, w[0].0) || eq(w[1].1, w[0].1))
    {
        return false;
    }
    if !on_border(pts[0], src, 1.5) || !on_border(pts[pts.len() - 1], tgt, 1.5) {
        return false;
    }
    let nested = contains(src, tgt) || contains(tgt, src);
    nested
        || (!pts.windows(2).any(|w| through(w[0], w[1], src))
            && !pts.windows(2).any(|w| through(w[0], w[1], tgt)))
}

/// How far from the border of its action a line may end at a pin: the pin (14 px) sits half outside.
const PIN_REACH: f64 = 8.5;

/// The ids of the stored lines whose saved route no longer joins their ends, so the editor draws
/// another one. A flow is drawn from pin to pin (#728) while the file names the actions: an end
/// at a pin may lie on the pin, just outside the action. A line that is not drawn is not told.
fn stale_routes(
    ctx: &ToolContext,
    r: &crate::resolve::Resolver,
    uri: &str,
    doc: &Value,
) -> Vec<String> {
    let by_id: HashMap<&str, &Value> = items(doc, "nodes")
        .iter()
        .map(|n| (n["id"].as_str().unwrap_or_default(), n))
        .collect();
    let ends = |e: &Value| {
        let at = |k: &str| abs_box(&by_id, e[k].as_str().unwrap_or_default(), 0);
        Some((at("source")?, at("target")?))
    };
    let points = |e: &Value| -> Vec<(f64, f64)> {
        items(e, "points")
            .iter()
            .filter_map(|p| Some((num(p, "x")?, num(p, "y")?)))
            .collect()
    };
    let suspects: Vec<&Value> = items(doc, "edges")
        .iter()
        .filter(|e| {
            let pts = points(e);
            pts.len() >= 2 && ends(e).is_some_and(|(s, t)| !route_fits(&pts, s, t))
        })
        .collect();
    if suspects.is_empty() {
        return Vec::new();
    }
    let res = super::diagram_model::resolve_doc(ctx, uri, doc);
    let vm = super::diagram_model::view_model(ctx, r, doc, &res);
    suspects
        .into_iter()
        .filter(|e| {
            let Some(l) = vm.edges.iter().find(|l| e["id"] == l.id.as_str()) else {
                return false;
            };
            let (at_s, at_t) = (
                e["source"] != l.source.as_str(),
                e["target"] != l.target.as_str(),
            );
            let (Some((s, t)), pts) = (ends(e), points(e)) else {
                return false;
            };
            let eq = |a: f64, b: f64| (a - b).abs() < 0.01;
            let reach = |pin: bool| if pin { PIN_REACH } else { 1.5 };
            let straight = pts
                .windows(2)
                .all(|w| eq(w[1].0, w[0].0) || eq(w[1].1, w[0].1));
            !((at_s || at_t)
                && straight
                && on_border(pts[0], s, reach(at_s))
                && on_border(pts[pts.len() - 1], t, reach(at_t)))
        })
        .filter_map(|e| e["id"].as_str().map(str::to_string))
        .collect()
}

fn abs_box(nodes: &HashMap<&str, &Value>, id: &str, depth: usize) -> Option<Bx> {
    let n = nodes.get(id)?;
    let (x, y, w, h) = (num(n, "x")?, num(n, "y")?, num(n, "w")?, num(n, "h")?);
    if depth > 100 {
        return None;
    }
    match n.get("parent").and_then(Value::as_str) {
        None => Some((x, y, w, h)),
        Some(p) => abs_box(nodes, p, depth + 1).map(|b| (b.0 + x, b.1 + y, w, h)),
    }
}

/// `describeDiagram`.
fn describe(ctx: &ToolContext, f: &File, doc: &Value) -> Map<String, Value> {
    let res = resolve_diagram(ctx, f, doc);
    let id_of = |i: &Value| i["id"].as_str().unwrap_or_default().to_string();
    let nodes_all = items(doc, "nodes");
    let edges_all = items(doc, "edges");
    // With swimlanes on, the lanes as drawn and the lane of each node (add-action-swimlanes D226).
    let (lanes, lane_of) = super::diagram_model::lanes_of(ctx, doc, &res).unzip();
    let lane_of: HashMap<String, String> = lane_of.unwrap_or_default();
    let nodes: Vec<Value> = nodes_all
        .iter()
        .take(MAX_NODES)
        .map(|n| {
            let id = id_of(n);
            let mut o = describe_item(ctx, &id, res.get(&id).copied().flatten());
            if let Some(l) = lane_of.get(&id) {
                o.insert("lane".into(), json!(l));
            }
            for k in ["parent", "x", "y", "w", "h", "collapsed"] {
                if let Some(v) = n.get(k) {
                    o.insert(k.into(), v.clone());
                }
            }
            Value::Object(o)
        })
        .collect();
    let by_id: HashMap<&str, &Value> = nodes_all
        .iter()
        .map(|n| (n["id"].as_str().unwrap_or_default(), n))
        .collect();
    let edges: Vec<Value> = edges_all
        .iter()
        .take(MAX_EDGES)
        .map(|e| {
            let id = id_of(e);
            let mut o = describe_item(ctx, &id, res.get(&id).copied().flatten());
            o.insert("source".into(), e["source"].clone());
            o.insert("target".into(), e["target"].clone());
            if let Some(pts) = e
                .get("points")
                .and_then(Value::as_array)
                .filter(|p| !p.is_empty())
            {
                o.insert("points".into(), Value::Array(pts.clone()));
                let ps: Vec<(f64, f64)> = pts
                    .iter()
                    .map(|p| {
                        (
                            num(p, "x").unwrap_or(f64::NAN),
                            num(p, "y").unwrap_or(f64::NAN),
                        )
                    })
                    .collect();
                let sb = abs_box(&by_id, e["source"].as_str().unwrap_or_default(), 0);
                let tb = abs_box(&by_id, e["target"].as_str().unwrap_or_default(), 0);
                if let (Some(sb), Some(tb)) = (sb, tb) {
                    if !ps.iter().all(|p| p.0.is_finite() && p.1.is_finite())
                        || !route_fits(&ps, sb, tb)
                    {
                        o.insert("routeStale".into(), json!(true));
                    }
                }
            }
            if let Some(l) = e.get("label") {
                o.insert("label".into(), l.clone());
            }
            if let Some(b) = res
                .get(&id)
                .copied()
                .flatten()
                .and_then(|n| behavior_of(ctx, n))
            {
                o.insert("behavior".into(), b);
            }
            Value::Object(o)
        })
        .collect();
    let unresolved_all: Vec<&Value> = nodes_all
        .iter()
        .chain(edges_all)
        .filter(|i| {
            res.get(i["id"].as_str().unwrap_or_default())
                .copied()
                .flatten()
                .is_none()
        })
        .collect();
    let unresolved: Vec<Value> = unresolved_all
        .iter()
        .take(MAX_UNRESOLVED)
        .map(|i| {
            let mut m = Map::new();
            m.insert("id".into(), i["id"].clone());
            for k in ["ref", "locator"] {
                if let Some(v) = i.get(k) {
                    m.insert(k.into(), v.clone());
                }
            }
            Value::Object(m)
        })
        .collect();
    let mut out = Map::new();
    out.insert("kind".into(), doc["kind"].clone());
    out.insert("root".into(), doc["root"].clone());
    // The stored `sources` go stale when an element's package moves to another file.
    let mut live: Vec<String> = res
        .values()
        .copied()
        .flatten()
        .filter(|n| n.el().is_some())
        .map(|n| super::diagram_model::source_file(ctx, n))
        .collect();
    live.sort();
    live.dedup();
    out.insert(
        "sources".into(),
        if live.is_empty() {
            doc["sources"].clone()
        } else {
            json!(live)
        },
    );
    let mut cut = Vec::new();
    if nodes_all.len() > nodes.len() {
        cut.push(format!(
            "{} nodes (showing the first {})",
            nodes_all.len(),
            nodes.len()
        ));
    }
    if edges_all.len() > edges.len() {
        cut.push(format!(
            "{} edges (showing the first {})",
            edges_all.len(),
            edges.len()
        ));
    }
    if unresolved_all.len() > unresolved.len() {
        cut.push(format!(
            "{} unresolved items (listing the first {})",
            unresolved_all.len(),
            unresolved.len()
        ));
    }
    out.insert("nodes".into(), Value::Array(nodes));
    out.insert("edges".into(), Value::Array(edges));
    out.insert("unresolved".into(), Value::Array(unresolved));
    if let Some(l) = lanes {
        out.insert("lanes".into(), Value::Array(l));
    }
    if doc["kind"] == "sequence" {
        let root = doc["root"].as_str().unwrap_or_default();
        let root_el = nodes_all
            .iter()
            .find(|n| n["ref"].as_str() == Some(root))
            .and_then(|n| {
                res.get(n["id"].as_str().unwrap_or_default())
                    .copied()
                    .flatten()
            })
            .and_then(N::el)
            .or_else(|| ctx.project.ws.with_qualified_name(root).first().copied());
        if let Some(r) = root_el {
            let mut id_of: HashMap<N, &str> = HashMap::new();
            for e in edges_all {
                if let Some(x) = res
                    .get(e["id"].as_str().unwrap_or_default())
                    .copied()
                    .flatten()
                {
                    id_of.insert(x, e["id"].as_str().unwrap_or_default());
                }
            }
            let msgs: Vec<Value> = bm::interaction_of(ctx.project, r)
                .messages
                .iter()
                .map(|m| {
                    let mut o = Map::new();
                    if let Some(id) = id_of.get(&N::El(m.statement)) {
                        o.insert("id".into(), json!(id));
                    }
                    if let Some(n) = &m.name {
                        o.insert("name".into(), json!(n));
                    }
                    if let Some(t) = &m.item_type {
                        o.insert("itemType".into(), json!(t));
                    }
                    o.insert("from".into(), json!(m.from_participant));
                    o.insert("to".into(), json!(m.to_participant));
                    o.insert("order".into(), json!(m.order));
                    o.insert("unordered".into(), json!(m.unordered));
                    Value::Object(o)
                })
                .collect();
            out.insert("messages".into(), Value::Array(msgs));
        }
    }
    if !cut.is_empty() {
        out.insert(
            "note".into(),
            json!(format!("Truncated: the diagram has {}.", cut.join(" and "))),
        );
    }
    out
}

// ---------------------------------------------------------------- read tools

fn list(ctx: &ToolContext) -> Handled {
    let all = files(ctx);
    let diagrams: Vec<Value> = all
        .iter()
        .take(FILE_CAP)
        .map(|f| match &f.doc {
            Err(p) => json!({"path": f.path, "parses": false, "open": false, "problems": [p]}),
            Ok(d) => {
                let unresolved = describe(ctx, f, d)["unresolved"].as_array().map_or(0, Vec::len);
                let mut m = json!({"path": f.path, "kind": d["kind"], "root": d["root"], "nodeCount": items(d, "nodes").len(), "parses": true, "open": false});
                if d["style"]["swimlanes"] == true {
                    m["swimlanes"] = json!(true);
                }
                if unresolved > 0 {
                    m["unresolved"] = json!(unresolved);
                }
                m
            }
        })
        .collect();
    if all.len() > FILE_CAP {
        return json_out(
            json!({"diagrams": diagrams, "note": format!("Showing the first {FILE_CAP} of {} diagrams (sorted by path).", all.len())}),
        );
    }
    json_out(json!({"diagrams": diagrams}))
}

fn read(ctx: &ToolContext, a: &Value) -> Handled {
    let path = checked_path(a)?;
    let f = load(ctx, &path)?;
    let doc = f.doc.clone().unwrap_or_default();
    if a["includeImage"].as_bool() == Some(true) {
        return Err(needs_editor("sysml_read_diagram"));
    }
    let mut out = Map::new();
    out.insert("path".into(), json!(path));
    out.insert("open".into(), json!(false));
    out.insert("unsaved".into(), json!(false));
    out.extend(describe(ctx, &f, &doc));
    let known: HashSet<String> = out["edges"]
        .as_array()
        .map(|a| {
            a.iter()
                .filter_map(|e| e["id"].as_str().map(str::to_string))
                .collect()
        })
        .unwrap_or_default();
    let lines = line_ids(ctx, &f.uri, &doc);
    let derived = super::diagram_model::derived_edges(ctx, &f.uri, &doc, &known);
    let pins = super::diagram_model::pin_nodes(ctx, &doc, &resolve_diagram(ctx, &f, &doc));
    // A Sequence View's root node is drawn as the context box: selectable, not a node to move or remove (#833).
    let context = (doc["kind"] == "sequence")
        .then(|| {
            let res = resolve_diagram(ctx, &f, &doc);
            let rv = crate::resolve::Resolver::new(&ctx.project.ws);
            super::diagram_model::view_model(ctx, &rv, &doc, &res).context
        })
        .flatten();
    if let (Some(c), Some(Value::Array(nodes))) = (context, out.get_mut("nodes")) {
        if let Some(Value::Object(o)) = nodes.iter_mut().find(|n| n["id"].as_str() == Some(&c)) {
            o.insert("context".into(), json!(true));
        }
    }
    if let Some(Value::Array(nodes)) = out.get_mut("nodes") {
        for (id, derived, attached, el) in pins {
            if derived {
                nodes.push(json!({"id": id, "type": "node", "pin": true, "derived": true, "attachedTo": attached, "element": el, "resolved": true}));
            } else if let Some(Value::Object(o)) =
                nodes.iter_mut().find(|n| n["id"].as_str() == Some(&id))
            {
                o.insert("pin".into(), json!(true));
                o.insert("attachedTo".into(), json!(attached));
            }
        }
    }
    if let Some(Value::Array(edges)) = out.get_mut("edges") {
        edges.extend(derived);
    }
    out.insert("crossings".into(), saved_crossings(&doc, &lines));
    json_out(Value::Object(out))
}

/// How many of the lines `ids` have a stored route, which crossings can be counted from (#896).
fn routed_lines(doc: &Value, ids: &HashSet<String>) -> usize {
    let has_route = |v: &Value| v["points"].as_array().is_some_and(|a| a.len() >= 2);
    let derived = &doc["derivedEdges"];
    let stored: HashSet<&str> = items(doc, "edges")
        .iter()
        .filter(|e| has_route(e))
        .filter_map(|e| e["id"].as_str())
        .collect();
    ids.iter()
        .filter(|id| stored.contains(id.as_str()) || has_route(&derived[id.as_str()]))
        .count()
}

/// The ids of the lines of a diagram: the stored ones and those derived from the model.
fn line_ids(ctx: &ToolContext, uri: &str, doc: &Value) -> HashSet<String> {
    let mut ids: HashSet<String> = items(doc, "edges")
        .iter()
        .filter_map(|e| e["id"].as_str().map(str::to_string))
        .collect();
    let derived = super::diagram_model::derived_edges(ctx, uri, doc, &ids);
    ids.extend(
        derived
            .iter()
            .filter_map(|e| e["id"].as_str().map(str::to_string)),
    );
    ids
}

/// The crossings of the saved routes (stored lines and the saved routes of derived lines), as the
/// editor counts them. `measuredWhileOpen` is false: the editor's own measurement is current only
/// while the diagram is open. A diagram without lines has 0; one whose lines have no stored route
/// is not measured (`count` null); with routes for only some, the count covers those and says so.
fn saved_crossings(doc: &Value, lines: &HashSet<String>) -> Value {
    let routed = routed_lines(doc, lines);
    if routed == 0 && !lines.is_empty() {
        return json!({"count": null, "measured": false, "lines": [], "measuredWhileOpen": false, "source": "saved routes",
            "note": "not measured: the diagram stores no route for its lines. Open it in the editor to measure its crossings."});
    }
    fn pts(v: &Value) -> Vec<(f64, f64)> {
        v["points"]
            .as_array()
            .map(|a| {
                a.iter()
                    .filter_map(|p| Some((p["x"].as_f64()?, p["y"].as_f64()?)))
                    .collect()
            })
            .unwrap_or_default()
    }
    let mut routes: Vec<(String, Vec<(f64, f64)>)> = items(doc, "edges")
        .iter()
        .filter_map(|e| Some((e["id"].as_str()?.to_string(), pts(e))))
        .filter(|(_, p)| p.len() >= 2)
        .collect();
    // A saved route of a line the model no longer derives is not drawn, so it crosses nothing.
    if let Some(de) = doc.get("derivedEdges").and_then(Value::as_object) {
        for (id, l) in de {
            let p = pts(l);
            if p.len() >= 2 && lines.contains(id) {
                routes.push((id.clone(), p));
            }
        }
    }
    let pairs = crate::diagram::check::crossing_pairs(&routes);
    let listed: Vec<Value> = pairs
        .iter()
        .take(200)
        .map(|(a, b)| json!({"a": a, "b": b, "aId": a, "bId": b}))
        .collect();
    let mut out = json!({"count": pairs.len(), "lines": listed, "measuredWhileOpen": false, "source": "saved routes"});
    if routed < lines.len() {
        out["note"] = json!(format!("partly measured: only {routed} of {} lines have a stored route, and the count covers those alone. Open the diagram in the editor to measure all its crossings.", lines.len()));
    }
    out
}

fn shown_in(ctx: &ToolContext, a: &Value) -> Handled {
    let p = ctx.project;
    let qn = a["element"].as_str().unwrap_or_default();
    let el = p.ws.with_qualified_name(qn).first().copied().ok_or_else(|| {
        format!("No element with qualified name \"{qn}\". Use sysml_get_element_tree to find qualified names.")
    })?;
    let mut diagrams = Vec::new();
    for f in files(ctx) {
        let Ok(doc) = &f.doc else { continue };
        let res = resolve_diagram(ctx, &f, doc);
        let hit = items(doc, "nodes").iter().find(|n| {
            res.get(n["id"].as_str().unwrap_or_default())
                .copied()
                .flatten()
                == Some(N::El(el))
        });
        if let Some(n) = hit {
            diagrams.push(json!({"path": f.path, "itemId": n["id"]}));
        }
    }
    let mut tables = Vec::new();
    let kind = &p.ws.el(el).kind;
    if kind == "requirement" || kind == "requirement def" {
        let mut o = p.ws.owner(el);
        while let Some(x) = o {
            let e = p.ws.el(x);
            if e.kind == "package" && e.qualified_name.is_some() {
                tables.push(json!({"kind": "requirements", "scope": e.qualified_name}));
                break;
            }
            o = p.ws.owner(x);
        }
    }
    json_out(json!({"element": qn, "diagrams": diagrams, "tables": tables}))
}

// ---------------------------------------------------------------- document edits (style.ts, visibility.ts)

fn obj(v: &Value, k: &str) -> Map<String, Value> {
    v.get(k)
        .and_then(Value::as_object)
        .cloned()
        .unwrap_or_default()
}

/// Replace the diagram style; an empty style is removed.
fn with_style(doc: &Value, style: Map<String, Value>) -> Value {
    let mut d = doc.clone();
    let m = d.as_object_mut().expect("diagram object");
    m.remove("style");
    if !style.is_empty() {
        m.insert("style".into(), Value::Object(style));
    }
    d
}

pub(super) fn patch_style(doc: &Value, patch: &[(&str, Option<Value>)]) -> Option<Value> {
    let old = obj(doc, "style");
    let mut style = old.clone();
    for (k, v) in patch {
        match v {
            None => {
                style.remove(*k);
            }
            Some(v) => {
                style.insert((*k).into(), v.clone());
            }
        }
    }
    (style != old).then(|| with_style(doc, style))
}

pub(super) fn aspects_of(doc: &Value) -> Vec<(String, Vec<String>)> {
    doc["style"]["aspects"]
        .as_object()
        .map(|m| {
            m.iter()
                .filter(|(_, v)| v.is_array())
                .map(|(k, v)| (k.clone(), strs(v)))
                .collect()
        })
        .unwrap_or_default()
}

pub(super) fn active_aspect(doc: &Value) -> Option<String> {
    let n = doc["style"]["activeAspect"].as_str()?;
    aspects_of(doc)
        .iter()
        .any(|(k, _)| k == n)
        .then(|| n.to_string())
}

fn apply_aspect(doc: &Value, name: Option<&str>) -> Option<Value> {
    let mut style = obj(doc, "style");
    match name {
        None => {
            style.remove("activeAspect")?;
            Some(with_style(doc, style))
        }
        Some(n) => {
            if !aspects_of(doc).iter().any(|(k, _)| k == n)
                || style.get("activeAspect").and_then(Value::as_str) == Some(n)
            {
                return None;
            }
            style.insert("activeAspect".into(), json!(n));
            Some(with_style(doc, style))
        }
    }
}

pub(super) fn flagged(n: &Value, flag: &str) -> bool {
    n["style"][flag] == Value::Bool(true)
}

fn set_node_flag(doc: &Value, ids: &[String], flag: &str, on: bool) -> Option<Value> {
    let mut changed = false;
    let nodes: Vec<Value> = items(doc, "nodes")
        .iter()
        .map(|n| {
            let id = n["id"].as_str().unwrap_or_default();
            if !ids.iter().any(|i| i == id) || flagged(n, flag) == on {
                return n.clone();
            }
            changed = true;
            let mut next = obj(n, "style");
            if on {
                next.insert(flag.into(), json!(true));
            } else {
                next.remove(flag);
            }
            let mut m = n.as_object().cloned().unwrap_or_default();
            m.remove("style");
            if !next.is_empty() {
                m.insert("style".into(), Value::Object(next));
            }
            Value::Object(m)
        })
        .collect();
    changed.then(|| {
        let mut d = doc.clone();
        d["nodes"] = Value::Array(nodes);
        d
    })
}

fn is_color(c: &str) -> bool {
    if let Some(h) = c.strip_prefix('#') {
        return matches!(h.len(), 3 | 4 | 6 | 8) && h.chars().all(|x| x.is_ascii_hexdigit());
    }
    (3..=20).contains(&c.len()) && c.chars().all(|x| x.is_ascii_alphabetic())
}

/// A node style patch value: unchanged, cleared or set.
#[derive(Clone)]
enum Pv {
    Keep,
    Clear,
    Set(String),
}

fn node_style_of(n: &Value) -> (Option<String>, Option<String>, Option<String>, bool) {
    let s = &n["style"];
    let col = |v: &Value| v.as_str().filter(|c| is_color(c)).map(str::to_string);
    let font = &s["font"];
    (
        col(&s["fill"]),
        col(&s["line"]),
        if font.is_object() {
            col(&font["color"])
        } else {
            None
        },
        font.is_object() && font["bold"] == Value::Bool(true),
    )
}

fn apply_node_style(
    doc: &Value,
    ids: &[String],
    fill: &Pv,
    line: &Pv,
    font: &Pv,
    bold: Option<bool>,
) -> Option<Value> {
    let mut changed = false;
    let nodes: Vec<Value> = items(doc, "nodes")
        .iter()
        .map(|n| {
            if !ids.iter().any(|i| Some(i.as_str()) == n["id"].as_str()) {
                return n.clone();
            }
            let cur = node_style_of(n);
            let mut next = cur.clone();
            let upd = |slot: &mut Option<String>, p: &Pv| match p {
                Pv::Keep => {}
                Pv::Clear => *slot = None,
                Pv::Set(s) => *slot = Some(s.clone()),
            };
            upd(&mut next.0, fill);
            upd(&mut next.1, line);
            upd(&mut next.2, font);
            if let Some(b) = bold {
                next.3 = b;
            }
            if next == cur {
                return n.clone();
            }
            changed = true;
            let mut kept = obj(n, "style");
            kept.remove("fill");
            kept.remove("line");
            kept.remove("font");
            if let Some(f) = &next.0 {
                kept.insert("fill".into(), json!(f));
            }
            if let Some(l) = &next.1 {
                kept.insert("line".into(), json!(l));
            }
            if next.2.is_some() || next.3 {
                let mut fo = Map::new();
                if let Some(c) = &next.2 {
                    fo.insert("color".into(), json!(c));
                }
                if next.3 {
                    fo.insert("bold".into(), json!(true));
                }
                kept.insert("font".into(), Value::Object(fo));
            }
            let mut m = n.as_object().cloned().unwrap_or_default();
            m.remove("style");
            if !kept.is_empty() {
                m.insert("style".into(), Value::Object(kept));
            }
            Value::Object(m)
        })
        .collect();
    changed.then(|| {
        let mut d = doc.clone();
        d["nodes"] = Value::Array(nodes);
        d
    })
}

fn frame_of(doc: &Value) -> Option<Value> {
    let f = doc.get("frame").filter(|f| f.is_object())?;
    let clean = |k: &str| {
        f[k].as_str()
            .map(str::trim)
            .filter(|s| !s.is_empty())
            .map(str::to_string)
    };
    let (title, kind, legend) = (clean("title"), clean("kind"), clean("legend"));
    if title.is_none() && kind.is_none() && legend.is_none() {
        return None;
    }
    let mut m = Map::new();
    if let Some(t) = title {
        m.insert("title".into(), json!(t));
    }
    if let Some(k) = kind {
        m.insert("kind".into(), json!(k));
    }
    if let Some(l) = legend {
        m.insert("legend".into(), json!(l));
    }
    Some(Value::Object(m))
}

fn apply_frame(doc: &Value, frame: Option<Value>) -> Option<Value> {
    let next = frame.and_then(|f| frame_of(&json!({ "frame": f })));
    if next == frame_of(doc) {
        return None;
    }
    let mut d = doc.clone();
    let m = d.as_object_mut()?;
    m.remove("frame");
    if let Some(n) = next {
        m.insert("frame".into(), n);
    }
    Some(d)
}

fn banner_of(doc: &Value) -> Option<String> {
    doc["banner"]
        .as_str()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(str::to_string)
}

fn apply_banner(doc: &Value, text: &str) -> Option<Value> {
    let next = Some(text.trim().to_string()).filter(|s| !s.is_empty());
    if next == banner_of(doc) {
        return None;
    }
    let mut d = doc.clone();
    let m = d.as_object_mut()?;
    m.remove("banner");
    if let Some(n) = next {
        m.insert("banner".into(), json!(n));
    }
    Some(d)
}

// ---------------------------------------------------------------- write tools

/// What `svc.edit` does to a closed diagram: apply `change` to the file's document; the result of
/// the tool and, when something changed, the plan with the new text of the file.
/// `wrote`: how a write was applied and the diagram as it is now (a summary unless `full`).
fn wrote(
    ctx: &ToolContext,
    f: &File,
    path: &str,
    applied: &str,
    doc: &Value,
    extra: Vec<(&'static str, Value)>,
    full: bool,
) -> Map<String, Value> {
    let note = if applied == "file" {
        "Written to the diagram file (it is not open in an editor)."
    } else {
        "Nothing changed: the diagram already matched the request (for a layout of a diagram that is not open, it stores no positions to clear; they are computed when it is opened)."
    };
    let d = describe(ctx, f, doc);
    let diagram = if full {
        Value::Object(d.clone())
    } else {
        let mut m = Map::new();
        m.insert("kind".into(), d["kind"].clone());
        m.insert("root".into(), d["root"].clone());
        m.insert("nodeCount".into(), json!(items(doc, "nodes").len()));
        m.insert("edgeCount".into(), json!(items(doc, "edges").len()));
        if d["unresolved"].as_array().is_some_and(|u| !u.is_empty()) {
            m.insert("unresolved".into(), d["unresolved"].clone());
        }
        if let Some(n) = d.get("note") {
            m.insert("note".into(), n.clone());
        }
        if let Some(l) = d.get("lanes") {
            m.insert("lanes".into(), l.clone());
        }
        m.insert(
            "summary".into(),
            json!("Pass `full: true` or call sysml_read_diagram for every node and edge."),
        );
        Value::Object(m)
    };
    let mut out = Map::new();
    out.insert("path".into(), json!(path));
    out.insert("applied".into(), json!(applied));
    out.insert("note".into(), json!(note));
    for (k, v) in extra {
        out.insert(k.into(), v);
    }
    out.insert("diagram".into(), diagram);
    out
}

fn edit(
    ctx: &ToolContext,
    path: &str,
    label: &str,
    change: impl FnOnce(&File, &Value) -> Result<Option<Value>, String>,
    extra: impl FnOnce(&Value) -> Vec<(&'static str, Value)>,
    full: bool,
) -> Handled {
    let f = load(ctx, path)?;
    let cur = f.doc.clone().unwrap_or_default();
    let next = change(&f, &cur)?;
    let (applied, doc) = match &next {
        Some(d) => ("file", d.clone()),
        None => ("none", cur.clone()),
    };
    let out = wrote(ctx, &f, path, applied, &doc, extra(&doc), full);
    let plan = next.map(|d| Plan {
        description: label.to_string(),
        diagram_updates: vec![DiagramUpdate {
            uri: f.uri.clone(),
            text: serialize_v1(&d),
        }],
        sources: vec![source_of(&f.uri, &f.text)],
        ..Plan::default()
    });
    Ok((Out::Json(Value::Object(out)), plan))
}

fn check_direction(dir: Option<&Value>) -> Result<(), String> {
    match dir {
        Some(d) if !matches!(d.as_str(), Some("down" | "right" | "left" | "up")) => {
            Err("direction must be \"down\", \"right\", \"left\" or \"up\".".into())
        }
        _ => Ok(()),
    }
}

/// The layout is computed by the diagram view in the editor, never by the core, so a diagram that
/// is not open cannot be laid out. It answers with that and changes nothing (#741, #728 item 6)
/// instead of clearing the stored positions.
fn layout(ctx: &ToolContext, a: &Value) -> Handled {
    writable(ctx)?;
    let dir = a.get("direction");
    check_direction(dir)?;
    check_strategy(a.get("strategy"))?;
    check_groups(a.get("groups"))?;
    if a.get("swimlanes").is_some_and(|v| !v.is_boolean()) {
        return Err("swimlanes must be true or false.".into());
    }
    let path = checked_path(a)?;
    let f = load(ctx, &path)?;
    let named = a.get("strategy").is_some_and(|s| s != "auto");
    let stored = f.doc.as_ref().ok().and_then(|d| d.get("groups"));
    let groups = a.get("groups").or(stored).and_then(Value::as_array);
    if named && groups.is_some_and(|g| !g.is_empty()) {
        return Err(crate::diagram::groups::GROUPS_WIN.into());
    }
    Err(format!(
        "sysml_layout_diagram needs {path} open in the diagram editor: the automatic layout is computed by the editor's diagram view. Nothing was changed. Open the diagram (for example with sysml_ui_diagram and gesture {{\"kind\":\"flush\"}}), then call the tool again."
    ))
}

/// `strategy` of `sysml_layout_diagram`: `auto`, a strategy of the automatic layout or an algorithm
/// of a group (D216, D217). The TypeScript side has the same words.
fn check_strategy(s: Option<&Value>) -> Result<(), String> {
    let Some(v) = s else { return Ok(()) };
    let name = v.as_str().unwrap_or_default();
    if name == "auto" || crate::diagram::groups::is_strategy(name) {
        return Ok(());
    }
    Err(crate::diagram::groups::unknown_strategy(name))
}

/// `groups` of `sysml_layout_diagram`: a list of groups with an `id` and `members`.
fn check_groups(g: Option<&Value>) -> Result<(), String> {
    let Some(v) = g else { return Ok(()) };
    let Some(list) = v.as_array() else {
        return Err("`groups` must be a list of { id, members, title?, layout?, hull? }; [] removes the groups.".into());
    };
    let mut seen = std::collections::HashSet::new();
    for x in list {
        let id = x
            .get("id")
            .and_then(Value::as_str)
            .filter(|i| !i.is_empty());
        let members = x.get("members").and_then(Value::as_array);
        let (Some(id), Some(_)) = (id, members) else {
            return Err("Every group needs an `id` (text) and `members` (a list of node ids and group ids).".into());
        };
        if !seen.insert(id) {
            return Err(format!("Group id \"{id}\" is used twice."));
        }
    }
    Ok(())
}

fn aspect(ctx: &ToolContext, a: &Value) -> Handled {
    writable(ctx)?;
    let path = checked_path(a)?;
    let action = a["action"].as_str().unwrap_or_default();
    if action != "apply" && action != "clear" {
        return Err("action must be apply or clear.".into());
    }
    let name = a.get("name").and_then(Value::as_str);
    if action == "apply" && name.is_none_or(|n| n.trim().is_empty()) {
        return Err("apply needs the `name` of an aspect.".into());
    }
    let mut aspects: Vec<String> = Vec::new();
    let r = edit(
        ctx,
        &path,
        if action == "apply" {
            "Apply Aspect"
        } else {
            "Clear Aspect"
        },
        |_, cur| {
            aspects = aspects_of(cur).into_iter().map(|x| x.0).collect();
            if action == "apply" && !aspects.iter().any(|x| Some(x.as_str()) == name) {
                let list = if aspects.is_empty() {
                    " The diagram has no aspects.".to_string()
                } else {
                    format!(
                        " Aspects: {}.",
                        aspects
                            .iter()
                            .take(20)
                            .cloned()
                            .collect::<Vec<_>>()
                            .join(", ")
                    )
                };
                return Err(format!(
                    "No aspect named \"{}\" in {path}.{list}",
                    name.unwrap_or_default()
                ));
            }
            Ok(apply_aspect(
                cur,
                if action == "apply" { name } else { None },
            ))
        },
        |doc| {
            vec![
                ("edit", json!("layout")),
                ("layoutNote", json!(LAYOUT_NOTE)),
                ("aspects", json!([])),
                (
                    "activeAspect",
                    active_aspect(doc).map_or(Value::Null, Value::from),
                ),
            ]
        },
        a["full"] == true,
    )?;
    // `aspects` is the list read before the change.
    let (Out::Json(mut v), plan) = r else {
        unreachable!("diagram tools return JSON")
    };
    v["aspects"] = json!(aspects);
    Ok((Out::Json(v), plan))
}

fn remove(ctx: &ToolContext, a: &Value) -> Handled {
    writable(ctx)?;
    let path = checked_path(a)?;
    let ids = strs(&a["ids"]);
    if ids.len() > ID_CAP {
        return Err(format!("At most {ID_CAP} ids per call; split the request."));
    }
    let mut unknown: Vec<String> = Vec::new();
    let mut removed = 0usize;
    let r = edit(
        ctx,
        &path,
        "Remove from Diagram",
        |f, doc| {
            let known: HashSet<&str> = items(doc, "nodes")
                .iter()
                .chain(items(doc, "edges"))
                .filter_map(|i| i["id"].as_str())
                .collect();
            let res = resolve_diagram(ctx, f, doc);
            let rv = crate::resolve::Resolver::new(&ctx.project.ws);
            let vm = super::diagram_model::view_model(ctx, &rv, doc, &res);
            let mut by_name: HashMap<String, String> = HashMap::new();
            for (id, _, _) in &vm.nodes {
                if !known.contains(id.as_str()) {
                    continue;
                }
                if let Some(q) = res.get(id).copied().flatten().and_then(|e| qn_of(ctx, e)) {
                    by_name.entry(q.to_string()).or_insert_with(|| id.clone());
                }
            }
            unknown = ids
                .iter()
                .filter(|i| !known.contains(i.as_str()) && !by_name.contains_key(*i))
                .cloned()
                .collect();
            if unknown.len() == ids.len() {
                return Err(format!(
                    "No node or edge with id or qualified name {} in {path}. Use sysml_read_diagram to see the ids.",
                    unknown.iter().take(10).cloned().collect::<Vec<_>>().join(", ")
                ));
            }
            let resolved: Vec<String> = ids
                .iter()
                .filter_map(|i| {
                    if known.contains(i.as_str()) {
                        Some(i.clone())
                    } else {
                        by_name.get(i).cloned()
                    }
                })
                .collect();
            let d = super::diagram_model::remove_items_repointing(
                ctx,
                &rv,
                &f.uri,
                doc,
                &resolved,
                Some(&vm),
                a["keepMembers"] == true,
            );
            removed = items(doc, "nodes").len() - items(&d, "nodes").len()
                + items(doc, "edges").len()
                - items(&d, "edges").len();
            Ok(Some(d))
        },
        |_| Vec::new(),
        a["full"] == true,
    )?;
    let (Out::Json(mut v), plan) = r else {
        unreachable!("diagram tools return JSON")
    };
    v["removed"] = json!(removed);
    if !unknown.is_empty() {
        v["unknownIds"] = json!(unknown);
    }
    Ok((Out::Json(v), plan))
}

fn view(ctx: &ToolContext, a: &Value) -> Handled {
    writable(ctx)?;
    let path = checked_path(a)?;
    let ids = |k: &str| -> Result<Vec<String>, String> {
        let v = strs(&a[k]);
        if v.len() > ELEMENT_CAP {
            return Err(format!("At most {ELEMENT_CAP} ids in {k}."));
        }
        Ok(v)
    };
    let steps: [(&str, &str, bool); 6] = [
        ("hide", "hidden", true),
        ("show", "hidden", false),
        ("fade", "faded", true),
        ("unfade", "faded", false),
        ("pin", "pinned", true),
        ("unpin", "pinned", false),
    ];
    let mut lists: Vec<(Vec<String>, &str, bool)> = Vec::new();
    for (k, flag, on) in steps {
        lists.push((ids(k)?, flag, on));
    }
    let icons = a.get("icons").and_then(Value::as_bool);
    let inherited = a.get("inheritedMembers").and_then(Value::as_bool);
    let expose = a.get("expose").and_then(Value::as_str);
    let frame = a.get("frame");
    let banner = a.get("banner").and_then(Value::as_str);
    let swimlanes = a.get("swimlanes").and_then(Value::as_bool);
    let style_in = a.get("style");
    if let Some(s) = style_in {
        if strs(&s["nodes"]).len() > ELEMENT_CAP {
            return Err("style needs `nodes`, an array of node ids.".into());
        }
    }
    let show_all = a["showAllHidden"] == true;
    let stop = a["stopExposing"] == true;
    if expose.is_none()
        && frame.is_none()
        && banner.is_none()
        && style_in.is_none()
        && swimlanes.is_none()
        && lists.iter().all(|l| l.0.is_empty())
        && icons.is_none()
        && inherited.is_none()
        && !show_all
        && !stop
    {
        return Err("Give at least one change: hide, show, fade, unfade, pin, unpin, showAllHidden, icons, inheritedMembers, expose, stopExposing, frame, banner, swimlanes or style.".into());
    }
    let added = std::cell::Cell::new(0usize);
    let uri = load(ctx, &path)?.uri;
    edit(
        ctx,
        &path,
        "Diagram View",
        |f, doc| {
            let known: HashSet<&str> = items(doc, "nodes")
                .iter()
                .filter_map(|n| n["id"].as_str())
                .collect();
            let unknown: Vec<&String> = lists
                .iter()
                .flat_map(|l| l.0.iter())
                .filter(|i| !known.contains(i.as_str()))
                .collect();
            if !unknown.is_empty() {
                return Err(format!(
                    "No node with id {} in {path}. Use sysml_read_diagram to see the ids.",
                    unknown
                        .iter()
                        .take(10)
                        .map(|s| s.as_str())
                        .collect::<Vec<_>>()
                        .join(", ")
                ));
            }
            let mut cur = doc.clone();
            for (l, flag, on) in &lists {
                cur = set_node_flag(&cur, l, flag, *on).unwrap_or(cur);
            }
            if show_all {
                let hidden: Vec<String> = items(&cur, "nodes")
                    .iter()
                    .filter(|n| flagged(n, "hidden"))
                    .filter_map(|n| n["id"].as_str().map(str::to_string))
                    .collect();
                cur = set_node_flag(&cur, &hidden, "hidden", false).unwrap_or(cur);
            }
            let mut patch: Vec<(&str, Option<Value>)> = Vec::new();
            if let Some(i) = icons {
                patch.push(("icons", i.then_some(json!(true))));
            }
            if let Some(i) = inherited {
                patch.push(("hideInherited", (!i).then_some(json!(true))));
            }
            if let Some(n) = patch_style(&cur, &patch) {
                cur = n;
            }
            if let Some(on) = swimlanes {
                if doc["kind"] != "actionFlow" {
                    return Err("swimlanes is for Action Flow views.".into());
                }
                cur = patch_style(&cur, &[("swimlanes", Some(json!(on)))]).unwrap_or(cur);
            }
            if stop {
                cur = patch_style(&cur, &[("expose", None), ("recursive", None)]).unwrap_or(cur);
            }
            if let Some(f) = frame {
                let title = f
                    .get("title")
                    .and_then(Value::as_str)
                    .filter(|t| !t.trim().is_empty());
                let fr = title.map(|t| {
                    let mut m = Map::new();
                    m.insert("title".into(), json!(t));
                    if let Some(k) = f
                        .get("kind")
                        .and_then(Value::as_str)
                        .filter(|k| !k.trim().is_empty())
                    {
                        m.insert("kind".into(), json!(k));
                    }
                    if let Some(l) = f
                        .get("legend")
                        .and_then(Value::as_str)
                        .filter(|l| !l.trim().is_empty())
                    {
                        m.insert("legend".into(), json!(l));
                    }
                    Value::Object(m)
                });
                cur = apply_frame(&cur, fr).unwrap_or(cur);
            }
            if let Some(b) = banner {
                cur = apply_banner(&cur, b).unwrap_or(cur);
            }
            if let Some(s) = style_in {
                let nodes = strs(&s["nodes"]);
                let missing: Vec<&String> = nodes
                    .iter()
                    .filter(|i| !known.contains(i.as_str()))
                    .collect();
                if !missing.is_empty() {
                    return Err(format!(
                        "No node with id {} in {path}. Use sysml_read_diagram to see the ids.",
                        missing
                            .iter()
                            .take(10)
                            .map(|s| s.as_str())
                            .collect::<Vec<_>>()
                            .join(", ")
                    ));
                }
                let colour = |k: &str| -> Result<Pv, String> {
                    match s.get(k).and_then(Value::as_str) {
                        None => Ok(Pv::Keep),
                        Some("") => Ok(Pv::Clear),
                        Some(v) if is_color(v) => Ok(Pv::Set(v.to_string())),
                        Some(_) => Err(format!(
                            "{k} must be a colour: #rgb, #rrggbb or a CSS colour name."
                        )),
                    }
                };
                let reset = s["reset"] == true;
                let (fill, line, font, bold) = if reset {
                    (Pv::Clear, Pv::Clear, Pv::Clear, Some(false))
                } else {
                    (
                        colour("fill")?,
                        colour("line")?,
                        colour("fontColor")?,
                        s.get("bold").and_then(Value::as_bool),
                    )
                };
                cur = apply_node_style(&cur, &nodes, &fill, &line, &font, bold).unwrap_or(cur);
            }
            if let Some(qn) = expose {
                let (d, n) = super::diagram_model::expose_package(
                    ctx,
                    &f.uri,
                    &cur,
                    qn,
                    a["recursive"] == true,
                )?;
                cur = d;
                added.set(n);
            }
            Ok((&cur != doc).then_some(cur))
        },
        |d| {
            let mut v = vec![
                ("edit", json!("layout")),
                ("layoutNote", json!(LAYOUT_NOTE)),
                ("added", json!(added.get())),
            ];
            if swimlanes.is_some() {
                if let Some(l) = super::diagram_model::swimlanes_answer(ctx, &uri, d) {
                    v.push(("swimlanes", l));
                }
            }
            v
        },
        a["full"] == true,
    )
}

fn show_hide(ctx: &ToolContext, a: &Value) -> Handled {
    use super::diagram_model as dm;
    writable(ctx)?;
    let path = checked_path(a)?;
    let node = a["node"].as_str().unwrap_or_default().to_string();
    let show = strs(&a["show"]);
    let hide = strs(&a["hide"]);
    if show.len() > ELEMENT_CAP || hide.len() > ELEMENT_CAP {
        return Err(format!("At most {ELEMENT_CAP} names per list."));
    }
    if show.is_empty() && hide.is_empty() {
        return Err("Give at least one name in `show` or `hide`.".into());
    }
    let r = crate::resolve::Resolver::new(&ctx.project.ws);
    let counts = std::cell::Cell::new((0usize, 0usize));
    let members = std::cell::RefCell::new(Vec::<Value>::new());
    let out = edit(
        ctx,
        &path,
        "Show/Hide Parts and Ports",
        |f, doc| {
            if !items(doc, "nodes").iter().any(|n| n["id"] == node.as_str()) {
                return Err(format!(
                    "No node with id {node} in {path}. Use sysml_read_diagram to see the ids."
                ));
            }
            let kind = doc["kind"].as_str().unwrap_or_default();
            if !matches!(kind, "general" | "interconnection" | "requirements") {
                return Err(format!("A {kind} diagram draws what its root owns; parts and ports can be shown only in general, interconnection and requirements diagrams."));
            }
            let choices = dm::member_choices(ctx, &r, &f.uri, doc, &node);
            let unknown: Vec<&String> = show
                .iter()
                .chain(&hide)
                .filter(|n| !choices.iter().any(|c| &c.label == *n))
                .collect();
            if !unknown.is_empty() {
                let avail: Vec<&str> = choices.iter().map(|c| c.label.as_str()).take(30).collect();
                return Err(format!(
                    "{} {} not a part or port of that node. Available: {}.",
                    unknown
                        .iter()
                        .take(10)
                        .map(|s| s.as_str())
                        .collect::<Vec<_>>()
                        .join(", "),
                    if unknown.len() == 1 { "is" } else { "are" },
                    if avail.is_empty() {
                        "none".to_string()
                    } else {
                        avail.join(", ")
                    }
                ));
            }
            let mut wanted: HashSet<String> = choices
                .iter()
                .filter(|c| c.drawn)
                .map(|c| c.key.clone())
                .collect();
            for n in &show {
                for c in choices.iter().filter(|c| &c.label == n) {
                    wanted.insert(c.key.clone());
                }
            }
            for n in &hide {
                for c in choices.iter().filter(|c| &c.label == n) {
                    wanted.remove(&c.key);
                }
            }
            let res = resolve_diagram(ctx, f, doc);
            let vm = dm::view_model(ctx, &r, doc, &res);
            let (d, added, removed) =
                dm::set_members(ctx, &r, &f.uri, doc, &node, &wanted, Some(&vm))?;
            counts.set((added, removed));
            *members.borrow_mut() = dm::member_choices(ctx, &r, &f.uri, &d, &node)
                .into_iter()
                .map(|c| {
                    let mut m = json!({"name": c.label, "kind": c.kind, "drawn": c.drawn});
                    if let Some(x) = c.inherited_from {
                        m["inheritedFrom"] = json!(x);
                    }
                    m
                })
                .collect();
            Ok((added > 0 || removed > 0).then_some(d))
        },
        |_| {
            vec![
                ("edit", json!("layout")),
                ("layoutNote", json!(LAYOUT_NOTE)),
                ("added", json!(counts.get().0)),
                ("removed", json!(counts.get().1)),
                ("members", Value::Array(members.borrow().clone())),
            ]
        },
        a["full"] == true,
    )?;
    Ok(out)
}

// ---------------------------------------------------------------- create and add

/// `workspaceElement`: the element named `qn`, refused when missing or in the standard library.
fn workspace_element(ctx: &ToolContext, qn: &str) -> Result<Eid, String> {
    let el = ctx.project.ws.with_qualified_name(qn).first().copied().ok_or_else(|| {
        format!("No element with qualified name \"{qn}\". Use sysml_get_element_tree to find qualified names.")
    })?;
    if ctx.project.ws.is_library(el) {
        return Err(format!("\"{qn}\" is standard library content, which cannot be a diagram root or be added to a diagram."));
    }
    Ok(el)
}

const RESERVED_STEMS: [&str; 4] = ["con", "prn", "aux", "nul"];

/// `isReservedFileName`: a Windows device name.
fn is_reserved(stem: &str) -> bool {
    let s = stem
        .split('.')
        .next()
        .unwrap_or("")
        .trim_end()
        .to_lowercase();
    if RESERVED_STEMS.contains(&s.as_str()) {
        return true;
    }
    let digit = |t: &str| {
        let mut c = t.chars();
        matches!(
            (c.next(), c.next()),
            (Some('0'..='9' | '\u{b9}' | '\u{b2}' | '\u{b3}'), None)
        )
    };
    s.strip_prefix("com").is_some_and(digit) || s.strip_prefix("lpt").is_some_and(digit)
}

/// `defaultDiagramFileName`: `<name>.sysmld` with characters a file name cannot hold replaced.
fn default_file_name(name: &str) -> String {
    let replaced: String = name
        .chars()
        .map(|c| {
            if "\\/:*?\"<>|".contains(c) || (c as u32) < 0x20 {
                '_'
            } else {
                c
            }
        })
        .collect();
    let base = replaced
        .trim_start_matches('.')
        .trim_end_matches(['.', ' '])
        .trim();
    let mut base = if base.is_empty() {
        "diagram".to_string()
    } else {
        base.to_string()
    };
    if is_reserved(&base) {
        base = format!("_{base}");
    }
    format!("{base}.sysmld")
}

/// `uniqueFileName`: `name.sysmld`, else `name 2.sysmld`, `name 3.sysmld`...
fn unique_file_name(name: &str, exists: impl Fn(&str) -> bool) -> String {
    if !exists(name) {
        return name.to_string();
    }
    let stem = name.strip_suffix(".sysmld").unwrap_or(name);
    (2..)
        .map(|i| format!("{stem} {i}.sysmld"))
        .find(|c| !exists(c))
        .unwrap_or_default()
}

fn create(ctx: &ToolContext, a: &Value) -> Handled {
    writable(ctx)?;
    let p = ctx.project;
    let root_qn = a["root"].as_str().unwrap_or_default();
    let root = workspace_element(ctx, root_qn)?;
    let kind = a["kind"].as_str().unwrap_or_default();
    let elements: Option<Vec<String>> = a
        .get("elements")
        .map(|v| strs(v).iter().map(|q| canonical_qn(ctx, q)).collect());
    if elements.as_ref().is_some_and(|e| e.len() > ELEMENT_CAP) {
        return Err(format!("At most {ELEMENT_CAP} elements can be given; use fewer, or add more later with sysml_add_to_diagram."));
    }
    let given = if a["path"].is_string() {
        Some(checked_path(a)?)
    } else {
        None
    };
    let not_found: Vec<&String> = elements
        .iter()
        .flatten()
        .filter(|q| p.ws.with_qualified_name(q).is_empty())
        .collect();
    // The files the core knows of stand for what exists on disk.
    let known: HashSet<String> = files(ctx)
        .into_iter()
        .map(|f| f.path)
        .chain(p.docs.iter().map(|d| d.file.clone()))
        .collect();
    let path = match given {
        Some(path) => {
            if known.contains(&path) {
                return Err(format!("\"{path}\" already exists; existing diagrams are never overwritten. Choose another path, or omit path."));
            }
            path
        }
        None => {
            let file = p.doc_of(root).map(|d| d.file.clone()).unwrap_or_default();
            let dir = file.rsplit_once('/').map_or("", |x| x.0);
            let in_dir = |n: &str| {
                if dir.is_empty() {
                    n.to_string()
                } else {
                    format!("{dir}/{n}")
                }
            };
            let name = default_file_name(p.ws.el(root).name.as_deref().unwrap_or("diagram"));
            in_dir(&unique_file_name(&name, |n| known.contains(&in_dir(n))))
        }
    };
    let base = root_of(ctx)
        .ok_or("No workspace folder is open, so there is nowhere to create a diagram.")?;
    let uri = format!("{base}{path}");
    let doc = super::diagram_model::create_diagram(ctx, &uri, root_qn, kind, elements.as_deref())?;
    let text = serialize_v1(&doc);
    let f = File {
        path: path.clone(),
        uri: uri.clone(),
        text: text.clone(),
        doc: Ok(doc.clone()),
    };
    let mut extra = vec![("created", json!(true))];
    if !not_found.is_empty() {
        extra.push(("notFound", json!(not_found)));
    }
    let left =
        super::diagram_model::not_placed(ctx, &uri, &doc, elements.as_deref().unwrap_or(&[]));
    if !left.is_empty() {
        extra.push(("notPlaced", json!(left)));
    }
    let shared = super::diagram_model::shared_lines(ctx, &uri, &doc);
    if !shared.is_empty() {
        extra.push(("linesNotDrawn", json!(shared)));
    }
    if let Some(l) = super::diagram_model::swimlanes_answer(ctx, &uri, &doc) {
        extra.push(("swimlanes", l));
    }
    let out = wrote(ctx, &f, &path, "file", &doc, extra, a["full"] == true);
    let plan = Plan {
        description: "Create Diagram".into(),
        new_files: vec![NewFile {
            uri: uri.clone(),
            text,
            create_only: true,
        }],
        sources: vec![source_of(&uri, "")],
        ..Plan::default()
    };
    Ok((Out::Json(Value::Object(out)), Some(plan)))
}

/// The qualified name as the index holds it: a name written with an unquoted keyword segment
/// (`A::interaction::b`) resolves to the quoted form (`A::'interaction'::b`).
fn canonical_qn(ctx: &ToolContext, q: &str) -> String {
    let ws = &ctx.project.ws;
    if !ws.with_qualified_name(q).is_empty() {
        return q.to_string();
    }
    // Each segment unquoted and quoted again only when it needs quotes: `'name'` is `name`.
    let segs = crate::model::names::split_qualified(q);
    let quoted = segs
        .iter()
        .map(|s| crate::model::names::quote_name(s))
        .collect::<Vec<_>>()
        .join("::");
    if !ws.with_qualified_name(&quoted).is_empty() {
        return quoted;
    }
    // A path through a usage's type (`A::frontEnd::dispatcher`) names the feature declared there.
    let first = segs.first().and_then(|s| {
        ws.with_qualified_name(&crate::model::names::quote_name(s))
            .first()
            .copied()
    });
    if let Some(first) = first {
        let r = crate::resolve::Resolver::new(ws);
        let mut el = Some(first);
        for s in &segs[1..] {
            el = el.and_then(|e| super::diagram_model::member_of(ctx, &r, e, s, 0));
        }
        if let Some(qn) = el.and_then(|e| ws.el(e).qualified_name.clone()) {
            return qn;
        }
    }
    q.to_string()
}

/// The refusal for names that match nothing. A name that is the end of longer names (written
/// without the root package) says so and lists those, a few for each name (#889).
fn missing_elements(ctx: &ToolContext, names: &[String]) -> String {
    const PER_NAME: usize = 3;
    const ALL: usize = 10;
    let ws = &ctx.project.ws;
    let mut msg = format!(
        "None of the elements exist: {}. Use sysml_get_element_tree to find qualified names.",
        names.join(", ")
    );
    let mut hints: Vec<&str> = Vec::new();
    for n in names {
        if hints.len() >= ALL {
            break;
        }
        for q in ws.qualified_names_ending(&dots_to_colons(n), PER_NAME) {
            if !hints.contains(&q) {
                hints.push(q);
            }
        }
    }
    hints.truncate(ALL);
    if !hints.is_empty() {
        msg.push_str(&format!(
            " Names start at the root package. Did you mean: {}?",
            hints.join(", ")
        ));
    }
    msg
}

/// A path written with dots (`unit.radio`) as a qualified name; a dot inside quotes stays.
fn dots_to_colons(name: &str) -> String {
    let mut out = String::new();
    let (mut quoted, mut escaped) = (false, false);
    for c in name.chars() {
        match c {
            '.' if !quoted => out.push_str("::"),
            _ => out.push(c),
        }
        if c == '\'' && !escaped {
            quoted = !quoted;
        }
        escaped = c == '\\' && !escaped;
    }
    out
}

fn add(ctx: &ToolContext, a: &Value) -> Handled {
    writable(ctx)?;
    let path = checked_path(a)?;
    let names: Vec<String> = strs(&a["elements"])
        .iter()
        .map(|q| canonical_qn(ctx, q))
        .collect();
    if names.len() > ELEMENT_CAP {
        return Err(format!(
            "At most {ELEMENT_CAP} elements per call; split the request."
        ));
    }
    let p = ctx.project;
    let not_found: Vec<&String> = names
        .iter()
        .filter(|q| p.ws.with_qualified_name(q).is_empty())
        .collect();
    let mut els = Vec::new();
    for q in names
        .iter()
        .filter(|q| !p.ws.with_qualified_name(q).is_empty())
    {
        els.push(N::El(workspace_element(ctx, q)?));
    }
    if els.is_empty() {
        return Err(missing_elements(ctx, &names));
    }
    let r = super::diagram_model::Reader::new(ctx);
    let added = std::cell::Cell::new(0usize);
    let lanes_decided = std::cell::Cell::new(false);
    let uri = load(ctx, &path)?.uri;
    let drawn = std::cell::RefCell::new(Vec::<String>::new());
    let left_out = std::cell::RefCell::new(std::collections::BTreeMap::<String, usize>::new());
    let not_placed = std::cell::RefCell::new(Vec::<Value>::new());
    let shared = std::cell::RefCell::new(Vec::<Value>::new());
    let lines = super::diagram_model::Lines::Added {
        extra: strs(&a["lines"]),
    };
    let join_to = a
        .get("group")
        .and_then(Value::as_str)
        .filter(|g| !g.is_empty());
    edit(
        ctx,
        &path,
        "Add to Diagram",
        |f, doc| {
            let res = super::diagram_model::add_elements(ctx, &r, &f.uri, doc, &els, &lines)?;
            added.set(res.added.len());
            *drawn.borrow_mut() = res.drawn;
            *left_out.borrow_mut() = res.left_out;
            *not_placed.borrow_mut() =
                super::diagram_model::not_placed(ctx, &f.uri, &res.doc, &names);
            *shared.borrow_mut() = super::diagram_model::shared_lines(ctx, &f.uri, &res.doc);
            lanes_decided.set(res.doc["style"]["swimlanes"] != doc["style"]["swimlanes"]);
            if res.added.is_empty() {
                return Ok(None);
            }
            // A new node joins the group named in `group`, else the group that holds all its line
            // partners (D211).
            let mut out = res.doc;
            let fresh: Vec<String> = out
                .get("nodes")
                .and_then(Value::as_array)
                .map(|ns| {
                    ns.iter()
                        .filter_map(|n| {
                            n.get("id").or_else(|| n.get("key")).and_then(Value::as_str)
                        })
                        .filter(|id| res.added.iter().any(|a| a == id))
                        .map(str::to_string)
                        .collect()
                })
                .unwrap_or_default();
            crate::diagram::groups::join_group(&mut out, &fresh, join_to)?;
            Ok(Some(out))
        },
        |d| {
            let mut v = vec![("added", json!(added.get()))];
            if !drawn.borrow().is_empty() {
                v.push(("linesDrawn", json!(*drawn.borrow())));
            }
            if !left_out.borrow().is_empty() {
                v.push((
                    "linesLeftOut",
                    super::diagram_model::left_out_answer(&left_out.borrow()),
                ));
            }
            if added.get() == 0 {
                v.push(("alreadyShownOrNotPlaceable", json!(true)));
            }
            if !not_found.is_empty() {
                v.push(("notFound", json!(not_found)));
            }
            if !not_placed.borrow().is_empty() {
                v.push(("notPlaced", json!(*not_placed.borrow())));
            }
            if !shared.borrow().is_empty() {
                v.push(("linesNotDrawn", json!(*shared.borrow())));
            }
            if lanes_decided.get() {
                if let Some(l) = super::diagram_model::swimlanes_answer(ctx, &uri, d) {
                    v.push(("swimlanes", l));
                }
            }
            v
        },
        a["full"] == true,
    )
}

#[cfg(test)]
mod frame_tests {
    use super::*;

    #[test]
    fn frame_keeps_a_long_legend_and_old_frames_still_load() {
        let long = "x".repeat(900);
        let doc = json!({"version": 1, "kind": "general", "root": "P", "sources": [], "nodes": [], "edges": []});
        let with = apply_frame(&doc, Some(json!({"title": "T", "legend": long}))).unwrap();
        assert_eq!(
            frame_of(&with).unwrap()["legend"].as_str().unwrap().len(),
            900
        );
        let text = serialize_v1(&with);
        assert!(text.contains("\"legend\""));
        // A frame written before the legend existed has no legend and is read as before.
        let old = json!({"frame": {"title": "Old", "kind": "bdd"}});
        assert_eq!(
            frame_of(&old).unwrap(),
            json!({"title": "Old", "kind": "bdd"})
        );
        // The banner is not limited to 200 characters.
        assert_eq!(
            banner_of(&json!({"banner": "b".repeat(500)}))
                .unwrap()
                .len(),
            500
        );
    }

    #[test]
    fn saved_crossings_says_what_was_measured() {
        let ids = |v: &[&str]| v.iter().map(|s| s.to_string()).collect::<HashSet<_>>();
        // No lines: 0, measured.
        let none = saved_crossings(&json!({"nodes": [], "edges": []}), &ids(&[]));
        assert_eq!(none["count"], 0);
        assert!(none.get("note").is_none() && none.get("measured").is_none());
        // Lines (stored or derived) without a route: not measured.
        for doc in [json!({"edges": [{"id": "e1"}]}), json!({"edges": []})] {
            let c = saved_crossings(&doc, &ids(&["e1"]));
            assert!(c["count"].is_null());
            assert_eq!(c["measured"], false);
            assert!(c["note"].as_str().unwrap().starts_with("not measured"));
        }
        let two = json!({"edges": [
            {"id": "e1", "points": [{"x": 0, "y": 5}, {"x": 10, "y": 5}]},
            {"id": "e2", "points": [{"x": 5, "y": 0}, {"x": 5, "y": 10}]}
        ]});
        let all = saved_crossings(&two, &ids(&["e1", "e2"]));
        assert_eq!(all["count"], 1);
        assert_eq!(all["measuredWhileOpen"], false);
        assert!(all.get("note").is_none());
        // Some lines have a route: the count says which it covers.
        let some = saved_crossings(&two, &ids(&["e1", "e2", "d:x"]));
        assert_eq!(some["count"], 1);
        assert!(some["note"].as_str().unwrap().contains("only 2 of 3 lines"));
    }

    #[test]
    fn dots_outside_quotes_separate_names() {
        assert_eq!(super::dots_to_colons("a.'b.c'.d"), "a::'b.c'::d");
        assert_eq!(super::dots_to_colons("a::b"), "a::b");
    }

    #[test]
    fn keep_members_matches_typescript() {
        // The same input and expected output as the keepMembers test in src/diagram/edits.test.ts (#756).
        let doc = json!({"nodes": [
            {"id": "a", "ref": "P::A", "x": 10, "y": 20},
            {"id": "b", "ref": "P::A::B", "parent": "a", "x": 5, "y": 6},
            {"id": "c", "ref": "P::A::B::C", "parent": "b", "x": 1, "y": 2},
            {"id": "d", "ref": "P::A::B::D", "parent": "b", "x": 30, "y": 2}
        ], "edges": [
            {"id": "e1", "ref": "P::cd", "source": "c", "target": "d"},
            {"id": "e2", "ref": "P::bc", "source": "b", "target": "c"}
        ]});
        let rm = |ids: &[&str]| {
            let ids: Vec<String> = ids.iter().map(|s| s.to_string()).collect();
            crate::tools::diagram_model::remove_items(&doc, &ids, None, true)
        };
        let one = rm(&["b"]);
        assert_eq!(
            one["nodes"],
            json!([
                {"id": "a", "ref": "P::A", "x": 10, "y": 20},
                {"id": "c", "ref": "P::A::B::C", "parent": "a", "x": 6, "y": 8},
                {"id": "d", "ref": "P::A::B::D", "parent": "a", "x": 35, "y": 8}
            ])
        );
        assert_eq!(
            one["edges"],
            json!([{"id": "e1", "ref": "P::cd", "source": "c", "target": "d"}])
        );
        assert_eq!(
            rm(&["a", "b"])["nodes"],
            json!([
                {"id": "c", "ref": "P::A::B::C", "x": 16, "y": 28},
                {"id": "d", "ref": "P::A::B::D", "x": 45, "y": 28}
            ])
        );
    }

    #[test]
    fn keep_members_lifts_children_of_a_removed_package() {
        let doc = json!({"nodes": [
            {"id": "p", "x": 100, "y": 50},
            {"id": "c", "parent": "p", "x": 10, "y": 20}
        ], "edges": []});
        let ids = vec!["p".to_string()];
        let gone = crate::tools::diagram_model::remove_items(&doc, &ids, None, false);
        assert_eq!(items(&gone, "nodes").len(), 0);
        let kept = crate::tools::diagram_model::remove_items(&doc, &ids, None, true);
        let n = items(&kept, "nodes");
        assert_eq!(n.len(), 1);
        assert_eq!(n[0]["id"], "c");
        assert!(n[0].get("parent").is_none());
        assert_eq!(
            (n[0]["x"].as_i64(), n[0]["y"].as_i64()),
            (Some(110), Some(70))
        );
    }
}

#[cfg(test)]
mod layout_direction_tests {
    use super::*;

    #[test]
    fn layout_direction_accepts_four_values_and_rejects_others() {
        for d in ["down", "right", "left", "up"] {
            assert!(check_direction(Some(&json!(d))).is_ok(), "{d}");
        }
        assert!(check_direction(None).is_ok());
        let err = check_direction(Some(&json!("sideways"))).unwrap_err();
        assert!(err.contains("\"left\" or \"up\""), "{err}");
    }
}

#[cfg(test)]
mod run_cache_tests {
    use super::*;
    use crate::edit::SourceFile;

    fn project(text: &str) -> Project {
        let file = SourceFile {
            uri: "file:///m.sysml".into(),
            file: "m.sysml".into(),
            text: text.into(),
        };
        Project::new(&[file], &Default::default())
    }

    /// How many members `P` has, through the cache.
    fn members(p: &Project) -> usize {
        let ctx = ToolContext {
            project: p,
            trusted: true,
        };
        owned(&ctx, p.ws.with_qualified_name("P")[0]).len()
    }

    #[test]
    fn answers_belong_to_the_project_of_the_guard_and_go_with_it() {
        let one = project("package P { part a; }");
        let two = project("package P { part a; part b; }");
        let live = || RUN.with_borrow(|c| (c.project != 0, c.owned.len()));
        {
            let _run = RunGuard::start(&one);
            assert_eq!(members(&one), 1);
            // Without a guard of its own another project is computed and not kept.
            assert_eq!(members(&two), 2);
            assert_eq!(live(), (true, 1));
            {
                let _same = RunGuard::start(&one);
                assert_eq!(live(), (true, 1));
            }
            {
                let _other = RunGuard::start(&two);
                assert_eq!(members(&two), 2);
                assert_eq!(members(&one), 1);
            }
            // The outer answers are back, and a panic inside a guard leaves nothing behind.
            assert_eq!(live(), (true, 1));
            let r = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| {
                let _other = RunGuard::start(&two);
                members(&two);
                panic!("stop");
            }));
            assert!(r.is_err());
            assert_eq!(members(&one), 1);
            // Another thread has its own.
            std::thread::spawn(move || assert!(RUN.with_borrow(|c| c.project == 0)))
                .join()
                .unwrap();
        }
        assert_eq!(live(), (false, 0));
    }
}
