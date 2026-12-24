//! The operations behind `sysml physical extract` and `sysml physical check` and the matching
//! agent tools: read the manifest, extract and write the generated model with stable IDs, and
//! run the drift checks over a project folder. Shared so CLI and tools report the same results.

use crate::alloc::{has_allocations, parse_allocations};
use crate::check::{self, Finding};
use crate::config::{parse_physical, PhysicalConfig};
use crate::ids::{assign_ids, Change, Removed, Reused};
use crate::library::library_file;
use crate::model::extract;
use serde_json::{json, Value};
use std::collections::{BTreeMap, BTreeSet};
use std::path::{Path, PathBuf};
use sysml_core::ids::Sidecar;
use sysml_core::manifest::MANIFEST_FILE;
use sysml_core::Severity;

/// Default output file of `extract`, relative to the project folder.
pub const DEFAULT_OUT: &str = "physical/model.sysml";
pub const DEFAULT_PACKAGE: &str = "PhysicalModel";

/// The `[physical]` table of the project's manifest (defaults when there is none), with the
/// manifest findings. Errors in the table make `config` the defaults and are in `findings`.
pub fn load_config(root: &Path) -> (PhysicalConfig, Vec<Finding>) {
    let Ok(text) = std::fs::read_to_string(root.join(MANIFEST_FILE)) else {
        return (PhysicalConfig::default(), Vec::new());
    };
    let p = parse_physical(&text);
    let findings = p
        .diagnostics
        .iter()
        .map(|d| Finding {
            file: MANIFEST_FILE.to_string(),
            line: d.start.line,
            column: d.start.character,
            severity: d.severity,
            code: d.code.clone(),
            message: d.message.clone(),
        })
        .collect();
    (p.config.unwrap_or_default(), findings)
}

#[derive(Debug, Default)]
pub struct ExtractOptions {
    /// Source directory; paths in `@CodeRef` are relative to it. Default: the project folder.
    pub source: Option<PathBuf>,
    /// Overrides `languages` of the manifest.
    pub languages: Vec<String>,
    /// Output file relative to the project folder (default [`DEFAULT_OUT`]).
    pub out: Option<String>,
    pub package: Option<String>,
    /// Report what would change; write nothing.
    pub check: bool,
}

#[derive(Debug)]
pub struct ExtractReport {
    pub out: String,
    pub library: String,
    pub elements: usize,
    pub changed: bool,
    pub written: Vec<String>,
    pub reused: Vec<Value>,
    pub removed: Vec<Value>,
    pub findings: Vec<Finding>,
    /// One line for each reused and removed ID; says when an ID was matched by structure instead
    /// of by hash, or was not carried over although a candidate exists.
    pub notes: Vec<String>,
    /// `--check` only: the structural differences, one line each (`+`/`-` lines of the model
    /// text without hash comments, plus renamed, moved and removed symbols).
    pub structural: Vec<String>,
    /// `--check` only: elements whose symbol hash differs and nothing else; they do not count.
    pub hash_only: usize,
}

fn is_hash_line(l: &str) -> bool {
    l.trim_start().starts_with("// hash:")
}

/// Lines of `a` that are missing from `b`, as a multiset difference, in order.
fn missing_lines<'a>(a: &'a [&str], b: &[&str]) -> Vec<&'a str> {
    let mut left: BTreeMap<&str, i64> = BTreeMap::new();
    for l in b {
        *left.entry(l).or_default() += 1;
    }
    a.iter()
        .filter(|l| {
            let n = left.entry(l).or_default();
            *n -= 1;
            *n < 0
        })
        .copied()
        .collect()
}

/// Structural differences between the committed and regenerated model text, ignoring the
/// `// hash:` comments, and the number of hash-only differences.
fn structural_diff(old: Option<&str>, new: &str) -> (Vec<String>, usize) {
    let Some(old) = old else {
        return (vec!["no committed model".to_string()], 0);
    };
    let ol: Vec<&str> = old.lines().filter(|l| !is_hash_line(l)).collect();
    let nl: Vec<&str> = new.lines().filter(|l| !is_hash_line(l)).collect();
    let mut out = Vec::new();
    if ol != nl {
        for l in missing_lines(&ol, &nl) {
            out.push(format!("- {}", l.trim()));
        }
        for l in missing_lines(&nl, &ol) {
            out.push(format!("+ {}", l.trim()));
        }
        if out.is_empty() {
            out.push("order of elements changed".to_string());
        }
    }
    let oh: Vec<&str> = old.lines().filter(|l| is_hash_line(l)).collect();
    let nh: Vec<&str> = new.lines().filter(|l| is_hash_line(l)).collect();
    let hash_only = if out.is_empty() {
        oh.iter().zip(&nh).filter(|(a, b)| a != b).count()
    } else {
        0
    };
    (out, hash_only)
}

