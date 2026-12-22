//! `model/plan` and `model/diagram` (tasks 4.2, 4.2a, 4.3, design D133).

use super::*;
use sysml_core::diagram::{self, Described, Directory, Locator, Versioned};
use sysml_core::edit::{LoadedDiagram, Op, Project, SourceFile};
use sysml_core::ids::is_valid_id;

/// UTF-16 offset of a byte offset.
fn utf16_at(text: &str, byte: usize) -> usize {
    text[..byte.min(text.len())].encode_utf16().count()
}

/// A plan in the shape of the TypeScript planner: the same JSON, with edits as UTF-16 offset ranges
/// into the text each document had when planned (`text_of`). Also the plan of `sysml/applyPlan`.
pub(crate) fn ts_plan<'a>(
    plan: &sysml_core::edit::Plan,
    text_of: &dyn Fn(&str) -> Option<&'a str>,
) -> Value {
    let mut pj = serde_json::to_value(plan).unwrap_or(Value::Null);
    pj["edits"] = Value::Array(
        plan.edits
            .iter()
            .map(|e| {
                let t = text_of(&e.uri).unwrap_or("");
                json!({"uri": e.uri, "range": {"start": utf16_at(t, e.start), "end": utf16_at(t, e.end)}, "newText": e.new_text})
            })
            .collect(),
    );
    pj
}

fn lsp_pos(text: &str, byte: usize) -> Value {
    let b = byte.min(text.len());
    let before = &text[..b];
    let line = before.matches('\n').count();
    let start = before.rfind('\n').map_or(0, |i| i + 1);
    json!({"line": line, "character": text[start..b].encode_utf16().count()})
}

/// Qualified-name based lookups over the server state (no re-parse).
struct Dir {
    /// Qualified name to the elements that have it (ID and file); more than one is ambiguous.
    by_qn: HashMap<String, Vec<(String, String)>>,
    qn: HashMap<String, Option<String>>,
}

impl Directory for Dir {
    fn id_for_qualified_name(&self, qn: &str) -> Option<String> {
        match self.by_qn.get(qn).map(Vec::as_slice) {
            Some([(id, _)]) => Some(id.clone()),
            _ => None,
        }
    }
    fn id_for_locator(&self, _l: &Locator) -> Option<String> {
        None
    }
    fn describe(&self, id: &str) -> Option<Described> {
        self.qn.get(id).map(|q| Described {
            qualified_name: q.clone(),
            locator: None,
        })
    }
}

/// Replace the element references of an intent by stable IDs: `{"$el": "A::B"}` (qualified name) or
/// `{"$el": {"uri": ..., "offset": n}}` (the element that starts at a UTF-16 offset, for elements
/// without a qualified name); plain strings under `id`, `owner`, `typeId` and `position.after` may be
/// qualified names too. A reference that matches nothing, or several elements, is an error that names it.
fn resolve_refs(
    v: &mut Value,
    find: &dyn Fn(&Value) -> Result<String, String>,
) -> Result<(), String> {
    match v {
        Value::Object(o) => {
            if o.len() == 1 {
                if let Some(r) = o.get("$el") {
                    *v = Value::String(find(r)?);
                    return Ok(());
                }
            }
            for x in o.values_mut() {
                resolve_refs(x, find)?;
            }
        }
        Value::Array(a) => {
            for x in a.iter_mut() {
                resolve_refs(x, find)?;
            }
        }
        _ => {}
    }
    Ok(())
}

fn resolve_names(
    v: &mut Value,
    find: &dyn Fn(&Value) -> Result<String, String>,
) -> Result<(), String> {
    let fix = |s: &mut Value| -> Result<(), String> {
        if let Some(t) = s.as_str() {
            // `qn:`: a dependency's element, found above (`dependency_ref`).
            if !is_valid_id(t) && !t.starts_with("qn:") {
                *s = Value::String(find(&Value::String(t.to_string()))?);
            }
        }
        Ok(())
    };
    if let Value::Object(o) = v {
        for k in ["id", "owner", "typeId"] {
            if let Some(x) = o.get_mut(k) {
                fix(x)?;
            }
        }
        if let Some(Value::Object(p)) = o.get_mut("position") {
            if let Some(x) = p.get_mut("after") {
                fix(x)?;
            }
        }
    }
    Ok(())
}

