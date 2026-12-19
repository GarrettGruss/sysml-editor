//! `.kpar` export (D157, D164, D169, D171): a ZIP with the project's own model files, a
//! `.project.json` mapped from `sysml.toml` and a generated `.meta.json`. Output is deterministic
//! for the same inputs and `created` value.

use crate::lock::sha256_label;
use crate::manifest::{
    bundled_library, bundled_projects, is_valid_project_name, parse_manifest, Manifest, Scope,
};
use crate::pipeline::parse_text;
use crate::project::collect_project_files;
use crate::Severity;
use semver::{Version, VersionReq};
use serde_json::{json, Map, Value};
use std::collections::BTreeMap;
use std::io::Write;
use std::path::Path;

pub const PROJECT_JSON: &str = ".project.json";
pub const META_JSON: &str = ".meta.json";
/// Project-relative path of the identifier sidecar (D154).
pub const IDS_FILE: &str = ".sysml/ids.json";

/// `metamodel` of `.meta.json` for a SysML project, as in the bundled release's `.meta.json`
/// files (KerML 1.1 10.3, Table 13, Note 3).
pub const METAMODEL_IRI: &str = "https://www.omg.org/spec/SysML/20250201";
/// `metamodel` for a project whose model files are all `.kerml` (one language per archive).
pub const KERML_METAMODEL_IRI: &str = "https://www.omg.org/spec/KerML/20250201";
/// `usage.resource` IRIs of the implicit standard library, as the bundled release's own
/// `.project.json` files name them. Domain libraries are not listed (their IRIs are TBR).
pub const STANDARD_LIBRARY_IRIS: &[&str] = &[
    "https://www.omg.org/spec/KerML/20250201/Semantic-Library.kpar",
    "https://www.omg.org/spec/KerML/20250201/Data-Type-Library.kpar",
    "https://www.omg.org/spec/KerML/20250201/Function-Library.kpar",
    "https://www.omg.org/spec/SysML/20250201/Systems-Library.kpar",
];
/// IRI of a path or bundled dependency (TBR, D164).
pub const PROJECT_IRI_PREFIX: &str = "urn:sysml-editor:project:"; // TBR
/// Checksum algorithm name for SHA-256 (KerML 1.1 10.3, Table 13, Note 6).
pub const CHECKSUM_ALGORITHM: &str = "SHA256";

#[derive(Debug, Clone)]
pub struct KparOptions {
    /// Include `.sysmld` diagrams and `.sysml/ids.json` (D169).
    pub with_diagrams: bool,
    /// Write SHA-256 checksums (D171); false for `--no-checksum`.
    pub checksum: bool,
    /// ISO 8601 UTC time for `created`, for example from [`created_now`].
    pub created: String,
}

#[derive(Debug, Clone)]
pub struct KparExport {
    pub bytes: Vec<u8>,
    /// Archive entry paths, in archive order.
    pub entries: Vec<String>,
    pub warnings: Vec<String>,
}

/// `YYYY-MM-DDTHH:MM:SSZ` for `secs` since the Unix epoch.
pub fn utc_iso(secs: u64) -> String {
    let days = (secs / 86_400) as i64;
    let rem = secs % 86_400;
    // Civil date from days since 1970-01-01 (Howard Hinnant's algorithm).
    let z = days + 719_468;
    let era = z.div_euclid(146_097);
    let doe = z.rem_euclid(146_097);
    let yoe = (doe - doe / 1460 + doe / 36_524 - doe / 146_096) / 365;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = doy - (153 * mp + 2) / 5 + 1;
    let m = if mp < 10 { mp + 3 } else { mp - 9 };
    let y = yoe + era * 400 + i64::from(m <= 2);
    format!(
        "{y:04}-{m:02}-{d:02}T{:02}:{:02}:{:02}Z",
        rem / 3600,
        rem % 3600 / 60,
        rem % 60
    )
}

/// Now in UTC; `SOURCE_DATE_EPOCH` is honoured (D157).
pub fn created_now() -> String {
    let secs = std::env::var("SOURCE_DATE_EPOCH")
        .ok()
        .and_then(|s| s.trim().parse::<u64>().ok())
        .unwrap_or_else(|| {
            std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .map(|d| d.as_secs())
                .unwrap_or(0)
        });
    utc_iso(secs)
}

/// `.project.json` mapped from the manifest, and warnings for what does not map (D157).
pub fn project_json(m: &Manifest) -> (Value, Vec<String>) {
    let p = &m.project;
    let mut warnings = Vec::new();
    let mut o = Map::new();
    o.insert("name".into(), json!(p.name));
    o.insert("version".into(), json!(p.version));
    if let Some(d) = &p.description {
        o.insert("description".into(), json!(d));
    }
    if let Some(l) = &p.license {
        o.insert("license".into(), json!(l));
    }
    if let Some(w) = &p.website {
        o.insert("website".into(), json!(w));
    }
    if !p.maintainers.is_empty() {
        o.insert("maintainer".into(), json!(p.maintainers));
    }
    if !p.topics.is_empty() {
        o.insert("topic".into(), json!(p.topics));
    }
    let mut usage: Vec<Value> = m
        .dependencies
        .iter()
        .map(|d| {
            let mut u = Map::new();
            u.insert(
                "resource".into(),
                json!(format!("{PROJECT_IRI_PREFIX}{}", d.name)),
            );
            if let Some(v) = &d.version_text {
                if v.contains(',') {
                    warnings.push(format!(
                        "dependency `{}`: range `{v}` is not a plain semver range and is written as is",
                        d.name
                    ));
                }
                u.insert("versionConstraint".into(), json!(v));
            } else if let Some(b) = bundled_library(&d.name) {
                u.insert("versionConstraint".into(), json!(format!("^{}", b.version)));
            }
            Value::Object(u)
        })
        .collect();
    if m.library.standard {
        for iri in STANDARD_LIBRARY_IRIS {
            usage.push(json!({ "resource": iri }));
        }
    }
    o.insert("usage".into(), Value::Array(usage));
    (Value::Object(o), warnings)
}

