//! The state that belongs to one project: its engine (files, parse results), its element IDs and
//! the bookkeeping that follows from them (D242). The server keeps what belongs to a URI (open
//! documents, versions, published diagnostics) and reaches the model through this type.
//!
//! With the initialization option `projects` the server keeps one model per project (a folder
//! with `sysml.toml`) and one shared model for the folders without a manifest (D243); without it
//! there is one model for the whole workspace, as before.

use std::collections::{BTreeSet, HashMap, HashSet};
use std::path::{Path, PathBuf};
use std::time::Instant;

use serde_json::Value;
use sysml_core::cache::Parsed;
use sysml_core::engine::Engine;
use sysml_core::ids::IdTable;
use sysml_core::pipeline::parse_text;

use crate::{
    canonical, key_of_uri, path_cmp_key, path_under, same_path, uri_to_path, ProjectState, Server,
};
use sysml_core::edit::TextEdit;
use sysml_core::ids::migrate::{migrate, Route, Step};

/// One model: an engine, the IDs of its elements and the work still to do on them.
pub(crate) struct ProjectModel {
    pub(crate) engine: Engine,
    /// The project root this model is of; `None` for the shared model of the folders without a
    /// manifest, and for the one model of an undivided workspace.
    pub(crate) project: Option<PathBuf>,
    /// Keys of the bundled project files held in this model from the core's built-in text.
    pub(crate) virtual_keys: HashSet<String>,
    /// Documents whose diagnostics are stale after an edit elsewhere (dependents), validated
    /// in a second pass after the edited documents were published.
    pub(crate) pending: BTreeSet<String>,
    /// Stable IDs handed out by the model requests.
    pub(crate) ids: IdTable,
    /// Files whose IDs are to be reconciled at the end of the current change.
    pub(crate) touch: BTreeSet<String>,
    /// Home of `.sysml/ids.json` and base of the paths stored in it.
    pub(crate) root: Option<PathBuf>,
    /// Since when the sidecar has unsaved changes (saved after a quiet moment).
    pub(crate) ids_dirty_since: Option<Instant>,
}

impl ProjectModel {
    pub(crate) fn new(
        mut engine: Engine,
        root: Option<PathBuf>,
        project: Option<PathBuf>,
    ) -> ProjectModel {
        // Of equal names in the project and an open dependency, the project's own come first.
        if let Some(home) = project
            .as_ref()
            .and_then(|p| url::Url::from_directory_path(p).ok())
        {
            engine.ws.set_home(
                crate::canonical(home.as_str())
                    .trim_end_matches('/')
                    .to_string()
                    + "/",
            );
        }
        ProjectModel {
            engine,
            project,
            virtual_keys: HashSet::new(),
            pending: BTreeSet::new(),
            ids: IdTable::default(),
            touch: BTreeSet::new(),
            root,
            ids_dirty_since: None,
        }
    }
}

impl Server {
    /// Index of the shared model (the last one of a divided workspace).
    fn shared(&self) -> usize {
        self.models.len() - 1
    }

    /// The project state of model `mi` (a divided workspace; `None` for the shared model).
    pub(crate) fn state_of(&self, mi: usize) -> Option<&ProjectState> {
        let root = self.models.get(mi)?.project.as_ref()?;
        self.projects.iter().find(|p| same_path(&p.root, root))
    }

    /// The projects whose dependencies model `mi` holds: all of them in an undivided workspace.
    pub(crate) fn states_of(&self, mi: usize) -> Vec<&ProjectState> {
        if self.divided {
            self.state_of(mi).into_iter().collect()
        } else {
            self.projects.iter().collect()
        }
    }

    /// Whether `p` belongs to a path or library dependency of the project of model `mi`: the
    /// dependency is the nearest project above it, so a project nested in the dependency's folder
    /// is not part of it (D152).
    fn depends_on_path(&self, mi: usize, p: &Path) -> bool {
        fn packages(ps: &ProjectState) -> impl Iterator<Item = &Path> {
            ps.resolution
                .packages
                .iter()
                .filter_map(|k| k.root.as_deref())
        }
        let Some(own) = self.state_of(mi) else {
            return false;
        };
        let Some(dep) = packages(own)
            .filter(|r| path_under(p, r))
            .max_by_key(|r| path_cmp_key(r).len())
        else {
            return false;
        };
        let len = path_cmp_key(dep).len();
        !self
            .projects
            .iter()
            .flat_map(|ps| std::iter::once(ps.root.as_path()).chain(packages(ps)))
            .any(|r| path_under(p, r) && path_cmp_key(r).len() > len)
    }

    /// Whether the folder is the root of a project that has a model of its own.
    pub(crate) fn has_own_model(&self, root: &Path) -> bool {
        self.models
            .iter()
            .any(|m| m.project.as_deref().is_some_and(|r| same_path(r, root)))
    }

    /// The model a file belongs to (D243): the project with the nearest root above it, else the
    /// shared model for a file in a workspace folder; a file from outside that lies in the folder
    /// of a dependency belongs to the first project that depends on it, any other to the shared model.
    pub(crate) fn owner_of_path(&self, p: &Path) -> usize {
        if !self.divided {
            return 0;
        }
        let mut best: Option<(usize, usize)> = None;
        for (mi, m) in self.models.iter().enumerate() {
            if let Some(r) = &m.project {
                let len = r.as_os_str().len();
                if path_under(p, r) && best.is_none_or(|b| len > b.0) {
                    best = Some((len, mi));
                }
            }
        }
        if let Some((_, mi)) = best {
            return mi;
        }
        if self.roots.iter().any(|r| path_under(p, r)) {
            return self.shared();
        }
        (0..self.shared())
            .find(|&mi| self.depends_on_path(mi, p))
            .unwrap_or_else(|| self.shared())
    }

