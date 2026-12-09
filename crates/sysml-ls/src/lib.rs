//! SysML v2 language server, built on `sysml-core` (design D124, D127).
//!
//! Single-threaded LSP loop over `lsp-server`: the workspace folders are indexed from disk on
//! start, open documents overlay the disk content, and every change reparses that file,
//! re-resolves and republishes the diagnostics that changed (same codes and messages as
//! `sysml validate`). Text sync is full-document.

use lsp_server::{Connection, Message, Notification, Response};
use lsp_types::notification::{
    DidChangeTextDocument, DidCloseTextDocument, DidOpenTextDocument, Notification as _,
    PublishDiagnostics,
};
use lsp_types::{
    Diagnostic, DiagnosticSeverity, InitializeParams, NumberOrString, Position,
    PublishDiagnosticsParams, Range, ServerCapabilities, TextDocumentSyncCapability,
    TextDocumentSyncKind, Uri,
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

/// Run the server on stdio until the client exits.
pub fn run_stdio() -> Result<(), BoxError> {
    let (conn, threads) = Connection::stdio();
    run(&conn)?;
    drop(conn);
    threads.join()?;
    Ok(())
}

/// Run the server on an established connection (tests use an in-memory one).
pub fn run(conn: &Connection) -> Result<(), BoxError> {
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
    let mut server = Server::new(roots);
    server.publish_changed(conn);
    for msg in &conn.receiver {
        match msg {
            Message::Request(req) => {
                if conn.handle_shutdown(&req)? {
                    return Ok(());
                }
                let resp = Response::new_err(
                    req.id,
                    lsp_server::ErrorCode::MethodNotFound as i32,
                    format!("unsupported request {}", req.method),
                );
                conn.sender.send(Message::Response(resp))?;
            }
            Message::Notification(n) => server.notification(conn, n),
            Message::Response(_) => {}
        }
    }
    Ok(())
}

struct Server {
    ws: Workspace,
    /// Disk content of indexed files, by canonical URI.
    disk: BTreeMap<String, String>,
    /// Text of open documents.
    overlay: HashMap<String, String>,
    /// Parse errors of each workspace document.
    errors: HashMap<String, Vec<ParseError>>,
    /// Last diagnostics sent per URI.
    published: HashMap<String, Vec<Diagnostic>>,
    /// URI as the client wrote it, for publishing.
    client_uri: HashMap<String, Uri>,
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
        };
        let mut files = Vec::new();
        for r in &roots {
            collect(r, &mut files);
        }
        for f in files {
            if let Ok(text) = std::fs::read_to_string(&f) {
                let uri = path_to_uri(&f);
                if let Ok(u) = Uri::from_str(&uri) {
                    s.client_uri.insert(uri.clone(), u);
                }
                s.disk.insert(uri.clone(), text);
                s.load(&uri);
            }
        }
        s
    }

    fn text_of(&self, uri: &str) -> Option<&String> {
        self.overlay.get(uri).or_else(|| self.disk.get(uri))
    }

    /// Reparse `uri` from its current text into the workspace, or drop it if it has none.
    fn load(&mut self, uri: &str) {
        let Some(text) = self.text_of(uri).cloned() else {
            self.ws.remove_document(uri);
            self.errors.remove(uri);
            return;
        };
        let ext = uri.rsplit('.').next().unwrap_or("");
        let parsed = parse_with(&text, Dialect::from_extension(ext));
        self.ws.set_document(uri, ElementTree::build(&parsed.cst));
        self.errors.insert(uri.to_string(), parsed.errors);
    }

    fn notification(&mut self, conn: &Connection, n: Notification) {
        match n.method.as_str() {
            DidOpenTextDocument::METHOD => {
                if let Ok(p) =
                    serde_json::from_value::<lsp_types::DidOpenTextDocumentParams>(n.params)
                {
                    let raw = p.text_document.uri;
                    let key = canonical(raw.as_str());
                    self.client_uri.insert(key.clone(), raw);
                    self.overlay.insert(key.clone(), p.text_document.text);
                    self.load(&key);
                }
            }
            DidChangeTextDocument::METHOD => {
                if let Ok(p) =
                    serde_json::from_value::<lsp_types::DidChangeTextDocumentParams>(n.params)
                {
                    let key = canonical(p.text_document.uri.as_str());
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
                    let key = canonical(p.text_document.uri.as_str());
                    self.overlay.remove(&key);
                    match uri_to_path(&key).map(std::fs::read_to_string) {
                        Some(Ok(t)) => {
                            self.disk.insert(key.clone(), t);
                        }
                        _ => {
                            self.disk.remove(&key);
                        }
                    }
                    self.load(&key);
                    if self.text_of(&key).is_none() {
                        self.send(conn, &key, Vec::new());
                        self.published.remove(&key);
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

fn path_to_uri(p: &Path) -> String {
    let mut s = String::from("file://");
    for b in p.to_string_lossy().bytes() {
        match b {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'/' | b'-' | b'_' | b'.' | b'~' => {
                s.push(b as char)
            }
            _ => s.push_str(&format!("%{b:02X}")),
        }
    }
    s
}

fn uri_to_path(uri: &str) -> Option<PathBuf> {
    let rest = uri.strip_prefix("file://")?;
    let bytes = rest.as_bytes();
    let mut out = Vec::new();
    let mut i = 0;
    while i < bytes.len() {
        if bytes[i] == b'%' && i + 2 < bytes.len() + 1 {
            if let Some(v) = rest
                .get(i + 1..i + 3)
                .and_then(|h| u8::from_str_radix(h, 16).ok())
            {
                out.push(v);
                i += 3;
                continue;
            }
        }
        out.push(bytes[i]);
        i += 1;
    }
    Some(PathBuf::from(String::from_utf8_lossy(&out).to_string()))
}

/// One spelling per file, so `file:///a%20b` and `file:///a b` name the same document.
fn canonical(uri: &str) -> String {
    match uri_to_path(uri) {
        Some(p) => path_to_uri(&p),
        None => uri.to_string(),
    }
}
