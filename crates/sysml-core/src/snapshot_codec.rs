//! Binary encoding of the library element trees (design D130). Shared by `build.rs`, which
//! writes the snapshot, and the crate, which loads it. No dependencies: varints, a string
//! table, and an FNV-1a checksum over the payload.
//!
//! Layout: `SYSLIB01`, checksum (u64 LE), version string (u32 length + bytes), then the payload:
//! string table, then documents. Expression references and scope names are not stored: they
//! only matter for documents being validated, and the library is never validated.

use crate::model::{Direction, Element, ElementTree, ImportInfo, Position, Span, Visibility};
use std::collections::HashMap;

pub const MAGIC: &[u8; 8] = b"SYSLIB01";

/// One library document: its path relative to the library root and its element tree.
pub struct LibraryDoc {
    pub path: String,
    pub tree: ElementTree,
}

/// FNV-1a, 64 bit.
pub fn checksum(bytes: &[u8]) -> u64 {
    let mut h: u64 = 0xcbf29ce484222325;
    for b in bytes {
        h ^= u64::from(*b);
        h = h.wrapping_mul(0x100000001b3);
    }
    h
}

#[derive(Default)]
struct Writer {
    out: Vec<u8>,
    strings: HashMap<String, u64>,
    table: Vec<String>,
}

impl Writer {
    fn var(&mut self, mut v: u64) {
        while v >= 0x80 {
            self.out.push((v as u8 & 0x7f) | 0x80);
            v >>= 7;
        }
        self.out.push(v as u8);
    }
    fn str(&mut self, s: &str) {
        let next = self.table.len() as u64;
        let idx = *self.strings.entry(s.to_string()).or_insert_with(|| {
            self.table.push(s.to_string());
            next
        });
        self.var(idx);
    }
    fn opt_str(&mut self, s: &Option<String>) {
        match s {
            None => self.var(0),
            Some(s) => {
                let next = self.table.len() as u64;
                let idx = *self.strings.entry(s.clone()).or_insert_with(|| {
                    self.table.push(s.clone());
                    next
                });
                self.var(idx + 1);
            }
        }
    }
    fn strs(&mut self, v: &[String]) {
        self.var(v.len() as u64);
        for s in v {
            self.str(s);
        }
    }
    fn span(&mut self, s: &Span) {
        for v in [
            s.start as u64,
            s.end as u64,
            u64::from(s.start_pos.line),
            u64::from(s.start_pos.column),
            u64::from(s.end_pos.line),
            u64::from(s.end_pos.column),
        ] {
            self.var(v);
        }
    }
    fn opt_span(&mut self, s: &Option<Span>) {
        match s {
            None => self.var(0),
            Some(s) => {
                self.var(1);
                self.span(s);
            }
        }
    }
}

/// Encode `docs` with the library `version`.
pub fn encode(version: &str, docs: &[LibraryDoc]) -> Vec<u8> {
    let mut w = Writer::default();
    w.var(docs.len() as u64);
    for d in docs {
        w.str(&d.path);
        w.var(d.tree.elements.len() as u64);
        w.var(d.tree.roots.len() as u64);
        for r in &d.tree.roots {
            w.var(*r as u64);
        }
        for e in &d.tree.elements {
            w.str(&e.kind);
            let flags = u8::from(e.is_definition)
                | u8::from(e.is_usage) << 1
                | u8::from(e.is_reference) << 2
                | u8::from(e.name_implicit) << 3;
            w.var(u64::from(flags));
            w.opt_str(&e.name);
            w.opt_str(&e.short_name);
            w.opt_str(&e.qualified_name);
            w.var(e.owner.map_or(0, |o| o as u64 + 1));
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
            w.strs(&e.ends);
            w.opt_str(&e.multiplicity);
            w.var(match e.direction {
                None => 0,
                Some(Direction::In) => 1,
                Some(Direction::Out) => 2,
                Some(Direction::Inout) => 3,
            });
            w.var(match e.visibility {
                None => 0,
                Some(Visibility::Public) => 1,
                Some(Visibility::Private) => 2,
                Some(Visibility::Protected) => 3,
            });
            match &e.import_info {
                None => w.var(0),
                Some(i) => {
                    w.var(
                        1 + u64::from(i.wildcard)
                            + 2 * u64::from(i.recursive)
                            + 4 * u64::from(i.all),
                    );
                    w.str(&i.target);
                }
            }
            w.opt_span(&e.body_span);
        }
    }
    let docs_bytes = std::mem::take(&mut w.out);
    let table = std::mem::take(&mut w.table);
    w.var(table.len() as u64);
    for s in &table {
        w.var(s.len() as u64);
        w.out.extend_from_slice(s.as_bytes());
    }
    w.out.extend_from_slice(&docs_bytes);
    let payload = w.out;
    let mut out = Vec::with_capacity(payload.len() + 32);
    out.extend_from_slice(MAGIC);
    out.extend_from_slice(&checksum(&payload).to_le_bytes());
    out.extend_from_slice(&(version.len() as u32).to_le_bytes());
    out.extend_from_slice(version.as_bytes());
    out.extend_from_slice(&payload);
    out
}

struct Reader<'a> {
    b: &'a [u8],
    pos: usize,
    strings: Vec<&'a str>,
}

type R<T> = Result<T, String>;

