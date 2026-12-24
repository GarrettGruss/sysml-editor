//! Project manifest commands (D159, D160): `init`, `add`, `remove`, `lock`/`sync`, `tree` and
//! `project check`. The logic lives in `sysml-core` (manifest, project, resolver, lock); this
//! module only reads and writes files and renders output.

use crate::check_cmd::{io_error, usage};
use crate::commands::Outcome;
use crate::envelope::{EXIT_FINDINGS, EXIT_OK};
use serde_json::{json, Value};
use std::path::{Component, Path, PathBuf};
use sysml_core::init::{
    absolute, confine, dependencies_table, line_ends_of, resolve as resolve_init, write_files,
    ProjectContext, ProjectInit,
};
use sysml_core::lock::{
    check_lock, lock_from_resolution, read_lock, write_lock, CODE_LOCK_STALE, LOCK_FILE,
    STANDARD_LIBRARY,
};
use sysml_core::manifest::Manifest;
use sysml_core::manifest::{bundled_library, is_valid_project_name, parse_manifest, MANIFEST_FILE};
use sysml_core::project::{load_project, skipped_dir};
use sysml_core::resolver::{resolve_dependencies, PackageSource, Resolution};
use sysml_core::{Diagnostic, Position, Severity};
use toml_edit::{DocumentMut, InlineTable, Item, Value as TomlValue};

/// The folder commands work in (D159): the nearest ancestor of `given` with a `sysml.toml`, else
/// `given` unchanged, so folders without a manifest behave as before. `no_project` skips the
/// search. An explicit `--project DIR` (`explicit`) is used as given and is not searched upward (#702).
pub fn project_root(given: &Path, no_project: bool, explicit: bool) -> PathBuf {
    if no_project || explicit {
        return given.to_path_buf();
    }
    std::fs::canonicalize(given)
        .ok()
        .and_then(|c| sysml_core::project::find_project_root(&c))
        .unwrap_or_else(|| given.to_path_buf())
}

fn severity_name(s: Severity) -> &'static str {
    match s {
        Severity::Error => "error",
        Severity::Warning => "warning",
        Severity::Information => "information",
        Severity::Hint => "hint",
    }
}

fn diag_json(d: &Diagnostic) -> Value {
    json!({
        "file": MANIFEST_FILE,
        "range": {
            "start": {"line": d.start.line, "character": d.start.character},
            "end": {"line": d.end.line, "character": d.end.character},
        },
        "severity": severity_name(d.severity),
        "code": d.code,
        "message": d.message,
    })
}

fn diag_line(d: &Diagnostic) -> String {
    format!(
        "{MANIFEST_FILE}:{}:{} {} {} {}",
        d.start.line + 1,
        d.start.character + 1,
        severity_name(d.severity),
        d.code,
        d.message
    )
}

fn findings(diags: &[Diagnostic], data: Value, head: Option<String>) -> Outcome {
    let mut lines: Vec<String> = head.into_iter().collect();
    lines.extend(diags.iter().map(diag_line));
    Outcome {
        exit: EXIT_FINDINGS,
        data,
        diagnostics: diags.iter().map(diag_json).collect(),
        error: None,
        text: lines.join("\n"),
    }
}

fn top() -> Position {
    Position {
        line: 0,
        character: 0,
    }
}

fn stale(message: String) -> Diagnostic {
    Diagnostic {
        start: top(),
        end: top(),
        severity: Severity::Error,
        code: CODE_LOCK_STALE.to_string(),
        message,
    }
}

struct Loaded {
    root: PathBuf,
    text: String,
    manifest: Manifest,
}

/// Read the manifest of the project folder `ws`. `Err` is the outcome to return.
fn load(ws: &Path) -> Result<Loaded, Outcome> {
    let Some(p) = load_project(ws) else {
        return Err(usage(format!(
            "No {MANIFEST_FILE} at or above {}. Run `sysml init` to create one.",
            ws.display()
        )));
    };
    match p.manifest {
        Some(manifest) => Ok(Loaded {
            root: p.root,
            text: p.text,
            manifest,
        }),
        None => Err(findings(&p.diagnostics, json!({}), None)),
    }
}

// ---------------------------------------------------------------------------------- init

