//! The extensions that register an `init` with the core (D275). `registry` is the one list: the
//! names accepted by `--with`/`--without`, `sysml <name> init` and the help come from it.

use crate::check_cmd::{io_error, usage};
use crate::commands::Outcome;
use crate::envelope::EXIT_OK;
use serde_json::{json, Value};
use std::path::{Path, PathBuf};
use sysml_core::init::{
    resolve, write_files, ExtensionPlan, ProjectContext, ProjectInit, Resolved, StepAction,
};
use sysml_core::manifest::MANIFEST_FILE;

/// One line for each extension, in the order they run.
pub fn registry() -> Vec<Box<dyn ProjectInit>> {
    vec![Box::new(sysml_physical::init::PhysicalInit)]
}

pub fn names(reg: &[Box<dyn ProjectInit>]) -> String {
    reg.iter().map(|e| e.name()).collect::<Vec<_>>().join(", ")
}

/// The commands that set up an extension in a project that exists.
pub fn commands(reg: &[Box<dyn ProjectInit>]) -> String {
    reg.iter()
        .map(|e| format!("`sysml {} init`", e.name()))
        .collect::<Vec<_>>()
        .join(", ")
}

/// The extensions that run: those that fit and are not left out, plus the ones asked for.
pub fn select<'a>(
    reg: &'a [Box<dyn ProjectInit>],
    ctx: &ProjectContext,
    with: &[String],
    without: &[String],
) -> Result<Vec<&'a dyn ProjectInit>, String> {
    for n in with.iter().chain(without) {
        if !reg.iter().any(|e| e.name() == n) {
            return Err(format!(
                "`{n}` is not an extension with an init; the extensions are: {}.",
                names(reg)
            ));
        }
    }
    if let Some(n) = with.iter().find(|n| without.contains(n)) {
        return Err(format!("`{n}` is named in --with and in --without."));
    }
    Ok(reg
        .iter()
        .map(|b| b.as_ref())
        .filter(|e| {
            with.iter().any(|n| n == e.name())
                || (e.fits(ctx) && !without.iter().any(|n| n == e.name()))
        })
        .collect())
}

/// Plan every extension; the first error stops everything.
pub fn plan_all(
    ctx: &ProjectContext,
    exts: &[&dyn ProjectInit],
) -> Result<Vec<ExtensionPlan>, String> {
    exts.iter()
        .map(|e| {
            e.plan(ctx)
                .map(|steps| ExtensionPlan {
                    extension: e.name().to_string(),
                    steps,
                })
                .map_err(|err| format!("{}: {err}", e.name()))
        })
        .collect()
}

/// The `extensions` of the JSON answer.
pub fn json_of(exts: &[&dyn ProjectInit], r: &Resolved) -> Value {
    Value::Array(
        exts.iter()
            .map(|e| {
                let steps: Vec<Value> = r
                    .steps
                    .iter()
                    .filter(|s| s.extension == e.name())
                    .map(|s| json!({"kind": s.kind, "target": s.target, "action": s.action.name()}))
                    .collect();
                json!({"name": e.name(), "summary": e.summary(), "steps": steps})
            })
            .collect(),
    )
}

/// The lines that tell the user what the extensions did or would do.
pub fn text_of(exts: &[&dyn ProjectInit], r: &Resolved, dry_run: bool) -> Vec<String> {
    let mut out = Vec::new();
    for e in exts {
        out.push(format!("{}: {}", e.name(), e.summary()));
        for s in r.steps.iter().filter(|s| s.extension == e.name()) {
            let what = match (&s.action, dry_run) {
                (StepAction::Create, false) => "created file",
                (StepAction::Create, true) => "would create file",
                (StepAction::Replace, false) => "replaced file",
                (StepAction::Replace, true) => "would replace file",
                (StepAction::Update, false) => "added to sysml.toml:",
                (StepAction::Update, true) => "would add to sysml.toml:",
                (StepAction::Unchanged, _) => "already done:",
                (StepAction::Differs, _) => {
                    "kept, differs from what init writes (--force replaces it):"
                }
            };
            let target = match s.kind {
                "table" => format!("[{}]", s.target),
                "dependency" => format!("dependency {}", s.target),
                _ => s.target.clone(),
            };
            out.push(format!("  {what} {target}"));
        }
    }
    out
}

