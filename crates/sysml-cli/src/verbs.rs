//! `create`, `rename`, `delete`, `set`, `relate` and `tool` (D136): each composes one MCP tool
//! through `tools::call`, then applies the plan to the files on disk (headless), or previews it
//! with `--dry-run`.

use crate::args::{Command, ServerSel, Target};
use crate::commands::Outcome;
use crate::discovery::{self, Selection};
use crate::envelope::{EXIT_FINDINGS, EXIT_IO, EXIT_OK, EXIT_SERVER};
use crate::headless::{self, Headless};
use crate::mcp::{self, CallError};
use serde_json::{json, Map, Value};
use std::path::{Path, PathBuf};
use sysml_core::edit::Plan;
use sysml_core::tools::{self, ToolContext};

const EXIT_USAGE: i32 = 2;

fn fail(exit: i32, msg: String) -> Outcome {
    Outcome {
        exit,
        data: json!({}),
        diagnostics: vec![],
        error: Some(msg),
        text: String::new(),
    }
}

/// A refusal: nothing changed, exit 1, the planner's reason as an error diagnostic (D136).
pub(crate) fn refused(reason: String) -> Outcome {
    Outcome {
        exit: EXIT_FINDINGS,
        data: json!({}),
        diagnostics: vec![json!({
            "file": "",
            "range": {"start": {"line": 0, "character": 0}, "end": {"line": 0, "character": 0}},
            "severity": "error",
            "code": "refused",
            "message": reason,
        })],
        error: None,
        text: format!("refused: {reason}"),
    }
}

/// The workspace root whose server to use: the nearest ancestor of `ws` (itself included) that
/// has a live discovery record (else one of a server on the other side of WSL or a container), so a subfolder of an open workspace reaches its server.
pub(crate) fn server_root(ws: &Path) -> PathBuf {
    let ws = crate::headless::canon(ws).unwrap_or_else(|_| ws.to_path_buf());
    let mut other_side = None;
    for dir in ws.ancestors() {
        // A server does not read hidden, `node_modules` and `target` folders (a worktree in
        // `.claude/`, say), so it does not serve a folder in one.
        if ws.strip_prefix(dir).is_ok_and(headless::excluded) {
            break;
        }
        // A server that is late counts: the command then waits for it in this folder.
        let found = discovery::scan(dir);
        if !found.live.is_empty() || !found.pending.is_empty() {
            return dir.to_path_buf();
        }
        if other_side.is_none() && !found.elsewhere.is_empty() {
            other_side = Some(dir.to_path_buf());
        }
    }
    // No server here: the folder of a record of the other side, so that its note is given (#1079).
    other_side.unwrap_or(ws)
}

/// Changes of a plan the server returned (its JSON form), in the shape of the headless dry run.
fn changes_of_plan(root: &Path, plan: &Value) -> Vec<Value> {
    let h = headless::load(root, false, false).ok();
    let pos = |text: &str, off: usize| headless::line_col(text, off.min(text.len()));
    let range = |text: &str, s: usize, e: usize| {
        let (sl, sc) = pos(text, s);
        let (el, ec) = pos(text, e);
        json!({"start": {"line": sl, "character": sc}, "end": {"line": el, "character": ec}})
    };
    let file_of = |uri: &str| headless::rel(root, &headless::path_of(uri));
    let mut out = Vec::new();
    for e in plan["edits"].as_array().into_iter().flatten() {
        let uri = e["uri"].as_str().unwrap_or("");
        let text = h
            .as_ref()
            .and_then(|h| h.project.doc_by_uri(uri))
            .map_or("", |d| d.text.as_str());
        let (s, en) = (
            e["start"].as_u64().unwrap_or(0),
            e["end"].as_u64().unwrap_or(0),
        );
        out.push(
            json!({"file": file_of(uri), "range": range(text, s as usize, en as usize),
                        "newText": e["newText"]}),
        );
    }
    for key in ["newFiles", "diagramUpdates"] {
        for f in plan[key].as_array().into_iter().flatten() {
            let uri = f["uri"].as_str().unwrap_or("");
            out.push(json!({"file": file_of(uri), "range": range("", 0, 0), "newText": f["text"]}));
        }
    }
    out
}