/// Plan the operations one after the other: each is planned against the text the earlier ones produce
/// (so a name an earlier operation changed is the one a later one sees), and the result is one edit per
/// changed file, relative to the text the request started from.
fn plan_all(
    files: &[SourceFile],
    deps: &[SourceFile],
    sidecar: &sysml_core::ids::Sidecar,
    diagrams: Vec<LoadedDiagram>,
    ops: &[Op],
    follow: &mut Option<sysml_core::edit::Dependents>,
) -> sysml_core::edit::PlanResult {
    let first = Project::new(files, sidecar)
        .with_dependencies(deps.to_vec())
        .with_diagrams(diagrams.clone());
    if let [op] = ops {
        let p = first.plan(op)?;
        if let Some(d) = follow.as_mut() {
            d.step(&p)?;
        }
        return Ok(p);
    }
    let original: Vec<(String, String)> = files
        .iter()
        .map(|f| (f.uri.clone(), f.text.clone()))
        .collect();
    let mut texts: Vec<(String, String)> = original.clone();
    let originals = diagrams.clone();
    let mut diags = diagrams;
    let mut merged: Option<sysml_core::edit::Plan> = None;
    let mut project = first;
    for (k, op) in ops.iter().enumerate() {
        if k > 0 {
            let now: Vec<SourceFile> = files
                .iter()
                .map(|f| SourceFile {
                    uri: f.uri.clone(),
                    file: f.file.clone(),
                    text: texts
                        .iter()
                        .find(|t| t.0 == f.uri)
                        .map(|t| t.1.clone())
                        .unwrap_or_default(),
                })
                .collect();
            // Each step reconciles against the sidecar the previous step produced: an element renamed and
            // changed again by earlier operations is still found by its ID.
            let previous = project.sidecar().clone();
            project = Project::new(&now, &previous)
                .with_dependencies(deps.to_vec())
                .with_diagrams(diags.clone());
        }
        let p = project.plan(op)?;
        if let Some(d) = follow.as_mut() {
            d.step(&p)?;
        }
        let mut by_uri: Vec<(String, Vec<&sysml_core::edit::TextEdit>)> = Vec::new();
        for e in &p.edits {
            match by_uri.iter_mut().find(|(u, _)| *u == e.uri) {
                Some((_, v)) => v.push(e),
                None => by_uri.push((e.uri.clone(), vec![e])),
            }
        }
        for (uri, es) in by_uri {
            let Some(slot) = texts.iter_mut().find(|t| t.0 == uri) else {
                continue;
            };
            slot.1 = sysml_core::edit::apply_edits(&slot.1, &es)
                .map_err(|e| sysml_core::edit::Refused { refused: e })?;
        }
        for u in &p.diagram_updates {
            match diags.iter_mut().find(|d| d.uri == u.uri) {
                Some(d) => *d = LoadedDiagram::new(u.uri.clone(), u.text.clone()),
                None => diags.push(LoadedDiagram::new(u.uri.clone(), u.text.clone())),
            }
        }
        match merged.as_mut() {
            None => merged = Some(p),
            Some(m) => {
                m.description = format!("{}; {}", m.description, p.description);
                for id in p.affected_ids {
                    if !m.affected_ids.contains(&id) {
                        m.affected_ids.push(id);
                    }
                }
                m.sidecar.extend(p.sidecar);
                for u in p.diagram_updates {
                    match m.diagram_updates.iter_mut().find(|x| x.uri == u.uri) {
                        Some(x) => *x = u,
                        None => m.diagram_updates.push(u),
                    }
                }
                m.diagram_list_notes.extend(p.diagram_list_notes);
                m.unjudged += p.unjudged;
                for sd in p.skipped_diagrams {
                    if !m.skipped_diagrams.contains(&sd) {
                        m.skipped_diagrams.push(sd);
                    }
                }
                m.diagram_items.extend(p.diagram_items);
                m.new_files.extend(p.new_files);
                m.created.extend(p.created);
                if p.nest.is_some() {
                    m.nest = p.nest;
                }
                if p.remaining_references.is_some() {
                    m.remaining_references = p.remaining_references;
                }
            }
        }
    }
    let mut m = merged.ok_or(sysml_core::edit::Refused {
        refused: "No change.".to_string(),
    })?;
    // One edit per changed file: the part of the text between the common start and the common end.
    m.edits.clear();
    m.sources.clear();
    for ((uri, old), (_, new)) in original.iter().zip(texts.iter()) {
        m.sources.push(sysml_core::edit::source_of(uri, old));
        if old == new {
            continue;
        }
        let ob = old.as_bytes();
        let nb = new.as_bytes();
        let mut start = ob.iter().zip(nb).take_while(|(a, b)| a == b).count();
        while !old.is_char_boundary(start) || !new.is_char_boundary(start) {
            start -= 1;
        }
        let max_tail = ob.len().min(nb.len()) - start;
        let mut tail = ob
            .iter()
            .rev()
            .zip(nb.iter().rev())
            .take(max_tail)
            .take_while(|(a, b)| a == b)
            .count();
        while !old.is_char_boundary(ob.len() - tail) || !new.is_char_boundary(nb.len() - tail) {
            tail -= 1;
        }
        m.edits.push(sysml_core::edit::TextEdit {
            uri: uri.clone(),
            start,
            end: ob.len() - tail,
            new_text: new[start..nb.len() - tail].to_string(),
        });
    }
    // Diagram files the plan rewrites are read too.
    for u in &m.diagram_updates {
        if let Some(d) = originals.iter().find(|d| d.uri == u.uri) {
            m.sources.push(sysml_core::edit::source_of(&u.uri, &d.text));
        }
    }
    Ok(m)
}

