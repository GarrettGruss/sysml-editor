//! `sysml fmt` (D238): format the project's own files in place, check them, or filter stdin.

use crate::check_cmd::{io_error, usage};
use crate::commands::Outcome;
use crate::envelope::{EXIT_FINDINGS, EXIT_OK};
use crate::headless;
use serde_json::json;
use std::io::{Read, Write};
use std::path::{Path, PathBuf};
use sysml_core::format::{format_text, FormatError, FormatOptions};
use sysml_core::ids::live::{now_secs, IdTable, Input};
use sysml_core::ids::Sidecar;
use sysml_core::manifest::{FormatConfig, Manifest};
use sysml_core::model::ElementTree;
use sysml_core::parser::{parse_with, Dialect};

const BOM: char = '\u{feff}';

/// A file the formatter changes: path, text before, text after.
type Changed = (PathBuf, String, String);

fn dialect_of(p: &Path) -> Dialect {
    Dialect::from_extension(p.extension().and_then(|e| e.to_str()).unwrap_or(""))
}

/// The manifest at `root`, if there is one. One that does not parse is an error: its `[scope]` is
/// not known.
fn config_of(root: &Path) -> Result<Option<Manifest>, String> {
    match sysml_core::project::load_project(root) {
        None => Ok(None),
        Some(p) => match p.manifest {
            Some(m) => Ok(Some(m)),
            None => Err(format!(
                "sysml.toml does not parse, so the project's own files are not known: {}",
                p.diagnostics
                    .first()
                    .map_or("unknown error", |d| d.message.as_str())
            )),
        },
    }
}

/// The files the formatter may touch, and the project's `[format]` table.
pub struct Own {
    /// Path below the root and the file it stands for (another one for a symbolic link).
    pub files: Vec<(PathBuf, PathBuf)>,
    pub format: FormatConfig,
}

/// The project's own files at `root` (canonical): `[scope]` applied, without nested projects,
/// and without links that lead out of the project. A file reached twice is listed once.
pub fn own_files(root: &Path) -> Result<Own, String> {
    let (scope, format) = match config_of(root)? {
        Some(m) => (m.scope, m.format),
        None => Default::default(),
    };
    let mut files: Vec<(PathBuf, PathBuf)> =
        sysml_core::project::collect_project_files(root, &scope, &[])
            .into_iter()
            .filter(|p| p.extension().is_some_and(|e| e == "sysml" || e == "kerml"))
            .filter_map(|p| headless::canon(&p).ok().map(|c| (p, c)))
            .filter(|(_, c)| c.starts_with(root))
            .collect();
    // The file itself before a link to it.
    files.sort_by(|a, b| (&a.1, a.0 != a.1, &a.0).cmp(&(&b.1, b.0 != b.1, &b.0)));
    files.dedup_by(|a, b| a.1 == b.1);
    files.sort();
    Ok(Own { files, format })
}

/// [`format_text`] for a file or stdin: a byte order mark is kept in front.
fn format_keeping_bom(
    text: &str,
    dialect: Dialect,
    opts: &FormatOptions,
) -> Result<String, FormatError> {
    match text.strip_prefix(BOM) {
        Some(t) => format_text(t, dialect, opts).map(|o| format!("{BOM}{o}")),
        None => format_text(text, dialect, opts),
    }
}

fn describe(text: &str, e: &FormatError) -> String {
    match e {
        FormatError::Syntax { offset, message } => {
            let (l, c) = headless::line_col(text, *offset);
            format!("{}:{}: {message}", l + 1, c + 1)
        }
        FormatError::Internal(_) => e.to_string(),
    }
}

fn run_stdin(ws: &Path, json_out: bool) -> Outcome {
    let mut text = String::new();
    if let Err(e) = std::io::stdin().read_to_string(&mut text) {
        return io_error(format!("stdin: {e}"));
    }
    let opts = match config_of(ws) {
        Ok(m) => m
            .map(|m| FormatOptions::from_config(&m.format))
            .unwrap_or_default(),
        Err(e) => return io_error(e),
    };
    match format_keeping_bom(&text, Dialect::SysML, &opts) {
        Ok(out) => {
            if json_out {
                return Outcome {
                    exit: EXIT_OK,
                    text: String::new(),
                    data: json!({"text": out}),
                    diagnostics: vec![],
                    error: None,
                };
            }
            let mut so = std::io::stdout();
            let _ = so.write_all(out.as_bytes());
            let _ = so.flush();
            Outcome {
                exit: EXIT_OK,
                text: String::new(),
                data: json!({}),
                diagnostics: vec![],
                error: None,
            }
        }
        Err(e) => Outcome {
            exit: EXIT_FINDINGS,
            text: String::new(),
            data: json!({}),
            diagnostics: vec![],
            error: Some(describe(&text, &e)),
        },
    }
}