fn is_model_file(rel: &str) -> bool {
    rel.ends_with(".sysml") || rel.ends_with(".kerml")
}

fn rel_path(root: &Path, p: &Path) -> String {
    p.strip_prefix(root)
        .map(|r| {
            r.components()
                .map(|c| c.as_os_str().to_string_lossy())
                .collect::<Vec<_>>()
                .join("/")
        })
        .unwrap_or_default()
}

/// Names and short names of the root namespaces of each model file, mapped to the file (first
/// file in path order wins).
fn index_of(files: &[(String, Vec<u8>)]) -> BTreeMap<String, String> {
    let mut idx = BTreeMap::new();
    for (rel, bytes) in files.iter().filter(|(r, _)| is_model_file(r)) {
        let text = String::from_utf8_lossy(bytes);
        let ext = rel.rsplit('.').next().unwrap_or("sysml");
        let parsed = parse_text(&text, ext);
        for &r in &parsed.tree.roots {
            let e = parsed.tree.get(r);
            for n in [&e.name, &e.short_name].into_iter().flatten() {
                idx.entry(n.clone()).or_insert_with(|| rel.clone());
            }
        }
    }
    idx
}

/// `.meta.json` (D157, D171). `files` are all archive model files, project-relative.
pub fn meta_json(files: &[(String, Vec<u8>)], opts: &KparOptions) -> Value {
    let mut o = Map::new();
    o.insert("index".into(), json!(index_of(files)));
    o.insert("created".into(), json!(opts.created));
    let all_kerml = files
        .iter()
        .filter(|(r, _)| is_model_file(r))
        .all(|(r, _)| r.ends_with(".kerml"))
        && files.iter().any(|(r, _)| is_model_file(r));
    let metamodel = if all_kerml {
        KERML_METAMODEL_IRI
    } else {
        METAMODEL_IRI
    };
    o.insert("metamodel".into(), json!(metamodel));
    if opts.checksum {
        let mut sums = Map::new();
        for (rel, bytes) in files {
            let label = sha256_label(bytes);
            let hex = label.strip_prefix("sha256:").unwrap_or(&label);
            sums.insert(
                rel.clone(),
                // A list of checksum objects per path (Table 13).
                json!([{"value": hex, "algorithm": CHECKSUM_ALGORITHM}]),
            );
        }
        o.insert("checksum".into(), Value::Object(sums));
    }
    o.insert("includesDerived".into(), json!(false));
    o.insert("includesImplied".into(), json!(false));
    Value::Object(o)
}

/// Build the archive of the project at `root`.
pub fn export_kpar(root: &Path, m: &Manifest, opts: &KparOptions) -> Result<KparExport, String> {
    let mut files: Vec<(String, Vec<u8>)> = Vec::new();
    let mut paths = collect_project_files(root, &m.scope, &[]);
    if opts.with_diagrams {
        let diagrams = Scope {
            include: vec!["**/*.sysmld".to_string()],
            exclude: m.scope.exclude.clone(),
        };
        paths.extend(collect_project_files(root, &diagrams, &[]));
    }
    for p in paths {
        let rel = rel_path(root, &p);
        if !(is_model_file(&rel) || (opts.with_diagrams && rel.ends_with(".sysmld"))) {
            continue;
        }
        let bytes = std::fs::read(&p).map_err(|e| format!("cannot read {}: {e}", p.display()))?;
        files.push((rel, bytes));
    }
    if opts.with_diagrams {
        if let Ok(bytes) = std::fs::read(root.join(IDS_FILE)) {
            files.push((IDS_FILE.to_string(), bytes));
        }
    }
    files.sort_by(|a, b| a.0.cmp(&b.0));
    files.dedup_by(|a, b| a.0 == b.0);

    let (project, warnings) = project_json(m);
    let meta = meta_json(&files, opts);
    let pretty = |v: &Value| {
        let mut s = serde_json::to_string_pretty(v).unwrap_or_default();
        s.push('\n');
        s.into_bytes()
    };
    let mut all = vec![
        (PROJECT_JSON.to_string(), pretty(&project)),
        (META_JSON.to_string(), pretty(&meta)),
    ];
    all.extend(files);

    let mut buf = std::io::Cursor::new(Vec::new());
    let mut zip = zip::ZipWriter::new(&mut buf);
    let options = zip::write::SimpleFileOptions::default()
        .compression_method(zip::CompressionMethod::Deflated)
        .last_modified_time(zip::DateTime::default())
        .unix_permissions(0o644);
    let mut entries = Vec::new();
    for (rel, bytes) in &all {
        zip.start_file(rel.as_str(), options)
            .map_err(|e| e.to_string())?;
        zip.write_all(bytes).map_err(|e| e.to_string())?;
        entries.push(rel.clone());
    }
    zip.finish().map_err(|e| e.to_string())?;
    Ok(KparExport {
        bytes: buf.into_inner(),
        entries,
        warnings,
    })
}

/// A finding of [`import_kpar`], rendered by the CLI as a diagnostic on `file`.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ImportNote {
    pub file: String,
    pub severity: Severity,
    pub code: &'static str,
    pub message: String,
}

