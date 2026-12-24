//! `sysml physical init` and the part of `sysml init` for physical models (D275): finds Rust,
//! TypeScript and Python source in the repository of the project and plans the `[physical]` table
//! and the library file `physical/Physical.sysml` (`@CodeRef`).

use crate::config::PhysicalConfig;
use crate::library::library_file;
use crate::model::git_visible;
use std::cell::RefCell;
use std::path::PathBuf;
use sysml_core::glob::any_match;
use sysml_core::init::{home, InitError, InitStep, ProjectContext, ProjectInit};

/// Folders that never hold the source of the project; so do those whose name starts with a dot.
const SKIPPED: &[&str] = &[
    "node_modules",
    "target",
    "dist",
    "build",
    "venv",
    "env",
    "__pycache__",
    "site-packages",
];

/// Without git the folder is walked; a folder with more entries than this is not a project (a
/// disk, a folder of downloads), so nothing is guessed from a part of it.
const WALK_LIMIT: usize = 50_000;

/// What was found: the languages in the order of the config, and the folders (relative to the
/// repository) that hold code; `.` alone when code lies at the top.
#[derive(Debug, Clone, PartialEq, Eq, Default)]
pub struct Found {
    pub languages: Vec<&'static str>,
    pub roots: Vec<String>,
    /// Why there was no search.
    pub not_searched: Option<&'static str>,
}

fn language_of(path: &str) -> Option<&'static str> {
    let ext = path.rsplit_once('.')?.1;
    let name = path.rsplit('/').next().unwrap_or(path);
    match ext {
        "rs" => Some("rust"),
        "ts" | "tsx" | "mts" | "cts" if !name.contains(".d.") => Some("typescript"),
        "py" => Some("python"),
        _ => None,
    }
}

fn skipped(folder: &str) -> bool {
    folder.starts_with('.') || SKIPPED.contains(&folder)
}

/// Files that build or configure the project: at the top they do not make `.` a source folder.
fn configures(name: &str) -> bool {
    name.contains(".config.")
        || name.contains(".setup.")
        || matches!(
            name,
            "build.rs" | "setup.py" | "conftest.py" | "noxfile.py" | "tasks.py"
        )
}

/// The source files below `top`; `None` when there are more than `limit` entries.
fn walk(top: &std::path::Path, limit: usize) -> Option<Vec<String>> {
    let mut out = Vec::new();
    let mut seen = 0;
    let mut todo = vec![(top.to_path_buf(), String::new())];
    while let Some((dir, rel)) = todo.pop() {
        let Ok(rd) = std::fs::read_dir(&dir) else {
            continue;
        };
        for e in rd.flatten() {
            seen += 1;
            if seen > limit {
                return None;
            }
            let name = e.file_name().to_string_lossy().into_owned();
            let Ok(t) = e.file_type() else { continue };
            let r = if rel.is_empty() {
                name.clone()
            } else {
                format!("{rel}/{name}")
            };
            if t.is_dir() {
                if !skipped(&name) {
                    todo.push((e.path(), r));
                }
            } else if t.is_file() && language_of(&r).is_some() {
                out.push(r);
            }
        }
    }
    Some(out)
}

/// The source code of the repository: the files git shows (`.gitignore` respected), or a walk
/// that skips the usual folders when there is no repository. Tests are left out as `extract` does.
pub fn find(ctx: &ProjectContext) -> Found {
    find_within(ctx, WALK_LIMIT)
}

fn find_within(ctx: &ProjectContext, limit: usize) -> Found {
    let not_searched = |why| Found {
        not_searched: Some(why),
        ..Found::default()
    };
    if home().as_deref() == Some(ctx.boundary.as_path()) {
        return not_searched("the home folder is not searched for source code");
    }
    let mut files: Vec<String> = match git_visible(&ctx.boundary) {
        Some(set) => set.into_iter().collect(),
        None => match walk(&ctx.boundary, limit) {
            Some(v) => v,
            None => {
                return not_searched(
                    "the folder is not a git repository and has too many files to search for source code",
                )
            }
        },
    };
    let excludes = PhysicalConfig::default().excludes();
    // The cheap tests first: a large repository has many files that are no source code.
    files.retain(|f| {
        language_of(f).is_some()
            && !f
                .rsplit_once('/')
                .is_some_and(|(d, _)| d.split('/').any(skipped))
            && !any_match(&excludes, f)
            && ctx.boundary.join(f).is_file()
    });
    if files.iter().any(|f| f.contains('/')) {
        files.retain(|f| f.contains('/') || !configures(f));
    }
    let mut found = Found::default();
    for lang in ["python", "typescript", "rust"] {
        if files.iter().any(|f| language_of(f) == Some(lang)) {
            found.languages.push(lang);
        }
    }
    let mut roots: Vec<String> = files
        .iter()
        .map(|f| f.split_once('/').map_or(".", |(first, _)| first).into())
        .collect();
    roots.sort();
    roots.dedup();
    // `.` covers the folders too.
    if roots.iter().any(|r| r == ".") {
        roots = vec![".".into()];
    }
    found.roots = roots;
    found
}

