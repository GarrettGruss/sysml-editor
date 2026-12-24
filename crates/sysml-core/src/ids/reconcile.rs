//! Reconciler: keeps element IDs stable across re-parses (D126).
//!
//! Matching order, applied level by level from the roots down so that an owner's ID is known
//! before its members are matched. Within a level each rule runs over all still-unmatched new
//! elements, against all still-unmatched old entries (live entries of the previous sidecar):
//!
//! 1. same owner ID, kind and name (unchanged, reordered, moved within a file). When a group
//!    holds several elements (duplicates), they pair by equal `ordinal`; a group of one
//!    against one pairs directly.
//! 2. same owner ID, kind and content hash (rename). The hash ignores the element's own name.
//! 3. same kind, name and content hash under a different owner, in any file (move).
//! 4. positional mapping of didChange edit ranges: not applicable to a whole-workspace
//!    reconcile (it needs edit ranges); the server may add it later in front of rule 1.
//! 5. unmatched old entries become tombstones (kept 30 days); unmatched new elements are minted.
//!
//! An entry that rule 1 finds an element for, at any level, is no candidate of rules 2 and 3: a copy
//! nearer to the root than its original does not take the original's ID.
//!
//! Ambiguity (rules 2 and 3 with several candidates on either side) matches none and mints,
//! and is reported. Tombstones are never matched, so delete and re-create gets a new ID (OQ2).

use super::sidecar::{Entry, Place, Sidecar, Tombstone, TOMBSTONE_TTL_SECS};
use super::{hash64, mint_id};
use crate::model::{Element, ElementTree};
use std::collections::{BTreeMap, BTreeSet, HashMap, HashSet};

pub struct FileInput<'a> {
    /// Workspace-relative file path stored in the sidecar.
    pub file: &'a str,
    pub tree: &'a ElementTree,
    pub source: &'a str,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Ambiguity {
    pub rule: u8,
    pub file: String,
    pub kind: String,
    pub name: String,
    /// Old IDs that were candidates.
    pub candidates: Vec<String>,
}

#[derive(Debug, Default)]
pub struct Reconciled {
    /// `ids[file_index][element_id]` is the stable ID of that element.
    pub ids: Vec<Vec<String>>,
    pub sidecar: Sidecar,
    pub ambiguities: Vec<Ambiguity>,
}

struct New {
    file: usize,
    el: usize,
    owner: Option<usize>,
    kind: String,
    name: String,
    hash: String,
    ordinal: u32,
}

/// Hash of an element's text with its own name removed and whitespace collapsed.
fn content_hash(source: &str, e: &Element) -> String {
    let (s, t) = (e.span.start, e.span.end);
    let mut text = String::new();
    match e.name_span {
        Some(n) if n.start >= s && n.end <= t => {
            text.push_str(source.get(s..n.start).unwrap_or(""));
            text.push_str(source.get(n.end..t).unwrap_or(""));
        }
        _ => text.push_str(source.get(s..t).unwrap_or("")),
    }
    let norm = text.split_whitespace().collect::<Vec<_>>().join(" ");
    let a = hash64(&[norm.as_bytes()], 0xcbf2_9ce4_8422_2325);
    let b = hash64(&[norm.as_bytes()], 0x8422_2325_cbf2_9ce4);
    format!("{a:016x}{b:016x}")
}

fn key(
    rule: u8,
    file: &str,
    owner: Option<&str>,
    kind: &str,
    name: &str,
    hash: &str,
) -> Vec<String> {
    // Top-level elements are scoped to their file, so `package P` in two files never swaps IDs.
    let o = owner
        .map(String::from)
        .unwrap_or_else(|| format!("\0file:{file}"));
    match rule {
        1 => vec![o, kind.into(), name.into()],
        2 => vec![o, kind.into(), hash.into()],
        _ => vec![kind.into(), name.into(), hash.into()],
    }
}

/// Old entries by their [`key`].
type Olds<'a> = HashMap<Vec<String>, Vec<&'a String>>;

/// The first of `ids` for each ordinal, so a group of n duplicates costs O(n log n), not O(n^2).
fn by_ordinal<'a>(prev: &Sidecar, ids: &[&'a String]) -> BTreeMap<u32, &'a String> {
    let mut out = BTreeMap::new();
    for id in ids {
        out.entry(prev.elements[*id].ordinal).or_insert(*id);
    }
    out
}

