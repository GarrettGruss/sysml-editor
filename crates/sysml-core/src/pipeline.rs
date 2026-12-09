//! Loading and parsing workspace files for the incremental pipeline (design D130): parallel cold
//! indexing with the per-file parse cache. The reverse index and the partial re-resolution live
//! in [`crate::workspace`]; validation of the affected documents is
//! [`crate::validate::validate_document_with`].

use crate::cache::{FileStamp, ParseCache, Parsed};
use crate::model::ElementTree;
use crate::parser::{parse_with, Dialect};
use rayon::prelude::*;
use std::path::PathBuf;

/// Parse `text` of a file with extension `ext` (`sysml` or `kerml`).
pub fn parse_text(text: &str, ext: &str) -> Parsed {
    let parsed = parse_with(text, Dialect::from_extension(ext));
    Parsed {
        tree: ElementTree::build(&parsed.cst),
        errors: parsed.errors,
    }
}

/// A workspace file read from disk and parsed (or taken from the cache).
pub struct LoadedFile {
    pub key: String,
    pub path: PathBuf,
    pub text: String,
    pub parsed: Parsed,
    pub from_cache: bool,
}

/// Read and parse one file; the cache is consulted and refreshed when given.
pub fn load_file(
    key: &str,
    path: &std::path::Path,
    cache: Option<&ParseCache>,
) -> Option<LoadedFile> {
    let text = std::fs::read_to_string(path).ok()?;
    let stamp = FileStamp::of(path);
    if let (Some(c), Some(st)) = (cache, stamp) {
        if let Some(parsed) = c.get(path, st, &text) {
            return Some(LoadedFile {
                key: key.to_string(),
                path: path.to_path_buf(),
                text,
                parsed,
                from_cache: true,
            });
        }
    }
    let ext = path.extension().and_then(|e| e.to_str()).unwrap_or("");
    let parsed = parse_text(&text, ext);
    if let (Some(c), Some(st)) = (cache, stamp) {
        c.put(path, st, &text, &parsed);
    }
    Some(LoadedFile {
        key: key.to_string(),
        path: path.to_path_buf(),
        text,
        parsed,
        from_cache: false,
    })
}

/// Read and parse many files on all cores, in input order. Unreadable files are skipped.
pub fn load_files(files: &[(String, PathBuf)], cache: Option<&ParseCache>) -> Vec<LoadedFile> {
    files
        .par_iter()
        .filter_map(|(key, path)| load_file(key, path, cache))
        .collect()
}
