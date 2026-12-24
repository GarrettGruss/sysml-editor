//! `sysml mcp`: the MCP server on stdio (design D128).
//!
//! Each tool call goes to the live workspace server through its discovery record (D137) over
//! the local socket (`sysml/tool`, LSP framing), so agents see unsaved buffers and the server
//! or extension applies write plans. With no live server it runs `sysml_core::tools::call`
//! headless over the workspace on disk and applies write plans itself. `sysml_ui_*` tools need
//! the editor: forwarded when connected, refused headless.

use crate::args::{McpSub, ServerSel};
use crate::commands::Outcome;
use crate::discovery::{self, Selection};
use crate::envelope::{EXIT_IO, EXIT_OK, EXIT_SERVER};
use serde_json::{json, Value};
use std::collections::HashMap;
use std::io::{BufRead, BufReader, Read, Write};
use std::path::{Path, PathBuf};
use sysml_core::edit::{apply_edits, Plan, Project, SourceFile, TextEdit};
use sysml_core::ids::Sidecar;
use sysml_core::tools::{call, ToolContext};

const CONTRACT: &str = include_str!("../../../schemas/mcp-tools.schema.json");
const PROTOCOL: &str = "2025-06-18";
const INSTRUCTIONS: &str = include_str!("../../../src/skills/instructions.md");

/// The server instructions, from `src/skills/instructions.md` (the extension's server sends the
/// same text). Lines marked `@editor ` only apply with a running editor: kept (marker removed)
/// when `editor`, left out otherwise.
pub(crate) fn instructions(editor: bool) -> String {
    INSTRUCTIONS
        .replace("\r\n", "\n")
        .trim_end()
        .lines()
        .filter_map(|l| match l.strip_prefix("@editor ") {
            Some(rest) => editor.then_some(rest),
            None => Some(l),
        })
        .collect::<Vec<_>>()
        .join("\n")
}

/// What a tool call produced, in MCP terms.
pub(crate) struct Reply {
    pub(crate) text: String,
    pub(crate) is_error: bool,
    pub(crate) structured: Option<Value>,
    /// An image the editor returned (`{data: base64, mimeType}`).
    image: Option<Value>,
    /// Something to know beside the answer. A content item of its own: the text of the answer may
    /// be JSON that the agent parses.
    note: Option<String>,
}

impl Reply {
    fn error(text: impl Into<String>) -> Reply {
        Reply {
            text: text.into(),
            is_error: true,
            structured: None,
            image: None,
            note: None,
        }
    }
}

fn contract() -> Value {
    serde_json::from_str(CONTRACT).expect("embedded contract is valid JSON")
}

fn tool_list() -> Value {
    let c = contract();
    let tools: Vec<Value> = c["tools"]
        .as_object()
        .map(|m| {
            m.iter()
                .map(|(name, t)| {
                    let read_only = t["readOnly"].as_bool().unwrap_or(false);
                    let annotations = if read_only {
                        json!({ "readOnlyHint": true })
                    } else {
                        json!({ "readOnlyHint": false, "destructiveHint": false,
                                "idempotentHint": false, "openWorldHint": false })
                    };
                    json!({
                        "name": name,
                        "description": t["description"],
                        "inputSchema": t["inputSchema"],
                        "outputSchema": t["outputSchema"],
                        "annotations": annotations,
                    })
                })
                .collect()
        })
        .unwrap_or_default();
    json!({ "tools": tools })
}

// ---- Server connection (LSP framing over the discovery socket) ----

trait Stream: Read + Write {}
impl<T: Read + Write> Stream for T {}

struct Conn {
    pid: u32,
    reader: BufReader<Box<dyn Stream>>,
    next_id: i64,
}

fn write_frame(w: &mut dyn Write, v: &Value) -> std::io::Result<()> {
    let body = v.to_string();
    write!(w, "Content-Length: {}\r\n\r\n{}", body.len(), body)?;
    w.flush()
}

fn read_frame(r: &mut dyn BufRead) -> std::io::Result<Value> {
    let mut len = None;
    loop {
        let mut line = String::new();
        if r.read_line(&mut line)? == 0 {
            return Err(std::io::ErrorKind::UnexpectedEof.into());
        }
        let line = line.trim();
        if line.is_empty() {
            break;
        }
        if let Some(v) = line
            .strip_prefix("Content-Length:")
            .or_else(|| line.strip_prefix("content-length:"))
        {
            len = v.trim().parse::<usize>().ok();
        }
    }
    let len = len.ok_or_else(|| std::io::Error::other("missing Content-Length"))?;
    let mut buf = vec![0; len];
    r.read_exact(&mut buf)?;
    serde_json::from_slice(&buf).map_err(std::io::Error::other)
}

