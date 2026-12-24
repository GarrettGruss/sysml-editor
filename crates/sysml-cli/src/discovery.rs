//! Server discovery records (D137): `.sysml/server.json` per workspace.

use serde_json::{json, Value};
use std::fs;
use std::path::{Path, PathBuf};
use std::time::{SystemTime, UNIX_EPOCH};

/// One discovery record as read from disk.
#[derive(Debug, Clone)]
pub struct Record {
    pub pid: u32,
    pub extension: String,
    pub server_version: String,
    pub started_at: String,
    pub started_ms: u64,
    pub dev_host: bool,
    pub socket: Option<String>,
    pub workspace: String,
    pub transport: String,
    /// When the process started, in the platform's own count ([`Proc::token`]). Records of
    /// 0.14.0 and earlier have none.
    pub process_start: Option<u64>,
    /// The host name of the machine or container the server runs in (Linux).
    pub host: Option<String>,
}

impl Record {
    pub fn to_json(&self) -> Value {
        let mut v = json!({
            "pid": self.pid,
            "extension": self.extension,
            "serverVersion": self.server_version,
            "startedAt": self.started_at,
            "devHost": self.dev_host,
        });
        if let Some(s) = &self.socket {
            v["socket"] = json!(s);
        }
        v
    }
}

fn now_ms() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0)
}

/// RFC 3339 UTC timestamp from epoch milliseconds.
pub fn rfc3339(ms: u64) -> String {
    let secs = (ms / 1000) as i64;
    let days = secs.div_euclid(86400);
    let rem = secs.rem_euclid(86400);
    let z = days + 719468;
    let era = z.div_euclid(146097);
    let doe = z.rem_euclid(146097);
    let yoe = (doe - doe / 1460 + doe / 36524 - doe / 146096) / 365;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = doy - (153 * mp + 2) / 5 + 1;
    let m = if mp < 10 { mp + 3 } else { mp - 9 };
    let y = yoe + era * 400 + i64::from(m <= 2);
    format!(
        "{y:04}-{m:02}-{d:02}T{:02}:{:02}:{:02}.{:03}Z",
        rem / 3600,
        rem % 3600 / 60,
        rem % 60,
        ms % 1000
    )
}

fn record_path(workspace: &Path) -> PathBuf {
    workspace.join(".sysml").join("server.json")
}

fn pid_path(workspace: &Path, pid: u32) -> PathBuf {
    workspace.join(".sysml").join(format!("server.{pid}.json"))
}

/// A running process.
struct Proc {
    /// When it started, in a count that never changes while it runs, whatever happens to the
    /// clock (Linux: ticks since boot; Windows: 100 ns since 1601; macOS: microseconds since
    /// 1970). With the pid it names one process.
    token: Option<u64>,
    /// The same in epoch ms, to compare with a record that has no token.
    start_ms: Option<u64>,
}

/// The process `pid`; `None` when it does not exist or is a zombie.
#[cfg(target_os = "linux")]
fn process(pid: u32) -> Option<Proc> {
    let stat = fs::read_to_string(format!("/proc/{pid}/stat")).ok()?;
    let mut fields = stat.rsplit(')').next()?.split_whitespace();
    if fields.next()? == "Z" {
        return None;
    }
    let token: Option<u64> = fields.nth(18).and_then(|t| t.parse().ok());
    let boot = || -> Option<u64> {
        fs::read_to_string("/proc/stat")
            .ok()?
            .lines()
            .find_map(|l| l.strip_prefix("btime "))?
            .trim()
            .parse()
            .ok()
    };
    Some(Proc {
        token,
        start_ms: token.and_then(|t| Some(boot()? * 1000 + t * 10)),
    })
}
#[cfg(target_os = "macos")]
fn process(pid: u32) -> Option<Proc> {
    let pid = libc::pid_t::try_from(pid).ok()?;
    // SAFETY: `info` is a plain struct of the size given; the kernel fills it.
    let info = unsafe {
        let mut info: libc::proc_bsdinfo = std::mem::zeroed();
        let size = std::mem::size_of::<libc::proc_bsdinfo>() as libc::c_int;
        let n = libc::proc_pidinfo(
            pid,
            libc::PROC_PIDTBSDINFO,
            0,
            (&mut info as *mut libc::proc_bsdinfo).cast(),
            size,
        );
        if n != size {
            // A process of another user exists but cannot be asked.
            let other = std::io::Error::last_os_error().raw_os_error() == Some(libc::EPERM);
            return other.then_some(Proc {
                token: None,
                start_ms: None,
            });
        }
        info
    };
    if info.pbi_status == libc::SZOMB {
        return None;
    }
    let us = info.pbi_start_tvsec * 1_000_000 + info.pbi_start_tvusec;
    Some(Proc {
        token: Some(us),
        start_ms: Some(us / 1000),
    })
}
#[cfg(windows)]
fn process(pid: u32) -> Option<Proc> {
    let (running, token) = sysml_ls::winpipe::process_info(pid)?;
    running.then(|| Proc {
        token,
        // 100 ns steps since 1601 to ms since 1970.
        start_ms: token.map(|t| (t / 10_000).saturating_sub(11_644_473_600_000)),
    })
}
#[cfg(not(any(target_os = "linux", target_os = "macos", windows)))]
fn process(pid: u32) -> Option<Proc> {
    std::process::Command::new("kill")
        .args(["-0", &pid.to_string()])
        .stderr(std::process::Stdio::null())
        .status()
        .is_ok_and(|s| s.success())
        .then_some(Proc {
            token: None,
            start_ms: None,
        })
}