/// Set when a command that writes worked on the files although the record of a server on the
/// other side of WSL or in a container lies in the project (#1079); the answer carries it.
static HEADLESS_NOTE: std::sync::OnceLock<String> = std::sync::OnceLock::new();

/// The note for the answer of this command, if any.
pub(crate) fn headless_note() -> Option<&'static str> {
    HEADLESS_NOTE.get().map(String::as_str)
}

/// #508: when a live workspace server exists the call goes to it (`sysml/tool`), so the edit sees
/// unsaved buffers and lands in the editor; `None` means no server, run headless on disk.
/// Several servers and no choice (`--pid`, `--prefer-dev`, `SYSML_SERVER_PID`), a server the CLI
/// cannot reach, or a lost connection after the request was sent fail with exit 4.
/// The live server to use (`Ok(Some)`), none (`Ok(None)`: run headless), or the exit-4 outcome
/// when several servers match with no choice, or the one found cannot be reached.
pub(crate) fn pick_server(
    ws: &Path,
    sel: &ServerSel,
) -> Result<Option<(discovery::Record, PathBuf)>, Outcome> {
    let root = server_root(ws);
    match discovery::find(&root, sel.pid, sel.prefer_dev) {
        Selection::None => {
            if let Some(n) = discovery::elsewhere_note(&root) {
                let _ = HEADLESS_NOTE.set(n);
            }
            Ok(None)
        }
        Selection::One(r) if r.socket.is_none() => Err(fail(EXIT_SERVER, discovery::no_socket(&r))),
        Selection::One(r) => Ok(Some((r, root))),
        Selection::Unavailable(msg) | Selection::NotAnswering(msg) => Err(fail(EXIT_SERVER, msg)),
    }
}

/// The unsaved text of the live server for a read command (`query`, `validate`): `Ok(None)` with
/// no server, the exit-4 outcome when several match or the server does not answer. A server that
/// cannot tell (no socket, or an older version) leaves the disk to be read, with a note.
pub(crate) fn unsaved(ws: &Path, sel: &ServerSel) -> Result<Option<mcp::Unsaved>, Outcome> {
    let root = server_root(ws);
    let rec = match discovery::find(&root, sel.pid, sel.prefer_dev) {
        Selection::None => return Ok(None),
        Selection::One(r) => r,
        Selection::Unavailable(msg) | Selection::NotAnswering(msg) => {
            return Err(fail(EXIT_SERVER, msg))
        }
    };
    let answer = match rec.socket {
        Some(_) => mcp::unsaved_once(&rec, &root, ws),
        None => Ok(None),
    };
    match answer {
        Ok(Some(u)) => Ok(Some(u)),
        Ok(None) => {
            eprintln!(
                "note: the running SysML server (pid {}, version {}) cannot report unsaved text; the files on disk were read.",
                rec.pid, rec.server_version
            );
            Ok(Some(mcp::Unsaved::default()))
        }
        Err(CallError::Unreachable(m) | CallError::OutcomeUnknown(m)) => Err(fail(EXIT_SERVER, m)),
        Err(CallError::InvalidInput(m)) => Err(fail(EXIT_USAGE, m)),
        Err(CallError::Server(m)) => Err(refused(m)),
    }
}

/// Say that the answer comes from text in the editor: `data.unsaved` lists the files, and a note
/// goes to stderr. Nothing is added when the files on disk were read.
pub(crate) fn note_unsaved(data: &mut Value, mut files: Vec<String>) {
    if files.is_empty() {
        return;
    }
    files.sort();
    eprintln!(
        "note: read the unsaved text in the editor, not the file on disk (line numbers are those of the editor): {}",
        files.join(", ")
    );
    data["unsaved"] = json!(files);
}

