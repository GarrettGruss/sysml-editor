//! Per-file parse cache (design D130): the element tree and syntax errors of a workspace file,
//! stored in the per-user cache directory and validated by modification time plus size (and,
//! when those differ, by the content hash). A corrupt or foreign entry is a miss.

use crate::model::{
    Direction, Element, ElementTree, ExpressionRef, ImportInfo, Position, Span, Visibility,
};
use crate::parser::ParseError;
use crate::snapshot_codec::checksum;
use std::path::{Path, PathBuf};

const MAGIC: &[u8; 8] = b"SYSPC001";

/// A parse result read from or written to the cache.
#[derive(Debug, Clone)]
pub struct Parsed {
    pub tree: ElementTree,
    pub errors: Vec<ParseError>,
}

/// File identity used to validate an entry.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct FileStamp {
    pub mtime_ns: u64,
    pub size: u64,
}

impl FileStamp {
    pub fn of(path: &Path) -> Option<FileStamp> {
        let m = std::fs::metadata(path).ok()?;
        let t = m
            .modified()
            .ok()?
            .duration_since(std::time::UNIX_EPOCH)
            .ok()?;
        Some(FileStamp {
            mtime_ns: t.as_nanos() as u64,
            size: m.len(),
        })
    }
}

/// The cache directory.
#[derive(Debug, Clone)]
pub struct ParseCache {
    dir: PathBuf,
}

impl ParseCache {
    pub fn at(dir: impl Into<PathBuf>) -> ParseCache {
        ParseCache { dir: dir.into() }
    }

    /// The per-user cache directory (`$XDG_CACHE_HOME`, `~/.cache`, `~/Library/Caches` or
    /// `%LOCALAPPDATA%`), or `None` when none can be determined.
    pub fn user_default() -> Option<ParseCache> {
        let env = |k: &str| {
            std::env::var_os(k)
                .filter(|v| !v.is_empty())
                .map(PathBuf::from)
        };
        let base = if cfg!(windows) {
            env("LOCALAPPDATA")?
        } else if cfg!(target_os = "macos") {
            env("HOME")?.join("Library/Caches")
        } else {
            env("XDG_CACHE_HOME").or_else(|| env("HOME").map(|h| h.join(".cache")))?
        };
        Some(ParseCache::at(base.join("sysml-editor").join("parse-v1")))
    }

    fn entry(&self, path: &Path) -> PathBuf {
        let h = checksum(path.to_string_lossy().as_bytes());
        self.dir.join(format!("{h:016x}.bin"))
    }

    /// The cached parse of `path` whose current stamp is `stamp` and whose text is `text`.
    /// A stamp match is trusted without hashing; otherwise the content hash decides.
    pub fn get(&self, path: &Path, stamp: FileStamp, text: &str) -> Option<Parsed> {
        let bytes = std::fs::read(self.entry(path)).ok()?;
        let mut r = Reader { b: &bytes, i: 0 };
        if r.take(8)? != MAGIC {
            return None;
        }
        let (mtime, size, hash) = (r.u64()?, r.u64()?, r.u64()?);
        let stamp_ok = mtime == stamp.mtime_ns && size == stamp.size;
        if !stamp_ok && (size != text.len() as u64 || hash != checksum(text.as_bytes())) {
            return None;
        }
        read_parsed(&mut r)
    }

    /// Store a parse result. Failures are ignored: the cache is an optimization.
    pub fn put(&self, path: &Path, stamp: FileStamp, text: &str, parsed: &Parsed) {
        let mut w = Writer::default();
        w.out.extend_from_slice(MAGIC);
        w.u64(stamp.mtime_ns);
        w.u64(stamp.size);
        w.u64(checksum(text.as_bytes()));
        write_parsed(&mut w, parsed);
        let _ = std::fs::create_dir_all(&self.dir);
        let target = self.entry(path);
        let tmp = target.with_extension(format!("tmp{}", std::process::id()));
        if std::fs::write(&tmp, &w.out).is_ok() {
            let _ = std::fs::rename(&tmp, &target);
        }
    }
}

#[derive(Default)]
struct Writer {
    out: Vec<u8>,
}

