//! SysML v2 language server, built on `sysml-core` (design D124, D127).
//!
//! Single-threaded LSP loop over `lsp-server`: the workspace folders are indexed from disk on
//! start, open documents overlay the disk content, and every change reparses that file,
//! re-resolves and republishes the diagnostics that changed (same codes and messages as
//! `sysml validate`). Text sync is full-document.

use lsp_server::ErrorCode;
use lsp_server::{Connection, Message, Notification, Request, Response};
use lsp_types::notification::{
    DidChangeTextDocument, DidChangeWatchedFiles, DidCloseTextDocument, DidOpenTextDocument,
    Initialized, Notification as _, PublishDiagnostics,
};
use lsp_types::{
    Diagnostic, DiagnosticSeverity, DidChangeWatchedFilesRegistrationOptions, FileChangeType,
    FileSystemWatcher, GlobPattern, InitializeParams, NumberOrString, Position,
    PublishDiagnosticsParams, Range, Registration, RegistrationParams, ServerCapabilities,
    TextDocumentSyncCapability, TextDocumentSyncKind, Uri,
};
use lsp_types::{OneOf, RenameOptions};
use serde_json::{json, Value};
use std::collections::{BTreeMap, HashMap};
use std::path::{Path, PathBuf};
use std::str::FromStr;
use sysml_core::model::ElementTree;
use sysml_core::nav::{Loc, Nav, SymKind, SymbolNode};
use sysml_core::parser::{parse_with, Dialect, ParseError};
use sysml_core::validate::{validate_document, Severity};
use sysml_core::workspace::Workspace;

type BoxError = Box<dyn std::error::Error + Send + Sync>;

/// Name of the core crate this server builds on.
pub fn core_name() -> &'static str {
    sysml_core::name()
}

/// Run the server on stdio until the client exits; returns the process exit code.
pub fn run_stdio() -> Result<i32, BoxError> {
    let (conn, threads) = Connection::stdio();
    let code = run(&conn)?;
    drop(conn);
    threads.join()?;
    Ok(code)
}

/// Run the server on an established connection (tests use an in-memory one). Returns 0 after
/// `shutdown` then `exit`, 1 when the client exits or disconnects without `shutdown`.
pub fn run(conn: &Connection) -> Result<i32, BoxError> {
    let caps = ServerCapabilities {
        text_document_sync: Some(TextDocumentSyncCapability::Kind(TextDocumentSyncKind::FULL)),
        definition_provider: Some(OneOf::Left(true)),
        references_provider: Some(OneOf::Left(true)),
        rename_provider: Some(OneOf::Right(RenameOptions {
            prepare_provider: Some(true),
            work_done_progress_options: Default::default(),
        })),
        document_symbol_provider: Some(OneOf::Left(true)),
        hover_provider: Some(lsp_types::HoverProviderCapability::Simple(true)),
        completion_provider: Some(lsp_types::CompletionOptions {
            trigger_characters: Some(vec![".".to_string(), ":".to_string()]),
            ..Default::default()
        }),
        workspace_symbol_provider: Some(OneOf::Left(true)),
        ..Default::default()
    };
    let init = conn.initialize(serde_json::to_value(caps)?)?;
    let params: InitializeParams = serde_json::from_value(init)?;
    let mut roots = Vec::new();
    #[allow(deprecated)]
    {
        if let Some(folders) = &params.workspace_folders {
            roots.extend(folders.iter().filter_map(|f| uri_to_path(f.uri.as_str())));
        } else if let Some(r) = &params.root_uri {
            roots.extend(uri_to_path(r.as_str()));
        }
    }
    let can_watch = params
        .capabilities
        .workspace
        .as_ref()
        .and_then(|w| w.did_change_watched_files.as_ref())
        .and_then(|d| d.dynamic_registration)
        .unwrap_or(false);
    let mut server = Server::new(roots);
    server.publish_changed(conn);
    for msg in &conn.receiver {
        match msg {
            Message::Request(req) => {
                if conn.handle_shutdown(&req)? {
                    return Ok(0);
                }
                let resp = match server.request(&req.method, req.params) {
                    Ok(v) => Response::new_ok(req.id, v),
                    Err((code, msg)) => Response::new_err(req.id, code as i32, msg),
                };
                conn.sender.send(Message::Response(resp))?;
            }
            Message::Notification(n) => {
                if n.method == "exit" {
                    return Ok(1);
                }
                if n.method == Initialized::METHOD && can_watch {
                    register_watchers(conn)?;
                }
                server.notification(conn, n);
            }
            Message::Response(_) => {}
        }
    }
    Ok(1)
}