    fn path_of_key(&self, key: &str) -> Option<PathBuf> {
        self.paths.get(key).cloned().or_else(|| uri_to_path(key))
    }

    /// The model a document belongs to.
    pub(crate) fn owner(&self, key: &str) -> usize {
        if !self.divided {
            return 0;
        }
        match self.path_of_key(key) {
            Some(p) => self.owner_of_path(&p),
            None => self.shared(),
        }
    }

    /// Whether the document belongs in model `mi`: as its own file or one of a dependency.
    pub(crate) fn belongs_in(&self, mi: usize, key: &str) -> bool {
        self.owner(key) == mi
            || self
                .path_of_key(key)
                .is_some_and(|p| self.depends_on_path(mi, &p))
    }

    /// Every model that holds, or must hold, the document: its owner, the projects that depend
    /// on the folder it lies in, and any model that has its text.
    pub(crate) fn holders(&self, key: &str) -> Vec<usize> {
        if !self.divided {
            return vec![0];
        }
        let mut out = vec![self.owner(key)];
        if let Some(p) = self.path_of_key(key) {
            for mi in 0..self.shared() {
                if !out.contains(&mi) && self.depends_on_path(mi, &p) {
                    out.push(mi);
                }
            }
        }
        for (mi, m) in self.models.iter().enumerate() {
            if !out.contains(&mi) && m.engine.text(key).is_some() {
                out.push(mi);
            }
        }
        out.sort_unstable();
        out
    }

    /// The model that publishes the diagnostics of a document: its owner, else the first model
    /// (in root order) that holds it. A client keeps one list per file (D246).
    pub(crate) fn publisher(&self, key: &str) -> usize {
        let owner = self.owner(key);
        if self.models[owner].engine.text(key).is_some() {
            return owner;
        }
        self.holders(key)
            .into_iter()
            .find(|&mi| self.models[mi].engine.text(key).is_some())
            .unwrap_or(owner)
    }

    /// The text of a document in the first model that holds it.
    pub(crate) fn text_of(&self, key: &str) -> Option<&String> {
        let owner = self.owner(key);
        self.models[owner]
            .engine
            .text_string(key)
            .or_else(|| self.models.iter().find_map(|m| m.engine.text_string(key)))
    }

    /// Whether any model holds text for the document.
    pub(crate) fn has_text(&self, key: &str) -> bool {
        self.text_of(key).is_some()
    }

    /// Give the document this text in every model that holds it; it is parsed once.
    pub(crate) fn set_text_all(&mut self, key: &str, text: String) -> Vec<String> {
        let parsed = parse_text(&text, key.rsplit('.').next().unwrap_or(""));
        let holders = self.holders(key);
        self.set_parsed_in(&holders, key, text, parsed)
    }

    /// Install a parsed document in the given models.
    pub(crate) fn set_parsed_in(
        &mut self,
        models: &[usize],
        key: &str,
        text: String,
        parsed: Parsed,
    ) -> Vec<String> {
        let mut affected = Vec::new();
        let Some((&last, rest)) = models.split_last() else {
            return affected;
        };
        for &mi in rest {
            let engine = &mut self.models[mi].engine;
            affected.extend(engine.set_parsed(key, text.clone(), parsed.clone()));
        }
        affected.extend(self.models[last].engine.set_parsed(key, text, parsed));
        affected
    }

    /// Drop the document from every model that holds it.
    pub(crate) fn remove_all(&mut self, key: &str) -> Vec<String> {
        let mut affected = Vec::new();
        for m in &mut self.models {
            if m.engine.text(key).is_some() {
                affected.extend(m.engine.remove(key));
            }
        }
        affected
    }

    pub(crate) fn ids_dirty_since(&self) -> Option<Instant> {
        self.models.iter().filter_map(|m| m.ids_dirty_since).min()
    }

    /// Changes of any model move this number (a sum, so it never goes back).
    pub(crate) fn revision(&self) -> u64 {
        self.models.iter().map(|m| m.engine.ws.revision()).sum()
    }

    /// The model a request is about (D244): the project it names, else the project of every file and
    /// element it names, else the folder a CLI command was started in, else the only project. A call
    /// about the model that says none of these is refused: it could land in the wrong project.
    pub(crate) fn model_for(&self, method: &str, params: &Value) -> Result<usize, String> {
        if let Some(mi) = self.named_model(params)? {
            return Ok(mi);
        }
        // A tool that lists answers for every project (D244); the caller runs it per project.
        if method == "sysml/tool" && self.lists_all(params) {
            return Ok(0);
        }
        // Started in a folder without a manifest: its project is the shared model, if that counts.
        if self.folder_model(params) == Some(self.shared()) && self.shared_counts() {
            return Ok(self.shared());
        }
        let needs_project = match method {
            "sysml/tool" => params
                .get("name")
                .and_then(Value::as_str)
                .is_some_and(|n| !n.starts_with("sysml_ui_") && n != "sysml_guide"),
            "sysml/applyOps" => true,
            m => m.starts_with("model/"),
        };
        if needs_project {
            return Err(self.ambiguous("The call does not say which project it is about."));
        }
        Ok(0)
    }