impl ExtractReport {
    pub fn to_json(&self) -> Value {
        json!({
            "out": self.out,
            "library": self.library,
            "elements": self.elements,
            "changed": self.changed,
            "written": self.written,
            "reused": self.reused,
            "removed": self.removed,
            "notes": self.notes,
            "structural": self.structural,
            "hashOnly": self.hash_only,
        })
    }
}

fn write(path: &Path, text: &str) -> Result<(), String> {
    if let Some(d) = path.parent() {
        std::fs::create_dir_all(d).map_err(|e| format!("{}: {e}", d.display()))?;
    }
    std::fs::write(path, text).map_err(|e| format!("{}: {e}", path.display()))
}

/// Allocations of the project by target ID: `{source, name, file, line}` (1-based line).
fn allocations_by_target(
    root: &Path,
    sidecar: &Sidecar,
) -> Result<BTreeMap<String, Vec<Value>>, String> {
    let mut files = Vec::new();
    collect(root, root, &mut files)?;
    let mut out: BTreeMap<String, Vec<Value>> = BTreeMap::new();
    for (file, text) in files.iter().filter(|(_, t)| has_allocations(t)) {
        for a in parse_allocations(text).allocations {
            if a.target.is_empty() {
                continue;
            }
            let name = sidecar.elements.get(&a.source).map_or("", |e| e.name());
            out.entry(a.target).or_default().push(json!({
                "source": a.source, "name": name, "file": file, "line": a.line + 1,
            }));
        }
    }
    Ok(out)
}

fn allocation_list(allocations: &[Value]) -> String {
    allocations
        .iter()
        .map(|a| {
            format!(
                "{} ({}, {}:{})",
                a["name"].as_str().unwrap_or(""),
                a["source"].as_str().unwrap_or(""),
                a["file"].as_str().unwrap_or(""),
                a["line"]
            )
        })
        .collect::<Vec<_>>()
        .join(", ")
}

fn reused_line(r: &Reused, allocations: &[Value]) -> String {
    let mut s = format!(
        "{} (ID {} kept): {} in {} -> {} in {}",
        change_name(&r.change),
        r.id,
        r.old_symbol,
        r.old_path,
        r.new_symbol,
        r.new_path
    );
    if r.by_structure {
        s.push_str(". Matched by structure, not by hash (the committed hash differs); confirm that it is the same element");
        if !allocations.is_empty() {
            s.push_str(&format!(
                ". Allocations carried over: {}",
                allocation_list(allocations)
            ));
        }
    }
    s
}

fn removed_line(r: &Removed, allocations: &[Value]) -> String {
    const SHOWN: usize = 5;
    let mut s = format!("removed: {} in {} (ID {})", r.symbol, r.path, r.id);
    if !allocations.is_empty() {
        s.push_str(&format!(
            "; allocations to it become errors: {}",
            allocation_list(allocations)
        ));
    }
    if !r.candidates.is_empty() {
        let mut names: Vec<String> = r
            .candidates
            .iter()
            .take(SHOWN)
            .map(|(p, y)| format!("{y} in {p}"))
            .collect();
        if r.candidates.len() > SHOWN {
            names.push(format!("{} more", r.candidates.len() - SHOWN));
        }
        s.push_str(&format!(
            ". No certain match, so the ID is not carried over. It may now be: {}. If so, undo the rename or move, \
             run `sysml physical extract`, redo it and extract again to keep the ID; otherwise allocate the new element",
            names.join(", ")
        ));
    }
    s
}

fn change_name(c: &Change) -> &'static str {
    match c {
        Change::Moved => "moved",
        Change::Renamed => "renamed",
    }
}

/// IDs of the elements of `file`.
fn ids_in<'a>(s: &'a Sidecar, file: &str) -> BTreeSet<&'a str> {
    let of_file = s.elements.iter().filter(|(_, e)| e.file == file);
    of_file.map(|(id, _)| id.as_str()).collect()
}