fn via_server(
    ws: &Path,
    sel: &ServerSel,
    tool: &str,
    input: &Value,
    dry_run: bool,
) -> Option<Outcome> {
    let (rec, root) = match pick_server(ws, sel) {
        Ok(None) => return None,
        Ok(Some(x)) => x,
        Err(o) => return Some(o),
    };
    let (r, plan) = match mcp::call_once(&rec, &root, ws, tool, input.clone(), !dry_run) {
        Ok(v) => v,
        Err(CallError::Unreachable(m) | CallError::OutcomeUnknown(m)) => {
            return Some(fail(EXIT_SERVER, m))
        }
        Err(CallError::InvalidInput(m)) => return Some(fail(EXIT_USAGE, m)),
        Err(CallError::Server(m)) => return Some(refused(m)),
    };
    if r.is_error {
        // The tool contract reports bad arguments in the text, as the headless path does.
        if r.text.starts_with("Invalid input for") {
            return Some(fail(EXIT_USAGE, r.text));
        }
        return Some(refused(r.text));
    }
    let structured = r.structured.unwrap_or_else(|| json!({}));
    let changes = plan
        .as_ref()
        .map(|p| changes_of_plan(&root, p))
        .unwrap_or_default();
    Some(render(structured, plan.is_some(), changes, dry_run))
}

struct Exec {
    structured: Value,
    plan: Option<Plan>,
    before: Headless,
    /// The workspace after the plan was applied (`None` for a dry run or a read tool).
    after: Option<Headless>,
    changes: Vec<Value>,
}

/// Plan `tool` on the workspace and apply the plan unless `dry_run`.
fn execute(
    ws: &Path,
    tool: &str,
    input: &Value,
    dry_run: bool,
    guard: &dyn Fn(&Value, &Plan) -> Result<(), String>,
) -> Result<Exec, Outcome> {
    if !sysml_physical::tools::is_physical_tool(tool) {
        headless::check_project(ws, input).map_err(refused)?;
    }
    let before = headless::load(ws, false, !dry_run).map_err(|e| fail(EXIT_IO, e))?;
    let ctx = ToolContext {
        project: &before.project,
        trusted: true,
    };
    let out = tools::call(&ctx, tool, input);
    if out.result.is_error {
        if out.result.text.starts_with("Invalid input for") {
            return Err(fail(EXIT_USAGE, out.result.text));
        }
        return Err(refused(out.result.text));
    }
    let structured = out.result.structured().unwrap_or_else(|| json!({}));
    let mut changes = Vec::new();
    let mut after = None;
    if let Some(plan) = &out.plan {
        guard(&structured, plan).map_err(refused)?;
        changes = headless::changes_json(&before, plan);
        if !dry_run {
            headless::apply(&before, plan).map_err(|e| fail(EXIT_IO, e))?;
            after = Some(headless::load(ws, false, true).map_err(|e| fail(EXIT_IO, e))?);
        }
    }
    Ok(Exec {
        structured,
        plan: out.plan,
        before,
        after,
        changes,
    })
}

fn no_guard(_: &Value, _: &Plan) -> Result<(), String> {
    Ok(())
}

fn finish(e: Exec, dry_run: bool) -> Outcome {
    render(e.structured, e.plan.is_some(), e.changes, dry_run)
}

fn render(structured: Value, has_plan: bool, changes: Vec<Value>, dry_run: bool) -> Outcome {
    let mut data = structured;
    if dry_run && has_plan {
        data["dryRun"] = json!(true);
        data["note"] = json!("Dry run: nothing was written. The .sysml files are unchanged.");
        data["changes"] = json!(changes);
    }
    // A read tool that answers with data (the verification matrix in JSON) prints that data, not "done".
    let fallback = match data.as_object() {
        Some(o) if !has_plan && !o.is_empty() => {
            serde_json::to_string_pretty(&data).unwrap_or_else(|_| "done".into())
        }
        _ => "done".to_string(),
    };
    let desc = data
        .get("description")
        .and_then(Value::as_str)
        .or_else(|| data.get("text").and_then(Value::as_str))
        .map(String::from)
        .unwrap_or(fallback);
    let desc = format!("{desc}{}", left_out_notes(&data));
    let text = if dry_run && has_plan {
        let mut t = format!("Dry run, nothing written: {desc}");
        for c in &changes {
            t.push_str(&format!(
                "\n  {} {}",
                c["file"].as_str().unwrap_or(""),
                c["newText"]
            ));
        }
        t
    } else {
        desc
    };
    Outcome {
        exit: EXIT_OK,
        data,
        diagnostics: vec![],
        error: None,
        text,
    }
}

