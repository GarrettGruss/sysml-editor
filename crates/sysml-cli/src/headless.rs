//! Headless model access on disk (D136): load the workspace, plan with the core, apply a plan to
//! the files atomically and keep `.sysml/ids.json` in step. Server routing (#508) plugs in above
//! this layer: see `verbs::via_server`.

use serde_json::{json, Value};
use std::collections::BTreeSet;
use std::path::{Path, PathBuf};
use sysml_core::edit::LoadedDiagram;
use sysml_core::edit::{apply_edits, Plan, Project, SourceFile, TextEdit};
use sysml_core::ids::{reconcile, Ambiguity, FileInput, Sidecar};
use sysml_core::model::ElementTree;
use sysml_core::parser::{parse_with, Dialect};

pub struct Headless {
    pub root: PathBuf,
    pub project: Project,
    pub sidecar: Sidecar,
    /// IDs of the sidecar as it was on disk before this load.
    pub prev_ids: BTreeSet<String>,
    pub prev_tombstones: BTreeSet<String>,
    pub ambiguities: Vec<Ambiguity>,
}

fn walk(dir: &Path, out: &mut Vec<PathBuf>, exts: &[&str]) -> std::io::Result<()> {
    let mut entries: Vec<_> = std::fs::read_dir(dir)?.collect::<Result<_, _>>()?;
    entries.sort_by_key(|e| e.file_name());
    for e in entries {
        let p = e.path();
        let name = e.file_name().to_string_lossy().to_string();
        if p.is_dir() {
            if !name.starts_with('.') && name != "node_modules" && name != "target" {
                walk(&p, out, exts)?;
            }
        } else if p
            .extension()
            .and_then(|x| x.to_str())
            .is_some_and(|x| exts.contains(&x))
        {
            out.push(p);
        }
    }
    Ok(())
}

/// `canonicalize` without the `\\?\` verbatim prefix Windows adds, so paths compare with the
/// plain ones in file URIs.
pub fn canon(p: &Path) -> std::io::Result<PathBuf> {
    let c = std::fs::canonicalize(p)?;
    Ok(PathBuf::from(plain_path(&c.to_string_lossy())))
}

/// `\\?\c:\x` becomes `C:\x` (drive letter upper-cased, so VS Code's `c%3A` compares equal) and
/// `\\?\UNC\srv\share\x` becomes `\\srv\share\x`; other paths are unchanged.
pub fn plain_path(s: &str) -> String {
    let rest = if let Some(u) = s.strip_prefix(r"\\?\UNC\") {
        return format!(r"\\{u}");
    } else if let Some(r) = s.strip_prefix(r"\\?\") {
        r
    } else {
        s
    };
    let b = rest.as_bytes();
    if b.len() >= 2 && b[0].is_ascii_alphabetic() && b[1] == b':' {
        format!("{}{}", rest[..1].to_ascii_uppercase(), &rest[1..])
    } else {
        rest.to_string()
    }
}

pub fn rel(root: &Path, p: &Path) -> String {
    p.strip_prefix(root)
        .unwrap_or(p)
        .to_string_lossy()
        .replace('\\', "/")
}

pub fn uri_of(p: &Path) -> String {
    uri_of_str(&p.to_string_lossy())
}

/// `file:///C:/x` for a drive path, `file://srv/share/x` for a UNC path.
pub fn uri_of_str(p: &str) -> String {
    let s = p.replace('\\', "/");
    if s.starts_with("//") {
        format!("file:{s}")
    } else if s.starts_with('/') {
        format!("file://{s}")
    } else {
        format!("file:///{s}")
    }
}

pub fn path_of(uri: &str) -> PathBuf {
    let raw = uri.strip_prefix("file://").unwrap_or(uri);
    let b = raw.as_bytes();
    let mut out = Vec::new();
    let mut i = 0;
    while i < b.len() {
        if b[i] == b'%' && i + 3 <= b.len() {
            if let Ok(v) = u8::from_str_radix(&raw[i + 1..i + 3], 16) {
                out.push(v);
                i += 3;
                continue;
            }
        }
        out.push(b[i]);
        i += 1;
    }
    let s = String::from_utf8_lossy(&out).to_string();
    PathBuf::from(plain_path(drive_path(&s)))
}

/// `/C:/x` (the path part of a Windows file URI) becomes `C:/x`; other paths are unchanged.
pub fn drive_path(s: &str) -> &str {
    let b = s.as_bytes();
    if cfg!(windows) && b.len() >= 3 && b[0] == b'/' && b[1].is_ascii_alphabetic() && b[2] == b':' {
        &s[1..]
    } else {
        s
    }
}

