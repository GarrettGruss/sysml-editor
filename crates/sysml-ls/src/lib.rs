//! SysML v2 language server, built on `sysml-core` (design D124, D127).
//!
//! Single-threaded LSP loop over `lsp-server`: the workspace folders are indexed from disk on
//! start, open documents overlay the disk content, and every change reparses that file,
//! re-resolves and republishes the diagnostics that changed (same codes and messages as
//! `sysml validate`). Text sync is full-document.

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
use std::collections::{BTreeMap, HashMap};
use std::path::{Path, PathBuf};
use std::str::FromStr;
use sysml_core::model::ElementTree;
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
                let resp = Response::new_err(
                    req.id,
                    lsp_server::ErrorCode::MethodNotFound as i32,
                    format!("unsupported request {}", req.method),
                );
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

#[cfg(test)]
mod tests {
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