/// How long a server that took the connection may leave the first message unanswered (30 s, TBR: it
/// may be reading a large workspace; a process that was stopped never answers).
#[cfg(any(unix, windows))]
const HELLO_WAIT: std::time::Duration = std::time::Duration::from_secs(30);

/// How long a server that answered the first message may take for a tool (30 min, TBR).
#[cfg(any(unix, windows))]
const CALL_WAIT: std::time::Duration = std::time::Duration::from_secs(1800);

/// A connection with a separate writer half.
struct Link {
    conn: Conn,
    writer: Box<dyn Stream>,
}

impl Link {
    #[cfg(any(unix, windows))]
    fn open(rec: &discovery::Record, ws: &Path) -> Result<Link, String> {
        let sock = rec
            .socket
            .as_deref()
            .ok_or("the server has no socket".to_string())?;
        #[cfg(unix)]
        let (s, w) = {
            let s = std::os::unix::net::UnixStream::connect(sock)
                .map_err(|e| format!("cannot connect to {sock}: {e}"))?;
            let _ = s.set_read_timeout(Some(HELLO_WAIT));
            let w = s.try_clone().map_err(|e| e.to_string())?;
            let timeout = s.try_clone().map_err(|e| e.to_string())?;
            (s, (w, timeout))
        };
        #[cfg(windows)]
        let (s, w) = {
            let s = sysml_ls::winpipe::connect(sock, Some(rec.pid))
                .map_err(|e| format!("cannot connect to {sock}: {e}"))?;
            s.set_timeout(Some(HELLO_WAIT));
            let w = s.clone();
            let timeout = s.clone();
            (s, (w, timeout))
        };
        let (w, timeout) = w;
        let mut link = Link {
            conn: Conn {
                pid: rec.pid,
                reader: BufReader::new(Box::new(s)),
                next_id: 1,
            },
            writer: Box::new(w),
        };
        link.request(
            "initialize",
            json!({
                "processId": std::process::id(),
                "clientInfo": { "name": "sysml-mcp", "version": env!("CARGO_PKG_VERSION") },
                "rootUri": format!("file://{}", encode_path(&ws.to_string_lossy())),
                "capabilities": {},
            }),
        )
        .map_err(|e| {
            format!("{e}. Nothing was changed. Wait a moment and try again; if it stays like this, restart the SysML extension or the editor")
        })?;
        // The server is there; a tool may take long.
        #[cfg(unix)]
        let _ = timeout.set_read_timeout(Some(CALL_WAIT));
        #[cfg(windows)]
        timeout.set_timeout(Some(CALL_WAIT));
        write_frame(
            &mut link.writer,
            &json!({ "jsonrpc": "2.0", "method": "initialized", "params": {} }),
        )
        .map_err(|e| e.to_string())?;
        Ok(link)
    }

    #[cfg(not(any(unix, windows)))]
    fn open(_rec: &discovery::Record, _ws: &Path) -> Result<Link, String> {
        Err("connecting to a server socket is not supported on this platform".to_string())
    }

    /// Send a request and wait for its response; notifications from the server are skipped and
    /// requests from it are answered with "method not found".
    fn request(&mut self, method: &str, params: Value) -> Result<Value, String> {
        self.request_typed(method, params).map_err(|e| match e {
            LinkError::Lost(m) => m,
            LinkError::Rpc { message, .. } => message,
        })
    }

    /// Like `request`, telling a lost connection (the outcome is unknown once the request was
    /// sent) from an error the server answered with.
    fn request_typed(&mut self, method: &str, params: Value) -> Result<Value, LinkError> {
        let id = self.conn.next_id;
        self.conn.next_id += 1;
        write_frame(
            &mut self.writer,
            &json!({ "jsonrpc": "2.0", "id": id, "method": method, "params": params }),
        )
        .map_err(|e| LinkError::Lost(format!("server connection lost: {e}")))?;
        loop {
            let msg = read_frame(&mut self.conn.reader).map_err(|e| {
                use std::io::ErrorKind::{TimedOut, WouldBlock};
                LinkError::Lost(match e.kind() {
                    TimedOut | WouldBlock => "the server did not answer in time".to_string(),
                    _ => format!("server connection lost: {e}"),
                })
            })?;
            if msg.get("method").is_some() {
                if let Some(rid) = msg.get("id") {
                    let _ = write_frame(
                        &mut self.writer,
                        &json!({ "jsonrpc": "2.0", "id": rid,
                                 "error": { "code": -32601, "message": "method not found" } }),
                    );
                }
                continue;
            }
            if msg.get("id") == Some(&json!(id)) {
                if let Some(e) = msg.get("error") {
                    return Err(LinkError::Rpc {
                        code: e["code"].as_i64().unwrap_or(0),
                        message: e["message"].as_str().unwrap_or("server error").to_string(),
                    });
                }
                return Ok(msg.get("result").cloned().unwrap_or(Value::Null));
            }
        }
    }
}

