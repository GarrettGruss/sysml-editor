//! Version 1 to 2 migration and the D126 recovery of stale references.

use super::{
    read, write, Diagram, Edge, ElementRef, Locator, Node, V1Diagram, V1Edge, V1Node, Versioned,
};
use crate::ids::{reconcile, Ambiguity, FileInput, Sidecar};
use crate::model::ElementTree;
use crate::parser::parse;
use crate::snapshot::Library;
use serde_json::Value;
use std::cell::{OnceCell, RefCell};
use std::collections::{BTreeMap, HashMap};
use std::path::{Path, PathBuf};
use std::sync::Arc;

/// What the model currently says about an element.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Described {
    pub qualified_name: Option<String>,
    /// For elements without a qualified name.
    pub locator: Option<Locator>,
}

/// Lookups the migration needs from the workspace index and the ID sidecar.
pub trait Directory {
    fn id_for_qualified_name(&self, qn: &str) -> Option<String>;
    fn id_for_locator(&self, locator: &Locator) -> Option<String>;
    /// `None` when the ID is not a live element (never minted, deleted, or sidecar missing).
    fn describe(&self, id: &str) -> Option<Described>;
}

/// A reference that has no live element.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Unresolved {
    pub key: String,
    pub hint: String,
}

/// A reference whose ID was missing and that was bound again through its hint.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Rebound {
    pub key: String,
    pub old_id: Option<String>,
    pub new_id: String,
}

#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct Report {
    pub unresolved: Vec<Unresolved>,
    pub rebound: Vec<Rebound>,
    /// Hints or locators brought up to date with the model.
    pub hints_updated: usize,
}

fn ends_key(ends: &[String]) -> String {
    ends.join("\0")
}

fn loose_key(ends: &[String]) -> String {
    ends.iter()
        .map(|e| e.replace("::", "."))
        .collect::<Vec<_>>()
        .join("\0")
}

fn canonical_kind(kind: &str) -> &str {
    if kind == "allocate" {
        "allocation"
    } else {
        kind
    }
}

type StmtKey = (String, String, String);

const ACTION_NODE_KINDS: &[&str] = &[
    "action",
    "perform",
    "send",
    "accept",
    "assign",
    "terminate",
    "if",
    "while",
    "loop",
    "for",
    "fork",
    "join",
    "decide",
    "merge",
    "perform action",
    "ref action",
];

fn is_node(e: &crate::model::Element) -> bool {
    let state = e.kind == "state" || e.kind.ends_with(" state");
    // `if G then x;` is a guarded succession statement, `if c { }` an action node.
    let stmt = e.kind == "if" && !e.ends.is_empty();
    e.is_usage && !stmt && (ACTION_NODE_KINDS.contains(&e.kind.as_str()) || state)
}

/// Whether the keyword `then` ends right before byte `at` of `src` (a visibility keyword may sit between).
fn preceded_by_then(src: &str, at: usize) -> bool {
    let mut head = src.get(..at).unwrap_or("").trim_end();
    for v in ["public", "private", "protected"] {
        if let Some(h) = head.strip_suffix(v) {
            head = h.trim_end();
            break;
        }
    }
    head.strip_suffix("then")
        .is_some_and(|h| !h.ends_with(|c: char| c.is_alphanumeric() || c == '_'))
}

fn twins_key(owner: &str, ends: &[String]) -> String {
    format!("{owner}\0{}", ends_key(ends))
}

fn last_segment(s: &str) -> String {
    let n = s;
    n.rsplit(['.', ':'])
        .next()
        .unwrap_or(n)
        .trim_matches('\'')
        .to_string()
}

/// ID of a model-less element derived from its owner (`start`, `done`, implied successions).
fn derived_id(owner_id: &str, kind: &str, ends: &[String], occurrence: usize) -> String {
    let key = ends_key(ends);
    let h = crate::ids::hash64(
        &[
            owner_id.as_bytes(),
            &[0],
            kind.as_bytes(),
            &[0],
            key.as_bytes(),
            &[0],
            &(occurrence as u64).to_le_bytes(),
        ],
        0x9e37_79b9_7f4a_7c15,
    );
    format!("e_{}", crate::ids::encode60(h))
}

