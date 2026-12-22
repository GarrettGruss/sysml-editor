//! Formatting requests (D234, D238, D240): `textDocument/formatting`, `textDocument/rangeFormatting`
//! and `sysml/format`. Edits are computed from the server's text of the document (the open
//! buffer, never the disk), for the lines that change only.

use super::{canonical, path_under, same_path, Server};
use lsp_server::{Connection, Message, Notification};
use lsp_types::{Position, Range, TextEdit};
use serde_json::{json, Value};
use std::path::{Path, PathBuf};
use sysml_core::format::{format_text, FormatError, FormatOptions};
use sysml_core::manifest::FormatConfig;
use sysml_core::parser::Dialect;

fn utf16(s: &str) -> u32 {
    s.encode_utf16().count() as u32
}

/// The position at the start of line `n` (the end of the text when `n` is past the last line).
fn line_start(old: &[&str], n: usize) -> Position {
    if n < old.len() {
        Position::new(n as u32, 0)
    } else {
        match old.last() {
            Some(l) if !l.ends_with('\n') => Position::new(old.len() as u32 - 1, utf16(l)),
            _ => Position::new(old.len() as u32, 0),
        }
    }
}

/// Characters of a line that are not whitespace.
fn ink(line: &str) -> usize {
    line.chars().filter(|c| !c.is_whitespace()).count()
}

/// Changed line spans `(old_start, old_end, new_start, new_end)`. The formatter changes whitespace
/// only, so the lines are paired by the characters in between: a span is the fewest lines on both
/// sides that hold the same ones. Linear, and exact also when every line of a long file changes.
fn hunks(old: &[&str], new: &[&str]) -> Vec<(usize, usize, usize, usize)> {
    let mut out = Vec::new();
    let (mut i, mut j) = (0, 0);
    while i < old.len() || j < new.len() {
        let (a, b) = (i, j);
        match (old.get(i).map(|l| ink(l)), new.get(j).map(|l| ink(l))) {
            // A blank line removed, or added.
            (Some(0), Some(n)) if n > 0 => i += 1,
            (Some(n), Some(0)) if n > 0 => j += 1,
            (Some(mut o), Some(mut n)) => {
                (i, j) = (i + 1, j + 1);
                while o != n {
                    if o < n && i < old.len() {
                        o += ink(old[i]);
                        i += 1;
                    } else if n < o && j < new.len() {
                        n += ink(new[j]);
                        j += 1;
                    } else {
                        // Not the same characters: the rest is one span.
                        (i, j) = (old.len(), new.len());
                        break;
                    }
                }
            }
            _ => (i, j) = (old.len(), new.len()),
        }
        if old[a..i] != new[b..j] {
            out.push((a, i, b, j));
        }
    }
    out
}

/// The edits turning `old` into `new`, one per changed span of lines. With `lines` (first and last
/// line, 0-based, inclusive) only the edits that touch those lines are kept (D234).
pub fn line_edits(old: &str, new: &str, lines: Option<(u32, u32)>) -> Vec<TextEdit> {
    let (o, n): (Vec<&str>, Vec<&str>) = (
        old.split_inclusive('\n').collect(),
        new.split_inclusive('\n').collect(),
    );
    hunks(&o, &n)
        .into_iter()
        .filter(|&(os, oe, _, _)| {
            lines.is_none_or(|(a, b)| {
                let (first, last) = (os as u32, oe.max(os + 1) as u32 - 1);
                first <= b && last >= a
            })
        })
        .map(|(os, oe, ns, ne)| TextEdit {
            range: Range::new(line_start(&o, os), line_start(&o, oe)),
            new_text: n[ns..ne].concat(),
        })
        .collect()
}

/// The text without a byte order mark. The parser rejects one; an editor's buffer has none (the
/// editor writes it back on save), so edits must be positions in the text without it.
fn without_bom(text: &str) -> &str {
    text.strip_prefix('\u{feff}').unwrap_or(text)
}

fn dialect_of(key: &str) -> Dialect {
    Dialect::from_extension(key.rsplit('.').next().unwrap_or(""))
}

/// Indent of the request: the project's `[format] indent`, else the editor's `tabSize` and
/// `insertSpaces` (D237).
fn options_for(cfg: &FormatConfig, request: &Value) -> FormatOptions {
    if cfg.indent.is_some() {
        return FormatOptions::from_config(cfg);
    }
    let tab = request["options"]["tabSize"].as_u64();
    match (request["options"]["insertSpaces"].as_bool(), tab) {
        (Some(false), _) => FormatOptions::tab(),
        (_, Some(n)) if n > 0 => FormatOptions::spaces(n as usize),
        _ => FormatOptions::default(),
    }
}

