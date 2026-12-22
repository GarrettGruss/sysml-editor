//! Layout groups of a `.sysmld` file (add-layout-groups D210 to D212): the format, its checks and
//! the removal of a node from its group. Groups are view data: the top-level key `groups` and
//! `style.layoutStrategy`. A reader that does not know them keeps them (they are plain extra keys
//! of the structs in `mod.rs`). Operates on the JSON value of a version 1 or 2 file: nodes are
//! named by `id` (version 1) or `key` (version 2). The TypeScript twin is
//! `src/shared/diagram-groups.ts`; both have the same cases in their tests.
//!
//! No `vscode` or LSP types.

use serde_json::Value;
use std::collections::{HashMap, HashSet};

pub const ALGORITHMS: [&str; 8] = [
    "layered", "row", "column", "columns", "tree", "radial", "stress", "grid",
];
pub const DIRECTIONS: [&str; 4] = ["down", "right", "left", "up"];
pub const ORDERS: [&str; 2] = ["given", "auto"];
pub const HULLS: [&str; 2] = ["none", "dashed"];

pub const INVALID: &str = "group-invalid";
pub const UNKNOWN_MEMBER: &str = "group-unknown-member";
pub const REDUNDANT_MEMBER: &str = "group-redundant-member";
pub const OVERLAP: &str = "group-overlap";
pub const CYCLE: &str = "group-cycle";

/// A warning about the groups of one file; `group` is the group id when one is concerned.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct GroupProblem {
    pub group: Option<String>,
    pub code: &'static str,
    pub message: String,
}

fn id_of(n: &Value) -> Option<&str> {
    n.get("id").or_else(|| n.get("key")).and_then(Value::as_str)
}

/// The groups array as stored, if the file has one.
pub fn raw(doc: &Value) -> Option<&Vec<Value>> {
    doc.get("groups").and_then(Value::as_array)
}

fn members(g: &Value) -> Vec<&str> {
    g.get("members")
        .and_then(Value::as_array)
        .map(|a| a.iter().filter_map(Value::as_str).collect())
        .unwrap_or_default()
}

