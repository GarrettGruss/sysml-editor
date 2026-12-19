//! `sysml physical allocate` and `sysml_physical_allocate`: add or remove allocations (D176) in the
//! project's allocation file, resolving qualified names, `path[::symbol]` and `e_` IDs through
//! `.sysml/ids.json`. Idempotent; the file is written sorted in the D176 format.

use crate::alloc::{has_allocations, parse_allocations, write_allocations, Allocation};
use crate::check::{dialect, field, is_physical_file};
use crate::run::collect;
use serde_json::{json, Value};
use std::collections::BTreeMap;
use std::path::Path;
use sysml_core::ids::{reconcile, FileInput, Sidecar};
use sysml_core::model::ElementTree;
use sysml_core::parser::parse_with;

/// Default allocation file, relative to the project folder.
pub const DEFAULT_FILE: &str = "allocations.sysml";
pub const DEFAULT_ALLOCATION_PACKAGE: &str = "Allocations";

#[derive(Debug, Default)]
pub struct AllocateOptions {
    /// Logical element: qualified name or `e_` ID.
    pub logical: String,
    /// Physical targets: `path[::symbol]`, qualified name, `e_` ID, or a glob over paths.
    pub physical: Vec<String>,
    pub remove: bool,
    /// Allocation file relative to the project folder (default [`DEFAULT_FILE`]).
    pub file: Option<String>,
}

#[derive(Debug)]
pub enum AllocateError {
    /// Nothing or more than one element matches, or the allocation file is malformed.
    Usage(String),
    Io(String),
}

impl AllocateError {
    pub fn message(&self) -> &str {
        match self {
            AllocateError::Usage(m) | AllocateError::Io(m) => m,
        }
    }
}

#[derive(Debug)]
pub struct AllocateReport {
    pub file: String,
    pub changed: bool,
    pub added: Vec<Value>,
    pub removed: Vec<Value>,
    /// Requested changes that were already in place (idempotence).
    pub unchanged: Vec<Value>,
    /// Allocations in the file after the change.
    pub total: usize,
    pub written: Vec<String>,
}

impl AllocateReport {
    pub fn to_json(&self) -> Value {
        json!({
            "file": self.file,
            "changed": self.changed,
            "added": self.added,
            "removed": self.removed,
            "unchanged": self.unchanged,
            "total": self.total,
            "written": self.written,
        })
    }
}

struct El {
    id: String,
    kind: String,
    qn: String,
    /// `(path, symbol)` of the `@CodeRef` of a physical element.
    code: Option<(String, String)>,
}

fn is_id(s: &str) -> bool {
    s.len() > 2 && s.starts_with("e_") && s.chars().all(|c| c.is_ascii_alphanumeric() || c == '_')
}

fn is_glob(s: &str) -> bool {
    s.contains('*') || s.contains('?')
}

fn package_name(text: &str) -> String {
    let Some(i) = text.find("package ") else {
        return DEFAULT_ALLOCATION_PACKAGE.to_string();
    };
    let name: String = text[i + 8..]
        .trim_start()
        .chars()
        .take_while(|c| !c.is_whitespace() && *c != '{')
        .collect();
    if name.is_empty() {
        DEFAULT_ALLOCATION_PACKAGE.to_string()
    } else {
        name
    }
}

/// `a/./b//c` -> `a/b/c`, `a/../b` -> `b` (escapes are refused before this).
fn normalize(f: &str) -> String {
    let mut parts: Vec<&str> = Vec::new();
    for c in f.split(['/', '\\']) {
        match c {
            "" | "." => {}
            ".." => {
                parts.pop();
            }
            c => parts.push(c),
        }
    }
    parts.join("/")
}

fn pick<'a>(what: &str, spec: &str, found: Vec<&'a El>) -> Result<&'a El, AllocateError> {
    match found.as_slice() {
        [one] => Ok(one),
        [] => Err(AllocateError::Usage(format!(
            "No {what} matches `{spec}`. Give a qualified name, path[::symbol] or an e_ ID."
        ))),
        many => Err(AllocateError::Usage(format!(
            "`{spec}` is ambiguous ({} {what}s: {}). Use an e_ ID.",
            many.len(),
            many.iter()
                .take(5)
                .map(|e| format!("{} {}", e.id, e.qn))
                .collect::<Vec<_>>()
                .join(", ")
        ))),
    }
}