fn sanitize_name(raw: &str) -> String {
    let mut s: String = raw
        .to_lowercase()
        .chars()
        .map(|c| {
            if c.is_ascii_lowercase() || c.is_ascii_digit() || matches!(c, '.' | '_' | '-') {
                c
            } else {
                '-'
            }
        })
        .collect();
    s = s
        .trim_matches(|c: char| !(c.is_ascii_lowercase() || c.is_ascii_digit()))
        .to_string();
    if s.is_empty() {
        "project".to_string()
    } else {
        s
    }
}

fn pascal(name: &str) -> String {
    let s: String = name
        .split(|c: char| !c.is_ascii_alphanumeric())
        .filter(|p| !p.is_empty())
        .map(|p| {
            let mut cs = p.chars();
            cs.next()
                .map(|f| f.to_ascii_uppercase().to_string() + cs.as_str())
                .unwrap_or_default()
        })
        .collect();
    if s.chars().next().is_none_or(|c| c.is_ascii_digit()) {
        format!("P{s}")
    } else {
        s
    }
}

fn model_files(dir: &Path, rel: &str, out: &mut Vec<String>) {
    let Ok(rd) = std::fs::read_dir(dir) else {
        return;
    };
    let mut entries: Vec<_> = rd.flatten().collect();
    entries.sort_by_key(|e| e.file_name());
    for e in entries {
        let name = e.file_name().to_string_lossy().to_string();
        let r = if rel.is_empty() {
            name.clone()
        } else {
            format!("{rel}/{name}")
        };
        let Ok(t) = e.file_type() else { continue };
        if t.is_dir() {
            if !skipped_dir(&name) {
                model_files(&e.path(), &r, out);
            }
        } else if name.ends_with(".sysml") || name.ends_with(".kerml") {
            out.push(r);
        }
    }
}

/// `[scope].include` globs covering exactly the folders that hold model files.
fn infer_globs(files: &[String]) -> Vec<String> {
    let mut globs: Vec<String> = Vec::new();
    for f in files {
        let ext = f.rsplit('.').next().unwrap_or("sysml");
        let g = match f.split_once('/') {
            None => format!("*.{ext}"),
            Some((first, _)) => format!("{first}/**/*.{ext}"),
        };
        if !globs.contains(&g) {
            globs.push(g);
        }
    }
    globs.sort();
    globs
}

/// The extensions of `sysml init` (D275): the registered ones and what the user chose.
pub struct InitExtensions<'a> {
    pub registry: Vec<Box<dyn ProjectInit>>,
    pub with: &'a [String],
    pub without: &'a [String],
    pub dry_run: bool,
}