/// The project root (canonical), the files a run on `paths` formats, and the `[format]` table; a
/// path that is not the project's own is refused.
pub fn select(
    ws: &Path,
    paths: &[PathBuf],
) -> Result<(PathBuf, Vec<PathBuf>, FormatConfig), Outcome> {
    let root = headless::canon(ws).map_err(|e| io_error(format!("{}: {e}", ws.display())))?;
    let Own { files: own, format } = own_files(&root).map_err(io_error)?;
    let mut list: Vec<PathBuf> = Vec::new();
    if paths.is_empty() {
        list = own.into_iter().map(|(p, _)| p).collect();
    } else {
        for p in paths {
            let abs = if p.is_absolute() {
                p.clone()
            } else {
                ws.join(p)
            };
            let Ok(c) = headless::canon(&abs) else {
                return Err(usage(format!("{} does not exist.", p.display())));
            };
            if c.is_dir() && c.starts_with(&root) {
                list.extend(
                    own.iter()
                        .filter(|(_, f)| f.starts_with(&c))
                        .map(|(f, _)| f.clone()),
                );
            } else if let Some((f, _)) = own.iter().find(|(_, f)| *f == c) {
                list.push(f.clone());
            } else {
                return Err(usage(format!(
                    "{} is not one of the own files of the project at {} (outside it, in a dependency or another project, or left out by [scope]). Nothing was formatted.{}",
                    p.display(),
                    root.display(),
                    crate::commands::project_hint(&c, &root)
                )));
            }
        }
        list.sort();
        list.dedup();
    }
    Ok((root, list, format))
}

pub fn run(ws: &Path, paths: &[PathBuf], check: bool, stdin: bool, json_out: bool) -> Outcome {
    if stdin {
        if !paths.is_empty() {
            return usage("--stdin takes no path.".into());
        }
        return run_stdin(ws, json_out);
    }
    let (root, list, format) = match select(ws, paths) {
        Ok(s) => s,
        Err(o) => return o,
    };
    let opts = FormatOptions::from_config(&format);
    let mut changed: Vec<Changed> = Vec::new();
    let mut skipped: Vec<(String, String)> = Vec::new();
    for f in &list {
        let rel = headless::rel(&root, f);
        let text = match std::fs::read_to_string(f) {
            Ok(t) => t,
            Err(e) => {
                skipped.push((rel, e.to_string()));
                continue;
            }
        };
        match format_keeping_bom(&text, dialect_of(f), &opts) {
            Ok(new) if new != text => changed.push((f.clone(), text, new)),
            Ok(_) => {}
            Err(e) => skipped.push((rel, describe(&text, &e))),
        }
    }
    if !check && !changed.is_empty() {
        match write_with_ids(&root, changed) {
            Ok((written, failed)) => {
                changed = written;
                skipped.extend(failed);
                skipped.sort();
            }
            Err(e) => return io_error(e),
        }
    }
    let changed_names: Vec<String> = changed.iter().map(|c| headless::rel(&root, &c.0)).collect();
    let mut lines: Vec<String> = changed_names
        .iter()
        .map(|n| format!("{} {n}", if check { "would change" } else { "formatted" }))
        .collect();
    lines.extend(skipped.iter().map(|(f, e)| format!("skipped {f}: {e}")));
    lines.push(format!(
        "{} checked, {} changed, {} skipped",
        list.len(),
        changed.len(),
        skipped.len()
    ));
    let bad = !skipped.is_empty() || (check && !changed.is_empty());
    Outcome {
        exit: if bad { EXIT_FINDINGS } else { EXIT_OK },
        text: lines.join("\n"),
        data: json!({
            "checked": list.len(),
            "changed": changed_names,
            "skipped": skipped.iter().map(|(f, e)| json!({"file": f, "error": e})).collect::<Vec<_>>(),
        }),
        diagnostics: vec![],
        error: None,
    }
}

/// Replace the text of one file: written aside with the file's permissions, then renamed over it,
/// so the file always holds the old or the new text. A symbolic link stays and its target is
/// replaced. Refused for a read-only file and for one that no longer holds `old`.
fn replace_file(path: &Path, old: &str, new: &str) -> Result<(), String> {
    let target = std::fs::canonicalize(path).map_err(|e| e.to_string())?;
    let meta = std::fs::metadata(&target).map_err(|e| e.to_string())?;
    // The rename needs only the folder to be writable, so the file is asked too.
    if meta.permissions().readonly() {
        return Err("the file is read-only".into());
    }
    std::fs::OpenOptions::new()
        .append(true)
        .open(&target)
        .map_err(|e| e.to_string())?;
    let nanos = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map_or(0, |d| d.subsec_nanos());
    let tmp = target.with_file_name(format!(
        ".{}.{}.{nanos:08x}.tmp",
        target
            .file_name()
            .map(|n| n.to_string_lossy())
            .unwrap_or_default(),
        std::process::id()
    ));
    let write = || -> Result<(), String> {
        let mut f = std::fs::OpenOptions::new()
            .write(true)
            .create_new(true)
            .open(&tmp)
            .map_err(|e| e.to_string())?;
        f.write_all(new.as_bytes())
            .and_then(|()| f.set_permissions(meta.permissions()))
            .and_then(|()| f.sync_all())
            .map_err(|e| e.to_string())?;
        drop(f);
        let now = std::fs::read(&target).map_err(|e| e.to_string())?;
        if now != old.as_bytes() && now != new.as_bytes() {
            return Err(
                "the file changed while it was being formatted; run `sysml fmt` again".into(),
            );
        }
        // Windows refuses the rename while another program has the file open for a moment.
        let mut attempt = 0;
        loop {
            match std::fs::rename(&tmp, &target) {
                Ok(()) => return Ok(()),
                Err(_) if cfg!(windows) && attempt < 4 => {
                    attempt += 1;
                    std::thread::sleep(std::time::Duration::from_millis(20 * attempt));
                }
                Err(e) => return Err(e.to_string()),
            }
        }
    };
    let r = write();
    if r.is_err() {
        let _ = std::fs::remove_file(&tmp);
    }
    r
}

