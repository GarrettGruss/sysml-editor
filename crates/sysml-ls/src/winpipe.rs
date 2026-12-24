//! Windows named pipes (design D128): the server's listener and the client's connect. Handles
//! are opened overlapped so one thread can read while another writes on the same pipe (a
//! synchronous handle would serialise them and deadlock the server loop against its reader).

use std::io::{Error, Read, Result, Write};
use std::ptr::{null, null_mut};
use std::sync::atomic::{AtomicU32, Ordering};
use std::sync::Arc;
use windows_sys::Win32::Foundation::*;
use windows_sys::Win32::Security::Authorization::*;
use windows_sys::Win32::Security::*;
use windows_sys::Win32::Storage::FileSystem::*;
use windows_sys::Win32::System::Pipes::*;
use windows_sys::Win32::System::Threading::*;
use windows_sys::Win32::System::IO::*;

pub const PIPE_PREFIX: &str = r"\\.\pipe\";

struct Inner(HANDLE);
// SAFETY: a kernel handle may be used from any thread.
unsafe impl Send for Inner {}
unsafe impl Sync for Inner {}
impl Drop for Inner {
    fn drop(&mut self) {
        // SAFETY: the handle is owned and closed once.
        unsafe { CloseHandle(self.0) };
    }
}

/// One end of a pipe; clones share the handle and the time limit (ms, `INFINITE` for none).
#[derive(Clone)]
pub struct Pipe(Arc<Inner>, Arc<AtomicU32>);

impl Pipe {
    fn new(h: HANDLE) -> Pipe {
        Pipe(Arc::new(Inner(h)), Arc::new(AtomicU32::new(INFINITE)))
    }

    /// How long one read or write may take from now on, in every clone; `None`: no limit. One that
    /// takes longer is cancelled and fails with `TimedOut`; the pipe can still be used.
    pub fn set_timeout(&self, limit: Option<std::time::Duration>) {
        let ms = limit.map_or(INFINITE, |d| {
            u32::try_from(d.as_millis()).map_or(INFINITE - 1, |n| n.min(INFINITE - 1))
        });
        self.1.store(ms, Ordering::Relaxed);
    }

    fn limit(&self) -> u32 {
        self.1.load(Ordering::Relaxed)
    }
}

fn wide(s: &str) -> Vec<u16> {
    s.encode_utf16().chain(Some(0)).collect()
}

/// Run an overlapped call and wait for it, at most `limit` ms; `Ok(bytes)`.
fn overlapped(h: HANDLE, limit: u32, call: impl FnOnce(*mut OVERLAPPED) -> BOOL) -> Result<u32> {
    // SAFETY: the OVERLAPPED and its event outlive the wait below.
    unsafe {
        let ev = CreateEventW(null(), 1, 0, null());
        if ev.is_null() {
            return Err(Error::last_os_error());
        }
        let mut ov: OVERLAPPED = std::mem::zeroed();
        ov.hEvent = ev;
        let mut n = 0u32;
        let mut res = Ok(());
        if call(&mut ov) == 0 {
            let e = GetLastError();
            if e == ERROR_IO_PENDING {
                let late = limit != INFINITE && WaitForSingleObject(ev, limit) == WAIT_TIMEOUT;
                if late {
                    // The wait below ends when the call is cancelled, or was done just before:
                    // the system does not touch the OVERLAPPED and the buffer after it.
                    CancelIoEx(h, &ov);
                }
                if GetOverlappedResult(h, &ov, &mut n, 1) == 0 {
                    let e = Error::last_os_error();
                    let cancelled = e.raw_os_error() == Some(ERROR_OPERATION_ABORTED as i32);
                    res = Err(if late && cancelled {
                        std::io::ErrorKind::TimedOut.into()
                    } else {
                        e
                    });
                }
            } else {
                res = Err(Error::from_raw_os_error(e as i32));
            }
        } else if GetOverlappedResult(h, &ov, &mut n, 1) == 0 {
            res = Err(Error::last_os_error());
        }
        CloseHandle(ev);
        res.map(|_| n)
    }
}

impl Read for Pipe {
    fn read(&mut self, buf: &mut [u8]) -> Result<usize> {
        let h = self.0 .0;
        let len = buf.len().min(u32::MAX as usize) as u32;
        let p = buf.as_mut_ptr();
        // SAFETY: `buf` stays valid until the read completes.
        match overlapped(h, self.limit(), |ov| unsafe {
            ReadFile(h, p.cast(), len, null_mut(), ov)
        }) {
            Ok(n) => Ok(n as usize),
            Err(e) if e.raw_os_error() == Some(ERROR_BROKEN_PIPE as i32) => Ok(0),
            Err(e) => Err(e),
        }
    }
}

impl Write for Pipe {
    fn write(&mut self, buf: &[u8]) -> Result<usize> {
        let h = self.0 .0;
        let len = buf.len().min(u32::MAX as usize) as u32;
        let p = buf.as_ptr();
        // SAFETY: `buf` stays valid until the write completes.
        overlapped(h, self.limit(), |ov| unsafe {
            WriteFile(h, p.cast(), len, null_mut(), ov)
        })
        .map(|n| n as usize)
    }
    fn flush(&mut self) -> Result<()> {
        Ok(())
    }
}