pub const CODE_KPAR_INVALID: &str = "kpar-invalid";
pub const CODE_KPAR_UNSAFE_PATH: &str = "kpar-unsafe-path";
pub const CODE_KPAR_CHECKSUM: &str = "kpar-checksum-mismatch";
pub const CODE_KPAR_UNSUPPORTED: &str = "kpar-unsupported-format";
pub const CODE_KPAR_NOT_MAPPED: &str = "kpar-not-mapped";
const CODE_DEP_UNRESOLVED: &str = "dependency-unresolved";

/// Upper bound of the expanded archive, against decompression bombs. Counted on the bytes
/// actually inflated, not on the sizes the archive declares.
const MAX_IMPORT_BYTES: u64 = 256 << 20;

/// The result of reading a `.kpar` (D168, D169): the project files to write and the report.
#[derive(Debug, Clone)]
pub struct KparImport {
    pub name: String,
    pub version: String,
    /// Generated `sysml.toml`.
    pub manifest_text: String,
    /// Project-relative files to write: model files, `.sysmld` diagrams and `.sysml/ids.json`.
    pub files: Vec<(String, Vec<u8>)>,
    /// Archive entries not imported (unsupported or unknown formats).
    pub skipped: Vec<String>,
    /// Names written to `[dependencies]`.
    pub dependencies: Vec<String>,
    pub notes: Vec<ImportNote>,
}

fn note(file: &str, severity: Severity, code: &'static str, message: String) -> ImportNote {
    ImportNote {
        file: file.to_string(),
        severity,
        code,
        message,
    }
}

fn warn(file: &str, code: &'static str, message: String) -> ImportNote {
    note(file, Severity::Warning, code, message)
}

/// Whether an archive entry path is safe to extract: relative, forward slashes, no `..`, no
/// `:` (drive letters, NTFS streams), no control characters and no empty or `.` components.
pub fn is_safe_entry_path(name: &str) -> bool {
    if name.is_empty()
        || name.starts_with('/')
        || name
            .chars()
            .any(|c| c == '\\' || c == ':' || c.is_control())
    {
        return false;
    }
    name.trim_end_matches('/')
        .split('/')
        .all(|c| !c.is_empty() && c != "." && c != ".." && !is_windows_reserved(c))
}

/// A path component Windows cannot create as a file: a device name (`CON`, `NUL`, `COM1` ...,
/// with or without an extension) or one ending in a dot or space (#702).
fn is_windows_reserved(component: &str) -> bool {
    if component.ends_with('.') || component.ends_with(' ') {
        return true;
    }
    let stem = component
        .split('.')
        .next()
        .unwrap_or("")
        .to_ascii_uppercase();
    let stem = stem.trim_end();
    matches!(stem, "CON" | "PRN" | "AUX" | "NUL")
        || (stem.len() == 4
            && (stem.starts_with("COM") || stem.starts_with("LPT"))
            && stem.as_bytes()[3].is_ascii_digit()
            && stem.as_bytes()[3] != b'0')
}

fn toml_str(s: &str) -> String {
    let mut o = String::from("\"");
    for c in s.chars() {
        match c {
            '"' => o.push_str("\\\""),
            '\\' => o.push_str("\\\\"),
            '\n' => o.push_str("\\n"),
            '\r' => o.push_str("\\r"),
            '\t' => o.push_str("\\t"),
            c if (c as u32) < 0x20 || c as u32 == 0x7f => {
                o.push_str(&format!("\\u{:04X}", c as u32))
            }
            c => o.push(c),
        }
    }
    o.push('"');
    o
}

fn toml_list(items: &[String]) -> String {
    let v: Vec<String> = items.iter().map(|i| toml_str(i)).collect();
    format!("[{}]", v.join(", "))
}

/// A valid manifest name from `raw`, or empty when none can be made.
fn sanitize_project_name(raw: &str) -> String {
    let mut out = String::new();
    for c in raw.to_lowercase().chars() {
        if c.is_ascii_lowercase() || c.is_ascii_digit() || matches!(c, '.' | '_' | '-') {
            out.push(c);
        } else if !out.ends_with('-') {
            out.push('-');
        }
    }
    let out = out
        .trim_matches(|c: char| !c.is_ascii_alphanumeric())
        .to_string();
    if is_valid_project_name(&out) {
        out
    } else {
        String::new()
    }
}

fn str_list(v: Option<&Value>) -> Vec<String> {
    match v {
        Some(Value::Array(a)) => a
            .iter()
            .filter_map(|x| x.as_str().map(str::to_string))
            .collect(),
        Some(Value::String(s)) => vec![s.clone()],
        _ => Vec::new(),
    }
}

fn read_entries(bytes: &[u8]) -> Result<BTreeMap<String, Vec<u8>>, Vec<ImportNote>> {
    read_entries_capped(bytes, MAX_IMPORT_BYTES)
}

/// Entry count from the ZIP end-of-central-directory record (None when not found).
fn declared_entry_count(bytes: &[u8]) -> Option<usize> {
    let start = bytes.len().checked_sub(22)?;
    let low = start.saturating_sub(u16::MAX as usize);
    (low..=start).rev().find_map(|i| {
        (bytes[i..i + 4] == [0x50, 0x4b, 0x05, 0x06])
            .then(|| u16::from_le_bytes([bytes[i + 10], bytes[i + 11]]) as usize)
    })
}