pub fn init(
    dir: &Path,
    name: Option<&str>,
    lib: bool,
    from_folder: bool,
    ext: &InitExtensions,
) -> Outcome {
    let dry_run = ext.dry_run;
    // The folder is made by the writer, so that an error leaves nothing behind.
    let abs = absolute(dir);
    let manifest_path = abs.join(MANIFEST_FILE);
    // A symbolic link that points nowhere is there too.
    if manifest_path.symlink_metadata().is_ok() {
        return usage(format!(
            "{} already exists; sysml init does not overwrite it. To set up an extension in this project run {}.",
            manifest_path.display(),
            crate::extension_init::commands(&ext.registry)
        ));
    }
    let name = match name {
        Some(n) if is_valid_project_name(n) => n.to_string(),
        Some(n) => {
            return usage(format!(
                "`{n}` is not a valid project name (lowercase letters, digits, `.`, `_` and `-`, starting with a letter or digit)."
            ))
        }
        None => sanitize_name(
            &abs.file_name()
                .map(|n| n.to_string_lossy().to_string())
                .unwrap_or_default(),
        ),
    };
    let mut existing = Vec::new();
    model_files(&abs, "", &mut existing);
    let mut text = format!(
        "[project]\nname = \"{name}\"\nversion = \"0.1.0\"\n\n[dependencies]\n# Add dependencies with `sysml add NAME`.\n"
    );
    if from_folder && !existing.is_empty() {
        let globs: Vec<String> = infer_globs(&existing)
            .iter()
            .map(|g| format!("\"{g}\""))
            .collect();
        text.push_str(&format!("\n[scope]\ninclude = [{}]\n", globs.join(", ")));
    }
    // Everything is planned and checked before anything is written (D275).
    let ctx = ProjectContext::new(&abs, &name, text.clone());
    let exts = match crate::extension_init::select(&ext.registry, &ctx, ext.with, ext.without) {
        Ok(e) => e,
        Err(e) => return usage(e),
    };
    let plans = match crate::extension_init::plan_all(&ctx, &exts) {
        Ok(p) => p,
        Err(e) => return usage(format!("{e}. Nothing was written.")),
    };
    let resolved = match resolve_init(&ctx, &plans, false) {
        Ok(r) => r,
        Err(e) => {
            // An extension must not keep somebody from creating a project: name the way round.
            let hint = plans
                .iter()
                .find(|p| e.0.starts_with(&format!("{}: ", p.extension)))
                .map(|p| format!(" `sysml init --without {}` leaves it out.", p.extension))
                .unwrap_or_default();
            return usage(format!("{e}. Nothing was written.{hint}"));
        }
    };
    let mut created = vec![MANIFEST_FILE.to_string()];
    let mut files = Vec::new();
    if existing.is_empty() {
        let pkg = pascal(&name);
        let body = if lib {
            format!("library package {pkg} {{\n    // Reusable definitions for projects that depend on {name}.\n}}\n")
        } else {
            format!("package {pkg} {{\n    // Model elements go here.\n}}\n")
        };
        match confine(&ctx, "model.sysml") {
            Ok(p) => files.push((p, body)),
            Err(e) => return usage(format!("{e}. Nothing was written.")),
        }
        created.push("model.sysml".to_string());
    }
    files.extend(resolved.writes.iter().cloned());
    // Last: while it is missing, `sysml init` can be run again after a failure.
    files.push((manifest_path, resolved.manifest.clone().unwrap_or(text)));
    if !dry_run {
        if let Err(f) = write_files(&files) {
            return io_error(f.message());
        }
    }
    let mut lines = vec![format!(
        "{} project `{name}` in {}: {}",
        if dry_run { "Would create" } else { "Created" },
        abs.display(),
        created.join(", ")
    )];
    lines.extend(crate::extension_init::text_of(&exts, &resolved, dry_run));
    Outcome {
        exit: EXIT_OK,
        data: json!({
            "root": abs.to_string_lossy(), "name": name, "library": lib, "created": created,
            "dryRun": dry_run,
            "extensions": crate::extension_init::json_of(&exts, &resolved),
        }),
        diagnostics: vec![],
        error: None,
        text: lines.join("\n"),
    }
}

// ------------------------------------------------------------------------ add / remove

fn resolve(root: &Path, m: &Manifest, lib: &[PathBuf]) -> Resolution {
    resolve_dependencies(root, m, lib)
}

/// Where `target` is, written relative to `base` with `/` separators.
fn relative_to(base: &Path, target: &Path) -> String {
    let base = std::fs::canonicalize(base).unwrap_or_else(|_| base.to_path_buf());
    let target = std::fs::canonicalize(target).unwrap_or_else(|_| target.to_path_buf());
    let b: Vec<Component> = base.components().collect();
    let t: Vec<Component> = target.components().collect();
    let common = b.iter().zip(&t).take_while(|(x, y)| x == y).count();
    let mut parts: Vec<String> = vec!["..".to_string(); b.len() - common];
    parts.extend(
        t[common..]
            .iter()
            .map(|c| c.as_os_str().to_string_lossy().to_string()),
    );
    if parts.is_empty() {
        ".".to_string()
    } else {
        parts.join("/")
    }
}

/// Resolve `dep` as an unconstrained dependency to find which version `add` should pin.
fn found_version(dep: &str, lib: &[PathBuf]) -> Result<String, Vec<Diagnostic>> {
    let text =
        format!("[project]\nname = \"x\"\nversion = \"0.0.0\"\n\n[dependencies]\n{dep} = \"*\"\n");
    let m = parse_manifest(&text)
        .manifest
        .expect("synthetic manifest is valid");
    let res = resolve(Path::new("."), &m, lib);
    match res.packages.iter().find(|p| p.name == dep) {
        Some(p) if res.diagnostics.is_empty() => Ok(p.version.clone()),
        _ => Err(res.diagnostics),
    }
}