    /// The workspace folder or project root a physical-model tool runs in. Its own `project`
    /// argument is a folder below a workspace folder.
    pub(crate) fn physical_root(&self, params: &Value) -> Result<Option<PathBuf>, String> {
        let folder = params
            .get("arguments")
            .and_then(|a| a.get("project"))
            .and_then(Value::as_str);
        if self.divided && params.get("project").is_none() {
            if let Some(f) = folder {
                let mut at = self.roots.iter().filter(|r| r.join(f).is_dir());
                return match (at.next(), at.next()) {
                    (Some(r), None) => Ok(Some(r.clone())),
                    (None, _) if self.roots.len() == 1 => Ok(self.roots.first().cloned()),
                    (None, _) => Err(format!("No workspace folder holds the folder {f}.")),
                    _ => Err(self.ambiguous(&format!("Several workspace folders hold {f}."))),
                };
            }
        }
        let mi = self.model_for("sysml/tool", params)?;
        Ok(self.models[mi].root.clone())
    }

    /// The model the request names, or the only one there is; `None` when it names none.
    fn named_model(&self, params: &Value) -> Result<Option<usize>, String> {
        if !self.divided {
            return Ok(Some(0));
        }
        let physical = params
            .get("name")
            .and_then(Value::as_str)
            .is_some_and(sysml_physical::tools::is_physical_tool);
        let args = params.get("arguments").filter(|a| a.is_object());
        let ops: Vec<&Value> = params
            .get("ops")
            .and_then(Value::as_array)
            .into_iter()
            .flatten()
            .filter_map(|o| o.get("args"))
            .collect();
        // Every `project` the call gives, in the request, the tool arguments or an operation.
        let mut given: Option<(&str, usize)> = None;
        let mut all_ops = true;
        for v in std::iter::once(params)
            .chain(args.filter(|_| !physical))
            .chain(ops.iter().copied())
        {
            let Some(p) = v.get("project").and_then(Value::as_str) else {
                all_ops &= std::ptr::eq(v, params) || ops.is_empty();
                continue;
            };
            let mi = self.model_of_project(p).ok_or_else(|| {
                self.ambiguous(&format!("\"{p}\" does not name exactly one open project."))
            })?;
            if let Some((q, _)) = given.filter(|g| g.1 != mi) {
                return Err(self.ambiguous(&format!(
                    "The call gives both project {q} and project {p}; one call acts on one project."
                )));
            }
            given = Some((p, mi));
        }
        let folder = self.folder_model(params);
        if let Some((p, mi)) = given {
            // Operations without `project` are meant for the folder's project.
            if !all_ops && params.get("project").is_none() && folder.is_some_and(|f| f != mi) {
                return Err(self.ambiguous(&format!(
                    "Some operations give project {p} and others none; one transaction acts on one project."
                )));
            }
            return Ok(Some(mi));
        }
        if let Some(mi) = folder.filter(|&f| f != self.shared()) {
            return Ok(Some(mi));
        }
        // Everything the call names: files and elements, each with the projects that have it.
        let mut seen: Vec<(String, Vec<usize>)> = Vec::new();
        for v in [Some(params), args]
            .into_iter()
            .flatten()
            .chain(ops.iter().copied())
        {
            for file in Self::named_files(v) {
                let of = self.models_of_name(&file);
                seen.push((file, of));
            }
            for what in Self::named_elements(v) {
                let of = self.owners_of_element(&what);
                seen.push((what, of));
            }
        }
        if let Some(intent) = params.get("intent") {
            self.intent_models(intent, &mut seen);
        }
        // What no project has says nothing: a new file, a name an earlier operation creates.
        seen.retain(|(_, of)| !of.is_empty());
        let common: Vec<usize> = (0..self.models.len())
            .filter(|mi| !seen.is_empty() && seen.iter().all(|(_, of)| of.contains(mi)))
            .collect();
        match common.as_slice() {
            [mi] => return Ok(Some(*mi)),
            [] if seen.is_empty() => {}
            [] => {
                let apart = seen.iter().enumerate().find_map(|(i, a)| {
                    let b = seen[i + 1..].iter();
                    b.clone()
                        .find(|b| !b.1.iter().any(|m| a.1.contains(m)))
                        .map(|b| (a, b))
                });
                let say =
                    |x: &(String, Vec<usize>)| format!("`{}` is in {}", x.0, self.labels(&x.1));
                let what = match apart {
                    Some((a, b)) => format!("{} and {}", say(a), say(b)),
                    None => seen.iter().map(say).collect::<Vec<_>>().join(", "),
                };
                return Err(self.ambiguous(&format!(
                    "{what}. One call changes one project; content is not moved or copied between projects."
                )));
            }
            // The folder decides between equal names.
            many if folder.is_some_and(|f| many.contains(&f)) => return Ok(folder),
            many => {
                return Err(self.ambiguous(&format!(
                    "`{}` is in {}.",
                    seen[0].0,
                    self.labels(many)
                )))
            }
        }
        // The shared model counts only when a workspace folder gives it a file (D243).
        Ok((self.shared() == 1 && !self.shared_counts()).then_some(0))
    }

    /// The model of the folder the CLI or `sysml mcp` was started in (`folder`), if it is open.
    fn folder_model(&self, params: &Value) -> Option<usize> {
        let p = Path::new(params.get("folder").and_then(Value::as_str)?);
        self.model_of_folder(p)
    }

    fn labels(&self, models: &[usize]) -> String {
        let l: Vec<String> = models.iter().map(|&m| self.project_label(m)).collect();
        match l.as_slice() {
            [one] => format!("project {one}"),
            _ => format!("projects {}", l.join(", ")),
        }
    }

