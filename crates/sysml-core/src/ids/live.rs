//! The live ID table of a running server (D126): the sidecar state plus the ID of every element
//! of every indexed file. A revision reconciles only the files it changed, against the previous
//! sidecar entries of those files, so a rename keeps its ID, and an element removed from one file
//! and added to another in the same batch keeps it (move, by content hash).

use super::reconcile::{reconcile, reconcile_live, Ambiguity, FileInput, Reconciled};
use super::sidecar::{Entry, Sidecar, Tombstone, TOMBSTONE_TTL_SECS};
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
    /// The file has syntax errors, so `tree` may lack elements the text still has. None of its
    /// IDs is given up for that.
    pub broken: bool,
}

/// A file with syntax errors: its text, and the words in it.
struct Broken {
    text: String,
    words: HashSet<String>,
}

fn is_word(c: char) -> bool {
    c.is_alphanumeric() || c == '_'
}

impl Broken {
    fn new(text: &str) -> Broken {
        let mut words: HashSet<String> = text
            .split(|c| !is_word(c))
            .filter(|w| !w.is_empty())
            .map(String::from)
            .collect();
        // Quoted names ('fuel tank') stand between two quotes, on one line.
        for line in text.lines() {
            words.extend(line.split('\'').map(String::from));
        }
        words.remove("");
        Broken {
            text: text.to_string(),
            words,
        }
    }