/// Write the edited manifest and the lock after checking that the new manifest parses and its
/// dependencies resolve; nothing is written otherwise.
fn commit(ws: &Loaded, new_text: &str, lib: &[PathBuf], mut data: Value, head: String) -> Outcome {
    let parsed = parse_manifest(new_text);
    let Some(m) = parsed.manifest else {
        return findings(&parsed.diagnostics, data, None);
    };
    let res = resolve(&ws.root, &m, lib);
    if !res.diagnostics.is_empty() {
        data["written"] = json!(false);
        return findings(
            &res.diagnostics,
            data,
            Some("sysml.toml not changed".into()),
        );
    }
    if let Err(e) = std::fs::write(ws.root.join(MANIFEST_FILE), new_text) {
        return io_error(format!("{MANIFEST_FILE}: {e}"));
    }
    let lock = lock_from_resolution(&res);
    let lock_written = match write_lock(&ws.root, &lock) {
        Ok(w) => w,
        Err(e) => return io_error(format!("{LOCK_FILE}: {e}")),
    };
    data["written"] = json!(true);
    data["lockWritten"] = json!(lock_written);
    data["packages"] = packages_json(&res);
    let mut text = head;
    if lock_written {
        text.push_str(&format!("\nUpdated {LOCK_FILE}"));
    }
    Outcome {
        exit: EXIT_OK,
        data,
        diagnostics: vec![],
        error: None,
        text,
    }
}

pub fn add(
    ws: &Path,
    lib: &[PathBuf],
    dep: &str,
    path: Option<&Path>,
    version: Option<&str>,
) -> Outcome {
    let loaded = match load(ws) {
        Ok(l) => l,
        Err(o) => return o,
    };
    if !is_valid_project_name(dep) || dep == STANDARD_LIBRARY {
        return usage(format!(
            "`{dep}` cannot be a dependency name (the standard library is implicit)."
        ));
    }
    if let Some(v) = version {
        if sysml_core::manifest::parse_range(v).is_err() {
            return usage(format!(
                "`{v}` is not a version range in npm syntax, for example `^2.2.0` or `>=2.2 <3`."
            ));
        }
    }
    let rel_path = path.map(|p| relative_to(&loaded.root, p));
    let version_text = match (version, &rel_path) {
        (Some(v), _) => Some(v.to_string()),
        (None, Some(_)) => None,
        (None, None) => match found_version(dep, lib) {
            Ok(v) => Some(format!("^{v}")),
            Err(d) => return findings(&d, json!({"dependency": dep}), None),
        },
    };
    let mut doc: DocumentMut = match loaded.text.parse() {
        Ok(d) => d,
        Err(e) => return usage(format!("{MANIFEST_FILE}: {e}")),
    };
    let deps = dependencies_table(&mut doc);
    let suffix = deps
        .get(dep)
        .and_then(Item::as_value)
        .and_then(|v| v.decor().suffix().cloned());
    let mut value: TomlValue = match (&rel_path, &version_text) {
        (Some(p), v) => {
            let mut t = InlineTable::new();
            t.insert("path", p.as_str().into());
            if let Some(v) = v {
                t.insert("version", v.as_str().into());
            }
            TomlValue::InlineTable(t)
        }
        (None, Some(v)) => v.as_str().into(),
        (None, None) => unreachable!("a version is found or a path is given"),
    };
    if let Some(s) = suffix {
        value.decor_mut().set_suffix(s);
    }
    match deps.get_mut(dep) {
        // Keep the key with the comments above it.
        Some(item) => *item = Item::Value(value),
        None => {
            deps.insert(dep, Item::Value(value));
        }
    }
    let new_text = line_ends_of(&loaded.text, &doc.to_string());
    let data = json!({"dependency": dep, "version": version_text, "path": rel_path});
    let what = match (&rel_path, &version_text) {
        (Some(p), _) => format!("path `{p}`"),
        (None, Some(v)) => format!("`{v}`"),
        _ => String::new(),
    };
    commit(
        &loaded,
        &new_text,
        lib,
        data,
        format!("Added `{dep}` {what} to {MANIFEST_FILE}"),
    )
}