fn describe(text: &str, e: &FormatError) -> String {
    match e {
        FormatError::Syntax { offset, message } => {
            let before = &text[..(*offset).min(text.len())];
            let line = before.matches('\n').count() + 1;
            let col = utf16(before.rsplit('\n').next().unwrap_or("")) + 1;
            format!("{line}:{col}: {message}")
        }
        FormatError::Internal(_) => e.to_string(),
    }
}

impl Server {
    /// The project root and `[format]` table of a file that may be formatted: one of the own files
    /// of its nearest project, or a file below a workspace folder without a manifest (the root is
    /// that folder then). `None` for dependencies, libraries, files a `[scope]` or a manifest that
    /// does not parse leaves unknown, and files outside every workspace folder (D240).
    fn own_format_config(&self, path: &Path) -> Option<(PathBuf, FormatConfig)> {
        let workspace = self
            .roots
            .iter()
            .filter(|r| path_under(path, r))
            .max_by_key(|r| r.as_os_str().len())?;
        let nearest = if self.no_project {
            None
        } else {
            path.parent()
                .and_then(sysml_core::project::find_project_root)
        };
        let (root, scope, format) = match nearest {
            None => (workspace.clone(), Default::default(), Default::default()),
            Some(m) => {
                let manifest = match self.projects.iter().find(|p| same_path(&p.root, &m)) {
                    Some(p) => p.project.manifest.clone()?,
                    None if self.in_dependency(path) => return None,
                    None => sysml_core::project::load_project(&m)?.manifest?,
                };
                (m, manifest.scope, manifest.format)
            }
        };
        let rel = path
            .strip_prefix(&root)
            .ok()?
            .to_string_lossy()
            .replace('\\', "/");
        let (folders, _) = rel.rsplit_once('/').unwrap_or(("", ""));
        let own = !folders.split('/').any(sysml_core::project::skipped_dir)
            && sysml_core::project::in_scope(&scope, &self.extra_exclude, &rel);
        own.then_some((root, format))
    }

    /// `textDocument/formatting` and `textDocument/rangeFormatting`.
    pub(super) fn format_edits(&self, params: &Value, range: bool) -> Value {
        let key = canonical(params["textDocument"]["uri"].as_str().unwrap_or(""));
        let cfg = self.paths.get(&key).and_then(|p| self.own_format_config(p));
        let (Some(text), Some((_, cfg))) = (self.text_of(&key), cfg) else {
            return json!([]);
        };
        let text = without_bom(text);
        let new = match format_text(text, dialect_of(&key), &options_for(&cfg, params)) {
            Ok(new) => {
                self.format_refused.borrow_mut().remove(&key);
                new
            }
            Err(e) => {
                // Told once until the file can be formatted again: with format on save every save
                // of a half-typed file asks.
                if self.format_refused.borrow_mut().insert(key.clone()) {
                    let name = key.rsplit('/').next().unwrap_or(&key);
                    self.format_messages.borrow_mut().push(format!(
                        "{} was not formatted: {}",
                        self.paths
                            .get(&key)
                            .and_then(|p| p.file_name())
                            .map_or(name.into(), |n| n.to_string_lossy()),
                        describe(text, &e)
                    ));
                }
                return json!([]);
            }
        };
        let lines = if range {
            let Some(r) = params
                .get("range")
                .and_then(|r| serde_json::from_value::<Range>(r.clone()).ok())
            else {
                return json!([]);
            };
            let end = if r.end.character == 0 && r.end.line > r.start.line {
                r.end.line - 1
            } else {
                r.end.line
            };
            Some((r.start.line, end))
        } else {
            None
        };
        serde_json::to_value(line_edits(text, &new, lines)).unwrap_or(json!([]))
    }

    /// Show the user why a formatting request gave no edits.
    pub(super) fn send_format_messages(&self, conn: &Connection) {
        for m in self.format_messages.borrow_mut().drain(..) {
            let _ = conn.sender.send(Message::Notification(Notification::new(
                "window/showMessage".to_string(),
                json!({"type": 2, "message": m}),
            )));
        }
    }

