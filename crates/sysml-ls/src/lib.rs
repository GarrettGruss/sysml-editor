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
use std::collections::{BTreeSet, HashMap, HashSet};
use std::path::{Path, PathBuf};
use std::str::FromStr;
use std::time::{Duration, Instant};
use sysml_core::cache::ParseCache;
use sysml_core::engine::Engine;
use sysml_core::nav::{Loc, Nav, SymKind, SymbolNode};
use sysml_core::pipeline::{load_file, load_files};
use sysml_core::validate::Severity;
use sysml_core::workspace::Workspace;

mod follow;
mod format;
mod plan;
mod projects;

/// Quiet period of the file watcher before its events are applied (design D130).
/// Quiet period before `.sysml/ids.json` is written after IDs changed.
const IDS_SAVE_DEBOUNCE: Duration = Duration::from_millis(1000);
const WATCH_DEBOUNCE: Duration = Duration::from_millis(50);

type BoxError = Box<dyn std::error::Error + Send + Sync>;

mod documents;
mod hub;
pub use documents::{model_documents, model_documents_cached, LibraryCache};
use projects::ProjectModel;
pub mod socket;
#[cfg(windows)]
pub mod winpipe;

/// True when `path` lies inside one of `roots`. The nearest existing ancestor of `path` is
/// resolved (symlinks, `..`), so neither a `../` path nor a symlinked folder can leave a root.
pub fn contained(path: &Path, roots: &[PathBuf]) -> bool {
    let mut probe = path.to_path_buf();
    let mut rest = Vec::new();
    let base = loop {
        if let Ok(c) = std::fs::canonicalize(&probe) {
            break c;
        }
        match (probe.file_name().map(|n| n.to_os_string()), probe.parent()) {
            (Some(n), Some(p)) => {
                rest.push(n);
                probe = p.to_path_buf();
            }
            _ => return false,
        }
    };
    // What does not exist yet must not climb out again.
    if rest.iter().any(|n| n == ".." || n == ".") {
        return false;
    }
    let full = rest.iter().rev().fold(base, |acc, n| acc.join(n));
    roots
        .iter()
        .any(|r| std::fs::canonicalize(r).is_ok_and(|r| full.starts_with(&r)))
}

/// Called once the workspace roots are known and the socket listens (`None`: no socket on this
/// platform); returns the discovery records written, which are removed when the server exits.
///
/// It is called again, with the new roots, when workspace folders or projects change (D248); the
/// records of roots that are gone are then removed.
pub type OnListen = Box<dyn FnMut(&[PathBuf], Option<&str>) -> Vec<PathBuf>>;

/// The discovery records written for the roots of the workspace, kept in step with them.
struct Records {
    on_listen: Option<OnListen>,
    socket: Option<String>,
    files: Vec<PathBuf>,
}

impl Records {
    fn update(&mut self, roots: &[PathBuf]) {
        let Some(f) = self.on_listen.as_mut() else {
            return;
        };
        let new = f(roots, self.socket.as_deref());
        for old in &self.files {
            if !new.contains(old) {
                remove_own(old);
            }
        }
        self.files = new;
    }

    fn clear(&mut self) {
        for r in self.files.drain(..) {
            remove_own(&r);
        }
    }
}

/// Remove a record of this process. One that another server has written there stays (#1079).
fn remove_own(path: &std::path::Path) {
    let pid = std::fs::read_to_string(path)
        .ok()
        .and_then(|t| serde_json::from_str::<serde_json::Value>(&t).ok())
        .and_then(|v| v["pid"].as_u64());
    if pid.is_none_or(|p| p == u64::from(std::process::id())) {
        let _ = std::fs::remove_file(path);
    }
}

/// Name of the core crate this server builds on.
pub fn core_name() -> &'static str {
    sysml_core::name()
}

/// Run the server on stdio until the client exits; returns the process exit code.
pub fn run_stdio() -> Result<i32, BoxError> {
    run_stdio_with(None)
}

/// [`run_stdio`] that also listens on the local socket for `sysml mcp` (design D128) and
/// reports it through `on_listen`, which writes the discovery records.
pub fn run_stdio_with(on_listen: Option<OnListen>) -> Result<i32, BoxError> {
    let (conn, threads) = Connection::stdio();
    let code = run_with(&conn, on_listen)?;
    drop(conn);
    threads.join()?;
    Ok(code)
}

/// Run the server on an established connection (tests use an in-memory one). Returns 0 after
/// `shutdown` then `exit`, 1 when the client exits or disconnects without `shutdown`.
pub fn run(conn: &Connection) -> Result<i32, BoxError> {
    run_with(conn, None)
}