fn read_entries_capped(
    bytes: &[u8],
    cap: u64,
) -> Result<BTreeMap<String, Vec<u8>>, Vec<ImportNote>> {
    let invalid = |m: String| vec![note("", Severity::Error, CODE_KPAR_INVALID, m)];
    let mut zip = zip::ZipArchive::new(std::io::Cursor::new(bytes))
        .map_err(|e| invalid(format!("not a readable ZIP archive: {e}")))?;
    // The zip reader keeps one entry per name (the last), so a repeated name shows up as fewer
    // entries than the end-of-central-directory record declares.
    if let Some(declared) = declared_entry_count(bytes) {
        if declared != zip.len() && declared != u16::MAX as usize {
            return Err(invalid(format!(
                "archive has {declared} entries but {} distinct names: two entries share a name; archive rejected",
                zip.len()
            )));
        }
    }
    let mut entries = BTreeMap::new();
    let mut errors = Vec::new();
    let mut folded: BTreeMap<String, String> = BTreeMap::new();
    let mut total = 0u64;
    for i in 0..zip.len() {
        let mut f = zip
            .by_index(i)
            .map_err(|e| invalid(format!("cannot read archive entry {i}: {e}")))?;
        let name = f.name().unwrap_or_default().to_string();
        if !is_safe_entry_path(&name) {
            errors.push(note(
                &name,
                Severity::Error,
                CODE_KPAR_UNSAFE_PATH,
                format!(
                    "unsafe archive path `{name}` (absolute, `..`, backslash, `:` or control character); archive rejected"
                ),
            ));
            continue;
        }
        if f.is_symlink() {
            errors.push(note(
                &name,
                Severity::Error,
                CODE_KPAR_UNSAFE_PATH,
                format!("archive entry `{name}` is a symbolic link; archive rejected"),
            ));
            continue;
        }
        if f.is_dir() {
            continue;
        }
        let key = name.to_lowercase();
        if let Some(prev) = folded.insert(key, name.clone()) {
            errors.push(note(
                &name,
                Severity::Error,
                CODE_KPAR_UNSAFE_PATH,
                format!("archive entries `{prev}` and `{name}` name the same file (case-insensitive); archive rejected"),
            ));
            continue;
        }
        let remaining = cap - total;
        let mut buf = Vec::new();
        std::io::Read::read_to_end(&mut std::io::Read::take(&mut f, remaining + 1), &mut buf)
            .map_err(|e| invalid(format!("cannot read `{name}`: {e}")))?;
        total += buf.len() as u64;
        if total > cap {
            return Err(invalid(format!("archive expands past {} MiB", cap >> 20)));
        }
        entries.insert(name, buf);
    }
    // A file that is also the parent folder of another entry cannot be written.
    for name in entries.keys() {
        let mut prefix = String::new();
        for c in name
            .split('/')
            .collect::<Vec<_>>()
            .split_last()
            .map_or(&[][..], |(_, p)| p)
        {
            prefix.push_str(c);
            if let Some(file) = folded.get(&prefix.to_lowercase()) {
                errors.push(note(
                    name,
                    Severity::Error,
                    CODE_KPAR_UNSAFE_PATH,
                    format!("archive entry `{file}` is a file and also the folder of `{name}`; archive rejected"),
                ));
            }
            prefix.push('/');
        }
    }
    if errors.is_empty() {
        Ok(entries)
    } else {
        Err(errors)
    }
}

fn read_json(entries: &BTreeMap<String, Vec<u8>>, name: &str) -> Result<Value, Vec<ImportNote>> {
    let err = |m: String| vec![note(name, Severity::Error, CODE_KPAR_INVALID, m)];
    let b = entries
        .get(name)
        .ok_or_else(|| err(format!("archive has no top-level {name}")))?;
    let v = serde_json::from_slice::<Value>(b)
        .map_err(|e| err(format!("{name} is not valid JSON: {e}")))?;
    if v.is_object() {
        Ok(v)
    } else {
        Err(err(format!("{name} must be a JSON object")))
    }
}

/// Verify `index` paths and SHA-256 checksums of `.meta.json`; other algorithms are reported.
fn verify_meta(
    entries: &BTreeMap<String, Vec<u8>>,
    meta: &Value,
    notes: &mut Vec<ImportNote>,
) -> Vec<ImportNote> {
    let mut errors = Vec::new();
    if let Some(Value::Object(idx)) = meta.get("index") {
        for (sym, v) in idx {
            if let Some(path) = v.as_str().filter(|p| !entries.contains_key(*p)) {
                errors.push(note(
                    META_JSON,
                    Severity::Error,
                    CODE_KPAR_INVALID,
                    format!("index entry `{sym}` names `{path}`, which is not in the archive"),
                ));
            }
        }
    }
    if let Some(Value::Object(sums)) = meta.get("checksum") {
        for (path, list) in sums {
            let Some(bytes) = entries.get(path) else {
                errors.push(note(
                    META_JSON,
                    Severity::Error,
                    CODE_KPAR_CHECKSUM,
                    format!("checksum is given for `{path}`, which is not in the archive"),
                ));
                continue;
            };
            let list: Vec<&Value> = match list {
                Value::Array(a) => a.iter().collect(),
                other => vec![other],
            };
            for c in list {
                let algo = c["algorithm"].as_str().unwrap_or("");
                let want = c["value"].as_str().unwrap_or("");
                if !algo.eq_ignore_ascii_case(CHECKSUM_ALGORITHM)
                    && !algo.eq_ignore_ascii_case("SHA-256")
                {
                    notes.push(warn(
                        path,
                        CODE_KPAR_NOT_MAPPED,
                        format!("checksum algorithm `{algo}` is not verified"),
                    ));
                    continue;
                }
                let label = sha256_label(bytes);
                let got = label.strip_prefix("sha256:").unwrap_or(&label);
                if !got.eq_ignore_ascii_case(want) {
                    errors.push(note(
                        path,
                        Severity::Error,
                        CODE_KPAR_CHECKSUM,
                        format!("SHA-256 of `{path}` is {got}, .meta.json says {want}"),
                    ));
                }
            }
        }
    }
    errors
}

