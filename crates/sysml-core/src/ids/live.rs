//! The live ID table of a running server (D126): the sidecar state plus the ID of every element
//! of every indexed file. A revision reconciles only the files it changed, against the previous
//! sidecar entries of those files, so a rename keeps its ID, and an element removed from one file
//! and added to another in the same batch keeps it (move, by content hash).

use super::reconcile::{reconcile_live, FileInput};
use super::sidecar::{Sidecar, Tombstone, TOMBSTONE_TTL_SECS};
use crate::model::ElementTree;
use std::collections::{BTreeMap, HashMap, HashSet};

/// How long a removed element stays a pending tombstone: an element added in a later revision
/// within the window can still match it (a cross-file move whose two writes land in two revisions).
/// It is measured when the server handles the change, so it must also cover file events that come
/// late on a busy machine and a user who saves the second file some seconds after the first.
pub const PENDING_WINDOW_SECS: u64 = 10;
/// How long a removed element can still be matched as a rename (same owner and content, another
/// name). Shorter than the window: later, a look-alike added under the same owner is a new element.
pub const RENAME_WINDOW_SECS: u64 = 2;
/// Bound on pending tombstones; beyond it the oldest are committed at once.
pub const MAX_PENDING: usize = 10_000;

/// One changed file.
pub struct Input<'a> {
    /// The key the workspace knows the file by.
    pub key: &'a str,
    /// Workspace-relative path stored in the sidecar.
    pub rel: &'a str,
    pub tree: &'a ElementTree,
    pub source: &'a str,
}

#[derive(Default)]
pub struct IdTable {
    sidecar: Sidecar,
    /// Element index to ID, per file key.
    by_file: HashMap<String, Vec<String>>,
    by_id: HashMap<String, (String, usize)>,
    /// Hash of the text each file was last reconciled at.
    stamp: HashMap<String, u64>,
    /// IDs of the sidecar entries per stored file path.
    rel_ids: HashMap<String, Vec<String>>,
    /// Removed elements not yet committed as tombstones; match candidates for later adds.
    pending: BTreeMap<String, Tombstone>,
    dirty: bool,
}

fn text_hash(s: &str) -> u64 {
    super::hash64(&[s.as_bytes()], 0xcbf2_9ce4_8422_2325)
}

pub fn now_secs() -> u64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map_or(0, |d| d.as_secs())
}

impl IdTable {
    /// A table that starts from the previous sidecar (nothing is reconciled yet).
    pub fn new(prev: Sidecar) -> IdTable {
        let mut rel_ids: HashMap<String, Vec<String>> = HashMap::new();
        for (id, e) in &prev.elements {
            rel_ids.entry(e.file.clone()).or_default().push(id.clone());
        }
        IdTable {
            sidecar: prev,
            rel_ids,
            ..Default::default()
        }
    }

    pub fn sidecar(&self) -> &Sidecar {
        &self.sidecar
    }

    /// Continue from `next`, the sidecar a transaction of several operations ended with, so the
    /// IDs it minted (and the diagrams it wrote with them) survive the reload of the files it
    /// changed. Elements of `next` that match by owner, kind and name keep their IDs when those
    /// files are reconciled. The live per-file state is kept; the next save writes the table.
    pub fn adopt(&mut self, next: Sidecar) {
        let mut rel_ids: HashMap<String, Vec<String>> = HashMap::new();
        for (id, e) in &next.elements {
            rel_ids.entry(e.file.clone()).or_default().push(id.clone());
        }
        self.sidecar = next;
        self.rel_ids = rel_ids;
        self.dirty = true;
    }

    /// Take over entries whose IDs this table does not have (of files it does not work on), so a
    /// save does not remove them from the file.
    pub fn keep(&mut self, more: Sidecar) {
        let known = |t: &IdTable, id: &str| {
            t.sidecar.elements.contains_key(id)
                || t.sidecar.tombstones.contains_key(id)
                || t.pending.contains_key(id)
        };
        for (id, e) in more.elements {
            if !known(self, &id) {
                let ids = self.rel_ids.entry(e.file.clone()).or_default();
                ids.push(id.clone());
                self.sidecar.elements.insert(id, e);
            }
        }
        for (id, t) in more.tombstones {
            if !known(self, &id) {
                self.sidecar.tombstones.insert(id, t);
            }
        }
    }

    /// A table that starts from what this one would write (nothing is reconciled yet), for IDs that
    /// could not be saved.
    pub fn unsaved(&self) -> IdTable {
        let mut sc = self.sidecar.clone();
        for (id, t) in &self.pending {
            sc.elements.insert(id.clone(), t.entry.clone());
        }
        IdTable {
            dirty: true,
            ..IdTable::new(sc)
        }
    }

    /// Whether removed elements are still waiting out their window.
    pub fn has_pending(&self) -> bool {
        !self.pending.is_empty()
    }

    /// Commit pending tombstones older than the window (all of them with `all`).
    pub fn flush_pending(&mut self, now: u64, all: bool) {
        let expired: Vec<String> = self
            .pending
            .iter()
            .filter(|(_, t)| all || now.saturating_sub(t.deleted_at) >= PENDING_WINDOW_SECS)
            .map(|(id, _)| id.clone())
            .collect();
        for id in expired {
            if let Some(t) = self.pending.remove(&id) {
                self.sidecar.tombstones.insert(id, t);
                self.dirty = true;
            }
        }
    }

    /// Whether the sidecar changed since it was last saved.
    pub fn is_dirty(&self) -> bool {
        self.dirty
    }