fn register_watchers(conn: &Connection) -> Result<(), BoxError> {
    let opts = DidChangeWatchedFilesRegistrationOptions {
        watchers: vec![FileSystemWatcher {
            glob_pattern: GlobPattern::String("**/*.{sysml,kerml}".to_string()),
            kind: None,
        }],
    };
    let params = RegistrationParams {
        registrations: vec![Registration {
            id: "sysml-watch".to_string(),
            method: DidChangeWatchedFiles::METHOD.to_string(),
            register_options: Some(serde_json::to_value(opts)?),
        }],
    };
    conn.sender.send(Message::Request(Request::new(
        "sysml-register-watch".to_string().into(),
        "client/registerCapability".to_string(),
        params,
    )))?;
    Ok(())
}

struct Server {
    ws: Workspace,
    /// Disk content of indexed files, by key.
    disk: BTreeMap<String, String>,
    /// Text of open documents.
    overlay: HashMap<String, String>,
    /// Parse errors of each workspace document.
    errors: HashMap<String, Vec<ParseError>>,
    /// Last diagnostics sent per key.
    published: HashMap<String, Vec<Diagnostic>>,
    /// URI as the client or the disk index spelled it, for publishing.
    client_uri: HashMap<String, Uri>,
    /// Disk path of each key.
    paths: HashMap<String, PathBuf>,
}

impl Server {
    fn new(roots: Vec<PathBuf>) -> Server {
        let mut s = Server {
            ws: Workspace::with_embedded_library(),
            disk: BTreeMap::new(),
            overlay: HashMap::new(),
            errors: HashMap::new(),
            published: HashMap::new(),
            client_uri: HashMap::new(),
            paths: HashMap::new(),
        };
        let mut files = Vec::new();
        for r in &roots {
            collect(r, &mut files);
        }
        for f in files {
            let Ok(text) = std::fs::read_to_string(&f) else {
                continue;
            };
            let Ok(url) = url::Url::from_file_path(&f) else {
                continue;
            };
            let Some(key) = key_of_uri(url.as_str()) else {
                continue;
            };
            if let Ok(u) = Uri::from_str(url.as_str()) {
                s.client_uri.insert(key.clone(), u);
            }
            s.paths.insert(key.clone(), f);
            s.disk.insert(key.clone(), text);
            s.load(&key);
        }
        s
    }

    fn text_of(&self, uri: &str) -> Option<&String> {
        self.overlay.get(uri).or_else(|| self.disk.get(uri))
    }

    /// Reparse `key` from its current text into the workspace, or drop it if it has none.
    fn load(&mut self, key: &str) {
        let Some(text) = self.text_of(key).cloned() else {
            self.ws.remove_document(key);
            self.errors.remove(key);
            return;
        };
        let ext = key.rsplit('.').next().unwrap_or("");
        let parsed = parse_with(&text, Dialect::from_extension(ext));
        self.ws.set_document(key, ElementTree::build(&parsed.cst));
        self.errors.insert(key.to_string(), parsed.errors);
    }

    /// Re-read `key` from disk (or forget it when the file is gone).
    fn reload_disk(&mut self, key: &str) {
        match self.paths.get(key).map(std::fs::read_to_string) {
            Some(Ok(t)) => {
                self.disk.insert(key.to_string(), t);
            }
            _ => {
                self.disk.remove(key);
            }
        }
        self.load(key);
    }