impl Writer {
    fn var(&mut self, mut v: u64) {
        while v >= 0x80 {
            self.out.push((v as u8 & 0x7f) | 0x80);
            v >>= 7;
        }
        self.out.push(v as u8);
    }
    fn u64(&mut self, v: u64) {
        self.out.extend_from_slice(&v.to_le_bytes());
    }
    fn str(&mut self, s: &str) {
        self.var(s.len() as u64);
        self.out.extend_from_slice(s.as_bytes());
    }
    fn opt_str(&mut self, s: &Option<String>) {
        match s {
            None => self.out.push(0),
            Some(s) => {
                self.out.push(1);
                self.str(s);
            }
        }
    }
    fn strs(&mut self, v: &[String]) {
        self.var(v.len() as u64);
        for s in v {
            self.str(s);
        }
    }
    fn bool(&mut self, b: bool) {
        self.out.push(b as u8);
    }
    fn pos(&mut self, p: Position) {
        self.var(p.line.into());
        self.var(p.column.into());
    }
    fn span(&mut self, s: &Span) {
        self.var(s.start as u64);
        self.var(s.end as u64);
        self.pos(s.start_pos);
        self.pos(s.end_pos);
    }
    fn opt_span(&mut self, s: &Option<Span>) {
        match s {
            None => self.out.push(0),
            Some(s) => {
                self.out.push(1);
                self.span(s);
            }
        }
    }
}

struct Reader<'a> {
    b: &'a [u8],
    i: usize,
}

impl Reader<'_> {
    fn take(&mut self, n: usize) -> Option<&[u8]> {
        let s = self.b.get(self.i..self.i.checked_add(n)?)?;
        self.i += n;
        Some(s)
    }
    fn byte(&mut self) -> Option<u8> {
        Some(self.take(1)?[0])
    }
    fn var(&mut self) -> Option<u64> {
        let (mut v, mut shift) = (0u64, 0);
        loop {
            let b = self.byte()?;
            v |= u64::from(b & 0x7f) << shift;
            if b & 0x80 == 0 {
                return Some(v);
            }
            shift += 7;
            if shift > 63 {
                return None;
            }
        }
    }
    fn u64(&mut self) -> Option<u64> {
        Some(u64::from_le_bytes(self.take(8)?.try_into().ok()?))
    }
    fn usize(&mut self) -> Option<usize> {
        usize::try_from(self.var()?).ok()
    }
    fn str(&mut self) -> Option<String> {
        let n = self.usize()?;
        String::from_utf8(self.take(n)?.to_vec()).ok()
    }
    fn opt_str(&mut self) -> Option<Option<String>> {
        Some(if self.byte()? == 0 {
            None
        } else {
            Some(self.str()?)
        })
    }
    fn strs(&mut self) -> Option<Vec<String>> {
        let n = self.usize()?;
        (0..n).map(|_| self.str()).collect()
    }
    fn bool(&mut self) -> Option<bool> {
        Some(self.byte()? != 0)
    }
    fn pos(&mut self) -> Option<Position> {
        Some(Position {
            line: self.var()? as u32,
            column: self.var()? as u32,
        })
    }
    fn span(&mut self) -> Option<Span> {
        Some(Span {
            start: self.usize()?,
            end: self.usize()?,
            start_pos: self.pos()?,
            end_pos: self.pos()?,
        })
    }
    fn opt_span(&mut self) -> Option<Option<Span>> {
        Some(if self.byte()? == 0 {
            None
        } else {
            Some(self.span()?)
        })
    }
}

