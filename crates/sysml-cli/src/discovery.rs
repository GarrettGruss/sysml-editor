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
        std::process::Command::new("tasklist")
            .args(["/FI", &format!("PID eq {pid}"), "/NH"])
            .output()
            .is_ok_and(|o| String::from_utf8_lossy(&o.stdout).contains(&pid.to_string()))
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
#[cfg(not(target_os = "linux"))]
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

/// Live when the pid is alive and the process did not start after the record was written
/// (pid reuse).
fn is_live(r: &Record) -> bool {
    if !pid_alive(r.pid) {
        return false;
    }
    match process_start_ms(r.pid) {
        Some(p) => p <= r.started_ms + 2000,
        None => true,
    }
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

/// Create `.sysml/.gitignore` listing the discovery files, unless it exists.
fn ensure_gitignore(dir: &Path) {
    let p = dir.join(".gitignore");
    if !p.exists() {
        let _ = fs::write(p, "server.json\nserver.*.json\n");
    }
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
    ensure_gitignore(&dir);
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

/// True when the record has no socket or its socket accepts a connection.
fn socket_accepts(r: &Record) -> bool {
    #[cfg(unix)]
    if let Some(s) = &r.socket {
        return std::os::unix::net::UnixStream::connect(s).is_ok();
    }
    #[cfg(windows)]
    if let Some(s) = &r.socket {
        return match sysml_ls::winpipe::connect(s, Some(r.pid)) {
            Ok(_) => true,
            Err(e) => sysml_ls::winpipe::is_busy(&e),
        };
    }
    let _ = r;
    true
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

/// Read every live record of a workspace; delete records of dead processes. Records whose
/// `workspace` is another folder (a copied `.sysml/`) are ignored and left in place.
pub fn live_records(workspace: &Path) -> Vec<Record> {
    let mut out = Vec::new();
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
        match fs::read_to_string(&path).ok().and_then(|t| parse(&t)) {
            Some(r) if is_live(&r) && socket_accepts(&r) => {
                if canon(Path::new(&r.workspace)) == here {
                    out.push(r);
                }
            }
            Some(r) => {
                let _ = fs::remove_file(&path);
                remove_socket(&r);
            }
            None => {
                let _ = fs::remove_file(&path);
            }
        }
    }
    out.sort_by_key(|r| r.pid);
    out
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
