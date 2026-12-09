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

/// Replace qualified names given where an element ID is expected (`id`, `owner`, `typeId`,
/// `position.after`) by the element's ID.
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
        resolve_names(&mut intent, &dir.by_qn);
        let op: Op = serde_json::from_value(intent)
            .map_err(|e| (ErrorCode::InvalidParams, format!("invalid intent: {e}")))?;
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
        let project = Project::new(&files, self.ids.sidecar()).with_diagrams(diagrams);
        match project.plan(&op) {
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
