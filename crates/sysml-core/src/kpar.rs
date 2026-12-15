//! `.kpar` export (D157, D164, D169, D171): a ZIP with the project's own model files, a
//! `.project.json` mapped from `sysml.toml` and a generated `.meta.json`. Output is deterministic
//! for the same inputs and `created` value.

use crate::lock::sha256_label;
use crate::manifest::{bundled_library, Manifest, Scope};
use crate::pipeline::parse_text;
use crate::project::collect_project_files;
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
}