    /// `sysml/format`: the edits of every own file of the project (or workspace folder without a
    /// manifest) at `params.root`, from the open buffers, and the files skipped for a syntax error
    /// (D238). `checked` counts all of them. `version` is that of the open document the edits were
    /// made from, `null` for a closed file. `hash` is `hash_text` of the text the edits belong to
    /// (line endings as LF), so that the client can refuse edits of a text that is gone. A `root`
    /// below a manifest (a folder of a project opened alone) stands for that project.
    pub(super) fn format_project(&self, params: &Value) -> Value {
        let root = params["root"]
            .as_str()
            .map(|s| super::uri_to_path(s).unwrap_or_else(|| PathBuf::from(s)))
            .unwrap_or_default();
        let root = if self.no_project {
            root
        } else {
            sysml_core::project::find_project_root(&root).unwrap_or(root)
        };
        let (mut files, mut skipped, mut checked) = (Vec::new(), Vec::new(), 0);
        let mut keys: Vec<&String> = self.paths.keys().collect();
        keys.sort();
        for key in keys {
            let path = &self.paths[key];
            let Some(text) = self.text_of(key) else {
                continue;
            };
            let Some((own_root, cfg)) = self.own_format_config(path) else {
                continue;
            };
            if !same_path(&own_root, &root) {
                continue;
            }
            let text = without_bom(text);
            checked += 1;
            let uri = self
                .client_uri
                .get(key)
                .map_or_else(|| key.clone(), |u| u.to_string());
            let file = path
                .strip_prefix(&own_root)
                .unwrap_or(path)
                .to_string_lossy()
                .replace('\\', "/");
            match format_text(text, dialect_of(key), &options_for(&cfg, params)) {
                Ok(new) if new != text => files.push(json!({
                    "uri": uri,
                    "file": file,
                    "dirty": self.dirty.contains(key),
                    "version": self.versions.get(key),
                    "hash": sysml_core::edit::hash_text(&text.replace("\r\n", "\n")),
                    "edits": line_edits(text, &new, None),
                })),
                Ok(_) => {}
                Err(e) => skipped.push(json!({
                    "uri": uri,
                    "file": file,
                    "error": describe(text, &e),
                })),
            }
        }
        json!({"checked": checked, "files": files, "skipped": skipped})
    }
}

#[cfg(test)]
mod tests {
    use super::line_edits;

    fn apply(old: &str, edits: &[lsp_types::TextEdit]) -> String {
        // Apply bottom-up on a line-column map (ASCII texts in these tests).
        let mut text = old.to_string();
        let mut es: Vec<_> = edits.to_vec();
        es.sort_by_key(|e| std::cmp::Reverse((e.range.start.line, e.range.start.character)));
        for e in es {
            let off = |p: lsp_types::Position| {
                text.split_inclusive('\n')
                    .take(p.line as usize)
                    .map(str::len)
                    .sum::<usize>()
                    + p.character as usize
            };
            let (a, b) = (off(e.range.start), off(e.range.end));
            text.replace_range(a..b, &e.new_text);
        }
        text
    }

    #[test]
    fn edits_touch_changed_lines_only() {
        let old = "a\nb\n  c\nd\n";
        let new = "a\nb\nc\nd\n";
        let e = line_edits(old, new, None);
        assert_eq!(e.len(), 1);
        assert_eq!((e[0].range.start.line, e[0].range.end.line), (2, 3));
        assert_eq!(apply(old, &e), new);
    }

    #[test]
    fn range_keeps_only_touching_edits() {
        let old = " a\nb\n c\n";
        let new = "a\nb\nc\n";
        assert_eq!(line_edits(old, new, None).len(), 2);
        let e = line_edits(old, new, Some((2, 2)));
        assert_eq!(e.len(), 1);
        assert_eq!(e[0].range.start.line, 2);
    }

    #[test]
    fn missing_final_newline_and_splits() {
        let old = "x { a; b; }";
        let new = "x {\n    a;\n    b;\n}\n";
        let e = line_edits(old, new, None);
        assert_eq!(apply(old, &e), new);
        assert_eq!(e.len(), 1);
    }

    #[test]
    fn a_new_indent_in_a_long_file_stays_line_by_line() {
        let body = |unit: &str| {
            let m: String = (0..6000).map(|i| format!("{unit}part p{i};\n")).collect();
            format!("package P {{\n{m}}}\n")
        };
        let (old, new) = (body("  "), body("    "));
        let e = line_edits(&old, &new, Some((10, 12)));
        assert_eq!(e.len(), 3);
        assert_eq!((e[0].range.start.line, e[2].range.end.line), (10, 13));
        assert_eq!(line_edits(&old, &new, None).len(), 6000);
    }

    #[test]
    fn blank_lines_joined_braces_and_line_endings() {
        for (old, new, n) in [
            ("a\n\n\n\nb\n", "a\n\nb\n", 2),
            ("part def A\n{\n b;\n\n}", "part def A {\n    b;\n}\n", 4),
            ("a {b; c;}\nd  e\nf\n", "a {\n b;\n c;\n}\nd e\nf\n", 2),
            ("a\r\n  b\r\nc", "a\r\nb\r\nc\r\n", 2),
            ("\n \na\n\n", "a\n", 3),
        ] {
            let e = line_edits(old, new, None);
            assert_eq!(apply(old, &e), new, "{old:?}");
            assert_eq!(e.len(), n, "{old:?}");
        }
    }
}