    /// The projects of the elements an edit intent names (`$el` references and IDs).
    fn intent_models(&self, v: &Value, seen: &mut Vec<(String, Vec<usize>)>) {
        match v {
            Value::Object(o) => {
                if let Some(r) = o.get("$el").filter(|_| o.len() == 1) {
                    if let Some(q) = r.as_str() {
                        seen.push((q.to_string(), self.owners_of_element(q)));
                    } else if let Some(u) = r.get("uri").and_then(Value::as_str) {
                        seen.push((u.to_string(), self.models_of_name(u)));
                    }
                    return;
                }
                for x in o.values() {
                    self.intent_models(x, seen);
                }
                for q in Self::named_elements(v) {
                    let of = self.owners_of_element(&q);
                    seen.push((q, of));
                }
            }
            Value::Array(a) => a.iter().for_each(|x| self.intent_models(x, seen)),
            // An ID under any key.
            Value::String(s) if sysml_core::ids::is_valid_id(s) => {
                seen.push((s.clone(), self.owners_of_element(s)));
            }
            _ => {}
        }
    }

    /// Whether the shared model counts as a project: a workspace folder gives it a file (D243).
    fn shared_counts(&self) -> bool {
        self.models[self.shared()]
            .engine
            .ws
            .workspace_docs()
            .any(|(_, d)| {
                self.path_of_key(&d.uri)
                    .is_some_and(|p| self.roots.iter().any(|r| path_under(&p, r)))
            })
    }

    /// The models that count as projects: each project, and the shared model when it counts.
    pub(crate) fn counted(&self) -> Vec<usize> {
        let mut out: Vec<usize> = (0..self.shared()).collect();
        if !self.divided || self.shared_counts() || out.is_empty() {
            out.push(self.shared());
        }
        out
    }

    /// Name and root of a project, as the replies and lists tag them.
    pub(crate) fn project_json(&self, mi: usize) -> Value {
        let root = self.models[mi]
            .root
            .as_ref()
            .map(|r| r.to_string_lossy().into_owned());
        let name = self
            .state_of(mi)
            .and_then(|p| p.project.manifest.as_ref())
            .map(|f| f.project.name.clone())
            .or_else(|| {
                self.models[mi]
                    .root
                    .as_ref()
                    .and_then(|r| r.file_name())
                    .map(|n| n.to_string_lossy().into_owned())
            });
        serde_json::json!({ "name": name, "root": root })
    }

    fn project_label(&self, mi: usize) -> String {
        let j = self.project_json(mi);
        let root = j["root"].as_str().unwrap_or("?");
        let Some(name) = j["name"].as_str() else {
            return root.to_string();
        };
        // Two projects with one name are told apart by their roots.
        if self.model_of_project(name) == Some(mi) {
            name.to_string()
        } else {
            root.to_string()
        }
    }

    /// The reply of a call that was refused; `project-ambiguous` carries the projects as data.
    pub(crate) fn refusal(&self, text: String) -> Value {
        let structured = if text.starts_with("project-ambiguous") {
            let list: Vec<Value> = self
                .counted()
                .into_iter()
                .map(|mi| self.project_json(mi))
                .collect();
            serde_json::json!({ "code": "project-ambiguous", "projects": list })
        } else {
            Value::Null
        };
        serde_json::json!({ "text": text, "isError": true, "structured": structured })
    }

    /// Add the project to a reply when several projects are open (D244, D250).
    pub(crate) fn tag_reply(&self, mi: usize, reply: &mut Value) {
        if self.tags_replies() {
            if let Value::Object(o) = reply {
                o.insert("project".into(), self.project_json(mi));
            }
        }
    }

    /// Give the arguments of a tool the editor runs the root of the project it is for (D244).
    pub(crate) fn name_project(&self, mi: usize, args: &mut Value) {
        if !self.tags_replies() {
            return;
        }
        if let (Some(root), Value::Object(a)) = (&self.models[mi].root, args) {
            a.insert("project".into(), root.to_string_lossy().into());
        }
    }

    /// Whether replies carry their project: only when several projects are open (D250).
    pub(crate) fn tags_replies(&self) -> bool {
        self.divided && self.counted().len() > 1
    }

    /// Say of a name that does not resolve that another open project has it (D243): without that, a
    /// workspace that was one model before shows only that the name is gone.
    pub(crate) fn name_other_projects(
        &self,
        key: &str,
        diags: &mut [sysml_core::validate::Diagnostic],
    ) {
        if !self.divided {
            return;
        }
        let mine = self.publisher(key);
        for d in diags
            .iter_mut()
            .filter(|d| d.code == sysml_core::validate::UNRESOLVED_CODE)
        {
            let Some(name) = d.message.split('\'').nth(1) else {
                continue;
            };
            let owners = self.owners_of_element(name);
            let [other] = owners.as_slice() else { continue };
            if *other == mine {
                continue;
            }
            d.message.push_str(&format!(
                " ({name} is in project {}, which is not a dependency of this one)",
                self.project_label(*other)
            ));
        }
    }

    /// The files a call names, in `params` or in its `arguments`.
    fn named_files(v: &Value) -> Vec<String> {
        let mut out = Vec::new();
        let mut push = |x: Option<&Value>| {
            if let Some(s) = x.and_then(Value::as_str) {
                out.push(s.to_string());
            }
        };
        push(v.get("textDocument").and_then(|t| t.get("uri")));
        for k in ["uri", "file", "path", "diagram"] {
            push(v.get(k));
        }
        for k in ["uris", "paths", "files"] {
            for x in v.get(k).and_then(Value::as_array).into_iter().flatten() {
                push(Some(x));
            }
        }
        out
    }