    /// Drop the diagnostics of a document that no longer has any text.
    fn forget_if_gone(&mut self, conn: &Connection, key: &str) {
        if self.text_of(key).is_none() {
            self.send(conn, key, Vec::new());
            self.published.remove(key);
        }
    }

    fn lsp_uri(&self, key: &str) -> Option<Uri> {
        self.client_uri
            .get(key)
            .cloned()
            .or_else(|| Uri::from_str(key).ok())
    }

    fn offset(&self, uri: &str, p: Position) -> Option<usize> {
        let text = self.text_of(uri)?;
        let mut line_start = 0;
        for _ in 0..p.line {
            line_start += text[line_start..].find('\n')? + 1;
        }
        let line = &text[line_start..];
        let line = &line[..line.find('\n').unwrap_or(line.len())];
        let mut units = 0;
        for (i, c) in line.char_indices() {
            if units >= p.character {
                return Some(line_start + i);
            }
            units += c.len_utf16() as u32;
        }
        Some(line_start + line.len())
    }

    fn position(&self, uri: &str, off: usize) -> Position {
        let text = self.text_of(uri).map(String::as_str).unwrap_or("");
        let off = off.min(text.len());
        let before = &text[..off];
        let line = before.matches('\n').count() as u32;
        let start = before.rfind('\n').map_or(0, |i| i + 1);
        Position::new(line, text[start..off].encode_utf16().count() as u32)
    }

    fn range(&self, uri: &str, s: usize, e: usize) -> Range {
        Range::new(self.position(uri, s), self.position(uri, e))
    }

    fn location(&self, l: &Loc) -> Option<lsp_types::Location> {
        Some(lsp_types::Location::new(
            self.lsp_uri(&l.uri)?,
            self.range(&l.uri, l.start, l.end),
        ))
    }

    fn symbol(&self, uri: &str, n: &SymbolNode) -> lsp_types::DocumentSymbol {
        #[allow(deprecated)]
        lsp_types::DocumentSymbol {
            name: n.name.clone(),
            detail: Some(n.detail.clone()),
            kind: lsp_kind(n.kind),
            tags: None,
            deprecated: None,
            range: self.range(uri, n.start, n.end),
            selection_range: self.range(uri, n.name_start, n.name_end),
            children: Some(n.children.iter().map(|c| self.symbol(uri, c)).collect()),
        }
    }

