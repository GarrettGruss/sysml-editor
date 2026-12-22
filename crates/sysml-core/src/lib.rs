//! SysML v2 core: parser, model index and edit planner. Must not depend on LSP or VS Code types.

pub mod alloc_record;
pub mod apply;
pub mod assist;
pub mod cache;
pub mod check;
pub mod cst;
pub mod dependencies;
pub mod diagram;
pub mod diagram_list;
pub mod edit;
pub mod engine;
pub mod format;
pub mod glob;
pub mod ids;
pub mod inlay;
pub mod kpar;
pub mod lexer;
pub mod lock;
pub mod manifest;
pub mod model;
pub mod model_api;
pub mod nav;
pub mod parser;
pub mod pipeline;
pub mod project;
pub mod resolve;
pub mod resolver;
pub mod snapshot;
pub mod snapshot_codec;
pub mod syntax_kind;
pub mod tools;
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
    fn format_stub_is_neutral() {
        assert_eq!(super::format_stub("x"), "x");
    }
}
