//! Stable `e_` IDs for the generated model (D177). Old and new elements are matched by
//! `@CodeRef` first, then by a hash of the symbol text, so a symbol that moved or was renamed
//! keeps its ID; the match result is fed to sysml-core's reconciler (`.sysml/ids.json`).

use crate::model::{PKind, PhysicalModel};
use std::collections::{BTreeMap, BTreeSet};
use sysml_core::ids::{mint_id, reconcile, FileInput, Sidecar};
use sysml_core::model::ElementTree;
use sysml_core::parser::parse;

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Change {
    Moved,
    Renamed,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Reused {
    pub id: String,
    pub change: Change,
    pub old_path: String,
    pub old_symbol: String,
    pub new_path: String,
    pub new_symbol: String,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Removed {
    pub id: String,
    pub path: String,
    pub symbol: String,
}

#[derive(Debug)]
pub struct IdAssignment {
    /// The sidecar to write to `.sysml/ids.json`.
    pub sidecar: Sidecar,
    /// `e_` ID of each model element, by model index.
    pub ids: Vec<String>,
    pub reused: Vec<Reused>,
    pub removed: Vec<Removed>,
}

struct Old {
    id: String,
    kind: PKind,
    qualified: String,
    path: String,
    symbol: String,
    hash: String,
}

fn field(text: &str, key: &str) -> Option<String> {
    let pat = format!("{key} = \"");
    let start = text.find(&pat)? + pat.len();
    let mut out = String::new();
    let mut chars = text[start..].chars();
    while let Some(c) = chars.next() {
        match c {
            '\\' => out.push(chars.next()?),
            '"' => return Some(out),
            c => out.push(c),
        }
    }
    None
}

fn kind_of(k: &str) -> Option<PKind> {
    match k {
        "package" => Some(PKind::Package),
        "part" => Some(PKind::Part),
        "action" => Some(PKind::Action),
        "dependency" => Some(PKind::Dependency),
        _ => None,
    }
}

/// Old elements of the previous rendering, with their IDs read straight from the sidecar:
/// an element is looked up by (owner ID, kind, name, ordinal), as the reconciler recorded it.
fn read_old(file: &str, text: &str, prev: &Sidecar) -> Result<Vec<Old>, String> {
    let p = parse(text);
    let tree = ElementTree::build(&p.cst);
    let mut by_key: BTreeMap<(Option<&str>, &str, &str, u32), &str> = BTreeMap::new();
    for (id, en) in prev.elements.iter().filter(|(_, en)| en.file == file) {
        by_key.insert((en.owner(), en.kind.as_str(), en.name(), en.ordinal), id);
    }
    let mut counts: BTreeMap<(Option<usize>, &str, &str), u32> = BTreeMap::new();
    let mut ord = Vec::with_capacity(tree.elements.len());
    for e in &tree.elements {
        let c = counts
            .entry((e.owner, e.kind.as_str(), e.name.as_deref().unwrap_or("")))
            .or_insert(0);
        ord.push(*c);
        *c += 1;
    }
    let mut ids: Vec<Option<&str>> = vec![None; tree.elements.len()];
    let mut order: Vec<usize> = (0..tree.elements.len()).collect();
    let depth = |mut i: usize| {
        let mut d = 0;
        while let Some(o) = tree.elements[i].owner {
            d += 1;
            i = o;
        }
        d
    };
    order.sort_by_key(|&i| depth(i));
    for i in order {
        let e = &tree.elements[i];
        let owner = match e.owner {
            Some(o) => match ids[o] {
                Some(id) => Some(id),
                None => continue,
            },
            None => None,
        };
        let key = (
            owner,
            e.kind.as_str(),
            e.name.as_deref().unwrap_or(""),
            ord[i],
        );
        ids[i] = by_key.get(&key).copied();
    }
    let mut out = Vec::new();
    for (i, e) in tree.elements.iter().enumerate() {
        let Some(kind) = kind_of(&e.kind) else {
            continue;
        };
        let Some(id) = ids[i].map(String::from) else {
            continue;
        };
        let body = text.get(e.span.start..e.span.end).unwrap_or("");
        let hash = body
            .find("// hash: ")
            .map(|k| {
                body[k + 9..]
                    .lines()
                    .next()
                    .unwrap_or("")
                    .trim()
                    .to_string()
            })
            .unwrap_or_default();
        let (path, symbol) = match body.find("@CodeRef") {
            Some(k) => (
                field(&body[k..], "path").unwrap_or_default(),
                field(&body[k..], "symbol").unwrap_or_default(),
            ),
            None => (String::new(), String::new()),
        };
        out.push(Old {
            id,
            kind,
            qualified: e.qualified_name.clone().unwrap_or_default(),
            path,
            symbol,
            hash,
        });
    }
    Ok(out)
}

/// Pair old and new elements with equal keys. With `zip`, groups of several (duplicate keys,
/// such as `#[cfg]` variants of one function) pair in rendering order; otherwise only keys that
/// are unique on both sides pair.
fn pair_unique<K: Ord + Clone>(
    zip: bool,
    olds: &[usize],
    news: &[usize],
    ok: impl Fn(usize) -> K,
    nk: impl Fn(usize) -> K,
) -> Vec<(usize, usize)> {
    let mut og: BTreeMap<K, Vec<usize>> = BTreeMap::new();
    let mut ng: BTreeMap<K, Vec<usize>> = BTreeMap::new();
    for &o in olds {
        og.entry(ok(o)).or_default().push(o);
    }
    for &n in news {
        ng.entry(nk(n)).or_default().push(n);
    }
    let mut out = Vec::new();
    for (k, ns) in ng {
        if let Some(os) = og.get(&k) {
            if zip {
                out.extend(os.iter().copied().zip(ns.iter().copied()));
            } else if ns.len() == 1 && os.len() == 1 {
                out.push((os[0], ns[0]));
            }
        }
    }
    out
}

/// Assign IDs to `model`, whose rendering is `text` stored as `file`. `old_text` is the previous
/// rendering that `prev` describes (`None` on the first run).
pub fn assign_ids(
    model: &PhysicalModel,
    text: &str,
    file: &str,
    old_text: Option<&str>,
    prev: &Sidecar,
    now: u64,
) -> Result<IdAssignment, String> {
    let olds = match old_text {
        Some(t) => read_old(file, t, prev)?,
        None => Vec::new(),
    };
    let n = model.elements.len();
    let mut matched: BTreeMap<usize, usize> = BTreeMap::new(); // new idx -> old idx
    let mut reused = Vec::new();
    let mut free_old: BTreeSet<usize> = (0..olds.len()).collect();
    let mut free_new: BTreeSet<usize> = (0..n).collect();
    let qn: Vec<String> = (0..n).map(|i| model.qualified(i)).collect();
    let cr = |i: usize| {
        model.elements[i]
            .code_ref
            .clone()
            .unwrap_or(crate::model::CodeRef {
                path: String::new(),
                symbol: String::new(),
                language: String::new(),
            })
    };

    for kind in [PKind::Part, PKind::Action] {
        // 0: same CodeRef and hash; 1: same CodeRef (duplicates pair in order); 2: same path
        // and hash (rename); 3: same hash anywhere (move).
        for pass in 0..=3u8 {
            let o: Vec<usize> = free_old
                .iter()
                .copied()
                .filter(|&i| olds[i].kind == kind)
                .collect();
            let nw: Vec<usize> = free_new
                .iter()
                .copied()
                .filter(|&i| model.elements[i].kind == kind)
                .collect();
            let pairs = match pass {
                0 => pair_unique(
                    false,
                    &o,
                    &nw,
                    |i| {
                        let o = &olds[i];
                        (o.path.clone(), o.symbol.clone(), o.hash.clone())
                    },
                    |i| {
                        let c = cr(i);
                        (c.path, c.symbol, model.elements[i].hash.clone())
                    },
                ),
                1 => pair_unique(
                    true,
                    &o,
                    &nw,
                    |i| (olds[i].path.clone(), olds[i].symbol.clone()),
                    |i| {
                        let c = cr(i);
                        (c.path, c.symbol)
                    },
                ),
                2 => pair_unique(
                    false,
                    &o,
                    &nw,
                    |i| (olds[i].path.clone(), olds[i].hash.clone()),
                    |i| (cr(i).path, model.elements[i].hash.clone()),
                ),
                _ => pair_unique(
                    false,
                    &o,
                    &nw,
                    |i| (String::new(), olds[i].hash.clone()),
                    |i| (String::new(), model.elements[i].hash.clone()),
                ),
            };
            for (oi, ni) in pairs {
                if pass > 1 && (olds[oi].hash.is_empty() || model.elements[ni].hash.is_empty()) {
                    continue;
                }
                free_old.remove(&oi);
                free_new.remove(&ni);
                matched.insert(ni, oi);
                if pass > 1 {
                    let c = cr(ni);
                    reused.push(Reused {
                        id: olds[oi].id.clone(),
                        change: if pass == 2 {
                            Change::Renamed
                        } else {
                            Change::Moved
                        },
                        old_path: olds[oi].path.clone(),
                        old_symbol: olds[oi].symbol.clone(),
                        new_path: c.path,
                        new_symbol: c.symbol,
                    });
                }
            }
        }
    }
    // Package and dependencies: by qualified name; the single old package follows a rename.
    let mut old_by_q: BTreeMap<(u8, &str), usize> = BTreeMap::new();
    for &oi in free_old.iter().rev() {
        let o = &olds[oi];
        let q = if o.kind == PKind::Package {
            ""
        } else {
            o.qualified.as_str()
        };
        old_by_q.insert((o.kind as u8, q), oi);
    }
    for &ni in &free_new.clone() {
        let kind = model.elements[ni].kind;
        let q = if kind == PKind::Package {
            ""
        } else {
            qn[ni].as_str()
        };
        let hit = old_by_q.remove(&(kind as u8, q));
        if let Some(oi) = hit {
            free_old.remove(&oi);
            free_new.remove(&ni);
            matched.insert(ni, oi);
        }
    }

    // Kinds as the sysml-core model names them, taken from the new tree.
    let p = parse(text);
    if !p.is_clean() {
        return Err(format!("generated text has parse errors: {:?}", p.errors));
    }
    let tree = ElementTree::build(&p.cst);
    let kind_by_q: BTreeMap<String, String> = tree
        .elements
        .iter()
        .filter_map(|e| Some((e.qualified_name.clone()?, e.kind.clone())))
        .collect();

    // Known IDs for containers (package, parts); matched children keep theirs.
    let mut ids: Vec<Option<String>> = vec![None; n];
    for (&ni, &oi) in &matched {
        ids[ni] = Some(olds[oi].id.clone());
    }
    let mut synth = prev.clone();
    let assigned: BTreeSet<String> = ids.iter().flatten().cloned().collect();
    let mut kids_of: BTreeMap<String, Vec<String>> = BTreeMap::new();
    for (k, en) in &prev.elements {
        if let Some(o) = en.owner() {
            if !assigned.contains(k) {
                kids_of.entry(o.to_string()).or_default().push(k.clone());
            }
        }
    }
    for i in 0..n {
        let e = &model.elements[i];
        if matches!(e.kind, PKind::Package | PKind::Part) && ids[i].is_none() {
            ids[i] = Some(mint_id()?);
        }
    }
    let mut chain: Vec<Vec<String>> = vec![Vec::new(); n];
    for i in 0..n {
        if let Some(o) = model.elements[i].owner {
            chain[i] = chain[o].clone();
        }
        if let Some(id) = &ids[i] {
            chain[i].push(id.clone());
        }
    }
    for i in 0..n {
        let Some(id) = ids[i].clone() else { continue };
        let e = &model.elements[i];
        let owner_chain: Vec<String> = e.owner.map(|o| chain[o].clone()).unwrap_or_default();
        let mut path = owner_chain.clone();
        path.push(e.name.trim_matches('\'').to_string());
        match synth.elements.get_mut(&id) {
            Some(entry) => {
                entry.file = file.to_string();
                entry.path = path;
            }
            None => {
                let kind = kind_by_q
                    .get(&qn[i])
                    .cloned()
                    .ok_or_else(|| format!("element {} missing from the generated text", qn[i]))?;
                synth.elements.insert(
                    id.clone(),
                    sysml_core::ids::Entry {
                        file: file.to_string(),
                        path,
                        kind,
                        ordinal: 0,
                        content_hash: String::new(),
                    },
                );
            }
        }
        // Children of a re-homed element (CodeRef metadata) follow it.
        let new_chain = chain[i].clone();
        let kids = kids_of.get(&id).cloned().unwrap_or_default();
        for k in kids {
            if let Some(en) = synth.elements.get_mut(&k) {
                let name = en.name().to_string();
                let mut p = new_chain.clone();
                p.push(name);
                en.path = p;
            }
        }
    }

    let input = FileInput {
        file,
        tree: &tree,
        source: text,
    };
    let rec = reconcile(&synth, &[input], now)?;
    let mut final_ids = Vec::with_capacity(n);
    let mut tree_by_q: BTreeMap<&str, usize> = BTreeMap::new();
    for (ti, e) in tree.elements.iter().enumerate().rev() {
        if let Some(q) = e.qualified_name.as_deref() {
            tree_by_q.insert(q, ti);
        }
    }
    for q in &qn {
        let ti = tree_by_q
            .get(q.as_str())
            .copied()
            .ok_or_else(|| format!("element {q} missing from the generated text"))?;
        final_ids.push(rec.ids[0][ti].clone());
    }
    let removed = free_old
        .iter()
        .map(|&oi| &olds[oi])
        .filter(|o| matches!(o.kind, PKind::Part | PKind::Action))
        .map(|o| Removed {
            id: o.id.clone(),
            path: o.path.clone(),
            symbol: o.symbol.clone(),
        })
        .collect();
    Ok(IdAssignment {
        sidecar: rec.sidecar,
        ids: final_ids,
        reused,
        removed,
    })
}