/// The host name, which tells a container from the machine that shares its folder. Only on
/// Linux: elsewhere it may change with the network.
fn host() -> Option<String> {
    if !cfg!(target_os = "linux") {
        return None;
    }
    let h = fs::read_to_string("/proc/sys/kernel/hostname").ok()?;
    Some(h.trim().to_string())
}

fn parse(text: &str) -> Option<Record> {
    let v: Value = serde_json::from_str(text).ok()?;
    Some(Record {
        pid: v.get("pid")?.as_u64()? as u32,
        extension: v.get("extension")?.as_str()?.to_string(),
        server_version: v.get("serverVersion")?.as_str()?.to_string(),
        started_at: v.get("startedAt")?.as_str()?.to_string(),
        started_ms: v.get("startedMs")?.as_u64()?,
        dev_host: v.get("devHost")?.as_bool()?,
        socket: v.get("socket").and_then(Value::as_str).map(String::from),
        workspace: v.get("workspace")?.as_str()?.to_string(),
        transport: v.get("transport")?.as_str()?.to_string(),
        process_start: v.get("processStart").and_then(Value::as_u64),
        host: v.get("host").and_then(Value::as_str).map(String::from),
    })
}

/// Whether the process of a record is the server that wrote it.
#[derive(Debug, Clone, Copy, PartialEq)]
enum Identity {
    /// The process is gone, or its pid was given to another program.
    Dead,
    /// The process with this pid is the one that wrote the record.
    Same,
    /// A process with this pid runs and started before the record (a record without
    /// `processStart`): most likely the server.
    Likely,
    /// The process runs; the platform cannot tell when it started.
    Unknown,
    /// Written in a container or by the other side of WSL: its pid says nothing here.
    Elsewhere,
}

fn identity(r: &Record) -> Identity {
    let other_system = r
        .socket
        .as_ref()
        .is_some_and(|s| s.starts_with(PIPE_PREFIX) != cfg!(windows));
    if other_system {
        return Identity::Elsewhere;
    }
    let p = process(r.pid);
    let start = p.as_ref().and_then(|p| p.token);
    if start.is_some() && start == r.process_start {
        return Identity::Same;
    }
    if r.host.is_some() && r.host != host() {
        return Identity::Elsewhere;
    }
    let Some(p) = p else {
        return Identity::Dead;
    };
    match (r.process_start, p.token, p.start_ms) {
        (Some(_), Some(_), _) => Identity::Dead,
        (None, _, Some(ms)) if ms <= r.started_ms + 2000 => Identity::Likely,
        // The clock may have been set since the record was written (WSL after a sleep moves the
        // start time of every process): a server that answers is not dead.
        (None, _, Some(_)) if r.socket.is_some() => match probe(r, Identity::Unknown) {
            Probe::Answers => Identity::Likely,
            _ => Identity::Dead,
        },
        (None, _, Some(_)) => Identity::Dead,
        _ => Identity::Unknown,
    }
}

fn is_live(r: &Record) -> bool {
    identity(r) != Identity::Dead
}

fn write_atomic(path: &Path, text: &str) -> std::io::Result<()> {
    let tmp = path.with_extension(format!("{}.tmp", std::process::id()));
    fs::write(&tmp, text)?;
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        fs::set_permissions(&tmp, fs::Permissions::from_mode(0o600))?;
    }
    fs::rename(&tmp, path)
}