/// Dependencies from `usage` as `(name, TOML value)`, with the findings.
fn map_usage(project: &Value, notes: &mut Vec<ImportNote>) -> Vec<(String, String)> {
    let mut deps: Vec<(String, String)> = Vec::new();
    let Some(Value::Array(usage)) = project.get("usage") else {
        return deps;
    };
    for u in usage {
        let Some(res) = u["resource"].as_str() else {
            notes.push(warn(
                PROJECT_JSON,
                CODE_KPAR_NOT_MAPPED,
                "a usage entry has no resource and is skipped".into(),
            ));
            continue;
        };
        if STANDARD_LIBRARY_IRIS.contains(&res) {
            continue; // the implicit standard library (D153)
        }
        let constraint = u["versionConstraint"].as_str();
        let valid = constraint.filter(|c| VersionReq::parse(c).is_ok());
        if let (Some(c), None) = (constraint, valid) {
            notes.push(warn(
                PROJECT_JSON,
                CODE_KPAR_NOT_MAPPED,
                format!("version constraint `{c}` of `{res}` is not a semver range; not imported"),
            ));
        }
        let (dep, bundled) = match res.strip_prefix(PROJECT_IRI_PREFIX) {
            Some(n) => (n.to_string(), bundled_projects().any(|b| b.name == n)),
            None => {
                let last = res
                    .trim_end_matches('/')
                    .rsplit(['/', ':'])
                    .next()
                    .unwrap_or("");
                let last = last.strip_suffix(".kpar").unwrap_or(last);
                (sanitize_project_name(last), false)
            }
        };
        if !is_valid_project_name(&dep) {
            notes.push(warn(
                PROJECT_JSON,
                CODE_KPAR_NOT_MAPPED,
                format!("usage `{res}` has no usable dependency name and is skipped"),
            ));
            continue;
        }
        if deps.iter().any(|(n, _)| *n == dep) {
            notes.push(warn(
                PROJECT_JSON,
                CODE_KPAR_NOT_MAPPED,
                format!("dependency `{dep}` appears twice in usage; the first is kept"),
            ));
            continue;
        }
        if bundled {
            deps.push((dep, toml_str(valid.unwrap_or("*"))));
        } else {
            let mut spec = format!("{{ path = {}", toml_str(&format!("../{dep}")));
            if let Some(c) = valid {
                spec.push_str(&format!(", version = {}", toml_str(c)));
            }
            spec.push_str(" }");
            notes.push(warn(
                PROJECT_JSON,
                CODE_DEP_UNRESOLVED,
                format!(
                    "usage `{res}` is not a bundled project; `{dep}` is the placeholder path `../{dep}` (nothing is fetched from IRIs)"
                ),
            ));
            deps.push((dep, spec));
        }
    }
    deps
}