impl Server {
    fn directory(&self, mi: usize) -> Dir {
        let mut by_qn: HashMap<String, Vec<(String, String)>> = HashMap::new();
        let mut qn = HashMap::new();
        for (_, d) in self.models[mi].engine.ws.workspace_docs() {
            for (i, e) in d.tree.elements.iter().enumerate() {
                if let Some(id) = self.models[mi].ids.id_of(&d.uri, i) {
                    qn.insert(id.to_string(), e.qualified_name.clone());
                    if let Some(q) = &e.qualified_name {
                        by_qn
                            .entry(q.clone())
                            .or_default()
                            .push((id.to_string(), d.uri.clone()));
                    }
                }
            }
        }
        Dir { by_qn, qn }
    }

    /// The reference to an element of another open project that model `mi` holds as a dependency: it
    /// has an ID in its own project only (D246), so the planner finds it by its name.
    fn dependency_ref(&self, mi: usize, q: &str) -> Option<String> {
        if !self.divided {
            return None;
        }
        let ws = &self.models[mi].engine.ws;
        let mut found = ws
            .with_qualified_name(q)
            .into_iter()
            .filter(|e| !ws.is_library(*e));
        let one = found.next()?;
        (found.next().is_none() && self.owner(ws.uri(one.doc)) != mi).then(|| format!("qn:{q}"))
    }