/// Write this process's record. Returns the path written (server.json, or server.PID.json when
/// another live server already owns server.json).
pub fn write_record(
    workspace: &Path,
    transport: &str,
    socket: Option<&str>,
) -> std::io::Result<PathBuf> {
    let dir = workspace.join(".sysml");
    fs::create_dir_all(&dir)?;
    let pid = std::process::id();
    // Both names: a `.gitignore` written by hand may list only the first.
    sysml_core::ids::ignore::ensure_ignored(&dir, "server.json");
    sysml_core::ids::ignore::ensure_ignored(&dir, &format!("server.{pid}.json"));
    let ms = now_ms();
    let mut v = json!({
        "pid": pid,
        "extension": std::env::var("SYSML_EXTENSION").unwrap_or_else(|_| format!("sysml-cli {}", env!("CARGO_PKG_VERSION"))),
        "serverVersion": env!("CARGO_PKG_VERSION"),
        "startedAt": rfc3339(ms),
        "startedMs": ms,
        "devHost": std::env::var("SYSML_DEV_HOST").is_ok_and(|s| s == "1" || s == "true"),
        "workspace": workspace.to_string_lossy(),
        "transport": transport,
    });
    if let Some(s) = socket {
        v["socket"] = json!(s);
    }
    if let Some(t) = process(pid).and_then(|p| p.token) {
        v["processStart"] = json!(t);
    }
    if let Some(h) = host() {
        v["host"] = json!(h);
    }
    let primary = record_path(workspace);
    // The record is written under a name of this process and then put at `server.json` in a way
    // that fails when a file is there, so two servers that start at the same moment cannot
    // overwrite each other. The loser keeps the file with its own pid, which every reader
    // (also 0.14.0) lists with `server.json`.
    let own = pid_path(workspace, pid);
    let text = v.to_string();
    write_atomic(&own, &text)?;
    for _ in 0..3 {
        match put_new(&own, &primary, &text) {
            Ok(()) => {
                let _ = fs::remove_file(&own);
                return Ok(primary);
            }
            Err(e) if e.kind() == std::io::ErrorKind::AlreadyExists => {}
            // This process keeps its own file, which is found as well.
            Err(_) => return Ok(own),
        }
        let old = match fs::read_to_string(&primary) {
            Ok(t) => t,
            Err(e) if e.kind() == std::io::ErrorKind::NotFound => continue,
            Err(_) => return Ok(own),
        };
        match parse(&old) {
            // Our own record of before: replaced in one step, so a reader always finds one.
            Some(r) if identity(&r) == Identity::Same && r.pid == pid => {
                fs::rename(&own, &primary)?;
                return Ok(primary);
            }
            Some(r) if is_live(&r) && r.pid != pid => return Ok(own),
            // Another server may be writing it.
            None if young(&primary) => return Ok(own),
            // A stale one: removed, unless another server has put its record there meanwhile.
            _ => remove_file(&primary, &old),
        }
    }
    Ok(own)
}

/// Put the record `own` (its text is `text`) at `to`; `AlreadyExists` when a file is there.
fn put_new(own: &Path, to: &Path, text: &str) -> std::io::Result<()> {
    match fs::hard_link(own, to) {
        Err(e) if e.kind() != std::io::ErrorKind::AlreadyExists => create_new(to, text),
        r => r,
    }
}

/// For a file system without hard links (some network drives): a new file. A reader may meet it
/// half written, which it takes for a record that is not complete yet.
fn create_new(to: &Path, text: &str) -> std::io::Result<()> {
    use std::io::Write;
    let mut o = fs::OpenOptions::new();
    o.write(true).create_new(true);
    #[cfg(unix)]
    {
        use std::os::unix::fs::OpenOptionsExt;
        o.mode(0o600);
    }
    let mut f = o.open(to)?;
    f.write_all(text.as_bytes()).inspect_err(|_| {
        let _ = fs::remove_file(to);
    })
}

/// What the socket of a record of a running process says.
#[derive(Debug)]
enum Probe {
    /// No socket, or it takes a connection.
    Answers,
    /// There is no server behind it: the socket is gone, or another program holds it.
    Gone,
    /// The server may only be late: the connection was not taken or the socket is not there yet.
    Slow(String),
}

fn probe(r: &Record, id: Identity) -> Probe {
    let Some(s) = &r.socket else {
        return Probe::Answers;
    };
    #[cfg(unix)]
    {
        use std::io::ErrorKind::{ConnectionRefused, Interrupted, TimedOut, WouldBlock};
        match std::os::unix::net::UnixStream::connect(s) {
            Ok(_) => Probe::Answers,
            Err(e) => match e.kind() {
                WouldBlock | TimedOut | Interrupted => Probe::Slow(e.to_string()),
                // The server surely runs: its socket cannot be used (the file was cleaned away,
                // say), but that is no reason to work behind its back.
                _ if id == Identity::Same => Probe::Slow(format!("{s}: {e}")),
                // Only a refusal by the likely server is told from a stale socket file.
                ConnectionRefused if id == Identity::Likely => Probe::Slow(e.to_string()),
                _ => Probe::Gone,
            },
        }
    }
    #[cfg(windows)]
    {
        match sysml_ls::winpipe::connect(s, Some(r.pid)) {
            Ok(_) => Probe::Answers,
            Err(e) if sysml_ls::winpipe::is_busy(&e) => Probe::Answers,
            // The server surely runs, or the pipe is there and refuses us: only late or closed
            // to us, not gone. (A pipe that is missing may be a gap between two instances.)
            Err(e) if id == Identity::Same || sysml_ls::winpipe::is_refused(&e) => {
                Probe::Slow(e.to_string())
            }
            // The pipe is served by another process.
            Err(e) if e.kind() == std::io::ErrorKind::PermissionDenied => Probe::Gone,
            Err(e) if id == Identity::Likely => Probe::Slow(e.to_string()),
            Err(_) => Probe::Gone,
        }
    }
    #[cfg(not(any(unix, windows)))]
    {
        let _ = (s, id);
        Probe::Answers
    }
}

/// The prefix of a Windows named-pipe path.
const PIPE_PREFIX: &str = r"\\.\pipe\";

/// Remove a dead server's socket and the private directory the server made for it.
fn remove_socket(r: &Record) {
    let Some(s) = &r.socket else { return };
    if s.starts_with(PIPE_PREFIX) {
        return; // a pipe vanishes with its server
    }
    let sock = Path::new(s);
    let _ = fs::remove_file(sock);
    if let Some(dir) = sock.parent() {
        if dir
            .file_name()
            .is_some_and(|n| n.to_string_lossy().starts_with("sysml-"))
        {
            let _ = fs::remove_dir(dir);
        }
    }
}