/// A [`Directory`] over parsed documents and the IDs the reconciler assigned to them.
#[derive(Debug, Default)]
pub struct WorkspaceDirectory {
    by_qn: HashMap<String, String>,
    described: HashMap<String, Described>,
    statements: HashMap<StmtKey, Vec<String>>,
    loose: HashMap<StmtKey, Vec<String>>,
    /// Qualified name to owner ID, for `start` and `done`.
    lib: Option<Arc<Library>>,
    /// IDs derived on demand (library elements) and what they stand for.
    cache: RefCell<HashMap<String, Described>>,
    /// The `start` and `done` IDs of every named element, built on the first ID nothing else knows.
    virtuals: OnceCell<HashMap<String, Described>>,
}

impl WorkspaceDirectory {
    /// `ids[file][element]` is the stable ID of element `element` of `trees[file]`.
    ///
    /// `sources[file]` is the text of the file (implied successions are found in it); `lib` is the
    /// standard library whose elements get `lib_` IDs.
    pub fn new(
        trees: &[&ElementTree],
        ids: &[Vec<String>],
        sources: &[&str],
        lib: Option<Arc<Library>>,
    ) -> WorkspaceDirectory {
        let mut d = WorkspaceDirectory {
            lib,
            ..Default::default()
        };
        for (tree, ids) in trees.iter().zip(ids) {
            for (i, e) in tree.elements.iter().enumerate() {
                let id = &ids[i];
                if let Some(qn) = &e.qualified_name {
                    d.by_qn.entry(qn.clone()).or_insert_with(|| id.clone());
                    d.described.insert(
                        id.clone(),
                        Described {
                            qualified_name: Some(qn.clone()),
                            locator: None,
                        },
                    );
                    continue;
                }
                let mut o = e.owner;
                let owner_qn = loop {
                    match o {
                        Some(x) => match &tree.elements[x].qualified_name {
                            Some(q) => break Some(q.clone()),
                            None => o = tree.elements[x].owner,
                        },
                        None => break None,
                    }
                };
                let Some(owner) = owner_qn else {
                    d.described.insert(
                        id.clone(),
                        Described {
                            qualified_name: None,
                            locator: None,
                        },
                    );
                    continue;
                };
                let kind = if matches!(e.kind.as_str(), "if" | "else") && !e.ends.is_empty() {
                    "succession".to_string()
                } else {
                    e.kind.clone()
                };
                let ends = e.ends.clone();
                let key = (owner.clone(), kind.clone(), ends_key(&ends));
                let twins = d.statements.entry(key).or_default();
                let index = twins.len() as u32;
                twins.push(id.clone());
                d.loose
                    .entry((owner.clone(), kind.clone(), loose_key(&ends)))
                    .or_default()
                    .push(id.clone());
                d.described.insert(
                    id.clone(),
                    Described {
                        qualified_name: None,
                        locator: Some(Locator {
                            owner,
                            kind,
                            ends,
                            index: Some(index),
                        }),
                    },
                );
            }
        }
        for ((tree, ids), src) in trees.iter().zip(ids).zip(sources) {
            d.add_implied(tree, ids, src);
        }
        // `index` is only written when there are twins.
        let twins = d.statements.clone();
        for desc in d.described.values_mut() {
            if let Some(l) = &mut desc.locator {
                let n = twins
                    .get(&(l.owner.clone(), l.kind.clone(), ends_key(&l.ends)))
                    .map_or(0, Vec::len);
                if n <= 1 {
                    l.index = None;
                }
            }
        }
        d
    }
}

