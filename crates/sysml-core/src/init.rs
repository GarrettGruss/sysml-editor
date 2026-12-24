//! Extensions register an `init` with the core (D275). The core knows the interface, the steps and
//! the one writer; it names no extension. An extension plans (`ProjectInit::plan` writes nothing)
//! and the core resolves every plan against the disk before anything is written: a file that is
//! there and equal is skipped, one that differs is kept (unless `force`), a dependency
//! that is there is skipped, and one error stops everything. A table gets a first line with a
//! fingerprint of its text; `force` writes a table again only while that fingerprint is right, so
//! what a person changed is never lost.

use crate::manifest::{parse_manifest, MANIFEST_FILE};
use crate::Severity;
use std::path::{Component, Path, PathBuf};
use toml_edit::{DocumentMut, ImDocument, Item, Table};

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
        let root = absolute(root);
        // `.git` is a file in a worktree and in a submodule: each is a repository of its own. A
        // repository that is the home folder (settings kept in git) does not hold the projects
        // below it.
        let home = home();
        let boundary = root
            .ancestors()
            .find(|d| (*d == root || Some(*d) != home.as_deref()) && d.join(".git").exists())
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

/// The home folder of the user (canonical).
pub fn home() -> Option<PathBuf> {
    let v = std::env::var_os(if cfg!(windows) { "USERPROFILE" } else { "HOME" })?;
    (!v.is_empty()).then(|| absolute(Path::new(&v)))
}

/// `p` without `.`, `..` and symbolic links, also for a folder that is not there yet: what exists
/// is canonical, the rest is added by name. Without the `\\?\` prefix of Windows, which git
/// does not read.
pub fn absolute(p: &Path) -> PathBuf {
    let start = if p.is_absolute() {
        PathBuf::new()
    } else {
        std::env::current_dir().unwrap_or_default()
    };
    let mut out = PathBuf::new();
    for c in start.components().chain(p.components()) {
        match c {
            Component::CurDir => {}
            Component::ParentDir => {
                out.pop();
            }
            Component::Normal(n) => {
                out.push(n);
                if let Ok(c) = std::fs::canonicalize(&out) {
                    out = c;
                }
            }
            _ => out.push(c),
        }
    }
    if cfg!(windows) {
        out = PathBuf::from(crate::project::plain_path(&out.to_string_lossy()));
    }
    out
}

/// One thing an init wants done. Paths are relative to the project folder and must stay inside
/// the boundary of the context.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum InitStep {
    /// A new file, never written over one that differs (unless forced).
    WriteFile { path: String, text: String },
    /// A table `[name]` of `sysml.toml` with the comments and `key = value` lines of `text`, which
    /// ends with a key. A table that is there stays, unless forced and nobody edited it since an
    /// init wrote it. Comments and order of the file stay.
    AddTable { name: String, text: String },
    /// `name = "range"` in `[dependencies]`; skipped when the dependency is there. The lock is
    /// written by `sysml lock`.
    AddDependency { name: String, range: String },
    /// A line for the answer; nothing is written.
    Note(String),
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
    /// A file or table that differed and was replaced because of `force`.
    Replace,
    /// `sysml.toml` gets the table or dependency.
    Update,
    /// Already done: nothing to write.
    Unchanged,
    /// A file, or a table that an init wrote and nobody edited, that differs from what the init
    /// writes now: kept, `force` replaces it.
    Differs,
    /// A table that a person wrote or edited: kept, also with `force`.
    Kept,
    /// Text for the user.
    Note,
}

impl StepAction {
    pub fn name(&self) -> &'static str {
        match self {
            StepAction::Create => "create",
            StepAction::Replace => "replace",
            StepAction::Update => "update",
            StepAction::Unchanged => "unchanged",
            StepAction::Differs => "differs",
            StepAction::Kept => "kept",
            StepAction::Note => "note",
        }
    }
}

