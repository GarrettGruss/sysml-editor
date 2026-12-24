//! Extensions register an `init` with the core (D275). The core knows the interface, the steps and
//! the one writer; it names no extension. An extension plans (`ProjectInit::plan` writes nothing)
//! and the core resolves every plan against the disk before anything is written: a file that is
//! there and equal is skipped, one that differs is kept (unless `force`), a table or dependency
//! that is there is skipped, and one error stops everything.

use crate::manifest::{parse_manifest, MANIFEST_FILE};
use crate::Severity;
use std::path::{Component, Path, PathBuf};
use toml_edit::{DocumentMut, Item, Table};

/// What an init may look at: the project folder and the limit it may write inside.
#[derive(Debug, Clone)]
pub struct ProjectContext {
    /// The project folder (canonical).
    pub root: PathBuf,
    /// The git repository that holds the project, or the project folder when there is none.
    /// Nothing is written outside it.
    pub boundary: PathBuf,
    /// The project name.
    pub name: String,
    /// The text of `sysml.toml` as it is (or will be, for a project that `sysml init` creates).
    pub manifest: String,
}

impl ProjectContext {
    pub fn new(root: &Path, name: &str, manifest: String) -> Self {
        let root = std::fs::canonicalize(root).unwrap_or_else(|_| root.to_path_buf());
        let boundary = root
            .ancestors()
            .find(|d| d.join(".git").exists())
            .unwrap_or(&root)
            .to_path_buf();
        ProjectContext {
            root,
            boundary,
            name: name.to_string(),
            manifest,
        }
    }

    /// The project folder as seen from the boundary, `/`-separated (empty for the same folder).
    pub fn root_in_boundary(&self) -> String {
        self.root
            .strip_prefix(&self.boundary)
            .map(|p| {
                p.components()
                    .map(|c| c.as_os_str().to_string_lossy().into_owned())
                    .collect::<Vec<_>>()
                    .join("/")
            })
            .unwrap_or_default()
    }
}

/// One thing an init wants done. Paths are relative to the project folder and must stay inside
/// the boundary of the context.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum InitStep {
    /// A new file, never written over one that differs (unless forced).
    WriteFile { path: String, text: String },
    /// A table `[name]` of `sysml.toml` with the `key = value` lines of `text`; skipped when the
    /// table is there. Comments and order of the file stay.
    AddTable { name: String, text: String },
    /// `name = "range"` in `[dependencies]`; skipped when the dependency is there. The lock is
    /// written by `sysml lock`.
    AddDependency { name: String, range: String },
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct InitError(pub String);

impl std::fmt::Display for InitError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.write_str(&self.0)
    }
}

/// The interface of an extension's init.
pub trait ProjectInit {
    /// `planning`; also the name of the command (`sysml planning init`) and of `--with`.
    fn name(&self) -> &'static str;
    /// One line for help and for the answer.
    fn summary(&self) -> &'static str;
    /// Does `sysml init` run it without being asked?
    fn fits(&self, project: &ProjectContext) -> bool;
    /// The steps; writes nothing.
    fn plan(&self, project: &ProjectContext) -> Result<Vec<InitStep>, InitError>;
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum StepAction {
    Create,
    /// A file that differed and was replaced because of `force`.
    Replace,
    /// `sysml.toml` gets the table or dependency.
    Update,
    /// Already done: nothing to write.
    Unchanged,
    /// A file that differs from the text of the init: kept.
    Differs,
}

impl StepAction {
    pub fn name(&self) -> &'static str {
        match self {
            StepAction::Create => "create",
            StepAction::Replace => "replace",
            StepAction::Update => "update",
            StepAction::Unchanged => "unchanged",
            StepAction::Differs => "differs",
        }
    }
}

/// A step of one extension after it was checked against the disk.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct PlannedStep {
    pub extension: String,
    /// `file`, `table` or `dependency`.
    pub kind: &'static str,
    /// The path (relative to the project folder), the table name or the dependency name.
    pub target: String,
    pub action: StepAction,
}