    /// Whether the text still declares an element: its name after the last word of its kind,
    /// also with a short name (`<s>`) between them.
    fn declares(&self, e: &Entry) -> bool {
        let name = e.name().trim_matches('\'');
        if name.is_empty() || !self.words.contains(name) {
            return false;
        }
        let kind = e.kind.rsplit(' ').next().unwrap_or("");
        self.text.match_indices(name).any(|(i, _)| {
            let (before, after) = (&self.text[..i], &self.text[i + name.len()..]);
            if before.ends_with(is_word) || after.starts_with(is_word) {
                return false;
            }
            let mut b = before.trim_end_matches('\'').trim_end();
            if let Some(s) = b.strip_suffix('>') {
                b = s.rfind('<').map_or(b, |j| s[..j].trim_end());
            }
            // The error itself may stand between them.
            b.trim_end_matches(|c| !is_word(c)).ends_with(kind)
        })
    }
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
    /// The files with syntax errors, by stored path.
    broken: HashMap<String, Broken>,
    /// Entries of broken files that their partial trees do not show, and since when.
    held: HashMap<String, u64>,
    /// Entries as they were before their file broke (or before they moved into it); `None` for an
    /// ID minted while it was broken.
    before: HashMap<String, Option<Entry>>,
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

/// Whether one of the owners of `e` is in `ids`.
fn owned_by(e: &Entry, ids: &HashSet<String>) -> bool {
    let owners = e.path.len().saturating_sub(1);
    e.path[..owners].iter().any(|o| ids.contains(o))
}

/// [`reconcile`] of a whole project of which some files have syntax errors (`broken`, by index in
/// `files`). Every element gets an ID, those of a broken file as far as its partial tree goes; in
/// the sidecar the broken files keep their entries as they were and get no new ones, and no
/// element that may have moved into one of them is given up.
pub fn reconcile_broken(
    prev: &Sidecar,
    files: &[FileInput],
    broken: &[bool],
    now: u64,
) -> Result<Reconciled, String> {
    if !broken.contains(&true) {
        return reconcile(prev, files, now);
    }
    let keys: Vec<String> = (0..files.len()).map(|i| i.to_string()).collect();
    let inputs: Vec<Input> = files
        .iter()
        .zip(&keys)
        .zip(broken)
        .map(|((f, key), broken)| Input {
            key,
            rel: f.file,
            tree: f.tree,
            source: f.source,
            broken: *broken,
        })
        .collect();
    let mut t = IdTable::new(prev.clone());
    let stale = t.stale_files(&files.iter().map(|f| f.file.to_string()).collect());
    let ambiguities = t.step(&inputs, &[], &stale, now)?;
    Ok(Reconciled {
        ids: keys
            .iter()
            .map(|k| t.by_file.remove(k).unwrap_or_default())
            .collect(),
        sidecar: t.settled(now),
        ambiguities,
    })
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
    /// One that may have moved into a file with syntax errors waits until that file is repaired.
    pub fn flush_pending(&mut self, now: u64, all: bool) {
        let kept = self.maybe_moved();
        let expired: Vec<String> = self
            .pending
            .iter()
            .filter(|(id, _)| !kept.contains(*id))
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

    /// Pending elements a broken file names, with what they own, and those whose owner is in one.
    fn maybe_moved(&self) -> HashSet<String> {
        if self.broken.is_empty() || self.pending.is_empty() {
            return HashSet::new();
        }
        let mut out: HashSet<String> = self
            .pending
            .iter()
            .filter(|(_, t)| {
                let name = t.entry.name().trim_matches('\'');
                self.broken.values().any(|b| b.words.contains(name))
            })
            .map(|(id, _)| id.clone())
            .collect();
        // An owner can have moved while its file was broken (a renamed file), its members not yet.
        let in_broken = |e: &Entry| {
            let owners = e.path.len().saturating_sub(1);
            e.path[..owners].iter().any(|o| {
                let owner = self.sidecar.elements.get(o);
                owner.is_some_and(|o| self.broken.contains_key(&o.file))
            })
        };
        let owned: Vec<String> = self
            .pending
            .iter()
            .filter(|(_, t)| owned_by(&t.entry, &out) || in_broken(&t.entry))
            .map(|(id, _)| id.clone())
            .collect();
        out.extend(owned);
        out
    }

    /// The sidecar when no further revision follows: removed elements are tombstones, the entries
    /// of files with syntax errors are what they were, and elements that may have moved into such
    /// a file stay live.
    pub fn settled(&mut self, now: u64) -> Sidecar {
        self.flush_pending(now, true);
        let mut sc = self.sidecar.clone();
        for (id, e) in &self.before {
            match e {
                Some(e) => sc.elements.insert(id.clone(), e.clone()),
                None => sc.elements.remove(id),
            };
        }
        for (id, t) in &self.pending {
            sc.elements.insert(id.clone(), t.entry.clone());
        }
        sc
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
        self.step(files, removed, stale, now).map(|_| ())
    }

    fn step(
        &mut self,
        files: &[Input],
        removed: &[(String, String)],
        stale: &[String],
        now: u64,
    ) -> Result<Vec<Ambiguity>, String> {
        let todo: Vec<&Input> = files
            .iter()
            .filter(|f| {
                self.stamp.get(f.key) != Some(&text_hash(f.source))
                    || !self.by_file.contains_key(f.key)
            })
            .collect();
        self.flush_pending(now, false);
        if todo.is_empty() && removed.is_empty() && stale.is_empty() {
            return Ok(Vec::new());
        }
        let mut rels: HashSet<&str> = todo.iter().map(|f| f.rel).collect();
        rels.extend(removed.iter().map(|r| r.1.as_str()));
        rels.extend(stale.iter().map(String::as_str));
        for rel in &rels {
            self.broken.remove(*rel);
        }
        for f in todo.iter().filter(|f| f.broken) {
            self.broken.insert(f.rel.to_string(), Broken::new(f.source));
        }
        // Not match candidates: elements a broken file declares but its partial tree lacks. An
        // equal element elsewhere is a copy.
        let hidden = self.hidden(&todo, &rels);
        let mut prev = Sidecar::default();
        let of_rels = rels.iter().filter_map(|r| self.rel_ids.get(*r)).flatten();
        // What a broken file (unchanged now) no longer declares can turn up in another file.
        for id in of_rels.chain(self.held.keys()) {
            if let Some(e) = self.sidecar.elements.get(id) {
                if !hidden.contains(id) {
                    prev.elements.insert(id.clone(), e.clone());
                }
            }
        }
        // Pending tombstones are match candidates too (a move split over two revisions).
        let mut no_rename: HashSet<String> = self
            .held
            .iter()
            .filter(|(_, since)| now.saturating_sub(**since) > RENAME_WINDOW_SECS)
            .map(|(id, _)| id.clone())
            .collect();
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
                if hidden.contains(&id) {
                    self.held.entry(id.clone()).or_insert(now);
                    self.rel_ids.entry(rel.to_string()).or_default().push(id);
                } else {
                    self.sidecar.elements.remove(&id);
                }
            }
        }
        for (id, e) in r.sidecar.elements {
            self.sidecar.tombstones.remove(&id);
            if self.held.remove(&id).is_some() {
                self.leave_file(&id);
            }
            if self.broken.contains_key(&e.file) {
                self.before
                    .entry(id.clone())
                    .or_insert_with(|| prev.elements.get(&id).cloned());
            } else {
                self.before.remove(&id);
            }
            self.rel_ids
                .entry(e.file.clone())
                .or_default()
                .push(id.clone());
            self.sidecar.elements.insert(id, e);
        }
        let old_pending = std::mem::take(&mut self.pending);
        for (id, mut t) in r.sidecar.tombstones {
            // An element a broken file had: it stays until the file is repaired, unless it was
            // new since it broke.
            let was = self.before.get(&id);
            if self.broken.contains_key(&t.entry.file) && !matches!(was, Some(None)) {
                let touched = rels.contains(t.entry.file.as_str());
                if touched || !self.held.contains_key(&id) {
                    self.rel_ids
                        .entry(t.entry.file.clone())
                        .or_default()
                        .push(id.clone());
                }
                self.held.entry(id.clone()).or_insert(now);
                self.sidecar.elements.insert(id, t.entry);
                continue;
            }
            self.before.remove(&id);
            if self.held.remove(&id).is_some() {
                self.leave_file(&id);
            }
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
        Ok(r.ambiguities)
    }

    /// Entries of the broken files among `todo`, and of the unchanged ones, that the text still
    /// declares and the partial tree does not show, with what they own.
    fn hidden(&self, todo: &[&Input], rels: &HashSet<&str>) -> HashSet<String> {
        let mut out = HashSet::new();
        if self.broken.is_empty() {
            return out;
        }
        let mut ids: Vec<&String> = Vec::new();
        for f in todo.iter().filter(|f| f.broken) {
            let seen: HashSet<(&str, &str)> = f
                .tree
                .elements
                .iter()
                .map(|e| (e.kind.as_str(), e.name.as_deref().unwrap_or("")))
                .collect();
            for id in self.rel_ids.get(f.rel).into_iter().flatten() {
                let Some(e) = self.sidecar.elements.get(id) else {
                    continue;
                };
                ids.push(id);
                if !seen.contains(&(e.kind.as_str(), e.name())) && self.broken[f.rel].declares(e) {
                    out.insert(id.clone());
                }
            }
        }
        for id in self.held.keys() {
            let Some(e) = self.sidecar.elements.get(id) else {
                continue;
            };
            if rels.contains(e.file.as_str()) {
                continue;
            }
            ids.push(id);
            if self.broken.get(&e.file).is_some_and(|b| b.declares(e)) {
                out.insert(id.clone());
            }
        }
        let owned: Vec<String> = ids
            .into_iter()
            .filter(|id| owned_by(&self.sidecar.elements[*id], &out))
            .cloned()
            .collect();
        out.extend(owned);
        out
    }

    /// Take `id` off the list of the file its entry names.
    fn leave_file(&mut self, id: &str) {
        let file = self.sidecar.elements.get(id).map(|e| e.file.as_str());
        if let Some(ids) = file.and_then(|f| self.rel_ids.get_mut(f)) {
            ids.retain(|i| i != id);
        }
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