pub fn remove(ws: &Path, lib: &[PathBuf], dep: &str) -> Outcome {
    let loaded = match load(ws) {
        Ok(l) => l,
        Err(o) => return o,
    };
    let mut doc: DocumentMut = match loaded.text.parse() {
        Ok(d) => d,
        Err(e) => return usage(format!("{MANIFEST_FILE}: {e}")),
    };
    let present = doc
        .get("dependencies")
        .and_then(Item::as_table_like)
        .is_some_and(|t| t.contains_key(dep));
    if !present {
        return usage(format!("`{dep}` is not a dependency of this project."));
    }
    dependencies_table(&mut doc).remove(dep);
    commit(
        &loaded,
        &doc.to_string(),
        lib,
        json!({"dependency": dep}),
        format!("Removed `{dep}` from {MANIFEST_FILE}"),
    )
}

// ------------------------------------------------------------------------- lock / sync

fn source_name(s: PackageSource) -> &'static str {
    match s {
        PackageSource::Path => "path",
        PackageSource::Library => "library",
        PackageSource::Bundled => "bundled",
    }
}

fn packages_json(res: &Resolution) -> Value {
    let mut v: Vec<Value> = res
        .packages
        .iter()
        .map(|p| json!({"name": p.name, "version": p.version, "source": source_name(p.source)}))
        .collect();
    if let Some(s) = bundled_library(STANDARD_LIBRARY) {
        v.push(json!({"name": s.name, "version": s.version, "source": "bundled"}));
    }
    v.sort_by(|a, b| a["name"].as_str().cmp(&b["name"].as_str()));
    Value::Array(v)
}

/// `sysml lock` and `sysml sync` (D160, D172): both resolve, verify and write the lock file; no
/// cache is filled, so they do the same.
pub fn lock(ws: &Path, lib: &[PathBuf], locked: bool, frozen: bool) -> Outcome {
    let loaded = match load(ws) {
        Ok(l) => l,
        Err(o) => return o,
    };
    let existing = read_lock(&loaded.root);
    if frozen {
        let mut ds = Vec::new();
        match &existing {
            None => ds.push(stale(format!(
                "--frozen needs {LOCK_FILE}; run `sysml lock` first"
            ))),
            Some(Err(e)) => ds.push(stale(format!("{LOCK_FILE} is not valid: {e}"))),
            Some(Ok(l)) => {
                for d in &loaded.manifest.dependencies {
                    if l.find(&d.name).is_none() {
                        let mut s = stale(format!(
                            "`{}` is not in {LOCK_FILE} and --frozen forbids resolving it",
                            d.name
                        ));
                        s.start = d.key_range.start;
                        s.end = d.key_range.end;
                        ds.push(s);
                    }
                }
            }
        }
        if !ds.is_empty() {
            return findings(&ds, json!({"written": false}), None);
        }
    }
    let res = resolve(&loaded.root, &loaded.manifest, lib);
    if !res.diagnostics.is_empty() {
        return findings(&res.diagnostics, json!({"written": false}), None);
    }
    let lock = lock_from_resolution(&res);
    let packages = packages_json(&res);
    if locked || frozen {
        let mut ds = check_lock(&loaded.manifest, &res, existing.as_ref(), Severity::Error);
        let on_disk = std::fs::read_to_string(loaded.root.join(LOCK_FILE)).ok();
        if ds.is_empty() && on_disk.as_deref() != Some(lock.to_toml().as_str()) {
            ds.push(stale(format!(
                "{LOCK_FILE} would change; run `sysml lock` to update it"
            )));
        }
        if !ds.is_empty() {
            return findings(
                &ds,
                json!({"written": false, "packages": packages}),
                Some(format!("{LOCK_FILE} is out of date")),
            );
        }
        return Outcome {
            exit: EXIT_OK,
            data: json!({"written": false, "packages": packages}),
            diagnostics: vec![],
            error: None,
            text: format!("{LOCK_FILE} is up to date"),
        };
    }
    let written = match write_lock(&loaded.root, &lock) {
        Ok(w) => w,
        Err(e) => return io_error(format!("{LOCK_FILE}: {e}")),
    };
    let n = packages.as_array().map_or(0, Vec::len);
    Outcome {
        exit: EXIT_OK,
        data: json!({"written": written, "packages": packages}),
        diagnostics: vec![],
        error: None,
        text: if written {
            format!("Wrote {LOCK_FILE} ({n} packages)")
        } else {
            format!("{LOCK_FILE} is up to date ({n} packages)")
        },
    }
}

