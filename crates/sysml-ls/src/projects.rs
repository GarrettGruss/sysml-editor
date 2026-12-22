//! The state that belongs to one project: its engine (files, parse results), its element IDs and
//! the bookkeeping that follows from them (D242). The server keeps what belongs to a URI (open
//! documents, versions, published diagnostics) and reaches the model through this type.
//!
//! With the initialization option `projects` the server keeps one model per project (a folder
//! with `sysml.toml`) and one shared model for the folders without a manifest (D243); without it
//! there is one model for the whole workspace, as before.

use std::collections::{BTreeSet, HashSet};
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
        engine: Engine,
        root: Option<PathBuf>,
        project: Option<PathBuf>,
    ) -> ProjectModel {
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

    /// The model a request is about: its `project` argument (a root or a name), else the model of
    /// the file it names, else the only project. A call that names none of these reads the first
    /// project until D244 is complete; one that plans or writes an edit is refused, because the
    /// edit could land in the wrong project.
    pub(crate) fn model_for(&self, method: &str, params: &Value) -> Result<usize, String> {
        if let Some(mi) = self.named_model(params)? {
            return Ok(mi);
        }
        let writes = match method {
            "model/plan" | "sysml/applyOps" => true,
            "sysml/tool" => params
                .get("name")
                .and_then(Value::as_str)
                .is_some_and(sysml_core::tools::is_write_tool),
            _ => false,
        };
        if writes {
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
        if let Some(p) = params
            .get("project")
            .or_else(|| args.filter(|_| !physical).and_then(|a| a.get("project")))
            .and_then(Value::as_str)
        {
            return self.model_of_project(p).map(Some).ok_or_else(|| {
                self.ambiguous(&format!("\"{p}\" does not name exactly one open project."))
            });
        }
        let named = |v: &Value| -> Option<String> {
            v.get("textDocument")
                .and_then(|t| t.get("uri"))
                .or_else(|| v.get("uri"))
                .or_else(|| v.get("file"))
                .or_else(|| v.get("path"))
                .or_else(|| v.get("uris").and_then(|u| u.get(0)))
                .and_then(Value::as_str)
                .map(str::to_string)
        };
        if let Some(s) = named(params).or_else(|| args.and_then(named)) {
            match self.models_of_name(&s).as_slice() {
                [] => {}
                [mi] => return Ok(Some(*mi)),
                _ => return Err(self.ambiguous(&format!("Several projects have a file {s}."))),
            }
        }
        // The shared model counts only when a workspace folder gives it a file (D243).
        let shared = self.shared();
        let counts = self.models[shared]
            .engine
            .ws
            .workspace_docs()
            .any(|(_, d)| {
                self.path_of_key(&d.uri)
                    .is_some_and(|p| self.roots.iter().any(|r| path_under(&p, r)))
            });
        Ok((shared == 1 && !counts).then_some(0))
    }

    /// The refusal of a call that could mean several projects, with their names and roots.
    fn ambiguous(&self, why: &str) -> String {
        let list: Vec<String> = self
            .models
            .iter()
            .enumerate()
            .filter_map(|(mi, m)| {
                let root = m.root.as_ref()?.display();
                let name = self
                    .state_of(mi)
                    .and_then(|p| p.project.manifest.as_ref())
                    .map_or("no project", |f| f.project.name.as_str());
                Some(format!("{name} ({root})"))
            })
            .collect();
        format!(
            "project-ambiguous: {why} Pass `project` (a root path or a unique name). Open: {}.",
            list.join(", ")
        )
    }

    /// The model of a project given by its root folder or its manifest name.
    pub(crate) fn model_of_project(&self, name: &str) -> Option<usize> {
        let by_root = (0..self.models.len()).find(|&mi| {
            self.models[mi]
                .root
                .as_deref()
                .is_some_and(|r| same_path(r, Path::new(name)))
        });
        by_root.or_else(|| {
            let mut named = (0..self.shared()).filter(|&mi| {
                self.state_of(mi)
                    .and_then(|p| p.project.manifest.as_ref())
                    .is_some_and(|m| m.project.name == name)
            });
            let first = named.next()?;
            named.next().is_none().then_some(first)
        })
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
    fn stored_file(p: &Path, root: &Path) -> String {
        p.strip_prefix(root).map_or_else(
            |_| {
                url::Url::from_file_path(p)
                    .ok()
                    .and_then(|u| key_of_uri(u.as_str()))
                    .unwrap_or_else(|| p.to_string_lossy().into_owned())
            },
            |q| q.to_string_lossy().replace('\\', "/"),
        )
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
        let Some(p) = Self::stored_path(file, root) else {
            return true;
        };
        if file.starts_with("file:") && !self.roots.iter().any(|r| path_under(&p, r)) {
            return false;
        }
        self.owner_of_path(&p) == mi
    }

    /// Divide an ID file that holds entries of other open projects among them (D245). Run before
    /// the ID files are loaded. A failure leaves the entries where they are; the next load tries again.
    pub(crate) fn migrate_ids(&mut self) {
        if !self.divided {
            return;
        }
        for mi in 0..self.models.len() {
            let Some(root) = self.models[mi].root.clone() else {
                continue;
            };
            let others: Vec<PathBuf> = (0..self.models.len())
                .filter(|&o| o != mi)
                .filter_map(|o| self.models[o].root.clone())
                .filter(|r| !same_path(r, &root))
                .collect();
            let owners: Vec<usize> = (0..self.models.len())
                .filter(|&o| o != mi)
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
                if o == mi {
                    return None;
                }
                let target = owners.iter().position(|&x| x == o)?;
                Some(Route {
                    target,
                    file: Self::stored_file(&p, &others[target]),
                })
            };
            let _ = migrate(&root, &others, &route, &mut |_: Step| false);
        }
    }
}
