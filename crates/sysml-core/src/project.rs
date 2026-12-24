//! Project discovery and scope (design D152, D163): the nearest `sysml.toml` upward from a
//! folder or file, and the model files a project's `[scope]` selects. A folder with no manifest
//! at or above it has no project, and callers keep their behaviour from before manifests.

use crate::manifest::{parse_manifest, Manifest, Scope, MANIFEST_FILE};
use crate::Diagnostic;
use std::path::{Path, PathBuf};

/// The nearest ancestor directory of `start` (a folder or a file, itself included) that holds a
/// `sysml.toml`. `None` when there is none.
pub fn find_project_root(start: &Path) -> Option<PathBuf> {
    start
        .ancestors()
        .find(|d| d.join(MANIFEST_FILE).is_file())
        .map(Path::to_path_buf)
}

/// A project root with its parsed manifest. `manifest` is `None` when the file does not parse;
/// `diagnostics` then say why.
#[derive(Debug, Clone)]
pub struct Project {
    pub root: PathBuf,
    pub manifest: Option<Manifest>,
    /// Text of `sysml.toml` as read.
    pub text: String,
    pub diagnostics: Vec<Diagnostic>,
}

/// Read and parse the manifest of the project at `root`. `None` when `root` has no readable
/// `sysml.toml`.
pub fn load_project(root: &Path) -> Option<Project> {
    let text = std::fs::read_to_string(root.join(MANIFEST_FILE)).ok()?;
    let parsed = parse_manifest(&text);
    Some(Project {
        root: root.to_path_buf(),
        manifest: parsed.manifest,
        text,
        diagnostics: parsed.diagnostics,
    })
}

/// Whether a directory name is skipped: hidden folders, `node_modules` and `target`.
pub fn skipped_dir(name: &str) -> bool {
    (name.starts_with('.') && name.len() > 1) || name == "node_modules" || name == "target"
}

/// `\\?\c:\x` becomes `C:\x` (drive letter upper-cased, so VS Code's `c%3A` compares equal) and
/// `\\?\UNC\srv\share\x` becomes `\\srv\share\x`; other paths are unchanged.
pub fn plain_path(s: &str) -> String {
    let rest = if let Some(u) = s.strip_prefix(r"\\?\UNC\") {
        return format!(r"\\{u}");
    } else if let Some(r) = s.strip_prefix(r"\\?\") {
        r
    } else {
        s
    };
    let b = rest.as_bytes();
    if b.len() >= 2 && b[0].is_ascii_alphabetic() && b[1] == b':' {
        format!("{}{}", rest[..1].to_ascii_uppercase(), &rest[1..])
    } else {
        rest.to_string()
    }
}

/// Match a relative `/`-separated path against a glob: `*` and `?` inside a segment, `**` for
/// any number of segments (also none).
pub fn glob_match(pattern: &str, path: &str) -> bool {
    let pat: Vec<&str> = pattern
        .trim_start_matches("./")
        .split('/')
        .filter(|s| !s.is_empty())
        .collect();
    let segs: Vec<&str> = path.split('/').filter(|s| !s.is_empty()).collect();
    match_segments(&pat, &segs)
}

fn match_segments(pat: &[&str], segs: &[&str]) -> bool {
    match pat.split_first() {
        None => segs.is_empty(),
        Some((&"**", rest)) => (0..=segs.len()).any(|i| match_segments(rest, &segs[i..])),
        Some((p, rest)) => match segs.split_first() {
            Some((s, tail)) => match_segment(p, s) && match_segments(rest, tail),
            None => false,
        },
    }
}

fn match_segment(pat: &str, s: &str) -> bool {
    fn go(p: &[char], s: &[char]) -> bool {
        match p.split_first() {
            None => s.is_empty(),
            Some(('*', rest)) => (0..=s.len()).any(|i| go(rest, &s[i..])),
            Some(('?', rest)) => !s.is_empty() && go(rest, &s[1..]),
            Some((c, rest)) => s.first() == Some(c) && go(rest, &s[1..]),
        }
    }
    let p: Vec<char> = pat.chars().collect();
    let s: Vec<char> = s.chars().collect();
    go(&p, &s)
}

/// Whether `rel` (relative to the project root, `/` separated) is in `scope`: it matches an
/// include glob and neither it nor one of its parent folders matches an exclude glob.
/// `extra_exclude` (the `sysml.exclude` setting) is merged with `[scope].exclude` (D152).
pub fn in_scope(scope: &Scope, extra_exclude: &[String], rel: &str) -> bool {
    scope.include.iter().any(|g| glob_match(g, rel))
        && !path_excluded(scope.exclude.iter().chain(extra_exclude), rel)
}

fn path_excluded<'a>(globs: impl Iterator<Item = &'a String> + Clone, rel: &str) -> bool {
    let segs: Vec<&str> = rel.split('/').filter(|s| !s.is_empty()).collect();
    (1..=segs.len()).any(|n| {
        let prefix = segs[..n].join("/");
        globs.clone().any(|g| glob_match(g, &prefix))
    })
}

fn rel_of(root: &Path, p: &Path) -> Option<String> {
    let rel = p.strip_prefix(root).ok()?;
    Some(
        rel.components()
            .map(|c| c.as_os_str().to_string_lossy())
            .collect::<Vec<_>>()
            .join("/"),
    )
}