// ------------------------------------------------------------------------ tree / check

fn node(res: &Resolution, name: &str, stack: &mut Vec<String>) -> Value {
    let Some(p) = res.packages.iter().find(|p| p.name == name) else {
        return json!({"name": name, "version": null, "source": null, "dependencies": []});
    };
    let mut children = Vec::new();
    if !stack.contains(&p.name) {
        stack.push(p.name.clone());
        if let Some(m) = &p.manifest {
            for d in &m.dependencies {
                children.push(node(res, &d.name, stack));
            }
        }
        stack.pop();
    }
    json!({"name": p.name, "version": p.version, "source": source_name(p.source), "dependencies": children})
}

fn render(n: &Value, prefix: &str, last: bool, out: &mut Vec<String>) {
    let label = format!(
        "{} {} ({})",
        n["name"].as_str().unwrap_or(""),
        n["version"].as_str().unwrap_or("?"),
        n["source"].as_str().unwrap_or("unresolved")
    );
    out.push(format!(
        "{prefix}{}{label}",
        if last { "└── " } else { "├── " }
    ));
    let kids = n["dependencies"].as_array().cloned().unwrap_or_default();
    let next = format!("{prefix}{}", if last { "    " } else { "│   " });
    for (i, k) in kids.iter().enumerate() {
        render(k, &next, i + 1 == kids.len(), out);
    }
}

pub fn tree(ws: &Path, lib: &[PathBuf]) -> Outcome {
    let loaded = match load(ws) {
        Ok(l) => l,
        Err(o) => return o,
    };
    let res = resolve(&loaded.root, &loaded.manifest, lib);
    let m = &loaded.manifest;
    let mut stack = vec![m.project.name.clone()];
    let mut kids: Vec<Value> = m
        .dependencies
        .iter()
        .map(|d| node(&res, &d.name, &mut stack))
        .collect();
    if let Some(s) = bundled_library(STANDARD_LIBRARY).filter(|_| m.library.standard) {
        kids.push(json!({"name": s.name, "version": s.version, "source": "bundled", "implicit": true, "dependencies": []}));
    }
    let mut lines = vec![format!("{} {}", m.project.name, m.project.version)];
    for (i, k) in kids.iter().enumerate() {
        render(k, "", i + 1 == kids.len(), &mut lines);
    }
    let diags = res.diagnostics;
    if !diags.is_empty() {
        lines.extend(diags.iter().map(diag_line));
    }
    Outcome {
        exit: if diags.is_empty() {
            EXIT_OK
        } else {
            EXIT_FINDINGS
        },
        data: json!({"name": m.project.name, "version": m.project.version, "dependencies": kids}),
        diagnostics: diags.iter().map(diag_json).collect(),
        error: None,
        text: lines.join("\n"),
    }
}

/// `sysml export --kpar` (D157, D169, D171).
pub fn export(
    ws: &Path,
    kpar: bool,
    output: Option<&Path>,
    with_diagrams: bool,
    checksum: bool,
) -> Outcome {
    if !kpar {
        return usage("sysml export needs a format; use --kpar".to_string());
    }
    let loaded = match load(ws) {
        Ok(l) => l,
        Err(o) => return o,
    };
    let opts = sysml_core::kpar::KparOptions {
        with_diagrams,
        checksum,
        created: sysml_core::kpar::created_now(),
    };
    let x = match sysml_core::kpar::export_kpar(&loaded.root, &loaded.manifest, &opts) {
        Ok(x) => x,
        Err(e) => return io_error(e),
    };
    let p = &loaded.manifest.project;
    let out = output
        .map(Path::to_path_buf)
        .unwrap_or_else(|| loaded.root.join(format!("{}-{}.kpar", p.name, p.version)));
    if let Err(e) = std::fs::write(&out, &x.bytes) {
        return io_error(format!("cannot write {}: {e}", out.display()));
    }
    let mut lines = vec![format!(
        "wrote {} ({} files)",
        out.display(),
        x.entries.len()
    )];
    lines.extend(x.warnings.iter().map(|w| format!("warning: {w}")));
    Outcome {
        exit: EXIT_OK,
        data: json!({
            "path": out.to_string_lossy(),
            "entries": x.entries,
            "checksums": checksum,
            "withDiagrams": with_diagrams,
            "warnings": x.warnings,
        }),
        diagnostics: vec![],
        error: None,
        text: lines.join("\n"),
    }
}