    fn request(&self, method: &str, params: Value) -> Result<Value, (ErrorCode, String)> {
        let bad = |e: serde_json::Error| (ErrorCode::InvalidParams, e.to_string());
        let get = |u: &str| self.text_of(u).map(String::as_str);
        let skip = self
            .errors
            .iter()
            .filter(|(_, e)| !e.is_empty())
            .map(|(u, _)| u.clone())
            .collect();
        let nav = Nav::new(&self.ws, &get).with_skipped(skip);
        // The document and byte offset of a text document position request.
        let at = |tdp: &lsp_types::TextDocumentPositionParams| {
            let key = canonical(tdp.text_document.uri.as_str());
            let off = self.offset(&key, tdp.position);
            (key, off)
        };
        match method {
            "textDocument/definition" => {
                let p: lsp_types::GotoDefinitionParams =
                    serde_json::from_value(params).map_err(bad)?;
                let (key, off) = at(&p.text_document_position_params);
                let loc = off
                    .and_then(|o| nav.definition(&key, o))
                    .and_then(|l| self.location(&l));
                Ok(serde_json::to_value(loc).unwrap_or(Value::Null))
            }
            "textDocument/references" => {
                let p: lsp_types::ReferenceParams = serde_json::from_value(params).map_err(bad)?;
                let tdp = lsp_types::TextDocumentPositionParams::new(
                    p.text_document_position.text_document,
                    p.text_document_position.position,
                );
                let (key, off) = at(&tdp);
                let locs: Vec<lsp_types::Location> = off
                    .and_then(|o| nav.target_at(&key, o))
                    .map(|t| {
                        nav.references(t.element(), p.context.include_declaration)
                            .iter()
                            .filter_map(|l| self.location(l))
                            .collect()
                    })
                    .unwrap_or_default();
                Ok(serde_json::to_value(locs).unwrap_or(Value::Null))
            }
            "textDocument/prepareRename" => {
                let p: lsp_types::TextDocumentPositionParams =
                    serde_json::from_value(params).map_err(bad)?;
                let (key, off) = at(&p);
                let off = off.ok_or((ErrorCode::InvalidParams, "bad position".to_string()))?;
                let l = nav
                    .prepare_rename(&key, off)
                    .map_err(|m| (ErrorCode::RequestFailed, m))?;
                Ok(serde_json::to_value(self.range(&key, l.start, l.end)).unwrap_or(Value::Null))
            }
            "textDocument/rename" => {
                let p: lsp_types::RenameParams = serde_json::from_value(params).map_err(bad)?;
                let (key, off) = at(&p.text_document_position);
                let off = off.ok_or((ErrorCode::InvalidParams, "bad position".to_string()))?;
                let edits = nav
                    .rename(&key, off, &p.new_name)
                    .map_err(|m| (ErrorCode::RequestFailed, m))?;
                #[allow(clippy::mutable_key_type)]
                let mut changes: HashMap<Uri, Vec<lsp_types::TextEdit>> = HashMap::new();
                for e in edits {
                    if let Some(u) = self.lsp_uri(&e.uri) {
                        changes.entry(u).or_default().push(lsp_types::TextEdit::new(
                            self.range(&e.uri, e.start, e.end),
                            e.new_text,
                        ));
                    }
                }
                let we = lsp_types::WorkspaceEdit {
                    changes: Some(changes),
                    ..Default::default()
                };
                Ok(serde_json::to_value(we).unwrap_or(Value::Null))
            }
            "textDocument/hover" => {
                let p: lsp_types::HoverParams = serde_json::from_value(params).map_err(bad)?;
                let (key, off) = at(&p.text_document_position_params);
                let text = self.text_of(&key).map(String::as_str).unwrap_or("");
                let h = off.and_then(|o| sysml_core::assist::hover(&nav, &self.ws, &key, o, text));
                let Some(h) = h else { return Ok(Value::Null) };
                let mut md = format!("{}\n", fenced(&format!("{} {}", h.kind, h.name)));
                if let Some(q) = &h.qualified_name {
                    md.push_str(&format!("\n{}\n", code_span(q)));
                }
                for (label, t) in &h.relations {
                    md.push_str(&format!("\n{label}: {}\n", code_span(t)));
                }
                if let Some(m) = &h.multiplicity {
                    md.push_str(&format!("\nmultiplicity: {}\n", code_span(m)));
                }
                if let Some(d) = &h.doc {
                    md.push_str(&format!("\n{}\n", escape_md(d)));
                }
                if h.library {
                    md.push_str("\n_standard library_\n");
                }
                let hover = lsp_types::Hover {
                    contents: lsp_types::HoverContents::Markup(lsp_types::MarkupContent {
                        kind: lsp_types::MarkupKind::Markdown,
                        value: md,
                    }),
                    range: Some(self.range(&key, h.start, h.end)),
                };
                Ok(serde_json::to_value(hover).unwrap_or(Value::Null))
            }
            "textDocument/completion" => {
                use sysml_core::assist::CompletionKind as CK;
                let p: lsp_types::CompletionParams = serde_json::from_value(params).map_err(bad)?;
                let (key, off) = at(&p.text_document_position);
                let text = self.text_of(&key).map(String::as_str).unwrap_or("");
                let manual = p.context.as_ref().is_none_or(|c| {
                    c.trigger_kind != lsp_types::CompletionTriggerKind::TRIGGER_CHARACTER
                });
                let done = off
                    .map(|o| sysml_core::assist::complete(&self.ws, &key, o, text, manual))
                    .unwrap_or_default();
                let incomplete = done.incomplete;
                let items: Vec<lsp_types::CompletionItem> = done
                    .items
                    .into_iter()
                    .map(|c| lsp_types::CompletionItem {
                        label: c.label,
                        kind: Some(match c.kind {
                            CK::Keyword => lsp_types::CompletionItemKind::KEYWORD,
                            CK::Symbol(SymKind::Package) => lsp_types::CompletionItemKind::MODULE,
                            CK::Symbol(SymKind::Definition) => lsp_types::CompletionItemKind::CLASS,
                            CK::Symbol(SymKind::EnumDefinition) => {
                                lsp_types::CompletionItemKind::ENUM
                            }
                            CK::Symbol(SymKind::InterfaceDefinition) => {
                                lsp_types::CompletionItemKind::INTERFACE
                            }
                            CK::Symbol(SymKind::Attribute) => {
                                lsp_types::CompletionItemKind::PROPERTY
                            }
                            CK::Symbol(SymKind::Action) => lsp_types::CompletionItemKind::FUNCTION,
                            CK::Symbol(_) => lsp_types::CompletionItemKind::FIELD,
                        }),
                        detail: c.detail,
                        insert_text: c.insert,
                        ..Default::default()
                    })
                    .collect();
                let list = lsp_types::CompletionList {
                    is_incomplete: incomplete,
                    items,
                };
                Ok(serde_json::to_value(list).unwrap_or(Value::Null))
            }
            "textDocument/documentSymbol" => {
                let p: lsp_types::DocumentSymbolParams =
                    serde_json::from_value(params).map_err(bad)?;
                let key = canonical(p.text_document.uri.as_str());
                let syms: Vec<_> = nav
                    .document_symbols(&key)
                    .iter()
                    .map(|n| self.symbol(&key, n))
                    .collect();
                Ok(serde_json::to_value(syms).unwrap_or(Value::Null))
            }
            "workspace/symbol" => {
                let q = params["query"].as_str().unwrap_or("");
                let out: Vec<Value> = nav
                    .workspace_symbols(q, 200)
                    .iter()
                    .filter_map(|w| {
                        let loc = self.location(&w.loc)?;
                        Some(json!({
                            "name": w.name,
                            "kind": serde_json::to_value(lsp_kind(w.kind)).ok()?,
                            "containerName": w.container,
                            "location": loc,
                        }))
                    })
                    .collect();
                Ok(Value::Array(out))
            }
            _ => Err((
                ErrorCode::MethodNotFound,
                format!("unsupported request {method}"),
            )),
        }
    }