/// Extract the physical model of the source tree and write it with stable IDs (D177).
/// `Err` is an I/O or usage failure; manifest problems come back as findings.
pub fn extract_to_disk(root: &Path, o: &ExtractOptions) -> Result<ExtractReport, String> {
    let (cfg, findings) = load_config(root);
    if findings.iter().any(|f| f.severity == Severity::Error) {
        return Err(format!(
            "{}: {}",
            MANIFEST_FILE,
            findings
                .iter()
                .find(|f| f.severity == Severity::Error)
                .map_or(String::new(), |f| f.message.clone())
        ));
    }
    // `extract <src>`: @CodeRef paths and the `roots` of [physical] are relative to that folder.
    // Explicit SRC wins over `source` of [physical], which is relative to the project folder.
    let base = match (&o.source, &cfg.source) {
        (Some(s), _) => s.clone(),
        (None, Some(s)) => root.join(s),
        (None, None) => root.to_path_buf(),
    };
    if !base.is_dir() {
        return Err(format!("{} is not a folder", base.display()));
    }
    let out_rel = o.out.clone().unwrap_or_else(|| DEFAULT_OUT.to_string());
    let package = o.package.as_deref().unwrap_or(DEFAULT_PACKAGE);
    let model = extract(&base, &cfg, &o.languages, package)?;
    let text = model.render();
    let out_path = root.join(&out_rel);
    let old_text = std::fs::read_to_string(&out_path).ok();
    let sc_path = Sidecar::path_for(root);
    let (prev, _) = Sidecar::load(&sc_path, root)?;
    let now = sysml_core::ids::live::now_secs();
    let a = assign_ids(&model, &text, &out_rel, old_text.as_deref(), &prev, now)?;
    let (lib_name, lib_text) = library_file();
    let lib_rel = out_path
        .parent()
        .map(|d| d.join(lib_name))
        .unwrap_or_else(|| root.join(lib_name));
    let lib_shown = lib_rel
        .strip_prefix(root)
        .unwrap_or(&lib_rel)
        .to_string_lossy()
        .replace('\\', "/");
    // `assign_ids` reconciles the generated file alone, so keep every other file's entries
    // as they were and replace only this file's.
    let mut merged = prev.clone();
    merged.elements.retain(|_, e| e.file != out_rel);
    merged.tombstones.retain(|_, t| t.entry.file != out_rel);
    for (id, e) in &a.sidecar.elements {
        if e.file == out_rel {
            merged.elements.insert(id.clone(), e.clone());
        }
    }
    for (id, t) in &a.sidecar.tombstones {
        if t.entry.file == out_rel {
            merged.tombstones.insert(id.clone(), t.clone());
        }
    }
    let sc_text = merged.to_text();
    // `--check` (#779) fails on structural differences only: the symbol hashes in the model
    // text, and the content hashes that follow them in the sidecar, do not count.
    let (mut structural, hash_only) = if o.check {
        structural_diff(old_text.as_deref(), &text)
    } else {
        (Vec::new(), 0)
    };
    let mut changed = Vec::new();
    if old_text.as_deref() != Some(text.as_str()) && (!o.check || !structural.is_empty()) {
        changed.push((out_path.clone(), text.clone(), out_rel.clone()));
    }
    let old_lib = std::fs::read_to_string(&lib_rel).ok();
    // A checkout may have converted the line endings; that is no drift.
    let lib_same = |t: &str| t == lib_text || (o.check && t.lines().eq(lib_text.lines()));
    if !old_lib.as_deref().is_some_and(lib_same) {
        if o.check {
            structural.push(format!("library file {lib_shown} is missing or differs"));
        }
        changed.push((lib_rel.clone(), lib_text.to_string(), lib_shown.clone()));
    }
    if !o.check && std::fs::read_to_string(&sc_path).ok().as_deref() != Some(sc_text.as_str()) {
        changed.push((sc_path.clone(), sc_text, ".sysml/ids.json".to_string()));
    }
    if o.check && structural.is_empty() {
        let (old, new) = (ids_in(&prev, &out_rel), ids_in(&merged, &out_rel));
        let n = old.symmetric_difference(&new).count();
        if n > 0 {
            structural.push(format!(
                ".sysml/ids.json does not match {out_rel}: {n} element IDs are missing or left over"
            ));
            changed.push((
                sc_path.clone(),
                String::new(),
                ".sysml/ids.json".to_string(),
            ));
        }
    }
    let allocations = if a.reused.is_empty() && a.removed.is_empty() {
        BTreeMap::new()
    } else {
        allocations_by_target(root, &prev)?
    };
    let to = |id: &str| allocations.get(id).map_or(&[][..], Vec::as_slice);
    let mut notes: Vec<String> = Vec::new();
    notes.extend(a.reused.iter().map(|r| reused_line(r, to(&r.id))));
    notes.extend(a.removed.iter().map(|r| removed_line(r, to(&r.id))));
    if o.check {
        structural.extend(notes.iter().cloned());
    } else {
        for (p, t, _) in &changed {
            write(p, t)?;
        }
        // The hashes of the other elements stay in the local file; the file of the new IDs is
        // written only when the ID file changed above.
        if changed.iter().any(|(p, _, _)| *p == sc_path) {
            let _ = merged.save(&sc_path);
        }
    }
    let reused = a
        .reused
        .iter()
        .map(|r| {
            json!({
                "id": r.id,
                "change": change_name(&r.change),
                "matchedBy": if r.by_structure { "structure" } else { "hash" },
                "from": {"path": r.old_path, "symbol": r.old_symbol},
                "to": {"path": r.new_path, "symbol": r.new_symbol},
                "allocations": to(&r.id),
            })
        })
        .collect();
    let removed = a
        .removed
        .iter()
        .map(|r| {
            let c: Vec<Value> = r
                .candidates
                .iter()
                .map(|(p, y)| json!({"path": p, "symbol": y}))
                .collect();
            json!({
                "id": r.id,
                "path": r.path,
                "symbol": r.symbol,
                "candidates": c,
                "allocations": to(&r.id),
            })
        })
        .collect();
    Ok(ExtractReport {
        out: out_rel,
        library: lib_shown,
        elements: model.elements.len(),
        changed: !changed.is_empty(),
        written: changed.into_iter().map(|c| c.2).collect(),
        reused,
        removed,
        findings,
        notes,
        structural,
        hash_only,
    })
}