fn import_diag(n: &sysml_core::kpar::ImportNote) -> Value {
    json!({
        "file": n.file,
        "range": {"start": {"line": 0, "character": 0}, "end": {"line": 0, "character": 0}},
        "severity": severity_name(n.severity),
        "code": n.code,
        "message": n.message,
    })
}

fn import_failure(notes: &[sysml_core::kpar::ImportNote]) -> Outcome {
    let mut lines: Vec<String> = notes
        .iter()
        .map(|n| format!("{} {}: {}", severity_name(n.severity), n.code, n.message))
        .collect();
    lines.push("nothing was written".to_string());
    Outcome {
        exit: EXIT_FINDINGS,
        data: json!({"imported": false}),
        diagnostics: notes.iter().map(import_diag).collect(),
        error: None,
        text: lines.join("\n"),
    }
}

/// Write the import into a staging folder beside `target`, then rename it into place, so a
/// failure leaves nothing behind.
fn write_import_atomically(
    target: &Path,
    imp: &sysml_core::kpar::KparImport,
) -> Result<(), String> {
    let parent = match target.parent() {
        Some(p) if !p.as_os_str().is_empty() => p.to_path_buf(),
        _ => PathBuf::from("."),
    };
    std::fs::create_dir_all(&parent).map_err(|e| format!("{}: {e}", parent.display()))?;
    let leaf = target
        .file_name()
        .map(|n| n.to_string_lossy().into_owned())
        .unwrap_or_else(|| imp.name.clone());
    let stage = parent.join(format!(".{leaf}.import-{}", std::process::id()));
    let _ = std::fs::remove_dir_all(&stage);
    let result = (|| -> Result<(), String> {
        std::fs::create_dir(&stage).map_err(|e| format!("{}: {e}", stage.display()))?;
        let write = |rel: &str, bytes: &[u8]| -> Result<(), String> {
            let p = stage.join(rel);
            if let Some(dir) = p.parent() {
                std::fs::create_dir_all(dir).map_err(|e| format!("{}: {e}", dir.display()))?;
            }
            std::fs::write(&p, bytes).map_err(|e| format!("{}: {e}", p.display()))
        };
        write(MANIFEST_FILE, imp.manifest_text.as_bytes())?;
        for (rel, b) in &imp.files {
            write(rel, b)?;
        }
        if target.is_dir() {
            // Checked empty by the caller. The folder is kept and filled, never deleted and renamed over, so
            // there is no moment without it (#702).
            for e in std::fs::read_dir(&stage).map_err(|e| format!("{}: {e}", stage.display()))? {
                let e = e.map_err(|e| format!("{}: {e}", stage.display()))?;
                let to = target.join(e.file_name());
                std::fs::rename(e.path(), &to).map_err(|e| format!("{}: {e}", to.display()))?;
            }
            return std::fs::remove_dir(&stage).map_err(|e| format!("{}: {e}", stage.display()));
        }
        std::fs::rename(&stage, target).map_err(|e| format!("{}: {e}", target.display()))
    })();
    if result.is_err() {
        let _ = std::fs::remove_dir_all(&stage);
    }
    result
}

/// `sysml import FILE.kpar [-d DIR]` (D168, D169): a new project folder from an archive.
pub fn import(file: &Path, dir: Option<&Path>, cwd: &Path) -> Outcome {
    let bytes = match std::fs::read(file) {
        Ok(b) => b,
        Err(e) => return io_error(format!("cannot read {}: {e}", file.display())),
    };
    let imp = match sysml_core::kpar::import_kpar(&bytes) {
        Ok(i) => i,
        Err(notes) => return import_failure(&notes),
    };
    let target = dir
        .map(|d| cwd.join(d))
        .unwrap_or_else(|| cwd.join(&imp.name));
    if target.exists() && !target.is_dir() {
        return usage(format!(
            "{} is a file; sysml import writes into a new or empty folder.",
            target.display()
        ));
    }
    if let Ok(mut rd) = std::fs::read_dir(&target) {
        if rd.next().is_some() {
            return usage(format!(
                "{} is not empty; sysml import writes into a new or empty folder.",
                target.display()
            ));
        }
    }
    let mut written = vec![MANIFEST_FILE.to_string()];
    written.extend(imp.files.iter().map(|(rel, _)| rel.clone()));
    if let Err(e) = write_import_atomically(&target, &imp) {
        return io_error(format!("{e}; nothing was written"));
    }
    let mut lines = vec![format!(
        "imported {} {} into {} ({} files)",
        imp.name,
        imp.version,
        target.display(),
        written.len()
    )];
    lines.extend(
        imp.notes
            .iter()
            .map(|n| format!("{} {}: {}", severity_name(n.severity), n.code, n.message)),
    );
    Outcome {
        exit: EXIT_OK,
        data: json!({
            "imported": true,
            "path": target.to_string_lossy(),
            "name": imp.name,
            "version": imp.version,
            "files": written,
            "dependencies": imp.dependencies,
            "skipped": imp.skipped,
        }),
        diagnostics: imp.notes.iter().map(import_diag).collect(),
        error: None,
        text: lines.join("\n"),
    }
}