enum LinkError {
    /// The connection failed or closed while waiting.
    Lost(String),
    /// The server answered with a JSON-RPC error.
    Rpc { code: i64, message: String },
}

/// Why a call to a server did not give a reply (the CLI verbs, #508).
pub(crate) enum CallError {
    /// Nothing was sent: the server could not be reached.
    Unreachable(String),
    /// The request was sent and the connection failed: the edit may or may not have happened.
    OutcomeUnknown(String),
    /// The server rejected the request as malformed (JSON-RPC invalid params).
    InvalidInput(String),
    /// The server answered with another error.
    Server(String),
}

/// The folder a command was started in, spelled as the server spells its roots (without the
/// `\\\\?\\` prefix `canonicalize` adds on Windows).
fn folder_arg(p: &Path) -> String {
    let p = crate::headless::canon(p).unwrap_or_else(|_| p.to_path_buf());
    p.to_string_lossy().into_owned()
}

/// One call to the workspace server `rec` (the CLI verbs, #508): a fresh connection, `apply`
/// false for a dry run so the server plans without writing.
pub(crate) fn call_once(
    rec: &discovery::Record,
    ws: &Path,
    folder: &Path,
    name: &str,
    args: Value,
    apply: bool,
) -> Result<(Reply, Option<Value>), CallError> {
    let mut link = Link::open(rec, ws).map_err(|e| {
        CallError::Unreachable(format!(
            "SysML server (pid {}) not reachable from the CLI: {e}",
            rec.pid
        ))
    })?;
    let r = link
        .request_typed(
            "sysml/tool",
            json!({ "name": name, "arguments": args, "apply": apply, "folder": folder_arg(folder) }),
        )
        .map_err(|e| match e {
            LinkError::Lost(m) => CallError::OutcomeUnknown(format!(
                "{m}; the outcome is unknown, check the model before retrying"
            )),
            LinkError::Rpc {
                code: -32602,
                message,
            } => CallError::InvalidInput(message),
            LinkError::Rpc { message, .. } => CallError::Server(message),
        })?;
    let plan = r.get("plan").filter(|s| !s.is_null()).cloned();
    let reply = Reply {
        text: r["text"].as_str().unwrap_or_default().to_string(),
        is_error: r["isError"].as_bool().unwrap_or(false),
        structured: r.get("structured").filter(|s| !s.is_null()).cloned(),
        image: None,
        note: None,
    };
    Ok((reply, plan))
}

/// What the live server holds that the disk does not (`sysml/unsaved`), for `sysml query` and
/// `sysml validate`.
#[derive(Default)]
pub(crate) struct Unsaved {
    /// Path and text of the open documents with unsaved edits.
    pub(crate) texts: Vec<(PathBuf, String)>,
    /// The folder whose `.sysml/ids.json` holds the IDs of the asked folder.
    pub(crate) ids_root: Option<PathBuf>,
}

/// How long a read command waits for the server (it may be busy with loading a large workspace).
const READ_WAIT: std::time::Duration = std::time::Duration::from_secs(10);

/// The unsaved documents of the server `rec`; `Ok(None)` when it is too old to tell. A server
/// that does not answer within [`READ_WAIT`] is unreachable.
pub(crate) fn unsaved_once(
    rec: &discovery::Record,
    ws: &Path,
    folder: &Path,
) -> Result<Option<Unsaved>, CallError> {
    let pid = rec.pid;
    let (rec, ws, folder) = (rec.clone(), ws.to_path_buf(), folder_arg(folder));
    let (tx, rx) = std::sync::mpsc::channel();
    // On a thread of its own: a named pipe has no read timeout.
    std::thread::spawn(move || {
        let _ = tx.send(ask_unsaved(&rec, &ws, &folder));
    });
    rx.recv_timeout(READ_WAIT).unwrap_or_else(|_| {
        Err(CallError::Unreachable(format!(
            "SysML server (pid {pid}) did not answer within {} s; try again, or restart the SysML extension",
            READ_WAIT.as_secs()
        )))
    })
}

