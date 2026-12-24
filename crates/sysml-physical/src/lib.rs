//! Physical model support: the `CodeRef` metadata library, the `[physical]` config, source
//! extraction (tree-sitter), SysML rendering and stable IDs. No LSP or VS Code types.

pub mod alloc;
pub mod allocate;
pub mod check;
pub mod config;
pub mod extract;
pub use sysml_core::glob;
pub mod ids;
pub mod init;
pub mod library;
pub mod model;
pub mod run;
pub mod tools;

pub use alloc::{parse_allocations, write_allocations, Allocation, AllocationFile};
pub use check::{applies, check, Finding};
pub use config::{
    parse_physical, Depth, PhysicalConfig, PhysicalParse, CODE_PHYSICAL_NO_LANGUAGE,
    CODE_PHYSICAL_VALUE,
};
pub use extract::{extractor_for, Extractor, FileFacts, Symbol};
pub use ids::{assign_ids, Change, IdAssignment, Removed, Reused};
pub use library::{library_file, LIBRARY_FILE_NAME, LIBRARY_PACKAGE};
pub use model::{extract, extract_files, PhysicalModel};