fn canon(p: &Path) -> PathBuf {
    fs::canonicalize(p).unwrap_or_else(|_| p.to_path_buf())
}

/// A record that is there but cannot be used yet.
#[derive(Debug, Clone)]
pub struct Pending {
    /// The server's pid, when the record could be read.
    pub pid: Option<u32>,
    pub why: String,
}

impl Pending {
    fn describe(&self) -> String {
        match self.pid {
            Some(n) => format!("pid {n}: {}", self.why),
            None => self.why.clone(),
        }
    }
}

/// What a workspace's `.sysml/` holds: servers that answer, and records of servers that may only
/// be late.
#[derive(Debug, Default)]
pub struct Scan {
    pub live: Vec<Record>,
    pub pending: Vec<Pending>,
    /// Records of a container or of the other side of WSL: whether their server runs cannot be
    /// told from here.
    pub elsewhere: Vec<String>,
}

/// A record file that does not parse is left alone for this long: its server may be writing it
/// (10 s, TBR: a write takes milliseconds).
const PARTIAL_GRACE: std::time::Duration = std::time::Duration::from_secs(10);

/// How many times a command looks again for a server that does not answer yet, and the pause
/// between (25 x 200 ms = 5 s, TBR: a server that listens answers at once; a busy editor start
/// takes a few seconds; an agent waits longer than this for a tool).
pub const WAIT_TRIES: u32 = 25;
pub const WAIT_STEP: std::time::Duration = std::time::Duration::from_millis(200);

fn young(path: &Path) -> bool {
    fs::metadata(path)
        .and_then(|m| m.modified())
        .ok()
        .and_then(|t| t.elapsed().ok())
        .is_none_or(|age| age < PARTIAL_GRACE)
}

/// Remove a record file whose text is still `text`. A server that starts at this moment may have
/// put its own record there: that one is put back, under the name with its pid when `path` has been
/// taken again.
fn remove_file(path: &Path, text: &str) {
    let aside = path.with_extension(format!("{}.old", std::process::id()));
    if fs::rename(path, &aside).is_err() {
        return;
    }
    let other = fs::read_to_string(&aside).ok().filter(|t| t != text);
    if let Some(t) = other {
        let own = parse(&t).map(|r| path.with_file_name(format!("server.{}.json", r.pid)));
        if put_new(&aside, path, &t).is_err() {
            if let Some(own) = own {
                let _ = fs::rename(&aside, own);
            }
        }
    }
    let _ = fs::remove_file(&aside);
}

fn remove_record(path: &Path, text: &str, r: &Record) {
    remove_file(path, text);
    remove_socket(r);
}

/// Read every record of a workspace. A record of a dead process (or of another program that got
/// its pid) is deleted at once; a record of a running process that does not answer, and a record
/// that cannot be read yet, are kept and reported as pending. Records whose `workspace` is
/// another folder (a copied `.sysml/`) are ignored and left in place.
pub fn scan(workspace: &Path) -> Scan {
    // A record that goes while the folder is read may only have changed its name (a server that
    // takes `server.json`): the folder is read again.
    for _ in 0..3 {
        if let Some(s) = scan_once(workspace) {
            return s;
        }
    }
    scan_once(workspace).unwrap_or_default()
}

/// [`scan`] once; `None` when nothing was found and a record vanished meanwhile.
fn scan_once(workspace: &Path) -> Option<Scan> {
    let mut out = Scan::default();
    let mut vanished = false;
    let here = canon(workspace);
    let Ok(rd) = fs::read_dir(workspace.join(".sysml")) else {
        return Some(out);
    };
    for e in rd.flatten() {
        let name = e.file_name().to_string_lossy().to_string();
        if !(name == "server.json" || (name.starts_with("server.") && name.ends_with(".json"))) {
            continue;
        }
        let path = e.path();
        let text = match fs::read_to_string(&path) {
            Ok(t) => t,
            Err(err) if err.kind() == std::io::ErrorKind::NotFound => {
                vanished = true;
                continue;
            }
            // Locked while it is replaced (Windows): not a reason to delete it.
            Err(err) => {
                out.pending.push(Pending {
                    pid: None,
                    why: format!("{name} cannot be read yet: {err}"),
                });
                continue;
            }
        };
        let Some(r) = parse(&text) else {
            if young(&path) {
                out.pending.push(Pending {
                    pid: None,
                    why: format!("{name} is not complete yet"),
                });
            } else {
                remove_file(&path, &text);
            }
            continue;
        };
        let id = identity(&r);
        if id == Identity::Dead {
            remove_record(&path, &text, &r);
            continue;
        }
        if id == Identity::Elsewhere {
            out.elsewhere.push(format!(
                "{name} (pid {}{})",
                r.pid,
                r.host
                    .as_ref()
                    .map(|h| format!(" on {h}"))
                    .unwrap_or_default()
            ));
            continue;
        }
        let ours = canon(Path::new(&r.workspace)) == here;
        match probe(&r, id) {
            Probe::Answers if ours => out.live.push(r),
            Probe::Answers => {}
            Probe::Gone => remove_record(&path, &text, &r),
            Probe::Slow(why) if ours => out.pending.push(Pending {
                pid: Some(r.pid),
                why,
            }),
            Probe::Slow(_) => {}
        }
    }
    out.live.sort_by_key(|r| r.pid);
    // Both names of one server, while it changes from the one to the other.
    out.live.dedup_by_key(|r| r.pid);
    (!vanished || !out.live.is_empty()).then_some(out)
}