#[derive(Debug, Clone, PartialEq, Eq, Default)]
pub struct Resolved {
    pub steps: Vec<PlannedStep>,
    /// The files to write (absolute path, text), without `sysml.toml`.
    pub writes: Vec<(PathBuf, String)>,
    /// The new text of `sysml.toml`; `None` when no step changes it.
    pub manifest: Option<String>,
}

/// A plan of one extension.
#[derive(Debug, Clone)]
pub struct ExtensionPlan {
    pub extension: String,
    pub steps: Vec<InitStep>,
}

/// Where `rel` is, when it is allowed: inside the boundary, no symbolic link on the way, not a
/// folder.
pub fn confine(ctx: &ProjectContext, rel: &str) -> Result<PathBuf, InitError> {
    let bad = |why: &str| InitError(format!("path `{rel}`: {why}"));
    if rel.is_empty() {
        return Err(bad("is empty"));
    }
    let mut abs = ctx.root.clone();
    for c in Path::new(rel).components() {
        match c {
            Component::Normal(n) => abs.push(n),
            Component::CurDir => {}
            Component::ParentDir => {
                if !abs.pop() {
                    return Err(bad("leaves the project"));
                }
            }
            _ => return Err(bad("must be relative")),
        }
    }
    if !abs.starts_with(&ctx.boundary) || abs == ctx.boundary {
        return Err(bad("is outside the git repository of the project"));
    }
    // No symbolic link from the boundary down to the file itself.
    let mut cur = ctx.boundary.clone();
    for c in abs.strip_prefix(&ctx.boundary).unwrap().components() {
        cur.push(c);
        match std::fs::symlink_metadata(&cur) {
            Ok(m) if m.file_type().is_symlink() => {
                return Err(bad(&format!("{} is a symbolic link", cur.display())))
            }
            Ok(m) if cur == abs && m.is_dir() => return Err(bad("is a folder")),
            Ok(_) => {}
            Err(_) => break,
        }
    }
    Ok(abs)
}

/// `[dependencies]` of the manifest, created (after a blank line) when missing. `sysml add` and
/// the steps of an init share it.
pub fn dependencies_table(doc: &mut DocumentMut) -> &mut dyn toml_edit::TableLike {
    if doc.get("dependencies").is_none_or(|i| !i.is_table_like()) {
        let mut t = Table::new();
        t.decor_mut().set_prefix("\n");
        doc.insert("dependencies", Item::Table(t));
    }
    doc["dependencies"]
        .as_table_like_mut()
        .expect("dependencies is a table")
}

