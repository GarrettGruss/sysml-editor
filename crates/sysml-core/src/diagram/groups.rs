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

/// The strategies of the automatic layout (D216); `style.layoutStrategy` and the `strategy`
/// argument also take an algorithm and `auto`.
pub const STRATEGIES: [&str; 3] = ["tree", "two-sided", "hub"];

/// Whether `name` is something `style.layoutStrategy` may name: a strategy or an algorithm.
pub fn is_strategy(name: &str) -> bool {
    STRATEGIES.contains(&name) || ALGORITHMS.contains(&name)
}

/// The refusal for a strategy name that is none of them.
pub fn unknown_strategy(name: &str) -> String {
    let all: Vec<&str> = STRATEGIES
        .iter()
        .chain(ALGORITHMS.iter())
        .copied()
        .collect();
    format!("Unknown strategy \"{name}\": use auto, {}.", all.join(", "))
}

/// The refusal for a named strategy on a diagram that has (or gets) layout groups; the TypeScript
/// side has the same words.
pub const GROUPS_WIN: &str = "The diagram has layout groups, and they win over a strategy: pass `groups: []` with the strategy to remove them, or leave out `strategy`.";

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

/// What `join_group` refuses with when the named group does not exist.
pub fn no_such_group(id: &str) -> String {
    format!("There is no group \"{id}\" on this diagram; groups are set with the `groups` argument of sysml_layout_diagram.")
}

/// Nodes that were added to a diagram join a group (D211): the one named by `group` (which must
/// exist), else the innermost group that holds every line partner of the node, when the partners
/// are all in groups. A node that is in a group already stays there. `ids` are node ids.
pub fn join_group(doc: &mut Value, ids: &[String], group: Option<&str>) -> Result<(), String> {
    let list = doc
        .get("groups")
        .and_then(Value::as_array)
        .cloned()
        .unwrap_or_default();
    if ids.is_empty() {
        return Ok(());
    }
    if let Some(g) = group {
        if !list.iter().any(|x| x["id"] == g) {
            return Err(no_such_group(g));
        }
    }
    if list.is_empty() {
        return Ok(());
    }
    let mut next = list;
    let edges: Vec<(String, String)> = doc
        .get("edges")
        .and_then(Value::as_array)
        .map(|a| {
            a.iter()
                .filter_map(|e| {
                    Some((
                        e.get("source")?.as_str()?.to_string(),
                        e.get("target")?.as_str()?.to_string(),
                    ))
                })
                .collect()
        })
        .unwrap_or_default();
    let owner = |next: &[Value], m: &str| next.iter().position(|g| members(g).contains(&m));
    let chain = |next: &[Value], m: &str| {
        let mut out: Vec<usize> = Vec::new();
        let mut cur = owner(next, m);
        while let Some(i) = cur {
            if out.contains(&i) || out.len() >= 100 {
                break;
            }
            out.push(i);
            cur = g_id(&next[i]).and_then(|id| owner(next, id));
        }
        out
    };
    let mut changed = false;
    for id in ids {
        if owner(&next, id).is_some() {
            continue;
        }
        let mut target = group.and_then(|g| next.iter().position(|x| x["id"] == g));
        if target.is_none() {
            let mut partners: Vec<&str> = Vec::new();
            for (s, t) in &edges {
                let p = if s == id && t != id {
                    Some(t.as_str())
                } else if t == id && s != id {
                    Some(s.as_str())
                } else {
                    None
                };
                if let Some(p) = p {
                    if !partners.contains(&p) {
                        partners.push(p);
                    }
                }
            }
            let chains: Vec<Vec<usize>> = partners.iter().map(|p| chain(&next, p)).collect();
            if !partners.is_empty() && chains.iter().all(|c| !c.is_empty()) {
                target = chains[0]
                    .iter()
                    .copied()
                    .find(|g| chains.iter().all(|c| c.contains(g)));
            }
        }
        let Some(t) = target else { continue };
        if let Some(m) = next[t].get_mut("members").and_then(Value::as_array_mut) {
            m.push(Value::String(id.clone()));
            changed = true;
        }
    }
    if changed {
        if let Some(top) = doc.as_object_mut() {
            top.insert("groups".to_string(), Value::Array(next));
        }
    }
    Ok(())
}

fn g_id(g: &Value) -> Option<&str> {
    g.get("id").and_then(Value::as_str)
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
    #[test]
    fn added_nodes_join_the_named_group_or_the_group_of_their_partners() {
        let mut d = json!({"nodes":[{"id":"a"},{"id":"b"},{"id":"c"},{"id":"n"}],
          "edges":[{"id":"e1","source":"n","target":"a"},{"id":"e2","source":"b","target":"n"}],
          "groups":[{"id":"g1","members":["a","b"]},{"id":"g2","members":["c"]}]});
        let mut named = d.clone();
        join_group(&mut named, &["n".into()], Some("g2")).unwrap();
        assert_eq!(named["groups"][1]["members"], json!(["c", "n"]));
        join_group(&mut d, &["n".into()], None).unwrap();
        assert_eq!(d["groups"][0]["members"], json!(["a", "b", "n"]));
        // Partners in two groups, or none: no group.
        let mut split = json!({"nodes":[],"edges":[{"id":"e","source":"n","target":"a"},{"id":"f","source":"n","target":"c"}],
          "groups":[{"id":"g1","members":["a"]},{"id":"g2","members":["c"]}]});
        let before = split.clone();
        join_group(&mut split, &["n".into()], None).unwrap();
        assert_eq!(split, before);
        let err = join_group(&mut split, &["n".into()], Some("zz")).unwrap_err();
        assert!(err.contains("no group \"zz\""), "{err}");
    }

    #[test]
    fn a_group_of_a_group_holds_the_partners_of_both() {
        let mut d = json!({"edges":[{"id":"e","source":"n","target":"a"},{"id":"f","source":"n","target":"c"}],
          "groups":[{"id":"g1","members":["a","g2"]},{"id":"g2","members":["c"]}]});
        join_group(&mut d, &["n".into()], None).unwrap();
        assert_eq!(d["groups"][0]["members"], json!(["a", "g2", "n"]));
    }
}