/// The records of servers that answer.
pub fn live_records(workspace: &Path) -> Vec<Record> {
    scan(workspace).live
}

/// The outcome of choosing a server for a workspace (D137: never guess).
#[derive(Debug)]
pub enum Selection {
    /// No live server: run headless on disk.
    None,
    /// Exactly one server was chosen.
    One(Record),
    /// Several match and none was chosen, or the chosen pid is not live. The text lists them.
    Unavailable(String),
    /// A server runs but does not answer (also after waiting); the text says what to do. The
    /// work is not done on disk.
    NotAnswering(String),
}

/// Look for the server of a workspace and choose one ([`select`]). A record of a running server
/// that does not answer yet is waited for ([`WAIT_TRIES`]); if it still does not answer, the
/// result is `NotAnswering` with what to do, never `None` (which means: work on disk).
pub fn find(workspace: &Path, pid: Option<u32>, prefer_dev: bool) -> Selection {
    find_with(workspace, pid, prefer_dev, WAIT_TRIES, &|| {
        std::thread::sleep(WAIT_STEP)
    })
}

/// [`find`] with the number of tries and the pause between them chosen by the caller.
pub fn find_with(
    workspace: &Path,
    pid: Option<u32>,
    prefer_dev: bool,
    tries: u32,
    pause: &dyn Fn(),
) -> Selection {
    let mut done = 0;
    loop {
        let s = scan(workspace);
        let found = match pid {
            Some(p) => s.live.iter().any(|r| r.pid == p),
            None => !s.live.is_empty(),
        };
        let late: Vec<&Pending> = s
            .pending
            .iter()
            .filter(|p| p.pid.is_none() || pid.is_none() || p.pid == pid)
            .collect();
        if found || late.is_empty() {
            if let Some(note) = elsewhere_text(&s) {
                eprintln!("note: {note}");
            }
            return select(s.live, pid, prefer_dev);
        }
        if done >= tries {
            let why: Vec<String> = late.iter().map(|p| p.describe()).collect();
            return Selection::NotAnswering(not_answering(&why.join("; ")));
        }
        done += 1;
        pause();
    }
}

fn elsewhere_text(s: &Scan) -> Option<String> {
    (s.live.is_empty() && !s.elsewhere.is_empty()).then(|| {
        format!(
            "a SysML server in a container or on the other side of WSL wrote {}; it cannot be reached from here, so the files on disk are used. If its editor is open on this workspace, an edit made now lands behind it: tell the user, or run the command there. If that server is gone, delete the file.",
            s.elsewhere.join(", ")
        )
    })
}

/// The note for the answer of a command or tool that worked on the files although a record of
/// a server on the other side of WSL or in a container lies in the project (#1079). Such a
/// record is not refused: its server may long be gone (a container of an earlier session), and
/// then a refusal would lock out the user with nothing to run the command against. The answer
/// carries the note, so an agent reads it in the CLI output and through MCP alike.
pub fn elsewhere_note(workspace: &Path) -> Option<String> {
    elsewhere_text(&scan(workspace))
}

/// A server that runs but has no socket: its editor may be open, so nothing is done on disk.
pub fn no_socket(r: &Record) -> String {
    format!(
        "server not reachable from the CLI: pid {} has no socket (transport {}). Restart the SysML extension or the editor.",
        r.pid, r.transport
    )
}

fn not_answering(why: &str) -> String {
    format!("A SysML server for this workspace is running but does not answer ({why}). Nothing was changed and no file was written. Wait a moment and try again; if it stays like this, restart the SysML extension or the editor. Do not edit the model files by hand meanwhile.")
}

/// What `sysml server status` and `sysml mcp status` say when no server answers.
pub fn no_live_note(s: &Scan) -> String {
    if s.pending.is_empty() {
        return elsewhere_text(s).map_or(NO_SERVER_NOTE.to_string(), |n| format!("Note: {n}"));
    }
    let why: Vec<String> = s.pending.iter().map(Pending::describe).collect();
    not_answering(&why.join("; "))
}

/// One line per server for listings.
pub fn describe(r: &Record) -> String {
    format!(
        "pid {}  extension {}  server {}  started {}  {}",
        r.pid,
        r.extension,
        r.server_version,
        r.started_at,
        if r.dev_host { "dev host" } else { "installed" }
    )
}