    /// The stable ID a reference of an intent stands for, or why there is none.
    fn find_ref(&self, mi: usize, dir: &Dir, r: &Value) -> Result<String, String> {
        match r {
            Value::String(q) => match dir.by_qn.get(q).map(Vec::as_slice) {
                Some([(id, _)]) => Ok(id.clone()),
                Some(many) => Err(format!(
                    "'{q}' is ambiguous: it names {} elements ({}). Address one by its ID.",
                    many.len(),
                    many.iter()
                        .map(|(id, uri)| format!("{id} in {uri}"))
                        .collect::<Vec<_>>()
                        .join(", ")
                )),
                None => self
                    .dependency_ref(mi, q)
                    .ok_or_else(|| format!("'{q}' does not name an element of the model.")),
            },
            Value::Object(o) => {
                let missing = || {
                    "The element is not in the model any more; refresh and try again.".to_string()
                };
                let key = canonical(o.get("uri").and_then(Value::as_str).ok_or_else(missing)?);
                let units = o
                    .get("offset")
                    .and_then(Value::as_u64)
                    .ok_or_else(missing)? as usize;
                let text = self.text_of(&key).ok_or_else(missing)?;
                let mut u = 0;
                let mut byte = text.len();
                for (i, c) in text.char_indices() {
                    if u >= units {
                        byte = i;
                        break;
                    }
                    u += c.len_utf16();
                }
                let slot = self.models[mi]
                    .engine
                    .ws
                    .slot_of(&key)
                    .ok_or_else(missing)?;
                let best = self.models[mi]
                    .engine
                    .ws
                    .tree(slot)
                    .elements
                    .iter()
                    .enumerate()
                    .filter(|(_, e)| e.span.start == byte)
                    .min_by_key(|(_, e)| e.span.end)
                    .ok_or_else(missing)?;
                self.models[mi]
                    .ids
                    .id_of(&key, best.0)
                    .map(str::to_string)
                    .ok_or_else(missing)
            }
            _ => Err("Not an element reference.".to_string()),
        }
    }

    /// The documents and closed diagram files the request works on: every document as the server holds it.
    pub(crate) fn inputs_of(
        &self,
        mi: usize,
        params: &Value,
    ) -> (Vec<SourceFile>, Vec<LoadedDiagram>) {
        let mut files = Vec::new();
        let keys = self.model_keys(mi);
        for k in keys {
            let Some(text) = self.models[mi].engine.text_string(&k) else {
                continue;
            };
            let uri = self
                .lsp_uri(&k)
                .map_or_else(|| k.clone(), |u| u.as_str().to_string());
            files.push(SourceFile {
                uri,
                file: self.rel_in(mi, &k),
                text: text.clone(),
            });
        }
        let diagrams: Vec<LoadedDiagram> = params
            .get("diagrams")
            .and_then(Value::as_array)
            .map(|a| {
                a.iter()
                    .filter_map(|d| {
                        Some(LoadedDiagram::new(
                            d.get("uri")?.as_str()?,
                            d.get("text")?.as_str()?,
                        ))
                    })
                    .collect()
            })
            .unwrap_or_default();
        (files, diagrams)
    }

    /// Whether a diagram file belongs to model `mi` (D243): the client sends those of every project,
    /// and another one may show elements of the same names.
    fn owns_diagram(&self, mi: usize, uri: &str) -> bool {
        uri_to_path(uri).is_none_or(|p| self.owner_of_path(&p) == mi)
    }

    /// The project the request works on.
    fn project_of(&self, mi: usize, params: &Value) -> Project {
        let (files, mut diagrams) = self.inputs_of(mi, params);
        diagrams.retain(|d| self.owns_diagram(mi, &d.uri));
        let (files, deps) = self.split_dependencies(mi, files);
        Project::new(&files, self.models[mi].ids.sidecar())
            .with_dependencies(deps)
            .with_diagrams(diagrams)
    }