/// Read a `.kpar` (KerML 1.1 10.3): validates the two top-level files, the entry paths, the
/// `index` and the SHA-256 checksums, keeps `.sysml`/`.kerml` model files (D168) and `.sysmld`
/// diagrams with `.sysml/ids.json` (D169), and converts `.project.json` to a `sysml.toml`.
/// `Err` holds the blocking findings; nothing is to be written then.
pub fn import_kpar(bytes: &[u8]) -> Result<KparImport, Vec<ImportNote>> {
    let entries = read_entries(bytes)?;
    let project = read_json(&entries, PROJECT_JSON)?;
    let meta = read_json(&entries, META_JSON)?;
    let mut notes = Vec::new();
    let errors = verify_meta(&entries, &meta, &mut notes);
    if !errors.is_empty() {
        return Err(errors);
    }

    let mut files = Vec::new();
    let mut skipped = Vec::new();
    for (name, b) in &entries {
        if name == PROJECT_JSON || name == META_JSON {
            continue;
        }
        let lower = name.to_ascii_lowercase();
        if is_model_file(&lower) || lower.ends_with(".sysmld") || name == IDS_FILE {
            files.push((name.clone(), b.clone()));
            continue;
        }
        skipped.push(name.clone());
        if lower.ends_with(".json") || lower.ends_with(".xmi") {
            notes.push(warn(
                name,
                CODE_KPAR_UNSUPPORTED,
                format!("`{name}` is a .json or .xmi model file; only .sysml and .kerml are imported (skipped)"),
            ));
        } else {
            notes.push(warn(
                name,
                CODE_KPAR_NOT_MAPPED,
                format!("`{name}` is not a model file (skipped)"),
            ));
        }
    }

    let raw_name = project["name"].as_str().unwrap_or("");
    let mut name = sanitize_project_name(raw_name);
    if name != raw_name {
        if name.is_empty() {
            name = "imported".into();
        }
        notes.push(warn(
            PROJECT_JSON,
            CODE_KPAR_NOT_MAPPED,
            format!("project name `{raw_name}` is not a valid manifest name; using `{name}`"),
        ));
    }
    let raw_version = project["version"].as_str().unwrap_or("");
    let version = if Version::parse(raw_version).is_ok() {
        raw_version.to_string()
    } else {
        notes.push(warn(
            PROJECT_JSON,
            CODE_KPAR_NOT_MAPPED,
            format!("version `{raw_version}` is not semver; using `0.1.0`"),
        ));
        "0.1.0".to_string()
    };
    let mut text = format!(
        "[project]\nname = {}\nversion = {}\n",
        toml_str(&name),
        toml_str(&version)
    );
    for key in ["description", "license", "website"] {
        if let Some(v) = project[key].as_str() {
            text.push_str(&format!("{key} = {}\n", toml_str(v)));
        }
    }
    for (key, json_key) in [("maintainers", "maintainer"), ("topics", "topic")] {
        let l = str_list(project.get(json_key));
        if !l.is_empty() {
            text.push_str(&format!("{key} = {}\n", toml_list(&l)));
        }
    }
    let deps = map_usage(&project, &mut notes);
    text.push_str("\n[dependencies]\n");
    for (n, spec) in &deps {
        text.push_str(&format!("{n} = {spec}\n"));
    }
    let parsed = parse_manifest(&text);
    if parsed.manifest.is_none() {
        let mut e = vec![note(
            PROJECT_JSON,
            Severity::Error,
            CODE_KPAR_INVALID,
            "the generated sysml.toml is invalid".into(),
        )];
        e.extend(parsed.diagnostics.iter().map(|d| {
            note(
                PROJECT_JSON,
                Severity::Error,
                CODE_KPAR_INVALID,
                d.message.clone(),
            )
        }));
        return Err(e);
    }
    Ok(KparImport {
        name,
        version,
        manifest_text: text,
        files,
        skipped,
        dependencies: deps.into_iter().map(|(n, _)| n).collect(),
        notes,
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::manifest::parse_manifest;
    use std::io::Read;

    fn tmp(tag: &str) -> std::path::PathBuf {
        let d = std::env::temp_dir().join(format!("sysml-kpar-{tag}-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&d);
        std::fs::create_dir_all(&d).unwrap();
        d
    }

    fn setup(tag: &str) -> (std::path::PathBuf, Manifest) {
        let d = tmp(tag);
        let text = "[project]\nname = \"app\"\nversion = \"1.2.3\"\ndescription = \"An app\"\nlicense = \"MIT\"\nmaintainers = [\"Ann\"]\ntopics = [\"demo\"]\n\n[dependencies]\ndodaf = \"^2.2.0\"\n";
        std::fs::write(d.join("sysml.toml"), text).unwrap();
        std::fs::create_dir_all(d.join("model")).unwrap();
        std::fs::write(d.join("model/a.sysml"), "package A { part def X; }\n").unwrap();
        std::fs::write(d.join("model/b.sysml"), "package <b1> B;\n").unwrap();
        std::fs::create_dir_all(d.join("diagrams")).unwrap();
        std::fs::write(d.join("diagrams/v.sysmld"), "{}").unwrap();
        std::fs::create_dir_all(d.join(".sysml")).unwrap();
        std::fs::write(d.join(".sysml/ids.json"), "{}").unwrap();
        (d, parse_manifest(text).manifest.unwrap())
    }

    fn opts(with_diagrams: bool, checksum: bool) -> KparOptions {
        KparOptions {
            with_diagrams,
            checksum,
            created: "2026-01-02T03:04:05Z".into(),
        }
    }

    fn read(bytes: &[u8]) -> BTreeMap<String, Vec<u8>> {
        let mut z = zip::ZipArchive::new(std::io::Cursor::new(bytes.to_vec())).unwrap();
        let mut out = BTreeMap::new();
        for i in 0..z.len() {
            let mut f = z.by_index(i).unwrap();
            let mut b = Vec::new();
            f.read_to_end(&mut b).unwrap();
            out.insert(f.name().unwrap().to_string(), b);
        }
        out
    }

    #[test]
    fn utc_iso_formats() {
        assert_eq!(utc_iso(0), "1970-01-01T00:00:00Z");
        assert_eq!(utc_iso(1_709_164_800), "2024-02-29T00:00:00Z");
    }

    #[test]
    fn archive_round_trips_and_indexes() {
        let (d, m) = setup("rt");
        let x = export_kpar(&d, &m, &opts(false, true)).unwrap();
        let f = read(&x.bytes);
        assert_eq!(
            f.keys().cloned().collect::<Vec<_>>(),
            [
                ".meta.json",
                ".project.json",
                "model/a.sysml",
                "model/b.sysml"
            ]
        );
        assert_eq!(f["model/a.sysml"], b"package A { part def X; }\n");
        let p: Value = serde_json::from_slice(&f[PROJECT_JSON]).unwrap();
        assert_eq!(p["name"], "app");
        assert_eq!(p["maintainer"][0], "Ann");
        assert_eq!(
            p["usage"].as_array().unwrap().len(),
            1 + STANDARD_LIBRARY_IRIS.len()
        );
        assert_eq!(p["usage"][4]["resource"], STANDARD_LIBRARY_IRIS[3]);
        assert_eq!(p["usage"][0]["resource"], "urn:sysml-editor:project:dodaf");
        assert_eq!(p["usage"][0]["versionConstraint"], "^2.2.0");
        let meta: Value = serde_json::from_slice(&f[META_JSON]).unwrap();
        assert_eq!(meta["index"]["A"], "model/a.sysml");
        assert_eq!(meta["index"]["B"], "model/b.sysml");
        assert_eq!(meta["index"]["b1"], "model/b.sysml");
        assert_eq!(meta["created"], "2026-01-02T03:04:05Z");
        assert_eq!(meta["includesDerived"], false);
        assert_eq!(meta["metamodel"], METAMODEL_IRI);
    }

    #[test]
    fn deterministic() {
        let (d, m) = setup("det");
        let a = export_kpar(&d, &m, &opts(true, true)).unwrap();
        let b = export_kpar(&d, &m, &opts(true, true)).unwrap();
        assert_eq!(a.bytes, b.bytes);
    }

    #[test]
    fn checksums_default_and_opt_out() {
        let (d, m) = setup("sum");
        let f = read(&export_kpar(&d, &m, &opts(false, true)).unwrap().bytes);
        let meta: Value = serde_json::from_slice(&f[META_JSON]).unwrap();
        let want = sha256_label(b"package A { part def X; }\n");
        assert_eq!(
            meta["checksum"]["model/a.sysml"][0]["value"],
            want.trim_start_matches("sha256:")
        );
        assert_eq!(meta["checksum"]["model/a.sysml"][0]["algorithm"], "SHA256");
        let f = read(&export_kpar(&d, &m, &opts(false, false)).unwrap().bytes);
        let meta: Value = serde_json::from_slice(&f[META_JSON]).unwrap();
        assert!(meta.get("checksum").is_none());
    }

    #[test]
    fn diagrams_opt_in() {
        let (d, m) = setup("dia");
        let without = read(&export_kpar(&d, &m, &opts(false, true)).unwrap().bytes);
        assert!(!without.contains_key("diagrams/v.sysmld"));
        assert!(!without.contains_key(IDS_FILE));
        let with = read(&export_kpar(&d, &m, &opts(true, true)).unwrap().bytes);
        assert!(with.contains_key("diagrams/v.sysmld"));
        assert!(with.contains_key(IDS_FILE));
        let meta: Value = serde_json::from_slice(&with[META_JSON]).unwrap();
        assert!(meta["checksum"].get("diagrams/v.sysmld").is_some());
        assert!(meta["index"].get("v").is_none());
    }

    fn zip_of(entries: &[(&str, &[u8])]) -> Vec<u8> {
        let mut buf = std::io::Cursor::new(Vec::new());
        let mut zip = zip::ZipWriter::new(&mut buf);
        let o = zip::write::SimpleFileOptions::default();
        for (n, b) in entries {
            zip.start_file(*n, o).unwrap();
            zip.write_all(b).unwrap();
        }
        zip.finish().unwrap();
        buf.into_inner()
    }

    #[test]
    fn import_rejects_two_entries_with_the_same_name() {
        let mut z = zip_of(&[("a.sysml", b"package A;"), ("b.sysml", b"package B;")]);
        // Rename the second entry in its local header and central directory.
        let mut n = 0;
        let pat = b"b.sysml";
        let mut i = 0;
        while i + pat.len() <= z.len() {
            if &z[i..i + pat.len()] == pat {
                z[i] = b'a';
                n += 1;
            }
            i += 1;
        }
        assert_eq!(n, 2);
        let errs = read_entries(&z).unwrap_err();
        assert!(
            errs.iter()
                .any(|e| e.code == CODE_KPAR_INVALID && e.message.contains("share a name")),
            "{errs:?}"
        );
    }

    #[test]
    fn import_round_trips_an_export() {
        let (d, m) = setup("imp-rt");
        let x = export_kpar(&d, &m, &opts(true, true)).unwrap();
        let i = import_kpar(&x.bytes).unwrap();
        assert_eq!((i.name.as_str(), i.version.as_str()), ("app", "1.2.3"));
        assert_eq!(i.dependencies, ["dodaf"]);
        let again = parse_manifest(&i.manifest_text).manifest.unwrap();
        assert_eq!(again.project, m.project);
        assert_eq!(again.dependencies.len(), 1);
        assert_eq!(again.dependencies[0].name, "dodaf");
        assert_eq!(
            again.dependencies[0].version_text.as_deref(),
            Some("^2.2.0")
        );
        let names: Vec<&str> = i.files.iter().map(|(n, _)| n.as_str()).collect();
        assert_eq!(
            names,
            [
                ".sysml/ids.json",
                "diagrams/v.sysmld",
                "model/a.sysml",
                "model/b.sysml"
            ]
        );
        assert!(i.notes.is_empty(), "{:?}", i.notes);
        // Exporting the import gives the same files.
        let again_zip = export_kpar(&d, &again, &opts(true, true)).unwrap();
        assert_eq!(read(&again_zip.bytes), read(&x.bytes));
    }

    #[test]
    fn import_without_diagrams_skips_them() {
        let (d, m) = setup("imp-nodia");
        let x = export_kpar(&d, &m, &opts(false, true)).unwrap();
        let i = import_kpar(&x.bytes).unwrap();
        assert_eq!(i.files.len(), 2);
    }

    #[test]
    fn import_maps_usage_entries() {
        let proj = json!({
            "name": "My App", "version": "bad",
            "usage": [
                {"resource": STANDARD_LIBRARY_IRIS[0]},
                {"resource": "urn:sysml-editor:project:dodaf", "versionConstraint": "^2.2.0"},
                {"resource": "urn:sysml-editor:project:mine", "versionConstraint": "^1"},
                {"resource": "https://example.org/libs/Other-Lib.kpar", "versionConstraint": ">=1,<2 weird"},
            ]
        });
        let z = zip_of(&[
            (".project.json", proj.to_string().as_bytes()),
            (".meta.json", b"{}"),
        ]);
        let i = import_kpar(&z).unwrap();
        assert_eq!(i.name, "my-app");
        assert_eq!(i.version, "0.1.0");
        assert_eq!(i.dependencies, ["dodaf", "mine", "other-lib"]);
        let m = parse_manifest(&i.manifest_text).manifest.unwrap();
        assert_eq!(m.dependencies[1].path.as_deref(), Some("../mine"));
        let unresolved: Vec<_> = i
            .notes
            .iter()
            .filter(|n| n.code == "dependency-unresolved")
            .collect();
        assert_eq!(unresolved.len(), 2);
    }

    #[test]
    fn import_rejects_checksum_mismatch() {
        let (d, m) = setup("imp-sum");
        let x = export_kpar(&d, &m, &opts(false, true)).unwrap();
        let mut f = read(&x.bytes);
        f.insert("model/a.sysml".into(), b"package Tampered;\n".to_vec());
        let entries: Vec<(&str, &[u8])> =
            f.iter().map(|(k, v)| (k.as_str(), v.as_slice())).collect();
        let e = import_kpar(&zip_of(&entries)).unwrap_err();
        assert_eq!(e.len(), 1);
        assert_eq!(e[0].code, CODE_KPAR_CHECKSUM);
        assert_eq!(e[0].file, "model/a.sysml");
    }

    #[test]
    fn import_reports_unsupported_formats() {
        let z = zip_of(&[
            (".project.json", br#"{"name":"p","version":"1.0.0"}"#),
            (".meta.json", br#"{"index":{"P":"m.xmi"}}"#),
            ("m.xmi", b"<xmi/>"),
            ("m.json", b"{}"),
            ("a.kerml", b"package P;"),
            ("notes.txt", b"hi"),
        ]);
        let i = import_kpar(&z).unwrap();
        assert_eq!(i.files.len(), 1);
        assert_eq!(i.skipped, ["m.json", "m.xmi", "notes.txt"]);
        let unsupported = i
            .notes
            .iter()
            .filter(|n| n.code == CODE_KPAR_UNSUPPORTED)
            .count();
        assert_eq!(unsupported, 2);
    }

    #[test]
    fn reserved_windows_names_are_unsafe() {
        for bad in [
            "CON",
            "a/nul.txt",
            "Aux.sysml",
            "com1",
            "LPT9.x",
            "a/b.",
            "a /b",
        ] {
            assert!(!is_safe_entry_path(bad), "{bad}");
        }
        for ok in ["console.sysml", "a/com10.sysml", "lpt0", "model.sysml"] {
            assert!(is_safe_entry_path(ok), "{ok}");
        }
    }

    #[test]
    fn import_rejects_unsafe_paths() {
        for bad in [
            "../evil.sysml",
            "/abs.sysml",
            "a/../../b.sysml",
            "C:/x.sysml",
            "a\\b.sysml",
            "a:stream.sysml",
            "a\nb.sysml",
        ] {
            let z = zip_of(&[
                (".project.json", br#"{"name":"p","version":"1.0.0"}"#),
                (".meta.json", b"{}"),
                (bad, b"package X;"),
            ]);
            let e = import_kpar(&z).unwrap_err();
            assert_eq!(e[0].code, CODE_KPAR_UNSAFE_PATH, "{bad}");
        }
        assert!(is_safe_entry_path("a/b.sysml"));
    }

    #[test]
    fn import_rejects_colliding_entries_and_symlinks() {
        let head: [(&str, &[u8]); 2] = [
            (".project.json", br#"{"name":"p","version":"1.0.0"}"#),
            (".meta.json", b"{}"),
        ];
        for pair in [["A.sysml", "a.sysml"], ["m.sysml", "m.sysml/x.sysml"]] {
            let mut e: Vec<(&str, &[u8])> = head.to_vec();
            e.push((pair[0], b"package A;"));
            e.push((pair[1], b"package B;"));
            let err = import_kpar(&zip_of(&e)).unwrap_err();
            assert_eq!(err[0].code, CODE_KPAR_UNSAFE_PATH, "{pair:?}");
        }
        let mut buf = std::io::Cursor::new(Vec::new());
        let mut zip = zip::ZipWriter::new(&mut buf);
        let o = zip::write::SimpleFileOptions::default();
        for (n, b) in head {
            zip.start_file(n, o).unwrap();
            zip.write_all(b).unwrap();
        }
        zip.add_symlink("link.sysml", "/etc/passwd", o).unwrap();
        zip.finish().unwrap();
        let err = import_kpar(&buf.into_inner()).unwrap_err();
        assert_eq!(err[0].code, CODE_KPAR_UNSAFE_PATH);
    }

    #[test]
    fn import_caps_the_inflated_size() {
        let big = vec![0u8; (1 << 20) + 1];
        let z = zip_of(&[
            (".project.json", br#"{"name":"p","version":"1.0.0"}"#),
            (".meta.json", b"{}"),
            ("a.sysml", &big),
            ("b.sysml", &big),
        ]);
        let err = read_entries_capped(&z, 2 << 20).unwrap_err();
        assert!(err[0].message.contains("expands past"), "{err:?}");
        assert!(read_entries_capped(&z, 3 << 20).is_ok());
    }

    #[test]
    fn import_needs_the_top_level_files_and_index_targets() {
        let e = import_kpar(&zip_of(&[("a.sysml", b"")])).unwrap_err();
        assert_eq!(e[0].code, CODE_KPAR_INVALID);
        let z = zip_of(&[
            (".project.json", br#"{"name":"p","version":"1.0.0"}"#),
            (".meta.json", br#"{"index":{"P":"gone.sysml"}}"#),
        ]);
        assert_eq!(import_kpar(&z).unwrap_err()[0].code, CODE_KPAR_INVALID);
        assert!(import_kpar(b"not a zip").is_err());
    }
}