/// The text of the `[physical]` table for what was found; without source code a table with
/// comments that a person can complete.
pub fn table_text(ctx: &ProjectContext, found: &Found) -> String {
    let list = |v: Vec<&str>| {
        let mut a = toml_edit::Array::new();
        a.extend(v);
        a.to_string()
    };
    let inside = ctx.root_in_boundary();
    let up = vec![".."; inside.split('/').count()].join("/");
    let mut t = String::new();
    if found.languages.is_empty() {
        t.push_str(&format!(
            "# No source code was found when this was written ({}).\n",
            found
                .not_searched
                .unwrap_or("looked for Rust, TypeScript and Python")
        ));
        t.push_str(
            "# `sysml physical extract` works once `languages` names a language. When there is code, fill in the\n\
             # values by hand or run `sysml physical init --force`:\n\
             #   languages  what to read: \"rust\", \"typescript\", \"python\"\n\
             #   roots      the folders with source code, for example [\"src\", \"crates\"]; \".\" is all of them\n",
        );
        if !inside.is_empty() {
            t.push_str(
                "#   source     the folder that `roots` start from: here the git repository\n",
            );
        }
    } else {
        t.push_str("# Edit freely; `sysml physical extract` reads it.\n");
    }
    if !inside.is_empty() {
        t.push_str(&format!("source = \"{up}\"\n"));
    }
    if found.roots.iter().any(|r| r == ".") {
        // `.` takes in everything that git does not ignore.
        t.push_str(
            "extend-exclude = [\"**/build/**\", \"**/venv/**\", \"**/.venv/**\", \"**/site-packages/**\"]\n",
        );
    }
    t.push_str(&format!("languages = {}\n", list(found.languages.clone())));
    let roots = if found.roots.is_empty() {
        vec!["."]
    } else {
        found.roots.iter().map(String::as_str).collect()
    };
    t.push_str(&format!("roots = {}\n", list(roots)));
    t
}

/// The init of this extension. It keeps what it found, because `fits` and `plan` both need it.
#[derive(Default)]
pub struct PhysicalInit {
    found: RefCell<Option<(PathBuf, Found)>>,
}

impl PhysicalInit {
    fn find(&self, project: &ProjectContext) -> Found {
        let mut kept = self.found.borrow_mut();
        match &*kept {
            Some((at, f)) if *at == project.boundary => f.clone(),
            _ => {
                let f = find(project);
                *kept = Some((project.boundary.clone(), f.clone()));
                f
            }
        }
    }
}

impl ProjectInit for PhysicalInit {
    fn name(&self) -> &'static str {
        "physical"
    }
    fn summary(&self) -> &'static str {
        "Write [physical] with the languages and source folders found, and the library physical/Physical.sysml"
    }
    fn fits(&self, project: &ProjectContext) -> bool {
        !self.find(project).languages.is_empty()
    }
    fn plan(&self, project: &ProjectContext) -> Result<Vec<InitStep>, InitError> {
        let found = self.find(project);
        let (lib_name, lib_text) = library_file();
        let mut steps = vec![
            InitStep::AddTable {
                name: "physical".into(),
                text: table_text(project, &found),
            },
            // The library does not depend on the code: with it `@CodeRef` works before the first
            // `extract`, and in a language that `extract` cannot read.
            InitStep::WriteFile {
                path: format!("physical/{lib_name}"),
                text: lib_text.to_string(),
            },
        ];
        if found.languages.is_empty() {
            steps.push(InitStep::Note(format!(
                "no source code found{}; the comments in [physical] of sysml.toml say how to fill it in",
                found
                    .not_searched
                    .map(|w| format!(" ({w})"))
                    .unwrap_or_default()
            )));
        }
        Ok(steps)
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
        let init = PhysicalInit::default();
        assert!(!init.fits(&none));
        // Asked for all the same: a table that is valid and can be completed.
        let steps = init.plan(&none).unwrap();
        let InitStep::AddTable { text, .. } = &steps[0] else {
            panic!("{steps:?}")
        };
        let p = crate::config::parse_physical(&format!("{}\n[physical]\n{text}", none.manifest));
        let cfg = p.config.expect("valid");
        assert!(cfg.languages.is_empty() && cfg.roots == ["."], "{cfg:?}");
        assert!(p
            .diagnostics
            .iter()
            .all(|d| d.severity == sysml_core::Severity::Hint));
        for word in ["No source code", "languages", "roots", "--force"] {
            assert!(text.contains(word), "{text}");
        }
        assert!(
            matches!(&steps[1], InitStep::WriteFile { path, .. } if path == "physical/Physical.sysml")
        );
        assert!(matches!(steps[2], InitStep::Note(_)));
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

    #[test]
    fn several_packages_files_at_the_top_and_hidden_folders() {
        let several = find(&repo(
            "several",
            &[
                "crates/a/src/lib.rs",
                "crates/b/src/main.rs",
                "packages/ui/src/i.tsx",
                "vite.config.ts",
                "build.rs",
                ".github/x.py",
            ],
        ));
        assert_eq!(several.languages, vec!["typescript", "rust"]);
        assert_eq!(several.roots, ["crates", "packages"]);
        // Code at the top: `.` alone, since it covers the folders.
        let top = find(&repo("top", &["main.py", "lib/a.py"]));
        assert_eq!(top.roots, ["."]);
        // A name that TOML must escape.
        let odd = repo("odd", &["a b's/x.rs"]);
        let text = table_text(&odd, &find(&odd));
        assert!(text.parse::<toml_edit::DocumentMut>().is_ok(), "{text}");
    }

    #[test]
    fn a_folder_with_too_many_files_is_not_guessed_from() {
        let ctx = repo("many", &["src/a.rs", "src/b.rs", "c/d.rs", "e/f.rs"]);
        let found = find_within(&ctx, 3);
        assert!(found.languages.is_empty() && found.not_searched.is_some());
        assert!(table_text(&ctx, &found).contains("too many files"));
        assert_eq!(find(&ctx).roots, ["c", "e", "src"]);
    }
}