    fn notification(&mut self, conn: &Connection, n: Notification) {
        match n.method.as_str() {
            DidOpenTextDocument::METHOD => {
                if let Ok(p) =
                    serde_json::from_value::<lsp_types::DidOpenTextDocumentParams>(n.params)
                {
                    let raw = p.text_document.uri;
                    let Some(key) = key_of_uri(raw.as_str()) else {
                        return;
                    };
                    if let Some(path) = uri_to_path(raw.as_str()) {
                        self.paths.insert(key.clone(), path);
                    }
                    self.client_uri.insert(key.clone(), raw);
                    self.overlay.insert(key.clone(), p.text_document.text);
                    self.load(&key);
                }
            }
            DidChangeTextDocument::METHOD => {
                if let Ok(p) =
                    serde_json::from_value::<lsp_types::DidChangeTextDocumentParams>(n.params)
                {
                    let Some(key) = key_of_uri(p.text_document.uri.as_str()) else {
                        return;
                    };
                    // Full sync: the last change carries the whole text.
                    if let Some(c) = p.content_changes.into_iter().last() {
                        self.overlay.insert(key.clone(), c.text);
                        self.load(&key);
                    }
                }
            }
            DidCloseTextDocument::METHOD => {
                if let Ok(p) =
                    serde_json::from_value::<lsp_types::DidCloseTextDocumentParams>(n.params)
                {
                    let Some(key) = key_of_uri(p.text_document.uri.as_str()) else {
                        return;
                    };
                    self.overlay.remove(&key);
                    self.reload_disk(&key);
                    self.forget_if_gone(conn, &key);
                }
            }
            DidChangeWatchedFiles::METHOD => {
                if let Ok(p) =
                    serde_json::from_value::<lsp_types::DidChangeWatchedFilesParams>(n.params)
                {
                    for ev in p.changes {
                        let Some(key) = key_of_uri(ev.uri.as_str()) else {
                            continue;
                        };
                        if ev.typ == FileChangeType::DELETED {
                            self.disk.remove(&key);
                        } else if let Some(path) = uri_to_path(ev.uri.as_str()) {
                            self.client_uri
                                .entry(key.clone())
                                .or_insert_with(|| ev.uri.clone());
                            self.paths.insert(key.clone(), path);
                            self.reload_disk(&key);
                        }
                        if !self.overlay.contains_key(&key) {
                            self.load(&key);
                            self.forget_if_gone(conn, &key);
                        }
                    }
                }
            }
            _ => return,
        }
        self.publish_changed(conn);
    }