    /// The element IDs and qualified names a call names.
    fn named_elements(v: &Value) -> Vec<String> {
        let mut out = Vec::new();
        for k in [
            "id",
            "element",
            "qualifiedName",
            "root",
            "owner",
            "package",
            "source",
            "target",
            "usage",
            "state",
            "requirement",
            "variation",
            "parent",
            "by",
            "verificationCase",
            "original",
            "partUsage",
            "concernDefinition",
            "expose",
            "with",
        ] {
            if let Some(s) = v.get(k).and_then(Value::as_str) {
                out.push(s.to_string());
            }
        }
        // These can also be simple names, which say nothing about the project.
        for k in ["from", "to", "feature", "type"] {
            if let Some(s) = v.get(k).and_then(Value::as_str) {
                if s.contains("::") {
                    out.push(s.to_string());
                }
            }
        }
        // The locator of an unnamed statement: `{owner, kind, ends}`.
        if let Some(s) = v.pointer("/statement/owner").and_then(Value::as_str) {
            out.push(s.to_string());
        }
        for k in ["ids", "elements", "derived"] {
            for x in v.get(k).and_then(Value::as_array).into_iter().flatten() {
                if let Some(s) = x.as_str() {
                    out.push(s.to_string());
                }
            }
        }
        out
    }

    /// The models that have the element (an ID or a qualified name) as one of their own: its
    /// file belongs to the project. A dependency's element belongs to the dependency only.
    fn owners_of_element(&self, name: &str) -> Vec<usize> {
        (0..self.models.len())
            .filter(|&mi| {
                let m = &self.models[mi];
                if sysml_core::ids::is_valid_id(name) {
                    m.ids
                        .locate(name)
                        .is_some_and(|(file, _)| self.owner(file) == mi)
                } else {
                    m.engine
                        .ws
                        .with_qualified_name(name)
                        .iter()
                        // A library element belongs to no project.
                        .any(|&e| {
                            !m.engine.ws.is_library(e) && self.owner(m.engine.ws.uri(e.doc)) == mi
                        })
                }
            })
            .collect()
    }

    /// Whether a tool call lists across projects: it is one of the listing tools and names
    /// nothing that decides a project (D244).
    pub(crate) fn lists_all(&self, params: &Value) -> bool {
        if !self.divided {
            return false;
        }
        let Some(name) = params.get("name").and_then(Value::as_str) else {
            return false;
        };
        let args = params.get("arguments").filter(|a| a.is_object());
        let has = |k: &str| args.and_then(|a| a.get(k)).is_some();
        let listing = match name {
            "sysml_list_files" | "sysml_list_diagrams" => true,
            "sysml_get_element_tree" => !has("root"),
            "sysml_validate" => !has("file"),
            "sysml_diagram_check" => !has("paths"),
            _ => false,
        };
        listing && matches!(self.named_model(params), Ok(None))
    }

    /// Run a listing tool in every project and tag each result with its project.
    pub(crate) fn tool_all(
        &self,
        name: &str,
        args: &Value,
        trusted: bool,
        open: &[(String, String)],
    ) -> sysml_core::tools::ToolOutcome {
        let mut results = Vec::new();
        let mut is_error = true;
        for mi in self.counted() {
            let out = self.tool(mi, name, args, trusted, open);
            is_error &= out.result.is_error;
            let body = out
                .result
                .structured()
                .unwrap_or_else(|| serde_json::json!({ "error": out.result.text }));
            results.push(serde_json::json!({ "project": self.project_json(mi), "result": body }));
        }
        sysml_core::tools::ToolOutcome {
            result: sysml_core::tools::ToolResult {
                text: serde_json::json!({ "projects": results }).to_string(),
                is_error,
            },
            plan: None,
        }
    }

    /// The roots that get a discovery record: the workspace folders and every project root (D244).
    pub(crate) fn record_roots(&self) -> Vec<PathBuf> {
        let mut out = self.roots.clone();
        if self.divided {
            for r in self.models.iter().filter_map(|m| m.root.clone()) {
                if !out.iter().any(|o| same_path(o, &r)) {
                    out.push(r);
                }
            }
        }
        out
    }

    /// The refusal of a call that could mean several projects, with their names and roots.
    fn ambiguous(&self, why: &str) -> String {
        let list: Vec<String> = self
            .counted()
            .into_iter()
            .map(|mi| {
                let j = self.project_json(mi);
                let part = |k: &str| j[k].as_str().unwrap_or("?").to_string();
                format!("{} ({})", part("name"), part("root"))
            })
            .collect();
        format!(
            "project-ambiguous: {why} Pass `project`: the root, or the name when only one has it. Open: {}.",
            list.join(", ")
        )
    }

    /// The model of a project given by its root folder, a folder inside it, or its name.
    pub(crate) fn model_of_project(&self, name: &str) -> Option<usize> {
        self.model_of_folder(Path::new(name)).or_else(|| {
            let mut named = self
                .counted()
                .into_iter()
                .filter(|&mi| self.project_json(mi)["name"].as_str() == Some(name));
            let first = named.next()?;
            named.next().is_none().then_some(first)
        })
    }

    /// The model of a project root, or of the project an open folder lies in.
    fn model_of_folder(&self, p: &Path) -> Option<usize> {
        if !p.is_absolute() {
            return None;
        }
        let is_root = |m: &ProjectModel| m.root.as_deref().is_some_and(|r| same_path(r, p));
        if let Some(mi) = self.models.iter().position(is_root) {
            return Some(mi);
        }
        let open = p.is_dir()
            && (self.roots.iter().any(|r| path_under(p, r))
                || self
                    .models
                    .iter()
                    .any(|m| m.root.as_deref().is_some_and(|r| path_under(p, r))));
        open.then(|| self.owner_of_path(p))
    }