/// What a diagram tool left out, one line each, so the text answer does not say only "done" (#975).
fn left_out_notes(data: &Value) -> String {
    let mut t = String::new();
    let list = |k: &str| {
        data.get(k)
            .and_then(Value::as_array)
            .cloned()
            .unwrap_or_default()
    };
    for n in list("notFound") {
        t.push_str(&format!(
            "\n  not found: {}",
            n.as_str().unwrap_or_default()
        ));
    }
    for n in list("notPlaced") {
        t.push_str(&format!(
            "\n  not placed: {} ({})",
            n["element"].as_str().unwrap_or_default(),
            n["reason"].as_str().unwrap_or_default()
        ));
    }
    for n in list("linesNotDrawn") {
        t.push_str(&format!(
            "\n  line not drawn: {} ({})",
            n["line"].as_str().unwrap_or_default(),
            n["reason"].as_str().unwrap_or_default()
        ));
    }
    if let Some(l) = data.get("linesLeftOut") {
        t.push_str(&format!(
            "\n  lines left out: {} ({})",
            l["count"],
            l["toAdd"].as_str().unwrap_or_default()
        ));
    }
    t
}

/// Qualified name of a target given by `--qualified-name` or `--id`.
fn resolve(ws: &Path, t: &Target) -> Result<String, Outcome> {
    if let Some(qn) = &t.qualified_name {
        return Ok(qn.clone());
    }
    let id = t.id.as_deref().unwrap_or("");
    let h = headless::load(ws, false, false).map_err(|e| fail(EXIT_IO, e))?;
    headless::qn_of_id(&h, id).ok_or_else(|| refused(format!("No element with id \"{id}\".")))
}

fn simple(ws: &Path, sel: &ServerSel, tool: &str, input: Value, dry_run: bool) -> Outcome {
    if let Some(o) = via_server(ws, sel, tool, &input, dry_run) {
        return o;
    }
    match execute(ws, tool, &input, dry_run, &no_guard) {
        Ok(e) => finish(e, dry_run),
        Err(o) => o,
    }
}

fn set_value(s: &str) -> Value {
    json!(s)
}

fn set(ws: &Path, t: &Target, pairs: &[String], dry_run: bool, sel: &ServerSel) -> Outcome {
    let qn = match resolve(ws, t) {
        Ok(q) => q,
        Err(o) => return o,
    };
    let mut props = Map::new();
    let mut visibility = None;
    let mut expression = None;
    for p in pairs {
        let (k, v) = p.split_once('=').unwrap_or((p, ""));
        match k {
            "visibility" => visibility = Some(v.to_string()),
            "expression" => expression = Some(v.to_string()),
            "name" | "shortName" | "type" | "multiplicity" | "direction" | "documentation"
            | "value" => {
                props.insert(k.to_string(), set_value(v));
            }
            _ => {
                return fail(
                    EXIT_USAGE,
                    format!("Unknown key \"{k}\". Keys: name, shortName, type, multiplicity, direction, documentation, value, visibility, expression."),
                )
            }
        }
    }
    let groups = usize::from(!props.is_empty())
        + usize::from(visibility.is_some())
        + usize::from(expression.is_some());
    if groups != 1 {
        return fail(
            EXIT_USAGE,
            "Give either property keys, or visibility, or expression, in one call.".to_string(),
        );
    }
    if let Some(v) = visibility {
        return simple(
            ws,
            sel,
            "sysml_set_visibility",
            json!({"element": qn, "visibility": v}),
            dry_run,
        );
    }
    if let Some(x) = expression {
        return simple(
            ws,
            sel,
            "sysml_set_expression",
            json!({"element": qn, "text": x}),
            dry_run,
        );
    }
    props.insert("element".to_string(), json!(qn));
    simple(
        ws,
        sel,
        "sysml_set_element_properties",
        Value::Object(props),
        dry_run,
    )
}