fn ask_unsaved(
    rec: &discovery::Record,
    ws: &Path,
    folder: &str,
) -> Result<Option<Unsaved>, CallError> {
    let mut link = Link::open(rec, ws).map_err(|e| {
        CallError::Unreachable(format!(
            "SysML server (pid {}) not reachable from the CLI: {e}",
            rec.pid
        ))
    })?;
    let r = match link.request_typed("sysml/unsaved", json!({ "folder": folder })) {
        Ok(r) => r,
        Err(LinkError::Rpc { code: -32601, .. }) => return Ok(None),
        Err(LinkError::Rpc { message, .. }) => return Err(CallError::Server(message)),
        Err(LinkError::Lost(m)) => return Err(CallError::Unreachable(m)),
    };
    let texts = r["documents"]
        .as_array()
        .into_iter()
        .flatten()
        .filter_map(|d| {
            Some((
                crate::headless::path_of(d["uri"].as_str()?),
                d["text"].as_str()?.to_string(),
            ))
        })
        .collect();
    Ok(Some(Unsaved {
        texts,
        ids_root: r["idsRoot"].as_str().map(PathBuf::from),
    }))
}

/// One `sysml/applyOps` call to the workspace server `rec`: the operations run as one transaction
/// on the server's model and are applied once (by the editor, else to disk).
pub(crate) fn apply_ops_once(
    rec: &discovery::Record,
    ws: &Path,
    folder: &Path,
    ops: Value,
) -> Result<Reply, CallError> {
    let mut link = Link::open(rec, ws).map_err(|e| {
        CallError::Unreachable(format!(
            "SysML server (pid {}) not reachable from the CLI: {e}",
            rec.pid
        ))
    })?;
    let r = link
        .request_typed(
            "sysml/applyOps",
            json!({ "ops": ops, "apply": true, "folder": folder_arg(folder) }),
        )
        .map_err(|e| match e {
            LinkError::Lost(m) => CallError::OutcomeUnknown(format!(
                "{m}; the outcome is unknown, check the model before retrying"
            )),
            LinkError::Rpc {
                code: -32602,
                message,
            } => CallError::InvalidInput(message),
            LinkError::Rpc { message, .. } => CallError::Server(message),
        })?;
    Ok(Reply {
        text: r["text"].as_str().unwrap_or_default().to_string(),
        is_error: r["isError"].as_bool().unwrap_or(false),
        structured: r.get("structured").filter(|s| !s.is_null()).cloned(),
        image: None,
        note: None,
    })
}

// ---- The bridge ----

struct Bridge {
    ws: PathBuf,
    pid: Option<u32>,
    prefer_dev: bool,
    trust: bool,
    link: Option<Link>,
    /// The note about a server on the other side that the agent has been given (#1079).
    said: Option<String>,
}

impl Bridge {
    /// The server of the workspace and the folder whose record names it: like the commands, the
    /// nearest folder upward (a project's own record may come later than the workspace's, #1071).
    fn selection(&self) -> (Selection, PathBuf) {
        let root = crate::verbs::server_root(&self.ws);
        let found = discovery::find(&root, self.pid, self.prefer_dev);
        (found, root)
    }

    /// Like [`Self::selection`], without waiting for a server that does not answer yet.
    fn selection_now(&self) -> Selection {
        let root = crate::verbs::server_root(&self.ws);
        discovery::find_with(&root, self.pid, self.prefer_dev, 0, &|| {})
    }

    fn call(&mut self, name: &str, args: Value) -> Reply {
        // The physical-model tools work on the files of the workspace, with or without a server.
        if sysml_physical::tools::is_physical_tool(name) {
            return match sysml_physical::tools::call(&self.ws, name, &args, self.trust) {
                Ok(r) => Reply {
                    text: r.text,
                    is_error: false,
                    structured: Some(r.structured),
                    image: None,
                    note: None,
                },
                Err(e) => Reply::error(e),
            };
        }
        let (found, root) = self.selection();
        match found {
            Selection::Unavailable(msg) | Selection::NotAnswering(msg) => Reply::error(msg),
            // Not on disk: its editor may be open on the files.
            Selection::One(rec) if rec.socket.is_none() => Reply::error(discovery::no_socket(&rec)),
            Selection::One(rec) => self.call_server(&rec, &root, name, args),
            Selection::None => {
                self.link = None;
                let mut reply = headless_call(&self.ws, self.trust, name, &args);
                // Said once, and again when the records change: a note with each call is noise.
                let note = discovery::elsewhere_note(&root);
                if note != self.said {
                    reply.note.clone_from(&note);
                    self.said = note;
                }
                reply
            }
        }
    }