fn now() -> u64 {
    sysml_core::ids::live::now_secs()
}

/// Load the workspace. `fresh` ignores the stored sidecar (all IDs minted again). With `write`
/// the reconciled sidecar is saved when it changed.
pub fn load(ws: &Path, fresh: bool, write: bool) -> Result<Headless, String> {
    let root = canon(ws).map_err(|e| format!("{}: {e}", ws.display()))?;
    let mut paths = Vec::new();
    walk(&root, &mut paths, &["sysml", "kerml"]).map_err(|e| format!("{}: {e}", root.display()))?;
    let mut files = Vec::new();
    let mut trees = Vec::new();
    for p in &paths {
        let text = std::fs::read_to_string(p).map_err(|e| format!("{}: {e}", p.display()))?;
        let dialect = Dialect::from_extension(p.extension().and_then(|e| e.to_str()).unwrap_or(""));
        trees.push(ElementTree::build(&parse_with(&text, dialect).cst));
        files.push(SourceFile {
            uri: uri_of(p),
            file: rel(&root, p),
            text,
        });
    }
    let sc_path = Sidecar::path_for(&root);
    let (prev, _warnings) = Sidecar::load(&sc_path, &root)?;
    let basis = if fresh {
        Sidecar::default()
    } else {
        prev.clone()
    };
    let inputs: Vec<FileInput> = files
        .iter()
        .zip(&trees)
        .map(|(f, t)| FileInput {
            file: &f.file,
            tree: t,
            source: &f.text,
        })
        .collect();
    let r = reconcile(&basis, &inputs, now())?;
    drop(inputs);
    if write && (!sc_path.exists() || r.sidecar.to_text() != prev.to_text()) {
        r.sidecar
            .save(&sc_path)
            .map_err(|e| format!("{}: {e}", sc_path.display()))?;
    }
    let mut diagrams = Vec::new();
    let mut dpaths = Vec::new();
    let _ = walk(&root, &mut dpaths, &["sysmld"]);
    for p in dpaths {
        if let Ok(t) = std::fs::read_to_string(&p) {
            diagrams.push(LoadedDiagram::new(uri_of(&p), t));
        }
    }
    let project = Project::new(&files, &r.sidecar).with_diagrams(diagrams);
    Ok(Headless {
        root,
        project,
        prev_ids: prev.elements.keys().cloned().collect(),
        prev_tombstones: prev.tombstones.keys().cloned().collect(),
        sidecar: r.sidecar,
        ambiguities: r.ambiguities,
    })
}

/// 0-based line and UTF-16 column of a byte offset.
pub fn line_col(text: &str, offset: usize) -> (usize, usize) {
    let mut o = offset.min(text.len());
    while !text.is_char_boundary(o) {
        o -= 1;
    }
    let before = &text[..o];
    let line = before.matches('\n').count();
    let start = before.rfind('\n').map_or(0, |i| i + 1);
    (line, text[start..o].encode_utf16().count())
}

fn range_json(text: &str, s: usize, e: usize) -> Value {
    let (sl, sc) = line_col(text, s);
    let (el, ec) = line_col(text, e);
    json!({"start": {"line": sl, "character": sc}, "end": {"line": el, "character": ec}})
}

/// `{file, range, newText}` for each edit and each new file of a plan.
pub fn changes_json(h: &Headless, plan: &Plan) -> Vec<Value> {
    let mut out = Vec::new();
    for e in &plan.edits {
        let (file, text) = h
            .project
            .doc_by_uri(&e.uri)
            .map_or((rel(&h.root, &path_of(&e.uri)), ""), |d| {
                (d.file.clone(), d.text.as_str())
            });
        out.push(
            json!({"file": file, "range": range_json(text, e.start, e.end), "newText": e.new_text}),
        );
    }
    for f in &plan.new_files {
        out.push(json!({"file": rel(&h.root, &path_of(&f.uri)), "range": range_json("", 0, 0), "newText": f.text}));
    }
    for d in &plan.diagram_updates {
        out.push(json!({"file": rel(&h.root, &path_of(&d.uri)), "range": range_json("", 0, 0), "newText": d.text}));
    }
    out
}

