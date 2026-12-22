//! Formatting requests (D234, D238, D240): `textDocument/formatting`, `textDocument/rangeFormatting`
//! and `sysml/format`. Edits are computed from the server's text of the document (the open
//! buffer, never the disk), for the lines that change only.

use super::{canonical, path_under, Server};
use lsp_types::{Position, Range, TextEdit};
use serde_json::{json, Value};
use sysml_core::format::{format_text, FormatError, FormatOptions};
use sysml_core::manifest::FormatConfig;
use sysml_core::parser::Dialect;

/// Cells of the line diff table above which a changed region becomes one edit.
const MAX_DIFF_CELLS: usize = 4_000_000;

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

/// Changed line spans `(old_start, old_end, new_start, new_end)` between two line lists.
fn hunks(old: &[&str], new: &[&str]) -> Vec<(usize, usize, usize, usize)> {
    let mut pre = 0;
    while pre < old.len() && pre < new.len() && old[pre] == new[pre] {
        pre += 1;
    }
    let mut suf = 0;
    while suf < old.len() - pre
        && suf < new.len() - pre
        && old[old.len() - 1 - suf] == new[new.len() - 1 - suf]
    {
        suf += 1;
    }
    let (o, n) = (&old[pre..old.len() - suf], &new[pre..new.len() - suf]);
    if o.is_empty() && n.is_empty() {
        return Vec::new();
    }
    let whole = vec![(pre, pre + o.len(), pre, pre + n.len())];
    if o.is_empty() || n.is_empty() || o.len().saturating_mul(n.len()) > MAX_DIFF_CELLS {
        return whole;
    }
    // Longest common subsequence of the lines in between.
    let w = n.len() + 1;
    let mut t = vec![0u32; (o.len() + 1) * w];
    for i in (0..o.len()).rev() {
        for j in (0..n.len()).rev() {
            t[i * w + j] = if o[i] == n[j] {
                t[(i + 1) * w + j + 1] + 1
            } else {
                t[(i + 1) * w + j].max(t[i * w + j + 1])
            };
        }
    }
    let mut out: Vec<(usize, usize, usize, usize)> = Vec::new();
    let (mut i, mut j) = (0, 0);
    let mut open: Option<(usize, usize)> = None;
    while i < o.len() || j < n.len() {
        if i < o.len() && j < n.len() && o[i] == n[j] {
            if let Some((a, b)) = open.take() {
                out.push((pre + a, pre + i, pre + b, pre + j));
            }
            i += 1;
            j += 1;
            continue;
        }
        open.get_or_insert((i, j));
        if j >= n.len() || (i < o.len() && t[(i + 1) * w + j] >= t[i * w + j + 1]) {
            i += 1;
        } else {
            j += 1;
        }
    }
    if let Some((a, b)) = open {
        out.push((pre + a, pre + o.len(), pre + b, pre + n.len()));
    }
    out
}

/// The edits turning `old` into `new`, one per changed run of lines. With `lines` (first and last
/// line, 0-based, inclusive) only the edits that touch those lines are kept (D234).
pub fn line_edits(old: &str, new: &str, lines: Option<(u32, u32)>) -> Vec<TextEdit> {
    let (o, n): (Vec<&str>, Vec<&str>) = (
        old.split_inclusive('\n').collect(),
        new.split_inclusive('\n').collect(),
    );
    hunks(&o, &n)
        .into_iter()
        // A run that replaces lines one for one becomes one edit per line, so a range keeps
        // exactly the lines it touches.
        .flat_map(|h @ (os, oe, ns, _)| {
            if oe - os == h.3 - ns && oe - os > 1 {
                (0..oe - os)
                    .map(|k| (os + k, os + k + 1, ns + k, ns + k + 1))
                    .collect()
            } else {
                vec![h]
            }
        })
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
    /// The project a path belongs to: the deepest one whose root contains it.
    fn fmt_project_of(&self, path: &std::path::Path) -> Option<&super::ProjectState> {
        self.projects
            .iter()
            .filter(|p| path_under(path, &p.root))
            .max_by_key(|p| p.root.as_os_str().len())
    }

    /// The `[format]` table of the project of `key` when the file is one of the project's own
    /// files; `None` for dependencies, libraries and files outside every root (D240).
    fn own_format_config(&self, key: &str) -> Option<FormatConfig> {
        let path = self.paths.get(key)?;
        match self.fmt_project_of(path) {
            Some(p) => {
                let rel = path
                    .strip_prefix(&p.root)
                    .ok()?
                    .to_string_lossy()
                    .replace('\\', "/");
                sysml_core::project::in_scope(&p.scope(), &self.extra_exclude, &rel).then(|| {
                    p.project
                        .manifest
                        .as_ref()
                        .map(|m| m.format.clone())
                        .unwrap_or_default()
                })
            }
            None => self
                .roots
                .iter()
                .any(|r| path_under(path, r))
                .then(FormatConfig::default),
        }
    }

    /// `textDocument/formatting` and `textDocument/rangeFormatting`.
    pub(super) fn format_edits(&self, params: &Value, range: bool) -> Value {
        let key = canonical(params["textDocument"]["uri"].as_str().unwrap_or(""));
        let (Some(text), Some(cfg)) = (self.text_of(&key), self.own_format_config(&key)) else {
            return json!([]);
        };
        let Ok(new) = format_text(text, dialect_of(&key), &options_for(&cfg, params)) else {
            return json!([]);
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

    /// `sysml/format`: the edits of every own file of the project at `params.root`, from the
    /// open buffers, and the files skipped for a syntax error (D238).
    pub(super) fn format_project(&self, params: &Value) -> Value {
        let root = params["root"]
            .as_str()
            .map(|s| {
                url::Url::parse(s)
                    .ok()
                    .and_then(|u| u.to_file_path().ok())
                    .unwrap_or_else(|| std::path::PathBuf::from(s))
            })
            .unwrap_or_default();
        let (mut files, mut skipped) = (Vec::new(), Vec::new());
        let mut keys: Vec<&String> = self.paths.keys().collect();
        keys.sort();
        for key in keys {
            let path = &self.paths[key];
            let own = self
                .fmt_project_of(path)
                .is_some_and(|p| path_under(&p.root, &root) && path_under(&root, &p.root));
            if !own || self.own_format_config(key).is_none() {
                continue;
            }
            let (Some(text), Some(cfg)) = (self.text_of(key), self.own_format_config(key)) else {
                continue;
            };
            let uri = self
                .client_uri
                .get(key)
                .map_or_else(|| key.clone(), |u| u.to_string());
            match format_text(text, dialect_of(key), &options_for(&cfg, params)) {
                Ok(new) if new != *text => files.push(json!({
                    "uri": uri,
                    "file": path.strip_prefix(&root).unwrap_or(path).to_string_lossy().replace('\\', "/"),
                    "dirty": self.dirty.contains(key),
                    "edits": line_edits(text, &new, None),
                })),
                Ok(_) => {}
                Err(e) => skipped.push(json!({
                    "uri": uri,
                    "file": path.strip_prefix(&root).unwrap_or(path).to_string_lossy().replace('\\', "/"),
                    "error": describe(text, &e),
                })),
            }
        }
        json!({"files": files, "skipped": skipped})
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
}
