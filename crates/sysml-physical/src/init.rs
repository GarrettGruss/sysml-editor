//! `sysml physical init` and the part of `sysml init` for physical models (D275): finds Rust,
//! TypeScript and Python source in the repository of the project and plans the `[physical]` table.

use crate::config::PhysicalConfig;
use crate::model::git_visible;
use sysml_core::glob::any_match;
use sysml_core::init::{InitError, InitStep, ProjectContext, ProjectInit};

/// Folders that never hold the source of the project.
const SKIPPED: &[&str] = &[
    "node_modules",
    "target",
    ".git",
    "dist",
    "build",
    "venv",
    ".venv",
    "env",
    ".env",
    "__pycache__",
    "site-packages",
    ".tox",
];

/// What was found: the languages in the order of the config, and the folders (relative to the
/// repository) that hold code; `.` when code lies at the top.
#[derive(Debug, Clone, PartialEq, Eq, Default)]
pub struct Found {
    pub languages: Vec<&'static str>,
    pub roots: Vec<String>,
}

fn language_of(path: &str) -> Option<&'static str> {
    let ext = path.rsplit_once('.')?.1;
    let name = path.rsplit('/').next().unwrap_or(path);
    match ext {
        "rs" => Some("rust"),
        "ts" | "tsx" | "mts" | "cts" if !name.ends_with(".d.ts") => Some("typescript"),
        "py" => Some("python"),
        _ => None,
    }
}

fn walk(dir: &std::path::Path, rel: &str, out: &mut Vec<String>) {
    let Ok(rd) = std::fs::read_dir(dir) else {
        return;
    };
    for e in rd.flatten() {
        let name = e.file_name().to_string_lossy().into_owned();
        let Ok(t) = e.file_type() else { continue };
        let r = if rel.is_empty() {
            name.clone()
        } else {
            format!("{rel}/{name}")
        };
        if t.is_dir() {
            if !SKIPPED.contains(&name.as_str()) {
                walk(&e.path(), &r, out);
            }
        } else if t.is_file() {
            out.push(r);
        }
    }
}

/// The source code of the repository: the files git shows (`.gitignore` respected), or a walk
/// that skips the usual folders when there is no repository. Tests are left out as `extract` does.
pub fn find(ctx: &ProjectContext) -> Found {
    let mut files: Vec<String> = match git_visible(&ctx.boundary) {
        Some(set) => set.into_iter().collect(),
        None => {
            let mut v = Vec::new();
            walk(&ctx.boundary, "", &mut v);
            v
        }
    };
    let excludes = PhysicalConfig::default().excludes();
    files.retain(|f| {
        !f.split('/').any(|c| SKIPPED.contains(&c))
            && !any_match(&excludes, f)
            && ctx.boundary.join(f).is_file()
    });
    let mut found = Found::default();
    for lang in ["python", "typescript", "rust"] {
        if files.iter().any(|f| language_of(f) == Some(lang)) {
            found.languages.push(lang);
        }
    }
    for f in files.iter().filter(|f| language_of(f).is_some()) {
        let root = f
            .split_once('/')
            .map_or(".", |(first, _)| first)
            .to_string();
        if !found.roots.contains(&root) {
            found.roots.push(root);
        }
    }
    found.roots.sort();
    found
}

/// The text of the `[physical]` table for what was found.
pub fn table_text(ctx: &ProjectContext, found: &Found) -> String {
    let inside = ctx.root_in_boundary();
    let mut t = String::from(
        "# Written by `sysml init`; edit freely. Extract with `sysml physical extract`.\n",
    );
    if !inside.is_empty() {
        // The source is the repository, seen from the project folder.
        let up = vec![".."; inside.split('/').count()].join("/");
        t.push_str(&format!("source = \"{up}\"\n"));
    }
    let q = |v: Vec<String>| {
        v.iter()
            .map(|s| format!("\"{s}\""))
            .collect::<Vec<_>>()
            .join(", ")
    };
    t.push_str(&format!(
        "languages = [{}]\n",
        q(found.languages.iter().map(|s| s.to_string()).collect())
    ));
    t.push_str(&format!("roots = [{}]\n", q(found.roots.clone())));
    t
}

