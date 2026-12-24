//! The incremental pipeline (design D130): the workspace plus the current text and syntax errors
//! of each document, and the resolver memo of the current workspace revision. A change reparses
//! only the changed document, re-indexes only its share of the name indexes, and reports the
//! documents whose diagnostics may change (the document and its dependents from the
//! name-to-files reverse index).

use crate::assist::{complete_with, Completions};
use crate::cache::Parsed;
use crate::model::names::split_qualified;
use crate::model::ElementTree;
use crate::parser::ParseError;
use crate::pipeline::{parse_text, LoadedFile};
use crate::resolve::{Resolver, ResolverMemo};
use crate::validate::{validate_document_with, Diagnostic};
use crate::workspace::Workspace;
use std::cell::RefCell;
use std::collections::HashMap;

/// Names of the metadata tags (`#Tag`, `@Tag`) and of the `about` elements `tree` writes, by segment. The tree does not hold
/// them, yet `model/documents` resolves them.
fn tag_references(tree: &ElementTree, text: &str) -> Vec<String> {
    let mut out = Vec::new();
    for e in &tree.elements {
        let Some(src) = text.get(e.span.start..e.span.end) else {
            continue;
        };
        for tag in crate::tools::tag_names(src, &e.kind) {
            out.extend(split_qualified(&tag));
        }
        if e.kind == "metadata" {
            for name in crate::tools::about_names(src) {
                out.extend(split_qualified(&name));
            }
        }
    }
    out
}

pub struct Engine {
    pub ws: Workspace,
    texts: HashMap<String, String>,
    errors: HashMap<String, Vec<ParseError>>,
    memo: RefCell<Option<ResolverMemo>>,
}

impl Engine {
    pub fn new(ws: Workspace) -> Engine {
        Engine {
            ws,
            texts: HashMap::new(),
            errors: HashMap::new(),
            memo: RefCell::new(None),
        }
    }

    /// Index loaded files in one pass (cold start).
    pub fn add_loaded(&mut self, files: Vec<LoadedFile>) {
        let mut docs = Vec::with_capacity(files.len());
        let mut tags = Vec::new();
        for f in files {
            tags.push((f.key.clone(), tag_references(&f.parsed.tree, &f.text)));
            self.texts.insert(f.key.clone(), f.text);
            self.errors.insert(f.key.clone(), f.parsed.errors);
            docs.push((f.key, f.parsed.tree));
        }
        self.ws.add_documents(docs);
        for (key, names) in tags {
            self.ws.add_references(&key, names);
        }
    }

    /// Install an already parsed document (for example one read from the cache). Returns the
    /// keys whose diagnostics may change: the document itself and its dependents.
    pub fn set_parsed(&mut self, key: &str, text: String, parsed: Parsed) -> Vec<String> {
        let tags = tag_references(&parsed.tree, &text);
        self.texts.insert(key.to_string(), text);
        self.errors.insert(key.to_string(), parsed.errors);
        let (slot, deps) = self.ws.update_document(key, parsed.tree);
        self.ws.add_references(key, tags);
        std::iter::once(slot)
            .chain(deps)
            .map(|s| self.ws.uri(s).to_string())
            .collect()
    }

    /// Replace the text of `key`: reparse that one document only.
    pub fn set_text(&mut self, key: &str, text: String) -> Vec<String> {
        let ext = key.rsplit('.').next().unwrap_or("");
        let parsed = parse_text(&text, ext);
        self.set_parsed(key, text, parsed)
    }

    /// Forget `key`. Returns the dependents that may be affected.
    pub fn remove(&mut self, key: &str) -> Vec<String> {
        self.texts.remove(key);
        self.errors.remove(key);
        let deps = self.ws.take_document(key);
        deps.into_iter()
            .map(|s| self.ws.uri(s).to_string())
            .collect()
    }

    pub fn text(&self, key: &str) -> Option<&str> {
        self.texts.get(key).map(String::as_str)
    }

    pub fn text_string(&self, key: &str) -> Option<&String> {
        self.texts.get(key)
    }

    /// Take the resolver memo of the current revision (empty when there is none), for a
    /// consumer that builds its own resolver such as [`crate::nav::Nav`]. Return it with
    /// [`Engine::put_memo`].
    pub fn take_memo(&self) -> ResolverMemo {
        self.memo.borrow_mut().take().unwrap_or_default()
    }

    pub fn put_memo(&self, memo: ResolverMemo) {
        *self.memo.borrow_mut() = Some(memo);
    }

    pub fn errors(&self, key: &str) -> &[ParseError] {
        self.errors.get(key).map(Vec::as_slice).unwrap_or(&[])
    }

    /// Keys of documents with syntax errors.
    pub fn error_keys(&self) -> impl Iterator<Item = &String> {
        self.errors
            .iter()
            .filter(|(_, e)| !e.is_empty())
            .map(|(k, _)| k)
    }

    /// Run `f` with a resolver whose memo tables persist while the workspace is unchanged.
    pub fn with_resolver<T>(&self, f: impl FnOnce(&Resolver<'_>) -> T) -> T {
        let memo = self.memo.borrow_mut().take().unwrap_or_default();
        let r = Resolver::with_memo(&self.ws, memo);
        let out = f(&r);
        *self.memo.borrow_mut() = Some(r.into_memo());
        out
    }

    /// Diagnostics of the given documents (those without text are skipped).
    pub fn diagnostics(&self, keys: &[String]) -> Vec<(String, Vec<Diagnostic>)> {
        if keys.len() > 4 {
            // Many dependents: validate them on all cores, one resolver per worker (the memo
            // tables are not shared across threads), in input order.
            use rayon::prelude::*;
            let (ws, texts, errors) = (&self.ws, &self.texts, &self.errors);
            return keys
                .par_iter()
                .map_init(
                    || Resolver::new(ws),
                    |r, k| {
                        let text = texts.get(k)?;
                        let errs = errors.get(k).map(Vec::as_slice).unwrap_or(&[]);
                        Some((k.clone(), validate_document_with(ws, r, k, text, errs)))
                    },
                )
                .flatten()
                .collect();
        }
        self.with_resolver(|r| {
            keys.iter()
                .filter_map(|k| {
                    let text = self.texts.get(k)?;
                    Some((
                        k.clone(),
                        validate_document_with(&self.ws, r, k, text, self.errors(k)),
                    ))
                })
                .collect()
        })
    }

    /// Diagnostics of every workspace document, in URI order.
    pub fn all_diagnostics(&self) -> Vec<(String, Vec<Diagnostic>)> {
        let mut keys: Vec<String> = self.texts.keys().cloned().collect();
        keys.sort();
        self.diagnostics(&keys)
    }

    /// Completions at `offset` of `key`, reusing the resolver memo of this revision.
    pub fn complete(&self, key: &str, offset: usize, manual: bool) -> Completions {
        let text = self.text(key).unwrap_or("");
        self.with_resolver(|r| complete_with(&self.ws, r, key, offset, text, manual))
    }
}
