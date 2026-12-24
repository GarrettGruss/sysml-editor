//! `.sysml/ids.json`: ID -> `{file, path, kind, ordinal}`, committed to git. The content hashes
//! (used only to keep an ID across a rename or move made while no server ran) live in the local,
//! git-ignored `.sysml/ids.local.json`; see [`Sidecar::local_text`]. Each entry still carries
//! `"contentHash": ""`, a constant, because `sysml` 0.14.0 rejects an entry without the field (it
//! does not look at `version`); with it an older `sysml` reads the file and matches by name.
//!
//! Layout is fixed for clean diffs and merges: one element per line, trailing newline, the elements
//! by file and then as they stand in it. New elements thus get their lines together and where the
//! text got them, so two branches conflict here only where their model text does or nearly does;
//! sorted by ID, 20 added elements were 40 scattered lines that met those of the other branch.
//! The order means nothing to a reader (0.14.0 sorts by ID). A deleted element keeps its line, with
//! `deletedAt` (to the day), in the same block; `tombstones` stays empty (still read when not).
//! `path` is the owner-ID chain followed by the element name (`["e_a", "e_b", "name"]`).

use serde_json::{json, Value};
use std::collections::{BTreeMap, HashMap};
use std::path::Path;

/// Tombstones are kept this many seconds (30 days).
pub const TOMBSTONE_TTL_SECS: u64 = 30 * 24 * 3600;

/// Where an element stands in its file, to order the lines of `ids.json`: its index in the element
/// tree, or its line in the ID file it was read from. No part of an entry's identity: all are equal.
#[derive(Debug, Clone, Copy, Default)]
pub struct Place(pub u32);

impl PartialEq for Place {
    fn eq(&self, _: &Place) -> bool {
        true
    }
}
impl Eq for Place {}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Entry {
    pub file: String,
    /// Owner-ID chain, then the element name (empty string for unnamed elements).
    pub path: Vec<String>,
    pub kind: String,
    /// Index among siblings with the same kind and name (tie-breaker for duplicates).
    pub ordinal: u32,
    /// Hash of the element's text. Empty when unknown (never in `ids.json`; see the local file).
    pub content_hash: String,
    pub place: Place,
}

impl Entry {
    /// What the local hash file records next to a hash: the identity of the entry the hash was
    /// taken for. A hash is used only for an entry with the same fingerprint.
    fn fingerprint(&self, id: &str) -> String {
        let path = self.path.join("\0");
        let ord = self.ordinal.to_string();
        let h = super::hash64(
            &[
                id.as_bytes(),
                &[0],
                self.file.as_bytes(),
                &[0],
                path.as_bytes(),
                &[0],
                self.kind.as_bytes(),
                &[0],
                ord.as_bytes(),
            ],
            0xcbf2_9ce4_8422_2325,
        );
        format!("{h:016x}")
    }

    pub fn name(&self) -> &str {
        self.path.last().map(String::as_str).unwrap_or("")
    }

    pub fn owner(&self) -> Option<&str> {
        let n = self.path.len();
        if n >= 2 {
            Some(&self.path[n - 2])
        } else {
            None
        }
    }

    fn to_value(&self) -> Value {
        json!({"file": self.file, "path": self.path, "kind": self.kind,
               "ordinal": self.ordinal, "contentHash": ""})
    }

    fn from_value(v: &Value, place: u32) -> Option<Entry> {
        Some(Entry {
            file: v.get("file")?.as_str()?.to_string(),
            path: v
                .get("path")?
                .as_array()?
                .iter()
                .map(|s| s.as_str().map(String::from))
                .collect::<Option<_>>()?,
            kind: v.get("kind")?.as_str()?.to_string(),
            ordinal: u32::try_from(v.get("ordinal")?.as_u64()?).ok()?,
            // Files written before 0.15.0 hold the hash; it is used once and not written again.
            content_hash: v
                .get("contentHash")
                .and_then(Value::as_str)
                .unwrap_or("")
                .to_string(),
            place: Place(place),
        })
    }
}