/// Connect to a server pipe. A busy pipe (every instance taken) is waited for briefly. With
/// `server_pid`, a pipe served by another process is refused (an impostor squatting the name).
pub fn connect(path: &str, server_pid: Option<u32>) -> Result<Pipe> {
    let name = wide(path);
    for _ in 0..5 {
        // SAFETY: `name` is NUL-terminated.
        let h = unsafe {
            CreateFileW(
                name.as_ptr(),
                GENERIC_READ | GENERIC_WRITE,
                0,
                null(),
                OPEN_EXISTING,
                FILE_FLAG_OVERLAPPED | SECURITY_SQOS_PRESENT | SECURITY_IDENTIFICATION,
                null_mut(),
            )
        };
        if h != INVALID_HANDLE_VALUE {
            let pipe = Pipe::new(h);
            if let Some(want) = server_pid {
                let mut got = 0u32;
                // SAFETY: `h` is a live pipe handle.
                let ok = unsafe { GetNamedPipeServerProcessId(h, &mut got) };
                if ok == 0 || got != want {
                    return Err(Error::new(
                        std::io::ErrorKind::PermissionDenied,
                        "the pipe is served by another process",
                    ));
                }
            }
            return Ok(pipe);
        }
        let e = Error::last_os_error();
        if e.raw_os_error() != Some(ERROR_PIPE_BUSY as i32) {
            return Err(e);
        }
        // SAFETY: `name` is NUL-terminated.
        unsafe { WaitNamedPipeW(name.as_ptr(), 1000) };
    }
    Err(Error::from_raw_os_error(ERROR_PIPE_BUSY as i32))
}

/// True when `e` says the pipe exists but all its instances are busy (the server is alive).
pub fn is_busy(e: &Error) -> bool {
    e.raw_os_error() == Some(ERROR_PIPE_BUSY as i32)
}

/// True when the system refused to open the pipe: it exists, but not for us (a server that runs as
/// administrator, say). A pipe of another process than asked for is not this.
pub fn is_refused(e: &Error) -> bool {
    e.raw_os_error() == Some(ERROR_ACCESS_DENIED as i32)
}

/// The SDDL string of the current user's SID.
fn user_sid() -> Result<String> {
    // SAFETY: standard two-call token query; buffers are sized by the first call.
    unsafe {
        let mut tok: HANDLE = null_mut();
        if OpenProcessToken(GetCurrentProcess(), TOKEN_QUERY, &mut tok) == 0 {
            return Err(Error::last_os_error());
        }
        let tok = Inner(tok);
        let mut need = 0u32;
        GetTokenInformation(tok.0, TokenUser, null_mut(), 0, &mut need);
        let mut buf = vec![0u8; need as usize];
        if GetTokenInformation(tok.0, TokenUser, buf.as_mut_ptr().cast(), need, &mut need) == 0 {
            return Err(Error::last_os_error());
        }
        let user = &*(buf.as_ptr() as *const TOKEN_USER);
        let mut s: *mut u16 = null_mut();
        if ConvertSidToStringSidW(user.User.Sid, &mut s) == 0 {
            return Err(Error::last_os_error());
        }
        let mut n = 0;
        while *s.add(n) != 0 {
            n += 1;
        }
        let out = String::from_utf16_lossy(std::slice::from_raw_parts(s, n));
        LocalFree(s.cast());
        Ok(out)
    }
}

/// A listening pipe: `accept` hands out one connected instance at a time.
pub struct Server {
    pub path: String,
    sd: *mut std::ffi::c_void,
    pending: Option<Pipe>,
}
// SAFETY: the descriptor is only read, and only by the thread that owns the server.
unsafe impl Send for Server {}
impl Drop for Server {
    fn drop(&mut self) {
        // SAFETY: allocated by ConvertStringSecurityDescriptorToSecurityDescriptorW.
        unsafe { LocalFree(self.sd) };
    }
}

impl Server {
    /// Create `\\.\pipe\sysml-<random>`, usable by the current user only and never by remote
    /// clients.
    pub fn bind() -> Result<Server> {
        use std::hash::{BuildHasher, Hasher};
        let mut h = std::collections::hash_map::RandomState::new().build_hasher();
        h.write_u32(std::process::id());
        Self::bind_at(format!("{PIPE_PREFIX}sysml-{:016x}", h.finish()))
    }

    /// Like `bind` with a chosen pipe path (for tests).
    pub fn bind_at(path: String) -> Result<Server> {
        let sid = user_sid()?;
        let sddl = wide(&format!("O:{sid}D:P(A;;GA;;;{sid})"));
        let mut sd = null_mut();
        // SAFETY: `sddl` is NUL-terminated; `sd` receives a LocalAlloc'd descriptor.
        if unsafe {
            ConvertStringSecurityDescriptorToSecurityDescriptorW(
                sddl.as_ptr(),
                SDDL_REVISION_1,
                &mut sd,
                null_mut(),
            )
        } == 0
        {
            return Err(Error::last_os_error());
        }
        let mut server = Server {
            path,
            sd,
            pending: None,
        };
        // The first instance is made now, so a failure shows before the accept thread starts.
        server.pending = Some(server.instance(true)?);
        Ok(server)
    }

