//! Stable `e_` IDs for the generated model (D177). Old and new elements are matched by
//! `@CodeRef` first, then by a hash of the symbol text, so a symbol that moved or was renamed
//! keeps its ID. What is left is matched by structure only when one candidate fits (#779: the
//! committed hash may be stale), and marked as such; the match result is fed to sysml-core's reconciler (`.sysml/ids.json`).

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
    /// Matched without an equal hash (see [`match_by_structure`]); the user should confirm it.
    pub by_structure: bool,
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
    /// New elements (path, symbol) this one may have become; no ID was carried over to them.
    pub candidates: Vec<(String, String)>,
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
    /// Index of the owning module (actions only).
    owner: Option<usize>,
    /// Qualified names of both ends (dependencies only).
    ends: Option<(String, String)>,
}

/// `dependency N from A to B;` of the generated text, with the package name put back.
fn dependency_ends(body: &str, package: &str) -> Option<(String, String)> {
    let (from, to) = body.split_once(" from ")?.1.split_once(" to ")?;
    let full = |s: &str| format!("{package}::{}", s.trim());
    Some((full(from), full(to.trim_end().trim_end_matches(';'))))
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
    let mut out: Vec<Old> = Vec::new();
    let mut out_of: BTreeMap<usize, usize> = BTreeMap::new();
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
        let ends = match (kind, e.owner) {
            (PKind::Dependency, Some(o)) => dependency_ends(
                body,
                tree.elements[o].qualified_name.as_deref().unwrap_or(""),
            ),
            _ => None,
        };
        out_of.insert(i, out.len());
        out.push(Old {
            id,
            kind,
            qualified: e.qualified_name.clone().unwrap_or_default(),
            path,
            symbol,
            hash,
            // Owners precede their members in the tree.
            owner: e.owner.and_then(|o| out_of.get(&o).copied()),
            ends,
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

/// The symbol of a member without the prefix of its module, which changes when the file moves.
fn local_name<'a>(symbol: &'a str, module: &str) -> &'a str {
    symbol.strip_prefix(module).unwrap_or(symbol)
}

/// Pairs of `cand` in which both sides occur once: a one-to-one match without alternatives.
fn mutual(cand: &[(usize, usize)]) -> Vec<(usize, usize)> {
    cand.iter()
        .copied()
        .filter(|&(o, n)| cand.iter().filter(|c| c.0 == o || c.1 == n).count() == 1)
        .collect()
}

/// Matching for elements whose committed hash may be stale (#779). `extract --check` accepts a
/// changed body without regeneration, so a later rename or move finds no equal hash. A body change
/// that passed the check left the structure (members, edges) as committed, so the structure
/// identifies the element:
/// - a module with the same path, or with the same members and either a member whose hash moved
///   along or the same import edges;
/// - a function with the same name in a matched module;
/// - a function that is the only one that disappeared from its module while exactly one appeared
///   there (rename), or the only one of its name that disappeared and appeared (move), if it also
///   has the same call edges.
///
/// Only one-to-one matches count. Everything else stays unmatched and is returned with its
/// candidates, by old index.
struct Structure<'a> {
    olds: &'a [Old],
    model: &'a PhysicalModel,
    old_edges: Vec<Vec<(bool, usize)>>,
    new_edges: Vec<Vec<(bool, usize)>>,
    old_members: Vec<Vec<&'a str>>,
    new_members: Vec<Vec<&'a str>>,
}