/// A deleted element, kept so a diagram node pointing at it shows as unresolved instead of dangling.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Tombstone {
    pub entry: Entry,
    /// Seconds since the Unix epoch when the element was found missing.
    pub deleted_at: u64,
}

#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct Sidecar {
    pub elements: BTreeMap<String, Entry>,
    pub tombstones: BTreeMap<String, Tombstone>,
}

impl Sidecar {
    /// Default location relative to the workspace root.
    pub fn path_for(root: &Path) -> std::path::PathBuf {
        root.join(".sysml").join("ids.json")
    }

    /// Deterministic text: one element per line in the order of the model text, trailing newline.
    pub fn to_text(&self) -> String {
        let mut out = String::from("{\n  \"version\": 1,\n  \"elements\": {");
        // A deleted element keeps its line where it stood, with `deletedAt` added (to the day), so
        // two branches that delete different elements change different lines instead of both
        // adding to one `tombstones` block (#1055).
        let mut rows: Vec<(&String, &Entry, Option<u64>)> = self
            .elements
            .iter()
            .map(|(id, e)| (id, e, None))
            .chain(
                self.tombstones
                    .iter()
                    .map(|(id, t)| (id, &t.entry, Some(t.deleted_at))),
            )
            .collect();
        rows.sort_by(|(ia, a, _), (ib, b, _)| {
            (&a.file, a.place.0, ia).cmp(&(&b.file, b.place.0, ib))
        });
        let lines: Vec<String> = rows
            .into_iter()
            .map(|(id, e, deleted)| {
                let mut v = e.to_value();
                if let Some(at) = deleted {
                    v["deletedAt"] = json!(at - at % 86400);
                }
                format!("    {}: {}", json!(id), v)
            })
            .collect();
        push_block(&mut out, &lines);
        // Always empty: 0.14.0 reads the file with this block, and a file of 0.15.0 before this
        // change may still hold tombstones in it (read as before).
        out.push_str(",\n  \"tombstones\": {}\n}\n");
        out
    }

    pub fn from_text(text: &str) -> Result<Sidecar, String> {
        let v: Value = serde_json::from_str(text).map_err(|e| format!("ids.json: {e}"))?;
        // `Value` does not keep the order of the lines.
        let lines: HashMap<&str, u32> = (0..)
            .zip(text.lines())
            .filter_map(|(n, l)| Some((l.trim_start().strip_prefix('"')?.split_once('"')?.0, n)))
            .collect();
        let place = |id: &String| lines.get(id.as_str()).copied().unwrap_or(0);
        let mut sc = Sidecar::default();
        if let Some(m) = v.get("elements").and_then(Value::as_object) {
            for (id, v) in m {
                let e = Entry::from_value(v, place(id))
                    .ok_or_else(|| format!("ids.json: bad element {id}"))?;
                match v.get("deletedAt").and_then(Value::as_u64) {
                    Some(deleted_at) => {
                        sc.tombstones.insert(
                            id.clone(),
                            Tombstone {
                                entry: e,
                                deleted_at,
                            },
                        );
                    }
                    None => {
                        sc.elements.insert(id.clone(), e);
                    }
                }
            }
        }
        if let Some(m) = v.get("tombstones").and_then(Value::as_object) {
            for (id, e) in m {
                let entry = Entry::from_value(e, place(id))
                    .ok_or_else(|| format!("ids.json: bad tombstone {id}"))?;
                let deleted_at = e
                    .get("deletedAt")
                    .and_then(Value::as_u64)
                    .unwrap_or_else(now_secs);
                sc.tombstones
                    .insert(id.clone(), Tombstone { entry, deleted_at });
            }
        }
        Ok(sc)
    }