fn delete(ws: &Path, t: &Target, force: bool, dry_run: bool, sel: &ServerSel) -> Outcome {
    let qn = match resolve(ws, t) {
        Ok(q) => q,
        Err(o) => return o,
    };
    let input = json!({"element": qn});
    if let Some(o) = via_server(ws, sel, "sysml_delete_element", &input, dry_run) {
        return o;
    }
    let guard = |s: &Value, _: &Plan| -> Result<(), String> {
        let n = s["remainingReferences"].as_u64().unwrap_or(0);
        if n > 0 && !force {
            return Err(format!(
                "{n} other element(s) refer to {qn}. Use --force to delete it anyway."
            ));
        }
        Ok(())
    };
    match execute(ws, "sysml_delete_element", &input, dry_run, &guard) {
        Ok(e) => finish(e, dry_run),
        Err(o) => o,
    }
}

/// The optional `create` flags that map onto `sysml_create_element` arguments.
pub struct CreateExtras<'a> {
    pub doc: Option<&'a str>,
    pub metadata: &'a [String],
    pub value: Option<&'a str>,
    pub value_raw: Option<&'a str>,
    pub is_ref: bool,
}

/// Index of the first `:` that is not part of `::`.
fn single_colon(s: &str) -> Option<usize> {
    let b = s.as_bytes();
    let mut i = 0;
    while i < b.len() {
        if b[i] == b':' {
            if b.get(i + 1) == Some(&b':') {
                i += 2;
                continue;
            }
            return Some(i);
        }
        i += 1;
    }
    None
}

/// Split `k=v;k=v` at `;` outside double quotes.
fn split_pairs(v: &str) -> Vec<String> {
    let (mut out, mut cur, mut quoted) = (Vec::new(), String::new(), false);
    for c in v.chars() {
        match c {
            '"' => {
                quoted = !quoted;
                cur.push(c);
            }
            ';' if !quoted => out.push(std::mem::take(&mut cur)),
            _ => cur.push(c),
        }
    }
    out.push(cur);
    out.into_iter().filter(|p| !p.trim().is_empty()).collect()
}

/// `Name`, `#Name`, `Name:k=v;k=v` or `#Name:k=v` as a `{ name, hash?, values? }` entry. The name
/// may be qualified (`Pkg::Name`); values are typed like `--value`, and a double-quoted value is
/// text and may contain `;`.
fn metadata_arg(spec: &str) -> Result<Value, String> {
    let (head, vals) = match single_colon(spec) {
        Some(i) => (&spec[..i], Some(&spec[i + 1..])),
        None => (spec, None),
    };
    let (hash, name) = match head.strip_prefix('#') {
        Some(n) => (true, n),
        None => (vals.is_none(), head),
    };
    if name.trim().is_empty() {
        return Err(format!("Metadata \"{spec}\" has no name."));
    }
    let mut o = Map::new();
    o.insert("name".into(), json!(name.trim()));
    if hash {
        o.insert("hash".into(), json!(true));
    }
    if let Some(v) = vals {
        let mut values = Map::new();
        for pair in split_pairs(v) {
            let Some((k, x)) = pair.split_once('=') else {
                return Err(format!("Metadata value \"{pair}\" must be key=value."));
            };
            let x = x.trim();
            let val = match x.strip_prefix('"').and_then(|r| r.strip_suffix('"')) {
                Some(t) => json!(t),
                None => value_arg(x),
            };
            values.insert(k.trim().to_string(), val);
        }
        o.insert("values".into(), Value::Object(values));
    }
    Ok(Value::Object(o))
}

/// An attribute value: a boolean, or a number only when its text round-trips exactly (no leading
/// zeros, `+`, `-0` or exponent); anything else is text.
fn value_arg(v: &str) -> Value {
    if v == "true" || v == "false" {
        return json!(v == "true");
    }
    if let Ok(n) = v.parse::<i64>() {
        if n.to_string() == v {
            return json!(n);
        }
    } else if !v.contains(['e', 'E', '+']) {
        if let Some(n) = v.parse::<f64>().ok().filter(|f| f.is_finite()) {
            if n.to_string() == v && v.contains('.') {
                return json!(n);
            }
        }
    }
    json!(v)
}