impl WorkspaceDirectory {
    /// Successions implied by `then` in front of a node declaration (a port of `analyze` in
    /// `src/model/behavior.ts`): `first X; then action y {}` is the succession `X -> y`.
    fn add_implied(&mut self, tree: &ElementTree, ids: &[String], src: &str) {
        for (oi, o) in tree.elements.iter().enumerate() {
            let Some(owner) = o.qualified_name.clone() else {
                continue;
            };
            let mut last: Option<String> = None;
            let mut implied_seen: HashMap<String, usize> = HashMap::new();
            for &c in &o.children {
                let m = &tree.elements[c];
                if m.kind == "first" && !m.ends.is_empty() {
                    last = Some(last_segment(&m.ends[0]));
                    continue;
                }
                if !is_node(m) {
                    continue;
                }
                let name = m.name.clone().unwrap_or_else(|| m.kind.clone());
                if let Some(prev) = &last {
                    if preceded_by_then(src, m.span.start) {
                        let ends = vec![prev.clone(), name.clone()];
                        let key = (owner.clone(), "succession".to_string(), ends_key(&ends));
                        let twins = self.statements.entry(key).or_default();
                        // Occurrence among implied successions with the same ends, in source order.
                        let occ = implied_seen.entry(twins_key(&owner, &ends)).or_insert(0);
                        let id = derived_id(&ids[oi], "succession", &ends, *occ);
                        *occ += 1;
                        let index = twins.len() as u32;
                        twins.push(id.clone());
                        self.described.insert(
                            id,
                            Described {
                                qualified_name: None,
                                locator: Some(Locator {
                                    owner: owner.clone(),
                                    kind: "succession".to_string(),
                                    ends,
                                    index: Some(index),
                                }),
                            },
                        );
                    }
                }
                last = Some(name);
            }
        }
    }
}

impl WorkspaceDirectory {
    fn virtuals(&self) -> &HashMap<String, Described> {
        self.virtuals.get_or_init(|| {
            let mut out = HashMap::new();
            for (qn, owner) in &self.by_qn {
                for kind in ["start", "done"] {
                    out.insert(
                        derived_id(owner, kind, &[], 0),
                        Described {
                            qualified_name: None,
                            locator: Some(Locator {
                                owner: qn.clone(),
                                kind: kind.to_string(),
                                ends: vec![],
                                index: None,
                            }),
                        },
                    );
                }
            }
            out
        })
    }
}

impl Directory for WorkspaceDirectory {
    fn id_for_qualified_name(&self, qn: &str) -> Option<String> {
        if let Some(id) = self.by_qn.get(qn) {
            return Some(id.clone());
        }
        let lib = self.lib.as_ref()?;
        if !lib.by_qn.contains_key(qn) {
            return None;
        }
        let id = crate::ids::library_id(&lib.version, qn);
        self.cache.borrow_mut().insert(
            id.clone(),
            Described {
                qualified_name: Some(qn.to_string()),
                locator: None,
            },
        );
        Some(id)
    }

    fn id_for_locator(&self, l: &Locator) -> Option<String> {
        let kind = canonical_kind(&l.kind).to_string();
        if (kind == "start" || kind == "done") && l.ends.is_empty() {
            // The virtual start or done node of an action: an ID derived from the owner's.
            let owner = self.by_qn.get(&l.owner)?;
            let id = derived_id(owner, &kind, &[], 0);
            return Some(id);
        }
        let mut cands = self
            .statements
            .get(&(l.owner.clone(), kind.clone(), ends_key(&l.ends)))
            .cloned()
            .unwrap_or_default();
        if cands.is_empty() && kind == "allocation" {
            cands = self
                .loose
                .get(&(l.owner.clone(), kind, loose_key(&l.ends)))
                .cloned()
                .unwrap_or_default();
        }
        match l.index {
            None if cands.len() == 1 => cands.into_iter().next(),
            None => None,
            Some(i) => cands.get(i as usize).cloned(),
        }
    }

    fn describe(&self, id: &str) -> Option<Described> {
        self.described
            .get(id)
            .cloned()
            .or_else(|| self.cache.borrow().get(id).cloned())
            .or_else(|| self.virtuals().get(id).cloned())
    }
}

