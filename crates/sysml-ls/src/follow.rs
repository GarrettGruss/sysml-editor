//! Rename and delete followed into the open projects that depend on the edited one (D247).
//! The planning is in `sysml_core::edit::follow`; this finds the dependents, hands in their texts
//! (open buffers included) and reports the open dependents and those it can only find on disk.

use super::*;
use sysml_core::edit::{DependentInput, Dependents, Followable, Op, Project, SourceFile};

impl Server {
    /// The open dependents of model `mi`, each after the projects it depends on.
    pub(crate) fn dependents_ordered(&self, mi: usize) -> Vec<usize> {
        if !self.divided {
            return Vec::new();
        }
        let mut left = self.dependents_of(mi);
        let mut out = Vec::new();
        while !left.is_empty() {
            let pos = left
                .iter()
                .position(|&d| !left.iter().any(|&o| o != d && self.depends_on_model(d, o)))
                .unwrap_or(0);
            out.push(left.remove(pos));
        }
        out
    }

    /// The diagram files among `all` that belong to model `d` (D243).
    pub(crate) fn diagrams_owned_by(
        &self,
        d: usize,
        all: &[(String, String)],
    ) -> Vec<(String, String)> {
        all.iter()
            .filter(|(u, _)| uri_to_path(u).is_some_and(|p| self.owner_of_path(&p) == d))
            .cloned()
            .collect()
    }

    /// The diagram files of model `mi` on disk, the open ones (`open`) in their editor text.
    pub(crate) fn diagrams_of(
        &self,
        mi: usize,
        open: &[(String, String)],
    ) -> Vec<(String, String)> {
        let mut diagrams = self.disk_diagrams(mi);
        for (uri, text) in open {
            let key = canonical(uri);
            if self.owner(&key) != mi {
                continue;
            }
            match diagrams.iter_mut().find(|d| canonical(&d.0) == key) {
                Some(d) => *d = (uri.clone(), text.clone()),
                None => diagrams.push((uri.clone(), text.clone())),
            }
        }
        diagrams
    }

    /// What each open dependent of `mi` holds now. `diagrams` gives the diagram files of a dependent.
    pub(crate) fn dependent_inputs(
        &self,
        mi: usize,
        diagrams: &dyn Fn(usize) -> Vec<(String, String)>,
    ) -> Vec<DependentInput> {
        self.dependents_ordered(mi)
            .into_iter()
            .map(|d| {
                let files: Vec<SourceFile> = self
                    .model_keys(d)
                    .into_iter()
                    .filter_map(|k| {
                        let text = self.models[d].engine.text_string(&k)?.clone();
                        let uri = self
                            .lsp_uri(&k)
                            .map_or_else(|| k.clone(), |u| u.as_str().to_string());
                        Some(SourceFile {
                            uri,
                            file: self.rel_in(d, &k),
                            text,
                        })
                    })
                    .collect();
                let (sources, dependencies) = self.split_dependencies(d, files);
                let j = self.project_json(d);
                DependentInput {
                    name: j["name"].as_str().unwrap_or("?").to_string(),
                    root: j["root"].as_str().unwrap_or_default().to_string(),
                    sources,
                    dependencies,
                    diagrams: diagrams(d),
                    sidecar: self.models[d].ids.sidecar().clone(),
                }
            })
            .collect()
    }

    /// Projects inside the workspace folders that are not loaded and have a `path` dependency on
    /// the project of model `mi`: a rename or delete cannot reach them (D247).
    pub(crate) fn unloaded_dependents(&self, mi: usize) -> Vec<String> {
        let Some(root) = self.models.get(mi).and_then(|m| m.project.clone()) else {
            return Vec::new();
        };
        if !self.divided {
            return Vec::new();
        }
        fn walk(dir: &Path, depth: usize, out: &mut Vec<PathBuf>) {
            if depth > 8 {
                return;
            }
            let Ok(rd) = std::fs::read_dir(dir) else {
                return;
            };
            for e in rd.flatten() {
                let p = e.path();
                if !p.is_dir() || sysml_core::project::skipped_dir(&e.file_name().to_string_lossy())
                {
                    continue;
                }
                if p.join(sysml_core::manifest::MANIFEST_FILE).is_file() {
                    out.push(p.clone());
                }
                walk(&p, depth + 1, out);
            }
        }
        let mut dirs = Vec::new();
        for r in &self.roots {
            walk(r, 0, &mut dirs);
        }
        let mut out = Vec::new();
        for dir in dirs {
            if self.projects.iter().any(|p| same_path(&p.root, &dir)) || same_path(&dir, &root) {
                continue;
            }
            let Some(project) = sysml_core::project::load_project(&dir) else {
                continue;
            };
            let Some(m) = &project.manifest else {
                continue;
            };
            let res = sysml_core::resolver::resolve_dependencies(&dir, m, &self.library_paths);
            if res
                .packages
                .iter()
                .any(|k| k.root.as_deref().is_some_and(|r| same_path(r, &root)))
            {
                out.push(m.project.name.clone() + " (" + &dir.to_string_lossy() + ")");
            }
        }
        out.sort();
        out
    }