    /// The models of the files a URI or a path can name. A relative path is looked up in each
    /// workspace folder and each project root, because tools report paths below the project's root.
    fn models_of_name(&self, s: &str) -> Vec<usize> {
        let key = canonical(s);
        if self.has_text(&key) {
            return vec![self.publisher(&key)];
        }
        if let Some(p) = uri_to_path(s) {
            return vec![self.owner_of_path(&p)];
        }
        let p = Path::new(s);
        if p.components().any(|c| c == std::path::Component::ParentDir) {
            return Vec::new();
        }
        if p.is_absolute() {
            return vec![self.owner_of_path(p)];
        }
        let mut out: Vec<usize> = self
            .roots
            .iter()
            .chain(self.models.iter().filter_map(|m| m.root.as_ref()))
            .map(|r| r.join(p))
            .filter(|c| c.is_file())
            .map(|c| self.owner_of_path(&c))
            .collect();
        out.sort_unstable();
        out.dedup();
        out
    }

    /// The absolute path of a file as an ID file of the model with root `root` stores it.
    fn stored_path(file: &str, root: &Path) -> Option<PathBuf> {
        if file.starts_with("file:") {
            uri_to_path(file)
        } else {
            Some(root.join(file))
        }
    }

    /// The file as the ID file at `root` stores it: relative to `root`, else its document key.
    /// The path of a document key is in lower case on Windows, so a loaded file is spelled as it
    /// is on disk and the root is compared as `path_under` does.
    fn stored_file(&self, p: &Path, root: &Path) -> String {
        let key = url::Url::from_file_path(p)
            .ok()
            .and_then(|u| key_of_uri(u.as_str()));
        let p = key
            .as_ref()
            .and_then(|k| self.paths.get(k))
            .map_or(p, |q| q);
        if !path_under(p, root) {
            return key.unwrap_or_else(|| p.to_string_lossy().into_owned());
        }
        let parts: Vec<_> = p
            .components()
            .skip(root.components().count())
            .map(|c| c.as_os_str().to_string_lossy())
            .collect();
        parts.join("/")
    }

    /// Whether the entries of `file` in the ID file of model `mi` may be turned into tombstones
    /// because the file is gone: not when it belongs to another open project, and not when it
    /// lies in a folder that is not open (D245).
    pub(crate) fn stale_is_ours(&self, mi: usize, file: &str) -> bool {
        if !self.divided {
            return true;
        }
        let Some(root) = self.models[mi].root.as_deref() else {
            return true;
        };
        // A URI that is no path here is one of another machine.
        let Some(p) = Self::stored_path(file, root) else {
            return false;
        };
        if file.starts_with("file:") && !self.roots.iter().any(|r| path_under(&p, r)) {
            return false;
        }
        // A project inside this one that is not open keeps its entries too (D243).
        let closed = p
            .ancestors()
            .skip(1)
            .take_while(|d| !same_path(d, root))
            .filter(|d| path_under(d, root))
            .any(|d| d.join(sysml_core::manifest::MANIFEST_FILE).is_file());
        !closed && self.owner_of_path(&p) == mi
    }

    /// Before the ID file of model `mi` is written again: take over the entries of other projects
    /// and of folders that are not open that the file on disk holds and the model does not (a git
    /// checkout or an older server can bring them back while this one runs). The next start
    /// divides them.
    pub(crate) fn keep_foreign_ids(&mut self, mi: usize) {
        if !self.divided || !self.models[mi].ids.is_dirty() {
            return;
        }
        let Some(root) = self.models[mi].root.clone() else {
            return;
        };
        let path = sysml_core::ids::Sidecar::path_for(&root);
        let Ok((mut disk, _)) = sysml_core::ids::Sidecar::load(&path, &root) else {
            return;
        };
        disk.elements
            .retain(|_, e| !self.stale_is_ours(mi, &e.file));
        disk.tombstones
            .retain(|_, t| !self.stale_is_ours(mi, &t.entry.file));
        self.models[mi].ids.keep(disk);
    }

    /// The elements the file at `p` holds in model `mi`, each as its owners' names and its own.
    fn names_in(&self, mi: usize, p: &Path) -> sysml_core::ids::Names {
        let ws = &self.models[mi].engine.ws;
        let key = url::Url::from_file_path(p)
            .ok()
            .and_then(|u| key_of_uri(u.as_str()));
        let Some(slot) = key.and_then(|k| ws.slot_of(&k)) else {
            return Default::default();
        };
        let els = &ws.tree(slot).elements;
        (0..els.len())
            .map(|i| {
                let mut chain = Vec::new();
                let mut at = Some(i);
                while let Some(e) = at {
                    chain.push(els[e].name.clone().unwrap_or_default());
                    at = els[e].owner;
                }
                chain.reverse();
                chain
            })
            .collect()
    }