    /// Load the sidecar. A missing file gives an empty sidecar (IDs are re-minted, D126).
    /// A corrupt file or one with git conflict markers is salvaged line by line (see
    /// [`Sidecar::salvage`]); the problems come back as warnings and the load never fails for them.
    /// `root` is the workspace root, used to prefer entries whose file still exists.
    pub fn load(path: &Path, root: &Path) -> Result<(Sidecar, Vec<String>), String> {
        let text = match std::fs::read_to_string(path) {
            Ok(t) => t,
            Err(e) if e.kind() == std::io::ErrorKind::NotFound => {
                return Ok((Sidecar::default(), vec![]))
            }
            Err(e) => return Err(format!("{}: {e}", path.display())),
        };
        if let Ok(mut sc) = Sidecar::from_text(&text) {
            sc.apply_local(path);
            return Ok((sc, vec![]));
        }
        let (mut sc, mut warnings) = Sidecar::salvage(&text, &|f| root.join(f).exists());
        sc.apply_local(path);
        warnings.insert(
            0,
            format!(
                "{}: unreadable or in conflict, salvaged {} entries",
                path.display(),
                sc.elements.len() + sc.tombstones.len()
            ),
        );
        Ok((sc, warnings))
    }

    /// Recover every parseable entry line, ignoring conflict markers (union of both sides).
    /// A duplicate ID keeps the entry whose file exists; otherwise the first seen.
    pub fn salvage(text: &str, file_exists: &dyn Fn(&str) -> bool) -> (Sidecar, Vec<String>) {
        let mut sc = Sidecar::default();
        let mut warnings = Vec::new();
        for (n, line) in text.lines().enumerate() {
            let t = line.trim().trim_end_matches(',');
            if !t.starts_with("\"e_") && !t.starts_with("\"lib_") {
                continue;
            }
            let Ok(Value::Object(m)) = serde_json::from_str::<Value>(&format!("{{{t}}}")) else {
                warnings.push(format!(
                    "ids.json line {}: skipped unparseable entry",
                    n + 1
                ));
                continue;
            };
            for (id, v) in m {
                let Some(entry) = Entry::from_value(&v, n as u32) else {
                    warnings.push(format!("ids.json line {}: skipped bad entry {id}", n + 1));
                    continue;
                };
                match v.get("deletedAt").and_then(Value::as_u64) {
                    Some(deleted_at) => {
                        sc.tombstones
                            .entry(id)
                            .or_insert(Tombstone { entry, deleted_at });
                    }
                    None => match sc.elements.get(&id) {
                        Some(old) if file_exists(&old.file) || !file_exists(&entry.file) => {}
                        _ => {
                            sc.elements.insert(id, entry);
                        }
                    },
                }
            }
        }
        let ids: Vec<String> = sc.elements.keys().cloned().collect();
        for id in ids {
            sc.tombstones.remove(&id);
        }
        (sc, warnings)
    }

    /// Save atomically: write a unique temp file in the same directory, fsync it, then rename
    /// over the target (retrying a few times on Windows sharing violations).
    /// Nothing is written for a file whose text is already on disk, so a text edit that changes
    /// only hashes touches the local file alone. The local hash file is best effort.
    pub fn save(&self, path: &Path) -> std::io::Result<()> {
        let text = self.to_text();
        if std::fs::read_to_string(path).map_or(true, |t| t != text) {
            write_atomic(path, text.as_bytes())?;
        }
        if let Some(local) = self.local_text() {
            if let Some(dir) = path.parent() {
                super::ignore::ensure_ignored(dir, LOCAL_FILE);
            }
            let lp = local_path(path);
            if std::fs::read_to_string(&lp).map_or(true, |t| t != local) {
                let _ = write_atomic(&lp, local.as_bytes());
            }
        }
        Ok(())
    }

