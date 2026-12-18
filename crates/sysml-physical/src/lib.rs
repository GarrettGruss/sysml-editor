//! Physical model support: the `CodeRef` metadata library and the `[physical]` config.
//! No LSP or VS Code types.

pub mod config;
pub mod library;

pub use config::{parse_physical, Depth, PhysicalConfig, PhysicalParse, CODE_PHYSICAL_VALUE};
pub use library::{library_file, LIBRARY_FILE_NAME, LIBRARY_PACKAGE};
