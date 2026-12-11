//! Corpus case to `Op` mapping for the package operations (export, import, find and replace).

use super::{rid, Project};
use serde_json::{json, Value};
use sysml_core::edit::{FindReplaceOptions, Scope};

/// The `Op` JSON of corpus case `c` (target element `id`, operation `op`), or None when `op` is not one of this group.
pub fn build(p: &Project, c: &Value, id: &str, op: &str) -> Option<Value> {
    let a = &c["args"];
    Some(match op {
        "exportPackage" => {
            json!({"op": "exportPackage", "id": id, "targetUri": a["targetUri"], "mode": a["mode"]})
        }
        "importPackage" => {
            json!({"op": "importPackage", "owner": id, "target": rid(p, &a["targetRef"])?})
        }
        "findReplace" => json!({
            "op": "findReplace", "find": a["find"], "replace": a["replace"], "scope": a["scope"],
            "matchCase": a["matchCase"], "wholeWord": a["wholeWord"], "only": a["only"]
        }),
        _ => return None,
    })
}

/// The options of a preview case.
pub fn preview_options(a: &Value) -> FindReplaceOptions {
    FindReplaceOptions {
        find: a["find"].as_str().unwrap_or("").to_string(),
        replace: a["replace"].as_str().unwrap_or("").to_string(),
        scope: Scope::parse(a["scope"].as_str()),
        match_case: a["matchCase"].as_bool().unwrap_or(false),
        whole_word: a["wholeWord"].as_bool().unwrap_or(false),
    }
}