/// The problems of the groups of a file (D210, D212), in file order. Every one is a warning: the
/// layout ignores what it cannot use.
pub fn problems(doc: &Value) -> Vec<GroupProblem> {
    let mut out = Vec::new();
    let mut warn = |group: Option<&str>, code: &'static str, message: String| {
        out.push(GroupProblem {
            group: group.map(str::to_string),
            code,
            message,
        })
    };
    if let Some(s) = doc.get("style").and_then(|s| s.get("layoutStrategy")) {
        if !s.is_string() {
            warn(
                None,
                INVALID,
                "style.layoutStrategy must be a text.".to_string(),
            );
        }
    }
    let Some(v) = doc.get("groups") else {
        return out;
    };
    let Some(list) = v.as_array() else {
        warn(None, INVALID, "groups must be a list.".to_string());
        return out;
    };
    let parent: HashMap<&str, Option<&str>> = doc
        .get("nodes")
        .and_then(Value::as_array)
        .map(|a| {
            a.iter()
                .filter_map(|n| Some((id_of(n)?, n.get("parent").and_then(Value::as_str))))
                .collect()
        })
        .unwrap_or_default();
    // Valid entries, by id; the first of a repeated id wins.
    let mut ids: Vec<&str> = Vec::new();
    let mut by_id: HashMap<&str, &Value> = HashMap::new();
    for g in list {
        let Some(id) = g
            .get("id")
            .and_then(Value::as_str)
            .filter(|i| !i.is_empty())
        else {
            warn(None, INVALID, "A group has no id.".to_string());
            continue;
        };
        if g.get("members").and_then(Value::as_array).is_none() {
            warn(
                Some(id),
                INVALID,
                format!("Group {id} has no members list."),
            );
            continue;
        }
        if by_id.contains_key(id) || parent.contains_key(id) {
            warn(
                Some(id),
                INVALID,
                format!(
                    "Group id {id} is used twice (by a group or a node); the later one is ignored."
                ),
            );
            continue;
        }
        let bad = |what: &str, v: Option<&Value>, ok: &[&str]| {
            v.is_some_and(|x| !x.as_str().is_some_and(|s| ok.contains(&s)))
                .then(|| format!("Group {id}: {what} is not one of {}.", ok.join(", ")))
        };
        let layout = g.get("layout");
        for m in [
            bad(
                "layout.algorithm",
                layout.and_then(|l| l.get("algorithm")),
                &ALGORITHMS,
            ),
            bad(
                "layout.direction",
                layout.and_then(|l| l.get("direction")),
                &DIRECTIONS,
            ),
            bad("layout.order", layout.and_then(|l| l.get("order")), &ORDERS),
            bad("hull", g.get("hull"), &HULLS),
        ]
        .into_iter()
        .flatten()
        {
            warn(Some(id), INVALID, m);
        }
        ids.push(id);
        by_id.insert(id, g);
    }
    // Cycles: a group that contains itself through nested groups; every group on it is ignored.
    let mut ignored: HashSet<&str> = HashSet::new();
    for &id in &ids {
        let mut seen: HashSet<&str> = HashSet::new();
        let mut stack: Vec<&str> = members(by_id[id])
            .into_iter()
            .filter(|m| by_id.contains_key(m))
            .collect();
        let mut cyclic = false;
        while let Some(m) = stack.pop() {
            if m == id {
                cyclic = true;
                break;
            }
            if seen.insert(m) {
                stack.extend(
                    members(by_id[m])
                        .into_iter()
                        .filter(|x| by_id.contains_key(x)),
                );
            }
        }
        if cyclic {
            ignored.insert(id);
            warn(
                Some(id),
                CYCLE,
                format!("Group {id} contains itself; it is ignored."),
            );
        }
    }
    // Overlaps: a member of an earlier group (not ignored) cannot be a member again.
    let mut owner: HashMap<&str, &str> = HashMap::new();
    for &id in &ids {
        if ignored.contains(id) {
            continue;
        }
        let taken: Vec<&str> = members(by_id[id])
            .into_iter()
            .filter(|m| owner.contains_key(m))
            .collect();
        if !taken.is_empty() {
            ignored.insert(id);
            warn(
                Some(id),
                OVERLAP,
                format!(
                    "Group {id} shares {} with group {}; it is ignored.",
                    taken.join(", "),
                    owner[taken[0]]
                ),
            );
            continue;
        }
        for m in members(by_id[id]) {
            owner.insert(m, id);
        }
    }
    // Members that are not in the diagram, and nodes listed with their own ancestor.
    for &id in &ids {
        if ignored.contains(id) {
            continue;
        }
        let ms = members(by_id[id]);
        let set: HashSet<&str> = ms.iter().copied().collect();
        for &m in &ms {
            if !parent.contains_key(m) && !by_id.contains_key(m) {
                warn(
                    Some(id),
                    UNKNOWN_MEMBER,
                    format!("Group {id} lists {m}, which is not a node or group of the diagram."),
                );
                continue;
            }
            let mut up = parent.get(m).copied().flatten();
            let mut guard = 0;
            while let Some(p) = up {
                if set.contains(p) {
                    warn(
                        Some(id),
                        REDUNDANT_MEMBER,
                        format!("Group {id} lists {m} and its container {p}; {m} is ignored."),
                    );
                    break;
                }
                guard += 1;
                up = parent.get(p).copied().flatten().filter(|_| guard < 100);
            }
        }
    }
    out
}

/// The document without the nodes in `gone`: they leave their group, a group that this empties is
/// removed (also from the group that held it), and an emptied `groups` key is dropped (D211).
/// Everything else in `groups` stays as stored, also a group that was empty before. A rename never
/// calls this: members are node keys.
pub fn without_nodes(doc: &mut Value, gone: &HashSet<String>) {
    let Some(list) = doc.get("groups").and_then(Value::as_array).cloned() else {
        return;
    };
    let mut list: Vec<Value> = list;
    let mut out: HashSet<String> = gone.clone();
    let mut touched = false;
    while !out.is_empty() {
        let mut emptied: HashSet<String> = HashSet::new();
        list.retain_mut(|g| {
            let id = g.get("id").and_then(Value::as_str).map(str::to_string);
            let Some(m) = g.get_mut("members").and_then(Value::as_array_mut) else {
                return true;
            };
            let before = m.len();
            m.retain(|x| !x.as_str().is_some_and(|s| out.contains(s)));
            if m.len() == before {
                return true;
            }
            touched = true;
            if m.is_empty() {
                emptied.extend(id);
                return false;
            }
            true
        });
        // A repeated id still names the other group that has it.
        emptied.retain(|e| !list.iter().any(|g| g["id"] == e.as_str()));
        out = emptied;
    }
    if !touched {
        return;
    }
    let Some(top) = doc.as_object_mut() else {
        return;
    };
    if list.is_empty() {
        top.remove("groups");
    } else {
        top.insert("groups".to_string(), Value::Array(list));
    }
}

