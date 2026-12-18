//! Bundled metadata library (`CodeRef`, `Infrastructure`), embedded like other bundled resources.

const PHYSICAL: &str = include_str!("../resources/Physical.sysml");

pub const LIBRARY_FILE_NAME: &str = "Physical.sysml";
pub const LIBRARY_PACKAGE: &str = "Physical";

/// The library as (file name, text).
pub fn library_file() -> (&'static str, &'static str) {
    (LIBRARY_FILE_NAME, PHYSICAL)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn defines_code_ref_and_infrastructure() {
        let (_, text) = library_file();
        assert!(text.contains("library package Physical"));
        assert!(text.contains("metadata def CodeRef"));
        for a in ["path", "symbol", "'language'"] {
            assert!(text.contains(&format!("attribute {a} ")), "{a}");
        }
        assert!(text.contains("metadata def Infrastructure"));
    }
}
