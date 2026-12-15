//! Dependency resolver (design D153, D156): path, library folders, then bundled projects; one
//! version per name; cycles. Diagnostics are reported on the key in the root project's manifest
//! that leads to the problem.

use crate::manifest::{
    bundled_projects, check_dependency_name, parse_manifest, Dependency, Manifest, Range,
    MANIFEST_FILE,
};
use crate::{Diagnostic, Severity};
use semver::Version;
use std::collections::HashMap;
use std::path::{Path, PathBuf};

pub const CODE_DEPENDENCY_UNRESOLVED: &str = "dependency-unresolved";
pub const CODE_DEPENDENCY_VERSION: &str = "dependency-version";
pub const CODE_DEPENDENCY_CONFLICT: &str = "dependency-conflict";
pub const CODE_DEPENDENCY_CYCLE: &str = "dependency-cycle";

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum PackageSource {
    Path,
    Library,
    Bundled,
}

/// A resolved package of the dependency graph.
#[derive(Debug, Clone)]
pub struct ResolvedPackage {
    pub name: String,
    pub version: String,
    pub source: PackageSource,
    /// Folder of the package; `None` for bundled projects (their text ships with the extension).
    pub root: Option<PathBuf>,
    pub manifest: Option<Manifest>,
    /// Names of the projects that depend on it.
    pub requested_by: Vec<String>,
}

#[derive(Debug, Clone, Default)]
pub struct Resolution {
    /// In discovery order; the project itself is not listed.
    pub packages: Vec<ResolvedPackage>,
    pub diagnostics: Vec<Diagnostic>,
}

struct Found {
    name: String,
    version: Version,
    source: PackageSource,
    root: Option<PathBuf>,
    manifest: Option<Manifest>,
}

enum Lookup {
    Found(Box<Found>),
    /// A project of that name exists but no version satisfies the range.
    NoVersion(Vec<String>),
    Missing(String),
}

struct Ctx<'a> {
    library_paths: &'a [PathBuf],
    out: Resolution,
    by_name: HashMap<String, usize>,
    /// Requested ranges per name, with the requester, for conflict messages.
    requests: HashMap<String, Vec<(String, String)>>,
    stack: Vec<String>,
}

/// Resolve the dependencies of the project `root` / `manifest` against `library_paths`.
pub fn resolve_dependencies(
    root: &Path,
    manifest: &Manifest,
    library_paths: &[PathBuf],
) -> Resolution {
    let mut cx = Ctx {
        library_paths,
        out: Resolution::default(),
        by_name: HashMap::new(),
        requests: HashMap::new(),
        stack: vec![manifest.project.name.clone()],
    };
    for dep in &manifest.dependencies {
        cx.resolve(dep, root, &manifest.project.name, dep.key_range);
    }
    cx.out
}

fn diag(range: Range, code: &str, message: String) -> Diagnostic {
    Diagnostic {
        start: range.start,
        end: range.end,
        severity: Severity::Error,
        code: code.to_string(),
        message,
    }
}

/// Remove `.` and `..` components lexically, so a dependency folder has one spelling.
fn normalize(p: &Path) -> PathBuf {
    use std::path::Component;
    let mut out = PathBuf::new();
    for c in p.components() {
        match c {
            Component::CurDir => {}
            Component::ParentDir => {
                if !out.pop() {
                    out.push("..");
                }
            }
            c => out.push(c.as_os_str()),
        }
    }
    out
}

fn range_text(dep: &Dependency) -> String {
    dep.version_text.clone().unwrap_or_else(|| "*".to_string())
}