    /// `model/preview`: read-only reports of the planner. `{kind: "findReplace", options}` is the list of
    /// planned changes; `{kind: "deleteImpact", id, diagrams?, refs?}` is what deleting an element affects;
    /// `{kind: "relationshipKinds", source, target?, deep?}` is the kinds between two elements (or the candidates for the other end).
    pub(crate) fn preview_request(
        &self,
        mi: usize,
        params: &Value,
    ) -> Result<Value, (ErrorCode, String)> {
        let project = self.project_of(mi, params);
        match params.get("kind").and_then(Value::as_str) {
            Some("findReplace") => {
                let o = params.get("options").cloned().unwrap_or(Value::Null);
                let text = |k: &str| o.get(k).and_then(Value::as_str).unwrap_or("").to_string();
                let flag = |k: &str| o.get(k).and_then(Value::as_bool).unwrap_or(false);
                let opts = sysml_core::edit::FindReplaceOptions {
                    find: text("find"),
                    replace: text("replace"),
                    scope: sysml_core::edit::Scope::parse(o.get("scope").and_then(Value::as_str)),
                    match_case: flag("matchCase"),
                    whole_word: flag("wholeWord"),
                };
                let mut out = serde_json::to_value(project.preview_find_replace(&opts))
                    .map_err(|e| (ErrorCode::InternalError, e.to_string()))?;
                if out["ok"] == Value::Bool(true) {
                    let op = sysml_core::edit::Op::FindReplace {
                        find: opts.find.clone(),
                        replace: opts.replace.clone(),
                        scope: o.get("scope").and_then(Value::as_str).map(String::from),
                        match_case: Some(opts.match_case),
                        whole_word: Some(opts.whole_word),
                        only: None,
                    };
                    if let Value::Object(m) = &mut out {
                        m.extend(self.find_replace_dependents(mi, &project, &op));
                    }
                }
                Ok(out)
            }
            Some("deleteImpact") => {
                let dir = self.directory(mi);
                let mut id = params.get("id").cloned().unwrap_or(Value::Null);
                if let Value::Object(_) = id {
                    id = json!({"$el": id["$el"].clone()});
                    if let Err(e) = resolve_refs(&mut id, &|r| self.find_ref(mi, &dir, r)) {
                        return Ok(json!({"refused": e}));
                    }
                } else if let Some(q) = id.as_str().filter(|q| !is_valid_id(q)) {
                    match self.find_ref(mi, &dir, &Value::String(q.to_string())) {
                        Ok(i) => id = Value::String(i),
                        Err(e) => return Ok(json!({"refused": e})),
                    }
                }
                let id = id
                    .as_str()
                    .ok_or((ErrorCode::InvalidParams, "missing id".to_string()))?
                    .to_string();
                let refs: Vec<sysml_core::edit::DiagramRefs> = params
                    .get("refs")
                    .and_then(Value::as_array)
                    .map(|a| {
                        a.iter()
                            .filter_map(|d| {
                                Some(sysml_core::edit::DiagramRefs {
                                    uri: d.get("uri")?.as_str()?.to_string(),
                                    refs: d
                                        .get("refs")?
                                        .as_array()?
                                        .iter()
                                        .filter_map(|r| r.as_str().map(str::to_string))
                                        .collect(),
                                })
                            })
                            .filter(|d: &sysml_core::edit::DiagramRefs| {
                                self.owns_diagram(mi, &d.uri)
                            })
                            .collect()
                    })
                    .unwrap_or_default();
                match project.delete_impact(&id, &refs) {
                    Ok(r) => {
                        let mut v = serde_json::to_value(r)
                            .map_err(|e| (ErrorCode::InternalError, e.to_string()))?;
                        // The uses in the open projects that depend on this one (D247).
                        if let Some(sysml_core::edit::Followable::Delete { uri, start, end }) =
                            project.follow_of_delete(&id)
                        {
                            let all = open_diagrams(params);
                            let inputs =
                                self.dependent_inputs(mi, &|d| self.diagrams_owned_by(d, &all));
                            if !inputs.is_empty() {
                                let reports = sysml_core::edit::Dependents::preview_delete(
                                    inputs, &uri, start, end,
                                );
                                v["dependents"] = json!(reports);
                            }
                            let nu = self.unloaded_dependents(mi);
                            if !nu.is_empty() {
                                v["notUpdated"] = json!(nu);
                            }
                        }
                        Ok(v)
                    }
                    Err(r) => Ok(json!({"refused": r.refused})),
                }
            }
            Some("relationshipKinds") => {
                // `{source, target?, deep?}`: a reference is a qualified name or `{qualifiedName, uri?}`. With a
                // target, the kinds from source to target; without, the candidates for the other end.
                let find = |k: &str| -> Result<Option<sysml_core::workspace::Eid>, String> {
                    let (qn, uri) = match params.get(k) {
                        None | Some(Value::Null) => return Ok(None),
                        Some(Value::String(q)) => (q.clone(), None),
                        Some(o) => (
                            o.get("qualifiedName")
                                .and_then(Value::as_str)
                                .unwrap_or("")
                                .to_string(),
                            o.get("uri").and_then(Value::as_str).map(str::to_string),
                        ),
                    };
                    project
                        .find_by_qualified_name(&qn, uri.as_deref())
                        .map(Some)
                        .ok_or(format!("No element with qualified name \"{qn}\"."))
                };
                let source = match find("source") {
                    Ok(Some(s)) => s,
                    Ok(None) => {
                        return Err((ErrorCode::InvalidParams, "missing source".to_string()))
                    }
                    Err(e) => return Ok(json!({"refused": e})),
                };
                match find("target") {
                    Err(e) => Ok(json!({"refused": e})),
                    Ok(Some(t)) => {
                        let deep = params.get("deep").and_then(Value::as_bool).unwrap_or(true);
                        let kinds = sysml_core::edit::relationship_kinds(&project, source, t, deep);
                        serde_json::to_value(json!({"kinds": kinds}))
                            .map_err(|e| (ErrorCode::InternalError, e.to_string()))
                    }
                    Ok(None) => Ok(json!({
                        "candidates": project.relationship_candidates(source).into_iter()
                            .map(|(qn, uri)| json!({"qualifiedName": qn, "uri": uri}))
                            .collect::<Vec<_>>()
                    })),
                }
            }
            _ => Err((ErrorCode::InvalidParams, "unknown preview kind".to_string())),
        }
    }