/// Bind or refresh one reference (D126). A live ID updates the hint; a missing ID is recovered
/// from the hint or locator; otherwise the reference stays as it is and is reported.
fn resolve_ref(r: &mut ElementRef, key: &str, dir: &dyn Directory, rep: &mut Report) {
    if let Some(d) = r.id.as_deref().and_then(|id| dir.describe(id)) {
        sync(r, d, rep);
        return;
    }
    let found = r
        .hint
        .as_deref()
        .and_then(|h| dir.id_for_qualified_name(h))
        .or_else(|| r.locator.as_ref().and_then(|l| dir.id_for_locator(l)));
    match found {
        Some(new_id) if r.id.as_deref() == Some(new_id.as_str()) => {
            // A derived ID (`start`, library element) that is not looked up by ID: nothing moved.
            if let Some(d) = dir.describe(&new_id) {
                sync(r, d, rep);
            }
        }
        Some(new_id) => {
            let old_id = r.id.replace(new_id.clone());
            if let Some(d) = dir.describe(&new_id) {
                sync(r, d, rep);
            }
            rep.rebound.push(Rebound {
                key: key.to_string(),
                old_id,
                new_id,
            });
        }
        None => rep.unresolved.push(Unresolved {
            key: key.to_string(),
            hint: r
                .hint
                .clone()
                .or_else(|| {
                    r.locator
                        .as_ref()
                        .map(|l| format!("{}: {} {}", l.owner, l.kind, l.ends.join(", ")))
                })
                .unwrap_or_default(),
        }),
    }
}

fn sync(r: &mut ElementRef, d: Described, rep: &mut Report) {
    let mut changed = false;
    if let Some(qn) = d.qualified_name {
        if r.hint.as_ref() != Some(&qn) {
            r.hint = Some(qn);
            changed = true;
        }
        if r.locator.take().is_some() {
            changed = true;
        }
    } else if let Some(l) = d.locator {
        if r.locator.as_ref() != Some(&l) {
            r.locator = Some(l);
            changed = true;
        }
        if r.hint.take().is_some() {
            changed = true;
        }
    }
    if changed {
        rep.hints_updated += 1;
    }
}

/// Bring a version 2 diagram up to date: refresh hints of live IDs, rebind missing IDs by hint.
/// Idempotent.
pub fn refresh(d: &mut Diagram, dir: &dyn Directory) -> Report {
    let mut rep = Report::default();
    resolve_ref(&mut d.root, "root", dir, &mut rep);
    for n in &mut d.nodes {
        resolve_ref(&mut n.element, &n.key, dir, &mut rep);
    }
    for e in &mut d.edges {
        resolve_ref(&mut e.element, &e.key, dir, &mut rep);
    }
    rep
}

/// Unknown v1 fields named like version 2 reference fields would collide on write; they are
/// kept under an `x-v1-` prefix instead of being dropped.
fn safe_extra(extra: &BTreeMap<String, Value>) -> BTreeMap<String, Value> {
    extra
        .iter()
        .map(|(k, v)| match k.as_str() {
            "key" | "id" | "hint" | "locator" => (format!("x-v1-{k}"), v.clone()),
            _ => (k.clone(), v.clone()),
        })
        .collect()
}

/// Convert a version 1 diagram: each `ref` or `locator` is resolved to an ID and kept as hint.
/// References that do not resolve stay as hint without an ID and are reported, never dropped.
pub fn upgrade(v1: &V1Diagram, dir: &dyn Directory) -> (Diagram, Report) {
    let from_v1 = |reference: &Option<String>, locator: &Option<Locator>| ElementRef {
        id: None,
        hint: reference.clone(),
        locator: locator.clone(),
    };
    let mut d = Diagram {
        version: 2,
        kind: v1.kind.clone(),
        root: ElementRef {
            id: None,
            hint: Some(v1.root.clone()),
            locator: None,
        },
        sources: v1.sources.clone(),
        nodes: v1
            .nodes
            .iter()
            .map(|n| Node {
                key: n.id.clone(),
                element: from_v1(&n.reference, &n.locator),
                x: n.x.clone(),
                y: n.y.clone(),
                w: n.w.clone(),
                h: n.h.clone(),
                collapsed: n.collapsed,
                parent: n.parent.clone(),
                style: n.style.clone(),
                extra: safe_extra(&n.extra),
            })
            .collect(),
        edges: v1
            .edges
            .iter()
            .map(|e| Edge {
                key: e.id.clone(),
                element: from_v1(&e.reference, &e.locator),
                source: e.source.clone(),
                target: e.target.clone(),
                points: e.points.clone(),
                label: e.label.clone(),
                style: e.style.clone(),
                extra: safe_extra(&e.extra),
            })
            .collect(),
        style: v1.style.clone(),
        extra: v1.extra.clone(),
    };
    let rep = refresh(&mut d, dir);
    (d, rep)
}