/// The old entries that rule 1 alone, from the roots down, finds an element for.
fn kept_by_name(
    prev: &Sidecar,
    olds: &Olds,
    files: &[FileInput],
    news: &[New],
    depths: &[usize],
    max_depth: usize,
) -> HashSet<String> {
    let mut by_level: Vec<Vec<usize>> = vec![Vec::new(); max_depth + 1];
    for (i, d) in depths.iter().enumerate() {
        by_level[*d].push(i);
    }
    let mut found: Vec<Option<&String>> = vec![None; news.len()];
    let mut kept = HashSet::new();
    for level in by_level {
        let mut groups: HashMap<Vec<String>, Vec<usize>> = HashMap::new();
        for i in level {
            let n = &news[i];
            let owner = match n.owner.map(|o| found[o]) {
                Some(None) => continue,
                o => o.flatten().map(String::as_str),
            };
            let k = key(1, files[n.file].file, owner, &n.kind, &n.name, "");
            groups.entry(k).or_default().push(i);
        }
        for (k, group) in groups {
            let Some(old) = olds.get(&k) else { continue };
            if group.len() == 1 && old.len() == 1 {
                found[group[0]] = Some(old[0]);
            } else {
                let by_ord = by_ordinal(prev, old);
                for &i in &group {
                    found[i] = by_ord.get(&news[i].ordinal).copied();
                }
            }
            kept.extend(group.iter().filter_map(|&i| found[i].cloned()));
        }
    }
    kept
}

/// Reconcile `files` against the previous sidecar `prev`; `now` is seconds since the Unix epoch.
pub fn reconcile(prev: &Sidecar, files: &[FileInput], now: u64) -> Result<Reconciled, String> {
    reconcile_live(prev, files, now, &HashSet::new())
}

