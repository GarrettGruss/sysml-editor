//! SysML v2 core: parser, model index and edit planner. Must not depend on LSP or VS Code types.

pub mod assist;
pub mod cache;
pub mod cst;
pub mod engine;
pub mod lexer;
pub mod model;
pub mod nav;
pub mod parser;
pub mod pipeline;
pub mod resolve;
pub mod snapshot;
pub mod snapshot_codec;
pub mod syntax_kind;
pub mod validate;
pub mod workspace;

/// Crate name, used by the skeleton test.
pub fn name() -> &'static str {
    "sysml-core"
}

/// Position in a text, 0-based.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Position {
    pub line: u32,
    pub character: u32,
}

/// Diagnostic severity.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Severity {
    Error,
    Warning,
    Information,
    Hint,
}

/// One diagnostic of a parsed text (the file is added by the caller).
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Diagnostic {
    pub start: Position,
    pub end: Position,
    pub severity: Severity,
    pub code: String,
    pub message: String,
}

/// Result of parsing one text.
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct ParseResult {
    pub elements: usize,
    pub diagnostics: Vec<Diagnostic>,
}

/// PLACEHOLDER: the real parser replaces this single function. Returns no elements and no diagnostics.
pub fn parse_stub(_text: &str) -> ParseResult {
    ParseResult::default()
}

/// PLACEHOLDER: the real formatter replaces this function. Returns the input unchanged.
pub fn format_stub(text: &str) -> String {
    text.to_string()
}

#[cfg(test)]
mod tests {
    #[test]
    fn has_name() {
        assert_eq!(super::name(), "sysml-core");
    }

    #[test]
    fn stubs_are_neutral() {
        assert!(super::parse_stub("part a;").diagnostics.is_empty());
        assert_eq!(super::format_stub("x"), "x");
    }
}