/// Add or remove allocations from `logical` to each of `physical`.
pub fn allocate(root: &Path, o: &AllocateOptions) -> Result<AllocateReport, AllocateError> {
    let io = AllocateError::Io;
    if o.physical.is_empty() {
        return Err(AllocateError::Usage(
            "Give at least one physical element.".into(),
        ));
    }
    if let Some(f) = &o.file {
        if crate::config::root_escapes(f) || normalize(f).is_empty() {
            return Err(AllocateError::Usage(format!(
                "`file` must be a path inside the project folder: {f}"
            )));
        }
    }
    let mut files = Vec::new();
    collect(root, root, &mut files).map_err(io)?;
    let (sidecar, _) = Sidecar::load(&Sidecar::path_for(root), root).map_err(AllocateError::Io)?;
    let trees: Vec<ElementTree> = files
        .iter()
        .map(|(f, t)| ElementTree::build(&parse_with(t, dialect(f)).cst))
        .collect();
    let inputs: Vec<FileInput> = files
        .iter()
        .zip(&trees)
        .map(|((f, t), tree)| FileInput {
            file: f,
            tree,
            source: t,
        })
        .collect();
    let rec = reconcile(&sidecar, &inputs, sysml_core::ids::live::now_secs())
        .map_err(AllocateError::Io)?;

    let mut logical: Vec<El> = Vec::new();
    let mut physical: Vec<El> = Vec::new();
    for (fi, tree) in trees.iter().enumerate() {
        let text = &files[fi].1;
        let phys = is_physical_file(text);
        if !phys && has_allocations(text) {
            continue;
        }
        for (ei, e) in tree.elements.iter().enumerate() {
            let id = rec.ids[fi][ei].clone();
            let Some(qn) = e.qualified_name.clone() else {
                continue;
            };
            let mut el = El {
                id,
                kind: e.kind.clone(),
                qn,
                code: None,
            };
            if phys {
                if e.kind != "part" && e.kind != "action" {
                    continue;
                }
                let end = e
                    .children
                    .iter()
                    .filter(|c| tree.get(**c).kind != "metadata")
                    .map(|c| tree.get(*c).span.start)
                    .min()
                    .unwrap_or(e.span.end)
                    .min(e.span.end);
                let own = text.get(e.span.start..end).unwrap_or("");
                let Some(k) = own.find("@CodeRef") else {
                    continue;
                };
                el.code = Some((field(&own[k..], "path"), field(&own[k..], "symbol")));
                physical.push(el);
            } else {
                logical.push(el);
            }
        }
    }
    let persisted = |id: &str| sidecar.elements.contains_key(id);
    let need_index = |what: &str, spec: &str| {
        AllocateError::Usage(format!(
            "{what} `{spec}` has no ID in .sysml/ids.json yet; run `sysml index` (or `sysml physical extract` for physical elements) first."
        ))
    };

    // Source.
    let source: String = if is_id(&o.logical) {
        if !o.remove && !persisted(&o.logical) {
            return Err(AllocateError::Usage(format!(
                "Logical element {} is not in .sysml/ids.json.",
                o.logical
            )));
        }
        o.logical.clone()
    } else {
        let found: Vec<&El> = logical.iter().filter(|e| e.qn == o.logical).collect();
        let el = pick("logical element", &o.logical, found)?;
        if !persisted(&el.id) {
            return Err(need_index("Logical element", &o.logical));
        }
        el.id.clone()
    };

    // Targets: (allocation to add or remove).
    let mut wanted: Vec<Allocation> = Vec::new();
    for spec in &o.physical {
        let hint = |a: &mut Allocation, el: &El| {
            if let Some((p, s)) = &el.code {
                a.target_path = Some(p.clone());
                a.target_symbol = Some(s.clone());
            }
        };
        let a = if is_glob(spec) {
            Allocation::to_glob(&source, spec.trim_start_matches("./"))
        } else if is_id(spec) {
            let mut a = Allocation::new(&source, spec);
            match physical.iter().find(|e| e.id == *spec) {
                Some(el) => hint(&mut a, el),
                None if !o.remove => {
                    return Err(AllocateError::Usage(format!(
                        "Physical element {spec} is not in the generated physical model; run `sysml physical extract`."
                    )))
                }
                None => {}
            }
            a
        } else {
            let by_qn: Vec<&El> = physical.iter().filter(|e| e.qn == *spec).collect();
            let found = if by_qn.is_empty() {
                let (path, symbol) = match spec.split_once("::") {
                    Some((p, s)) => (p, Some(s)),
                    None => (spec.as_str(), None),
                };
                physical
                    .iter()
                    .filter(|e| {
                        e.code.as_ref().is_some_and(|(p, s)| {
                            p == path
                                && match symbol {
                                    Some(sym) => s == sym,
                                    None => e.kind == "part",
                                }
                        })
                    })
                    .collect()
            } else {
                by_qn
            };
            let el = pick("physical element", spec, found)?;
            if !persisted(&el.id) {
                return Err(need_index("Physical element", spec));
            }
            let mut a = Allocation::new(&source, &el.id);
            hint(&mut a, el);
            a
        };
        wanted.push(a);
    }

    // Allocation files: every file with allocations plus the one to write to. The path is
    // normalised so `./allocations.sysml` names the same file as `allocations.sysml`.
    let file = normalize(o.file.as_deref().unwrap_or(DEFAULT_FILE));
    let mut state: BTreeMap<String, (String, Vec<Allocation>)> = BTreeMap::new();
    for (rel, text) in &files {
        if has_allocations(text) && !is_physical_file(text) {
            let parsed = parse_allocations(text);
            if let Some(p) = parsed.problems.first() {
                return Err(AllocateError::Usage(format!(
                    "{rel}:{}: {} Fix it before allocating.",
                    p.line + 1,
                    p.message
                )));
            }
            state.insert(rel.clone(), (text.clone(), parsed.allocations));
        }
    }
    let target_exists = root.join(&file).is_file();
    if !state.contains_key(&file) && target_exists {
        let text = std::fs::read_to_string(root.join(&file)).map_err(|e| io(e.to_string()))?;
        // Never overwrite a file that holds anything but allocations.
        if !text.trim().is_empty() && text != write_allocations(&package_name(&text), &[]) {
            return Err(AllocateError::Usage(format!(
                "{file} holds model content other than allocations; give another `file`."
            )));
        }
        state.insert(file.clone(), (text, Vec::new()));
    }
    state
        .entry(file.clone())
        .or_insert_with(|| (String::new(), Vec::new()));
    let mut dirty: Vec<String> = Vec::new();
    let (mut added, mut removed, mut unchanged) = (Vec::new(), Vec::new(), Vec::new());
    let describe = |a: &Allocation| {
        json!({
            "source": a.source,
            "target": if a.target_glob.is_some() { Value::Null } else { json!(a.target) },
            "targetGlob": a.target_glob,
            "targetPath": a.target_path,
            "targetSymbol": a.target_symbol,
        })
    };
    for w in &wanted {
        let holder = state
            .iter()
            .find(|(_, (_, v))| v.iter().any(|a| a.key() == w.key()))
            .map(|(k, _)| k.clone());
        match (o.remove, holder) {
            (false, Some(_)) | (true, None) => unchanged.push(describe(w)),
            (false, None) => {
                state.get_mut(&file).unwrap().1.push(w.clone());
                dirty.push(file.clone());
                added.push(describe(w));
            }
            (true, Some(f)) => {
                state.get_mut(&f).unwrap().1.retain(|a| a.key() != w.key());
                dirty.push(f);
                removed.push(describe(w));
            }
        }
    }
    dirty.sort();
    dirty.dedup();
    let mut written = Vec::new();
    for rel in &dirty {
        let (old, allocs) = &state[rel];
        let text = write_allocations(&package_name(old), allocs);
        if &text != old {
            let path = root.join(rel);
            if let Some(d) = path.parent() {
                std::fs::create_dir_all(d).map_err(|e| io(format!("{}: {e}", d.display())))?;
            }
            std::fs::write(&path, text).map_err(|e| io(format!("{}: {e}", path.display())))?;
            written.push(rel.clone());
        }
    }
    Ok(AllocateReport {
        total: state[&file].1.len(),
        file,
        changed: !written.is_empty(),
        added,
        removed,
        unchanged,
        written,
    })
}