    fn call_server(
        &mut self,
        rec: &discovery::Record,
        root: &Path,
        name: &str,
        args: Value,
    ) -> Reply {
        if self.link.as_ref().is_none_or(|l| l.conn.pid != rec.pid) {
            self.link = None;
            match Link::open(rec, root) {
                Ok(l) => self.link = Some(l),
                Err(e) => {
                    return Reply::error(format!(
                        "Cannot reach the SysML server (pid {}): {e}",
                        rec.pid
                    ))
                }
            }
        }
        // The server routes the plan: to the attached editor (reverse request `sysml/applyPlan`),
        // or to disk when no editor is attached. Trust is the editor's.
        let params = json!({ "name": name, "arguments": args, "apply": true, "folder": folder_arg(&self.ws) });
        let link = self.link.as_mut().expect("link was just opened");
        match link.request("sysml/tool", params) {
            Ok(r) => Reply {
                text: with_project(&r),
                is_error: r["isError"].as_bool().unwrap_or(false),
                structured: r.get("structured").filter(|s| !s.is_null()).cloned(),
                image: r.get("image").filter(|s| !s.is_null()).cloned(),
                note: None,
            },
            Err(e) => {
                self.link = None;
                Reply::error(e)
            }
        }
    }
}

/// The text of a reply, with the project it is about when several are open (D244).
fn with_project(r: &Value) -> String {
    let text = r["text"].as_str().unwrap_or_default();
    match (r["project"]["name"].as_str(), r["project"]["root"].as_str()) {
        (Some(name), Some(root)) => format!("{text}\n\nProject: {name} ({root})"),
        _ => text.to_string(),
    }
}

// ---- Headless ----

fn encode_path(p: &str) -> String {
    let mut out = String::new();
    for b in p.replace('\\', "/").bytes() {
        if b.is_ascii_alphanumeric() || b"-_.!~*'()/".contains(&b) {
            out.push(b as char);
        } else {
            out.push_str(&format!("%{b:02X}"));
        }
    }
    if !out.starts_with('/') {
        out.insert(0, '/');
    }
    out
}

fn decode_path(p: &str) -> String {
    let b = p.as_bytes();
    let mut out = Vec::new();
    let mut i = 0;
    while i < b.len() {
        if b[i] == b'%' && i + 3 <= b.len() {
            if let Ok(v) = u8::from_str_radix(&p[i + 1..i + 3], 16) {
                out.push(v);
                i += 3;
                continue;
            }
        }
        out.push(b[i]);
        i += 1;
    }
    String::from_utf8(out).unwrap_or_else(|_| p.to_string())
}

fn collect(dir: &Path, out: &mut Vec<PathBuf>) {
    let Ok(rd) = std::fs::read_dir(dir) else {
        return;
    };
    let mut entries: Vec<_> = rd.flatten().collect();
    entries.sort_by_key(|e| e.file_name());
    for e in entries {
        let p = e.path();
        let name = e.file_name().to_string_lossy().to_string();
        if p.is_dir() {
            if !name.starts_with('.') && name != "node_modules" && name != "target" {
                collect(&p, out);
            }
        } else if matches!(
            p.extension().and_then(|x| x.to_str()),
            Some("sysml" | "kerml")
        ) {
            out.push(p);
        }
    }
}

fn uri_of(ws: &Path, path: &Path) -> String {
    let _ = ws;
    format!("file://{}", encode_path(&path.to_string_lossy()))
}

fn load_files(ws: &Path) -> Vec<SourceFile> {
    let mut paths = Vec::new();
    collect(ws, &mut paths);
    paths
        .iter()
        .filter_map(|p| {
            let text = std::fs::read_to_string(p).ok()?;
            let rel = p.strip_prefix(ws).unwrap_or(p);
            Some(SourceFile {
                uri: uri_of(ws, p),
                file: rel.to_string_lossy().replace('\\', "/"),
                text,
            })
        })
        .collect()
}