/// Check every plan against the disk and the manifest; nothing is written. With `force` a file
/// that differs is replaced.
pub fn resolve(
    ctx: &ProjectContext,
    plans: &[ExtensionPlan],
    force: bool,
) -> Result<Resolved, InitError> {
    let mut out = Resolved::default();
    let mut doc: DocumentMut = ctx
        .manifest
        .parse()
        .map_err(|e| InitError(format!("{MANIFEST_FILE}: {e}")))?;
    let mut new_text = ctx.manifest.clone();
    let mut manifest_changed = false;
    for plan in plans {
        let who = &plan.extension;
        for step in &plan.steps {
            let (kind, target, action) = match step {
                InitStep::WriteFile { path, text } => {
                    let abs =
                        confine(ctx, path).map_err(|e| InitError(format!("{who}: {}", e.0)))?;
                    if out.writes.iter().any(|(p, _)| *p == abs)
                        || out
                            .steps
                            .iter()
                            .any(|s| s.kind == "file" && s.target == *path)
                    {
                        return Err(InitError(format!("{who}: two steps write `{path}`")));
                    }
                    let action = match std::fs::read_to_string(&abs) {
                        Err(_) if abs.exists() => {
                            if force {
                                StepAction::Replace
                            } else {
                                StepAction::Differs
                            }
                        }
                        Err(_) => StepAction::Create,
                        Ok(t) if t == *text => StepAction::Unchanged,
                        Ok(_) if force => StepAction::Replace,
                        Ok(_) => StepAction::Differs,
                    };
                    if matches!(action, StepAction::Create | StepAction::Replace) {
                        out.writes.push((abs, text.clone()));
                    }
                    ("file", path.clone(), action)
                }
                InitStep::AddTable { name, text } => {
                    if name.is_empty() || name.contains('.') || name == "project" {
                        return Err(InitError(format!(
                            "{who}: table name `{name}` is not allowed"
                        )));
                    }
                    let action = if doc.get(name).is_some() {
                        StepAction::Unchanged
                    } else {
                        let part: DocumentMut = format!("[{name}]\n{text}")
                            .parse()
                            .map_err(|e| InitError(format!("{who}: table `{name}`: {e}")))?;
                        if part.get(name).is_none() {
                            return Err(InitError(format!("{who}: table `{name}` is empty")));
                        }
                        // Appended as text, so that the file stays byte for byte as it was.
                        let mut t = std::mem::take(&mut new_text);
                        if !t.ends_with('\n') {
                            t.push('\n');
                        }
                        t.push_str(&format!("\n[{name}]\n{text}"));
                        if !text.ends_with('\n') {
                            t.push('\n');
                        }
                        doc = t
                            .parse()
                            .map_err(|e| InitError(format!("{MANIFEST_FILE}: {e}")))?;
                        new_text = t;
                        manifest_changed = true;
                        StepAction::Update
                    };
                    ("table", name.clone(), action)
                }
                InitStep::AddDependency { name, range } => {
                    if !crate::manifest::is_valid_project_name(name) {
                        return Err(InitError(format!(
                            "{who}: `{name}` is not a dependency name"
                        )));
                    }
                    if crate::manifest::parse_range(range).is_err() {
                        return Err(InitError(format!(
                            "{who}: `{range}` is not a version range"
                        )));
                    }
                    let deps = dependencies_table(&mut doc);
                    let action = if deps.contains_key(name) {
                        StepAction::Unchanged
                    } else {
                        deps.insert(name, Item::Value(range.as_str().into()));
                        new_text = doc.to_string();
                        manifest_changed = true;
                        StepAction::Update
                    };
                    ("dependency", name.clone(), action)
                }
            };
            out.steps.push(PlannedStep {
                extension: who.clone(),
                kind,
                target,
                action,
            });
        }
    }
    if manifest_changed {
        let text = new_text;
        let parsed = parse_manifest(&text);
        if let Some(d) = parsed
            .diagnostics
            .iter()
            .find(|d| d.severity == Severity::Error)
        {
            return Err(InitError(format!(
                "the steps would make {MANIFEST_FILE} invalid: {}",
                d.message
            )));
        }
        out.manifest = Some(text);
    }
    Ok(out)
}

/// A write that failed: what was written before it, and the file that failed.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct WriteFailure {
    pub written: Vec<PathBuf>,
    pub failed: PathBuf,
    pub error: String,
}

impl WriteFailure {
    /// The message that says exactly what was written.
    pub fn message(&self) -> String {
        let done = if self.written.is_empty() {
            "nothing was written before it".to_string()
        } else {
            format!(
                "written before it: {}",
                self.written
                    .iter()
                    .map(|p| p.display().to_string())
                    .collect::<Vec<_>>()
                    .join(", ")
            )
        };
        format!("{}: {}; {done}", self.failed.display(), self.error)
    }
}

/// The one writer: the files in order, folders made as needed.
pub fn write_files(files: &[(PathBuf, String)]) -> Result<Vec<PathBuf>, WriteFailure> {
    let mut written = Vec::new();
    for (path, text) in files {
        let step = path
            .parent()
            .map_or(Ok(()), std::fs::create_dir_all)
            .and_then(|()| std::fs::write(path, text));
        if let Err(e) = step {
            return Err(WriteFailure {
                written,
                failed: path.clone(),
                error: e.to_string(),
            });
        }
        written.push(path.clone());
    }
    Ok(written)
}

