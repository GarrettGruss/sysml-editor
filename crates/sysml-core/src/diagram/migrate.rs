//! Version 1 to 2 migration and the D126 recovery of stale references.

use super::{read, write, Diagram, Edge, ElementRef, Locator, Node, V1Diagram, Versioned};
use crate::ids::{reconcile, Ambiguity, FileInput, Sidecar};
use crate::model::ElementTree;
use crate::parser::parse;
use std::collections::HashMap;
use std::path::{Path, PathBuf};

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

fn norm_end(s: &str) -> String {
    s.split_whitespace().collect()
}

fn ends_key(ends: &[String]) -> String {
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

fn canonical_kind(kind: &str) -> &str {
    if kind == "allocate" {
        "allocation"
    } else {
        kind
    }
}

type StmtKey = (String, String, String);

/// A [`Directory`] over parsed documents and the IDs the reconciler assigned to them.
#[derive(Debug, Default)]
pub struct WorkspaceDirectory {
    by_qn: HashMap<String, String>,
    described: HashMap<String, Described>,
    statements: HashMap<StmtKey, Vec<String>>,
    loose: HashMap<StmtKey, Vec<String>>,
}

impl WorkspaceDirectory {
    /// `ids[file][element]` is the stable ID of element `element` of `trees[file]`.
    pub fn new(trees: &[&ElementTree], ids: &[Vec<String>]) -> WorkspaceDirectory {
        let mut d = WorkspaceDirectory::default();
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
                let key = (owner.clone(), e.kind.clone(), ends_key(&e.ends));
                let twins = d.statements.entry(key).or_default();
                let index = twins.len() as u32;
                twins.push(id.clone());
                d.loose
                    .entry((owner.clone(), e.kind.clone(), loose_key(&e.ends)))
                    .or_default()
                    .push(id.clone());
                d.described.insert(
                    id.clone(),
                    Described {
                        qualified_name: None,
                        locator: Some(Locator {
                            owner,
                            kind: e.kind.clone(),
                            ends: e.ends.clone(),
                            index: Some(index),
                        }),
                    },
                );
            }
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

impl Directory for WorkspaceDirectory {
    fn id_for_qualified_name(&self, qn: &str) -> Option<String> {
        self.by_qn.get(qn).cloned()
    }

    fn id_for_locator(&self, l: &Locator) -> Option<String> {
        let kind = canonical_kind(&l.kind).to_string();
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
        self.described.get(id).cloned()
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
                extra: n.extra.clone(),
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
                extra: e.extra.clone(),
            })
            .collect(),
        style: v1.style.clone(),
        extra: v1.extra.clone(),
    };
    let rep = refresh(&mut d, dir);
    (d, rep)
}

/// A workspace loaded for migration: parsed documents and reconciled IDs.
pub struct Loaded {
    pub files: Vec<String>,
    pub trees: Vec<ElementTree>,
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
            ids: r.ids,
            sidecar: r.sidecar,
            ambiguities: r.ambiguities,
            warnings,
            had_sidecar,
        })
    }

    pub fn directory(&self) -> WorkspaceDirectory {
        let trees: Vec<&ElementTree> = self.trees.iter().collect();
        WorkspaceDirectory::new(&trees, &self.ids)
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
    std::fs::write(&tmp, text)?;
    std::fs::rename(&tmp, path)
}

/// Migrate or refresh one `.sysmld` file. Version 1 becomes version 2 and the original is kept
/// as `<file>.v1.bak` (an existing backup is never overwritten). Version 2 is rewritten only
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
            let mut b = path.as_os_str().to_owned();
            b.push(".v1.bak");
            let b = PathBuf::from(b);
            if !b.exists() {
                if let Err(e) = std::fs::write(&b, &original) {
                    return fail(from_version, format!("{}: {e}", b.display()));
                }
            }
            backup = Some(b);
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
