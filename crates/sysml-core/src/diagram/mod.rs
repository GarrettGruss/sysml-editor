//! `.sysmld` diagram files: version 1 (qualified names) and version 2 (stable IDs, D126).
//!
//! Version 2 keeps the layout and style of version 1 and changes how model elements are
//! referenced. A node or edge has a diagram-local `key` (what `parent`, `source` and `target`
//! name), the element's stable `id` and a `hint`: its last known qualified name, used to
//! recover when the sidecar is missing or the ID is gone. Elements without a name (`connect`,
//! `succession`, ...) keep their structural `locator` as hint. An item with no `id` is
//! unresolved; it is kept, never dropped. Writing is deterministic: struct field order, sorted
//! object keys, two-space indent, trailing newline.
//!
//! This module has no LSP or VS Code dependency.

pub mod check;
pub mod groups;
mod migrate;
#[cfg(test)]
mod tests;

pub use migrate::{
    downgrade, downgrade_file, migrate_file, refresh, upgrade, write_v1, Described, Directory,
    FileOutcome, FileStatus, Loaded, Rebound, Report, Unresolved, WorkspaceDirectory,
};

use serde::{Deserialize, Serialize};
use serde_json::{Number, Value};
use std::collections::BTreeMap;

/// Structural reference to an unnamed statement: the owner's qualified name, the statement kind
/// and its endpoints; `index` tells twins apart.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Locator {
    pub owner: String,
    pub kind: String,
    pub ends: Vec<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub index: Option<u32>,
}

/// Version 2 reference to a model element.
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize)]
pub struct ElementRef {
    /// Stable element ID; absent when the reference is unresolved.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub id: Option<String>,
    /// Last known qualified name (named elements).
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub hint: Option<String>,
    /// Structural locator (unnamed elements).
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub locator: Option<Locator>,
}

#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize)]
pub struct Node {
    /// Diagram-local key, unique across nodes and edges.
    pub key: String,
    #[serde(flatten)]
    pub element: ElementRef,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub x: Option<Number>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub y: Option<Number>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub w: Option<Number>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub h: Option<Number>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub collapsed: Option<bool>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub parent: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub style: Option<Value>,
    #[serde(flatten)]
    pub extra: BTreeMap<String, Value>,
}

#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize)]
pub struct Edge {
    pub key: String,
    #[serde(flatten)]
    pub element: ElementRef,
    pub source: String,
    pub target: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub points: Option<Value>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub label: Option<Value>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub style: Option<Value>,
    #[serde(flatten)]
    pub extra: BTreeMap<String, Value>,
}

/// A version 2 diagram.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Diagram {
    pub version: u32,
    pub kind: String,
    pub root: ElementRef,
    pub sources: Vec<String>,
    pub nodes: Vec<Node>,
    pub edges: Vec<Edge>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub style: Option<Value>,
    #[serde(flatten)]
    pub extra: BTreeMap<String, Value>,
}

/// Version 1 node (reference by qualified name `ref` or `locator`).
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct V1Node {
    pub id: String,
    #[serde(default, rename = "ref", skip_serializing_if = "Option::is_none")]
    pub reference: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub locator: Option<Locator>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub x: Option<Number>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub y: Option<Number>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub w: Option<Number>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub h: Option<Number>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub collapsed: Option<bool>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub parent: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub style: Option<Value>,
    #[serde(flatten)]
    pub extra: BTreeMap<String, Value>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct V1Edge {
    pub id: String,
    #[serde(default, rename = "ref", skip_serializing_if = "Option::is_none")]
    pub reference: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub locator: Option<Locator>,
    pub source: String,
    pub target: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub points: Option<Value>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub label: Option<Value>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub style: Option<Value>,
    #[serde(flatten)]
    pub extra: BTreeMap<String, Value>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct V1Diagram {
    pub version: u32,
    pub kind: String,
    pub root: String,
    pub sources: Vec<String>,
    pub nodes: Vec<V1Node>,
    pub edges: Vec<V1Edge>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub style: Option<Value>,
    #[serde(flatten)]
    pub extra: BTreeMap<String, Value>,
}

/// A diagram file of either version.
#[derive(Debug, Clone, PartialEq)]
pub enum Versioned {
    V1(V1Diagram),
    V2(Diagram),
}

/// Read a `.sysmld` text of version 1 or 2.
pub fn read(text: &str) -> Result<Versioned, String> {
    let text = text.strip_prefix('\u{feff}').unwrap_or(text);
    let v: Value = serde_json::from_str(text).map_err(|e| format!("invalid JSON: {e}"))?;
    match v.get("version").and_then(Value::as_u64) {
        Some(1) => serde_json::from_value(v)
            .map(Versioned::V1)
            .map_err(|e| format!("invalid version 1 diagram: {e}")),
        Some(2) => serde_json::from_value(v)
            .map(Versioned::V2)
            .map_err(|e| format!("invalid version 2 diagram: {e}")),
        Some(n) => Err(format!("unsupported diagram version {n}")),
        None => Err("missing diagram version".to_string()),
    }
}

/// Deterministic text of a version 2 diagram: two-space indent, trailing newline.
pub fn write(d: &Diagram) -> String {
    let mut s = serde_json::to_string_pretty(d).expect("diagram serializes");
    s.push('\n');
    s
}