#[cfg(test)]
mod tests {
    use super::*;

    struct Test {
        name: &'static str,
        steps: Vec<InitStep>,
        fail: bool,
    }
    impl ProjectInit for Test {
        fn name(&self) -> &'static str {
            self.name
        }
        fn summary(&self) -> &'static str {
            "test"
        }
        fn fits(&self, _: &ProjectContext) -> bool {
            true
        }
        fn plan(&self, _: &ProjectContext) -> Result<Vec<InitStep>, InitError> {
            if self.fail {
                Err(InitError("no".into()))
            } else {
                Ok(self.steps.clone())
            }
        }
    }

    const MANIFEST: &str =
        "# top\n[project]\nname = \"p\" # n\nversion = \"0.1.0\"\n\n[dependencies]\n# keep\n";

    fn project(tag: &str) -> (PathBuf, ProjectContext) {
        let d = std::env::temp_dir().join(format!("sysml-init-{}-{tag}", std::process::id()));
        let _ = std::fs::remove_dir_all(&d);
        std::fs::create_dir_all(&d).unwrap();
        std::fs::write(d.join(MANIFEST_FILE), MANIFEST).unwrap();
        let ctx = ProjectContext::new(&d, "p", MANIFEST.to_string());
        (d, ctx)
    }

    fn plans(
        ctx: &ProjectContext,
        exts: &[&dyn ProjectInit],
    ) -> Result<Vec<ExtensionPlan>, InitError> {
        exts.iter()
            .map(|e| {
                e.plan(ctx).map(|steps| ExtensionPlan {
                    extension: e.name().into(),
                    steps,
                })
            })
            .collect()
    }

    fn file(path: &str, text: &str) -> InitStep {
        InitStep::WriteFile {
            path: path.into(),
            text: text.into(),
        }
    }

    #[test]
    fn new_file_then_same_file_then_file_that_differs() {
        let (d, ctx) = project("files");
        let e = Test {
            name: "a",
            steps: vec![file("x/a.txt", "one")],
            fail: false,
        };
        let r = resolve(&ctx, &plans(&ctx, &[&e]).unwrap(), false).unwrap();
        assert_eq!(r.steps[0].action, StepAction::Create);
        assert!(!d.join("x/a.txt").exists(), "resolve writes nothing");
        write_files(&r.writes).unwrap();
        assert_eq!(std::fs::read_to_string(d.join("x/a.txt")).unwrap(), "one");
        // The same file again: nothing to do.
        let r = resolve(&ctx, &plans(&ctx, &[&e]).unwrap(), false).unwrap();
        assert_eq!(r.steps[0].action, StepAction::Unchanged);
        assert!(r.writes.is_empty());
        // A file that differs stays; force replaces it.
        std::fs::write(d.join("x/a.txt"), "mine").unwrap();
        let r = resolve(&ctx, &plans(&ctx, &[&e]).unwrap(), false).unwrap();
        assert_eq!(r.steps[0].action, StepAction::Differs);
        assert!(r.writes.is_empty());
        let r = resolve(&ctx, &plans(&ctx, &[&e]).unwrap(), true).unwrap();
        assert_eq!(r.steps[0].action, StepAction::Replace);
        assert_eq!(r.writes.len(), 1);
    }

    #[test]
    fn table_keeps_comments_and_is_skipped_when_there() {
        let (_d, ctx) = project("table");
        let t = InitStep::AddTable {
            name: "extra".into(),
            text: "# why\nkey = 1\n".into(),
        };
        let e = Test {
            name: "a",
            steps: vec![t],
            fail: false,
        };
        let r = resolve(&ctx, &plans(&ctx, &[&e]).unwrap(), false).unwrap();
        let text = r.manifest.unwrap();
        assert!(text.starts_with(MANIFEST), "{text}");
        assert!(text.ends_with("\n[extra]\n# why\nkey = 1\n"), "{text}");
        // Where the table is, the step is skipped.
        let ctx2 = ProjectContext::new(&ctx.root, "p", text);
        let r = resolve(&ctx2, &plans(&ctx2, &[&e]).unwrap(), false).unwrap();
        assert_eq!(r.steps[0].action, StepAction::Unchanged);
        assert!(r.manifest.is_none());
    }

    #[test]
    fn dependency_is_added_once() {
        let (_d, ctx) = project("dep");
        let dep = InitStep::AddDependency {
            name: "dodaf".into(),
            range: "^1.0.0".into(),
        };
        let e = Test {
            name: "a",
            steps: vec![dep],
            fail: false,
        };
        let r = resolve(&ctx, &plans(&ctx, &[&e]).unwrap(), false).unwrap();
        let text = r.manifest.unwrap();
        assert!(
            text.contains("dodaf = \"^1.0.0\"") && text.contains("# keep"),
            "{text}"
        );
    }

    #[test]
    fn two_extensions_and_an_error_in_one_plan_write_nothing() {
        let (d, ctx) = project("two");
        let a = Test {
            name: "a",
            steps: vec![file("a.txt", "a")],
            fail: false,
        };
        let b = Test {
            name: "b",
            steps: vec![file("b.txt", "b")],
            fail: false,
        };
        let r = resolve(&ctx, &plans(&ctx, &[&a, &b]).unwrap(), false).unwrap();
        assert_eq!(r.steps.len(), 2);
        assert_eq!(r.steps[1].extension, "b");
        let bad = Test {
            name: "bad",
            steps: vec![],
            fail: true,
        };
        assert!(plans(&ctx, &[&a, &bad]).is_err());
        assert!(!d.join("a.txt").exists());
        // Two steps for one file are an error too.
        let c = Test {
            name: "c",
            steps: vec![file("a.txt", "c")],
            fail: false,
        };
        let e = resolve(&ctx, &plans(&ctx, &[&a, &c]).unwrap(), false).unwrap_err();
        assert!(e.0.contains("two steps"), "{e}");
    }

    #[test]
    fn paths_must_stay_in_the_repository_and_not_pass_links() {
        let (d, _) = project("paths");
        std::fs::create_dir_all(d.join(".git")).unwrap();
        std::fs::create_dir_all(d.join("sub")).unwrap();
        std::fs::write(d.join("sub").join(MANIFEST_FILE), MANIFEST).unwrap();
        let ctx = ProjectContext::new(&d.join("sub"), "p", MANIFEST.to_string());
        assert_eq!(ctx.boundary, std::fs::canonicalize(&d).unwrap());
        assert!(confine(&ctx, "../.claude/skills/x.md").is_ok());
        for bad in ["../../out.txt", "/etc/x", "", "../.."] {
            assert!(confine(&ctx, bad).is_err(), "{bad}");
        }
        #[cfg(unix)]
        {
            let out = std::env::temp_dir().join(format!("sysml-init-out-{}", std::process::id()));
            std::fs::create_dir_all(&out).unwrap();
            std::os::unix::fs::symlink(&out, d.join("link")).unwrap();
            assert!(confine(&ctx, "../link/x.txt").is_err());
            std::os::unix::fs::symlink(d.join("sub/f"), d.join("sub/ln")).unwrap();
            assert!(confine(&ctx, "ln").is_err());
            let _ = std::fs::remove_dir_all(&out);
        }
    }

    #[test]
    fn a_write_that_fails_says_what_was_written() {
        let (d, _) = project("fail");
        std::fs::write(d.join("block"), "a file").unwrap();
        let files = vec![
            (d.join("ok.txt"), "x".to_string()),
            (d.join("block/inside.txt"), "y".to_string()),
        ];
        let f = write_files(&files).unwrap_err();
        assert_eq!(f.written, vec![d.join("ok.txt")]);
        assert!(f.message().contains("written before it"), "{}", f.message());
    }
}