impl<'a> Reader<'a> {
    fn var(&mut self) -> R<u64> {
        let mut v = 0u64;
        let mut shift = 0;
        loop {
            let byte = *self.b.get(self.pos).ok_or("truncated snapshot")?;
            self.pos += 1;
            v |= u64::from(byte & 0x7f) << shift;
            if byte < 0x80 {
                return Ok(v);
            }
            shift += 7;
            if shift > 63 {
                return Err("bad varint".into());
            }
        }
    }
    fn usize(&mut self) -> R<usize> {
        Ok(self.var()? as usize)
    }
    fn str(&mut self) -> R<String> {
        let i = self.usize()?;
        self.strings
            .get(i)
            .map(|s| (*s).to_string())
            .ok_or_else(|| "bad string index".to_string())
    }
    fn opt_str(&mut self) -> R<Option<String>> {
        let i = self.usize()?;
        if i == 0 {
            return Ok(None);
        }
        self.strings
            .get(i - 1)
            .map(|s| Some((*s).to_string()))
            .ok_or_else(|| "bad string index".to_string())
    }
    fn strs(&mut self) -> R<Vec<String>> {
        let n = self.usize()?;
        (0..n).map(|_| self.str()).collect()
    }
    fn span(&mut self) -> R<Span> {
        Ok(Span {
            start: self.usize()?,
            end: self.usize()?,
            start_pos: Position {
                line: self.var()? as u32,
                column: self.var()? as u32,
            },
            end_pos: Position {
                line: self.var()? as u32,
                column: self.var()? as u32,
            },
        })
    }
    fn opt_span(&mut self) -> R<Option<Span>> {
        if self.var()? == 0 {
            Ok(None)
        } else {
            self.span().map(Some)
        }
    }
}

/// Decode a snapshot into its library version and documents. Fails on a bad magic number, a
/// checksum mismatch or a truncated payload.
pub fn decode(bytes: &[u8]) -> Result<(String, Vec<LibraryDoc>), String> {
    if bytes.len() < 20 || &bytes[..8] != MAGIC {
        return Err("not a library snapshot".into());
    }
    let sum = u64::from_le_bytes(bytes[8..16].try_into().unwrap());
    let vlen = u32::from_le_bytes(bytes[16..20].try_into().unwrap()) as usize;
    let vend = 20 + vlen;
    let version = std::str::from_utf8(bytes.get(20..vend).ok_or("truncated snapshot")?)
        .map_err(|e| e.to_string())?
        .to_string();
    let payload = &bytes[vend..];
    if checksum(payload) != sum {
        return Err("snapshot checksum mismatch".into());
    }
    let mut r = Reader {
        b: payload,
        pos: 0,
        strings: Vec::new(),
    };
    let n = r.usize()?;
    for _ in 0..n {
        let len = r.usize()?;
        let s = payload
            .get(r.pos..r.pos.checked_add(len).ok_or("bad length")?)
            .ok_or("truncated snapshot")?;
        r.strings
            .push(std::str::from_utf8(s).map_err(|e| e.to_string())?);
        r.pos += len;
    }
    let ndocs = r.usize()?;
    let mut docs = Vec::with_capacity(ndocs.min(payload.len() - r.pos));
    for _ in 0..ndocs {
        let path = r.str()?;
        let nel = r.usize()?;
        let nroots = r.usize()?;
        let mut roots = Vec::with_capacity(nroots.min(payload.len() - r.pos));
        for _ in 0..nroots {
            let x = r.usize()?;
            if x >= nel {
                return Err("root index out of range".into());
            }
            roots.push(x);
        }
        let mut elements = Vec::with_capacity(nel.min(payload.len() - r.pos));
        for _ in 0..nel {
            let mut e = Element {
                kind: r.str()?,
                ..Element::default()
            };
            let flags = r.var()?;
            e.is_definition = flags & 1 != 0;
            e.is_usage = flags & 2 != 0;
            e.is_reference = flags & 4 != 0;
            e.name_implicit = flags & 8 != 0;
            e.name = r.opt_str()?;
            e.short_name = r.opt_str()?;
            e.qualified_name = r.opt_str()?;
            e.owner = match r.usize()? {
                0 => None,
                o if o <= nel => Some(o - 1),
                _ => return Err("owner index out of range".into()),
            };
            let nc = r.usize()?;
            e.children = (0..nc).map(|_| r.usize()).collect::<R<Vec<_>>>()?;
            if e.children.iter().any(|c| *c >= nel) {
                return Err("child index out of range".into());
            }
            e.span = r.span()?;
            e.name_span = r.opt_span()?;
            e.types = r.strs()?;
            e.specializes = r.strs()?;
            e.subsets = r.strs()?;
            e.redefines = r.strs()?;
            e.references = r.strs()?;
            e.alias_for = r.opt_str()?;
            e.ends = r.strs()?;
            e.multiplicity = r.opt_str()?;
            e.direction = match r.var()? {
                1 => Some(Direction::In),
                2 => Some(Direction::Out),
                3 => Some(Direction::Inout),
                _ => None,
            };
            e.visibility = match r.var()? {
                1 => Some(Visibility::Public),
                2 => Some(Visibility::Private),
                3 => Some(Visibility::Protected),
                _ => None,
            };
            let imp = r.var()?;
            if imp != 0 {
                let f = imp - 1;
                e.import_info = Some(ImportInfo {
                    wildcard: f & 1 != 0,
                    recursive: f & 2 != 0,
                    all: f & 4 != 0,
                    target: r.str()?,
                });
            }
            e.body_span = r.opt_span()?;
            for t in &e.types {
                let conj = t.starts_with('~');
                e.type_conjugated.push(conj);
                e.type_names.push(if conj {
                    t[1..].trim().to_string()
                } else {
                    t.clone()
                });
            }
            elements.push(e);
        }
        docs.push(LibraryDoc {
            path,
            tree: ElementTree { elements, roots },
        });
    }
    Ok((version, docs))
}