/// Every `.sysmld` file and `diagrams.toml` of the workspace, for plans that keep version 1 references in step.
fn load_diagrams(ws: &Path) -> Vec<sysml_core::edit::LoadedDiagram> {
    fn walk(dir: &Path, out: &mut Vec<PathBuf>) {
        let Ok(rd) = std::fs::read_dir(dir) else {
            return;
        };
        for e in rd.flatten() {
            let p = e.path();
            let name = e.file_name().to_string_lossy().to_string();
            if p.is_dir() {
                if !name.starts_with('.') && name != "node_modules" && name != "target" {
                    walk(&p, out);
                }
            } else if p.extension().and_then(|x| x.to_str()) == Some("sysmld")
                || sysml_core::diagram_list::is_list(&name)
            {
                out.push(p);
            }
        }
    }
    let mut paths = Vec::new();
    walk(ws, &mut paths);
    paths
        .iter()
        .filter_map(|p| {
            let text = std::fs::read_to_string(p).ok()?;
            Some(sysml_core::edit::LoadedDiagram::new(uri_of(ws, p), text))
        })
        .collect()
}

fn load_sidecar(ws: &Path) -> Sidecar {
    Sidecar::load(&Sidecar::path_for(ws), ws)
        .map(|(s, _)| s)
        .unwrap_or_default()
}

fn path_of_uri(uri: &str) -> PathBuf {
    let rest = uri.strip_prefix("file://").unwrap_or(uri);
    PathBuf::from(crate::headless::plain_path(crate::headless::drive_path(
        &decode_path(rest),
    )))
}

fn write_file(path: &Path, text: &str) -> std::io::Result<()> {
    if let Some(dir) = path.parent() {
        std::fs::create_dir_all(dir)?;
    }
    let tmp = path.with_extension(format!("tmp{}", std::process::id()));
    std::fs::write(&tmp, text)?;
    std::fs::rename(&tmp, path)
}

fn headless_call(ws: &Path, trusted: bool, name: &str, args: &Value) -> Reply {
    if name.starts_with("sysml_ui_") {
        return Reply::error(format!(
            "{name} drives the editor: VS Code must be open on the workspace. No SysML server is running for {}.",
            ws.display()
        ));
    }
    if let Err(e) = crate::headless::check_project(ws, args) {
        return Reply::error(e);
    }
    let files = load_files(ws);
    let project = Project::new(&files, &load_sidecar(ws))
        .with_diagrams(load_diagrams(ws))
        .with_dependencies(crate::headless::dependency_files(ws));
    let ctx = ToolContext {
        project: &project,
        trusted,
    };
    let out = call(&ctx, name, args);
    let mut reply = Reply {
        text: out.result.text.clone(),
        is_error: out.result.is_error,
        structured: out.result.structured(),
        image: None,
        note: None,
    };
    if let (false, Some(plan)) = (out.result.is_error, &out.plan) {
        if let Err(e) = apply_plan(ws, &project, plan) {
            reply = Reply::error(format!("The edit was not applied: {e}"));
        }
    }
    reply
}

/// Apply a write plan to disk: edits by file, files the plan creates (honouring `createOnly`),
/// version 1 diagram updates, then the reconciled `.sysml/ids.json`. Nothing is written when a
/// check fails.
fn apply_plan(ws: &Path, project: &Project, plan: &Plan) -> Result<(), String> {
    // Every path the plan writes must lie inside the workspace (symlinks and `..` resolved).
    let roots = [ws.to_path_buf()];
    let path_of_uri = |uri: &str| -> Result<PathBuf, String> {
        let p = path_of_uri(uri);
        if sysml_ls::contained(&p, &roots) {
            Ok(p)
        } else {
            Err(format!(
                "{} is outside the workspace and is not written.",
                p.display()
            ))
        }
    };
    let mut by_uri: HashMap<&str, Vec<&TextEdit>> = HashMap::new();
    for e in &plan.edits {
        by_uri.entry(e.uri.as_str()).or_default().push(e);
    }
    let mut writes: Vec<(PathBuf, String)> = Vec::new();
    let mut texts: HashMap<String, String> = HashMap::new();
    for (uri, edits) in &by_uri {
        let old = project
            .current_text(uri)
            .ok_or_else(|| format!("the plan edits {uri}, which is not a workspace file"))?;
        let new = apply_edits(&old, edits)?;
        texts.insert((*uri).to_string(), new.clone());
        writes.push((path_of_uri(uri)?, new));
    }
    for f in &plan.new_files {
        let path = path_of_uri(&f.uri)?;
        if f.create_only && path.exists() {
            return Err(format!(
                "{} already exists and is not overwritten.",
                path.strip_prefix(ws).unwrap_or(&path).display()
            ));
        }
        texts.insert(f.uri.clone(), f.text.clone());
        writes.push((path, f.text.clone()));
    }
    for d in &plan.diagram_updates {
        writes.push((path_of_uri(&d.uri)?, d.text.clone()));
    }
    for (path, text) in &writes {
        write_file(path, text).map_err(|e| format!("{}: {e}", path.display()))?;
    }
    // IDs: reconcile the new texts against the sidecar the call used, then save it.
    let files = load_files(ws);
    let after =
        Project::new(&files, project.sidecar()).with_dependencies(project.dependencies.clone());
    after
        .sidecar()
        .save(&Sidecar::path_for(ws))
        .map_err(|e| format!(".sysml/ids.json: {e}"))
}