    /// Text of the local hash file: `{"version": 1, "hashes": {ID: [fingerprint, hash]}}`, for
    /// elements and tombstones with a known hash. `None` when there is none.
    pub fn local_text(&self) -> Option<String> {
        let mut m: BTreeMap<&String, String> = BTreeMap::new();
        let all = self
            .tombstones
            .iter()
            .map(|(id, t)| (id, &t.entry))
            .chain(self.elements.iter());
        for (id, e) in all.filter(|(_, e)| !e.content_hash.is_empty()) {
            let line = format!(
                "    \"{id}\": [\"{}\",\"{}\"]",
                e.fingerprint(id),
                e.content_hash
            );
            m.insert(id, line);
        }
        if m.is_empty() {
            return None;
        }
        let lines: Vec<String> = m.into_values().collect();
        Some(format!(
            "{{\n  \"version\": 1,\n  \"hashes\": {{\n{}\n  }}\n}}\n",
            lines.join(",\n")
        ))
    }

    /// Fill in the hashes of entries that have none from the local file next to `ids_path`. A
    /// hash is taken only for an entry whose fingerprint (ID, file, path, kind, ordinal) is the
    /// one it was recorded for; for any other state of the ID file it is ignored. A missing,
    /// old or damaged local file changes nothing.
    pub fn apply_local(&mut self, ids_path: &Path) {
        let Ok(text) = std::fs::read_to_string(local_path(ids_path)) else {
            return;
        };
        // Read line by line, which is much faster than as JSON: "ID": ["fingerprint","hash"].
        let mut lines = text.lines();
        if lines.nth(1).map(str::trim) != Some("\"version\": 1,") {
            return;
        }
        let known: HashMap<&str, (&str, &str)> = lines
            .filter_map(|l| {
                let mut parts = l.trim_start().strip_prefix('"')?.split('"');
                let (id, _, print, _, hash) = (
                    parts.next()?,
                    parts.next()?,
                    parts.next()?,
                    parts.next()?,
                    parts.next()?,
                );
                parts.next()?;
                Some((id, (print, hash)))
            })
            .collect();
        let fill = |id: &String, e: &mut Entry| {
            if !e.content_hash.is_empty() {
                return;
            }
            if let Some((print, hash)) = known.get(id.as_str()) {
                if *print == e.fingerprint(id) {
                    e.content_hash = hash.to_string();
                }
            }
        };
        for (id, e) in self.elements.iter_mut() {
            fill(id, e);
        }
        for (id, t) in self.tombstones.iter_mut() {
            fill(id, &mut t.entry);
        }
    }
}

const LOCAL_FILE: &str = "ids.local.json";

/// The local hash file next to `ids.json`.
pub fn local_path(ids_path: &Path) -> std::path::PathBuf {
    ids_path.with_file_name(LOCAL_FILE)
}

/// See [`Sidecar::save`]. No temp file is left behind when it fails.
pub(super) fn write_atomic(path: &Path, bytes: &[u8]) -> std::io::Result<()> {
    use std::io::Write;
    let dir = path.parent().unwrap_or(Path::new("."));
    std::fs::create_dir_all(dir)?;
    let mut r = [0u8; 4];
    let _ = getrandom::fill(&mut r);
    let tmp = dir.join(format!(
        ".ids.{}.{:08x}.tmp",
        std::process::id(),
        u32::from_le_bytes(r)
    ));
    let write = || {
        let mut f = std::fs::File::create(&tmp)?;
        f.write_all(bytes)?;
        f.sync_all()
    };
    if let Err(e) = write() {
        let _ = std::fs::remove_file(&tmp);
        return Err(e);
    }
    let mut last = None;
    for attempt in 0..5u64 {
        match std::fs::rename(&tmp, path) {
            Ok(()) => return Ok(()),
            Err(e) => {
                last = Some(e);
                if !cfg!(windows) {
                    break;
                }
                std::thread::sleep(std::time::Duration::from_millis(20 * (attempt + 1)));
            }
        }
    }
    let _ = std::fs::remove_file(&tmp);
    Err(last.unwrap())
}

fn now_secs() -> u64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0)
}

fn push_block(out: &mut String, lines: &[String]) {
    if lines.is_empty() {
        out.push('}');
    } else {
        out.push('\n');
        out.push_str(&lines.join(",\n"));
        out.push_str("\n  }");
    }
}