/// Undo `safe_extra`: fields kept under an `x-v1-` prefix go back to their version 1 names.
fn restore_extra(extra: &BTreeMap<String, Value>) -> BTreeMap<String, Value> {
    extra
        .iter()
        .map(|(k, v)| match k.strip_prefix("x-v1-") {
            Some(n @ ("key" | "id" | "hint" | "locator")) => (n.to_string(), v.clone()),
            _ => (k.clone(), v.clone()),
        })
        .collect()
}

/// Write a version 2 diagram back as version 1 (references by qualified name or locator), from
/// the IDs; a reference whose ID is not live is looked up by its stored hint, and one that names
/// no element keeps that hint and is reported.
pub fn downgrade(d: &Diagram, dir: &dyn Directory) -> (V1Diagram, Report) {
    let mut d = d.clone();
    let rep = refresh(&mut d, dir);
    let nodes = d
        .nodes
        .iter()
        .map(|n| V1Node {
            id: n.key.clone(),
            reference: n.element.hint.clone(),
            locator: n.element.locator.clone(),
            x: n.x.clone(),
            y: n.y.clone(),
            w: n.w.clone(),
            h: n.h.clone(),
            collapsed: n.collapsed,
            parent: n.parent.clone(),
            style: n.style.clone(),
            extra: restore_extra(&n.extra),
        })
        .collect();
    let edges = d
        .edges
        .iter()
        .map(|e| V1Edge {
            id: e.key.clone(),
            reference: e.element.hint.clone(),
            locator: e.element.locator.clone(),
            source: e.source.clone(),
            target: e.target.clone(),
            points: e.points.clone(),
            label: e.label.clone(),
            style: e.style.clone(),
            extra: restore_extra(&e.extra),
        })
        .collect();
    let v1 = V1Diagram {
        version: 1,
        kind: d.kind.clone(),
        root: d.root.hint.clone().unwrap_or_default(),
        sources: d.sources.clone(),
        nodes,
        edges,
        style: d.style.clone(),
        extra: d.extra.clone(),
    };
    (v1, rep)
}

/// Text of a version 1 diagram, as `write` does for version 2.
pub fn write_v1(d: &V1Diagram) -> String {
    let mut s = serde_json::to_string_pretty(d).expect("diagram serializes");
    s.push('\n');
    s
}

/// Write one version 2 `.sysmld` file back as version 1; the original is kept as `<file>.v2.bak`
/// (see `keep_backup`). A version 1 file is left alone. With `write_files` false nothing is written.
pub fn downgrade_file(path: &Path, dir: &dyn Directory, write_files: bool) -> FileOutcome {
    let fail = |from_version: u32, error: String| FileOutcome {
        status: FileStatus::Error,
        from_version,
        report: Report::default(),
        text: None,
        backup: None,
        error: Some(error),
    };
    let original = match std::fs::read_to_string(path) {
        Ok(t) => t,
        Err(e) => return fail(0, format!("{}: {e}", path.display())),
    };
    let d = match read(&original) {
        Err(e) => return fail(0, format!("{}: {e}", path.display())),
        Ok(Versioned::V1(_)) => {
            return FileOutcome {
                status: FileStatus::Unchanged,
                from_version: 1,
                report: Report::default(),
                text: Some(original),
                backup: None,
                error: None,
            }
        }
        Ok(Versioned::V2(d)) => d,
    };
    let (v1, report) = downgrade(&d, dir);
    let text = write_v1(&v1);
    let mut backup = None;
    if write_files {
        match keep_backup(path, ".v2.bak", &original) {
            Ok(b) => backup = Some(b),
            Err(e) => return fail(2, format!("{}: no backup written: {e}", path.display())),
        }
        if let Err(e) = atomic_write(path, &text) {
            return fail(2, format!("{}: {e}", path.display()));
        }
    }
    FileOutcome {
        status: if report.unresolved.is_empty() {
            FileStatus::Migrated
        } else {
            FileStatus::Unresolved
        },
        from_version: 2,
        report,
        text: Some(text),
        backup,
        error: None,
    }
}