/// `sysml <name> init`: one extension in a project that exists.
pub fn run_extension(
    reg: &[Box<dyn ProjectInit>],
    ws: &Path,
    name: &str,
    force: bool,
    dry_run: bool,
) -> Outcome {
    let Some(ext) = reg.iter().find(|e| e.name() == name) else {
        return usage(format!(
            "`{name}` has no init; the extensions are: {}.",
            names(reg)
        ));
    };
    let manifest_path = ws.join(MANIFEST_FILE);
    let Ok(text) = std::fs::read_to_string(&manifest_path) else {
        return usage(format!(
            "No {MANIFEST_FILE} in {}. Run `sysml init` to create the project.",
            ws.display()
        ));
    };
    let project = sysml_core::manifest::parse_manifest(&text);
    let pname = project
        .manifest
        .as_ref()
        .map(|m| m.project.name.clone())
        .unwrap_or_default();
    let ctx = ProjectContext::new(ws, &pname, text);
    let exts: Vec<&dyn ProjectInit> = vec![ext.as_ref()];
    let plans = match plan_all(&ctx, &exts) {
        Ok(p) => p,
        Err(e) => return usage(e),
    };
    let r = match resolve(&ctx, &plans, force) {
        Ok(r) => r,
        Err(e) => return usage(e.0),
    };
    let mut files: Vec<(PathBuf, String)> = Vec::new();
    if let Some(m) = &r.manifest {
        files.push((ctx.root.join(MANIFEST_FILE), m.clone()));
    }
    files.extend(r.writes.iter().cloned());
    if !dry_run {
        if let Err(f) = write_files(&files) {
            return io_error(f.message());
        }
    }
    let mut lines = text_of(&exts, &r, dry_run);
    if files.is_empty() {
        lines.push("Nothing to do.".to_string());
    }
    Outcome {
        exit: EXIT_OK,
        data: json!({
            "root": ctx.root.to_string_lossy(),
            "dryRun": dry_run,
            "extensions": json_of(&exts, &r),
        }),
        diagnostics: vec![],
        error: None,
        text: lines.join("\n"),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use sysml_core::init::{InitError, InitStep};

    /// An extension made for the test: proves that a second one can be registered.
    struct Second;
    impl ProjectInit for Second {
        fn name(&self) -> &'static str {
            "second"
        }
        fn summary(&self) -> &'static str {
            "Write a file"
        }
        fn fits(&self, _: &ProjectContext) -> bool {
            true
        }
        fn plan(&self, _: &ProjectContext) -> Result<Vec<InitStep>, InitError> {
            Ok(vec![InitStep::WriteFile {
                path: ".second/note.txt".into(),
                text: "hi\n".into(),
            }])
        }
    }
    struct Broken;
    impl ProjectInit for Broken {
        fn name(&self) -> &'static str {
            "broken"
        }
        fn summary(&self) -> &'static str {
            "Fails"
        }
        fn fits(&self, _: &ProjectContext) -> bool {
            true
        }
        fn plan(&self, _: &ProjectContext) -> Result<Vec<InitStep>, InitError> {
            Err(InitError("cannot".into()))
        }
    }

    fn reg(extra: Vec<Box<dyn ProjectInit>>) -> Vec<Box<dyn ProjectInit>> {
        let mut r = registry();
        r.extend(extra);
        r
    }

    fn dir(tag: &str) -> PathBuf {
        let d = std::env::temp_dir().join(format!("sysml-extinit-{}-{tag}", std::process::id()));
        let _ = std::fs::remove_dir_all(&d);
        std::fs::create_dir_all(&d).unwrap();
        d
    }

    fn opts<'a>(
        registry: Vec<Box<dyn ProjectInit>>,
        with: &'a [String],
        without: &'a [String],
    ) -> crate::project_cmd::InitExtensions<'a> {
        crate::project_cmd::InitExtensions {
            registry,
            with,
            without,
            dry_run: false,
        }
    }

    #[test]
    fn a_second_extension_runs_with_init_and_its_name_is_accepted() {
        let d = dir("second");
        let o = crate::project_cmd::init(
            &d,
            None,
            false,
            false,
            &opts(reg(vec![Box::new(Second)]), &[], &[]),
        );
        assert_eq!(o.exit, 0, "{:?}", o.error);
        assert_eq!(
            std::fs::read_to_string(d.join(".second/note.txt")).unwrap(),
            "hi\n"
        );
        assert_eq!(o.data["extensions"][0]["name"], "second");
        // `sysml second init` in the project that exists: nothing left to do.
        let o = run_extension(&reg(vec![Box::new(Second)]), &d, "second", false, false);
        assert_eq!(o.data["extensions"][0]["steps"][0]["action"], "unchanged");
        // --without leaves it out.
        let d2 = dir("without");
        let w = ["second".to_string()];
        let o = crate::project_cmd::init(
            &d2,
            None,
            false,
            false,
            &opts(reg(vec![Box::new(Second)]), &[], &w),
        );
        assert_eq!(o.exit, 0);
        assert!(!d2.join(".second").exists());
    }

    #[test]
    fn an_error_in_one_plan_writes_nothing_not_even_the_manifest() {
        let d = dir("broken");
        let o = crate::project_cmd::init(
            &d,
            None,
            false,
            false,
            &opts(reg(vec![Box::new(Second), Box::new(Broken)]), &[], &[]),
        );
        assert_eq!(o.exit, 2);
        assert!(o.error.unwrap().contains("broken: cannot"));
        assert_eq!(std::fs::read_dir(&d).unwrap().count(), 0);
    }

    #[test]
    fn a_write_that_fails_halfway_says_what_was_written() {
        let d = dir("halfway");
        // `.second` is a file, so the folder of the note cannot be made.
        std::fs::write(d.join(".second"), "in the way").unwrap();
        let o = crate::project_cmd::init(
            &d,
            None,
            false,
            false,
            &opts(reg(vec![Box::new(Second)]), &[], &[]),
        );
        assert_eq!(o.exit, 3);
        let e = o.error.unwrap();
        assert!(
            e.contains("written before it") && e.contains("sysml.toml"),
            "{e}"
        );
    }
}