fn write_parsed(w: &mut Writer, p: &Parsed) {
    w.var(p.errors.len() as u64);
    for e in &p.errors {
        w.var(e.offset as u64);
        w.str(&e.message);
    }
    w.var(p.tree.roots.len() as u64);
    for r in &p.tree.roots {
        w.var(*r as u64);
    }
    w.var(p.tree.elements.len() as u64);
    for e in &p.tree.elements {
        w.str(&e.kind);
        w.bool(e.is_definition);
        w.bool(e.is_usage);
        w.opt_str(&e.name);
        w.opt_str(&e.short_name);
        w.opt_str(&e.qualified_name);
        match e.owner {
            None => w.out.push(0),
            Some(o) => {
                w.out.push(1);
                w.var(o as u64);
            }
        }
        w.var(e.children.len() as u64);
        for c in &e.children {
            w.var(*c as u64);
        }
        w.span(&e.span);
        w.opt_span(&e.name_span);
        w.strs(&e.types);
        w.strs(&e.specializes);
        w.strs(&e.subsets);
        w.strs(&e.redefines);
        w.strs(&e.references);
        w.opt_str(&e.alias_for);
        w.strs(&e.type_names);
        w.var(e.type_conjugated.len() as u64);
        for b in &e.type_conjugated {
            w.bool(*b);
        }
        w.strs(&e.ends);
        w.opt_str(&e.multiplicity);
        w.out.push(match e.direction {
            None => 0,
            Some(Direction::In) => 1,
            Some(Direction::Out) => 2,
            Some(Direction::Inout) => 3,
        });
        w.bool(e.is_reference);
        w.out.push(match e.visibility {
            None => 0,
            Some(Visibility::Public) => 1,
            Some(Visibility::Private) => 2,
            Some(Visibility::Protected) => 3,
        });
        match &e.import_info {
            None => w.out.push(0),
            Some(i) => {
                w.out.push(1);
                w.str(&i.target);
                w.bool(i.wildcard);
                w.bool(i.recursive);
                w.bool(i.all);
            }
        }
        w.bool(e.name_implicit);
        w.opt_span(&e.body_span);
        w.var(e.expression_refs.len() as u64);
        for r in &e.expression_refs {
            w.str(&r.name);
            w.span(&r.span);
        }
        w.strs(&e.scope_names);
    }
}

fn read_parsed(r: &mut Reader) -> Option<Parsed> {
    let n = r.usize()?;
    let mut errors = Vec::with_capacity(n.min(1 << 16));
    for _ in 0..n {
        errors.push(ParseError {
            offset: r.usize()?,
            message: r.str()?,
        });
    }
    let n = r.usize()?;
    let roots = (0..n).map(|_| r.usize()).collect::<Option<Vec<_>>>()?;
    let n = r.usize()?;
    let mut elements = Vec::with_capacity(n.min(1 << 20));
    for _ in 0..n {
        let mut e = Element {
            kind: r.str()?,
            is_definition: r.bool()?,
            is_usage: r.bool()?,
            name: r.opt_str()?,
            short_name: r.opt_str()?,
            qualified_name: r.opt_str()?,
            ..Default::default()
        };
        e.owner = if r.byte()? == 0 {
            None
        } else {
            Some(r.usize()?)
        };
        let n = r.usize()?;
        e.children = (0..n).map(|_| r.usize()).collect::<Option<_>>()?;
        e.span = r.span()?;
        e.name_span = r.opt_span()?;
        e.types = r.strs()?;
        e.specializes = r.strs()?;
        e.subsets = r.strs()?;
        e.redefines = r.strs()?;
        e.references = r.strs()?;
        e.alias_for = r.opt_str()?;
        e.type_names = r.strs()?;
        let n = r.usize()?;
        e.type_conjugated = (0..n).map(|_| r.bool()).collect::<Option<_>>()?;
        e.ends = r.strs()?;
        e.multiplicity = r.opt_str()?;
        e.direction = match r.byte()? {
            0 => None,
            1 => Some(Direction::In),
            2 => Some(Direction::Out),
            3 => Some(Direction::Inout),
            _ => return None,
        };
        e.is_reference = r.bool()?;
        e.visibility = match r.byte()? {
            0 => None,
            1 => Some(Visibility::Public),
            2 => Some(Visibility::Private),
            3 => Some(Visibility::Protected),
            _ => return None,
        };
        e.import_info = if r.byte()? == 0 {
            None
        } else {
            Some(ImportInfo {
                target: r.str()?,
                wildcard: r.bool()?,
                recursive: r.bool()?,
                all: r.bool()?,
            })
        };
        e.name_implicit = r.bool()?;
        e.body_span = r.opt_span()?;
        let n = r.usize()?;
        e.expression_refs = (0..n)
            .map(|_| {
                Some(ExpressionRef {
                    name: r.str()?,
                    span: r.span()?,
                })
            })
            .collect::<Option<_>>()?;
        e.scope_names = r.strs()?;
        elements.push(e);
    }
    Some(Parsed {
        tree: ElementTree { elements, roots },
        errors,
    })
}