/// [`run`], listening on the local socket when `on_listen` is given.
pub fn run_with(conn: &Connection, on_listen: Option<OnListen>) -> Result<i32, BoxError> {
    let caps = ServerCapabilities {
        text_document_sync: Some(TextDocumentSyncCapability::Options(
            lsp_types::TextDocumentSyncOptions {
                open_close: Some(true),
                change: Some(TextDocumentSyncKind::FULL),
                save: Some(lsp_types::TextDocumentSyncSaveOptions::SaveOptions(
                    lsp_types::SaveOptions {
                        include_text: Some(false),
                    },
                )),
                ..Default::default()
            },
        )),
        workspace: Some(lsp_types::WorkspaceServerCapabilities {
            workspace_folders: Some(lsp_types::WorkspaceFoldersServerCapabilities {
                supported: Some(true),
                change_notifications: Some(OneOf::Left(true)),
            }),
            file_operations: None,
        }),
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
        inlay_hint_provider: Some(OneOf::Left(true)),
        document_formatting_provider: Some(OneOf::Left(true)),
        document_range_formatting_provider: Some(OneOf::Left(true)),
        semantic_tokens_provider: Some(
            lsp_types::SemanticTokensServerCapabilities::SemanticTokensOptions(
                lsp_types::SemanticTokensOptions {
                    legend: lsp_types::SemanticTokensLegend {
                        token_types: sysml_core::nav::SEM_TYPES
                            .iter()
                            .map(|t| lsp_types::SemanticTokenType::new(t))
                            .collect(),
                        token_modifiers: sysml_core::nav::SEM_MODIFIERS
                            .iter()
                            .map(|t| lsp_types::SemanticTokenModifier::new(t))
                            .collect(),
                    },
                    range: Some(true),
                    full: Some(lsp_types::SemanticTokensFullOptions::Bool(true)),
                    work_done_progress_options: Default::default(),
                },
            ),
        ),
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
    // Initialization options as the client declares them (design D128); `exclude` is the
    // `sysml.exclude` setting, `libraryPaths` the library folders, `noProject` ignores manifests.
    let opts = params.initialization_options.clone().unwrap_or(Value::Null);
    let strings = |k: &str| -> Vec<String> {
        opts.get(k)
            .and_then(Value::as_array)
            .map(|a| {
                a.iter()
                    .filter_map(|v| v.as_str().map(str::to_string))
                    .collect()
            })
            .unwrap_or_default()
    };
    let no_project = opts
        .get("noProject")
        .and_then(Value::as_bool)
        .unwrap_or(false);
    // One model per project (D250): the client asks for it until the extension handles several.
    let divided = opts
        .get("projects")
        .and_then(Value::as_bool)
        .unwrap_or(false)
        && !no_project;
    let extra_exclude = strings("exclude");
    let library_paths: Vec<PathBuf> = strings("libraryPaths")
        .into_iter()
        .map(PathBuf::from)
        .collect();
    let folders = roots.clone();
    // Each folder stands for the project that holds it (nearest `sysml.toml` upward, D163).
    let roots = if no_project {
        roots
    } else {
        project_roots(&roots)
    };
    let can_watch = params
        .capabilities
        .workspace
        .as_ref()
        .and_then(|w| w.did_change_watched_files.as_ref())
        .and_then(|d| d.dynamic_registration)
        .unwrap_or(false);
    // Before the model is read, which takes seconds for a large one: a command that comes in
    // between must find this server and wait for it, not work on the files (#1071). The records
    // of the projects below the roots follow when they are known.
    let (sock_tx, sock_rx) = crossbeam_channel::unbounded::<socket::SockEvent>();
    let mut records = Records {
        on_listen,
        socket: None,
        files: Vec::new(),
    };
    let _listener = match records.on_listen.is_some() {
        true => {
            let l = match socket::listen(sock_tx) {
                Ok(l) => Some(l),
                Err(e) => {
                    eprintln!("sysml server: cannot listen on a local socket, the CLI and `sysml mcp` cannot reach this server: {e}");
                    None
                }
            };
            records.socket = l.as_ref().map(|l| l.path.clone());
            records.update(&roots);
            l
        }
        false => None,
    };
    let mut server = Server::new(
        roots.clone(),
        extra_exclude,
        library_paths,
        no_project,
        bundled_dirs(&opts),
        divided,
    );
    server.folders = folders;
    // Reverse requests and workspace trust as the client declares them (design D128).
    server.reverse = opts
        .get("reverseRequests")
        .and_then(Value::as_bool)
        .unwrap_or(false);
    server.client_trust = opts.get("trusted").and_then(Value::as_bool);
    // `sysml.inlayHints.*`: each kind is on unless the client turns it off.
    if let Some(h) = opts.get("inlayHints") {
        let flag = |k: &str, d: bool| h.get(k).and_then(Value::as_bool).unwrap_or(d);
        let d = sysml_core::inlay::InlayOptions::default();
        server.inlay = sysml_core::inlay::InlayOptions {
            inherited_types: flag("inheritedTypes", d.inherited_types),
            implicit_specializations: flag("implicitSpecializations", d.implicit_specializations),
            default_multiplicities: flag("defaultMultiplicities", d.default_multiplicities),
            resolved_references: flag("resolvedReferences", d.resolved_references),
        };
    }
    records.update(&server.record_roots());
    let mut hub = hub::Hub::default();
    let result = serve_loop(
        conn,
        &mut server,
        &mut hub,
        &sock_rx,
        &roots,
        can_watch,
        &mut records,
    );
    records.clear();
    result
}

fn serve_loop(
    conn: &Connection,
    server: &mut Server,
    hub: &mut hub::Hub,
    sock_rx: &crossbeam_channel::Receiver<socket::SockEvent>,
    roots: &[PathBuf],
    can_watch: bool,
    records: &mut Records,
) -> Result<i32, BoxError> {
    server.publish(conn, &server.all_keys(), None);
    server.publish_manifests(conn);
    server.send_id_messages(conn);
    let (watch_tx, watch_rx) = crossbeam_channel::unbounded::<PathBuf>();
    let mut watch_roots = roots.to_vec();
    watch_roots.extend(server.dependency_roots(roots));
    let mut watcher = start_watcher(&watch_roots, watch_tx.clone());
    let mut watched_roots = watch_roots;
    let mut pending: BTreeSet<PathBuf> = BTreeSet::new();
    let mut deadline: Option<Instant> = None;
    loop {
        if std::mem::take(&mut server.records_stale) {
            records.update(&server.record_roots());
        }
        // Dependents wait for a quiet moment: any queued message or watcher event comes first,
        // and every pass validates at the then-current revision, so a stale pass never runs.
        if server.has_pending()
            && conn.receiver.is_empty()
            && watch_rx.is_empty()
            && deadline.is_none_or(|d| d > Instant::now())
        {
            server.step_pending(conn);
            continue;
        }
        let save_timer = match server.ids_dirty_since() {
            Some(t) => crossbeam_channel::after(
                (t + IDS_SAVE_DEBOUNCE).saturating_duration_since(Instant::now()),
            ),
            None => crossbeam_channel::never(),
        };
        let rescan_timer = match server.rescans.iter().map(|(t, _)| *t).min() {
            Some(t) => crossbeam_channel::after(t.saturating_duration_since(Instant::now())),
            None => crossbeam_channel::never(),
        };
        let timer = match deadline {
            Some(d) => crossbeam_channel::after(d.saturating_duration_since(Instant::now())),
            None => crossbeam_channel::never(),
        };
        crossbeam_channel::select! {
            recv(conn.receiver) -> msg => {
                let Ok(msg) = msg else {
                    server.save_ids(true);
                    return Ok(1);
                };
                match msg {
                    Message::Request(req) => {
                        if conn.handle_shutdown(&req)? {
                            server.save_ids(true);
                            return Ok(0);
                        }
                        let synced = SYNC_METHODS.contains(&req.method.as_str());
                        if synced {
                            server.sync_disk(conn);
                        }
                        let mi_hint = server.model_for(&req.method, &req.params).ok();
                        let resp = match server.request(&req.method, req.params) {
                            Ok(mut v) => {
                                if let (Some(mi), "model/plan" | "sysml/tool") =
                                    (mi_hint, req.method.as_str())
                                {
                                    server.annotate_move(mi, &mut v);
                                }
                                Response::new_ok(req.id, v)
                            }
                            Err((code, msg)) => Response::new_err(req.id, code as i32, msg),
                        };
                        conn.sender.send(Message::Response(resp))?;
                        server.send_format_messages(conn);
                        if synced {
                            sync_watches(server, &mut watcher, &mut watched_roots, &watch_tx);
                        }
                    }
                    Message::Notification(n) => {
                        if n.method == "exit" {
                            server.save_ids(true);
                            return Ok(1);
                        }
                        if n.method == Initialized::METHOD && can_watch {
                            register_watchers(conn)?;
                        }
                        // An explicit notice of changed files takes precedence: those files are read now, so
                        // a watcher event of the same files must not later split them into other revisions.
                        if n.method == DidChangeWatchedFiles::METHOD {
                            if let Ok(p) = serde_json::from_value::<lsp_types::DidChangeWatchedFilesParams>(n.params.clone()) {
                                for ev in &p.changes {
                                    if let Some(path) = uri_to_path(ev.uri.as_str()) {
                                        pending.remove(&path);
                                    }
                                }
                                if pending.is_empty() {
                                    deadline = None;
                                }
                            }
                        }
                        server.notification(conn, n);
                        sync_watches(server, &mut watcher, &mut watched_roots, &watch_tx);
                    }
                    Message::Response(resp) => hub.response(server, resp),
                }
            }
            recv(sock_rx) -> ev => {
                if let Ok(ev) = ev {
                    hub.event(server, conn, ev);
                    sync_watches(server, &mut watcher, &mut watched_roots, &watch_tx);
                }
            }
            recv(watch_rx) -> path => {
                if let Ok(p) = path {
                    if watched_file(&p) || watched_dir_path(&p) {
                        pending.insert(p);
                        deadline = Some(Instant::now() + WATCH_DEBOUNCE);
                    }
                }
            }
            recv(save_timer) -> _ => server.save_ids(false),
            recv(rescan_timer) -> _ => server.rescan_due(conn),
            recv(timer) -> _ => {
                deadline = None;
                let paths = std::mem::take(&mut pending);
                server.watched(conn, paths);
                sync_watches(server, &mut watcher, &mut watched_roots, &watch_tx);
            }
        }
    }
}

/// Watch the dependency folders outside the workspace that a manifest or lock reload newly
/// resolved (the folder list at startup is not enough, D161).
fn sync_watches(
    server: &Server,
    watcher: &mut Option<notify::RecommendedWatcher>,
    watched: &mut Vec<PathBuf>,
    tx: &crossbeam_channel::Sender<PathBuf>,
) {
    use notify::Watcher;
    // The workspace folders as they are now (they change, D248), and the dependency folders outside them.
    let mut wanted: Vec<PathBuf> = server.roots.clone();
    wanted.extend(server.dependency_roots(&server.roots));
    let gone: Vec<PathBuf> = watched
        .iter()
        .filter(|w| !wanted.contains(w))
        .cloned()
        .collect();
    if let Some(w) = watcher.as_mut() {
        for d in &gone {
            let _ = w.unwatch(d);
        }
    }
    watched.retain(|w| !gone.contains(w));
    // Taking a watch away also takes those of the folders below it: a folder still wanted that
    // holds one of these, or lies in one, is watched again.
    if let Some(w) = watcher.as_mut() {
        for d in watched
            .iter()
            .filter(|d| gone.iter().any(|g| path_under(g, d) || path_under(d, g)))
        {
            let _ = w.watch(d, notify::RecursiveMode::Recursive);
        }
    }
    let new: Vec<PathBuf> = wanted
        .into_iter()
        .filter(|d| !watched.contains(d))
        .collect();
    if new.is_empty() {
        return;
    }
    match watcher {
        Some(w) => {
            for d in &new {
                let _ = w.watch(d, notify::RecursiveMode::Recursive);
            }
        }
        None => *watcher = start_watcher(&new, tx.clone()),
    }
    watched.extend(new);
}

/// Watch the workspace roots recursively; every changed path is sent on `tx`. `None` when the
/// platform watcher cannot start (the client's file watching still applies).
fn start_watcher(
    roots: &[PathBuf],
    tx: crossbeam_channel::Sender<PathBuf>,
) -> Option<notify::RecommendedWatcher> {
    use notify::Watcher;
    let mut w = notify::recommended_watcher(move |res: notify::Result<notify::Event>| {
        // Reads (the server's own included) are access events: only changes matter, or every scan would trigger another.
        if let Some(ev) = res.ok().filter(|e| !e.kind.is_access()) {
            for p in ev.paths {
                let _ = tx.send(p);
            }
        }
    })
    .ok()?;
    let mut any = false;
    for r in roots {
        any |= w.watch(r, notify::RecursiveMode::Recursive).is_ok();
    }
    any.then_some(w)
}

/// Requests that answer from the model and so first compare the closed files with the disk.
pub(crate) const SYNC_METHODS: &[&str] = &[
    "sysml/tool",
    "sysml/applyOps",
    "model/plan",
    "model/preview",
    "sysml/format",
];

/// A `.sysml` or `.kerml` file outside hidden, `node_modules` and `target` directories.
fn watched_file(p: &Path) -> bool {
    p.extension().is_some_and(|e| e == "sysml" || e == "kerml") && !excluded(p)
}

/// A path that may be a folder (not a model file, not in an excluded directory).
fn watched_dir_path(p: &Path) -> bool {
    !p.extension().is_some_and(|e| e == "sysml" || e == "kerml") && !excluded(p)
}

fn excluded(p: &Path) -> bool {
    p.components().any(|c| {
        let n = c.as_os_str().to_string_lossy();
        (n.starts_with('.') && n.len() > 1 && n != "..") || n == "node_modules" || n == "target"
    })
}

/// The folders the extension ships the bundled projects in (`bundledLibraries`: name to folder).
/// The core has no path to them (D170), so their text is loaded from here.
fn bundled_dirs(opts: &Value) -> HashMap<String, PathBuf> {
    opts.get("bundledLibraries")
        .and_then(Value::as_object)
        .map(|o| {
            o.iter()
                .filter_map(|(k, v)| v.as_str().map(|d| (k.clone(), PathBuf::from(d))))
                .collect()
        })
        .unwrap_or_default()
}

/// Map each opened folder to its project root and drop duplicates (D163). A folder with no
/// manifest at or above it stays as it is.
fn project_roots(folders: &[PathBuf]) -> Vec<PathBuf> {
    let mut out: Vec<PathBuf> = Vec::new();
    for f in folders {
        let r = sysml_core::project::find_project_root(f).unwrap_or_else(|| f.clone());
        if !out.contains(&r) {
            out.push(r);
        }
    }
    out
}

/// A path spelled for comparison: `/` separators, and lower case on Windows, where paths (and
/// document keys, see `key_of_uri`) are case-insensitive and the drive letter's case varies
/// between client URIs and native watcher events.
fn path_cmp_key(p: &Path) -> String {
    let s = p.to_string_lossy().replace('\\', "/");
    let s = s.trim_end_matches('/').to_string();
    if cfg!(windows) {
        s.to_lowercase()
    } else {
        s
    }
}

fn same_path(a: &Path, b: &Path) -> bool {
    path_cmp_key(a) == path_cmp_key(b)
}

/// Whether `p` is `root` or lies under it, compared as `path_cmp_key` spells them.
fn path_under(p: &Path, root: &Path) -> bool {
    let (p, r) = (path_cmp_key(p), path_cmp_key(root));
    p == r || p.strip_prefix(&r).is_some_and(|t| t.starts_with('/'))
}

/// `sysml.toml` or `sysml.lock`: a change reloads the project scope and dependencies (D161).
fn is_manifest_path(p: &Path) -> bool {
    p.file_name()
        .is_some_and(|n| n == sysml_core::manifest::MANIFEST_FILE || n == "sysml.lock")
}

/// A loaded project: its manifest and what its dependencies resolved to.
struct ProjectState {
    root: PathBuf,
    project: sysml_core::project::Project,
    resolution: sysml_core::resolver::Resolution,
    /// `lock-stale` diagnostics: `sysml.lock` against the fresh resolution (D160, D166).
    lock_diagnostics: Vec<sysml_core::Diagnostic>,
}

impl ProjectState {
    fn scope(&self) -> sysml_core::manifest::Scope {
        self.project
            .manifest
            .as_ref()
            .map(|m| m.scope.clone())
            .unwrap_or_default()
    }
}

/// `lock-stale` diagnostics of a project: `sysml.lock` against the resolution, hashing the
/// dependency files as they are on disk now.
fn lock_diagnostics_of(
    root: &Path,
    project: &sysml_core::project::Project,
    resolution: &sysml_core::resolver::Resolution,
) -> Vec<sysml_core::Diagnostic> {
    match &project.manifest {
        Some(m) => sysml_core::lock::check_lock(
            m,
            resolution,
            sysml_core::lock::read_lock(root).as_ref(),
            sysml_core::Severity::Warning,
        ),
        None => Vec::new(),
    }
}

/// Folders below `dir` (a few levels deep, outside hidden, `node_modules` and `target` folders)
/// that hold a `sysml.toml`; a project's own subfolders are not searched.
fn nested_projects(dir: &Path, depth: usize, out: &mut Vec<PathBuf>) {
    const MAX_DEPTH: usize = 3;
    if depth >= MAX_DEPTH {
        return;
    }
    let Ok(rd) = std::fs::read_dir(dir) else {
        return;
    };
    let mut dirs: Vec<PathBuf> = rd
        .flatten()
        .filter(|e| {
            e.path().is_dir() && !sysml_core::project::skipped_dir(&e.file_name().to_string_lossy())
        })
        .map(|e| e.path())
        .collect();
    dirs.sort();
    for p in dirs {
        if p.join(sysml_core::manifest::MANIFEST_FILE).is_file() {
            if !out.contains(&p) {
                out.push(p);
            }
        } else {
            nested_projects(&p, depth + 1, out);
        }
    }
}

/// The projects among `roots` (those with a `sysml.toml`), with their dependencies resolved.
fn load_projects(roots: &[PathBuf], library_paths: &[PathBuf]) -> Vec<ProjectState> {
    // A folder opened above a project (the repository, with the project in a subfolder) has no
    // manifest itself: its nested projects load with their dependencies, as `sysml check` in them does (#728).
    let mut all: Vec<PathBuf> = roots.to_vec();
    for r in roots {
        if !r.join(sysml_core::manifest::MANIFEST_FILE).is_file() {
            nested_projects(r, 0, &mut all);
        }
    }
    all.dedup();
    all.iter()
        .filter_map(|r| {
            let project = sysml_core::project::load_project(r)?;
            let resolution = project
                .manifest
                .as_ref()
                .map(|m| sysml_core::resolver::resolve_dependencies(r, m, library_paths))
                .unwrap_or_default();
            let lock_diagnostics = lock_diagnostics_of(r, &project, &resolution);
            Some(ProjectState {
                root: r.clone(),
                project,
                resolution,
                lock_diagnostics,
            })
        })
        .collect()
}

fn register_watchers(conn: &Connection) -> Result<(), BoxError> {
    let opts = DidChangeWatchedFilesRegistrationOptions {
        watchers: vec![
            FileSystemWatcher {
                glob_pattern: GlobPattern::String("**/*.{sysml,kerml}".to_string()),
                kind: None,
            },
            FileSystemWatcher {
                glob_pattern: GlobPattern::String("**/sysml.{toml,lock}".to_string()),
                kind: None,
            },
        ],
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

/// The state of a file on disk, compared to tell whether it must be read again.
#[derive(Clone, PartialEq)]
struct DiskStat {
    modified: std::time::SystemTime,
    len: u64,
    /// Inode change time (seconds, nanoseconds): a rewrite that keeps the modification time moves it.
    changed: (i64, i64),
}

/// A change this shortly before the file was read can be followed by another one with the same
/// time stamp (file systems keep it to 2 s at worst), so the text is compared until it is older.
const STAT_SETTLED: Duration = Duration::from_secs(2);

impl DiskStat {
    /// `None` when `p` is not a file (symbolic links are followed).
    fn of(p: &Path) -> Option<DiskStat> {
        let m = std::fs::metadata(p).ok().filter(|m| m.is_file())?;
        #[cfg(unix)]
        let changed = {
            use std::os::unix::fs::MetadataExt;
            (m.ctime(), m.ctime_nsec())
        };
        #[cfg(not(unix))]
        let changed = (0, 0);
        Some(DiskStat {
            modified: m.modified().ok()?,
            len: m.len(),
            changed,
        })
    }

    /// Whether the file was already unchanged for a while now, so equal stats mean equal text.
    fn settled(&self) -> bool {
        self.modified.elapsed().is_ok_and(|d| d > STAT_SETTLED)
            && (self.changed.0 == 0
                || std::time::UNIX_EPOCH
                    .checked_add(Duration::from_secs(self.changed.0.max(0) as u64 + 1))
                    .and_then(|t| t.elapsed().ok())
                    .is_some_and(|d| d > STAT_SETTLED))
    }
}

struct Server {
    /// The models: one for the whole workspace, or with `divided` one per project and last the
    /// shared model of the folders without a manifest (D242, D243).
    models: Vec<ProjectModel>,
    /// The client asked for one model per project (initialization option `projects`, D250).
    divided: bool,
    /// Keys of the documents the client has open (their text is the editor's).
    open: HashSet<String>,
    /// Last diagnostics sent per key.
    published: HashMap<String, Vec<Diagnostic>>,
    /// URI as the client or the disk index spelled it, for publishing.
    client_uri: HashMap<String, Uri>,
    /// Disk path of each key.
    paths: HashMap<String, PathBuf>,
    /// What the disk said of each closed file just before it was last read, for `sync_disk`.
    disk_stat: HashMap<PathBuf, DiskStat>,
    /// The text of each `sysml.toml` and `sysml.lock` the projects were read from (`None`: absent).
    manifest_texts: HashMap<PathBuf, Option<String>>,
    /// Keys of the bundled project files held in memory from the core's built-in text (the client
    /// gave no folder): they resolve names but are never published, saved or given IDs.
    virtual_docs: HashSet<String>,
    cache: Option<ParseCache>,
    /// Every workspace root: plans are never written outside them.
    roots: Vec<PathBuf>,
    /// The workspace folders as the client named them (each stands for the project at or above it).
    folders: Vec<PathBuf>,
    /// The client asked for one model per project (initialization option `projects`, D250); the
    /// model is divided while a manifest exists.
    projects_option: bool,
    /// Roots of models that went away since the ID files were last read: their entries move on.
    vanished: Vec<PathBuf>,
    /// The roots of the discovery records changed since they were last written (D248).
    records_stale: bool,
    /// Counts the rebuilds of `models`: an index into them is only good within one layout.
    layout: u64,
    /// Workspace roots that were removed while the server runs: files in them are not loaded again.
    closed_roots: Vec<PathBuf>,
    /// The client answers `sysml/applyPlan` and `sysml/uiTool` (it declared `reverseRequests`).
    reverse: bool,
    /// The client's workspace trust, when it told (initialization option, `sysml/trust`).
    client_trust: Option<bool>,
    /// Version of each open document, as the client last sent it.
    versions: HashMap<String, i32>,
    /// Open documents with edits not yet saved.
    dirty: HashSet<String>,
    /// Documents the user was told cannot be formatted, and what is still to be told.
    format_refused: std::cell::RefCell<HashSet<String>>,
    format_messages: std::cell::RefCell<Vec<String>>,
    /// What to tell of the division of an ID file at start (3: shown to the user, 4: logged).
    id_messages: Vec<(u8, String)>,
    /// Folders to read again at the given time (files written moments after the folder).
    rescans: Vec<(Instant, PathBuf)>,
    /// Projects (roots with a `sysml.toml`) and the settings that shape their scope.
    projects: Vec<ProjectState>,
    extra_exclude: Vec<String>,
    library_paths: Vec<PathBuf>,
    no_project: bool,
    /// Which inlay hint kinds to compute (`sysml.inlayHints.*`).
    inlay: sysml_core::inlay::InlayOptions,
    /// Folder of each bundled project the extension ships, by name.
    bundled: HashMap<String, PathBuf>,
    /// Last diagnostics sent per `sysml.toml`.
    manifest_published: HashMap<PathBuf, Vec<Diagnostic>>,
}

/// Dependents validated per step of the second pass.
const PENDING_CHUNK: usize = 8;

impl Server {
    fn new(
        roots: Vec<PathBuf>,
        extra_exclude: Vec<String>,
        library_paths: Vec<PathBuf>,
        no_project: bool,
        bundled: HashMap<String, PathBuf>,
        divided: bool,
    ) -> Server {
        let cache = match std::env::var_os("SYSML_CACHE_DIR") {
            Some(d) if !d.is_empty() => Some(ParseCache::at(d)),
            _ if std::env::var_os("SYSML_NO_CACHE").is_some() => None,
            _ => ParseCache::user_default(),
        };
        let projects = if no_project {
            Vec::new()
        } else {
            load_projects(&roots, &library_paths)
        };
        // Without a manifest anywhere there is one model, which is today's.
        let projects_option = divided;
        let divided = divided && !projects.is_empty();
        let new_engine = || Engine::new(Workspace::with_embedded_library());
        let models: Vec<ProjectModel> = if divided {
            let shared_root = roots
                .iter()
                .find(|r| !projects.iter().any(|p| same_path(&p.root, r)))
                .cloned();
            projects
                .iter()
                .map(|p| {
                    ProjectModel::new(new_engine(), Some(p.root.clone()), Some(p.root.clone()))
                })
                .chain(std::iter::once(ProjectModel::new(
                    new_engine(),
                    shared_root,
                    None,
                )))
                .collect()
        } else {
            vec![ProjectModel::new(
                new_engine(),
                roots.first().cloned(),
                None,
            )]
        };
        let mut s = Server {
            models,
            divided,
            open: HashSet::new(),
            published: HashMap::new(),
            client_uri: HashMap::new(),
            paths: HashMap::new(),
            cache,
            roots: roots.clone(),
            folders: roots.clone(),
            projects_option,
            records_stale: false,
            layout: 0,
            closed_roots: Vec::new(),
            vanished: Vec::new(),
            reverse: false,
            client_trust: None,
            versions: HashMap::new(),
            dirty: HashSet::new(),
            format_refused: Default::default(),
            format_messages: Default::default(),
            id_messages: Vec::new(),
            rescans: Vec::new(),
            projects,
            extra_exclude,
            library_paths,
            no_project,
            inlay: Default::default(),
            bundled,
            manifest_published: HashMap::new(),
            disk_stat: HashMap::new(),
            manifest_texts: HashMap::new(),
            virtual_docs: HashSet::new(),
        };
        let mut loaded: Vec<(usize, Vec<(String, PathBuf)>)> = Vec::new();
        for mi in 0..s.models.len() {
            let mut files = Vec::new();
            for f in s.scope_files_of(mi) {
                let Ok(url) = url::Url::from_file_path(&f) else {
                    continue;
                };
                let Some(key) = key_of_uri(url.as_str()) else {
                    continue;
                };
                if let Ok(u) = Uri::from_str(url.as_str()) {
                    s.client_uri.insert(key.clone(), u);
                }
                s.paths.insert(key.clone(), f.clone());
                files.push((key, f));
            }
            loaded.push((mi, files));
        }
        // Before the files are read: a write in between shows as a change at the next `sync_disk`.
        let mut stamped = HashSet::new();
        for (_, files) in &loaded {
            for (_, p) in files {
                if stamped.insert(p.clone()) {
                    s.stamp(p);
                }
            }
        }
        // Parallel cold index; unchanged files come from the parse cache.
        for (mi, files) in &loaded {
            if s.divided && files.is_empty() {
                continue; // the revision of one project stays what it is without the option (D250)
            }
            s.models[*mi]
                .engine
                .add_loaded(load_files(files, s.cache.as_ref()));
        }
        s.sync_virtual_docs(&mut Vec::new());
        let mut undivided = s.migrate_ids();
        for mi in 0..s.models.len() {
            if let Some(root) = s.models[mi].root.clone() {
                let (sc, _warnings) = sysml_core::ids::Sidecar::load(
                    &sysml_core::ids::Sidecar::path_for(&root),
                    &root,
                )
                .unwrap_or_default();
                s.models[mi].ids = sysml_core::ids::IdTable::new(sc);
                for (_, more) in undivided.extract_if(.., |u| u.0 == mi) {
                    s.models[mi].ids.keep(more);
                }
                s.adopt_other_projects_ids(mi);
            }
            s.models[mi].touch = s.owned_keys(mi).into_iter().collect();
        }
        s.sync_ids(true);
        s.manifest_texts = s.read_manifests();
        s
    }

    /// Hold the built-in text of each bundled project a manifest depends on and the client gave no
    /// folder for (#813), and drop the ones no manifest depends on any more.
    /// Only the workspace files they affect are added to `affected`.
    fn sync_virtual_docs(&mut self, affected: &mut Vec<String>) {
        let mut touched: HashSet<String> = HashSet::new();
        for mi in 0..self.models.len() {
            let mut wanted: Vec<(String, &'static str)> = Vec::new();
            let mut seen = HashSet::new();
            for p in self.states_of(mi) {
                for pkg in &p.resolution.packages {
                    if pkg.root.is_none()
                        && pkg.source == sysml_core::resolver::PackageSource::Bundled
                        && !self.bundled.contains_key(&pkg.name)
                        && seen.insert(pkg.name.clone())
                    {
                        for (file, text) in sysml_core::dependencies::bundled_files(&pkg.name) {
                            wanted.push((
                                format!(
                                    "{}{}/{file}",
                                    sysml_core::dependencies::BUNDLED_URI_PREFIX,
                                    pkg.name
                                ),
                                text,
                            ));
                        }
                    }
                }
            }
            let keep: HashSet<&String> = wanted.iter().map(|w| &w.0).collect();
            let gone: Vec<String> = self.models[mi]
                .virtual_keys
                .iter()
                .filter(|k| !keep.contains(k))
                .cloned()
                .collect();
            touched.extend(gone.iter().cloned());
            for k in &gone {
                self.models[mi].virtual_keys.remove(k);
                affected.extend(self.models[mi].engine.remove(k));
            }
            for (key, text) in wanted {
                if self.models[mi].virtual_keys.insert(key.clone()) {
                    affected.extend(self.models[mi].engine.set_text(&key, text.to_string()));
                    touched.insert(key);
                }
            }
        }
        self.virtual_docs = self
            .models
            .iter()
            .flat_map(|m| m.virtual_keys.iter().cloned())
            .collect();
        affected.retain(|k| !touched.contains(k) && !self.virtual_docs.contains(k));
    }

    /// Note the state of a closed file, before it is read. Files still changing are not noted, so
    /// `sync_disk` compares their text.
    fn stamp(&mut self, p: &Path) {
        match DiskStat::of(p).filter(DiskStat::settled) {
            Some(d) => {
                self.disk_stat.insert(p.to_path_buf(), d);
            }
            None => {
                self.disk_stat.remove(p);
            }
        }
    }

    /// The manifest and lock texts of the roots, the projects and their folder dependencies.
    fn read_manifests(&self) -> HashMap<PathBuf, Option<String>> {
        if self.no_project {
            return HashMap::new();
        }
        let dirs = self.roots.iter().chain(self.projects.iter().flat_map(|p| {
            std::iter::once(&p.root)
                .chain(p.resolution.packages.iter().filter_map(|k| k.root.as_ref()))
        }));
        let mut out = HashMap::new();
        for d in dirs {
            for f in [sysml_core::manifest::MANIFEST_FILE, "sysml.lock"] {
                out.entry(d.join(f))
                    .or_insert_with_key(|p| std::fs::read_to_string(p).ok());
            }
        }
        out
    }

    /// Before a tool call: compare the closed files held with the disk and reload those that
    /// changed, including files added to or deleted from the scope and changed manifests. Only
    /// files whose stat changed, or that were written moments ago, are read. Open documents keep
    /// the client's text.
    pub(crate) fn sync_disk(&mut self, conn: &Connection) {
        let manifests = self.read_manifests();
        let stale = manifests
            .iter()
            .find(|(p, t)| self.manifest_texts.get(*p) != Some(*t))
            .map(|(p, _)| p.clone());
        if let Some(p) = stale {
            self.watched(conn, BTreeSet::from([p]));
            // The texts read before the reload; the folders it added are read now.
            self.manifest_texts = self.read_manifests();
            self.manifest_texts.extend(manifests);
        }
        let mut due: BTreeSet<PathBuf> = BTreeSet::new();
        let mut seen: Vec<(PathBuf, DiskStat)> = Vec::new();
        for (key, p) in &self.paths {
            if self.open.contains(key) {
                continue;
            }
            let held = self.text_of(key).map(String::as_str);
            let Some(now) = DiskStat::of(p) else {
                if held.is_some() {
                    due.insert(p.clone());
                }
                continue;
            };
            if self.disk_stat.get(p) == Some(&now) {
                continue;
            }
            match std::fs::read_to_string(p) {
                Ok(t) if held == Some(t.as_str()) => seen.push((p.clone(), now)),
                Ok(_) => {
                    due.insert(p.clone());
                    if held.is_none() {
                        seen.push((p.clone(), now)); // perhaps out of scope: looked at once
                    }
                }
                // Not readable now, or caught in the middle of a character: the text held stays
                // and the file is read again at the next call.
                Err(_) => {}
            }
        }
        for (p, now) in seen {
            if now.settled() {
                self.disk_stat.insert(p, now);
            }
        }
        let held: HashSet<String> = self.paths.values().map(|p| path_cmp_key(p)).collect();
        for f in self.scope_files() {
            if !held.contains(&path_cmp_key(&f)) {
                due.insert(f);
            }
        }
        if !due.is_empty() {
            self.watched(conn, due);
        }
    }

    /// The path stored in the sidecar for `key`: relative to the root of its model, `/` separated.
    fn rel_of(&self, key: &str) -> String {
        self.rel_in(self.owner(key), key)
    }

    /// The path tools working in model `mi` show for `key`: relative to that model's root. A file of
    /// another project keeps its whole key, so it is never taken for an own file of the same name.
    fn rel_in(&self, mi: usize, key: &str) -> String {
        match (self.paths.get(key), &self.models[mi].root) {
            (Some(p), Some(r)) => p.strip_prefix(r).map_or_else(
                |_| key.to_string(),
                |q| q.to_string_lossy().replace('\\', "/"),
            ),
            _ => key.to_string(),
        }
    }

    /// Remember that the IDs of `key` are to be reconciled (in the model it belongs to).
    fn touch_key(&mut self, key: &str) {
        let mi = self.owner(key);
        self.models[mi].touch.insert(key.to_string());
    }

    /// Reconcile the IDs of the files touched since the last call (`all`: also forget sidecar
    /// files that no longer exist).
    fn sync_ids(&mut self, all: bool) {
        for mi in 0..self.models.len() {
            self.sync_ids_of(mi, all);
        }
    }

    fn sync_ids_of(&mut self, mi: usize, all: bool) {
        let keys = std::mem::take(&mut self.models[mi].touch);
        if keys.is_empty() && !all {
            return;
        }
        let mut present: Vec<(String, String)> = Vec::new();
        let mut removed: Vec<(String, String)> = Vec::new();
        for k in &keys {
            // The sidecar covers the project's own files only (D154): dependency and bundled files are skipped.
            if self.virtual_docs.contains(k)
                || self.owner(k) != mi
                || self
                    .paths
                    .get(k)
                    .is_some_and(|p| !self.roots.iter().any(|r| path_under(p, r)))
            {
                continue;
            }
            let rel = self.rel_of(k);
            let m = &self.models[mi];
            if m.engine.ws.slot_of(k).is_some() && m.engine.text(k).is_some() {
                present.push((k.clone(), rel));
            } else {
                removed.push((k.clone(), rel));
            }
        }
        let stale = if all {
            let rels: HashSet<String> = present.iter().map(|p| p.1.clone()).collect();
            let mut stale = self.models[mi].ids.stale_files(&rels);
            // Entries of a file that belongs to another project, or to a folder that is not open,
            // stay as they are (D245 rule 4).
            stale.retain(|f| self.stale_is_ours(mi, f));
            stale
        } else {
            Vec::new()
        };
        let m = &mut self.models[mi];
        let engine = &m.engine;
        let inputs: Vec<sysml_core::ids::Input> = present
            .iter()
            .filter_map(|(k, rel)| {
                let slot = engine.ws.slot_of(k)?;
                Some(sysml_core::ids::Input {
                    key: k,
                    rel,
                    tree: engine.ws.tree(slot),
                    source: engine.text(k)?,
                    broken: !engine.errors(k).is_empty(),
                })
            })
            .collect();
        let now = sysml_core::ids::live::now_secs();
        let ok = m.ids.update(&inputs, &removed, &stale, now).is_ok();
        if ok && m.ids.is_dirty() {
            m.ids_dirty_since.get_or_insert_with(Instant::now);
        }
    }

    /// Write `.sysml/ids.json` of each model that has unsaved changes.
    fn save_ids(&mut self, shutdown: bool) {
        let now = sysml_core::ids::live::now_secs();
        for mi in 0..self.models.len() {
            self.keep_foreign_ids(mi);
            let m = &mut self.models[mi];
            m.ids_dirty_since = None;
            // A root that is gone is not made again.
            if let Some(root) = m.root.as_ref().filter(|r| r.is_dir()) {
                let _ = m
                    .ids
                    .save(&sysml_core::ids::Sidecar::path_for(root), now, shutdown);
            }
            // Pending tombstones expire by time: come back to commit them.
            if !shutdown && m.ids.has_pending() {
                m.ids_dirty_since = Some(Instant::now());
            }
        }
    }

    /// The keys of all documents of the workspace, library and bundled files left out.
    fn all_keys(&self) -> Vec<String> {
        let mut keys: Vec<String> = self
            .models
            .iter()
            .flat_map(|m| m.engine.ws.workspace_docs().map(|(_, d)| d.uri.clone()))
            .filter(|k| !self.virtual_docs.contains(k))
            .collect();
        keys.sort();
        keys.dedup();
        keys
    }

    /// The documents model `mi` holds, its dependencies included (bundled files left out).
    fn model_keys(&self, mi: usize) -> Vec<String> {
        let mut keys: Vec<String> = self.models[mi]
            .engine
            .ws
            .workspace_docs()
            .map(|(_, d)| d.uri.clone())
            .filter(|k| !self.virtual_docs.contains(k))
            .collect();
        keys.sort();
        keys
    }

    /// The documents of model `mi` that belong to it (not its dependencies).
    fn owned_keys(&self, mi: usize) -> Vec<String> {
        let mut keys: Vec<String> = self.models[mi]
            .engine
            .ws
            .workspace_docs()
            .map(|(_, d)| d.uri.clone())
            .filter(|k| !self.virtual_docs.contains(k) && self.owner(k) == mi)
            .collect();
        keys.sort();
        keys
    }

    /// Re-read `key` from disk (or forget it when the file is gone), unless the client has it
    /// open. Returns the keys whose diagnostics may change.
    fn reload_disk(&mut self, key: &str) -> Vec<String> {
        let Some(path) = self.paths.get(key).cloned() else {
            return Vec::new();
        };
        if self.open.contains(key) {
            // A clean open document whose file is gone leaves the model.
            if !self.dirty.contains(key) && !path.exists() && self.has_text(key) {
                return self.remove_all(key);
            }
            // An open document that left the model with its file reads the file again when it comes back (the
            // editor's text is the file's: it has no unsaved edits).
            if self.dirty.contains(key) || self.has_text(key) {
                return Vec::new();
            }
        }
        if !path.is_file() {
            return if self.has_text(key) {
                self.remove_all(key)
            } else {
                Vec::new()
            };
        }
        self.stamp(&path);
        let holders = self.holders(key);
        if let Some(new) = std::fs::read_to_string(&path).ok().as_deref() {
            if holders
                .iter()
                .all(|&mi| self.models[mi].engine.text(key) == Some(new))
                && self.has_text(key)
            {
                return Vec::new();
            }
        }
        match load_file(key, &path, self.cache.as_ref()) {
            Some(f) => {
                let need: Vec<usize> = holders
                    .into_iter()
                    .filter(|&mi| self.models[mi].engine.text(key) != Some(f.text.as_str()))
                    .collect();
                self.set_parsed_in(&need, key, f.text, f.parsed)
            }
            None => {
                self.disk_stat.remove(&path);
                Vec::new()
            }
        }
    }

    /// Whether the file of `key` holds this text (a byte order mark, which editors take off, aside).
    fn is_on_disk(&self, key: &str, text: &str) -> bool {
        const BOM: u64 = 3;
        let Some(path) = self.paths.get(key) else {
            return false;
        };
        let len = text.len() as u64;
        std::fs::metadata(path).is_ok_and(|m| m.len() == len || m.len() == len + BOM)
            && std::fs::read_to_string(path)
                .is_ok_and(|t| t.strip_prefix('\u{feff}').unwrap_or(&t) == text)
    }

    /// `sysml/unsaved` `{folder}`: the open documents with unsaved edits, of every project, for
    /// commands that read all other files from disk. The IDs are written first, so the caller
    /// finds those of new elements in the ID file below `idsRoot`.
    pub(crate) fn unsaved(&mut self, params: &Value) -> Value {
        self.sync_ids(false);
        self.save_ids(false);
        let mut keys: Vec<&String> = self.dirty.iter().collect();
        keys.sort();
        let documents: Vec<Value> = keys
            .into_iter()
            .filter(|k| self.open.contains(*k))
            .filter_map(|k| {
                let text = self.text_of(k)?;
                let uri = self.lsp_uri(k)?;
                (!self.is_on_disk(k, text)).then(|| json!({"uri": uri.as_str(), "text": text}))
            })
            .collect();
        let ids_root = params
            .get("folder")
            .and_then(Value::as_str)
            .and_then(|f| self.models[self.owner_of_path(Path::new(f))].root.clone());
        json!({"documents": documents, "idsRoot": ids_root})
    }

    /// Drop the diagnostics of a document that no longer has any text.
    fn forget_if_gone(&mut self, conn: &Connection, key: &str) {
        if self.text_of(key).is_none() {
            self.send(conn, key, Vec::new());
            self.published.remove(key);
        }
    }

    /// Remove the documents under a folder that is gone (except those with unsaved edits).
    fn remove_under(&mut self, dir: &Path, changed: &mut Vec<String>, affected: &mut Vec<String>) {
        let keys: Vec<String> = self
            .paths
            .iter()
            .filter(|(_, p)| p.starts_with(dir) && p.as_path() != dir)
            .map(|(k, _)| k.clone())
            .collect();
        for key in keys {
            if self.open.contains(&key) && self.dirty.contains(&key) {
                continue;
            }
            if self.has_text(&key) {
                affected.extend(self.remove_all(&key));
                changed.push(key);
            }
        }
    }

    /// The files of a project's dependencies (bundled text the client gave a folder for, path and library folders).
    fn dependency_files(&self, p: &ProjectState, found: &mut Vec<PathBuf>) {
        for pkg in &p.resolution.packages {
            if pkg.root.is_none() && pkg.source == sysml_core::resolver::PackageSource::Bundled {
                if let Some(dir) = self.bundled.get(&pkg.name) {
                    found.extend(sysml_core::project::collect_project_files(
                        dir,
                        &Default::default(),
                        &[],
                    ));
                }
            }
            if let Some(dir) = &pkg.root {
                let scope = pkg
                    .manifest
                    .as_ref()
                    .map(|m| m.scope.clone())
                    .unwrap_or_default();
                found.extend(sysml_core::project::collect_project_files(dir, &scope, &[]));
            }
        }
    }

    /// Every model file in scope: per project root the files `[scope]` selects plus those of the
    /// dependencies, per other root every model file (as before manifests existed).
    fn scope_files(&self) -> Vec<PathBuf> {
        let mut found: Vec<PathBuf> = (0..self.models.len())
            .flat_map(|mi| self.scope_files_of(mi))
            .collect();
        found.sort();
        found.dedup();
        found
    }

    /// The files model `mi` holds. A divided workspace: a project's own files per its `[scope]`
    /// with those of its dependencies, or for the shared model the files of the folders without a
    /// manifest that no project owns (D243).
    fn scope_files_of(&self, mi: usize) -> Vec<PathBuf> {
        if !self.divided {
            return self.undivided_scope_files();
        }
        let mut found = Vec::new();
        match self.state_of(mi) {
            Some(p) => {
                found.extend(sysml_core::project::collect_project_files(
                    &p.root,
                    &p.scope(),
                    &self.extra_exclude,
                ));
                self.dependency_files(p, &mut found);
            }
            None => {
                for r in &self.roots {
                    if !self.has_own_model(r) {
                        let mut all = Vec::new();
                        collect(r, &mut all);
                        found.extend(all.into_iter().filter(|f| self.owner_of_path(f) == mi));
                    }
                }
            }
        }
        found.sort();
        found.dedup();
        found
    }

    fn undivided_scope_files(&self) -> Vec<PathBuf> {
        let mut found = Vec::new();
        for r in &self.roots {
            match self.projects.iter().find(|p| &p.root == r) {
                Some(p) => {
                    let scope = p.scope();
                    found.extend(sysml_core::project::collect_project_files(
                        r,
                        &scope,
                        &self.extra_exclude,
                    ));
                    self.dependency_files(p, &mut found);
                }
                None => collect(r, &mut found),
            }
        }
        // Projects found below a root: their own files are under the root, their dependencies are not.
        for p in &self.projects {
            if !self.roots.iter().any(|r| &p.root == r) {
                self.dependency_files(p, &mut found);
            }
        }
        found.sort();
        found.dedup();
        found
    }

    /// Split model files into the project's own and its dependencies' (files outside every root:
    /// bundled and outside path or library folders), so tools resolve names in dependencies but
    /// never edit them or give them IDs. A bundled dependency the client gave no folder for is
    /// added from the text built into the core, as the headless CLI does.
    pub(crate) fn split_dependencies(
        &self,
        mi: usize,
        files: Vec<sysml_core::edit::SourceFile>,
    ) -> (
        Vec<sysml_core::edit::SourceFile>,
        Vec<sysml_core::edit::SourceFile>,
    ) {
        let (deps, own): (Vec<_>, Vec<_>) = files.into_iter().partition(|f| {
            !self.roots.is_empty()
                && url::Url::parse(&f.uri)
                    .ok()
                    .and_then(|u| u.to_file_path().ok())
                    .is_some_and(|p| {
                        !self.roots.iter().any(|r| path_under(&p, r))
                            // Files of another open project are dependencies here (D246).
                            || (self.divided && self.owner_of_path(&p) != mi)
                    })
        });
        // A file of another open project is named by that project, as `<project>/<path in it>`: the same on every machine.
        let mut deps = deps;
        for f in &mut deps {
            if let Some(name) = url::Url::parse(&f.uri)
                .ok()
                .and_then(|u| u.to_file_path().ok())
                .and_then(|p| self.stable_dependency_file(&p))
            {
                f.file = name;
            }
        }
        let mut seen = HashSet::new();
        for p in self.states_of(mi) {
            for pkg in &p.resolution.packages {
                if pkg.root.is_none()
                    && pkg.source == sysml_core::resolver::PackageSource::Bundled
                    && !self.bundled.contains_key(&pkg.name)
                    && seen.insert(pkg.name.clone())
                {
                    for (file, text) in sysml_core::dependencies::bundled_files(&pkg.name) {
                        deps.push(sysml_core::edit::SourceFile {
                            uri: format!(
                                "{}{}/{file}",
                                sysml_core::dependencies::BUNDLED_URI_PREFIX,
                                pkg.name
                            ),
                            file: format!("{}/{file}", pkg.name),
                            text: text.to_string(),
                        });
                    }
                }
            }
        }
        (own, deps)
    }

    /// `<project name>/<path inside its root>` for a file of an open project or of a dependency with
    /// a folder (the manifest name, else the folder name).
    pub(crate) fn stable_dependency_file(&self, p: &Path) -> Option<String> {
        let open = self.projects.iter().map(|ps| {
            let name = ps.project.manifest.as_ref().map(|m| m.project.name.clone());
            (ps.root.as_path(), name)
        });
        let packages = self.projects.iter().flat_map(|ps| {
            ps.resolution
                .packages
                .iter()
                .filter_map(|d| Some((d.root.as_deref()?, Some(d.name.clone()))))
        });
        let mut best: Option<(&Path, Option<String>)> = None;
        for (root, name) in open.chain(packages) {
            let longer = best
                .as_ref()
                .is_none_or(|(b, _)| root.as_os_str().len() > b.as_os_str().len());
            if longer && path_under(p, root) {
                best = Some((root, name));
            }
        }
        let (root, name) = best?;
        let name = name
            .filter(|n| !n.is_empty())
            .or_else(|| Some(root.file_name()?.to_string_lossy().into_owned()))?;
        let rel = p
            .strip_prefix(root)
            .ok()?
            .to_string_lossy()
            .replace('\\', "/");
        Some(format!("{name}/{rel}"))
    }

    /// `dependency-shadowed` (as `sysml check` reports it): a package of this file has the name of a package of a dependency file,
    /// so names from both are ambiguous. Shown in Problems on the package of the project's own file.
    fn shadow_diagnostics(&self, key: &str) -> Vec<sysml_core::validate::Diagnostic> {
        let mi = self.publisher(key);
        let Some(model) = self.models.get(mi) else {
            return Vec::new();
        };
        if self.roots.is_empty()
            || self.virtual_docs.contains(key)
            || self.is_dependency_file(mi, key)
        {
            return Vec::new();
        }
        let ws = &model.engine.ws;
        let Some(slot) = ws.slot_of(key) else {
            return Vec::new();
        };
        let mut dep_roots: Vec<(String, String)> = Vec::new();
        for (dslot, d) in ws.workspace_docs() {
            if d.uri != key && self.is_dependency_file(mi, &d.uri) {
                for r in ws.doc_roots(dslot) {
                    let e = ws.el(r);
                    if let ("package", Some(n)) = (e.kind.as_str(), &e.name) {
                        let file = d.uri.rsplit('/').next().unwrap_or(&d.uri).to_string();
                        dep_roots.push((n.clone(), file));
                    }
                }
            }
        }
        let mut out = Vec::new();
        for r in ws.doc_roots(slot) {
            let e = ws.el(r);
            let ("package", Some(n)) = (e.kind.as_str(), &e.name) else {
                continue;
            };
            if let Some((_, from)) = dep_roots.iter().find(|(dn, _)| dn == n) {
                let sp = e.name_span.unwrap_or(e.span);
                out.push(sysml_core::validate::Diagnostic {
                    code: "dependency-shadowed".into(),
                    severity: sysml_core::validate::Severity::Warning,
                    message: format!(
                        "package '{n}' has the name of a package of the dependency file '{from}', so names from both are ambiguous"
                    ),
                    start: sp.start_pos,
                    end: sp.end_pos,
                    element: None,
                });
            }
        }
        out
    }

    /// Whether the file `key` is a dependency of model `mi` (outside every root, or in another open project).
    fn is_dependency_file(&self, mi: usize, key: &str) -> bool {
        let Some(p) = self.paths.get(key) else {
            return false;
        };
        !self.roots.iter().any(|r| path_under(p, r))
            || (self.divided && self.owner_of_path(p) != mi)
    }

    /// Whether `p` lies in the folder of a path or library dependency of some project.
    fn in_dependency(&self, p: &Path) -> bool {
        self.projects.iter().any(|ps| {
            ps.resolution
                .packages
                .iter()
                .any(|pkg| pkg.root.as_deref().is_some_and(|r| path_under(p, r)))
        })
    }

    /// A file inside a dependency changed: its hash may differ from the lock, so the
    /// `lock-stale` diagnostics are computed again and published when they changed.
    fn refresh_lock(&mut self, conn: &Connection) {
        for ps in &mut self.projects {
            ps.lock_diagnostics = lock_diagnostics_of(&ps.root, &ps.project, &ps.resolution);
        }
        self.publish_manifests(conn);
    }

    /// Roots of the dependencies that lie outside `roots` (watched for changes too).
    fn dependency_roots(&self, roots: &[PathBuf]) -> Vec<PathBuf> {
        let mut out: Vec<PathBuf> = Vec::new();
        for p in &self.projects {
            for pkg in &p.resolution.packages {
                if let Some(d) = &pkg.root {
                    if !roots.iter().any(|r| d.starts_with(r)) && !out.contains(d) {
                        out.push(d.clone());
                    }
                }
            }
        }
        out
    }

    /// Whether `p` lies in a workspace folder that was removed, and in nothing that is still open.
    fn in_closed_root(&self, p: &Path) -> bool {
        self.closed_roots.iter().any(|r| path_under(p, r))
            && !self.roots.iter().any(|r| path_under(p, r))
            && !self.in_dependency(p)
    }

    /// Whether the model file `p` belongs to the model: a file under a project root or one of its
    /// dependencies must be in that project's scope (a nested project's file belongs to that
    /// project only, D152); a file under a root with no manifest always is.
    fn file_allowed(&self, p: &Path) -> bool {
        if self.in_closed_root(p) {
            return false;
        }
        if self.no_project {
            return true;
        }
        let Some(m) = p.parent().and_then(sysml_core::project::find_project_root) else {
            return true;
        };
        let scope_of = |scope: &sysml_core::manifest::Scope, extra: &[String]| {
            p.strip_prefix(&m).ok().is_some_and(|rel| {
                sysml_core::project::in_scope(
                    scope,
                    extra,
                    &rel.to_string_lossy().replace('\\', "/"),
                )
            })
        };
        if let Some(ps) = self.projects.iter().find(|ps| same_path(&ps.root, &m)) {
            return scope_of(&ps.scope(), &self.extra_exclude);
        }
        for ps in &self.projects {
            for pkg in &ps.resolution.packages {
                if pkg.root.as_deref().is_some_and(|r| same_path(r, &m)) {
                    let scope = pkg
                        .manifest
                        .as_ref()
                        .map(|mf| mf.scope.clone())
                        .unwrap_or_default();
                    return scope_of(&scope, &[]);
                }
            }
        }
        // A nested project inside a folder with no manifest: today's behaviour.
        self.roots
            .iter()
            .any(|r| path_under(p, r) && !self.projects.iter().any(|ps| same_path(&ps.root, r)))
    }

    /// Load one model file from disk into the model.
    fn add_file(&mut self, f: PathBuf, changed: &mut Vec<String>, affected: &mut Vec<String>) {
        let Ok(url) = url::Url::from_file_path(&f) else {
            return;
        };
        let Some(key) = key_of_uri(url.as_str()) else {
            return;
        };
        if let Ok(u) = Uri::from_str(url.as_str()) {
            self.client_uri.entry(key.clone()).or_insert(u);
        }
        self.paths.insert(key.clone(), f);
        let before = self.text_of(&key).cloned();
        let a = self.reload_disk(&key);
        self.touch_key(&key);
        // A new file, or new text, changes the model even when nothing refers to it.
        if !a.is_empty() || before.as_deref() != self.text_of(&key).map(String::as_str) {
            changed.push(key);
            affected.extend(a);
        }
    }

    /// Load the model files under a folder from disk.
    fn scan_dir(&mut self, dir: &Path, changed: &mut Vec<String>, affected: &mut Vec<String>) {
        let mut found = Vec::new();
        collect(dir, &mut found);
        for f in found {
            if self.file_allowed(&f) {
                self.add_file(f, changed, affected);
            }
        }
    }

    /// `sysml.toml` or `sysml.lock` changed: read the projects again, drop the documents that
    /// left the scope, load those that entered it, and publish the manifest diagnostics (D161).
    fn reload_projects(
        &mut self,
        conn: &Connection,
        changed: &mut Vec<String>,
        affected: &mut Vec<String>,
    ) {
        if self.no_project {
            return;
        }
        // A manifest above a folder moves the project that folder stands for.
        let roots = project_roots(&self.folders);
        self.records_stale |= roots != self.roots;
        self.roots = roots;
        self.projects = load_projects(&self.roots, &self.library_paths);
        self.reshape(conn, changed, affected);
    }

    /// Workspace folders added or removed: the projects, models, watches and discovery records
    /// follow without a restart; IDs are saved first, the problems of what goes away are cleared (D248).
    fn folders_changed(
        &mut self,
        conn: &Connection,
        added: Vec<PathBuf>,
        removed: Vec<PathBuf>,
        changed: &mut Vec<String>,
        affected: &mut Vec<String>,
    ) {
        let mut folders = self.folders.clone();
        folders.retain(|f| !removed.iter().any(|r| same_path(r, f)));
        for a in added {
            if !folders.iter().any(|f| same_path(f, &a)) {
                folders.push(a);
            }
        }
        self.folders = folders;
        let roots = if self.no_project {
            self.folders.clone()
        } else {
            project_roots(&self.folders)
        };
        self.records_stale |= roots != self.roots;
        let old = std::mem::replace(&mut self.roots, roots);
        self.closed_roots.extend(old);
        let open = &self.roots;
        self.closed_roots
            .retain(|r| !open.iter().any(|o| same_path(o, r)));
        self.projects = if self.no_project {
            Vec::new()
        } else {
            load_projects(&self.roots, &self.library_paths)
        };
        self.reshape(conn, changed, affected);
        self.manifest_texts = self.read_manifests();
    }

    /// Bring the models and their files to the projects there are now.
    fn reshape(
        &mut self,
        conn: &Connection,
        changed: &mut Vec<String>,
        affected: &mut Vec<String>,
    ) {
        let divided_now = self.projects_option && !self.projects.is_empty();
        let before = self.all_keys();
        let layout_changed = self.rebuild_models(divided_now, changed);
        if self.divided {
            self.resync_models(conn, changed, affected);
            if layout_changed {
                self.reload_sidecars();
            }
            // The problems of documents that no model holds any more are cleared.
            for k in &before {
                self.forget_if_gone(conn, k);
            }
            self.sync_virtual_docs(affected);
            self.publish_manifests(conn);
            return;
        }
        let wanted = self.scope_files();
        let want: HashSet<String> = wanted.iter().map(|p| path_cmp_key(p)).collect();
        let gone: Vec<String> = self
            .paths
            .iter()
            .filter(|(k, p)| {
                !want.contains(&path_cmp_key(p))
                    && !self.open.contains(*k)
                    && self.has_text(k)
                    && !self.roots_without_manifest_hold(p)
            })
            .map(|(k, _)| k.clone())
            .collect();
        for key in gone {
            affected.extend(self.remove_all(&key));
            changed.push(key.clone());
            self.forget_if_gone(conn, &key);
        }
        // Only files that are not loaded yet: those whose scope status did not change keep their model.
        let loaded: HashSet<String> = self
            .paths
            .iter()
            .filter(|(k, _)| self.has_text(k))
            .map(|(_, p)| path_cmp_key(p))
            .collect();
        for f in wanted {
            if !loaded.contains(&path_cmp_key(&f)) {
                self.add_file(f, changed, affected);
            }
        }
        if layout_changed {
            self.reload_sidecars();
        }
        for k in &before {
            self.forget_if_gone(conn, k);
        }
        self.sync_virtual_docs(affected);
        self.publish_manifests(conn);
    }

    /// Give the models the layout the projects now have (D248): one per project and the shared
    /// one last, or one for everything. Models that stay keep their files and IDs; IDs are saved
    /// first. Returns whether anything changed. Every document is announced, so the problems of
    /// those that change model are published again by their new owner.
    fn rebuild_models(&mut self, divided_now: bool, changed: &mut Vec<String>) -> bool {
        let want_roots: Vec<Option<PathBuf>> = if divided_now {
            self.projects
                .iter()
                .map(|p| Some(p.root.clone()))
                .chain(std::iter::once(None))
                .collect()
        } else {
            vec![None]
        };
        let shared_root = if divided_now {
            self.roots
                .iter()
                .find(|r| !self.projects.iter().any(|p| same_path(&p.root, r)))
                .cloned()
        } else {
            self.roots.first().cloned()
        };
        let have: Vec<Option<PathBuf>> = self.models.iter().map(|m| m.project.clone()).collect();
        let same_layout = self.divided == divided_now
            && have.len() == want_roots.len()
            && have.iter().zip(&want_roots).all(|(a, b)| match (a, b) {
                (Some(a), Some(b)) => same_path(a, b),
                (None, None) => true,
                _ => false,
            });
        let shared_moved = {
            let last = self.models.last().and_then(|m| m.root.clone());
            match (&last, &shared_root) {
                (Some(a), Some(b)) => !same_path(a, b),
                (None, None) => false,
                _ => true,
            }
        };
        if same_layout && !shared_moved {
            return false;
        }
        // The IDs are written under the roots they had.
        self.sync_ids(false);
        // Not as at shutdown: an element removed a moment ago can still be found in another file
        // (a checkout that moves files and manifests), so it is no tombstone yet.
        self.save_ids(false);
        changed.extend(self.all_keys());
        for (i, m) in self.models.iter().enumerate() {
            let Some(r) = &m.root else { continue };
            let kept = if i + 1 == self.models.len() {
                shared_root.as_ref().is_some_and(|s| same_path(s, r))
            } else {
                divided_now && self.projects.iter().any(|p| same_path(&p.root, r))
            };
            if !kept {
                self.vanished.push(r.clone());
            }
        }
        // Open documents keep their text, whatever model they end up in.
        let open_texts: Vec<(String, String)> = self
            .open
            .iter()
            .filter_map(|k| self.text_of(k).map(|t| (k.clone(), t.clone())))
            .collect();
        let mut old: Vec<Option<ProjectModel>> = std::mem::take(&mut self.models)
            .into_iter()
            .map(Some)
            .collect();
        let new_engine = || Engine::new(Workspace::with_embedded_library());
        let last = old.len() - 1;
        let mut shared = old[last]
            .take()
            .unwrap_or_else(|| ProjectModel::new(new_engine(), None, None));
        let mut models: Vec<ProjectModel> = Vec::new();
        if divided_now {
            for p in &self.projects {
                let found = old
                    .iter_mut()
                    .find(|m| {
                        m.as_ref()
                            .and_then(|m| m.project.as_deref())
                            .is_some_and(|r| same_path(r, &p.root))
                    })
                    .and_then(Option::take);
                models.push(found.unwrap_or_else(|| {
                    ProjectModel::new(new_engine(), Some(p.root.clone()), Some(p.root.clone()))
                }));
            }
        }
        shared.project = None;
        shared.root = shared_root;
        models.push(shared);
        // A model whose project went away: its problems are cleared when its files leave (below).
        self.models = models;
        self.divided = divided_now;
        self.layout += 1;
        self.records_stale = true;
        for (k, t) in open_texts {
            if self.models[self.owner(&k)].engine.text(&k).is_none() {
                self.set_text_all(&k, t);
            }
        }
        true
    }

    /// Read the ID files again after the models were reshaped: the entries of files that changed
    /// project are first moved to the ID file of their new project (D245), then every model
    /// reconciles its own files against what it read.
    fn reload_sidecars(&mut self) {
        let mut pending = Vec::new();
        for r in std::mem::take(&mut self.vanished) {
            pending.extend(self.migrate_root(&r, None));
        }
        pending.extend(self.migrate_ids());
        for mi in 0..self.models.len() {
            if self.models[mi].ids.is_dirty() {
                // They could not be written, so the file does not have them: go on with these.
                let held = self.models[mi].ids.unsaved();
                self.models[mi].ids = held;
                for (_, more) in pending.extract_if(.., |u| u.0 == mi) {
                    self.models[mi].ids.keep(more);
                }
            } else if let Some(root) = self.models[mi].root.clone() {
                let (sc, _warnings) = sysml_core::ids::Sidecar::load(
                    &sysml_core::ids::Sidecar::path_for(&root),
                    &root,
                )
                .unwrap_or_default();
                self.models[mi].ids = sysml_core::ids::IdTable::new(sc);
                for (_, more) in pending.extract_if(.., |u| u.0 == mi) {
                    self.models[mi].ids.keep(more);
                }
                self.adopt_other_projects_ids(mi);
            }
            self.models[mi].touch = self.owned_keys(mi).into_iter().collect();
        }
        self.sync_ids(true);
    }

    /// Bring each model of a divided workspace to the files it should hold now: a dependency added
    /// or removed in one manifest changes that project's model also when the file stays in another.
    fn resync_models(
        &mut self,
        conn: &Connection,
        changed: &mut Vec<String>,
        affected: &mut Vec<String>,
    ) {
        let mut dropped: Vec<String> = Vec::new();
        for mi in 0..self.models.len() {
            let wanted: Vec<(String, PathBuf)> = self
                .scope_files_of(mi)
                .into_iter()
                .filter_map(|f| {
                    let url = url::Url::from_file_path(&f).ok()?;
                    Some((key_of_uri(url.as_str())?, f))
                })
                .collect();
            let want: HashSet<&String> = wanted.iter().map(|w| &w.0).collect();
            for key in self.model_keys(mi) {
                // An open document stays in its own project and in those that depend on it.
                if want.contains(&key) || (self.open.contains(&key) && self.belongs_in(mi, &key)) {
                    continue;
                }
                affected.extend(self.models[mi].engine.remove(&key));
                changed.push(key.clone());
                dropped.push(key);
            }
            for (key, f) in wanted {
                if self.models[mi].engine.text(&key).is_some() {
                    continue;
                }
                // Held by another model: its text is the current one (an open buffer's included).
                match self.text_of(&key).cloned() {
                    Some(text) => {
                        affected.extend(self.models[mi].engine.set_text(&key, text));
                        changed.push(key);
                    }
                    None => self.add_file(f, changed, affected),
                }
            }
        }
        for key in dropped {
            self.forget_if_gone(conn, &key);
        }
    }

    /// Whether `p` lies under a root that has no manifest (its files are not scope-filtered).
    fn roots_without_manifest_hold(&self, p: &Path) -> bool {
        self.roots
            .iter()
            .any(|r| path_under(p, r) && !self.projects.iter().any(|ps| same_path(&ps.root, r)))
    }

    /// Publish the manifest and dependency diagnostics on each `sysml.toml` (D156).
    fn publish_manifests(&mut self, conn: &Connection) {
        let mut now: HashMap<PathBuf, Vec<Diagnostic>> = HashMap::new();
        for p in &self.projects {
            let diags = p
                .project
                .diagnostics
                .iter()
                .chain(&p.resolution.diagnostics)
                .chain(&p.lock_diagnostics)
                .map(|d| Diagnostic {
                    range: Range::new(
                        Position::new(d.start.line, d.start.character),
                        Position::new(d.end.line, d.end.character),
                    ),
                    severity: Some(match d.severity {
                        sysml_core::Severity::Error => DiagnosticSeverity::ERROR,
                        sysml_core::Severity::Warning => DiagnosticSeverity::WARNING,
                        sysml_core::Severity::Information => DiagnosticSeverity::INFORMATION,
                        sysml_core::Severity::Hint => DiagnosticSeverity::HINT,
                    }),
                    code: Some(NumberOrString::String(d.code.clone())),
                    source: Some("sysml".to_string()),
                    message: d.message.clone(),
                    ..Default::default()
                })
                .collect();
            now.insert(p.root.join(sysml_core::manifest::MANIFEST_FILE), diags);
        }
        let mut targets: Vec<PathBuf> = now.keys().cloned().collect();
        targets.extend(self.manifest_published.keys().cloned());
        targets.sort();
        targets.dedup();
        for path in targets {
            let diags = now.remove(&path).unwrap_or_default();
            let unchanged = match self.manifest_published.get(&path) {
                Some(prev) => *prev == diags,
                None => diags.is_empty(),
            };
            if unchanged {
                continue;
            }
            if let Some(uri) = url::Url::from_file_path(&path)
                .ok()
                .and_then(|u| Uri::from_str(u.as_str()).ok())
            {
                let params = PublishDiagnosticsParams {
                    uri,
                    diagnostics: diags.clone(),
                    version: None,
                };
                let _ = conn.sender.send(Message::Notification(Notification::new(
                    PublishDiagnostics::METHOD.to_string(),
                    params,
                )));
            }
            if diags.is_empty() {
                self.manifest_published.remove(&path);
            } else {
                self.manifest_published.insert(path, diags);
            }
        }
    }

    /// Whether the folder `dir` came or went with a project in it (a folder that is renamed gives no
    /// event for the manifest inside). Only where projects have models of their own.
    fn projects_moved(&self, dir: &Path) -> bool {
        if !self.projects_option || self.no_project || watched_file(dir) || excluded(dir) {
            return false;
        }
        let known = |d: &Path| self.projects.iter().any(|p| same_path(&p.root, d));
        if !dir.is_dir() {
            return !dir.exists() && self.projects.iter().any(|p| path_under(&p.root, dir));
        }
        let mut found = Vec::new();
        match dir.join(sysml_core::manifest::MANIFEST_FILE).is_file() {
            true => found.push(dir.to_path_buf()),
            false => nested_projects(dir, 0, &mut found),
        }
        if found.iter().all(|d| known(d)) {
            return false;
        }
        // Only a project the workspace loads counts: not one inside another, or too deep.
        let mut all = Vec::new();
        for r in &self.roots {
            if !r.join(sysml_core::manifest::MANIFEST_FILE).is_file() {
                nested_projects(r, 0, &mut all);
            } else if found.contains(r) {
                all.push(r.clone());
            }
        }
        found.iter().any(|d| !known(d) && all.contains(d))
    }

    /// A folder appeared or vanished: sync the documents under it.
    fn folder_event(&mut self, dir: &Path, changed: &mut Vec<String>, affected: &mut Vec<String>) {
        if !dir.exists() {
            self.remove_under(dir, changed, affected);
        } else if dir.is_dir() {
            self.scan_dir(dir, changed, affected);
            // One rescan series per folder: a folder already queued, or one under a queued folder, is covered by it;
            // a queued folder under this one is replaced by it.
            if self.rescans.iter().any(|(_, p)| dir.starts_with(p)) {
                return;
            }
            self.rescans.retain(|(_, p)| !p.starts_with(dir));
            let now = Instant::now();
            for s in [1, 2, 5] {
                self.rescans
                    .push((now + Duration::from_secs(s), dir.to_path_buf()));
            }
        }
    }

    /// Re-read the folders whose rescan time has come.
    fn rescan_due(&mut self, conn: &Connection) {
        let now = Instant::now();
        let due: Vec<PathBuf> = self
            .rescans
            .iter()
            .filter(|(t, _)| *t <= now)
            .map(|(_, p)| p.clone())
            .collect();
        self.rescans.retain(|(t, _)| *t > now);
        let mut changed = Vec::new();
        let mut affected = Vec::new();
        if due.iter().any(|d| self.projects_moved(d)) {
            self.reload_projects(conn, &mut changed, &mut affected);
        }
        for d in due {
            if d.is_dir() {
                self.scan_dir(&d, &mut changed, &mut affected);
            } else if !d.exists() {
                // The folder went away since it was queued, and no event said so (a folder removed with its files
                // before the native watcher had its watch, whose own delete the client's file glob does not match).
                self.remove_under(&d, &mut changed, &mut affected);
            }
        }
        self.finish(conn, changed, affected);
    }

    /// Apply debounced native watcher events for `paths`.
    fn watched(&mut self, conn: &Connection, paths: BTreeSet<PathBuf>) {
        let mut changed = Vec::new();
        let mut affected = Vec::new();
        let mut dep_touched = false;
        // Several manifests at once (a checkout) are one reload: it reads all of them.
        if paths
            .iter()
            .any(|p| is_manifest_path(p) || self.projects_moved(p))
        {
            self.reload_projects(conn, &mut changed, &mut affected);
        }
        for p in paths {
            if is_manifest_path(&p) {
                continue;
            }
            dep_touched |= self.in_dependency(&p);
            if !watched_file(&p) {
                self.folder_event(&p, &mut changed, &mut affected);
                continue;
            }
            if !self.file_allowed(&p) {
                continue;
            }
            let Ok(url) = url::Url::from_file_path(&p) else {
                continue;
            };
            let Some(key) = key_of_uri(url.as_str()) else {
                continue;
            };
            if let Ok(u) = Uri::from_str(url.as_str()) {
                self.client_uri.entry(key.clone()).or_insert(u);
            }
            self.paths.insert(key.clone(), p.clone());
            let before = self.text_of(&key).cloned();
            let a = self.reload_disk(&key);
            self.touch_key(&key);
            // A file that appeared, went away or got new text changes the model even when nothing refers to it.
            if !a.is_empty() || before.as_deref() != self.text_of(&key).map(String::as_str) {
                changed.push(key.clone());
            }
            affected.extend(a);
            self.forget_if_gone(conn, &key);
        }
        self.finish(conn, changed, affected);
        if dep_touched {
            self.refresh_lock(conn);
        }
    }

    /// Publish the diagnostics of the edited documents at once and announce the change; the
    /// other affected documents (dependents) are queued for the second pass.
    fn finish(&mut self, conn: &Connection, mut changed: Vec<String>, mut affected: Vec<String>) {
        affected.retain(|k| !self.virtual_docs.contains(k));
        for k in changed.iter().chain(&affected) {
            self.touch_key(k);
        }
        self.sync_ids(false);
        affected.sort();
        affected.dedup();
        changed.sort();
        changed.dedup();
        // A created or removed file that nothing else refers to still changes the model: announce it.
        if affected.is_empty() && changed.is_empty() {
            return;
        }
        let first: Vec<String> = changed
            .iter()
            .filter(|k| affected.binary_search(k).is_ok())
            .cloned()
            .collect();
        for k in &affected {
            if !first.contains(k) {
                let mi = self.publisher(k);
                self.models[mi].pending.insert(k.clone());
            }
        }
        for k in &first {
            for m in &mut self.models {
                m.pending.remove(k);
            }
        }
        self.publish(conn, &first, Some((&changed, &affected)));
    }

    fn has_pending(&self) -> bool {
        self.models.iter().any(|m| !m.pending.is_empty())
    }

    /// One chunk of the second pass, validated at the current revision.
    fn step_pending(&mut self, conn: &Connection) {
        let Some(mi) = self.models.iter().position(|m| !m.pending.is_empty()) else {
            return;
        };
        let keys: Vec<String> = self.models[mi]
            .pending
            .iter()
            .take(PENDING_CHUNK)
            .cloned()
            .collect();
        for k in &keys {
            self.models[mi].pending.remove(k);
        }
        self.publish(conn, &keys, None);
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

    /// `None` for a bundled file held in memory: the client cannot open it.
    fn location(&self, l: &Loc) -> Option<lsp_types::Location> {
        if self.virtual_docs.contains(&l.uri) {
            return None;
        }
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

    /// Run an agent tool on the server's model (open buffers included). The IDs in plans are the
    /// server's: the project reconciles against its sidecar.
    ///
    /// `open` is the content of the diagrams open in the editor (`uri`, current text, which can
    /// differ from the file on disk): it replaces the on-disk text of the same diagram, so a plan's
    /// `diagramUpdates` are computed against what the editor holds. Nothing is read back to disk.
    fn tool(
        &self,
        mi: usize,
        name: &str,
        args: &Value,
        trusted: bool,
        open: &[(String, String)],
    ) -> sysml_core::tools::ToolOutcome {
        let (files, mut diagrams) = self.snapshot(mi);
        for (uri, text) in open {
            let key = canonical(uri);
            if self.divided && self.owner(&key) != mi {
                continue; // a diagram of another project
            }
            match diagrams.iter_mut().find(|d| canonical(&d.0) == key) {
                Some(d) => *d = (uri.clone(), text.clone()),
                None => diagrams.push((uri.clone(), text.clone())),
            }
        }
        let diagrams = diagrams
            .into_iter()
            .map(|(uri, text)| sysml_core::edit::LoadedDiagram::new(uri, text))
            .collect();
        let (files, deps) = self.split_dependencies(mi, files);
        let project = sysml_core::edit::Project::new(&files, self.models[mi].ids.sidecar())
            .with_dependencies(deps)
            .with_diagrams(diagrams);
        let ctx = sysml_core::tools::ToolContext {
            project: &project,
            trusted,
        };
        let mut out = sysml_core::tools::call(&ctx, name, args);
        self.follow_tool(mi, name, args, open, &project, &mut out);
        out
    }

    /// `sysml/applyOps`: the operations as one transaction on the server's model (open buffers
    /// included); the plan of the whole transaction and the sidecar it ended with.
    fn run_ops(
        &self,
        mi: usize,
        ops: &[sysml_core::apply::Op],
        trusted: bool,
    ) -> Result<sysml_core::apply::Applied, sysml_core::apply::OpFailure> {
        let (files, diagrams) = self.snapshot(mi);
        let (files, deps) = self.split_dependencies(mi, files);
        let root_uri = self.models[mi]
            .root
            .as_ref()
            .and_then(|r| url::Url::from_directory_path(r).ok())
            .map_or_else(|| "file:///".to_string(), |u| u.to_string());
        let dependents = {
            let inputs = self.dependent_inputs(mi, &|d| self.diagrams_of(d, &[]));
            (!inputs.is_empty()).then(|| sysml_core::edit::Dependents::new(inputs))
        };
        sysml_core::apply::run_ops_following(
            &root_uri,
            files,
            deps,
            diagrams,
            self.models[mi].ids.sidecar(),
            ops,
            trusted,
            dependents,
        )
    }

    /// The workspace files (open buffers included) and the version 1 diagram files on disk.
    fn snapshot(&self, mi: usize) -> (Vec<sysml_core::edit::SourceFile>, Vec<(String, String)>) {
        let files: Vec<sysml_core::edit::SourceFile> = self.models[mi]
            .engine
            .ws
            .workspace_docs()
            .filter(|(_, d)| !self.virtual_docs.contains(&d.uri))
            .filter_map(|(_, d)| {
                let text = self.models[mi].engine.text(&d.uri)?.to_string();
                Some(sysml_core::edit::SourceFile {
                    uri: self
                        .lsp_uri(&d.uri)
                        .map_or_else(|| d.uri.clone(), |u| u.as_str().to_string()),
                    file: self.rel_in(mi, &d.uri),
                    text,
                })
            })
            .collect();
        let diagrams = self.disk_diagrams(mi);
        (files, diagrams)
    }

    /// The diagram files on disk that belong to model `mi` (D243), whose references a plan keeps in step.
    pub(crate) fn disk_diagrams(&self, mi: usize) -> Vec<(String, String)> {
        let mut diagrams = Vec::new();
        match self.models[mi].project.as_ref() {
            Some(root) => collect_diagrams(root, &mut diagrams),
            None => {
                for r in &self.roots {
                    collect_diagrams(r, &mut diagrams);
                }
            }
        }
        diagrams
            .into_iter()
            .filter(|p| self.owner_of_path(p) == mi)
            .filter_map(|p| {
                let text = std::fs::read_to_string(&p).ok()?;
                let uri = url::Url::from_file_path(&p).ok()?.to_string();
                Some((uri, text))
            })
            .collect()
    }

    /// Apply a plan to disk, for a server no editor is attached to (design D128): text edits,
    /// new files (`createOnly` honoured), version 1 diagram updates; then the changed files are
    /// reloaded, which reconciles and saves the IDs. Nothing is written when a check fails.
    fn apply_to_disk(
        &mut self,
        conn: &Connection,
        plan: &sysml_core::edit::Plan,
    ) -> Result<(), String> {
        let mut by_uri: HashMap<&str, Vec<&sysml_core::edit::TextEdit>> = HashMap::new();
        for e in &plan.edits {
            by_uri.entry(e.uri.as_str()).or_default().push(e);
        }
        let path_of = |uri: &str| -> Result<PathBuf, String> {
            let key = canonical(uri);
            self.paths
                .get(&key)
                .cloned()
                .or_else(|| uri_to_path(uri))
                .ok_or_else(|| format!("{uri} is not a file"))
        };
        let roots = self.roots.clone();
        let path_of = |uri: &str| -> Result<PathBuf, String> {
            let p = path_of(uri)?;
            if contained(&p, &roots) {
                Ok(p)
            } else {
                Err(format!(
                    "{} is outside the workspace and is not written.",
                    p.display()
                ))
            }
        };
        let mut writes: Vec<(PathBuf, String)> = Vec::new();
        // The plan was computed from the server's text; a file that holds other text (written from
        // outside before the watcher told of it, or unsaved text in a client) is not overwritten.
        let mut differs: BTreeSet<PathBuf> = BTreeSet::new();
        for (uri, edits) in &by_uri {
            let old = self
                .text_of(&canonical(uri))
                .ok_or_else(|| format!("the plan edits {uri}, which is not a workspace file"))?;
            let new = sysml_core::edit::apply_edits(old, edits)?;
            let path = path_of(uri)?;
            if std::fs::read(&path).ok().as_deref() != Some(old.as_bytes()) {
                differs.insert(path.clone());
            }
            writes.push((path, new));
        }
        if !differs.is_empty() {
            let names: Vec<String> = differs.iter().map(|p| p.display().to_string()).collect();
            // Read them now, so that a repeated call plans from the text on disk.
            self.watched(conn, differs);
            return Err(format!(
                "{} on disk differs from the text the edit was made from (it was changed from outside, or an editor holds unsaved changes), so nothing was changed. Call the tool again; if it is refused again, save or revert the file first.",
                names.join(", ")
            ));
        }
        for f in &plan.new_files {
            let path = path_of(&f.uri)?;
            if f.create_only && path.exists() {
                return Err(format!(
                    "{} already exists and is not overwritten.",
                    path.display()
                ));
            }
            writes.push((path, f.text.clone()));
        }
        for d in &plan.diagram_updates {
            writes.push((path_of(&d.uri)?, d.text.clone()));
        }
        let mut changed = BTreeSet::new();
        let mut before: Vec<(&PathBuf, bool, Option<Vec<u8>>)> = Vec::new();
        for (path, text) in &writes {
            before.push((path, path.exists(), std::fs::read(path).ok()));
            let dir = path.parent().map_or(Ok(()), std::fs::create_dir_all);
            if let Err(e) = dir.and_then(|()| std::fs::write(path, text)) {
                // All files or none: put back what was written.
                for (p, existed, old) in before.into_iter().rev() {
                    let _ = match old {
                        Some(b) => std::fs::write(p, b),
                        None if existed => Ok(()),
                        None => std::fs::remove_file(p),
                    };
                }
                return Err(format!("{}: {e}", path.display()));
            }
            changed.insert(path.clone());
        }
        self.watched(conn, changed);
        self.save_ids(false);
        Ok(())
    }

    fn request(&self, method: &str, params: Value) -> Result<Value, (ErrorCode, String)> {
        let mi = self
            .model_for(method, &params)
            .map_err(|m| (ErrorCode::InvalidParams, m))?;
        let engine = &self.models[mi].engine;
        let get = |u: &str| engine.text_string(u).map(String::as_str);
        let skip = engine.error_keys().cloned().collect();
        let nav = Nav::new(&engine.ws, &get)
            .with_skipped(skip)
            .with_memo(engine.take_memo());
        let listed = method == "sysml/tool" && self.lists_all(&params);
        let result = self.dispatch(mi, &nav, method, params);
        engine.put_memo(nav.into_memo());
        result.map(|mut v| {
            // The results of a listing carry their own projects.
            if !listed && (method.starts_with("model/") || method == "sysml/tool") {
                self.tag_reply(mi, &mut v);
            }
            v
        })
    }

    /// Refuses the rename of an element of a bundled project held in memory: its text cannot be written.
    fn not_bundled(&self, mi: usize, nav: &Nav<'_>, key: &str, off: usize) -> Result<(), String> {
        match nav.target_at(key, off) {
            Some(t)
                if self
                    .virtual_docs
                    .contains(self.models[mi].engine.ws.uri(t.element().doc)) =>
            {
                Err("library elements cannot be renamed".into())
            }
            _ => Ok(()),
        }
    }

    fn dispatch(
        &self,
        mi: usize,
        nav: &Nav<'_>,
        method: &str,
        params: Value,
    ) -> Result<Value, (ErrorCode, String)> {
        let bad = |e: serde_json::Error| (ErrorCode::InvalidParams, e.to_string());
        // The document and byte offset of a text document position request.
        let at = |tdp: &lsp_types::TextDocumentPositionParams| {
            let key = canonical(tdp.text_document.uri.as_str());
            let off = self.offset(&key, tdp.position);
            (key, off)
        };
        match method {
            // The projects and the folders of their dependencies; the extension treats those folders as
            // read-only library content (D161).
            "sysml/projects" => {
                let projects: Vec<Value> = self
                    .projects
                    .iter()
                    .map(|p| {
                        let deps: Vec<Value> = p
                            .resolution
                            .packages
                            .iter()
                            .map(|d| {
                                let folder = d
                                    .root
                                    .clone()
                                    .or_else(|| self.bundled.get(&d.name).cloned());
                                serde_json::json!({
                                    "name": d.name,
                                    "version": d.version,
                                    "source": format!("{:?}", d.source).to_lowercase(),
                                    "root": folder.map(|f| f.to_string_lossy().to_string()),
                                })
                            })
                            .collect();
                        serde_json::json!({
                            "root": p.root.to_string_lossy(),
                            "name": p.project.manifest.as_ref().map(|m| m.project.name.clone()),
                            "dependencies": deps,
                        })
                    })
                    .collect();
                // With several projects also the models that count as projects (the shared model of
                // the folders without a manifest included), for the client's readers (D249, D250).
                let mut reply = serde_json::json!({ "projects": projects });
                if self.tags_replies() {
                    let models: Vec<Value> = self
                        .counted()
                        .into_iter()
                        .map(|mi| {
                            let mut j = self.project_json(mi);
                            j["shared"] = Value::Bool(self.models[mi].project.is_none());
                            j
                        })
                        .collect();
                    reply["models"] = Value::Array(models);
                }
                Ok(reply)
            }
            "model/documents" => {
                let uri_of = |k: &str| {
                    self.lsp_uri(k)
                        .map_or_else(|| k.to_string(), |u| u.as_str().to_string())
                };
                let wanted: Option<Vec<(String, String)>> =
                    params.get("uris").and_then(Value::as_array).map(|a| {
                        a.iter()
                            .filter_map(Value::as_str)
                            .map(|u| (u.to_string(), canonical(u)))
                            .collect()
                    });
                let library = params
                    .get("library")
                    .and_then(Value::as_bool)
                    .unwrap_or(false);
                Ok(sysml_core::model_api::documents_without(
                    &self.models[mi].engine,
                    &uri_of,
                    wanted.as_deref(),
                    library,
                    &|k| self.virtual_docs.contains(k),
                ))
            }
            "model/tree" | "model/element" | "model/validate" => {
                let uri_of = |k: &str| {
                    self.lsp_uri(k)
                        .map_or_else(|| k.to_string(), |u| u.as_str().to_string())
                };
                let str_of = |k: &str| params.get(k).and_then(Value::as_str).map(str::to_string);
                match method {
                    "model/tree" => {
                        let parent = str_of("parent");
                        sysml_core::model_api::tree_without(
                            &self.models[mi].engine,
                            &self.models[mi].ids,
                            &uri_of,
                            parent.as_deref(),
                            &|k| self.virtual_docs.contains(k),
                        )
                        .ok_or((ErrorCode::InvalidParams, "unknown element id".to_string()))
                    }
                    "model/element" => {
                        let id = str_of("id")
                            .ok_or((ErrorCode::InvalidParams, "missing id".to_string()))?;
                        sysml_core::model_api::element(
                            &self.models[mi].engine,
                            &self.models[mi].ids,
                            &uri_of,
                            &id,
                        )
                        .ok_or((ErrorCode::InvalidParams, "unknown element id".to_string()))
                    }
                    _ => {
                        let file = str_of("uri").map(|u| canonical(&u));
                        Ok(sysml_core::model_api::validate_without(
                            &self.models[mi].engine,
                            &uri_of,
                            file.as_deref(),
                            &|k| self.virtual_docs.contains(k),
                        ))
                    }
                }
            }
            "model/plan" => self.plan_request(mi, &params),
            "model/preview" => self.preview_request(mi, &params),
            "model/diagram" => self.diagram_request(mi, &params),
            "sysml/tool" => {
                // The agent tools (design D128): `{name, arguments}`. A write tool also returns
                // its plan (edits as byte offsets) for the client to apply. `trusted` is the
                // client's workspace trust; absent means untrusted, so write tools refuse.
                let name = params
                    .get("name")
                    .and_then(Value::as_str)
                    .ok_or((ErrorCode::InvalidParams, "missing name".to_string()))?;
                let args = params.get("arguments").cloned().unwrap_or(Value::Null);
                let trusted = params
                    .get("trusted")
                    .and_then(Value::as_bool)
                    .unwrap_or(false);
                let open = open_diagrams(&params);
                let mut out = if self.lists_all(&params) {
                    self.tool_all(name, &args, trusted, &open)
                } else {
                    self.tool(mi, name, &args, trusted, &open)
                };
                self.narrow_to_project(&params, &mut out);
                // `tsPlan`: the same plan with UTF-16 offsets, the shape the editor's apply path
                // takes (the extension applies it, as `sysml/applyPlan` does for socket clients).
                let text_of = |uri: &str| self.text_of(&canonical(uri)).map(String::as_str);
                Ok(serde_json::json!({
                    "text": out.result.text,
                    "isError": out.result.is_error,
                    "structured": out.result.structured(),
                    "plan": out.plan.as_ref().and_then(|p| serde_json::to_value(p).ok()),
                    "needsEditor": out.result.is_error && sysml_core::tools::needs_editor(name, &args),
                    "tsPlan": out.plan.as_ref().map(|p| plan::ts_plan(p, &text_of)),
                }))
            }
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
                    .and_then(|l| self.not_bundled(mi, nav, &key, off).map(|()| l))
                    .map_err(|m| (ErrorCode::RequestFailed, m))?;
                Ok(serde_json::to_value(self.range(&key, l.start, l.end)).unwrap_or(Value::Null))
            }
            "textDocument/rename" => {
                let p: lsp_types::RenameParams = serde_json::from_value(params).map_err(bad)?;
                let (key, off) = at(&p.text_document_position);
                let off = off.ok_or((ErrorCode::InvalidParams, "bad position".to_string()))?;
                let edits = self
                    .not_bundled(mi, nav, &key, off)
                    .and_then(
                        |()| match self.rename_following(mi, nav, &key, off, &p.new_name) {
                            Some(r) => r,
                            None => nav.rename(&key, off, &p.new_name),
                        },
                    )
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
                let h = off.and_then(|o| {
                    sysml_core::assist::hover(nav, &self.models[mi].engine.ws, &key, o, text)
                });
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
                let manual = p.context.as_ref().is_none_or(|c| {
                    c.trigger_kind != lsp_types::CompletionTriggerKind::TRIGGER_CHARACTER
                });
                let done = off
                    .map(|o| self.models[mi].engine.complete(&key, o, manual))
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
            "textDocument/formatting" => Ok(self.format_edits(&params, false)),
            "textDocument/rangeFormatting" => Ok(self.format_edits(&params, true)),
            "sysml/format" => Ok(self.format_project(&params)),
            "textDocument/inlayHint" => {
                let key = canonical(params["textDocument"]["uri"].as_str().unwrap_or(""));
                let r: Range = serde_json::from_value(params["range"].clone()).map_err(bad)?;
                let (a, b) = match (self.offset(&key, r.start), self.offset(&key, r.end)) {
                    (Some(a), Some(b)) => (a, b),
                    (Some(a), None) => (a, usize::MAX),
                    _ => return Ok(json!([])),
                };
                let text = self.text_of(&key).map(String::as_str).unwrap_or("");
                let hints = sysml_core::inlay::inlay_hints(
                    nav,
                    &self.models[mi].engine.ws,
                    &key,
                    text,
                    (a, b),
                    &self.inlay,
                );
                let out: Vec<lsp_types::InlayHint> = hints
                    .iter()
                    .map(|h| lsp_types::InlayHint {
                        position: self.position(&key, h.offset),
                        label: lsp_types::InlayHintLabel::String(h.label.clone()),
                        kind: matches!(
                            h.kind,
                            sysml_core::inlay::HintKind::InheritedType
                                | sysml_core::inlay::HintKind::ImplicitSpecialization
                        )
                        .then_some(lsp_types::InlayHintKind::TYPE),
                        text_edits: None,
                        tooltip: None,
                        padding_left: Some(!matches!(
                            h.kind,
                            sysml_core::inlay::HintKind::InheritedType
                        )),
                        padding_right: None,
                        data: None,
                    })
                    .collect();
                Ok(serde_json::to_value(out).unwrap_or(Value::Null))
            }

            "textDocument/semanticTokens/full" | "textDocument/semanticTokens/range" => {
                let uri = params["textDocument"]["uri"].as_str().unwrap_or("");
                let key = canonical(uri);
                let range = if method.ends_with("range") {
                    let r: Range = serde_json::from_value(params["range"].clone()).map_err(bad)?;
                    match (self.offset(&key, r.start), self.offset(&key, r.end)) {
                        (Some(a), Some(b)) => Some((a, b)),
                        (Some(a), None) => Some((a, usize::MAX)),
                        _ => return Ok(json!({"data": []})),
                    }
                } else {
                    None
                };
                let text = self.text_of(&key).map(String::as_str).unwrap_or("");
                let toks = nav.semantic_tokens(&key, range);
                Ok(json!({"data": encode_semantic(text, &toks)}))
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
        let mut changed = Vec::new();
        let mut affected = Vec::new();
        let mut dep_touched = false;
        match n.method.as_str() {
            "sysml/trust" => {
                self.client_trust = n.params.get("trusted").and_then(Value::as_bool);
                return;
            }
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
                    self.open.insert(key.clone());
                    self.versions.insert(key.clone(), p.text_document.version);
                    let text = p.text_document.text;
                    // An editor that restores unsaved text opens the document with it.
                    if self.is_on_disk(&key, &text) {
                        self.dirty.remove(&key);
                    } else {
                        self.dirty.insert(key.clone());
                    }
                    if self
                        .holders(&key)
                        .iter()
                        .any(|&mi| self.models[mi].engine.text(&key) != Some(text.as_str()))
                    {
                        affected = self.set_text_all(&key, text);
                        changed.push(key.clone());
                    }
                    // An open document is always published, even without problems.
                    changed.push(key.clone());
                    affected.push(key);
                }
            }
            DidChangeTextDocument::METHOD => {
                if let Ok(p) =
                    serde_json::from_value::<lsp_types::DidChangeTextDocumentParams>(n.params)
                {
                    let Some(key) = key_of_uri(p.text_document.uri.as_str()) else {
                        return;
                    };
                    // Full sync: the last change carries the whole text. didChange bypasses
                    // the file watcher: only this document is reparsed.
                    if let Some(c) = p.content_changes.into_iter().last() {
                        self.open.insert(key.clone());
                        // The editor read the file again, or the edits were undone: nothing is unsaved.
                        if self.is_on_disk(&key, &c.text) {
                            self.dirty.remove(&key);
                        } else {
                            self.dirty.insert(key.clone());
                        }
                        self.versions.insert(key.clone(), p.text_document.version);
                        affected = self.set_text_all(&key, c.text);
                        changed.push(key);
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
                    self.open.remove(&key);
                    self.dirty.remove(&key);
                    self.versions.remove(&key);
                    // The last document of a folder that was removed goes when it is closed.
                    affected = match self.paths.get(&key).is_some_and(|p| self.in_closed_root(p)) {
                        true => self.remove_all(&key),
                        false => self.reload_disk(&key),
                    };
                    changed.push(key.clone());
                    self.forget_if_gone(conn, &key);
                }
            }
            "textDocument/didSave" => {
                if let Ok(p) =
                    serde_json::from_value::<lsp_types::DidSaveTextDocumentParams>(n.params)
                {
                    if let Some(key) = key_of_uri(p.text_document.uri.as_str()) {
                        self.dirty.remove(&key);
                    }
                }
                return;
            }
            "workspace/didChangeWorkspaceFolders" => {
                if let Ok(p) =
                    serde_json::from_value::<lsp_types::DidChangeWorkspaceFoldersParams>(n.params)
                {
                    let paths = |l: &[lsp_types::WorkspaceFolder]| -> Vec<PathBuf> {
                        l.iter()
                            .filter_map(|f| uri_to_path(f.uri.as_str()))
                            .collect()
                    };
                    self.folders_changed(
                        conn,
                        paths(&p.event.added),
                        paths(&p.event.removed),
                        &mut changed,
                        &mut affected,
                    );
                }
            }
            DidChangeWatchedFiles::METHOD => {
                if let Ok(p) =
                    serde_json::from_value::<lsp_types::DidChangeWatchedFilesParams>(n.params)
                {
                    let reload = p.changes.iter().any(|ev| {
                        uri_to_path(ev.uri.as_str())
                            .is_some_and(|p| is_manifest_path(&p) || self.projects_moved(&p))
                    });
                    if reload {
                        self.reload_projects(conn, &mut changed, &mut affected);
                    }
                    for ev in p.changes {
                        if let Some(path) = uri_to_path(ev.uri.as_str()) {
                            if is_manifest_path(&path) {
                                continue;
                            }
                            dep_touched |= self.in_dependency(&path);
                            if watched_file(&path) && !self.file_allowed(&path) {
                                continue;
                            }
                            if !watched_file(&path) {
                                if watched_dir_path(&path) {
                                    self.folder_event(&path, &mut changed, &mut affected);
                                }
                                continue;
                            }
                        }
                        let Some(key) = key_of_uri(ev.uri.as_str()) else {
                            continue;
                        };
                        if let Some(path) = uri_to_path(ev.uri.as_str()) {
                            self.client_uri
                                .entry(key.clone())
                                .or_insert_with(|| ev.uri.clone());
                            self.paths.insert(key.clone(), path);
                        }
                        // A late delete notice of a file written again since (rm and re-create of the same path)
                        // must not drop the new file: the disk decides.
                        let on_disk = self.paths.get(&key).is_some_and(|p| p.is_file());
                        if ev.typ == FileChangeType::DELETED
                            && !on_disk
                            && !(self.open.contains(&key) && self.dirty.contains(&key))
                        {
                            affected.extend(self.remove_all(&key));
                        } else {
                            affected.extend(self.reload_disk(&key));
                        }
                        changed.push(key.clone());
                        self.forget_if_gone(conn, &key);
                    }
                }
            }
            _ => return,
        }
        self.finish(conn, changed, affected);
        if dep_touched {
            self.refresh_lock(conn);
        }
    }

    /// Validate `keys` and publish those whose diagnostics changed, then announce the change
    /// with `model/changed` (the revision, the changed documents and every affected one). A
    /// document never published before is only published when it has problems or is open.
    fn publish(
        &mut self,
        conn: &Connection,
        keys: &[String],
        announce: Option<(&[String], &[String])>,
    ) {
        // The problems of a file come from the model of its own project only: a client keeps one
        // list per file (D246).
        let mut own: Vec<Vec<String>> = vec![Vec::new(); self.models.len()];
        for k in keys {
            own[self.publisher(k)].push(k.clone());
        }
        let mut results: Vec<(String, Vec<sysml_core::validate::Diagnostic>)> = Vec::new();
        for (m, own) in self.models.iter().zip(&own) {
            if !own.is_empty() {
                results.extend(m.engine.diagnostics(own));
            }
        }
        for (uri, mut diags) in results {
            if self.virtual_docs.contains(&uri) {
                continue;
            }
            self.name_other_projects(&uri, &mut diags);
            diags.extend(self.shadow_diagnostics(&uri));
            let diags: Vec<Diagnostic> = diags.into_iter().map(to_lsp).collect();
            let unchanged = match self.published.get(&uri) {
                Some(prev) => *prev == diags,
                None => diags.is_empty() && !self.open.contains(&uri),
            };
            if !unchanged {
                self.send(conn, &uri, diags.clone());
                self.published.insert(uri, diags);
            }
        }
        if let Some((changed, affected)) = announce {
            let client = |k: &String| {
                self.lsp_uri(k)
                    .map_or_else(|| k.clone(), |u| u.as_str().to_string())
            };
            let _ = conn.sender.send(Message::Notification(Notification::new(
                "model/changed".to_string(),
                json!({
                    "revision": self.revision(),
                    "changed": changed.iter().map(client).collect::<Vec<_>>(),
                    "affected": affected.iter().map(client).collect::<Vec<_>>(),
                }),
            )));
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
            Severity::Hint => DiagnosticSeverity::HINT,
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
/// Every `.sysmld` file and `diagrams.toml` under `dir` (hidden folders, node_modules and target skipped).
fn collect_diagrams(dir: &Path, out: &mut Vec<PathBuf>) {
    let Ok(rd) = std::fs::read_dir(dir) else {
        return;
    };
    for e in rd.flatten() {
        let p = e.path();
        let name = e.file_name().to_string_lossy().to_string();
        if p.is_dir() {
            if !name.starts_with('.') && name != "node_modules" && name != "target" {
                collect_diagrams(&p, out);
            }
        } else if p.extension().and_then(|x| x.to_str()) == Some("sysmld")
            || sysml_core::diagram_list::is_list(&name)
        {
            out.push(p);
        }
    }
}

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
/// The diagrams the editor has open, as `sysml/tool` carries them: `diagrams: [{uri, text}]`.
pub(crate) fn open_diagrams(params: &Value) -> Vec<(String, String)> {
    params
        .get("diagrams")
        .and_then(Value::as_array)
        .map(|a| {
            a.iter()
                .filter_map(|d| {
                    Some((
                        d.get("uri")?.as_str()?.to_string(),
                        d.get("text")?.as_str()?.to_string(),
                    ))
                })
                .collect()
        })
        .unwrap_or_default()
}

fn canonical(uri: &str) -> String {
    key_of_uri(uri).unwrap_or_else(|| uri.to_string())
}

/// LSP relative encoding of semantic tokens (UTF-16 columns), one pass over the text.
fn encode_semantic(text: &str, toks: &[sysml_core::nav::SemToken]) -> Vec<u32> {
    let mut data = Vec::with_capacity(toks.len() * 5);
    let (mut line, mut line_start) = (0u32, 0usize);
    let (mut prev_line, mut prev_col) = (0u32, 0u32);
    let mut cursor = 0usize;
    for t in toks {
        // Advance the line counter up to the token start.
        if let Some(seg) = text.get(cursor..t.start) {
            for (i, _) in seg.match_indices('\n') {
                line += 1;
                line_start = cursor + i + 1;
            }
            cursor = t.start;
        } else {
            continue;
        }
        let col = text[line_start..t.start].encode_utf16().count() as u32;
        let len = text[t.start..t.end].encode_utf16().count() as u32;
        let dl = line - prev_line;
        let dc = if dl == 0 { col - prev_col } else { col };
        data.extend([dl, dc, len, t.kind as u32, t.modifiers]);
        prev_line = line;
        prev_col = col;
    }
    data
}

#[cfg(test)]
mod tests {
    #[test]
    fn semantic_encoding_counts_utf16_columns() {
        use sysml_core::nav::{SemKind, SemToken};
        // 'Ä𝔸' is 2 + 1 UTF-16 units wide before `x` is written; `b` follows on the next line.
        let text = "part 'Ä𝔸' x;\n  b";
        let x = text.find(" x").unwrap() + 1;
        let b = text.rfind('b').unwrap();
        let q = text.find('\'').unwrap();
        let toks = [
            SemToken {
                start: q,
                end: x - 1,
                kind: SemKind::Property,
                modifiers: 1,
            },
            SemToken {
                start: x,
                end: x + 1,
                kind: SemKind::Type,
                modifiers: 0,
            },
            SemToken {
                start: b,
                end: b + 1,
                kind: SemKind::Property,
                modifiers: 0,
            },
        ];
        assert_eq!(
            super::encode_semantic(text, &toks),
            vec![0, 5, 5, 4, 1, 0, 6, 1, 1, 0, 1, 2, 1, 4, 0]
        );
    }

    #[test]
    fn path_comparison() {
        use std::path::Path;
        assert!(super::path_under(
            Path::new("/a/b/c.sysml"),
            Path::new("/a/b")
        ));
        assert!(super::path_under(Path::new("/a/b"), Path::new("/a/b/")));
        assert!(!super::path_under(
            Path::new("/a/bc/x.sysml"),
            Path::new("/a/b")
        ));
        assert!(super::same_path(Path::new("/a/b/"), Path::new("/a/b")));
        assert_eq!(
            super::path_cmp_key(Path::new("C:\\M\\x.sysml"))
                == super::path_cmp_key(Path::new("c:/m/x.sysml")),
            cfg!(windows)
        );
    }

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