/// Choose among `records`: `pid` names one, `prefer_dev` picks the only development host,
/// otherwise a single record is used and several are reported.
pub fn select(records: Vec<Record>, pid: Option<u32>, prefer_dev: bool) -> Selection {
    let listing = |rs: &[Record]| rs.iter().map(describe).collect::<Vec<_>>().join("\n");
    if let Some(p) = pid {
        return match records.iter().find(|r| r.pid == p) {
            Some(r) => Selection::One(r.clone()),
            None => Selection::Unavailable(format!(
                "No live server has pid {p}.{}",
                if records.is_empty() {
                    String::new()
                } else {
                    format!(" Live servers:\n{}", listing(&records))
                }
            )),
        };
    }
    match records.len() {
        0 => Selection::None,
        1 => Selection::One(records[0].clone()),
        _ => {
            if prefer_dev {
                let dev: Vec<&Record> = records.iter().filter(|r| r.dev_host).collect();
                if dev.len() == 1 {
                    return Selection::One(dev[0].clone());
                }
            }
            Selection::Unavailable(format!(
                "Several live servers match this workspace; choose one with --pid, --prefer-dev or SYSML_SERVER_PID:\n{}",
                listing(&records)
            ))
        }
    }
}

/// Shown when no discovery record exists for the workspace (#571): says what that means for an
/// editor that may be open on it.
pub const NO_SERVER_NOTE: &str = "No CLI-reachable server is running for this workspace. If an editor is open on it, its server has not published a socket, so CLI edits go to the files on disk and the editor reloads them. Start or restart the SysML extension to route CLI calls through the editor.";

#[cfg(test)]
mod no_server_note_tests {
    use super::NO_SERVER_NOTE;

    #[test]
    fn says_what_no_record_means() {
        assert!(NO_SERVER_NOTE.contains("No CLI-reachable server"));
        assert!(NO_SERVER_NOTE.contains("files on disk"));
        assert!(
            NO_SERVER_NOTE.contains("restart the SysML extension")
                || NO_SERVER_NOTE.contains("Start or restart")
        );
    }
}

#[cfg(test)]
mod workspace_match_tests {
    use super::*;

    fn setup(name: &str, rec_ws: &Path) -> PathBuf {
        let dir = std::env::temp_dir().join(format!("sysml-disc-{name}-{}", std::process::id()));
        let _ = fs::remove_dir_all(&dir);
        fs::create_dir_all(dir.join(".sysml")).unwrap();
        let v = json!({
            "pid": std::process::id(), "extension": "t", "serverVersion": "0",
            "startedAt": "x", "startedMs": now_ms(), "devHost": false,
            "workspace": rec_ws.to_string_lossy(), "transport": "stdio",
        });
        fs::write(dir.join(".sysml/server.json"), v.to_string()).unwrap();
        dir
    }

    #[test]
    fn record_for_another_workspace_is_ignored() {
        let dir = setup("other", Path::new("/some/other/workspace"));
        assert!(live_records(&dir).is_empty());
        assert!(dir.join(".sysml/server.json").exists());
        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn record_for_this_workspace_is_returned() {
        let dir = setup("same", Path::new("placeholder"));
        let v = fs::read_to_string(dir.join(".sysml/server.json")).unwrap();
        let v = v.replace("placeholder", &dir.to_string_lossy().replace('\\', "\\\\"));
        fs::write(dir.join(".sysml/server.json"), v).unwrap();
        assert_eq!(live_records(&dir).len(), 1);
        let _ = fs::remove_dir_all(&dir);
    }
}

/// #1071: a server that answers late is waited for, one that never answers stops the command with
/// a message, and a record of nothing alive costs no waiting. The pause between tries is a
/// closure, so no test sleeps.
#[cfg(all(test, target_os = "linux"))]
mod late_server_tests {
    use super::*;
    use std::cell::{Cell, RefCell};
    use std::os::unix::net::UnixListener;

    fn dir(name: &str) -> PathBuf {
        let dir = std::env::temp_dir().join(format!("sysml-late-{name}-{}", std::process::id()));
        let _ = fs::remove_dir_all(&dir);
        fs::create_dir_all(dir.join(".sysml")).unwrap();
        dir
    }

    fn record(dir: &Path, pid: u32, started_ms: u64, socket: Option<&Path>) -> PathBuf {
        let mut v = json!({
            "pid": pid, "extension": "t", "serverVersion": "0", "startedAt": "x",
            "startedMs": started_ms, "devHost": false,
            "workspace": dir.to_string_lossy(), "transport": "stdio",
        });
        if let Some(s) = socket {
            v["socket"] = json!(s.to_string_lossy());
        }
        let path = dir.join(".sysml/server.json");
        fs::write(&path, v.to_string()).unwrap();
        path
    }

    /// A process started while another test holds a listener would keep that listener open
    /// until its `exec`; the two must not overlap.
    static FORK: std::sync::Mutex<()> = std::sync::Mutex::new(());

    /// A socket file that nobody listens on: a connection is refused.
    fn stale_socket(dir: &Path) -> PathBuf {
        let _one = FORK.lock().unwrap_or_else(|e| e.into_inner());
        let path = dir.join("server.sock");
        drop(UnixListener::bind(&path).unwrap());
        path
    }

    fn no_wait() {
        panic!("a record of nothing alive must not be waited for");
    }