    /// A tool's outcome with the dependents followed: its plan then also holds their edits (one plan,
    /// one undo), its JSON result lists them; a dependent that cannot follow turns it into an error.
    /// `sysml_delete_impact` lists the uses in dependents.
    pub(crate) fn follow_tool(
        &self,
        mi: usize,
        name: &str,
        args: &Value,
        open: &[(String, String)],
        project: &sysml_core::edit::Project,
        out: &mut sysml_core::tools::ToolOutcome,
    ) {
        if !self.divided || out.result.is_error {
            return;
        }
        let diagrams = |d: usize| self.diagrams_of(d, open);
        let mut extra = serde_json::Map::new();
        if name == "sysml_delete_impact" {
            let target = args["element"].as_str().and_then(|qn| {
                // Of several elements with the name, the project's own one (a dependency's has no ID).
                let named = project.ws.with_qualified_name(qn);
                let id = named.into_iter().find_map(|e| project.id_of(e))?;
                project.follow_of_delete(id)
            });
            if let Some(Followable::Delete { uri, start, end }) = target {
                let reports = Dependents::preview_delete(
                    self.dependent_inputs(mi, &diagrams),
                    &uri,
                    start,
                    end,
                );
                extra.insert("dependents".into(), json!(reports));
            }
        } else if let Some(plan) = out.plan.as_mut().filter(|p| !p.follows.is_empty()) {
            let inputs = self.dependent_inputs(mi, &diagrams);
            if !inputs.is_empty() {
                let mut deps = Dependents::new(inputs);
                if let Err(r) = deps.step(plan) {
                    out.result = sysml_core::tools::ToolResult {
                        text: r.refused,
                        is_error: true,
                    };
                    out.plan = None;
                    return;
                }
                let done = deps.finish();
                done.merge_into(plan);
                extra.insert("dependents".into(), json!(done.reports));
                // The sentence that names the counts in the other projects too.
                extra.insert("description".into(), json!(plan.description));
            }
            let nu = self.unloaded_dependents(mi);
            if !nu.is_empty() {
                extra.insert("notUpdated".into(), json!(nu));
            }
        } else if name == "sysml_find_replace" && out.plan.is_none() {
            let g = |k: &str| args.get(k).and_then(Value::as_str).map(String::from);
            let op = Op::FindReplace {
                find: g("find").unwrap_or_default(),
                replace: g("replace").unwrap_or_default(),
                scope: g("scope").or(Some("names".into())),
                match_case: Some(args["matchCase"] == Value::Bool(true)),
                whole_word: Some(args["wholeWord"] == Value::Bool(true)),
                only: None,
            };
            extra = self.find_replace_dependents(mi, project, &op);
        } else if name == "sysml_delete_element" || name == "sysml_rename_element" {
            let nu = self.unloaded_dependents(mi);
            if !nu.is_empty() {
                extra.insert("notUpdated".into(), json!(nu));
            }
        }
        if extra.is_empty() {
            return;
        }
        if let Ok(Value::Object(mut o)) = serde_json::from_str::<Value>(&out.result.text) {
            if !o.contains_key("description") {
                extra.remove("description");
            }
            o.extend(extra);
            out.result.text = Value::Object(o).to_string();
        }
    }