    /// Sidecar files that are not in `present` (deleted while the server was not running).
    pub fn stale_files(&self, present: &HashSet<String>) -> Vec<String> {
        self.rel_ids
            .keys()
            .filter(|f| !present.contains(*f))
            .cloned()
            .collect()
    }

    /// The ID of element `el` of file `key`.
    pub fn id_of(&self, key: &str, el: usize) -> Option<&str> {
        self.by_file.get(key)?.get(el).map(String::as_str)
    }

    /// The file key and element index an ID names.
    pub fn locate(&self, id: &str) -> Option<(&str, usize)> {
        self.by_id.get(id).map(|(k, e)| (k.as_str(), *e))
    }

    /// Reconcile `files` (those whose text changed since their last reconcile) and forget the
    /// `removed` ones: `(key, rel)` of files that are gone, plus `stale` sidecar paths. The
    /// previous entries of exactly these files are the match candidates, so one revision costs
    /// the size of the files it touched.
    pub fn update(
        &mut self,
        files: &[Input],
        removed: &[(String, String)],
        stale: &[String],
        now: u64,
    ) -> Result<(), String> {
        let todo: Vec<&Input> = files
            .iter()
            .filter(|f| {
                self.stamp.get(f.key) != Some(&text_hash(f.source))
                    || !self.by_file.contains_key(f.key)
            })
            .collect();
        self.flush_pending(now, false);
        if todo.is_empty() && removed.is_empty() && stale.is_empty() {
            return Ok(());
        }
        let mut rels: HashSet<&str> = todo.iter().map(|f| f.rel).collect();
        rels.extend(removed.iter().map(|r| r.1.as_str()));
        rels.extend(stale.iter().map(String::as_str));
        let mut prev = Sidecar::default();
        for rel in &rels {
            for id in self.rel_ids.get(*rel).into_iter().flatten() {
                if let Some(e) = self.sidecar.elements.get(id) {
                    prev.elements.insert(id.clone(), e.clone());
                }
            }
        }
        // Pending tombstones are match candidates too (a move split over two revisions).
        let mut no_rename: HashSet<String> = HashSet::new();
        for (id, t) in &self.pending {
            prev.elements.insert(id.clone(), t.entry.clone());
            if now.saturating_sub(t.deleted_at) > RENAME_WINDOW_SECS {
                no_rename.insert(id.clone());
            }
        }
        let inputs: Vec<FileInput> = todo
            .iter()
            .map(|f| FileInput {
                file: f.rel,
                tree: f.tree,
                source: f.source,
            })
            .collect();
        let r = reconcile_live(&prev, &inputs, now, &no_rename)?;
        for rel in &rels {
            for id in self.rel_ids.remove(*rel).into_iter().flatten() {
                self.sidecar.elements.remove(&id);
            }
        }
        for (id, e) in r.sidecar.elements {
            self.sidecar.tombstones.remove(&id);
            self.rel_ids
                .entry(e.file.clone())
                .or_default()
                .push(id.clone());
            self.sidecar.elements.insert(id, e);
        }
        let old_pending = std::mem::take(&mut self.pending);
        for (id, mut t) in r.sidecar.tombstones {
            if let Some(p) = old_pending.get(&id) {
                t.deleted_at = p.deleted_at;
            }
            self.pending.insert(id, t);
        }
        self.flush_pending(now, false);
        while self.pending.len() > MAX_PENDING {
            let oldest = self
                .pending
                .iter()
                .min_by_key(|(_, t)| t.deleted_at)
                .map(|(id, _)| id.clone());
            let Some(id) = oldest else { break };
            if let Some(t) = self.pending.remove(&id) {
                self.sidecar.tombstones.insert(id, t);
            }
        }
        self.sidecar
            .tombstones
            .retain(|_, t| now.saturating_sub(t.deleted_at) < TOMBSTONE_TTL_SECS);
        for (key, _) in removed {
            self.drop_file(key);
            self.stamp.remove(key);
        }
        // Drop every old mapping first: an ID that moved between two of these files must not be
        // removed by the file it left after the file it entered has registered it.
        for f in &todo {
            self.drop_file(f.key);
        }
        for (f, ids) in todo.iter().zip(r.ids) {
            for (el, id) in ids.iter().enumerate() {
                self.by_id.insert(id.clone(), (f.key.to_string(), el));
            }
            self.by_file.insert(f.key.to_string(), ids);
            self.stamp.insert(f.key.to_string(), text_hash(f.source));
        }
        self.dirty = true;
        Ok(())
    }

    fn drop_file(&mut self, key: &str) {
        if let Some(old) = self.by_file.remove(key) {
            for id in old {
                self.by_id.remove(&id);
            }
        }
    }

    /// Write the sidecar atomically when it changed. Expired pending tombstones are committed
    /// first (`all`: every one, at shutdown); the ones still in their window are written as live
    /// entries of the file they left, never as final tombstones, so a restart inside the window
    /// reconciles them again.
    pub fn save(&mut self, path: &std::path::Path, now: u64, all: bool) -> std::io::Result<()> {
        self.flush_pending(now, all);
        if !self.dirty {
            return Ok(());
        }
        if self.pending.is_empty() {
            self.sidecar.save(path)?;
        } else {
            let mut sc = self.sidecar.clone();
            for (id, t) in &self.pending {
                sc.elements.insert(id.clone(), t.entry.clone());
            }
            sc.save(path)?;
        }
        self.dirty = false;
        Ok(())
    }
}
