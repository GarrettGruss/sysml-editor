//! `model/plan` and `model/diagram` (tasks 4.2, 4.2a, 4.3, design D133).

use super::*;
use sysml_core::diagram::{self, Described, Directory, Locator, Versioned};
use sysml_core::edit::{LoadedDiagram, Op, Project, SourceFile};
use sysml_core::ids::is_valid_id;

/// UTF-16 offset of a byte offset.
fn utf16_at(text: &str, byte: usize) -> usize {
    text[..byte.min(text.len())].encode_utf16().count()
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
    by_qn: HashMap<String, String>,
    qn: HashMap<String, Option<String>>,
}

impl Directory for Dir {
    fn id_for_qualified_name(&self, qn: &str) -> Option<String> {
        self.by_qn.get(qn).cloned()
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
/// qualified names too. A reference that matches nothing is left as the text it was.
fn resolve_refs(v: &mut Value, find: &dyn Fn(&Value) -> Option<String>) {
    match v {
        Value::Object(o) => {
            if o.len() == 1 {
                if let Some(r) = o.get("$el") {
                    let id = find(r).unwrap_or_else(|| "e_unresolved".to_string());
                    *v = Value::String(id);
                    return;
                }
            }
            for x in o.values_mut() {
                resolve_refs(x, find);
            }
        }
        Value::Array(a) => a.iter_mut().for_each(|x| resolve_refs(x, find)),
        _ => {}
    }
}

fn resolve_names(v: &mut Value, by_qn: &HashMap<String, String>) {
    let fix = |s: &mut Value| {
        if let Some(t) = s.as_str() {
            if !is_valid_id(t) {
                if let Some(id) = by_qn.get(t) {
                    *s = Value::String(id.clone());
                }
            }
        }
    };
    if let Value::Object(o) = v {
        for k in ["id", "owner", "typeId"] {
            if let Some(x) = o.get_mut(k) {
                fix(x);
            }
        }
        if let Some(Value::Object(p)) = o.get_mut("position") {
            if let Some(x) = p.get_mut("after") {
                fix(x);
            }
        }
    }
}

/// Plan each operation against the project and merge the plans; the edits of the operations must not overlap.
fn plan_all(project: &Project, ops: &[Op]) -> sysml_core::edit::PlanResult {
    let mut merged: Option<sysml_core::edit::Plan> = None;
    for op in ops {
        let p = project.plan(op)?;
        match merged.as_mut() {
            None => merged = Some(p),
            Some(m) => {
                for e in &p.edits {
                    if m.edits
                        .iter()
                        .any(|x| x.uri == e.uri && e.start < x.end && x.start < e.end)
                    {
                        return Err(sysml_core::edit::Refused {
                            refused: "The changes overlap in the text; make them one at a time."
                                .to_string(),
                        });
                    }
                }
                m.edits.extend(p.edits);
                m.description = format!("{}; {}", m.description, p.description);
                for id in p.affected_ids {
                    if !m.affected_ids.contains(&id) {
                        m.affected_ids.push(id);
                    }
                }
                m.sidecar.extend(p.sidecar);
                for src in p.sources {
                    if !m.sources.iter().any(|x| x.uri == src.uri) {
                        m.sources.push(src);
                    }
                }
                if !p.diagram_updates.is_empty() {
                    m.diagram_updates = p.diagram_updates;
                }
                m.unjudged += p.unjudged;
                m.skipped_diagrams.extend(p.skipped_diagrams);
                m.diagram_items.extend(p.diagram_items);
            }
        }
    }
    merged.ok_or(sysml_core::edit::Refused {
        refused: "No change.".to_string(),
    })
}

impl Server {
    fn directory(&self) -> Dir {
        let mut by_qn = HashMap::new();
        let mut qn = HashMap::new();
        for (_, d) in self.engine.ws.workspace_docs() {
            for (i, e) in d.tree.elements.iter().enumerate() {
                if let Some(id) = self.ids.id_of(&d.uri, i) {
                    qn.insert(id.to_string(), e.qualified_name.clone());
                    if let Some(q) = &e.qualified_name {
                        by_qn.insert(q.clone(), id.to_string());
                    }
                }
            }
        }
        Dir { by_qn, qn }
    }

    /// The stable ID a reference of an intent stands for.
    fn find_ref(&self, dir: &Dir, r: &Value) -> Option<String> {
        match r {
            Value::String(q) => dir.by_qn.get(q).cloned(),
            Value::Object(o) => {
                let key = canonical(o.get("uri")?.as_str()?);
                let units = o.get("offset")?.as_u64()? as usize;
                let text = self.text_of(&key)?;
                let mut u = 0;
                let mut byte = text.len();
                for (i, c) in text.char_indices() {
                    if u >= units {
                        byte = i;
                        break;
                    }
                    u += c.len_utf16();
                }
                let slot = self.engine.ws.slot_of(&key)?;
                let best = self
                    .engine
                    .ws
                    .tree(slot)
                    .elements
                    .iter()
                    .enumerate()
                    .filter(|(_, e)| e.span.start == byte)
                    .min_by_key(|(_, e)| e.span.end)?;
                self.ids.id_of(&key, best.0).map(str::to_string)
            }
            _ => None,
        }
    }

    /// The project the request works on: every document as the server holds it, and the closed diagram files the client sent.
    fn project_of(&self, params: &Value) -> Project {
        let mut files = Vec::new();
        let mut keys = self.all_keys();
        keys.sort();
        for k in keys {
            let Some(text) = self.text_of(&k) else {
                continue;
            };
            let uri = self
                .lsp_uri(&k)
                .map_or_else(|| k.clone(), |u| u.as_str().to_string());
            files.push(SourceFile {
                uri,
                file: self.rel_of(&k),
                text: text.clone(),
            });
        }
        // The diagram files the client holds closed: renames and moves keep their references in step
        // (open diagrams follow in memory and are never rewritten by a model edit).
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
        Project::new(&files, self.ids.sidecar()).with_diagrams(diagrams)
    }

    /// `model/preview`: read-only reports of the planner. `{kind: "findReplace", options}` is the list of
    /// planned changes; `{kind: "deleteImpact", id, diagrams?, refs?}` is what deleting an element affects.
    pub(crate) fn preview_request(&self, params: &Value) -> Result<Value, (ErrorCode, String)> {
        let project = self.project_of(params);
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
                serde_json::to_value(project.preview_find_replace(&opts))
                    .map_err(|e| (ErrorCode::InternalError, e.to_string()))
            }
            Some("deleteImpact") => {
                let dir = self.directory();
                let mut id = params.get("id").cloned().unwrap_or(Value::Null);
                if let Value::Object(_) = id {
                    id = json!({"$el": id["$el"].clone()});
                    resolve_refs(&mut id, &|r| self.find_ref(&dir, r));
                } else if let Some(q) = id.as_str().and_then(|q| dir.by_qn.get(q)) {
                    id = Value::String(q.clone());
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
                            .collect()
                    })
                    .unwrap_or_default();
                match project.delete_impact(&id, &refs) {
                    Ok(r) => serde_json::to_value(r)
                        .map_err(|e| (ErrorCode::InternalError, e.to_string())),
                    Err(r) => Ok(json!({"refused": r.refused})),
                }
            }
            _ => Err((ErrorCode::InvalidParams, "unknown preview kind".to_string())),
        }
    }

    /// `model/plan`: `{intent, docVersions?, diagrams?}` to `{edit, plan, selection, description}` or `{refused}`.
    /// Nothing is changed: the client applies the edit.
    pub(crate) fn plan_request(&self, params: &Value) -> Result<Value, (ErrorCode, String)> {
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
        let dir = self.directory();
        let find = |r: &Value| self.find_ref(&dir, r);
        resolve_refs(&mut intent, &find);
        // Several operations (changes of one element) are planned against the same text and merged.
        let mut items = match intent {
            Value::Array(a) => a,
            one => vec![one],
        };
        for i in &mut items {
            resolve_names(i, &dir.by_qn);
        }
        let ops: Vec<Op> = items
            .into_iter()
            .map(serde_json::from_value)
            .collect::<Result<_, _>>()
            .map_err(|e| (ErrorCode::InvalidParams, format!("invalid intent: {e}")))?;
        let project = self.project_of(params);
        match plan_all(&project, &ops) {
            Err(r) => Ok(json!({"refused": r.refused})),
            Ok(plan) => {
                let mut by_uri: Vec<(String, Vec<&sysml_core::edit::TextEdit>)> = Vec::new();
                for e in &plan.edits {
                    match by_uri.iter_mut().find(|(u, _)| *u == e.uri) {
                        Some((_, v)) => v.push(e),
                        None => by_uri.push((e.uri.clone(), vec![e])),
                    }
                }
                let text_of = |uri: &str| project.doc_by_uri(uri).map(|d| d.text.as_str());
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
                let mut pj = serde_json::to_value(&plan).unwrap_or(Value::Null);
                // The same edits as UTF-16 offset ranges (the shape of the TypeScript planner).
                pj["edits"] = Value::Array(
                    plan.edits
                        .iter()
                        .map(|e| {
                            let t = text_of(&e.uri).unwrap_or("");
                            json!({"uri": e.uri, "range": {"start": utf16_at(t, e.start), "end": utf16_at(t, e.end)}, "newText": e.new_text})
                        })
                        .collect(),
                );
                Ok(json!({
                    "edit": {"documentChanges": changes},
                    "plan": pj,
                    "selection": plan.affected_ids,
                    "description": plan.description,
                }))
            }
        }
    }

    /// `model/diagram`: `{uri}` (a `.sysmld` file, read from disk) or `{text}`; the version 2 diagram (a
    /// version 1 file is upgraded in memory, nothing is written), what each element currently is, and `server_ms`.
    pub(crate) fn diagram_request(&self, params: &Value) -> Result<Value, (ErrorCode, String)> {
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
        let dir = self.directory();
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
            if let Some((key, el)) = self.ids.locate(id) {
                if let Some(slot) = self.engine.ws.slot_of(key) {
                    let e = &self.engine.ws.tree(slot).elements[el];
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