    /// Validate every workspace document and publish those whose diagnostics changed. A
    /// document never published before is only published when it has problems or is open.
    fn publish_changed(&mut self, conn: &Connection) {
        let uris: Vec<String> = self
            .ws
            .workspace_docs()
            .map(|(_, d)| d.uri.clone())
            .collect();
        for uri in uris {
            let Some(text) = self.text_of(&uri) else {
                continue;
            };
            let errors = self.errors.get(&uri).map(Vec::as_slice).unwrap_or(&[]);
            let diags: Vec<Diagnostic> = validate_document(&self.ws, &uri, text, errors)
                .into_iter()
                .map(to_lsp)
                .collect();
            let unchanged = match self.published.get(&uri) {
                Some(prev) => *prev == diags,
                None => diags.is_empty() && !self.overlay.contains_key(&uri),
            };
            if !unchanged {
                self.send(conn, &uri, diags.clone());
                self.published.insert(uri, diags);
            }
        }
    }

    fn send(&self, conn: &Connection, uri: &str, diagnostics: Vec<Diagnostic>) {
        let Some(u) = self.client_uri.get(uri) else {
            return;
        };
        let params = PublishDiagnosticsParams {
            uri: u.clone(),
            diagnostics,
            version: None,
        };
        let _ = conn.sender.send(Message::Notification(Notification::new(
            PublishDiagnostics::METHOD.to_string(),
            params,
        )));
    }
}

/// Longest run of backticks in `s`.
fn tick_run(s: &str) -> usize {
    s.split(|c| c != '`').map(str::len).max().unwrap_or(0)
}

/// A fenced code block whose fence is longer than any backtick run in `s`.
fn fenced(s: &str) -> String {
    let f = "`".repeat((tick_run(s) + 1).max(3));
    format!("{f}sysml\n{s}\n{f}")
}

/// An inline code span safe for any content.
fn code_span(s: &str) -> String {
    let f = "`".repeat(tick_run(s) + 1);
    format!("{f} {s} {f}")
}

/// Backslash-escape Markdown punctuation so doc text renders as plain text.
fn escape_md(s: &str) -> String {
    let mut o = String::with_capacity(s.len());
    for c in s.chars() {
        if c.is_ascii_punctuation() {
            o.push('\\');
        }
        o.push(c);
    }
    o
}

fn lsp_kind(k: SymKind) -> lsp_types::SymbolKind {
    use lsp_types::SymbolKind as K;
    match k {
        SymKind::Package => K::NAMESPACE,
        SymKind::Definition => K::CLASS,
        SymKind::EnumDefinition => K::ENUM,
        SymKind::InterfaceDefinition => K::INTERFACE,
        SymKind::Usage => K::FIELD,
        SymKind::Attribute => K::PROPERTY,
        SymKind::Action => K::FUNCTION,
        SymKind::State => K::EVENT,
        SymKind::Requirement => K::KEY,
        SymKind::Other => K::OBJECT,
    }
}