    /// Why the plan cannot be trusted for a document it edits, or None. An open document must have the version the
    /// client planned against; a closed one must still have on disk the text the server indexed.
    fn stale_reason(&self, params: &Value, plan: &sysml_core::edit::Plan) -> Option<String> {
        let versions = params.get("docVersions").and_then(Value::as_object);
        for e in &plan.edits {
            let key = canonical(&e.uri);
            if self.open.contains(&key) {
                let want = versions
                    .and_then(|v| v.iter().find(|(u, _)| canonical(u) == key))
                    .and_then(|(_, v)| v.as_i64());
                match (want, self.versions.get(&key)) {
                    (Some(w), Some(h)) if i64::from(*h) == w => {}
                    _ => {
                        return Some(format!(
                        "{} is open but the edit was not planned against a known version of it.",
                        e.uri
                    ))
                    }
                }
            } else if let (Some(path), Some(held)) = (self.paths.get(&key), self.text_of(&key)) {
                match std::fs::read_to_string(path) {
                    Ok(disk) if disk == *held => {}
                    _ => {
                        return Some(format!(
                            "{} changed on disk since the server indexed it.",
                            e.uri
                        ))
                    }
                }
            }
        }
        None
    }

    /// `model/plan`: `{intent, docVersions?, diagrams?}` to `{edit, plan, selection, description}` or `{refused}`.
    /// Nothing is changed: the client applies the edit.
    pub(crate) fn plan_request(
        &self,
        mi: usize,
        params: &Value,
    ) -> Result<Value, (ErrorCode, String)> {
        let mut intent = params
            .get("intent")
            .cloned()
            .ok_or((ErrorCode::InvalidParams, "missing intent".to_string()))?;
        // Documents the client planned against must still be at that version.
        if let Some(Value::Object(vs)) = params.get("docVersions") {
            for (uri, v) in vs {
                let key = canonical(uri);
                if let (Some(want), Some(have)) = (v.as_i64(), self.versions.get(&key)) {
                    if i64::from(*have) != want {
                        return Ok(json!({
                            "refused": format!("{uri} changed since the edit was planned (version {have}, planned against {want})."),
                            "stale": true
                        }));
                    }
                }
            }
        }
        let dir = self.directory(mi);
        let find = |r: &Value| self.find_ref(mi, &dir, r);
        if let Err(e) = resolve_refs(&mut intent, &find) {
            return Ok(json!({"refused": e}));
        }
        // Several operations (changes of one element) are planned against the same text and merged.
        let mut items = match intent {
            Value::Array(a) => a,
            one => vec![one],
        };
        for i in &mut items {
            if let Err(e) = resolve_names(i, &find) {
                return Ok(json!({"refused": e}));
            }
        }
        let ops: Vec<Op> = items
            .into_iter()
            .map(serde_json::from_value)
            .collect::<Result<_, _>>()
            .map_err(|e| (ErrorCode::InvalidParams, format!("invalid intent: {e}")))?;
        let (files, mut diagrams) = self.inputs_of(mi, params);
        // The client sends the diagram files of every project; a diagram belongs to the project of its
        // file (D243). Those of the open projects that depend on this one follow with them (D247).
        diagrams.retain(|d| self.owns_diagram(mi, &d.uri));
        let all_diagrams = open_diagrams(params);
        let inputs = self.dependent_inputs(mi, &|d| self.diagrams_owned_by(d, &all_diagrams));
        let held: HashMap<String, String> = inputs
            .iter()
            .flat_map(|i| i.sources.iter().map(|f| (f.uri.clone(), f.text.clone())))
            .collect();
        let mut follow = (!inputs.is_empty()).then(|| sysml_core::edit::Dependents::new(inputs));
        let (files, deps) = self.split_dependencies(mi, files);
        let project = Project::new(&files, self.models[mi].ids.sidecar())
            .with_dependencies(deps.clone())
            .with_diagrams(diagrams.clone());
        let planned = plan_all(
            &files,
            &deps,
            self.models[mi].ids.sidecar(),
            diagrams,
            &ops,
            &mut follow,
        );
        match planned {
            Err(r) => Ok(json!({"refused": r.refused})),
            Ok(mut plan) => {
                // A project never plans an edit of a dependency's file (D246).
                if let Some(e) = plan
                    .edits
                    .iter()
                    .find(|e| deps.iter().any(|d| d.uri == e.uri))
                {
                    return Ok(json!({"refused": format!(
                        "{} belongs to a dependency of this project; edit it in its own project.",
                        e.uri
                    )}));
                }
                let mut followed = Vec::new();
                if let Some(d) = follow {
                    let done = d.finish();
                    done.merge_into(&mut plan);
                    followed = done.reports;
                }
                if let Some(why) = self.stale_reason(params, &plan) {
                    return Ok(json!({"refused": why, "stale": true}));
                }
                let mut by_uri: Vec<(String, Vec<&sysml_core::edit::TextEdit>)> = Vec::new();
                for e in &plan.edits {
                    match by_uri.iter_mut().find(|(u, _)| *u == e.uri) {
                        Some((_, v)) => v.push(e),
                        None => by_uri.push((e.uri.clone(), vec![e])),
                    }
                }
                let text_of = |uri: &str| {
                    project
                        .doc_by_uri(uri)
                        .map(|d| d.text.as_str())
                        .or_else(|| held.get(uri).map(String::as_str))
                };
                let changes: Vec<Value> = by_uri
                    .iter()
                    .map(|(uri, es)| {
                        let t = text_of(uri).unwrap_or("");
                        let version = self
                            .versions
                            .get(&canonical(uri))
                            .map_or(Value::Null, |v| json!(v));
                        json!({
                            "textDocument": {"uri": uri, "version": version},
                            "edits": es.iter().map(|e| json!({
                                "range": {"start": lsp_pos(t, e.start), "end": lsp_pos(t, e.end)},
                                "newText": e.new_text,
                            })).collect::<Vec<_>>(),
                        })
                    })
                    .collect();
                let pj = ts_plan(&plan, &text_of);
                let mut reply = json!({
                    "edit": {"documentChanges": changes},
                    "plan": pj,
                    "selection": plan.affected_ids,
                    "description": plan.description,
                });
                if !plan.follows.is_empty() {
                    reply["followed"] = json!(followed);
                    let not_updated = self.unloaded_dependents(mi);
                    if !not_updated.is_empty() {
                        reply["notUpdated"] = json!(not_updated);
                    }
                }
                Ok(reply)
            }
        }
    }