/// The files written, and those not written with the reason.
type Written = (Vec<Changed>, Vec<(String, String)>);

/// Write the files, reconciling the IDs with the text before and after (D235). The sidecar is
/// only touched when the project already has one. The text before is reconciled for every file,
/// as `sysml check` does, so an element moved by hand between two files keeps its ID also when
/// only one of them is formatted; it is saved before the first write, so a run that is cut off
/// leaves IDs that still match. A file that cannot be written does not stop the others.
fn write_with_ids(root: &Path, changed: Vec<Changed>) -> Result<Written, String> {
    let sc_path = Sidecar::path_for(root);
    let save = |t: &mut IdTable| {
        let sc = t.settled(now_secs());
        if std::fs::read_to_string(&sc_path).is_ok_and(|text| text == sc.to_text()) {
            return Ok(());
        }
        sc.save(&sc_path)
            .map_err(|e| format!("{}: {e}", sc_path.display()))
    };
    let mut table = None;
    if sc_path.exists() {
        let (prev, _) = Sidecar::load(&sc_path, root)?;
        let mut t = IdTable::new(prev);
        let all = headless::model_files(root)?;
        let present = all.iter().map(|p| headless::rel(root, p)).collect();
        let texts: Vec<(String, Dialect, String)> = all
            .iter()
            .filter_map(|p| {
                let text = match changed.iter().find(|c| c.0 == *p) {
                    Some(c) => c.1.clone(),
                    None => std::fs::read_to_string(p).ok()?,
                };
                Some((headless::rel(root, p), dialect_of(p), text))
            })
            .collect();
        let stale = t.stale_files(&present);
        reconcile(&mut t, &texts, &stale)?;
        save(&mut t)?;
        table = Some(t);
    }
    let (mut written, mut failed) = (Vec::new(), Vec::new());
    for c in changed {
        match replace_file(&c.0, &c.1, &c.2) {
            Ok(()) => written.push(c),
            Err(e) => failed.push((headless::rel(root, &c.0), e)),
        }
    }
    if let Some(t) = table.as_mut() {
        let texts: Vec<(String, Dialect, String)> = written
            .iter()
            .map(|c| (headless::rel(root, &c.0), dialect_of(&c.0), c.2.clone()))
            .collect();
        reconcile(t, &texts, &[])?;
        save(t)?;
    }
    Ok((written, failed))
}

/// Reconcile the files (relative path, dialect, text); one with a syntax error keeps its entries
/// as they are.
fn reconcile(
    t: &mut IdTable,
    files: &[(String, Dialect, String)],
    stale: &[String],
) -> Result<(), String> {
    let trees: Vec<(&String, &String, ElementTree, bool)> = files
        .iter()
        .map(|(rel, dialect, text)| {
            let parse = parse_with(text, *dialect);
            let broken = !parse.is_clean();
            (rel, text, ElementTree::build(&parse.cst), broken)
        })
        .collect();
    let inputs: Vec<Input> = trees
        .iter()
        .map(|(rel, source, tree, broken)| Input {
            key: rel,
            rel,
            tree,
            source,
            broken: *broken,
        })
        .collect();
    t.update(&inputs, &[], stale, now_secs())
}

#[cfg(test)]
mod tests {
    use super::replace_file;

    #[test]
    fn a_file_that_changed_meanwhile_is_not_overwritten() {
        let dir = std::env::temp_dir().join(format!("sysml-fmt-replace-{}", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();
        let f = dir.join("a.sysml");
        std::fs::write(&f, "someone else").unwrap();
        let e = replace_file(&f, "old", "new").unwrap_err();
        assert!(e.contains("changed while"), "{e}");
        assert_eq!(std::fs::read_to_string(&f).unwrap(), "someone else");
        // Another `fmt` wrote the same result first: nothing is wrong.
        std::fs::write(&f, "new").unwrap();
        replace_file(&f, "old", "new").unwrap();
        assert_eq!(
            std::fs::read_dir(&dir).unwrap().count(),
            1,
            "no file left aside"
        );
        std::fs::remove_dir_all(&dir).unwrap();
    }
}