    /// Without the option (or with no manifest): the ID files of the other projects of the
    /// workspace are read too, so no element loses the ID the divided server gave it. Their paths
    /// are stored as the one model stores them. The first folder's file wins for a file it has
    /// entries for, completed with what the project's own file knows since (an element another
    /// machine added or renamed); an ID already used is not taken twice (the later copy of a project
    /// gets new ones, which stay in this model and are logged). Nothing is written to those files,
    /// and nothing is read when there is only one project (the common case costs no file access).
    pub(crate) fn adopt_other_projects_ids(&mut self, mi: usize) {
        if self.divided || mi != 0 {
            return;
        }
        let Some(first) = self.models[0].root.clone() else {
            return;
        };
        let mut roots: Vec<PathBuf> = Vec::new();
        for r in self
            .roots
            .iter()
            .skip(1)
            .chain(self.projects.iter().map(|p| &p.root))
        {
            if !same_path(r, &first) && !roots.iter().any(|x| same_path(x, r)) {
                roots.push(r.clone());
            }
        }
        let mut all = self.models[0].ids.sidecar().clone();
        let mut duplicates = 0;
        let mut found = false;
        for root in roots {
            let path = sysml_core::ids::Sidecar::path_for(&root);
            if !path.is_file() {
                continue;
            }
            let Ok((mut sc, _)) = sysml_core::ids::Sidecar::load(&path, &root) else {
                continue;
            };
            let mut files: HashMap<String, (String, PathBuf)> = HashMap::new();
            for e in sc.elements.values_mut() {
                if !files.contains_key(&e.file) {
                    let Some(p) = Self::stored_path(&e.file, &root) else {
                        continue;
                    };
                    let f = self.stored_file(&p, &first);
                    files.insert(e.file.clone(), (f, p));
                }
                e.file = files[&e.file].0.clone();
            }
            let have: HashSet<String> = all.elements.values().map(|e| e.file.clone()).collect();
            for (file, p) in files.values() {
                if have.contains(file) {
                    let now = self.names_in(0, p);
                    found |= !sysml_core::ids::complete(&mut all, file, &sc, file, &now).is_empty();
                    continue;
                }
                for (id, e) in sc.elements.iter().filter(|(_, e)| &e.file == file) {
                    if all.elements.contains_key(id) {
                        duplicates += 1;
                    } else {
                        all.tombstones.remove(id);
                        all.elements.insert(id.clone(), e.clone());
                        found = true;
                    }
                }
            }
        }
        if duplicates > 0 {
            self.id_messages.push((4, format!(
                "{duplicates} element IDs of another project are already used by an element of the first folder (a copy of a project): those elements get new IDs in this model; the ID files are not changed."
            )));
        }
        if found {
            self.models[0].ids = sysml_core::ids::IdTable::new(all);
        }
    }

    /// Divide an ID file that holds entries of other open projects among them (D245). Run before
    /// the ID files are loaded. A failure leaves the entries where they are; the next load tries again.
    /// Returns the entries that could not be written, by model, which that model uses all the same.
    pub(crate) fn migrate_ids(&mut self) -> Vec<(usize, sysml_core::ids::Sidecar)> {
        let mut pending = Vec::new();
        if !self.divided {
            return pending;
        }
        for mi in 0..self.models.len() {
            if let Some(root) = self.models[mi].root.clone() {
                pending.extend(self.migrate_root(&root, Some(mi)));
            }
        }
        pending
    }

    /// Move the entries of the ID file at `root` that belong to other models to their ID files.
    /// `mi` is the model of `root` (`None`: a project that went away, its files belong to others now).
    /// Returns the entries that could not be written, by model.
    pub(crate) fn migrate_root(
        &mut self,
        root: &Path,
        mi: Option<usize>,
    ) -> Vec<(usize, sysml_core::ids::Sidecar)> {
        let mut pending = Vec::new();
        let root = root.to_path_buf();
        let others: Vec<PathBuf> = (0..self.models.len())
            .filter(|&o| Some(o) != mi)
            .filter_map(|o| self.models[o].root.clone())
            .filter(|r| !same_path(r, &root))
            .collect();
        let owners: Vec<usize> = (0..self.models.len())
            .filter(|&o| Some(o) != mi)
            .filter(|&o| {
                self.models[o]
                    .root
                    .as_ref()
                    .is_some_and(|r| !same_path(r, &root))
            })
            .collect();
        let route = |f: &str| -> Option<Route> {
            let p = Self::stored_path(f, &root)?;
            let o = self.owner_of_path(&p);
            if Some(o) == mi {
                return None;
            }
            let target = owners.iter().position(|&x| x == o)?;
            Some(Route {
                target,
                file: self.stored_file(&p, &others[target]),
                now: self.names_in(o, &p),
            })
        };
        let out = migrate(&root, &others, &route, &mut |_: Step| false);
        let file = sysml_core::ids::Sidecar::path_for(&root);
        let file = file.display();
        match out {
            Ok(o) => {
                if let (true, Some(bak)) = (o.moved + o.dropped > 0, &o.backup) {
                    let kept = match o.dropped {
                        0 => String::new(),
                        n => format!(
                            " {n} were not used, because the project already has IDs for those files."
                        ),
                    };
                    self.id_messages.push((3, format!(
                        "Each project now keeps its element IDs in its own .sysml/ids.json. {} IDs were moved out of {file}.{kept} A copy of the old file is at {}. To read all folders as one model again, turn off the setting sysml.project.separateModels; the IDs are kept.",
                        o.moved,
                        bak.display()
                    )));
                }
                let why = o.failed.iter().map(|f| f.1.clone()).chain(o.untrimmed);
                for w in why {
                    self.id_messages.push((4, format!(
                        "The element IDs in {file} could not be divided among the projects; they stay there and the next start tries again: {w}"
                    )));
                }
                pending.extend(o.pending.into_iter().map(|(t, sc)| (owners[t], sc)));
            }
            Err(e) => self.id_messages.push((4, format!("{file}: {e}"))),
        }
        pending
    }