pub struct PhysicalInit;

impl ProjectInit for PhysicalInit {
    fn name(&self) -> &'static str {
        "physical"
    }
    fn summary(&self) -> &'static str {
        "Write [physical] with the languages and source folders found in the repository"
    }
    fn fits(&self, project: &ProjectContext) -> bool {
        !find(project).languages.is_empty()
    }
    fn plan(&self, project: &ProjectContext) -> Result<Vec<InitStep>, InitError> {
        let found = find(project);
        if found.languages.is_empty() {
            return Err(InitError(
                "no source code in Rust, TypeScript or Python found in the repository; write [physical] by hand"
                    .into(),
            ));
        }
        Ok(vec![InitStep::AddTable {
            name: "physical".into(),
            text: table_text(project, &found),
        }])
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs;

    fn repo(tag: &str, files: &[&str]) -> ProjectContext {
        let d = std::env::temp_dir().join(format!("sysml-physinit-{}-{tag}", std::process::id()));
        let _ = fs::remove_dir_all(&d);
        for f in files {
            let p = d.join(f);
            fs::create_dir_all(p.parent().unwrap()).unwrap();
            fs::write(p, "x").unwrap();
        }
        fs::create_dir_all(&d).unwrap();
        ProjectContext::new(
            &d,
            "p",
            "[project]\nname = \"p\"\nversion = \"0.1.0\"\n".into(),
        )
    }

    #[test]
    fn languages_and_roots_per_kind_of_project() {
        let rust = find(&repo("rust", &["src/main.rs", "Cargo.toml"]));
        assert_eq!(
            (rust.languages, rust.roots),
            (vec!["rust"], vec!["src".to_string()])
        );
        let ts = find(&repo("ts", &["src/a.ts", "src/b.d.ts", "web/c.tsx"]));
        assert_eq!(
            (ts.languages, ts.roots),
            (
                vec!["typescript"],
                vec!["src".to_string(), "web".to_string()]
            )
        );
        let py = find(&repo("py", &["tool.py"]));
        assert_eq!(
            (py.languages, py.roots),
            (vec!["python"], vec![".".to_string()])
        );
        let mixed = find(&repo("mixed", &["a/x.py", "b/y.rs", "c/z.ts"]));
        assert_eq!(mixed.languages, vec!["python", "typescript", "rust"]);
        let none = repo(
            "none",
            &[
                "README.md",
                "x.sysml",
                "node_modules/p/i.ts",
                "target/a.rs",
                ".venv/l.py",
                "tests/t.rs",
                "a/b.test.ts",
            ],
        );
        assert!(find(&none).languages.is_empty());
        assert!(!PhysicalInit.fits(&none));
        assert!(PhysicalInit.plan(&none).is_err());
    }

    #[test]
    fn gitignore_is_respected_and_a_subfolder_project_points_to_the_root() {
        let ctx = repo(
            "git",
            &[
                "src/a.rs",
                "gen/b.py",
                ".gitignore",
                "architecture/sysml.toml",
            ],
        );
        fs::write(ctx.root.join(".gitignore"), "gen/\n").unwrap();
        let ok = std::process::Command::new("git")
            .arg("-C")
            .arg(&ctx.root)
            .args(["init", "-q"])
            .status()
            .map(|s| s.success())
            .unwrap_or(false);
        if !ok {
            return; // no git here: the walk is tested above
        }
        let sub = ProjectContext::new(&ctx.root.join("architecture"), "p", ctx.manifest.clone());
        let found = find(&sub);
        assert_eq!(found.languages, vec!["rust"], "{found:?}");
        let text = table_text(&sub, &found);
        assert!(text.contains("source = \"..\""), "{text}");
        assert!(text.contains("roots = [\"src\"]"), "{text}");
    }
}
