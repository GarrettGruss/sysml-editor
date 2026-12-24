//! `sysml planning init` and the part of `sysml init` for planning (D275): the skill
//! `sysml-planning` goes to `.claude/skills/` at the root of the git repository that holds the
//! project, or into the project folder when there is no repository. The skill is committed, so
//! every person and every agent of the project reads the same text.
//!
//! The core decides what happens to a file that is there: equal is skipped, different is kept and
//! reported, `--force` replaces it. A copy that the user keeps in `~/.claude/skills` is never
//! touched; when it differs, the answer says that it is read before the one of the project.

use sysml_core::init::{home, InitError, InitStep, ProjectContext, ProjectInit};

/// The text of the skill; the one source is `src/skills/sysml-planning/SKILL.md`.
pub const SKILL: &str = include_str!("../../../src/skills/sysml-planning/SKILL.md");

/// Where the skill goes, from the project folder.
const SKILL_PATH: &str = ".claude/skills/sysml-planning/SKILL.md";

#[derive(Default)]
pub struct PlanningInit;

/// `..` for each folder between the git repository and the project folder.
fn path_in(ctx: &ProjectContext) -> String {
    let inside = ctx.root_in_boundary();
    if inside.is_empty() {
        SKILL_PATH.to_string()
    } else {
        format!(
            "{}/{SKILL_PATH}",
            vec![".."; inside.split('/').count()].join("/")
        )
    }
}

impl ProjectInit for PlanningInit {
    fn name(&self) -> &'static str {
        "planning"
    }
    fn summary(&self) -> &'static str {
        "Write the skill sysml-planning to .claude/skills/ of the repository"
    }
    fn fits(&self, _project: &ProjectContext) -> bool {
        true
    }
    fn plan(&self, project: &ProjectContext) -> Result<Vec<InitStep>, InitError> {
        Ok(steps(project, home()))
    }
}

fn steps(project: &ProjectContext, home: Option<std::path::PathBuf>) -> Vec<InitStep> {
    {
        let mut steps = vec![InitStep::WriteFile {
            path: path_in(project),
            text: SKILL.to_string(),
        }];
        if let Some(h) = home {
            let personal = h.join(SKILL_PATH);
            // The folder of the project is the home folder: the same file.
            if personal != project.boundary.join(SKILL_PATH) {
                if let Ok(t) = std::fs::read_to_string(&personal) {
                    if t.replace("\r\n", "\n") != SKILL.replace("\r\n", "\n") {
                        steps.push(InitStep::Note(format!(
                            "{} differs from this version and is read before the skill of the project; update it with `sysml skills -f` or remove it",
                            personal.display()
                        )));
                    }
                }
            }
        }
        steps
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs;
    use sysml_core::init::{resolve, ExtensionPlan, StepAction};

    fn ctx(dir: &std::path::Path) -> ProjectContext {
        ProjectContext::new(
            dir,
            "p",
            "[project]\nname = \"p\"\nversion = \"0.1.0\"\n".into(),
        )
    }

    fn plan(c: &ProjectContext) -> Vec<ExtensionPlan> {
        vec![ExtensionPlan {
            extension: "planning".into(),
            steps: PlanningInit.plan(c).unwrap(),
        }]
    }

    #[test]
    fn the_skill_has_name_and_is_not_long() {
        assert!(SKILL.starts_with("---\nname: sysml-planning\n"));
        assert!(SKILL.split_whitespace().count() <= 900 + 40); // 900 words of text, plus the header
    }

    #[test]
    fn fits_every_project_and_goes_to_the_repository_root() {
        let d = tempfile::tempdir().unwrap();
        fs::create_dir_all(d.path().join("model")).unwrap();
        fs::create_dir(d.path().join(".git")).unwrap();
        let c = ctx(&d.path().join("model"));
        assert!(PlanningInit.fits(&c));
        let r = resolve(&c, &plan(&c), false).unwrap();
        assert_eq!(r.writes.len(), 1);
        assert_eq!(
            r.writes[0].0,
            c.boundary.join(".claude/skills/sysml-planning/SKILL.md")
        );
        assert_eq!(r.steps[0].action, StepAction::Create);
    }

    #[test]
    fn a_personal_copy_that_differs_is_named_and_never_touched() {
        let d = tempfile::tempdir().unwrap();
        let h = tempfile::tempdir().unwrap();
        let c = ctx(d.path());
        let mine = h.path().join(SKILL_PATH);
        fs::create_dir_all(mine.parent().unwrap()).unwrap();
        fs::write(&mine, "mine").unwrap();
        let s = steps(&c, Some(h.path().to_path_buf()));
        assert!(
            matches!(&s[1], InitStep::Note(n) if n.contains("read before")),
            "{s:?}"
        );
        fs::write(&mine, SKILL).unwrap();
        assert_eq!(steps(&c, Some(h.path().to_path_buf())).len(), 1);
        assert_eq!(steps(&c, None).len(), 1);
        assert_eq!(fs::read_to_string(&mine).unwrap(), SKILL);
    }

    #[test]
    fn without_a_repository_it_goes_to_the_project_folder() {
        let d = tempfile::tempdir().unwrap();
        let c = ctx(d.path());
        let r = resolve(&c, &plan(&c), false).unwrap();
        assert_eq!(
            r.writes[0].0,
            c.root.join(".claude/skills/sysml-planning/SKILL.md")
        );
    }

    #[test]
    fn equal_is_skipped_other_version_is_kept_and_force_replaces() {
        let d = tempfile::tempdir().unwrap();
        let c = ctx(d.path());
        let f = c.root.join(SKILL_PATH);
        fs::create_dir_all(f.parent().unwrap()).unwrap();
        fs::write(&f, SKILL).unwrap();
        let r = resolve(&c, &plan(&c), false).unwrap();
        assert!(r.writes.is_empty());
        assert_eq!(r.steps[0].action, StepAction::Unchanged);
        fs::write(&f, "an older version").unwrap();
        let r = resolve(&c, &plan(&c), false).unwrap();
        assert!(r.writes.is_empty());
        assert_eq!(r.steps[0].action, StepAction::Differs);
        let r = resolve(&c, &plan(&c), true).unwrap();
        assert_eq!(r.writes.len(), 1);
        assert_eq!(r.steps[0].action, StepAction::Replace);
    }
}