    #[test]
    fn a_server_that_answers_late_is_used() {
        let d = dir("late");
        let sock = stale_socket(&d);
        record(&d, std::process::id(), now_ms(), Some(&sock));
        let listener = RefCell::new(None);
        let pauses = Cell::new(0);
        // The server starts to listen during the second pause.
        let pause = || {
            pauses.set(pauses.get() + 1);
            if pauses.get() == 2 {
                let _ = fs::remove_file(&sock);
                *listener.borrow_mut() = Some(UnixListener::bind(&sock).unwrap());
            }
        };
        let got = find_with(&d, None, false, 10, &pause);
        assert!(matches!(got, Selection::One(_)), "{got:?}");
        assert_eq!(pauses.get(), 2);
        let _ = fs::remove_dir_all(&d);
    }

    #[test]
    fn a_server_that_never_answers_stops_with_what_to_do_and_keeps_its_record() {
        let d = dir("never");
        let sock = stale_socket(&d);
        let rec = record(&d, std::process::id(), now_ms(), Some(&sock));
        let pauses = Cell::new(0);
        let got = find_with(&d, None, false, 3, &|| pauses.set(pauses.get() + 1));
        let Selection::NotAnswering(msg) = got else {
            panic!("{got:?}");
        };
        assert!(msg.contains("does not answer"), "{msg}");
        assert!(msg.contains("try again"), "{msg}");
        assert!(msg.contains("no file was written"), "{msg}");
        assert_eq!(pauses.get(), 3);
        assert!(rec.exists(), "a running server's record must stay");
        let names: Vec<_> = fs::read_dir(d.join(".sysml")).unwrap().flatten().collect();
        assert_eq!(names.len(), 1);
        let _ = fs::remove_dir_all(&d);
    }

    #[test]
    fn a_record_of_a_dead_process_is_removed_without_waiting() {
        let d = dir("dead");
        let (pid, mut child) = {
            let _one = FORK.lock().unwrap_or_else(|e| e.into_inner());
            let child = std::process::Command::new("true").spawn().unwrap();
            (child.id(), child)
        };
        child.wait().unwrap();
        let sock = stale_socket(&d);
        let rec = record(&d, pid, now_ms(), Some(&sock));
        let got = find_with(&d, None, false, 10, &no_wait);
        assert!(matches!(got, Selection::None), "{got:?}");
        assert!(!rec.exists());
        let _ = fs::remove_dir_all(&d);
    }

    #[test]
    fn a_record_whose_pid_belongs_to_another_program_is_removed_without_waiting() {
        let d = dir("reused");
        let sock = stale_socket(&d);
        // This process exists, but it started long after the record was written.
        let rec = record(&d, std::process::id(), 1, Some(&sock));
        let got = find_with(&d, None, false, 10, &no_wait);
        assert!(matches!(got, Selection::None), "{got:?}");
        assert!(!rec.exists());
        let _ = fs::remove_dir_all(&d);
    }

