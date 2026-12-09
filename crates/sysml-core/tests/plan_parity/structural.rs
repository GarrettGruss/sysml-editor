//! Corpus case to `Op` mapping for the batch 3 structural operations.

use super::{rid, Project};
use serde_json::{json, Value};

/// An end written either by element reference (`<key>Ref`) or as text (`<key>`).
fn end(p: &Project, a: &Value, ref_key: &str, text_key: &str) -> Option<Value> {
    if let Some(r) = a.get(ref_key).filter(|r| !r.is_null()) {
        return Some(json!({"id": rid(p, r)?}));
    }
    a.get(text_key)
        .filter(|t| !t.is_null())
        .map(|t| json!({"text": t}))
}

fn opt_id(p: &Project, a: &Value, key: &str) -> Option<Option<String>> {
    match a.get(key).filter(|r| !r.is_null()) {
        Some(r) => Some(Some(rid(p, r)?)),
        None => Some(None),
    }
}

/// The `Op` JSON of corpus case `c` (target element `id`, operation `op`), or None when `op` is not one of this group.
pub fn build(p: &Project, c: &Value, id: &str, op: &str) -> Option<Value> {
    let a = &c["args"];
    Some(match op {
        "nest" => json!({"op": "nest", "id": id, "owner": rid(p, &a["ownerRef"])?}),
        "convert" => json!({"op": "convert", "id": id, "kind": a["kind"]}),
        "replaceReference" => json!({
            "op": "replaceReference", "holder": id,
            "from": rid(p, &a["fromRef"])?, "to": rid(p, &a["toRef"])?
        }),
        "reverse" => json!({"op": "reverse", "id": id}),
        "duplicate" => {
            let ids: Option<Vec<String>> =
                a["refs"].as_array()?.iter().map(|r| rid(p, r)).collect();
            json!({
                "op": "duplicate", "ids": ids?, "owner": opt_id(p, a, "ownerRef")?,
                "withContents": a["withContents"], "withReferences": a["withReferences"], "name": a["name"]
            })
        }
        "addVariant" => json!({
            "op": "addVariant", "variation": id, "name": a["name"], "type": end(p, a, "typeRef", "type")
        }),
        "createVariation" => {
            let s = &a["spec"];
            let variants: Vec<Value> = s["variants"]
                .as_array()?
                .iter()
                .map(|v| json!({"name": v["name"], "type": v.get("type").filter(|t| !t.is_null()).map(|t| json!({"text": t}))}))
                .collect();
            json!({
                "op": "createVariation", "owner": id, "kind": s["kind"], "definition": s["definition"],
                "name": s["name"], "type": s.get("type").filter(|t| !t.is_null()).map(|t| json!({"text": t})),
                "variants": variants
            })
        }
        "setVariation" => json!({"op": "setVariation", "id": id, "on": a["on"]}),
        "markVariant" => json!({"op": "markVariant", "id": id}),
        "setVariant" => json!({
            "op": "setVariant", "usage": id, "point": rid(p, &a["pointRef"])?,
            "variant": opt_id(p, a, "variantRef")?
        }),
        "include" => json!({
            "op": "include", "source": id, "target": rid(p, &a["targetRef"])?, "name": a["name"]
        }),
        "moveMember" => json!({
            "op": "moveMember", "id": id, "owner": opt_id(p, a, "ownerRef")?,
            "position": a["position"], "after": opt_id(p, a, "afterRef")?, "before": opt_id(p, a, "beforeRef")?
        }),
        "deleteImpact" => json!({"op": "deleteImpact", "id": id}),
        _ => return None,
    })
}