/// `without_nodes` for the extra keys of a typed (version 1 or 2) diagram.
pub fn without_nodes_in(
    extra: &mut std::collections::BTreeMap<String, Value>,
    gone: &HashSet<String>,
) {
    let Some(g) = extra.remove("groups") else {
        return;
    };
    let mut doc = serde_json::json!({ "groups": g });
    without_nodes(&mut doc, gone);
    if let Some(g) = doc.get_mut("groups").map(Value::take) {
        extra.insert("groups".to_string(), g);
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    fn doc(groups: Value) -> Value {
        json!({"version":1,"kind":"general","root":"R","sources":[],
          "nodes":[{"id":"a"},{"id":"b"},{"id":"c","parent":"b"},{"id":"d"}],
          "edges":[], "groups": groups})
    }
    fn codes(d: &Value) -> Vec<&'static str> {
        problems(d).into_iter().map(|p| p.code).collect()
    }

    #[test]
    fn a_valid_file_has_no_problems() {
        let d = doc(
            json!([{"id":"g1","members":["a","g2"],"layout":{"algorithm":"columns","direction":"down"},"hull":"dashed"},
                           {"id":"g2","members":["b","d"]}]),
        );
        assert!(problems(&d).is_empty());
        assert!(problems(&json!({"nodes":[]})).is_empty());
    }

    #[test]
    fn invalid_entries_are_named() {
        let d = doc(
            json!([{"id":"g1","members":["a"],"layout":{"algorithm":"force"},"hull":"solid"},
                           {"members":["b"]}, {"id":"g3"}, {"id":"g1","members":["d"]}]),
        );
        assert_eq!(codes(&d), vec![INVALID; 5]);
        let d = doc(
            json!([{"id":"g1","members":["a"],"layout":{"algorithm":"row","order":"best"}},
                           {"id":"","members":["b"]},
                           {"id":"g2","members":["d"],"layout":{"algorithm":"column","order":"auto"}}]),
        );
        assert_eq!(codes(&d), vec![INVALID; 2]);
        assert_eq!(codes(&json!({"groups":"x"})), vec![INVALID]);
        assert_eq!(codes(&json!({"style":{"layoutStrategy":3}})), vec![INVALID]);
    }

    #[test]
    fn overlap_cycle_and_redundant_members_warn() {
        let d = doc(json!([{"id":"g1","members":["a"]},{"id":"g2","members":["a","d"]}]));
        assert_eq!(codes(&d), vec![OVERLAP]);
        let d = doc(json!([{"id":"g1","members":["g2"]},{"id":"g2","members":["g1","a"]}]));
        assert_eq!(codes(&d), vec![CYCLE, CYCLE]);
        let d = doc(json!([{"id":"g1","members":["b","c"]}]));
        assert_eq!(codes(&d), vec![REDUNDANT_MEMBER]);
        let d = doc(json!([{"id":"g1","members":["zz"]}]));
        assert_eq!(codes(&d), vec![UNKNOWN_MEMBER]);
    }

    #[test]
    fn removing_a_node_updates_its_group() {
        let mut d = doc(json!([{"id":"g1","members":["a","g2"]},{"id":"g2","members":["b","d"]}]));
        without_nodes(&mut d, &["a".to_string()].into());
        assert_eq!(d["groups"][0]["members"], json!(["g2"]));
        let mut d2 = d.clone();
        without_nodes(&mut d2, &["b".to_string(), "d".to_string()].into());
        // g2 is empty and leaves g1, which is then empty too: no groups key remains.
        assert!(d2.get("groups").is_none());
        let mut same = doc(json!([{"id":"g1","members":["a"]}]));
        let before = same.clone();
        without_nodes(&mut same, &HashSet::new());
        assert_eq!(same, before);
        // Removing another node leaves a group that was empty already, and an invalid entry, alone.
        let mut d = doc(json!([{"id":"g0","members":[]},{"id":"g1","members":["a","d"]},"x"]));
        without_nodes(&mut d, &["a".to_string()].into());
        assert_eq!(
            d["groups"],
            json!([{"id":"g0","members":[]},{"id":"g1","members":["d"]},"x"])
        );
    }
}
