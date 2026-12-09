//! The local socket of a running server (design D128, D137): `sysml mcp` and other local clients
//! connect here and speak LSP-framed JSON-RPC, so they share the workspace state of the editor
//! (unsaved buffers included).
//!
//! Unix: a socket in a fresh directory created with mode 0700, the socket itself 0600, so only the
//! user can connect. Every accepted connection gets a reader thread that forwards each message
//! to the server loop as a [`SockEvent`]; the loop answers through the connection's [`Writer`].
//! Several clients may be connected at once. Windows: a named pipe `\\.\pipe\sysml-<random>`
//! whose DACL grants only the current user and which refuses remote clients; its path takes the
//! socket's place in the discovery record.

use crossbeam_channel::Sender;
use serde_json::Value;
use std::io::{BufRead, Write};
use std::sync::{Arc, Mutex};

/// The write half of a socket connection.
pub type Writer = Arc<Mutex<Box<dyn Write + Send>>>;

/// What the socket threads report to the server loop.
pub enum SockEvent {
    Open(u64, Writer),
    Msg(u64, Value),
    Closed(u64),
}

/// A listening socket; dropping it removes the socket and its directory.
pub struct Listener {
    pub path: String,
    #[cfg(unix)]
    dir: std::path::PathBuf,
}

impl Drop for Listener {
    fn drop(&mut self) {
        #[cfg(unix)]
        {
            let _ = std::fs::remove_file(&self.path);
            let _ = std::fs::remove_dir(&self.dir);
        }
    }
}

pub fn write_frame(w: &mut dyn Write, v: &Value) -> std::io::Result<()> {
    let body = v.to_string();
    write!(w, "Content-Length: {}\r\n\r\n{}", body.len(), body)?;
    w.flush()
}

pub fn read_frame(r: &mut dyn BufRead) -> std::io::Result<Value> {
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
        if let Some((k, v)) = line.split_once(':') {
            if k.trim().eq_ignore_ascii_case("content-length") {
                len = v.trim().parse::<usize>().ok();
            }
        }
    }
    let len = len.ok_or_else(|| std::io::Error::other("missing Content-Length"))?;
    let mut buf = vec![0; len];
    r.read_exact(&mut buf)?;
    serde_json::from_slice(&buf).map_err(std::io::Error::other)
}

/// Send a message to one client; errors (a client gone) are ignored.
pub fn send(w: &Writer, v: &Value) {
    if let Ok(mut g) = w.lock() {
        let _ = write_frame(&mut **g, v);
    }
}

/// Start listening; connections are reported on `tx`.
#[cfg(unix)]
pub fn listen(tx: Sender<SockEvent>) -> std::io::Result<Listener> {
    use std::os::unix::fs::{DirBuilderExt, PermissionsExt};
    use std::os::unix::net::UnixListener;
    let base = std::env::var_os("XDG_RUNTIME_DIR")
        .filter(|d| !d.is_empty() && std::path::Path::new(d).is_dir())
        .map(std::path::PathBuf::from)
        .unwrap_or_else(std::env::temp_dir);
    let nanos = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.subsec_nanos())
        .unwrap_or(0);
    // A new directory (create fails if it exists), so nobody else can have prepared it.
    let dir = base.join(format!("sysml-{}-{nanos:x}", std::process::id()));
    std::fs::DirBuilder::new().mode(0o700).create(&dir)?;
    let path = dir.join("server.sock");
    let listener = UnixListener::bind(&path)?;
    std::fs::set_permissions(&path, std::fs::Permissions::from_mode(0o600))?;
    let path_s = path.to_string_lossy().to_string();
    std::thread::spawn(move || {
        for (n, stream) in listener.incoming().enumerate() {
            let Ok(stream) = stream else { break };
            let id = n as u64 + 1;
            if !same_user(&stream) {
                eprintln!("sysml server: refused a socket connection from another user");
                continue;
            }
            let Ok(w) = stream.try_clone() else { continue };
            let writer: Writer = Arc::new(Mutex::new(Box::new(w)));
            if tx.send(SockEvent::Open(id, writer)).is_err() {
                break;
            }
            let tx = tx.clone();
            std::thread::spawn(move || {
                let mut r = std::io::BufReader::new(stream);
                while let Ok(v) = read_frame(&mut r) {
                    if tx.send(SockEvent::Msg(id, v)).is_err() {
                        return;
                    }
                }
                let _ = tx.send(SockEvent::Closed(id));
            });
        }
    });
    Ok(Listener { path: path_s, dir })
}

/// True when the peer of `s` runs as this process's user (SO_PEERCRED on Linux, getpeereid on
/// macOS and the BSDs). The socket's directory is already 0700; this is the second check.
#[cfg(unix)]
fn same_user(s: &std::os::unix::net::UnixStream) -> bool {
    use std::os::fd::AsRawFd;
    let fd = s.as_raw_fd();
    // SAFETY: plain syscalls on a live descriptor with out-parameters of the right size.
    unsafe {
        let me = libc::getuid();
        #[cfg(any(target_os = "linux", target_os = "android"))]
        {
            let mut cred: libc::ucred = std::mem::zeroed();
            let mut len = std::mem::size_of::<libc::ucred>() as libc::socklen_t;
            let r = libc::getsockopt(
                fd,
                libc::SOL_SOCKET,
                libc::SO_PEERCRED,
                (&mut cred as *mut libc::ucred).cast(),
                &mut len,
            );
            r == 0 && cred.uid == me
        }
        #[cfg(not(any(target_os = "linux", target_os = "android")))]
        {
            let mut uid: libc::uid_t = 0;
            let mut gid: libc::gid_t = 0;
            libc::getpeereid(fd, &mut uid, &mut gid) == 0 && uid == me
        }
    }
}

#[cfg(windows)]
pub fn listen(tx: Sender<SockEvent>) -> std::io::Result<Listener> {
    let mut server = crate::winpipe::Server::bind()?;
    let path = server.path.clone();
    std::thread::spawn(move || {
        let mut n = 0u64;
        loop {
            let Ok(pipe) = server.accept() else { break };
            n += 1;
            let id = n;
            let writer: Writer = Arc::new(Mutex::new(Box::new(pipe.clone())));
            if tx.send(SockEvent::Open(id, writer)).is_err() {
                break;
            }
            let tx = tx.clone();
            std::thread::spawn(move || {
                let mut r = std::io::BufReader::new(pipe);
                while let Ok(v) = read_frame(&mut r) {
                    if tx.send(SockEvent::Msg(id, v)).is_err() {
                        return;
                    }
                }
                let _ = tx.send(SockEvent::Closed(id));
            });
        }
    });
    Ok(Listener { path })
}

#[cfg(not(any(unix, windows)))]
pub fn listen(_tx: Sender<SockEvent>) -> std::io::Result<Listener> {
    Err(std::io::Error::other(
        "local sockets are not served on this platform yet",
    ))
}
