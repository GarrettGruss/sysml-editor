//! The embedded standard-library snapshot (design D130): the KerML, SysML and domain libraries
//! parsed at build time by `build.rs` and decoded here, so the library text is never parsed at
//! start.

use crate::model::ElementTree;
use crate::snapshot_codec::{checksum, decode};
use crate::workspace::{index_tree, Eid};
use std::collections::{HashMap, HashSet};
use std::sync::{Arc, OnceLock};

/// URI scheme of library documents.
pub const LIBRARY_URI_SCHEME: &str = "sysml-library";

static SNAPSHOT: &[u8] = include_bytes!(concat!(env!("OUT_DIR"), "/libraries.bin"));

/// One library document.
#[derive(Debug, Clone)]
pub struct LibraryDocument {
    /// `sysml-library:///<path relative to the library root>`.
    pub uri: String,
    pub tree: ElementTree,
}

/// The decoded library with its name indexes.
#[derive(Debug, Clone)]
pub struct Library {
    /// Library version: the release plus a hash of the library sources, or `empty`.
    pub version: String,
    /// Checksum of the snapshot payload.
    pub checksum: u64,
    pub docs: Vec<LibraryDocument>,
    pub(crate) roots: HashMap<String, Vec<Eid>>,
    pub(crate) by_qn: HashMap<String, Vec<Eid>>,
    names: OnceLock<HashSet<String>>,
}

impl Library {
    /// Every name and short name declared in the library.
    pub fn declared_names(&self) -> &HashSet<String> {
        self.names.get_or_init(|| {
            let mut names = HashSet::new();
            for d in &self.docs {
                for e in &d.tree.elements {
                    if let Some(n) = &e.name {
                        names.insert(n.clone());
                    }
                    if let Some(n) = &e.short_name {
                        names.insert(n.clone());
                    }
                }
            }
            names
        })
    }

    /// Decode the embedded snapshot. Fast enough to call at start (see the `load_time` test).
    pub fn load_embedded() -> Result<Library, String> {
        Library::decode(SNAPSHOT)
    }

    /// Decode a snapshot produced by `build.rs`.
    pub fn decode(bytes: &[u8]) -> Result<Library, String> {
        let (version, docs) = decode(bytes)?;
        let mut lib = Library {
            version,
            checksum: checksum(bytes),
            docs: Vec::with_capacity(docs.len()),
            roots: HashMap::new(),
            by_qn: HashMap::new(),
            names: OnceLock::new(),
        };
        for (i, d) in docs.into_iter().enumerate() {
            index_tree(i as u32, &d.tree, &mut lib.roots, &mut lib.by_qn);
            lib.docs.push(LibraryDocument {
                uri: format!("{LIBRARY_URI_SCHEME}:///{}", d.path),
                tree: d.tree,
            });
        }
        Ok(lib)
    }

    /// A library with no documents.
    pub fn empty() -> Library {
        Library {
            version: "empty".to_string(),
            checksum: 0,
            docs: Vec::new(),
            roots: HashMap::new(),
            by_qn: HashMap::new(),
            names: OnceLock::new(),
        }
    }

    /// The embedded library, decoded once per process. An undecodable snapshot (a build bug)
    /// yields an empty library.
    pub fn embedded() -> Arc<Library> {
        static LIB: OnceLock<Arc<Library>> = OnceLock::new();
        LIB.get_or_init(|| {
            Arc::new(Library::load_embedded().unwrap_or_else(|e| {
                eprintln!(
                    "warning: embedded library snapshot is unusable ({e}); using an empty library"
                );
                Library::empty()
            }))
        })
        .clone()
    }

    /// True when the snapshot holds no documents (the library sources were missing at build time).
    pub fn is_empty(&self) -> bool {
        self.docs.is_empty()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn embedded_snapshot_decodes() {
        let lib = Library::load_embedded().expect("snapshot decodes");
        if lib.is_empty() {
            return;
        }
        assert!(lib.version.starts_with("sysml-v2-release+"));
        assert!(!lib
            .roots
            .get("ScalarValues")
            .unwrap_or(&Vec::new())
            .is_empty());
    }

    /// Guard against a build with a missing library: unless it was explicitly allowed, the snapshot holds the
    /// library documents and resolves `ScalarValues::Real`.
    #[test]
    fn embedded_snapshot_has_the_library() {
        if std::env::var("SYSML_ALLOW_EMPTY_LIBRARY").is_ok_and(|v| v == "1") {
            return;
        }
        let lib = Library::load_embedded().expect("snapshot decodes");
        assert!(
            lib.docs.len() > 50,
            "only {} library documents",
            lib.docs.len()
        );
        let ws = crate::workspace::Workspace::with_embedded_library();
        assert!(!ws.with_qualified_name("ScalarValues::Real").is_empty());
    }

    #[test]
    fn corrupt_snapshot_is_rejected() {
        let mut bytes = SNAPSHOT.to_vec();
        if let Some(b) = bytes.last_mut() {
            *b ^= 0xff;
        }
        if SNAPSHOT.len() > 40 {
            assert!(Library::decode(&bytes).is_err());
        }
    }

    /// The budget of design D130 is 50 ms in release mode; debug builds are unoptimized, so
    /// only check there that decoding finishes.
    #[test]
    fn load_time() {
        let start = std::time::Instant::now();
        let lib = Library::load_embedded().unwrap();
        let ms = start.elapsed().as_secs_f64() * 1000.0;
        println!(
            "library snapshot: {} documents, loaded in {ms:.1} ms",
            lib.docs.len()
        );
        if !cfg!(debug_assertions) && !lib.is_empty() {
            assert!(ms < 50.0, "snapshot load took {ms:.1} ms");
        }
    }
}