    #[test]
    fn a_record_that_is_half_written_is_kept_and_waited_for() {
        let d = dir("half");
        let rec = d.join(".sysml/server.json");
        fs::write(&rec, r#"{"pid": 12, "extens"#).unwrap();
        let pauses = Cell::new(0);
        let got = find_with(&d, None, false, 2, &|| pauses.set(pauses.get() + 1));
        let Selection::NotAnswering(msg) = got else {
            panic!("{got:?}");
        };
        assert!(msg.contains("not complete yet"), "{msg}");
        assert_eq!(pauses.get(), 2);
        assert!(rec.exists());
        // The server finishes the record while the command waits.
        let sock = stale_socket(&d);
        let finish = || {
            record(&d, std::process::id(), now_ms(), None);
            let _ = &sock;
        };
        let got = find_with(&d, None, false, 2, &finish);
        assert!(matches!(got, Selection::One(_)), "{got:?}");
        let _ = fs::remove_dir_all(&d);
    }

    /// Rewrite the record of `d` with other fields.
    fn patch(d: &Path, fields: Value) {
        let path = d.join(".sysml/server.json");
        let mut v: Value = serde_json::from_str(&fs::read_to_string(&path).unwrap()).unwrap();
        for (k, x) in fields.as_object().unwrap() {
            v[k] = x.clone();
        }
        fs::write(&path, v.to_string()).unwrap();
    }

    #[test]
    fn a_running_server_whose_socket_file_is_gone_is_not_taken_for_dead() {
        let d = dir("cleaned");
        let gone = d.join("cleaned.sock");
        let rec = record(&d, std::process::id(), now_ms(), Some(&gone));
        let start = process(std::process::id()).unwrap().token.unwrap();
        patch(&d, json!({ "processStart": start }));
        let got = find_with(&d, None, false, 1, &|| {});
        assert!(matches!(got, Selection::NotAnswering(_)), "{got:?}");
        assert!(rec.exists());
        // The same pid with another start is another program, whatever the clock says.
        patch(&d, json!({ "processStart": start + 1 }));
        let got = find_with(&d, None, false, 10, &no_wait);
        assert!(matches!(got, Selection::None), "{got:?}");
        assert!(!rec.exists());
        let _ = fs::remove_dir_all(&d);
    }

    #[test]
    fn a_server_that_answers_is_used_although_the_clock_was_set() {
        let d = dir("clock");
        let sock = d.join("live.sock");
        let _l = UnixListener::bind(&sock).unwrap();
        // A record without `processStart` (0.14.0), written "long before" the process started.
        record(&d, std::process::id(), 1, Some(&sock));
        let got = find_with(&d, None, false, 10, &no_wait);
        assert!(matches!(got, Selection::One(_)), "{got:?}");
        let _ = fs::remove_dir_all(&d);
    }

    #[test]
    fn a_record_of_a_container_or_of_windows_is_kept_and_not_waited_for() {
        let d = dir("elsewhere");
        let rec = record(&d, u32::MAX, now_ms(), Some(&d.join("no.sock")));
        for f in [
            json!({ "host": "a-container", "processStart": 1 }),
            json!({ "host": null, "socket": r"\\.\pipe\sysml-1" }),
        ] {
            patch(&d, f);
            let got = find_with(&d, None, false, 10, &no_wait);
            assert!(matches!(got, Selection::None), "{got:?}");
            assert!(rec.exists());
            assert_eq!(scan(&d).elsewhere.len(), 1);
        }
        let _ = fs::remove_dir_all(&d);
    }

    #[test]
    fn the_answer_carries_the_note_about_a_server_on_the_other_side() {
        let d = dir("note");
        record(&d, u32::MAX, now_ms(), Some(&d.join("no.sock")));
        patch(&d, json!({ "host": "a-container", "processStart": 1 }));
        let n = elsewhere_note(&d).expect("a note");
        assert!(n.contains("server.json") && n.contains("behind it"), "{n}");
        // `sysml server status` says it too.
        assert!(no_live_note(&scan(&d)).contains("other side of WSL"));
        // A server of this side that answers makes the note unnecessary.
        write_record(&d, "stdio", None).unwrap();
        assert_eq!(elsewhere_note(&d), None);
        let _ = fs::remove_dir_all(&d);
    }

    #[cfg(unix)]
    #[test]
    fn a_second_server_never_overwrites_the_record_of_a_live_one() {
        let d = dir("two");
        let primary = d.join(".sysml/server.json");
        // The record of a live process (the parent of this test) lies there.
        let parent = std::os::unix::process::parent_id();
        record(&d, parent, now_ms(), None);
        let before = fs::read_to_string(&primary).unwrap();
        let path = write_record(&d, "stdio", None).unwrap();
        assert_eq!(path, pid_path(&d, std::process::id()));
        assert_eq!(fs::read_to_string(&primary).unwrap(), before);
        // Both are found.
        assert_eq!(scan(&d).live.len(), 2);
        // A dead record is replaced, and no file of this process stays beside it.
        record(&d, u32::MAX, now_ms(), None);
        let path = write_record(&d, "stdio", None).unwrap();
        assert_eq!(path, primary);
        assert!(!pid_path(&d, std::process::id()).exists());
        // Written again (the folders of the window changed): still one file with one record.
        assert_eq!(write_record(&d, "stdio", Some("x")).unwrap(), primary);
        assert!(fs::read_to_string(&primary)
            .unwrap()
            .contains("\"socket\":\"x\""));
        assert!(!pid_path(&d, std::process::id()).exists());
        let _ = fs::remove_dir_all(&d);
    }

    #[test]
    fn a_name_that_is_taken_is_never_overwritten() {
        let d = dir("swap2");
        let rec = record(&d, std::process::id(), now_ms(), None);
        let text = fs::read_to_string(&rec).unwrap();
        let aside = d.join(".sysml/aside");
        fs::rename(&rec, &aside).unwrap();
        fs::write(&rec, "third").unwrap();
        assert_eq!(
            put_new(&aside, &rec, &text).unwrap_err().kind(),
            std::io::ErrorKind::AlreadyExists
        );
        assert_eq!(
            create_new(&rec, &text).unwrap_err().kind(),
            std::io::ErrorKind::AlreadyExists
        );
        assert_eq!(fs::read_to_string(&rec).unwrap(), "third");
        let _ = fs::remove_dir_all(&d);
    }

    #[test]
    fn a_record_written_while_a_dead_one_is_removed_stays() {
        let d = dir("swap");
        let rec = record(&d, std::process::id(), now_ms(), None);
        let new = fs::read_to_string(&rec).unwrap();
        remove_file(&rec, "the dead record that was read before");
        assert_eq!(fs::read_to_string(&rec).unwrap(), new);
        remove_file(&rec, &new);
        assert!(fs::read_dir(d.join(".sysml")).unwrap().next().is_none());
        let _ = fs::remove_dir_all(&d);
    }

    #[test]
    fn an_old_unreadable_record_is_removed() {
        let d = dir("old");
        let rec = d.join(".sysml/server.json");
        fs::write(&rec, "{").unwrap();
        let old = SystemTime::now() - std::time::Duration::from_secs(3600);
        fs::File::options()
            .write(true)
            .open(&rec)
            .unwrap()
            .set_modified(old)
            .unwrap();
        let got = find_with(&d, None, false, 10, &no_wait);
        assert!(matches!(got, Selection::None), "{got:?}");
        assert!(!rec.exists());
        let _ = fs::remove_dir_all(&d);
    }
}