/// Write every changed file of a plan: all temp files first, then the renames.
pub fn apply(h: &Headless, plan: &Plan) -> Result<(), String> {
    let mut writes: Vec<(PathBuf, String)> = Vec::new();
    let mut uris: Vec<&str> = plan.edits.iter().map(|e| e.uri.as_str()).collect();
    uris.sort();
    uris.dedup();
    for uri in uris {
        let doc = h
            .project
            .doc_by_uri(uri)
            .ok_or_else(|| format!("The plan edits {uri}, which is not in the workspace."))?;
        let edits: Vec<&TextEdit> = plan.edits.iter().filter(|e| e.uri == uri).collect();
        writes.push((path_of(uri), apply_edits(&doc.text, &edits)?));
    }
    for f in &plan.new_files {
        let p = path_of(&f.uri);
        if f.create_only && p.exists() {
            return Err(format!("{} already exists.", rel(&h.root, &p)));
        }
        writes.push((p, f.text.clone()));
    }
    for d in &plan.diagram_updates {
        writes.push((path_of(&d.uri), d.text.clone()));
    }
    let mut tmps = Vec::new();
    for (p, text) in &writes {
        if let Some(dir) = p.parent() {
            std::fs::create_dir_all(dir).map_err(|e| format!("{}: {e}", dir.display()))?;
        }
        let name = p
            .file_name()
            .map(|n| n.to_string_lossy().to_string())
            .unwrap_or_default();
        let tmp = p.with_file_name(format!(".{name}.{}.tmp", std::process::id()));
        if let Err(e) = std::fs::write(&tmp, text) {
            for (t, _) in &tmps {
                let _ = std::fs::remove_file(t);
            }
            return Err(format!("{}: {e}", p.display()));
        }
        tmps.push((tmp, p.clone()));
    }
    for (tmp, p) in &tmps {
        std::fs::rename(tmp, p).map_err(|e| format!("{}: {e}", p.display()))?;
    }
    Ok(())
}

/// PascalCase kind of the CLI schema: `part` is `PartUsage`, `part def` is `PartDefinition`.
pub fn kind_name(e: &sysml_core::model::Element) -> String {
    let mut out = String::new();
    for w in e.kind.split_whitespace().filter(|w| *w != "def") {
        let mut c = w.chars();
        if let Some(f) = c.next() {
            out.extend(f.to_uppercase());
            out.push_str(c.as_str());
        }
    }
    if e.is_definition {
        out.push_str("Definition");
    } else if e.is_usage {
        out.push_str("Usage");
    }
    out
}

/// `Element` of the CLI schema for element `el` of document `doc` (index into `project.docs`);
/// `None` for an element without a qualified name or ID.
pub fn element_json(h: &Headless, doc: usize, el: usize) -> Option<Value> {
    let d = &h.project.docs[doc];
    let e = d.tree.elements.get(el)?;
    let qn = e.qualified_name.as_ref()?;
    let id = d.ids.get(el)?;
    Some(json!({
        "id": id,
        "kind": kind_name(e),
        "name": e.name,
        "qualifiedName": qn,
        "file": d.file,
        "range": range_json(&d.text, e.span.start, e.span.end),
    }))
}

/// Document and element index of the elements with a qualified name.
pub fn by_qualified_name(h: &Headless, qn: &str) -> Vec<(usize, usize)> {
    let mut out = Vec::new();
    for (di, d) in h.project.docs.iter().enumerate() {
        for (ei, e) in d.tree.elements.iter().enumerate() {
            if e.qualified_name.as_deref() == Some(qn) {
                out.push((di, ei));
            }
        }
    }
    out
}

/// Qualified name of the element with this ID.
pub fn qn_of_id(h: &Headless, id: &str) -> Option<String> {
    for d in &h.project.docs {
        if let Some(i) = d.ids.iter().position(|x| x == id) {
            return d.tree.elements[i].qualified_name.clone();
        }
    }
    None
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn verbatim_paths_become_plain() {
        assert_eq!(plain_path(r"\\?\c:\Users\x"), r"C:\Users\x");
        assert_eq!(plain_path(r"\\?\UNC\srv\share\x"), r"\\srv\share\x");
        assert_eq!(plain_path("/home/x"), "/home/x");
    }

    #[test]
    fn uris_of_drive_and_unc_paths() {
        assert_eq!(uri_of_str(r"C:\a\b"), "file:///C:/a/b");
        assert_eq!(uri_of_str(r"\\srv\share\a"), "file://srv/share/a");
        assert_eq!(uri_of_str("/a/b"), "file:///a/b");
    }
}