#[allow(clippy::too_many_arguments)]
fn create(
    ws: &Path,
    kind: &str,
    name: &str,
    owner: &str,
    file: Option<&PathBuf>,
    id: Option<&str>,
    ty: Option<&str>,
    extra: &CreateExtras,
    dry_run: bool,
    sel: &ServerSel,
) -> Outcome {
    let mut owner_qn = owner.to_string();
    if id.is_some() || file.is_some() {
        let h = match headless::load(ws, false, false) {
            Ok(h) => h,
            Err(e) => return fail(EXIT_IO, e),
        };
        if let Some(id) = id {
            match headless::qn_of_id(&h, id) {
                Some(q) => owner_qn = q,
                None => return refused(format!("No element with id \"{id}\".")),
            }
        }
        if let Some(f) = file {
            let want = headless::rel(
                &h.root,
                &if f.is_absolute() {
                    f.clone()
                } else {
                    h.root.join(f)
                },
            );
            let hits = headless::by_qualified_name(&h, &owner_qn);
            if !hits.iter().any(|(d, _)| h.project.docs[*d].file == want) {
                return refused(format!("\"{owner_qn}\" is not declared in {want}."));
            }
        }
    }
    let mut input = json!({"owner": owner_qn, "kind": kind, "name": name});
    if let Some(t) = ty {
        input["type"] = json!(t);
    }
    if let Some(d) = extra.doc {
        input["documentation"] = json!(d);
    }
    if !extra.metadata.is_empty() {
        let mut list = Vec::new();
        for m in extra.metadata {
            match metadata_arg(m) {
                Ok(v) => list.push(v),
                Err(e) => return fail(EXIT_USAGE, e),
            }
        }
        input["metadata"] = json!(list);
    }
    if let Some(v) = extra.value {
        input["value"] = value_arg(v);
    }
    if let Some(r) = extra.value_raw {
        input["value"] = json!({"raw": r});
    }
    if extra.is_ref {
        input["ref"] = json!(true);
    }
    if let Some(o) = via_server(ws, sel, "sysml_create_element", &input, dry_run) {
        return o;
    }
    let e = match execute(ws, "sysml_create_element", &input, dry_run, &no_guard) {
        Ok(e) => e,
        Err(o) => return o,
    };
    let qn = e.structured["qualifiedName"]
        .as_str()
        .map(str::to_string)
        .unwrap_or_else(|| format!("{owner_qn}::{}", sysml_core::model::names::quote_name(name)));
    // The new element: from the file after the edit, or from the planned texts for a dry run.
    let virt;
    let (h, ids): (&Headless, bool) = match &e.after {
        Some(a) => (a, true),
        None => {
            let Some(plan) = &e.plan else {
                return fail(EXIT_IO, "The tool planned no edit.".to_string());
            };
            let mut texts = std::collections::HashMap::new();
            for d in &e.before.project.docs {
                let edits: Vec<&sysml_core::edit::TextEdit> =
                    plan.edits.iter().filter(|x| x.uri == d.uri).collect();
                if !edits.is_empty() {
                    match sysml_core::edit::apply_edits(&d.text, &edits) {
                        Ok(t) => {
                            texts.insert(d.uri.clone(), t);
                        }
                        Err(m) => return fail(EXIT_IO, m),
                    }
                }
            }
            virt = Headless {
                root: e.before.root.clone(),
                project: e.before.project.with_texts(&texts),
                sidecar: Default::default(),
                prev_ids: Default::default(),
                ambiguities: vec![],
                broken: vec![],
            };
            (&virt, false)
        }
    };
    let _ = ids;
    let Some(&(d, el)) = headless::by_qualified_name(h, &qn).first() else {
        return fail(EXIT_IO, format!("The created element {qn} was not found."));
    };
    let Some(element) = headless::element_json(h, d, el) else {
        return fail(EXIT_IO, format!("The created element {qn} has no ID."));
    };
    let desc = e.structured["description"]
        .as_str()
        .unwrap_or("Created")
        .to_string();
    let data = json!({"element": element, "dryRun": dry_run, "changes": e.changes});
    Outcome {
        exit: EXIT_OK,
        text: if dry_run {
            format!("Dry run, nothing written: {desc}")
        } else {
            desc
        },
        data,
        diagnostics: vec![],
        error: None,
    }
}