/// The model files of the project at `root`, sorted: those `scope` selects, outside hidden
/// folders, `node_modules`, `target` and nested projects (a subfolder with its own `sysml.toml`
/// belongs to that project only, D152).
pub fn collect_project_files(root: &Path, scope: &Scope, extra_exclude: &[String]) -> Vec<PathBuf> {
    let mut out = Vec::new();
    walk(root, root, scope, extra_exclude, &mut out);
    out.sort();
    out
}

fn walk(root: &Path, dir: &Path, scope: &Scope, extra: &[String], out: &mut Vec<PathBuf>) {
    let Ok(rd) = std::fs::read_dir(dir) else {
        return;
    };
    for e in rd.flatten() {
        let p = e.path();
        let name = e.file_name().to_string_lossy().to_string();
        let Some(rel) = rel_of(root, &p) else {
            continue;
        };
        if p.is_dir() {
            if skipped_dir(&name)
                || p.join(MANIFEST_FILE).is_file()
                || path_excluded(scope.exclude.iter().chain(extra), &rel)
            {
                continue;
            }
            walk(root, &p, scope, extra, out);
        } else if in_scope(scope, extra, &rel) {
            out.push(p);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs;

    fn tmp(name: &str) -> PathBuf {
        let d = std::env::temp_dir().join(format!("sysml-project-{name}-{}", std::process::id()));
        let _ = fs::remove_dir_all(&d);
        fs::create_dir_all(&d).unwrap();
        d
    }

    fn touch(p: &Path) {
        fs::create_dir_all(p.parent().unwrap()).unwrap();
        fs::write(p, "package P {}").unwrap();
    }

    fn manifest(dir: &Path, extra: &str) {
        fs::create_dir_all(dir).unwrap();
        fs::write(
            dir.join(MANIFEST_FILE),
            format!("[project]\nname = \"p\"\nversion = \"0.1.0\"\n{extra}"),
        )
        .unwrap();
    }

    fn rels(root: &Path, files: &[PathBuf]) -> Vec<String> {
        files.iter().map(|f| rel_of(root, f).unwrap()).collect()
    }

    #[test]
    fn glob_basics() {
        assert!(glob_match("**/*.sysml", "a.sysml"));
        assert!(glob_match("**/*.sysml", "a/b/c.sysml"));
        assert!(!glob_match("**/*.sysml", "a/b/c.kerml"));
        assert!(glob_match("src/**/*.sysml", "src/x/y.sysml"));
        assert!(!glob_match("src/**/*.sysml", "lib/y.sysml"));
        assert!(glob_match("a?.sysml", "ab.sysml"));
        assert!(glob_match("build/**", "build/x.sysml"));
    }

    #[test]
    fn discovery_from_subfolder_and_file() {
        let d = tmp("sub");
        manifest(&d, "");
        touch(&d.join("src/deep/a.sysml"));
        assert_eq!(find_project_root(&d.join("src/deep")), Some(d.clone()));
        assert_eq!(
            find_project_root(&d.join("src/deep/a.sysml")),
            Some(d.clone())
        );
        assert_eq!(find_project_root(&d), Some(d.clone()));
    }

    #[test]
    fn discovery_prefers_the_nearest_nested_project() {
        let d = tmp("nest");
        manifest(&d, "");
        manifest(&d.join("inner"), "");
        touch(&d.join("inner/x.sysml"));
        touch(&d.join("outer.sysml"));
        assert_eq!(
            find_project_root(&d.join("inner/x.sysml")),
            Some(d.join("inner"))
        );
        let m = load_project(&d).unwrap().manifest.unwrap();
        let files = collect_project_files(&d, &m.scope, &[]);
        assert_eq!(rels(&d, &files), vec!["outer.sysml"]);
        let m = load_project(&d.join("inner")).unwrap().manifest.unwrap();
        let files = collect_project_files(&d.join("inner"), &m.scope, &[]);
        assert_eq!(rels(&d.join("inner"), &files), vec!["x.sysml"]);
    }

    #[test]
    fn no_manifest_means_no_project() {
        let d = tmp("none");
        touch(&d.join("a.sysml"));
        assert_eq!(find_project_root(&d.join("a.sysml")), None);
        assert_eq!(find_project_root(&d), None);
    }

    #[test]
    fn scope_include_exclude_and_setting_union() {
        let d = tmp("scope");
        manifest(
            &d,
            "[scope]\ninclude = [\"src/**/*.sysml\"]\nexclude = [\"src/gen\"]\n",
        );
        touch(&d.join("src/a.sysml"));
        touch(&d.join("src/gen/b.sysml"));
        touch(&d.join("src/old/c.sysml"));
        touch(&d.join("other/d.sysml"));
        touch(&d.join("src/.hidden/e.sysml"));
        let m = load_project(&d).unwrap().manifest.unwrap();
        let files = collect_project_files(&d, &m.scope, &[]);
        assert_eq!(rels(&d, &files), vec!["src/a.sysml", "src/old/c.sysml"]);
        let files = collect_project_files(&d, &m.scope, &["**/old".to_string()]);
        assert_eq!(rels(&d, &files), vec!["src/a.sysml"]);
    }

    #[test]
    fn default_scope_is_every_sysml_and_kerml_file() {
        let d = tmp("default");
        manifest(&d, "");
        touch(&d.join("a.sysml"));
        touch(&d.join("b/c.sysml"));
        touch(&d.join("b/c.kerml"));
        let m = load_project(&d).unwrap().manifest.unwrap();
        let files = collect_project_files(&d, &m.scope, &[]);
        assert_eq!(rels(&d, &files), vec!["a.sysml", "b/c.kerml", "b/c.sysml"]);
    }
}
