//! Files of a project's manifest dependencies (bundled `dodaf`, `nasa-se`, path and library
//! projects), so name resolution, queries and the DoDAF checks see them like workspace files.

use crate::edit::SourceFile;
use crate::manifest::Manifest;
use crate::project::collect_project_files;
use crate::resolver::{resolve_dependencies, PackageSource};
use std::path::{Path, PathBuf};

const DODAF: &str = include_str!("../../../resources/dodaf/DoDAF.sysml");
const NASA_SE: &str = include_str!("../../../resources/nasa-se/NasaSE.sysml");

/// URI scheme of bundled dependency files (no folder on disk in the headless case).
pub const BUNDLED_URI_PREFIX: &str = "sysml-dependency:///";

/// The text files of the bundled project `name`: (file name, text).
pub fn bundled_files(name: &str) -> Vec<(&'static str, &'static str)> {
    match name {
        "dodaf" => vec![("DoDAF.sysml", DODAF)],
        "nasa-se" => vec![("NasaSE.sysml", NASA_SE)],
        _ => Vec::new(),
    }
}

/// The source files of every resolved dependency of the project at `root`. Files already inside
/// `root` are left out (they are workspace files). Unresolved dependencies add nothing.
pub fn dependency_sources(root: &Path, manifest: &Manifest, lib: &[PathBuf]) -> Vec<SourceFile> {
    let res = resolve_dependencies(root, manifest, lib);
    let canon_root = std::fs::canonicalize(root).unwrap_or_else(|_| root.to_path_buf());
    let mut out = Vec::new();
    for pkg in &res.packages {
        match (&pkg.source, &pkg.root) {
            (PackageSource::Bundled, _) | (_, None) => {
                for (file, text) in bundled_files(&pkg.name) {
                    out.push(SourceFile {
                        uri: format!("{BUNDLED_URI_PREFIX}{}/{file}", pkg.name),
                        file: format!("{}/{file}", pkg.name),
                        text: text.to_string(),
                    });
                }
            }
            (_, Some(dir)) => {
                let canon = std::fs::canonicalize(dir).unwrap_or_else(|_| dir.clone());
                if canon.starts_with(&canon_root) {
                    continue;
                }
                let scope = pkg.manifest.as_ref().map(|m| m.scope.clone());
                let scope = scope.unwrap_or_default();
                for f in collect_project_files(dir, &scope, &[]) {
                    let Ok(text) = std::fs::read_to_string(&f) else {
                        continue;
                    };
                    let rel = f
                        .strip_prefix(dir)
                        .unwrap_or(&f)
                        .to_string_lossy()
                        .replace('\\', "/");
                    out.push(SourceFile {
                        uri: format!("file://{}", f.to_string_lossy().replace('\\', "/")),
                        file: format!("{}/{rel}", pkg.name),
                        text,
                    });
                }
            }
        }
    }
    out
}