impl Ctx<'_> {
    fn error(&mut self, at: Range, code: &str, msg: String) {
        self.out.diagnostics.push(diag(at, code, msg));
    }

    fn lookup(&self, dep: &Dependency, from_dir: &Path) -> Lookup {
        if let Some(rel) = &dep.path {
            let dir = normalize(&from_dir.join(rel));
            let Ok(text) = std::fs::read_to_string(dir.join(MANIFEST_FILE)) else {
                return Lookup::Missing(format!(
                    "dependency `{}`: no {MANIFEST_FILE} in `{rel}`",
                    dep.name
                ));
            };
            let Some(m) = parse_manifest(&text).manifest else {
                return Lookup::Missing(format!(
                    "dependency `{}`: {MANIFEST_FILE} in `{rel}` is not valid",
                    dep.name
                ));
            };
            let Ok(v) = Version::parse(&m.project.version) else {
                return Lookup::Missing(format!(
                    "dependency `{}`: version `{}` is not semver",
                    dep.name, m.project.version
                ));
            };
            return Lookup::Found(Box::new(Found {
                name: m.project.name.clone(),
                version: v,
                source: PackageSource::Path,
                root: Some(dir),
                manifest: Some(m),
            }));
        }
        let mut seen: Vec<Version> = Vec::new();
        let mut best: Option<Found> = None;
        let mut consider = |f: Found, req: Option<&semver::VersionReq>| {
            seen.push(f.version.clone());
            if req.is_none_or(|r| r.matches(&f.version))
                && best.as_ref().is_none_or(|b| f.version > b.version)
            {
                best = Some(f);
            }
        };
        for lib in self.library_paths {
            let Ok(rd) = std::fs::read_dir(lib) else {
                continue;
            };
            let mut dirs: Vec<PathBuf> = rd.flatten().map(|e| e.path()).collect();
            dirs.sort();
            for d in dirs {
                let Ok(text) = std::fs::read_to_string(d.join(MANIFEST_FILE)) else {
                    continue;
                };
                let Some(m) = parse_manifest(&text).manifest else {
                    continue;
                };
                if m.project.name != dep.name {
                    continue;
                }
                if let Ok(v) = Version::parse(&m.project.version) {
                    consider(
                        Found {
                            name: m.project.name.clone(),
                            version: v,
                            source: PackageSource::Library,
                            root: Some(d),
                            manifest: Some(m),
                        },
                        dep.version.as_ref(),
                    );
                }
            }
        }
        if let Some(b) = best {
            return Lookup::Found(Box::new(b));
        }
        if seen.is_empty() {
            if let Some(b) = bundled_projects().find(|b| b.name == dep.name) {
                if let Ok(v) = Version::parse(b.version) {
                    if dep.version.as_ref().is_none_or(|r| r.matches(&v)) {
                        return Lookup::Found(Box::new(Found {
                            name: b.name.to_string(),
                            version: v,
                            source: PackageSource::Bundled,
                            root: None,
                            manifest: None,
                        }));
                    }
                    seen.push(v);
                }
            }
        }
        if seen.is_empty() {
            Lookup::Missing(format!(
                "dependency `{}` not found in the library folders or the bundled projects",
                dep.name
            ))
        } else {
            seen.sort();
            Lookup::NoVersion(seen.iter().map(Version::to_string).collect())
        }
    }

    fn resolve(&mut self, dep: &Dependency, from_dir: &Path, from: &str, top: Range) {
        let found = match self.lookup(dep, from_dir) {
            Lookup::Found(f) => *f,
            Lookup::Missing(msg) => {
                return self.error(top, CODE_DEPENDENCY_UNRESOLVED, msg);
            }
            Lookup::NoVersion(have) => {
                return self.error(
                    top,
                    CODE_DEPENDENCY_VERSION,
                    format!(
                        "no version of `{}` satisfies `{}` (found {})",
                        dep.name,
                        range_text(dep),
                        have.join(", ")
                    ),
                );
            }
        };
        // Name check on the key (D153); transitive ones are reported on the root key.
        let mut keyed = dep.clone();
        keyed.key_range = top;
        if let Some(d) = check_dependency_name(&keyed, &found.name) {
            self.out.diagnostics.push(d);
            return;
        }
        if dep.path.is_some() {
            if let Some(req) = &dep.version {
                if !req.matches(&found.version) {
                    return self.error(
                        top,
                        CODE_DEPENDENCY_VERSION,
                        format!(
                            "`{}` is version {}, which does not satisfy `{}`",
                            dep.name,
                            found.version,
                            range_text(dep)
                        ),
                    );
                }
            }
        }
        if self.stack.contains(&found.name) {
            return self.error(
                top,
                CODE_DEPENDENCY_CYCLE,
                format!(
                    "dependency cycle: {} -> {}",
                    self.stack.join(" -> "),
                    found.name
                ),
            );
        }
        self.requests
            .entry(found.name.clone())
            .or_default()
            .push((from.to_string(), range_text(dep)));
        if let Some(&i) = self.by_name.get(&found.name) {
            let have = self.out.packages[i].version.clone();
            let ok = have == found.version.to_string()
                || dep
                    .version
                    .as_ref()
                    .is_none_or(|r| Version::parse(&have).is_ok_and(|v| r.matches(&v)));
            if ok {
                let p = &mut self.out.packages[i];
                if !p.requested_by.iter().any(|r| r == from) {
                    p.requested_by.push(from.to_string());
                }
            } else {
                let who: Vec<String> = self.requests[&found.name]
                    .iter()
                    .map(|(r, v)| format!("`{r}` requires `{v}`"))
                    .collect();
                self.error(
                    top,
                    CODE_DEPENDENCY_CONFLICT,
                    format!(
                        "`{}` has no version satisfying all requests: {}",
                        found.name,
                        who.join(", ")
                    ),
                );
            }
            return;
        }
        let name = found.name.clone();
        let pkg = ResolvedPackage {
            name: name.clone(),
            version: found.version.to_string(),
            source: found.source,
            root: found.root.clone(),
            manifest: found.manifest.clone(),
            requested_by: vec![from.to_string()],
        };
        self.by_name.insert(name.clone(), self.out.packages.len());
        self.out.packages.push(pkg);
        if let (Some(m), Some(dir)) = (&found.manifest, &found.root) {
            self.stack.push(name.clone());
            for d in &m.dependencies {
                self.resolve(d, dir, &name, top);
            }
            self.stack.pop();
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::manifest::parse_manifest;
    use std::fs;

    fn tmp(name: &str) -> PathBuf {
        let d = std::env::temp_dir().join(format!("sysml-resolver-{name}-{}", std::process::id()));
        let _ = fs::remove_dir_all(&d);
        fs::create_dir_all(&d).unwrap();
        d
    }

    fn write(dir: &Path, name: &str, version: &str, deps: &str) {
        fs::create_dir_all(dir).unwrap();
        fs::write(
            dir.join(MANIFEST_FILE),
            format!(
                "[project]\nname = \"{name}\"\nversion = \"{version}\"\n[dependencies]\n{deps}"
            ),
        )
        .unwrap();
    }

    fn run(root: &Path, libs: &[PathBuf]) -> Resolution {
        let text = fs::read_to_string(root.join(MANIFEST_FILE)).unwrap();
        let m = parse_manifest(&text).manifest.expect("manifest");
        resolve_dependencies(root, &m, libs)
    }

    fn codes(r: &Resolution) -> Vec<&str> {
        r.diagnostics.iter().map(|d| d.code.as_str()).collect()
    }

    #[test]
    fn path_dependency_resolves_with_transitive() {
        let d = tmp("path");
        write(&d.join("app"), "app", "0.1.0", "a = { path = \"../a\" }\n");
        write(&d.join("a"), "a", "1.2.0", "b = { path = \"../b\" }\n");
        write(&d.join("b"), "b", "0.3.0", "");
        let r = run(&d.join("app"), &[]);
        assert!(r.diagnostics.is_empty(), "{:?}", r.diagnostics);
        let names: Vec<_> = r.packages.iter().map(|p| p.name.as_str()).collect();
        assert_eq!(names, vec!["a", "b"]);
        assert_eq!(r.packages[0].source, PackageSource::Path);
    }

    #[test]
    fn library_folder_picks_highest_satisfying() {
        let d = tmp("lib");
        write(&d.join("app"), "app", "0.1.0", "util = \"^1\"\n");
        write(&d.join("libs/util-1.0"), "util", "1.0.0", "");
        write(&d.join("libs/util-1.4"), "util", "1.4.0", "");
        write(&d.join("libs/util-2.0"), "util", "2.0.0", "");
        let r = run(&d.join("app"), &[d.join("libs")]);
        assert!(r.diagnostics.is_empty());
        assert_eq!(r.packages[0].version, "1.4.0");
        assert_eq!(r.packages[0].source, PackageSource::Library);
    }

    #[test]
    fn bundled_project_resolves() {
        let d = tmp("bundled");
        write(&d.join("app"), "app", "0.1.0", "dodaf = \"^2\"\n");
        let r = run(&d.join("app"), &[]);
        assert!(r.diagnostics.is_empty(), "{:?}", r.diagnostics);
        assert_eq!(r.packages[0].source, PackageSource::Bundled);
        assert!(r.packages[0].root.is_none());
    }

    #[test]
    fn unresolved() {
        let d = tmp("unres");
        write(&d.join("app"), "app", "0.1.0", "ghost = \"1\"\n");
        let r = run(&d.join("app"), &[]);
        assert_eq!(codes(&r), vec![CODE_DEPENDENCY_UNRESOLVED]);
        // On the key, line 4 (0-based) of the manifest.
        assert_eq!(r.diagnostics[0].start.line, 4);
    }

    #[test]
    fn unresolved_path_without_manifest() {
        let d = tmp("nopath");
        write(&d.join("app"), "app", "0.1.0", "x = { path = \"../x\" }\n");
        assert_eq!(
            codes(&run(&d.join("app"), &[])),
            vec![CODE_DEPENDENCY_UNRESOLVED]
        );
    }

    #[test]
    fn version_not_satisfied_in_library_and_bundled_and_path() {
        let d = tmp("ver");
        write(&d.join("app"), "app", "0.1.0", "util = \"^3\"\n");
        write(&d.join("libs/util"), "util", "1.0.0", "");
        assert_eq!(
            codes(&run(&d.join("app"), &[d.join("libs")])),
            vec![CODE_DEPENDENCY_VERSION]
        );
        write(&d.join("app"), "app", "0.1.0", "dodaf = \"^9\"\n");
        assert_eq!(
            codes(&run(&d.join("app"), &[])),
            vec![CODE_DEPENDENCY_VERSION]
        );
        write(
            &d.join("app"),
            "app",
            "0.1.0",
            "u = { path = \"../libs/util\", version = \"^3\" }\n",
        );
        write(&d.join("libs/util"), "u", "1.0.0", "");
        assert_eq!(
            codes(&run(&d.join("app"), &[])),
            vec![CODE_DEPENDENCY_VERSION]
        );
    }

    #[test]
    fn name_mismatch() {
        let d = tmp("name");
        write(
            &d.join("app"),
            "app",
            "0.1.0",
            "a = { path = \"../other\" }\n",
        );
        write(&d.join("other"), "other", "1.0.0", "");
        assert_eq!(
            codes(&run(&d.join("app"), &[])),
            vec!["dependency-name-mismatch"]
        );
    }

    #[test]
    fn conflict_names_both_requesters() {
        let d = tmp("conf");
        write(
            &d.join("app"),
            "app",
            "0.1.0",
            "a = { path = \"../a\" }\nb = { path = \"../b\" }\n",
        );
        write(&d.join("a"), "a", "1.0.0", "util = \"^1\"\n");
        write(&d.join("b"), "b", "1.0.0", "util = \"^2\"\n");
        write(&d.join("libs/u1"), "util", "1.0.0", "");
        write(&d.join("libs/u2"), "util", "2.0.0", "");
        let r = run(&d.join("app"), &[d.join("libs")]);
        assert_eq!(codes(&r), vec![CODE_DEPENDENCY_CONFLICT]);
        let m = &r.diagnostics[0].message;
        assert!(
            m.contains("`a` requires `^1`") && m.contains("`b` requires `^2`"),
            "{m}"
        );
    }

    #[test]
    fn one_version_shared_when_ranges_agree() {
        let d = tmp("share");
        write(
            &d.join("app"),
            "app",
            "0.1.0",
            "a = { path = \"../a\" }\nb = { path = \"../b\" }\n",
        );
        write(&d.join("a"), "a", "1.0.0", "util = \"^1\"\n");
        write(&d.join("b"), "b", "1.0.0", "util = \"^1.2\"\n");
        write(&d.join("libs/u"), "util", "1.5.0", "");
        let r = run(&d.join("app"), &[d.join("libs")]);
        assert!(r.diagnostics.is_empty(), "{:?}", r.diagnostics);
        let u = r.packages.iter().find(|p| p.name == "util").unwrap();
        assert_eq!(u.requested_by, vec!["a", "b"]);
    }

    #[test]
    fn cycle() {
        let d = tmp("cycle");
        write(&d.join("app"), "app", "0.1.0", "a = { path = \"../a\" }\n");
        write(&d.join("a"), "a", "1.0.0", "b = { path = \"../b\" }\n");
        write(&d.join("b"), "b", "1.0.0", "a = { path = \"../a\" }\n");
        let r = run(&d.join("app"), &[]);
        assert_eq!(codes(&r), vec![CODE_DEPENDENCY_CYCLE]);
        assert!(r.diagnostics[0].message.contains("a -> b -> a"));
    }
}