fn tool(
    ws: &Path,
    name: &str,
    args: &Option<String>,
    file: &Option<PathBuf>,
    sel: &ServerSel,
) -> Outcome {
    if sysml_physical::tools::is_physical_tool(name) {
        // Served by sysml-physical on the files of the project (D179), not by the core.
        let input: Value = match args.as_deref().map(serde_json::from_str) {
            Some(Ok(v)) => v,
            Some(Err(e)) => {
                return fail(
                    EXIT_USAGE,
                    format!("The tool arguments are not valid JSON: {e}"),
                )
            }
            None => match file.as_ref().map(std::fs::read_to_string) {
                Some(Ok(t)) => serde_json::from_str(&t).unwrap_or_else(|_| json!({})),
                Some(Err(e)) => return fail(EXIT_IO, e.to_string()),
                None => json!({}),
            },
        };
        let trusted = std::env::var("SYSML_WORKSPACE_TRUSTED")
            .map_or(true, |v| v != "0" && !v.eq_ignore_ascii_case("false"));
        return match sysml_physical::tools::call(ws, name, &input, trusted) {
            Ok(r) => {
                let failed = r.structured["summary"]["errors"].as_i64().unwrap_or(0) > 0;
                Outcome {
                    exit: if failed { EXIT_FINDINGS } else { EXIT_OK },
                    data: r.structured,
                    diagnostics: vec![],
                    error: None,
                    text: r.text,
                }
            }
            Err(e) => fail(EXIT_USAGE, e),
        };
    }
    if !tools::CORE_TOOLS.contains(&name) {
        return fail(
            EXIT_USAGE,
            format!(
                "Unknown or MCP-only tool \"{name}\". Valid names: {}.",
                tools::CORE_TOOLS.join(", ")
            ),
        );
    }
    let raw = match (args, file) {
        (Some(a), _) => a.clone(),
        (None, Some(f)) => match std::fs::read_to_string(f) {
            Ok(t) => t,
            Err(e) => return fail(EXIT_IO, format!("{}: {e}", f.display())),
        },
        (None, None) => "{}".to_string(),
    };
    let input: Value = match serde_json::from_str(&raw) {
        Ok(v) => v,
        Err(e) => {
            return fail(
                EXIT_USAGE,
                format!("The tool arguments are not valid JSON: {e}"),
            )
        }
    };
    if let Some(o) = via_server(ws, sel, name, &input, false) {
        return o;
    }
    match execute(ws, name, &input, false, &no_guard) {
        Ok(e) => finish(e, false),
        Err(o) => o,
    }
}

pub fn run(ws: &Path, cmd: &Command) -> Option<Outcome> {
    Some(match cmd {
        Command::Create {
            kind,
            name,
            owner,
            file,
            id,
            ty,
            doc,
            metadata,
            value,
            value_raw,
            is_ref,
            dry_run,
            server,
        } => create(
            ws,
            kind,
            name,
            owner,
            file.as_ref(),
            id.as_deref(),
            ty.as_deref(),
            &CreateExtras {
                doc: doc.as_deref(),
                metadata,
                value: value.as_deref(),
                value_raw: value_raw.as_deref(),
                is_ref: *is_ref,
            },
            *dry_run,
            server,
        ),
        Command::Rename {
            target,
            new_name,
            dry_run,
            server,
        } => {
            let qn = match resolve(ws, target) {
                Ok(q) => q,
                Err(o) => return Some(o),
            };
            simple(
                ws,
                server,
                "sysml_rename_element",
                json!({"element": qn, "newName": new_name}),
                *dry_run,
            )
        }
        Command::Delete {
            target,
            force,
            dry_run,
            server,
        } => delete(ws, target, *force, *dry_run, server),
        Command::Set {
            target,
            pairs,
            dry_run,
            server,
        } => set(ws, target, pairs, *dry_run, server),
        Command::Relate {
            kind,
            from,
            to,
            dry_run,
            server,
        } => {
            let input = if kind == "satisfy" {
                json!({"kind": kind, "requirement": to, "by": from})
            } else {
                json!({"kind": kind, "source": from, "target": to})
            };
            simple(ws, server, "sysml_create_relationship", input, *dry_run)
        }
        Command::Tool {
            name,
            args,
            args_file,
            server,
        } => tool(ws, name, args, args_file, server),
        _ => return None,
    })
}
