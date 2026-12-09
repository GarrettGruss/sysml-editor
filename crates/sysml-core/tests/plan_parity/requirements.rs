//! Corpus case to `Op` mapping for the batch 3 requirements operations.

use super::{rid, Project};
use serde_json::{json, Value};

/// The ID of the element reached from `id` through `path` (`[{kind, n}]`: the n-th member of that kind).
fn descend(p: &Project, id: &str, path: &Value) -> Option<String> {
    let e = p.eid_of_id(id)?;
    let doc = p.doc_of(e)?;
    let mut cur = e.el as usize;
    for step in path.as_array()? {
        let kind = step["kind"].as_str()?;
        let n = step["n"].as_u64()? as usize;
        cur = doc.tree.elements[cur]
            .children
            .iter()
            .copied()
            .filter(|&c| doc.tree.elements[c].kind == kind)
            .nth(n)?;
    }
    Some(doc.ids[cur].clone())
}

fn opt_rid(p: &Project, a: &Value, key: &str) -> Option<Option<String>> {
    match a.get(key) {
        Some(r) => Some(Some(rid(p, r)?)),
        None => Some(None),
    }
}

/// The `Op` JSON of corpus case `c` (target element `id`, operation `op`), or None when `op` is not one of this group.
pub fn build(p: &Project, c: &Value, id: &str, op: &str) -> Option<Value> {
    let a = &c["args"];
    match op {
        // @batch3-requirements-cases
        "addMetadata" => Some(json!({"op": "addMetadata", "id": id, "specs": a["specs"]})),
        "withMetadata" => {
            let inner = &a["inner"];
            let base = match inner["op"].as_str()? {
                "connect" => json!({
                    "op": "connect", "owner": id, "a": {"id": rid(p, &inner["aRef"])?},
                    "b": {"id": rid(p, &inner["bRef"])?}, "form": inner["form"]
                }),
                "flow" => json!({
                    "op": "flow", "owner": id, "from": inner["from"], "to": inner["to"],
                    "name": inner["name"], "documentation": inner["documentation"]
                }),
                "allocate" => json!({
                    "op": "allocate", "source": rid(p, &inner["aRef"])?,
                    "target": rid(p, &inner["bRef"])?, "owner": id
                }),
                "dependency" => json!({
                    "op": "dependency", "client": rid(p, &inner["aRef"])?,
                    "supplier": rid(p, &inner["bRef"])?, "owner": id
                }),
                _ => return None,
            };
            Some(json!({
                "op": "withMetadata", "base": base, "owner": id,
                "keyword": a["keyword"], "specs": a["specs"]
            }))
        }
        "removeMetadata" => Some(json!({"op": "removeMetadata", "id": id, "names": a["names"]})),
        "setValue" => Some(json!({"op": "setValue", "id": id, "value": a["value"]})),
        "addRequirementConstraint" => Some(json!({
            "op": "addRequirementConstraint", "id": id, "which": a["which"],
            "name": a["name"], "expression": a["expression"]
        })),
        "addStakeholder" => Some(json!({
            "op": "addStakeholder", "id": id, "partUsage": rid(p, &a["partRef"])?, "name": a["name"]
        })),
        "addFramedConcern" => Some(json!({
            "op": "addFramedConcern", "id": id, "name": a["name"],
            "concern": opt_rid(p, a, "concernRef")?
        })),
        "verify" => Some(json!({
            "op": "verify", "requirement": id, "to": opt_rid(p, a, "toRef")?,
            "create": a["create"], "owner": opt_rid(p, a, "ownerRef")?
        })),
        "removeVerify" => Some(json!({"op": "removeVerify", "id": descend(p, id, &a["path"])?})),
        "removeSatisfy" => Some(json!({"op": "removeSatisfy", "id": descend(p, id, &a["path"])?})),
        "derivation" => {
            let derived: Option<Vec<String>> = a["derivedRefs"]
                .as_array()?
                .iter()
                .map(|r| rid(p, r))
                .collect();
            Some(json!({
                "op": "derivation", "original": id, "derived": derived?,
                "owner": opt_rid(p, a, "ownerRef")?
            }))
        }
        "removeDerivation" => Some(json!({
            "op": "removeDerivation", "id": descend(p, id, &a["path"])?,
            "derived": opt_rid(p, a, "derivedRef")?
        })),
        "addSection" => Some(json!({
            "op": "addSection", "parent": id, "name": a["name"], "appendix": a["appendix"],
            "after": opt_rid(p, a, "afterRef")?, "before": opt_rid(p, a, "beforeRef")?
        })),
        "addParagraph" => Some(json!({
            "op": "addParagraph", "id": id, "body": a["body"], "after": opt_rid(p, a, "afterRef")?
        })),
        _ => None,
    }
}