fn to_lsp(d: sysml_core::validate::Diagnostic) -> Diagnostic {
    Diagnostic {
        range: Range::new(
            Position::new(d.start.line, d.start.column),
            Position::new(d.end.line, d.end.column),
        ),
        severity: Some(match d.severity {
            Severity::Error => DiagnosticSeverity::ERROR,
            Severity::Warning => DiagnosticSeverity::WARNING,
        }),
        code: Some(NumberOrString::String(d.code)),
        source: Some("sysml".to_string()),
        message: d.message,
        ..Default::default()
    }
}

fn collect(dir: &Path, out: &mut Vec<PathBuf>) {
    let Ok(rd) = std::fs::read_dir(dir) else {
        return;
    };
    for e in rd.flatten() {
        let p = e.path();
        let name = e.file_name().to_string_lossy().to_string();
        if p.is_dir() {
            if !name.starts_with('.') && name != "node_modules" && name != "target" {
                collect(&p, out);
            }
        } else if name.ends_with(".sysml") || name.ends_with(".kerml") {
            out.push(p);
        }
    }
}

/// A plain `file:` URI: no authority, query or fragment.
fn parse_file_uri(uri: &str) -> Option<url::Url> {
    let u = url::Url::parse(uri).ok()?;
    let plain = u.scheme() == "file"
        && u.host_str().is_none_or(str::is_empty)
        && u.query().is_none()
        && u.fragment().is_none();
    plain.then_some(u)
}

/// The key a document is filed under: the decoded path with a lowercase drive letter (and
/// all lowercase on Windows), so `file:///c%3A/x/a.sysml` and the disk index agree.
fn key_of_uri(uri: &str) -> Option<String> {
    let u = parse_file_uri(uri)?;
    let mut path = percent_encoding::percent_decode_str(u.path())
        .decode_utf8_lossy()
        .into_owned();
    let b = path.as_bytes();
    if b.len() >= 3 && b[0] == b'/' && b[1].is_ascii_alphabetic() && b[2] == b':' {
        path[1..2].make_ascii_lowercase();
    }
    if cfg!(windows) {
        path = path.to_lowercase();
    }
    Some(format!("file://{path}"))
}

fn uri_to_path(uri: &str) -> Option<PathBuf> {
    parse_file_uri(uri)?.to_file_path().ok()
}

/// The workspace key of a client URI, or the URI itself when it is not a file URI.
fn canonical(uri: &str) -> String {
    key_of_uri(uri).unwrap_or_else(|| uri.to_string())
}

#[cfg(test)]
mod tests {
    #[test]
    fn markdown_escaping() {
        assert!(super::fenced("a ``` b").starts_with("````sysml"));
        assert_eq!(super::code_span("a`b"), "`` a`b ``");
        assert_eq!(super::escape_md("<b>*x*"), "\\<b\\>\\*x\\*");
    }

    use super::*;

    #[test]
    fn linux_uri_key() {
        assert_eq!(
            key_of_uri("file:///home/me/a%20b/x.sysml").as_deref(),
            Some("file:///home/me/a b/x.sysml")
        );
        assert_eq!(
            key_of_uri("file:///home/me/a b/x.sysml"),
            key_of_uri("file:///home/me/a%20b/x.sysml")
        );
    }

    #[test]
    fn windows_uri_forms_share_a_key() {
        let vscode = key_of_uri("file:///c%3A/Work/a.sysml").unwrap();
        let plain = key_of_uri("file:///C:/Work/a.sysml").unwrap();
        assert_eq!(vscode, plain);
        assert!(vscode.starts_with("file:///c:/"));
    }

    #[test]
    fn rejects_authority_query_fragment() {
        assert!(key_of_uri("file://server/share/a.sysml").is_none());
        assert!(key_of_uri("file:///a.sysml?x=1").is_none());
        assert!(key_of_uri("file:///a.sysml#f").is_none());
        assert!(key_of_uri("untitled:Untitled-1").is_none());
    }
}