/// A workspace loaded for migration: parsed documents and reconciled IDs.
pub struct Loaded {
    pub files: Vec<String>,
    pub trees: Vec<ElementTree>,
    pub sources: Vec<String>,
    pub ids: Vec<Vec<String>>,
    pub sidecar: Sidecar,
    pub ambiguities: Vec<Ambiguity>,
    pub warnings: Vec<String>,
    /// False when `.sysml/ids.json` did not exist (IDs were minted fresh).
    pub had_sidecar: bool,
}

fn collect(dir: &Path, out: &mut Vec<PathBuf>) -> std::io::Result<()> {
    let mut entries: Vec<_> = std::fs::read_dir(dir)?.collect::<Result<_, _>>()?;
    entries.sort_by_key(|e| e.file_name());
    for e in entries {
        let p = e.path();
        let name = e.file_name().to_string_lossy().to_string();
        if p.is_dir() {
            if !name.starts_with('.') && name != "node_modules" && name != "target" {
                collect(&p, out)?;
            }
        } else if matches!(
            p.extension().and_then(|x| x.to_str()),
            Some("sysml" | "kerml")
        ) {
            out.push(p);
        }
    }
    Ok(())
}

impl Loaded {
    /// Parse every `.sysml`/`.kerml` under `root` and reconcile IDs against `.sysml/ids.json`.
    /// Nothing is written; see [`Loaded::save_sidecar`].
    pub fn load(root: &Path, now: u64) -> Result<Loaded, String> {
        let mut paths = Vec::new();
        collect(root, &mut paths).map_err(|e| format!("{}: {e}", root.display()))?;
        let mut files = Vec::new();
        let mut sources = Vec::new();
        let mut trees = Vec::new();
        for p in &paths {
            let src = std::fs::read_to_string(p).map_err(|e| format!("{}: {e}", p.display()))?;
            let rel = p
                .strip_prefix(root)
                .unwrap_or(p)
                .to_string_lossy()
                .replace('\\', "/");
            trees.push(ElementTree::build(&parse(&src).cst));
            files.push(rel);
            sources.push(src);
        }
        let sc_path = Sidecar::path_for(root);
        let had_sidecar = sc_path.exists();
        let (prev, warnings) = Sidecar::load(&sc_path, root)?;
        let inputs: Vec<FileInput> = files
            .iter()
            .zip(&trees)
            .zip(&sources)
            .map(|((f, t), s)| FileInput {
                file: f,
                tree: t,
                source: s,
            })
            .collect();
        let r = reconcile(&prev, &inputs, now)?;
        Ok(Loaded {
            files,
            trees,
            sources,
            ids: r.ids,
            sidecar: r.sidecar,
            ambiguities: r.ambiguities,
            warnings,
            had_sidecar,
        })
    }

    pub fn directory(&self) -> WorkspaceDirectory {
        let trees: Vec<&ElementTree> = self.trees.iter().collect();
        let sources: Vec<&str> = self.sources.iter().map(String::as_str).collect();
        WorkspaceDirectory::new(&trees, &self.ids, &sources, Some(Library::embedded()))
    }

