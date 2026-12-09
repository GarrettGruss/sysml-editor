//! SysML v2 core: parser, model index and edit planner. Must not depend on LSP or VS Code types.

pub mod assist;
pub mod cst;
pub mod lexer;
pub mod model;
pub mod nav;
pub mod parser;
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

#[cfg(test)]
mod tests {
    #[test]
    fn has_name() {
        assert_eq!(super::name(), "sysml-core");
    }
}
