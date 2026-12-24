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

/// True when the process exists and is not a zombie.
fn pid_alive(pid: u32) -> bool {
    #[cfg(target_os = "linux")]
    {
        match fs::read_to_string(format!("/proc/{pid}/stat")) {
            Ok(s) => s
                .rsplit(')')
                .next()
                .and_then(|t| t.trim().chars().next())
                .is_some_and(|c| c != 'Z'),
            Err(_) => false,
        }
    }
    #[cfg(all(unix, not(target_os = "linux")))]
    {
        std::process::Command::new("kill")
            .args(["-0", &pid.to_string()])
            .stderr(std::process::Stdio::null())
            .status()
            .is_ok_and(|s| s.success())
    }
    #[cfg(windows)]
    {
        sysml_ls::winpipe::process_info(pid).is_some_and(|(running, _)| running)
    }
}

/// Start time of a process in epoch ms, where the platform tells us (Linux).
#[cfg(target_os = "linux")]
fn process_start_ms(pid: u32) -> Option<u64> {
    let stat = fs::read_to_string(format!("/proc/{pid}/stat")).ok()?;
    let after = stat.rsplit(')').next()?;
    let ticks: u64 = after.split_whitespace().nth(19)?.parse().ok()?;
    let btime: u64 = fs::read_to_string("/proc/stat")
        .ok()?
        .lines()
        .find_map(|l| l.strip_prefix("btime "))?
        .trim()
        .parse()
        .ok()?;
    Some(btime * 1000 + ticks * 10)
}
#[cfg(windows)]
fn process_start_ms(pid: u32) -> Option<u64> {
    sysml_ls::winpipe::process_info(pid).and_then(|(_, start)| start)
}
#[cfg(not(any(target_os = "linux", windows)))]
fn process_start_ms(_pid: u32) -> Option<u64> {
    None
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
    })
}

/// Whether the process of a record is the server that wrote it.
#[derive(Debug, Clone, Copy, PartialEq)]
enum Identity {
    /// The process is gone, or it started after the record was written (its pid was reused).
    Dead,
    /// The process runs and started before the record.
    Same,
    /// The process runs; the platform cannot tell when it started.
    Unknown,
}

fn identity(r: &Record) -> Identity {
    if !pid_alive(r.pid) {
        return Identity::Dead;
    }
    match process_start_ms(r.pid) {
        Some(p) if p <= r.started_ms + 2000 => Identity::Same,
        Some(_) => Identity::Dead,
        None => Identity::Unknown,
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
    sysml_core::ids::ignore::ensure_ignored(&dir, "server.json");
    let pid = std::process::id();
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
    let primary = record_path(workspace);
    let taken = fs::read_to_string(&primary)
        .ok()
        .and_then(|t| parse(&t))
        .is_some_and(|r| r.pid != pid && is_live(&r));
    let path = if taken {
        pid_path(workspace, pid)
    } else {
        primary
    };
    write_atomic(&path, &v.to_string())?;
    Ok(path)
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
                // A refusal is told from a stale socket file only when the process is surely
                // the one that wrote the record.
                ConnectionRefused if id == Identity::Same => Probe::Slow(e.to_string()),
                _ => Probe::Gone,
            },
        }
    }
    #[cfg(windows)]
    {
        match sysml_ls::winpipe::connect(s, Some(r.pid)) {
            Ok(_) => Probe::Answers,
            Err(e) if sysml_ls::winpipe::is_busy(&e) => Probe::Answers,
            // The pipe is served by another process.
            Err(e) if e.kind() == std::io::ErrorKind::PermissionDenied => Probe::Gone,
            // A pipe that is not there while its server runs is a gap between two instances.
            Err(e) if id == Identity::Same => Probe::Slow(e.to_string()),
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

/// What a workspace's `.sysml/` holds: servers that answer, and records of servers that may only
/// be late.
#[derive(Debug, Default)]
pub struct Scan {
    pub live: Vec<Record>,
    pub pending: Vec<Pending>,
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

fn remove_record(path: &Path, r: &Record) {
    let _ = fs::remove_file(path);
    remove_socket(r);
}

/// Read every record of a workspace. A record of a dead process (or of another program that got
/// its pid) is deleted at once; a record of a running process that does not answer, and a record
/// that cannot be read yet, are kept and reported as pending. Records whose `workspace` is
/// another folder (a copied `.sysml/`) are ignored and left in place.
pub fn scan(workspace: &Path) -> Scan {
    let mut out = Scan::default();
    let here = canon(workspace);
    let Ok(rd) = fs::read_dir(workspace.join(".sysml")) else {
        return out;
    };
    for e in rd.flatten() {
        let name = e.file_name().to_string_lossy().to_string();
        if !(name == "server.json" || (name.starts_with("server.") && name.ends_with(".json"))) {
            continue;
        }
        let path = e.path();
        let text = match fs::read_to_string(&path) {
            Ok(t) => t,
            Err(err) if err.kind() == std::io::ErrorKind::NotFound => continue,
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
                let _ = fs::remove_file(&path);
            }
            continue;
        };
        let id = identity(&r);
        if id == Identity::Dead {
            remove_record(&path, &r);
            continue;
        }
        let ours = canon(Path::new(&r.workspace)) == here;
        match probe(&r, id) {
            Probe::Answers if ours => out.live.push(r),
            Probe::Answers => {}
            Probe::Gone => remove_record(&path, &r),
            Probe::Slow(why) if ours => out.pending.push(Pending {
                pid: Some(r.pid),
                why,
            }),
            Probe::Slow(_) => {}
        }
    }
    out.live.sort_by_key(|r| r.pid);
    out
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
/// result is `Unavailable` with what to do, never `None` (which means: work on disk).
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
            return select(s.live, pid, prefer_dev);
        }
        if done >= tries {
            let why: Vec<String> = late
                .iter()
                .map(|p| match p.pid {
                    Some(n) => format!("pid {n}: {}", p.why),
                    None => p.why.clone(),
                })
                .collect();
            return Selection::NotAnswering(format!(
                "A SysML server for this workspace is running but does not answer ({}). Nothing was changed and no file was written. Wait a moment and run the command again; if it stays like this, restart the SysML extension or the editor.",
                why.join("; ")
            ));
        }
        done += 1;
        pause();
    }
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
        assert!(msg.contains("run the command again"), "{msg}");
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