    fn instance(&self, first: bool) -> Result<Pipe> {
        let sa = SECURITY_ATTRIBUTES {
            nLength: std::mem::size_of::<SECURITY_ATTRIBUTES>() as u32,
            lpSecurityDescriptor: self.sd,
            bInheritHandle: 0,
        };
        let mut open = PIPE_ACCESS_DUPLEX | FILE_FLAG_OVERLAPPED;
        if first {
            // Fails when the name is taken, so nobody else can hold the first instance.
            open |= FILE_FLAG_FIRST_PIPE_INSTANCE;
        }
        let name = wide(&self.path);
        // SAFETY: `name` and `sa` outlive the call.
        let h = unsafe {
            CreateNamedPipeW(
                name.as_ptr(),
                open,
                PIPE_TYPE_BYTE | PIPE_READMODE_BYTE | PIPE_WAIT | PIPE_REJECT_REMOTE_CLIENTS,
                PIPE_UNLIMITED_INSTANCES,
                65536,
                65536,
                0,
                &sa,
            )
        };
        if h == INVALID_HANDLE_VALUE {
            return Err(Error::last_os_error());
        }
        Ok(Pipe::new(h))
    }

    /// Wait for the next client. A client that vanishes while connecting (a liveness probe)
    /// only drops its instance; the error is for a failure to create an instance.
    pub fn accept(&mut self) -> Result<Pipe> {
        loop {
            let pipe = match self.pending.take() {
                Some(p) => p,
                None => self.instance(false)?,
            };
            let h = pipe.0 .0;
            let connected = match overlapped(h, INFINITE, |ov| unsafe { ConnectNamedPipe(h, ov) }) {
                Ok(_) => true,
                Err(e) => e.raw_os_error() == Some(ERROR_PIPE_CONNECTED as i32),
            };
            // The next instance is made before this one is handed out or closed, so the pipe never
            // vanishes between two clients: a client that comes then must not find no pipe
            // (#1071). A failure here is tried again by the next call.
            self.pending = self.instance(false).ok();
            if connected {
                return Ok(pipe);
            }
        }
    }
}

/// Whether the process `pid` runs, and when it started (100 ns steps since 1601), by the handle of
/// the process: no program is started, so a record of a dead server costs next to nothing. `None`
/// when the process does not exist.
pub fn process_info(pid: u32) -> Option<(bool, Option<u64>)> {
    // SAFETY: the handle is closed by `Inner`; the out-parameters are plain structs.
    unsafe {
        let h = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, 0, pid);
        if h.is_null() {
            // A process of another user exists but cannot be asked.
            return (GetLastError() == ERROR_ACCESS_DENIED).then_some((true, None));
        }
        let h = Inner(h);
        let mut code = 0u32;
        // An ended process stays known while somebody holds a handle to it.
        let running = GetExitCodeProcess(h.0, &mut code) == 0 || code == STILL_ACTIVE as u32;
        let (mut created, mut x, mut y, mut z): (FILETIME, FILETIME, FILETIME, FILETIME) =
            std::mem::zeroed();
        let start = (GetProcessTimes(h.0, &mut created, &mut x, &mut y, &mut z) != 0)
            .then(|| (u64::from(created.dwHighDateTime) << 32) | u64::from(created.dwLowDateTime));
        Some((running, start))
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::ErrorKind::TimedOut;
    use std::time::Duration;

    /// #1079: a server that was suspended takes the connection and then neither reads nor answers.
    #[test]
    fn a_read_and_a_write_end_at_the_time_limit_and_the_pipe_stays_usable() {
        let mut server = Server::bind().unwrap();
        let mut client = connect(&server.path, Some(std::process::id())).unwrap();
        let mut served = server.accept().unwrap();
        client.set_timeout(Some(Duration::from_millis(200)));
        let mut buf = [0u8; 8];
        assert_eq!(client.read(&mut buf).unwrap_err().kind(), TimedOut);
        // The cancelled read took nothing: what comes later is read whole.
        served.write_all(b"late").unwrap();
        assert_eq!(client.read(&mut buf).unwrap(), 4);
        assert_eq!(&buf[..4], b"late");
        // More than the buffers of the pipe hold, and nobody reads.
        let big = vec![0u8; 4 << 20];
        assert_eq!(client.clone().write_all(&big).unwrap_err().kind(), TimedOut);
        // Without a limit a slow answer is waited for.
        client.set_timeout(None);
        let t = std::thread::spawn(move || {
            std::thread::sleep(Duration::from_millis(500));
            served.write_all(b"slow").unwrap();
            served
        });
        assert_eq!(client.read(&mut buf).unwrap(), 4);
        drop(t.join().unwrap());
    }
}
