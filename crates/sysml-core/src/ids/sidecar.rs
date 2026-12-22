//! `.sysml/ids.json`: ID -> `{file, path, kind, ordinal, contentHash}`, committed to git.
//!
//! Layout is fixed for clean diffs and merges: keys sorted, one element per line, trailing newline.
//! `path` is the owner-ID chain followed by the element name (`["e_a", "e_b", "name"]`).

use serde_json::{json, Value};
use std::collections::BTreeMap;
use std::path::Path;

/// Tombstones are kept this many seconds (30 days).
pub const TOMBSTONE_TTL_SECS: u64 = 30 * 24 * 3600;

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Entry {
    pub file: String,
    /// Owner-ID chain, then the element name (empty string for unnamed elements).
    pub path: Vec<String>,
    pub kind: String,
    /// Index among siblings with the same kind and name (tie-breaker for duplicates).
    pub ordinal: u32,
    pub content_hash: String,
}

impl Entry {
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
               "ordinal": self.ordinal, "contentHash": self.content_hash})
    }

    fn from_value(v: &Value) -> Option<Entry> {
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
            content_hash: v.get("contentHash")?.as_str()?.to_string(),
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

    /// Deterministic text: sorted, one element per line, trailing newline.
    pub fn to_text(&self) -> String {
        let mut out = String::from("{\n  \"version\": 1,\n  \"elements\": {");
        let lines: Vec<String> = self
            .elements
            .iter()
            .map(|(id, e)| format!("    {}: {}", json!(id), e.to_value()))
            .collect();
        push_block(&mut out, &lines);
        out.push_str(",\n  \"tombstones\": {");
        let lines: Vec<String> = self
            .tombstones
            .iter()
            .map(|(id, t)| {
                let mut v = t.entry.to_value();
                v["deletedAt"] = json!(t.deleted_at);
                format!("    {}: {}", json!(id), v)
            })
            .collect();
        push_block(&mut out, &lines);
        out.push_str("\n}\n");
        out
    }

    pub fn from_text(text: &str) -> Result<Sidecar, String> {
        let v: Value = serde_json::from_str(text).map_err(|e| format!("ids.json: {e}"))?;
        let mut sc = Sidecar::default();
        if let Some(m) = v.get("elements").and_then(Value::as_object) {
            for (id, e) in m {
                let e =
                    Entry::from_value(e).ok_or_else(|| format!("ids.json: bad element {id}"))?;
                sc.elements.insert(id.clone(), e);
            }
        }
        if let Some(m) = v.get("tombstones").and_then(Value::as_object) {
            for (id, e) in m {
                let entry =
                    Entry::from_value(e).ok_or_else(|| format!("ids.json: bad tombstone {id}"))?;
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
        if let Ok(sc) = Sidecar::from_text(&text) {
            return Ok((sc, vec![]));
        }
        let (sc, mut warnings) = Sidecar::salvage(&text, &|f| root.join(f).exists());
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
                let Some(entry) = Entry::from_value(&v) else {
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
    pub fn save(&self, path: &Path) -> std::io::Result<()> {
        write_atomic(path, self.to_text().as_bytes())
    }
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