/// A step of one extension after it was checked against the disk.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct PlannedStep {
    pub extension: String,
    /// `file`, `table`, `dependency` or `note`.
    pub kind: &'static str,
    /// The path (relative to the project folder), the table name, the dependency name or the text
    /// of the note.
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
            Component::Normal(n) if n.eq_ignore_ascii_case(".git") => {
                return Err(bad("is inside .git"))
            }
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
            Ok(m) if cur != abs && !m.is_dir() => {
                return Err(bad(&format!("{} is not a folder", cur.display())))
            }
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

/// `text` with the line ends of `like`: a `sysml.toml` with CRLF keeps it.
pub fn line_ends_of(like: &str, text: &str) -> String {
    let lf = text.replace("\r\n", "\n");
    if like.contains("\r\n") {
        lf.replace('\n', "\r\n")
    } else {
        lf
    }
}

fn fingerprint(text: &str) -> String {
    let lf = text.replace("\r\n", "\n");
    crate::lock::sha256(lf.trim_end().as_bytes())[..6]
        .iter()
        .map(|b| format!("{b:02x}"))
        .collect()
}

/// `[name]`, the line with the fingerprint and the text, without a line end at the end.
fn table_section(who: &str, name: &str, text: &str) -> String {
    format!(
        "[{name}]\n# Written by `sysml {who} init` [{}]. As long as nobody edits this table, `--force` writes it again.\n{}",
        fingerprint(text),
        text.replace("\r\n", "\n").trim_end()
    )
}

/// Where the section of a table that an init wrote is in `text`, from its header to the end of
/// the line of its last key; `None` when a person wrote or edited it. What follows the last key
/// is not part of it.
fn untouched_table(text: &str, name: &str) -> Option<std::ops::Range<usize>> {
    let doc = ImDocument::parse(text).ok()?;
    let table = doc.get(name)?.as_table()?;
    let last = table
        .iter()
        .filter_map(|(_, i)| i.as_value()?.span())
        .map(|s| s.end)
        .max()?;
    let end = text[last..].find('\n').map_or(text.len(), |i| last + i);
    let end = last + text[last..end].trim_end_matches('\r').len();
    let header = format!("[{name}]");
    let mut at = 0;
    for line in text.split_inclusive('\n') {
        let start = at;
        at += line.len();
        if line.trim_end() != header || start > last {
            continue;
        }
        let mark_end = at + text[at..].find('\n')? + 1;
        let mark = text[at..mark_end].strip_prefix("# Written by `sysml ")?;
        let hash = mark.split_once("` [")?.1.split_once(']')?.0;
        let body = text.get(mark_end..end)?;
        return (hash == fingerprint(body)).then_some(start..end);
    }
    None
}

/// Check every plan against the disk and the manifest; nothing is written. With `force` a file
/// that differs is replaced, and a table that an init wrote and nobody edited.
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
    if let Some(d) = parse_manifest(&ctx.manifest)
        .diagnostics
        .iter()
        .find(|d| d.severity == Severity::Error)
    {
        return Err(InitError(format!(
            "{MANIFEST_FILE} has an error, correct it first: {}",
            d.message
        )));
    }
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
                        // A checkout may have changed the line ends; that is no difference.
                        Ok(t) if t.replace("\r\n", "\n") == text.replace("\r\n", "\n") => {
                            StepAction::Unchanged
                        }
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
                    let section = table_section(who, name, text);
                    let part: DocumentMut = section
                        .parse()
                        .map_err(|e| InitError(format!("{who}: table `{name}`: {e}")))?;
                    if part
                        .get(name)
                        .and_then(Item::as_table)
                        .is_none_or(Table::is_empty)
                    {
                        return Err(InitError(format!("{who}: table `{name}` is empty")));
                    }
                    let section = line_ends_of(&new_text, &section);
                    // The text is edited, not the document, so that the rest of the file stays
                    // byte for byte as it was.
                    let changed = if doc.get(name).is_none() {
                        let nl = line_ends_of(&new_text, "\n");
                        let gap = if new_text.is_empty() || new_text.ends_with('\n') {
                            nl.clone()
                        } else {
                            nl.repeat(2)
                        };
                        Ok((format!("{new_text}{gap}{section}{nl}"), StepAction::Update))
                    } else {
                        match untouched_table(&new_text, name) {
                            None => Err(StepAction::Kept),
                            Some(r) if new_text[r.clone()] == section => Err(StepAction::Unchanged),
                            Some(_) if !force => Err(StepAction::Differs),
                            Some(r) => Ok((
                                format!("{}{section}{}", &new_text[..r.start], &new_text[r.end..]),
                                StepAction::Replace,
                            )),
                        }
                    };
                    let action = match changed {
                        Err(kept) => kept,
                        Ok((t, action)) => {
                            doc = t
                                .parse()
                                .map_err(|e| InitError(format!("{MANIFEST_FILE}: {e}")))?;
                            new_text = t;
                            manifest_changed = true;
                            action
                        }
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
                    if doc.get("dependencies").is_some_and(|i| !i.is_table_like()) {
                        return Err(InitError(format!(
                            "{MANIFEST_FILE}: `dependencies` is not a table"
                        )));
                    }
                    let deps = dependencies_table(&mut doc);
                    let action = if deps.contains_key(name) {
                        StepAction::Unchanged
                    } else {
                        deps.insert(name, Item::Value(range.as_str().into()));
                        new_text = line_ends_of(&ctx.manifest, &doc.to_string());
                        manifest_changed = true;
                        StepAction::Update
                    };
                    ("dependency", name.clone(), action)
                }
                InitStep::Note(text) => ("note", text.clone(), StepAction::Note),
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