pub(crate) fn collect(
    dir: &Path,
    root: &Path,
    out: &mut Vec<(String, String)>,
) -> Result<(), String> {
    let mut entries: Vec<_> = std::fs::read_dir(dir)
        .map_err(|e| format!("{}: {e}", dir.display()))?
        .collect::<Result<_, _>>()
        .map_err(|e| format!("{}: {e}", dir.display()))?;
    entries.sort_by_key(|e| e.file_name());
    for e in entries {
        let p = e.path();
        let name = e.file_name().to_string_lossy().to_string();
        if p.is_dir() {
            if !name.starts_with('.') && name != "node_modules" && name != "target" {
                collect(&p, root, out)?;
            }
        } else if matches!(
            p.extension().and_then(|x| x.to_str()),
            Some("sysml" | "kerml")
        ) {
            let text = std::fs::read_to_string(&p).map_err(|e| format!("{}: {e}", p.display()))?;
            let rel = p
                .strip_prefix(root)
                .unwrap_or(&p)
                .to_string_lossy()
                .replace('\\', "/");
            out.push((rel, text));
        }
    }
    Ok(())
}

#[derive(Debug)]
pub struct CheckReport {
    pub files: usize,
    pub findings: Vec<Finding>,
}

impl CheckReport {
    pub fn errors(&self) -> usize {
        self.findings
            .iter()
            .filter(|f| f.severity == Severity::Error)
            .count()
    }

    pub fn warnings(&self) -> usize {
        self.findings.len() - self.errors()
    }

    pub fn to_json(&self) -> Value {
        json!({
            "files": self.files,
            "summary": {"errors": self.errors(), "warnings": self.warnings()},
        })
    }
}

/// Run the drift rules over every `.sysml` file of the project folder.
pub fn check_dir(root: &Path) -> Result<CheckReport, String> {
    let mut files = Vec::new();
    collect(root, root, &mut files)?;
    let (cfg, mut findings) = load_config(root);
    let (sidecar, _) = Sidecar::load(&Sidecar::path_for(root), root)?;
    findings.extend(check::check(&files, &sidecar, &cfg));
    Ok(CheckReport {
        files: files.len(),
        findings,
    })
}

/// `{file, range, severity, code, message}` as in the CLI envelope.
pub fn finding_json(f: &Finding) -> Value {
    let sev = match f.severity {
        Severity::Error => "error",
        Severity::Warning => "warning",
        Severity::Information => "information",
        Severity::Hint => "hint",
    };
    json!({
        "file": f.file,
        "range": {
            "start": {"line": f.line, "character": f.column},
            "end": {"line": f.line, "character": f.column},
        },
        "severity": sev,
        "code": f.code,
        "message": f.message,
    })
}