/// [`reconcile`] where the old entries `no_rename` are not candidates of rule 2 (rename): elements
/// a running server saw removed some time ago can still be moved, but not renamed.
pub(super) fn reconcile_live(
    prev: &Sidecar,
    files: &[FileInput],
    now: u64,
    no_rename: &HashSet<String>,
) -> Result<Reconciled, String> {
    // Flatten new elements; `base[f]` is the flat index of the first element of file `f`.
    let mut news: Vec<New> = Vec::new();
    let mut base = Vec::new();
    for (fi, f) in files.iter().enumerate() {
        base.push(news.len());
        let mut counts: BTreeMap<(Option<usize>, String, String), u32> = BTreeMap::new();
        for (ei, e) in f.tree.elements.iter().enumerate() {
            let owner = e.owner.map(|o| base[fi] + o);
            let name = e.name.clone().unwrap_or_default();
            let c = counts
                .entry((owner, e.kind.clone(), name.clone()))
                .or_insert(0);
            news.push(New {
                file: fi,
                el: ei,
                owner,
                kind: e.kind.clone(),
                name,
                hash: content_hash(f.source, e),
                ordinal: *c,
            });
            *c += 1;
        }
    }
    let depths: Vec<usize> = (0..news.len())
        .map(|mut i| {
            let mut d = 0;
            while let Some(o) = news[i].owner {
                d += 1;
                i = o;
            }
            d
        })
        .collect();
    let max_depth = depths.iter().copied().max().unwrap_or(0);

    let mut by_name: Olds = HashMap::new();
    for (id, e) in &prev.elements {
        let k = key(1, &e.file, e.owner(), &e.kind, e.name(), "");
        by_name.entry(k).or_default().push(id);
    }
    let kept = kept_by_name(prev, &by_name, files, &news, &depths, max_depth);
    let mut assigned: Vec<Option<String>> = vec![None; news.len()];
    let mut used: BTreeSet<String> = BTreeSet::new();
    let mut ambiguities = Vec::new();
    let mut taken: BTreeSet<String> = BTreeSet::new();

    for level in 0..=max_depth {
        let lvl: Vec<usize> = (0..news.len()).filter(|&i| depths[i] == level).collect();
        for rule in 1..=3u8 {
            let mut ng: BTreeMap<Vec<String>, Vec<usize>> = BTreeMap::new();
            for &i in lvl.iter().filter(|&&i| assigned[i].is_none()) {
                let owner = news[i].owner.and_then(|o| assigned[o].clone());
                ng.entry(key(
                    rule,
                    files[news[i].file].file,
                    owner.as_deref(),
                    &news[i].kind,
                    &news[i].name,
                    &news[i].hash,
                ))
                .or_default()
                .push(i);
            }
            if ng.is_empty() {
                continue;
            }
            let mut by_hash: Olds = HashMap::new();
            for (id, e) in prev.elements.iter().filter(|(id, _)| {
                rule > 1 && !kept.contains(*id) && !(rule == 2 && no_rename.contains(*id))
            }) {
                by_hash
                    .entry(key(
                        rule,
                        &e.file,
                        e.owner(),
                        &e.kind,
                        e.name(),
                        &e.content_hash,
                    ))
                    .or_default()
                    .push(id);
            }
            for (k, nlist) in &ng {
                let Some(olist) = (if rule == 1 { &by_name } else { &by_hash }).get(k) else {
                    continue;
                };
                let free = olist.iter().filter(|id| !used.contains(**id));
                let olist: Vec<&String> = free.copied().collect();
                if olist.is_empty() {
                    continue;
                }
                let mut pairs: Vec<(usize, String)> = Vec::new();
                if nlist.len() == 1 && olist.len() == 1 {
                    pairs.push((nlist[0], olist[0].clone()));
                } else if rule == 1 {
                    let by_ord = by_ordinal(prev, &olist);
                    for &i in nlist {
                        if let Some(id) = by_ord.get(&news[i].ordinal) {
                            pairs.push((i, (*id).clone()));
                        }
                    }
                } else {
                    let n = &news[nlist[0]];
                    ambiguities.push(Ambiguity {
                        rule,
                        file: files[n.file].file.to_string(),
                        kind: n.kind.clone(),
                        name: n.name.clone(),
                        candidates: olist.iter().map(|s| s.to_string()).collect(),
                    });
                }
                for (i, id) in pairs {
                    if used.insert(id.clone()) {
                        assigned[i] = Some(id);
                    }
                }
            }
        }
        for &i in &lvl {
            if assigned[i].is_none() {
                let mut id = mint_id()?;
                while prev.elements.contains_key(&id)
                    || prev.tombstones.contains_key(&id)
                    || taken.contains(&id)
                {
                    id = mint_id()?;
                }
                taken.insert(id.clone());
                assigned[i] = Some(id);
            }
        }
    }

    // New sidecar: live entries, carried tombstones (aged out after 30 days), new tombstones.
    let mut sc = Sidecar::default();
    let mut chains: Vec<Vec<String>> = vec![Vec::new(); news.len()];
    let mut order: Vec<usize> = (0..news.len()).collect();
    order.sort_by_key(|&i| depths[i]);
    for i in order {
        let n = &news[i];
        let id = assigned[i].clone().unwrap();
        let mut path = n.owner.map(|o| chains[o].clone()).unwrap_or_default();
        chains[i] = path
            .iter()
            .cloned()
            .chain(std::iter::once(id.clone()))
            .collect();
        path.push(n.name.clone());
        sc.elements.insert(
            id,
            Entry {
                file: files[n.file].file.to_string(),
                path,
                kind: n.kind.clone(),
                ordinal: n.ordinal,
                content_hash: n.hash.clone(),
                place: Place(n.el as u32 * 2 + 2),
            },
        );
    }
    for (id, t) in &prev.tombstones {
        if now.saturating_sub(t.deleted_at) < TOMBSTONE_TTL_SECS && !sc.elements.contains_key(id) {
            sc.tombstones.insert(id.clone(), t.clone());
        }
    }
    for (id, e) in &prev.elements {
        if !used.contains(id) {
            sc.tombstones.insert(
                id.clone(),
                Tombstone {
                    entry: e.clone(),
                    deleted_at: now,
                },
            );
        }
    }
    place_tombstones(prev, &mut sc);

    let mut ids: Vec<Vec<String>> = files
        .iter()
        .map(|f| vec![String::new(); f.tree.elements.len()])
        .collect();
    for (i, n) in news.iter().enumerate() {
        ids[n.file][n.el] = assigned[i].clone().unwrap();
    }
    Ok(Reconciled {
        ids,
        sidecar: sc,
        ambiguities,
    })
}

/// Where each tombstone stands in `ids.json`: right after the live element that stood before it in
/// the old file (live places are even, a tombstone takes the odd one after its neighbour), so the
/// line of a deleted element stays where it was and does not meet the lines of other deletions.
fn place_tombstones(prev: &Sidecar, sc: &mut Sidecar) {
    let mut old: Vec<(&str, u32, &String)> = prev
        .elements
        .iter()
        .map(|(id, e)| (e.file.as_str(), e.place.0, id))
        .chain(
            prev.tombstones
                .iter()
                .map(|(id, t)| (t.entry.file.as_str(), t.entry.place.0, id)),
        )
        .collect();
    old.sort();
    let (mut file, mut last) = ("", 0u32);
    for (f, _, id) in old {
        if f != file {
            (file, last) = (f, 0);
        }
        match (sc.elements.get(id), sc.tombstones.get_mut(id)) {
            (Some(e), _) if e.file == f => last = e.place.0,
            (None, Some(t)) => t.entry.place = Place(last + 1),
            _ => {}
        }
    }
}