    /// One model for all folders: a `project` the call names narrows a write to that project. A plan
    /// that would change a file of another project is refused whole, never applied there (#995).
    pub(crate) fn narrow_to_project(
        &self,
        params: &Value,
        out: &mut sysml_core::tools::ToolOutcome,
    ) {
        if self.divided {
            return;
        }
        let given = params
            .get("project")
            .or_else(|| params.get("arguments").and_then(|a| a.get("project")))
            .and_then(Value::as_str);
        let Some(given) = given else { return };
        let found: Vec<&ProjectState> = self
            .projects
            .iter()
            .filter(|p| {
                p.project.manifest.as_ref().map(|m| m.project.name.as_str()) == Some(given)
                    || same_path(&p.root, Path::new(given))
            })
            .collect();
        let refuse = |out: &mut sysml_core::tools::ToolOutcome, text: String| {
            out.result = sysml_core::tools::ToolResult {
                text,
                is_error: true,
            };
            out.plan = None;
        };
        let [project] = found.as_slice() else {
            if self.projects.is_empty() {
                return;
            }
            return refuse(
                out,
                format!("\"{given}\" does not name exactly one open project. Nothing was changed."),
            );
        };
        let Some(plan) = &out.plan else { return };
        let outside = |uri: &str| uri_to_path(uri).is_some_and(|f| !path_under(&f, &project.root));
        let stray = plan
            .edits
            .iter()
            .map(|e| &e.uri)
            .chain(plan.new_files.iter().map(|n| &n.uri))
            .chain(plan.diagram_updates.iter().map(|d| &d.uri))
            .find(|u| outside(u));
        if let Some(u) = stray {
            let u = u.clone();
            refuse(
                out,
                format!(
                    "The change would write {u}, which is not in project {given}. All folders share one model, so name the element by a path only project {given} has. Nothing was changed."
                ),
            );
        }
    }

    /// What a Find and Replace in model `mi` would do in the open projects that depend on it: their
    /// reference counts, or why one cannot follow. Empty when it changes no name (text only) or
    /// nothing depends on the project (#995).
    pub(crate) fn find_replace_dependents(
        &self,
        mi: usize,
        project: &Project,
        op: &Op,
    ) -> serde_json::Map<String, Value> {
        let mut extra = serde_json::Map::new();
        if !self.divided {
            return extra;
        }
        let Ok(plan) = project.plan(op) else {
            return extra;
        };
        if plan.follows.is_empty() {
            return extra;
        }
        let inputs = self.dependent_inputs(mi, &|d| self.diagrams_of(d, &[]));
        if !inputs.is_empty() {
            let mut deps = Dependents::new(inputs);
            match deps.step(&plan) {
                Ok(()) => {
                    extra.insert("dependents".into(), json!(deps.finish().reports));
                }
                Err(r) => {
                    extra.insert("dependentsRefused".into(), json!(r.refused));
                }
            }
        }
        let nu = self.unloaded_dependents(mi);
        if !nu.is_empty() {
            extra.insert("notUpdated".into(), json!(nu));
        }
        extra
    }

    /// F2: the rename planned in the project that declares the element (also when the cursor is on
    /// a reference in a dependent), followed in the open projects that depend on it, as one edit
    /// (D247). `None` when one model holds everything: the editor's own rename then applies.
    pub(crate) fn rename_following(
        &self,
        mi: usize,
        nav: &Nav<'_>,
        key: &str,
        off: usize,
        new_name: &str,
    ) -> Option<Result<Vec<sysml_core::nav::TextEdit>, String>> {
        if !self.divided {
            return None;
        }
        let decl = nav.definition(key, off)?;
        let dkey = canonical(&decl.uri);
        let om = self.owner(&dkey);
        if om == mi && self.dependents_ordered(om).is_empty() {
            return None;
        }
        let (files, _) = self.inputs_of(om, &Value::Null);
        let (files, deps) = self.split_dependencies(om, files);
        let project = Project::new(&files, self.models[om].ids.sidecar()).with_dependencies(deps);
        let uri = self.lsp_uri(&dkey)?.as_str().to_string();
        let slot = project.ws.slot_of(&uri)?;
        let i =
            project.ws.tree(slot).elements.iter().position(|e| {
                !e.name_implicit && e.name_span.is_some_and(|s| s.start == decl.start)
            });
        // Not the editor's own rename: it would change only the files one model holds.
        let Some(i) = i else {
            return Some(Err(
                "This element has no name of its own; rename the element it redefines.".to_string(),
            ));
        };
        let eid = project.ws.eid(slot, i);
        let id = project.id_of(eid)?.to_string();
        let mut plan = match project.plan(&Op::Rename {
            id,
            new_name: new_name.to_string(),
        }) {
            Ok(p) => p,
            Err(r) => return Some(Err(r.refused)),
        };
        let inputs = self.dependent_inputs(om, &|_| Vec::new());
        if !inputs.is_empty() {
            let mut deps = Dependents::new(inputs);
            if let Err(r) = deps.step(&plan) {
                return Some(Err(r.refused));
            }
            deps.finish().merge_into(&mut plan);
        }
        Some(Ok(plan
            .edits
            .into_iter()
            .map(|e| sysml_core::nav::TextEdit {
                uri: canonical(&e.uri),
                start: e.start,
                end: e.end,
                new_text: e.new_text,
            })
            .collect()))
    }
}
