//! Stable element IDs (design D126, OQ2 option A).
//!
//! * [`mint_id`]: `e_` plus 12 lowercase Crockford base32 characters (60 random bits).
//! * [`library_id`]: deterministic `lib_` IDs for library elements (never stored in the sidecar).
//! * [`sidecar`]: the committed `.sysml/ids.json` file (one element per line, in the order of the text).
//! * [`reconcile`]: keeps IDs across edits by matching new elements to the previous sidecar.

pub mod ignore;
pub mod live;
pub mod migrate;
pub mod reconcile;
pub mod sidecar;

pub use live::{reconcile_broken, IdTable, Input};
pub use migrate::{complete, Names};
pub use reconcile::{reconcile, Ambiguity, FileInput, Reconciled};
pub use sidecar::{Entry, Place, Sidecar, Tombstone};

/// Lowercase Crockford base32 alphabet (no `i`, `l`, `o`, `u`); matches `^(e|lib)_[0-9a-hjkmnp-tv-z]{12}$`.
const ALPHABET: &[u8; 32] = b"0123456789abcdefghjkmnpqrstvwxyz";
const MASK60: u64 = (1u64 << 60) - 1;

pub(crate) fn encode60(v: u64) -> String {
    let v = v & MASK60;
    (0..12)
        .rev()
        .map(|i| ALPHABET[((v >> (i * 5)) & 31) as usize] as char)
        .collect()
}

/// Mint a new element ID from 60 random bits. Every ID creation goes through this one function.
pub fn mint_id() -> Result<String, String> {
    let mut b = [0u8; 8];
    getrandom::fill(&mut b).map_err(|e| format!("random source unavailable: {e}"))?;
    Ok(format!("e_{}", encode60(u64::from_le_bytes(b))))
}

/// Deterministic ID of a library element: `lib_` plus a hash of library version and qualified name.
pub fn library_id(library_version: &str, qualified_name: &str) -> String {
    let h = hash64(
        &[library_version.as_bytes(), &[0], qualified_name.as_bytes()],
        0xcbf2_9ce4_8422_2325,
    );
    format!("lib_{}", encode60(h))
}

/// True when `s` matches the ElementId pattern of `architecture/logical/requirements/cli/cli.schema.json`.
pub fn is_valid_id(s: &str) -> bool {
    let body = match s.strip_prefix("e_").or_else(|| s.strip_prefix("lib_")) {
        Some(b) => b,
        None => return false,
    };
    body.len() == 12 && body.bytes().all(|c| ALPHABET.contains(&c))
}

/// FNV-1a 64 over the parts, with an avalanche finalizer.
pub(crate) fn hash64(parts: &[&[u8]], seed: u64) -> u64 {
    let mut h = seed;
    for p in parts {
        for &b in *p {
            h ^= b as u64;
            h = h.wrapping_mul(0x0000_0100_0000_01b3);
        }
    }
    h ^= h >> 33;
    h = h.wrapping_mul(0xff51_afd7_ed55_8ccd);
    h ^= h >> 33;
    h
}

#[cfg(test)]
mod tests;