    /// Tell the user what `migrate_ids` did: once when IDs moved, and in the log what failed.
    pub(crate) fn send_id_messages(&mut self, conn: &lsp_server::Connection) {
        for (kind, m) in self.id_messages.drain(..) {
            let method = if kind == 3 {
                "window/showMessage"
            } else {
                "window/logMessage"
            };
            let _ = conn.sender.send(lsp_server::Message::Notification(
                lsp_server::Notification::new(
                    method.to_string(),
                    serde_json::json!({"type": kind.min(3), "message": m}),
                ),
            ));
        }
    }

    /// Whether the project of model `d` has the project of model `f` as a `path` dependency.
    pub(crate) fn depends_on_model(&self, d: usize, f: usize) -> bool {
        let Some(root) = self.models[f].root.as_deref() else {
            return false;
        };
        self.state_of(d).is_some_and(|ps| {
            ps.resolution
                .packages
                .iter()
                .any(|pkg| pkg.root.as_deref().is_some_and(|r| same_path(r, root)))
        })
    }

    /// The open projects that depend on model `mi`, directly or through others (D247).
    pub(crate) fn dependents_of(&self, mi: usize) -> Vec<usize> {
        let mut found = vec![mi];
        loop {
            let next = (0..self.shared()).find(|&d| {
                !found.contains(&d) && found.iter().any(|&f| self.depends_on_model(d, f))
            });
            match next {
                Some(d) => found.push(d),
                None => break,
            }
        }
        found.remove(0);
        found
    }

    /// For a move made in model `mi`: how many references in each open dependent stop resolving
    /// once the edits are applied (D247). The dependents' texts are put back afterwards.
    pub(crate) fn move_impact(&mut self, mi: usize, edits: &[TextEdit]) -> Vec<Value> {
        if !self.divided || edits.is_empty() {
            return Vec::new();
        }
        let mut out = Vec::new();
        for d in self.dependents_of(mi) {
            let own = self.owned_keys(d);
            let unresolved = |s: &Server| {
                s.models[d]
                    .engine
                    .diagnostics(&own)
                    .iter()
                    .flat_map(|(_, v)| v.iter())
                    .filter(|x| x.code == sysml_core::validate::UNRESOLVED_CODE)
                    .count()
            };
            let mut saved: Vec<(String, String, String)> = Vec::new();
            let mut keys: Vec<String> = edits.iter().map(|e| canonical(&e.uri)).collect();
            keys.sort();
            keys.dedup();
            for k in keys {
                let Some(old) = self.models[d].engine.text(&k).map(str::to_string) else {
                    continue;
                };
                let mine: Vec<&TextEdit> =
                    edits.iter().filter(|e| canonical(&e.uri) == k).collect();
                if let Ok(new) = sysml_core::edit::apply_edits(&old, &mine) {
                    saved.push((k, old, new));
                }
            }
            if saved.is_empty() {
                continue;
            }
            let before = unresolved(self);
            for (k, _, new) in &saved {
                self.models[d].engine.set_text(k, new.clone());
            }
            let after = unresolved(self);
            for (k, old, _) in saved {
                self.models[d].engine.set_text(&k, old);
            }
            if after > before {
                out.push(serde_json::json!({
                    "project": self.project_json(d),
                    "unresolved": after - before,
                }));
            }
        }
        out
    }

    /// Add `unresolvedInDependents` to the reply of a move (a plan with `nest`).
    pub(crate) fn annotate_move(&mut self, mi: usize, reply: &mut Value) {
        let plan = reply.get("tsPlan").or_else(|| reply.get("plan")).cloned();
        let Some(plan) = plan.filter(|p| p["nest"].is_object()) else {
            return;
        };
        let mut edits = Vec::new();
        for e in plan["edits"].as_array().into_iter().flatten() {
            let Some(uri) = e["uri"].as_str() else {
                continue;
            };
            let new_text = e["newText"].as_str().unwrap_or_default().to_string();
            let (start, end) = if e["range"].is_object() {
                // UTF-16 offsets of the text the plan was made from.
                let Some(text) = self.text_of(&canonical(uri)) else {
                    continue;
                };
                let at = |v: &Value| {
                    let n = v.as_u64().unwrap_or(0) as usize;
                    let mut u = 0;
                    for (i, c) in text.char_indices() {
                        if u >= n {
                            return i;
                        }
                        u += c.len_utf16();
                    }
                    text.len()
                };
                (at(&e["range"]["start"]), at(&e["range"]["end"]))
            } else {
                (
                    e["start"].as_u64().unwrap_or(0) as usize,
                    e["end"].as_u64().unwrap_or(0) as usize,
                )
            };
            edits.push(TextEdit {
                uri: uri.to_string(),
                start,
                end,
                new_text,
            });
        }
        let hit = self.move_impact(mi, &edits);
        if hit.is_empty() {
            return;
        }
        let note: Vec<String> = hit
            .iter()
            .map(|h| {
                format!(
                    "{} reference(s) in project {} no longer resolve",
                    h["unresolved"],
                    h["project"]["name"].as_str().unwrap_or("?")
                )
            })
            .collect();
        if let Value::Object(o) = reply {
            o.insert("unresolvedInDependents".into(), Value::Array(hit));
            if let Some(t) = o
                .get_mut("text")
                .and_then(|t| t.as_str().map(str::to_string))
            {
                o.insert(
                    "text".into(),
                    Value::String(format!("{t}\n{}", note.join("\n"))),
                );
            }
        }
    }
}