    /// `model/diagram`: `{uri}` (a `.sysmld` file, read from disk) or `{text}`; the version 2 diagram (a
    /// version 1 file is upgraded in memory, nothing is written), what each element currently is, and `server_ms`.
    pub(crate) fn diagram_request(
        &self,
        mi: usize,
        params: &Value,
    ) -> Result<Value, (ErrorCode, String)> {
        let t0 = Instant::now();
        let text = match params.get("text").and_then(Value::as_str) {
            Some(t) => t.to_string(),
            None => {
                let uri = params
                    .get("uri")
                    .and_then(Value::as_str)
                    .ok_or((ErrorCode::InvalidParams, "missing uri or text".to_string()))?;
                let path = uri_to_path(uri)
                    .ok_or((ErrorCode::InvalidParams, "not a file uri".to_string()))?;
                std::fs::read_to_string(path)
                    .map_err(|e| (ErrorCode::RequestFailed, format!("cannot read {uri}: {e}")))?
            }
        };
        let dir = self.directory(mi);
        let read = diagram::read(&text).map_err(|e| (ErrorCode::RequestFailed, e))?;
        let (mut d, report, migrated) = match read {
            Versioned::V2(mut d) => {
                let r = diagram::refresh(&mut d, &dir);
                (d, r, false)
            }
            Versioned::V1(v1) => {
                let (d, r) = diagram::upgrade(&v1, &dir);
                (d, r, true)
            }
        };
        let _ = &mut d;
        let mut elements = serde_json::Map::new();
        let mut ids: Vec<&String> = Vec::new();
        for n in &d.nodes {
            ids.extend(n.element.id.as_ref());
        }
        for e in &d.edges {
            ids.extend(e.element.id.as_ref());
        }
        for id in ids {
            if elements.contains_key(id) {
                continue;
            }
            if let Some((key, el)) = self.models[mi].ids.locate(id) {
                if let Some(slot) = self.models[mi].engine.ws.slot_of(key) {
                    let e = &self.models[mi].engine.ws.tree(slot).elements[el];
                    elements.insert(
                        id.clone(),
                        json!({
                            "kind": format!("{:?}", e.kind),
                            "name": e.name,
                            "qualifiedName": e.qualified_name,
                            "uri": self.lsp_uri(key).map_or_else(|| key.to_string(), |u| u.as_str().to_string()),
                        }),
                    );
                }
            }
        }
        Ok(json!({
            "diagram": serde_json::to_value(&d).unwrap_or(Value::Null),
            "migrated": migrated,
            "unresolved": report.unresolved.iter().map(|u| json!({"key": u.key, "hint": u.hint})).collect::<Vec<_>>(),
            "elements": elements,
            "server_ms": t0.elapsed().as_secs_f64() * 1000.0,
        }))
    }
}