impl<'a> Structure<'a> {
    fn new(olds: &'a [Old], model: &'a PhysicalModel) -> Self {
        let els = &model.elements;
        let by_q: BTreeMap<&str, usize> = olds
            .iter()
            .enumerate()
            .filter(|(_, o)| matches!(o.kind, PKind::Part | PKind::Action))
            .map(|(i, o)| (o.qualified.as_str(), i))
            .collect();
        let mut old_edges = vec![Vec::new(); olds.len()];
        for (a, b) in olds.iter().filter_map(|o| o.ends.as_ref()) {
            // An end without an ID never maps to a new element, so its edges never compare equal.
            let a = by_q.get(a.as_str()).copied().unwrap_or(usize::MAX);
            let b = by_q.get(b.as_str()).copied().unwrap_or(usize::MAX);
            if let Some(v) = old_edges.get_mut(a) {
                v.push((true, b));
            }
            if let Some(v) = old_edges.get_mut(b) {
                v.push((false, a));
            }
        }
        let mut new_edges = vec![Vec::new(); els.len()];
        for (a, b, _) in els.iter().filter_map(|e| e.edge) {
            new_edges[a].push((true, b));
            new_edges[b].push((false, a));
        }
        let mut s = Structure {
            olds,
            model,
            old_edges,
            new_edges,
            old_members: vec![Vec::new(); olds.len()],
            new_members: vec![Vec::new(); els.len()],
        };
        for (i, o) in olds.iter().enumerate() {
            if let (PKind::Action, Some(p)) = (o.kind, o.owner) {
                let n = s.old_name(i);
                s.old_members[p].push(n);
            }
        }
        for (i, e) in els.iter().enumerate() {
            if let (PKind::Action, Some(p)) = (e.kind, e.owner) {
                let n = s.new_name(i);
                s.new_members[p].push(n);
            }
        }
        for m in s.old_members.iter_mut().chain(s.new_members.iter_mut()) {
            m.sort_unstable();
        }
        s
    }

    fn new_ref(&self, i: usize) -> (&'a str, &'a str) {
        let c = self.model.elements[i].code_ref.as_ref();
        c.map_or(("", ""), |c| (c.path.as_str(), c.symbol.as_str()))
    }