// ---- MCP over stdio ----

fn respond(out: &mut impl Write, id: &Value, result: Result<Value, (i64, String)>) {
    let msg = match result {
        Ok(r) => json!({ "jsonrpc": "2.0", "id": id, "result": r }),
        Err((code, m)) => {
            json!({ "jsonrpc": "2.0", "id": id, "error": { "code": code, "message": m } })
        }
    };
    let _ = writeln!(out, "{msg}");
    let _ = out.flush();
}

fn handle(bridge: &mut Bridge, method: &str, params: &Value) -> Result<Value, (i64, String)> {
    match method {
        "initialize" => Ok(json!({
            "protocolVersion": params
                .get("protocolVersion")
                .and_then(Value::as_str)
                .unwrap_or(PROTOCOL),
            "capabilities": { "tools": { "listChanged": false } },
            "serverInfo": { "name": "sysml-editor", "version": env!("CARGO_PKG_VERSION") },
            "instructions": instructions(matches!(bridge.selection_now(), Selection::One(_))),
        })),
        "ping" => Ok(json!({})),
        "tools/list" => Ok(tool_list()),
        "tools/call" => {
            let name = params
                .get("name")
                .and_then(Value::as_str)
                .ok_or((-32602, "missing tool name".to_string()))?;
            let args = params.get("arguments").cloned().unwrap_or(json!({}));
            let r = bridge.call(name, args);
            let mut v = json!({ "content": [{ "type": "text", "text": r.text }] });
            if let Some(n) = r.note {
                v["content"]
                    .as_array_mut()
                    .expect("content array")
                    .push(json!({ "type": "text", "text": format!("Note: {n}") }));
            }
            if let Some(img) = r.image {
                v["content"]
                    .as_array_mut()
                    .expect("content array")
                    .push(json!({
                        "type": "image", "data": img["data"], "mimeType": img["mimeType"],
                    }));
            }
            if let Some(s) = r.structured {
                v["structuredContent"] = s;
            }
            if r.is_error {
                v["isError"] = json!(true);
            }
            Ok(v)
        }
        _ => Err((-32601, format!("method not found: {method}"))),
    }
}

/// `sysml mcp`: serve MCP on stdio until stdin closes. Exit 4 when the server choice is
/// ambiguous (or the named pid is not live), before anything is served.
pub fn serve(ws: &Path, sel: &ServerSel, trust: bool) -> i32 {
    let ws = std::fs::canonicalize(ws).unwrap_or_else(|_| ws.to_path_buf());
    let mut bridge = Bridge {
        ws,
        pid: sel.pid,
        prefer_dev: sel.prefer_dev,
        trust,
        link: None,
        said: None,
    };
    // A server that does not answer yet is no reason to leave: each call looks again.
    if let Selection::Unavailable(msg) = bridge.selection_now() {
        eprintln!("sysml mcp: {msg}");
        return EXIT_SERVER;
    }
    let stdin = std::io::stdin();
    let mut out = std::io::stdout().lock();
    for line in stdin.lock().lines() {
        let Ok(line) = line else { break };
        if line.trim().is_empty() {
            continue;
        }
        let Ok(msg) = serde_json::from_str::<Value>(&line) else {
            respond(
                &mut out,
                &Value::Null,
                Err((-32700, "parse error".to_string())),
            );
            continue;
        };
        let method = msg.get("method").and_then(Value::as_str).unwrap_or("");
        let params = msg.get("params").cloned().unwrap_or(Value::Null);
        // Notifications (no id) get no answer.
        let Some(id) = msg.get("id") else { continue };
        let result = handle(&mut bridge, method, &params);
        respond(&mut out, id, result);
    }
    EXIT_OK
}

/// The agent configuration `sysml mcp install` writes: `.mcp.json` at the workspace root, the
/// project MCP configuration that agents such as Claude Code read.
fn mcp_config(ws: &Path) -> PathBuf {
    ws.join(".mcp.json")
}

