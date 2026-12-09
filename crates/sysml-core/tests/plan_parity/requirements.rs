//! Corpus case to `Op` mapping for the batch 3 requirements operations.

use super::{rid, Project};
use serde_json::{json, Value};

/// The `Op` JSON of corpus case `c` (target element `id`, operation `op`), or None when `op` is not one of this group.
pub fn build(p: &Project, c: &Value, id: &str, op: &str) -> Option<Value> {
    let a = &c["args"];
    let _ = (p, a, id);
    match op {
        // @batch3-requirements-cases
        _ => None,
    }
}