    fn old_name(&self, i: usize) -> &'a str {
        let o = &self.olds[i];
        local_name(&o.symbol, o.owner.map_or("", |p| &self.olds[p].symbol))
    }

    fn new_name(&self, i: usize) -> &'a str {
        let owner = self.model.elements[i].owner;
        local_name(self.new_ref(i).1, owner.map_or("", |p| self.new_ref(p).1))
    }

    /// Whether both have edges and the same ones, with the other ends already matched.
    fn same_edges(&self, to_new: &BTreeMap<usize, usize>, o: usize, n: usize) -> bool {
        let old: Option<BTreeSet<(bool, usize)>> = self.old_edges[o]
            .iter()
            .map(|(out, x)| Some((*out, *to_new.get(x)?)))
            .collect();
        old.is_some_and(|s| !s.is_empty() && s == self.new_edges[n].iter().copied().collect())
    }

    fn same_members(&self, o: usize, n: usize) -> bool {
        !self.old_members[o].is_empty() && self.old_members[o] == self.new_members[n]
    }

    fn member_moved(&self, to_new: &BTreeMap<usize, usize>, o: usize, n: usize) -> bool {
        to_new.iter().any(|(&a, &b)| {
            self.olds[a].kind == PKind::Action
                && self.olds[a].owner == Some(o)
                && self.model.elements[b].owner == Some(n)
        })
    }

    /// Returns the matched pairs (old, new); `free_*` and `to_new` are updated.
    fn run(
        &self,
        free_old: &mut BTreeSet<usize>,
        free_new: &mut BTreeSet<usize>,
        to_new: &mut BTreeMap<usize, usize>,
    ) -> Vec<(usize, usize)> {
        let mut done = Vec::new();
        let pairs = |fo: &BTreeSet<usize>,
                     fnew: &BTreeSet<usize>,
                     kind: PKind,
                     ok: &dyn Fn(usize, usize) -> bool| {
            let mut c = Vec::new();
            for &o in fo.iter().filter(|&&o| self.olds[o].kind == kind) {
                for &n in fnew.iter() {
                    if self.model.elements[n].kind == kind && ok(o, n) {
                        c.push((o, n));
                    }
                }
            }
            c
        };
        let mut take = |found: Vec<(usize, usize)>,
                        fo: &mut BTreeSet<usize>,
                        fnew: &mut BTreeSet<usize>,
                        to_new: &mut BTreeMap<usize, usize>| {
            for &(o, n) in &found {
                fo.remove(&o);
                fnew.remove(&n);
                to_new.insert(o, n);
            }
            done.extend(found);
        };
        let found = mutual(&pairs(free_old, free_new, PKind::Part, &|o, n| {
            self.olds[o].path == self.new_ref(n).0
        }));
        take(found, free_old, free_new, to_new);
        // Modules of equal members compete even when only one has the evidence.
        let same = pairs(free_old, free_new, PKind::Part, &|o, n| {
            self.same_members(o, n)
        });
        // A matched module can complete the import edges of the next one.
        loop {
            let found: Vec<_> = mutual(&same)
                .into_iter()
                .filter(|&(o, n)| {
                    free_old.contains(&o)
                        && (self.member_moved(to_new, o, n) || self.same_edges(to_new, o, n))
                })
                .collect();
            if found.is_empty() {
                break;
            }
            take(found, free_old, free_new, to_new);
        }
        let in_matched = |to_new: &BTreeMap<usize, usize>, o: usize, n: usize| {
            let p = self.olds[o].owner.and_then(|p| to_new.get(&p));
            p.is_some() && p.copied() == self.model.elements[n].owner
        };
        let found = mutual(&pairs(free_old, free_new, PKind::Action, &|o, n| {
            in_matched(to_new, o, n) && self.old_name(o) == self.new_name(n)
        }));
        take(found, free_old, free_new, to_new);
        // Renames within a module and moves of one name, on the same leftovers: an element that
        // could be either is ambiguous.
        let cand = pairs(free_old, free_new, PKind::Action, &|o, n| {
            in_matched(to_new, o, n) || self.old_name(o) == self.new_name(n)
        });
        let found = mutual(&cand)
            .into_iter()
            .filter(|&(o, n)| self.same_edges(to_new, o, n))
            .collect();
        take(found, free_old, free_new, to_new);
        done
    }

    /// New elements the unmatched `o` may have become.
    fn candidates(
        &self,
        to_new: &BTreeMap<usize, usize>,
        free_new: &BTreeSet<usize>,
        o: usize,
    ) -> Vec<(String, String)> {
        let old = &self.olds[o];
        let split = |p: &'a str| p.rsplit_once('/').unwrap_or(("", p));
        free_new
            .iter()
            .copied()
            .filter(|&n| self.model.elements[n].kind == old.kind)
            .filter(|&n| {
                if old.kind == PKind::Action {
                    let p = old.owner.and_then(|p| to_new.get(&p));
                    return (p.is_some() && p.copied() == self.model.elements[n].owner)
                        || self.old_name(o) == self.new_name(n);
                }
                let (a, b) = (split(&old.path), split(self.new_ref(n).0));
                a.0 == b.0
                    || a.1 == b.1
                    || self.same_members(o, n)
                    || self.member_moved(to_new, o, n)
            })
            .map(|n| {
                let (p, s) = self.new_ref(n);
                (p.to_string(), s.to_string())
            })
            .collect()
    }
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
                        by_structure: false,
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
    let structure = Structure::new(&olds, model);
    let mut to_new: BTreeMap<usize, usize> = matched.iter().map(|(&n, &o)| (o, n)).collect();
    for (oi, ni) in structure.run(&mut free_old, &mut free_new, &mut to_new) {
        matched.insert(ni, oi);
        let c = cr(ni);
        reused.push(Reused {
            id: olds[oi].id.clone(),
            by_structure: true,
            change: if olds[oi].path == c.path {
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
    let removed: Vec<Removed> = free_old
        .iter()
        .map(|&oi| (oi, &olds[oi]))
        .filter(|(_, o)| matches!(o.kind, PKind::Part | PKind::Action))
        .map(|(oi, o)| Removed {
            id: o.id.clone(),
            path: o.path.clone(),
            symbol: o.symbol.clone(),
            candidates: structure.candidates(&to_new, &free_new, oi),
        })
        .collect();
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
                        place: Default::default(),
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

    // The reconciler matches by owner and name. A removed element must not hand its ID to an
    // unrelated new one of the same SysML name (`A.b_c` and `A_b.c` are both `A_b_c`).
    for r in &removed {
        if let Some(name) = synth
            .elements
            .get_mut(&r.id)
            .and_then(|e| e.path.last_mut())
        {
            name.insert(0, '\0');
        }
    }
    let input = FileInput {
        file,
        tree: &tree,
        source: text,
    };
    let mut rec = reconcile(&synth, &[input], now)?;
    for r in &removed {
        let t = rec.sidecar.tombstones.get_mut(&r.id);
        if let Some(name) = t.and_then(|t| t.entry.path.last_mut()) {
            *name = name.trim_start_matches('\0').to_string();
        }
    }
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
    Ok(IdAssignment {
        sidecar: rec.sidecar,
        ids: final_ids,
        reused,
        removed,
    })
}
