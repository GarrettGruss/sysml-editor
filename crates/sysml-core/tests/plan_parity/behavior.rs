//! Corpus case to `Op` mapping for the batch 3 behavior operations.
//!
//! Statements and unnamed nodes are addressed as `{member: {kind, index}}`: the n-th direct member of that kind
//! under the case's target owner. A node argument is `{text: "start"|"done"}`, `{ref}` or `{member}`.

use super::{rid, Project};
use serde_json::{json, Value};

/// The ID of the `index`-th direct member of `kind` of the element with ID `owner`.
fn member_id(p: &Project, owner: &str, m: &Value) -> Option<String> {
    let o = p.eid_of_id(owner)?;
    let kind = m["kind"].as_str()?;
    let index = m["index"].as_u64()? as usize;
    let doc = p.doc_of(o)?;
    let els = &doc.tree.elements;
    let kids = &els[o.el as usize].children;
    // The TypeScript tree has no element for the `then s;` right after an `entry`.
    let e = kids
        .iter()
        .enumerate()
        .filter(|&(i, &c)| {
            let x = &els[c];
            !(i > 0
                && x.kind == "succession"
                && x.ends.len() == 1
                && els[kids[i - 1]].kind == "entry"
                && doc.text[x.span.start..x.span.end].starts_with("then"))
        })
        .map(|(_, &c)| c)
        .filter(|&c| {
            let x = &els[c];
            // The TypeScript tree calls the guarded successions (`if g then b;`, `else b;`) `succession`.
            x.kind == kind
                || (kind == "message" && x.kind.starts_with("message ") && x.ends.len() >= 2)
                || (kind == "succession"
                    && matches!(x.kind.as_str(), "if" | "else")
                    && !x.is_usage
                    && x.ends.len() == 1)
        })
        .nth(index)?;
    Some(doc.ids[e].clone())
}

/// A node argument as the `End` JSON of the operation.
fn node(p: &Project, owner: &str, n: &Value) -> Option<Value> {
    if let Some(t) = n.get("text") {
        return Some(json!({ "text": t }));
    }
    if let Some(r) = n.get("ref") {
        return Some(json!({ "id": rid(p, r)? }));
    }
    Some(json!({ "id": member_id(p, owner, n.get("member")?)? }))
}

fn opt(v: &Value) -> Value {
    if v.is_null() {
        Value::Null
    } else {
        v.clone()
    }
}

/// The `Op` JSON of corpus case `c` (target element `id`, operation `op`), or None when `op` is not one of this group.
pub fn build(p: &Project, c: &Value, id: &str, op: &str) -> Option<Value> {
    let a = &c["args"];
    Some(match op {
        "addSuccession" => json!({
            "op": "addSuccession", "owner": id, "source": node(p, id, &a["source"])?,
            "target": node(p, id, &a["target"])?, "guard": opt(&a["guard"])
        }),
        "addTransition" => json!({
            "op": "addTransition", "owner": id, "source": node(p, id, &a["source"])?,
            "target": node(p, id, &a["target"])?, "trigger": opt(&a["trigger"]),
            "guard": opt(&a["guard"]), "effect": opt(&a["effect"])
        }),
        "setTransition" => json!({
            "op": "setTransition", "id": member_id(p, id, &a["member"])?, "trigger": opt(&a["trigger"]),
            "guard": opt(&a["guard"]), "effect": opt(&a["effect"])
        }),
        "addMessage" => {
            let item = match a.get("itemType") {
                Some(i) if i.get("ref").is_some() => Some(json!({ "id": rid(p, &i["ref"])? })),
                Some(i) => Some(json!({ "text": i["text"] })),
                None => None,
            };
            json!({
                "op": "addMessage", "owner": id, "from": a["from"], "to": a["to"],
                "name": opt(&a["name"]), "itemType": item,
                "newPart": a.get("newPart").and_then(|v| v.as_bool()).unwrap_or(false)
            })
        }
        "deleteBehavior" => {
            let target = match a.get("member") {
                Some(m) => member_id(p, id, m)?,
                None => id.to_string(),
            };
            json!({ "op": "deleteBehavior", "id": target })
        }
        "addPseudoNode" => {
            let target = match a.get("target") {
                Some(t) => Some(rid(p, t)?),
                None => None,
            };
            json!({ "op": "addPseudoNode", "owner": id, "kind": a["kind"], "target": target })
        }
        "addStateAction" | "setStateAction" => {
            json!({ "op": op, "id": id, "kind": a["kind"], "text": a["text"] })
        }
        "removeStateAction" => json!({ "op": "removeStateAction", "id": id, "kind": a["kind"] }),
        "addConnectedNode" => json!({
            "op": "addConnectedNode", "owner": id, "source": node(p, id, &a["source"])?,
            "kind": a["kind"], "relation": a["relation"], "name": a["name"]
        }),
        "reconnect" => json!({
            "op": "reconnect", "id": member_id(p, id, &a["member"])?, "end": a["end"],
            "node": node(p, id, &a["node"])?
        }),
        // @batch3-behavior-cases
        _ => return None,
    })
}
