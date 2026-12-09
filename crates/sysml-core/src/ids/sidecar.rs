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
            ordinal: v.get("ordinal")?.as_u64()? as u32,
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
                let deleted_at = e.get("deletedAt").and_then(Value::as_u64).unwrap_or(0);
                sc.tombstones
                    .insert(id.clone(), Tombstone { entry, deleted_at });
            }
        }
        Ok(sc)
    }

    /// Load the sidecar. A missing file gives an empty sidecar (IDs are re-minted, D126).
    pub fn load(path: &Path) -> Result<Sidecar, String> {
        match std::fs::read_to_string(path) {
            Ok(t) => Sidecar::from_text(&t),
            Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(Sidecar::default()),
            Err(e) => Err(format!("{}: {e}", path.display())),
        }
    }

    /// Save atomically: write a temp file beside the target, then rename over it.
    pub fn save(&self, path: &Path) -> std::io::Result<()> {
        if let Some(dir) = path.parent() {
            std::fs::create_dir_all(dir)?;
        }
        let tmp = path.with_extension("json.tmp");
        std::fs::write(&tmp, self.to_text())?;
        std::fs::rename(&tmp, path)
    }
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