/// Written beside the file and renamed, so that a full disk never leaves half a `sysml.toml`.
fn write_file(path: &Path, text: &str) -> std::io::Result<()> {
    let dir = path.parent().unwrap_or(Path::new("."));
    std::fs::create_dir_all(dir)?;
    let name = path.file_name().unwrap_or_default().to_string_lossy();
    let tmp = dir.join(format!(".{name}.{}.tmp", std::process::id()));
    let r = std::fs::write(&tmp, text)
        .and_then(|()| match std::fs::metadata(path) {
            Ok(m) => std::fs::set_permissions(&tmp, m.permissions()),
            Err(_) => Ok(()),
        })
        .and_then(|()| std::fs::rename(&tmp, path));
    if r.is_err() {
        let _ = std::fs::remove_file(&tmp);
    }
    r
}

/// The one writer: the files in order, folders made as needed. The caller puts `sysml.toml`
/// last, so that `sysml init` can simply be run again after a failure.
pub fn write_files(files: &[(PathBuf, String)]) -> Result<Vec<PathBuf>, WriteFailure> {
    let mut written = Vec::new();
    for (path, text) in files {
        if let Err(e) = write_file(path, text) {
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
        assert!(
            text.contains("# keep\n\n[extra]\n# Written by `sysml a init` ["),
            "{text}"
        );
        assert!(text.ends_with(" again.\n# why\nkey = 1\n"), "{text}");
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
        assert_eq!(ctx.boundary, absolute(&d));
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

    fn table_plan(text: &str) -> Vec<ExtensionPlan> {
        vec![ExtensionPlan {
            extension: "a".into(),
            steps: vec![InitStep::AddTable {
                name: "extra".into(),
                text: text.into(),
            }],
        }]
    }

    fn step(manifest: &str, text: &str, force: bool) -> (StepAction, Option<String>) {
        // Tests run at the same time: a folder for each call.
        static N: std::sync::atomic::AtomicUsize = std::sync::atomic::AtomicUsize::new(0);
        let n = N.fetch_add(1, std::sync::atomic::Ordering::Relaxed);
        let (_d, mut ctx) = project(&format!("tables{n}"));
        ctx.manifest = manifest.into();
        let r = resolve(&ctx, &table_plan(text), force).unwrap();
        (r.steps[0].action.clone(), r.manifest)
    }

    #[test]
    fn force_writes_a_table_again_only_while_nobody_edited_it() {
        let written = step(MANIFEST, "# why\nkey = 1\n", false).1.unwrap();
        let more = format!("{written}# mine\n\n[format]\nindent = 2\n");
        assert_eq!(step(&more, "key = 2\n", false), (StepAction::Differs, None));
        let (a, t) = step(&more, "key = 2\n", true);
        assert_eq!(a, StepAction::Replace);
        let t = t.unwrap();
        assert!(t.starts_with(MANIFEST), "{t}");
        assert!(!t.contains("# why"), "{t}");
        assert!(
            t.ends_with("key = 2\n# mine\n\n[format]\nindent = 2\n"),
            "{t}"
        );
        // A key, a comment, or a table without the first line: a person's, kept.
        for mine in [
            more.replace("key = 1", "key = 1\nother = 2"),
            more.replace("key = 1", "key = 3"),
            more.replace("# why", "# because"),
            format!("{MANIFEST}\n[extra]\nkey = 1\n"),
            format!("extra = {{ key = 1 }}\n{MANIFEST}"),
            format!("extra.key = 1\n{MANIFEST}"),
        ] {
            assert_eq!(
                step(&mine, "key = 2\n", true),
                (StepAction::Kept, None),
                "{mine}"
            );
        }
    }

    #[test]
    fn line_ends_and_a_missing_last_newline_are_respected() {
        let crlf = MANIFEST.replace('\n', "\r\n");
        let t = step(&crlf, "# why\nkey = 1\n", false).1.unwrap();
        assert!(t.starts_with(&crlf));
        assert_eq!(t.matches('\n').count(), t.matches("\r\n").count(), "{t:?}");
        assert_eq!(step(&t, "# why\nkey = 1\n", false).0, StepAction::Unchanged);
        let again = step(&t, "key = 2\n", true).1.unwrap();
        assert_eq!(
            again.matches('\n').count(),
            again.matches("\r\n").count(),
            "{again:?}"
        );
        let t = step(MANIFEST.trim_end(), "key = 1\n", false).1.unwrap();
        assert!(t.contains("# keep\n\n[extra]\n"), "{t}");
        // A dependency goes through the document; CRLF stays too.
        let (_d, mut ctx) = project("crlf-dep");
        ctx.manifest = crlf;
        let plan = ExtensionPlan {
            extension: "a".into(),
            steps: vec![InitStep::AddDependency {
                name: "dodaf".into(),
                range: "^2.0.0".into(),
            }],
        };
        let t = resolve(&ctx, &[plan], false).unwrap().manifest.unwrap();
        assert_eq!(t.matches('\n').count(), t.matches("\r\n").count(), "{t:?}");
    }

    #[test]
    fn a_manifest_with_an_error_is_not_touched() {
        let (_d, mut ctx) = project("bad");
        ctx.manifest = "[project]\nname = 3\n".into();
        let e = resolve(&ctx, &table_plan("key = 1\n"), false).unwrap_err();
        assert!(e.0.contains("correct it first"), "{e}");
    }

    #[test]
    fn worktrees_and_folders_that_are_not_there_yet() {
        let (d, _) = project("gitfile");
        // A worktree or submodule: `.git` is a file, below a repository.
        std::fs::create_dir_all(d.join(".git")).unwrap();
        std::fs::create_dir_all(d.join("wt/arch")).unwrap();
        std::fs::write(d.join("wt/.git"), "gitdir: elsewhere\n").unwrap();
        let ctx = ProjectContext::new(&d.join("wt/arch"), "p", String::new());
        assert_eq!(ctx.boundary, absolute(&d.join("wt")));
        assert_eq!(ctx.root_in_boundary(), "arch");
        assert!(confine(&ctx, "../../x.txt").is_err());
        assert!(confine(&ctx, "../.git/hooks/x").is_err());
        let ctx = ProjectContext::new(&d.join("no/../new/deep"), "p", String::new());
        assert_eq!(ctx.root_in_boundary(), "new/deep");
        // A file where a folder is needed is found before anything is written.
        std::fs::write(d.join("block"), "x").unwrap();
        let ctx = ProjectContext::new(&d, "p", String::new());
        assert!(confine(&ctx, "block/a.txt").is_err());
    }
}