    pub fn save_sidecar(&self, root: &Path) -> std::io::Result<()> {
        self.sidecar.save(&Sidecar::path_for(root))
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum FileStatus {
    Migrated,
    Unchanged,
    Unresolved,
    Error,
}

impl FileStatus {
    pub fn as_str(self) -> &'static str {
        match self {
            FileStatus::Migrated => "migrated",
            FileStatus::Unchanged => "unchanged",
            FileStatus::Unresolved => "unresolved",
            FileStatus::Error => "error",
        }
    }
}

#[derive(Debug)]
pub struct FileOutcome {
    pub status: FileStatus,
    pub from_version: u32,
    pub report: Report,
    /// The text that was (or, with `write` false, would be) saved.
    pub text: Option<String>,
    pub backup: Option<PathBuf>,
    pub error: Option<String>,
}

fn atomic_write(path: &Path, text: &str) -> std::io::Result<()> {
    let name = path
        .file_name()
        .map(|n| n.to_string_lossy())
        .unwrap_or_default();
    let tmp = path.with_file_name(format!(".{name}.{}.tmp", std::process::id()));
    let r = std::fs::write(&tmp, text).and_then(|()| std::fs::rename(&tmp, path));
    if r.is_err() {
        let _ = std::fs::remove_file(&tmp);
    }
    r
}

/// Keep `original` as `<path><suffix>`. An older backup with another text is renamed to
/// `<path><suffix>.N` first, so the name without a number is always the newest and none is lost.
fn keep_backup(path: &Path, suffix: &str, original: &str) -> std::io::Result<PathBuf> {
    let named = |tail: String| {
        let mut b = path.as_os_str().to_owned();
        b.push(tail);
        PathBuf::from(b)
    };
    let b = named(suffix.to_string());
    if b.exists() {
        if std::fs::read(&b)? == original.as_bytes() {
            return Ok(b);
        }
        let old = (1..)
            .map(|n| named(format!("{suffix}.{n}")))
            .find(|p| !p.exists())
            .expect("a free number");
        std::fs::rename(&b, old)?;
    }
    atomic_write(&b, original)?;
    Ok(b)
}

/// Migrate or refresh one `.sysmld` file. Version 1 becomes version 2 and the original is kept
/// as `<file>.v1.bak` (an older backup with another text is kept under a number). Version 2 is rewritten only
/// when refreshing changes it. With `write` false nothing touches the disk.
pub fn migrate_file(path: &Path, dir: &dyn Directory, write_files: bool) -> FileOutcome {
    let fail = |from_version: u32, error: String| FileOutcome {
        status: FileStatus::Error,
        from_version,
        report: Report::default(),
        text: None,
        backup: None,
        error: Some(error),
    };
    let original = match std::fs::read_to_string(path) {
        Ok(t) => t,
        Err(e) => return fail(0, format!("{}: {e}", path.display())),
    };
    let (from_version, new_diagram, report) = match read(&original) {
        Err(e) => return fail(0, format!("{}: {e}", path.display())),
        Ok(Versioned::V1(v1)) => {
            let (d, r) = upgrade(&v1, dir);
            (1, d, r)
        }
        Ok(Versioned::V2(mut d)) => {
            let r = refresh(&mut d, dir);
            (2, d, r)
        }
    };
    let text = write(&new_diagram);
    let changed = text != original;
    let mut backup = None;
    if changed && write_files {
        if from_version == 1 {
            match keep_backup(path, ".v1.bak", &original) {
                Ok(b) => backup = Some(b),
                Err(e) => {
                    return fail(
                        from_version,
                        format!("{}: no backup written: {e}", path.display()),
                    )
                }
            }
        }
        if let Err(e) = atomic_write(path, &text) {
            return fail(from_version, format!("{}: {e}", path.display()));
        }
    }
    let status = if !report.unresolved.is_empty() {
        FileStatus::Unresolved
    } else if changed {
        FileStatus::Migrated
    } else {
        FileStatus::Unchanged
    };
    FileOutcome {
        status,
        from_version,
        report,
        text: Some(text),
        backup,
        error: None,
    }
}