/// True when the workspace's `.mcp.json` has a server that runs `sysml mcp`.
fn registered(ws: &Path) -> bool {
    let Ok(text) = std::fs::read_to_string(mcp_config(ws)) else {
        return false;
    };
    let Ok(v) = serde_json::from_str::<Value>(&text) else {
        return false;
    };
    v["mcpServers"].as_object().is_some_and(|m| {
        m.values().any(|s| {
            let cmd = s["command"].as_str().unwrap_or_default();
            let stem = Path::new(cmd)
                .file_stem()
                .and_then(|x| x.to_str())
                .unwrap_or_default();
            stem == "sysml" && s["args"].get(0).and_then(Value::as_str) == Some("mcp")
        })
    })
}

fn failed(error: String) -> Outcome {
    Outcome {
        exit: EXIT_IO,
        data: json!({}),
        diagnostics: vec![],
        error: Some(error),
        text: String::new(),
    }
}

/// `sysml mcp install`: add the `sysml` entry to `.mcp.json` (other entries are kept).
fn install(ws: &Path) -> Outcome {
    let path = mcp_config(ws);
    let mut v = match std::fs::read_to_string(&path) {
        Ok(t) => match serde_json::from_str::<Value>(&t) {
            Ok(v) if v.is_object() => v,
            _ => {
                return failed(format!(
                    "{} is not a JSON object; fix or remove it first.",
                    path.display()
                ))
            }
        },
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => json!({}),
        Err(e) => return failed(format!("{}: {e}; not changed.", path.display())),
    };
    let already = registered(ws);
    if !already {
        if !v["mcpServers"].is_object() {
            v["mcpServers"] = json!({});
        }
        v["mcpServers"]["sysml"] = json!({ "command": "sysml", "args": ["mcp"] });
        let text = serde_json::to_string_pretty(&v).unwrap_or_default() + "\n";
        if let Err(e) = write_file(&path, &text) {
            return failed(format!("{}: {e}", path.display()));
        }
    }
    let records = discovery::live_records(ws);
    Outcome {
        exit: EXIT_OK,
        data: json!({
            "registered": true,
            "serverRunning": !records.is_empty(),
            "servers": records.iter().map(|r| r.to_json()).collect::<Vec<_>>(),
        }),
        diagnostics: vec![],
        error: None,
        text: if already {
            format!("Already registered in {}.", path.display())
        } else {
            format!("Registered `sysml mcp` in {}.", path.display())
        },
    }
}

/// `sysml mcp status` and `sysml mcp install`.
pub fn sub_command(ws: &Path, sub: &McpSub) -> Outcome {
    let ws = std::fs::canonicalize(ws).unwrap_or_else(|_| ws.to_path_buf());
    match sub {
        McpSub::Status => {
            let found = discovery::scan(&crate::verbs::server_root(&ws));
            let records = &found.live;
            let reg = registered(&ws);
            let mut text = if records.is_empty() {
                let note = discovery::no_live_note(&found);
                if found.pending.is_empty() {
                    format!("{note} `sysml mcp` runs headless on disk.")
                } else {
                    note
                }
            } else {
                records
                    .iter()
                    .map(discovery::describe)
                    .collect::<Vec<_>>()
                    .join("\n")
            };
            text.push_str(if reg {
                "\nRegistered in .mcp.json."
            } else {
                "\nNot registered; run `sysml mcp install`."
            });
            Outcome {
                exit: EXIT_OK,
                data: json!({
                    "registered": reg,
                    "serverRunning": !records.is_empty(),
                    "servers": records.iter().map(|r| r.to_json()).collect::<Vec<_>>(),
                }),
                diagnostics: vec![],
                error: None,
                text,
            }
        }
        McpSub::Install => install(&ws),
    }
}

#[cfg(test)]
mod instructions_tests {
    use super::instructions;

    /// Both channels send the same text: the editor's text is in the generated TypeScript bundle
    /// (`src/skills/bundle.generated.ts`, from the same `instructions.md`); headless drops only
    /// the editor-only lines.
    #[test]
    fn both_channels_send_the_same_instructions() {
        let bundle = include_str!("../../../src/skills/bundle.generated.ts");
        let full = instructions(true);
        let literal = serde_json::to_string(&full).unwrap();
        assert!(
            bundle.contains(&format!("SERVER_INSTRUCTIONS: string = {literal};")),
            "run `npm run generate:skills`"
        );
        let headless = instructions(false);
        assert!(!full.contains("@editor") && !headless.contains("@editor"));
        assert!(headless.len() < full.len());
        assert!(headless.contains("sysml_list_files") && headless.contains("sysml_guide"));
        assert!(!headless.contains("live-session") && !headless.contains("saved at once"));
    }
}