/// `sysml project check`: manifest, resolution (D156) and lock freshness (warnings, as in
/// `sysml check`).
pub fn check(ws: &Path, lib: &[PathBuf]) -> Outcome {
    let Some(p) = load_project(ws) else {
        return usage(format!(
            "No {MANIFEST_FILE} at or above {}. Run `sysml init` to create one.",
            ws.display()
        ));
    };
    let mut diags = p.diagnostics.clone();
    let mut packages = json!([]);
    if let Some(m) = &p.manifest {
        let res = resolve(&p.root, m, lib);
        packages = packages_json(&res);
        diags.extend(res.diagnostics.clone());
        let lock = read_lock(&p.root);
        diags.extend(check_lock(m, &res, lock.as_ref(), Severity::Warning));
    }
    let errors = diags
        .iter()
        .filter(|d| d.severity == Severity::Error)
        .count();
    let warnings = diags.len() - errors;
    let mut lines: Vec<String> = diags.iter().map(diag_line).collect();
    lines.push(format!("{errors} errors, {warnings} warnings"));
    Outcome {
        exit: if errors > 0 { EXIT_FINDINGS } else { EXIT_OK },
        data: json!({"summary": {"errors": errors, "warnings": warnings}, "packages": packages}),
        diagnostics: diags.iter().map(diag_json).collect(),
        error: None,
        text: lines.join("\n"),
    }
}

/// `sysml export requirements PACKAGE --format md [-o FILE] [--matrix]` (#687): the specification
/// document, or with `--matrix` the verification matrix, as whole Markdown. Without `-o` it is printed.
pub fn export_requirements(
    ws: &Path,
    what: &[String],
    md: bool,
    matrix: bool,
    output: Option<&Path>,
) -> Outcome {
    if what.first().map(String::as_str) != Some("requirements") || what.len() != 2 {
        return usage(
            "usage: sysml export requirements PACKAGE --format md [-o FILE] [--matrix]".to_string(),
        );
    }
    if !md {
        return usage("sysml export requirements needs --format md".to_string());
    }
    let h = match crate::headless::load(ws, false, false) {
        Ok(h) => h,
        Err(e) => return io_error(e),
    };
    let ctx = sysml_core::tools::ToolContext {
        project: &h.project,
        trusted: true,
    };
    let at = sysml_core::kpar::created_now();
    let text = match sysml_core::tools::export_requirements(&ctx, &what[1], matrix, &at) {
        Ok(t) => t,
        Err(e) => {
            return Outcome {
                exit: EXIT_FINDINGS,
                data: json!({}),
                diagnostics: vec![],
                error: Some(e.clone()),
                text: e,
            }
        }
    };
    match output {
        Some(out) => {
            if let Err(e) = std::fs::write(out, &text) {
                return io_error(format!("cannot write {}: {e}", out.display()));
            }
            Outcome {
                exit: EXIT_OK,
                data: json!({"path": out.to_string_lossy(), "package": what[1], "matrix": matrix}),
                diagnostics: vec![],
                error: None,
                text: format!("wrote {}", out.display()),
            }
        }
        None => Outcome {
            exit: EXIT_OK,
            data: json!({"package": what[1], "matrix": matrix, "markdown": text}),
            diagnostics: vec![],
            error: None,
            text,
        },
    }
}
