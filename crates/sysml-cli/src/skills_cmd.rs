//! `sysml skills`: install the agent skills embedded in the binary (replaces the Node `cli/` install).

use crate::commands::Outcome;
use crate::envelope::{EXIT_FINDINGS, EXIT_IO, EXIT_OK};
use serde_json::json;
use std::path::{Path, PathBuf};

/// The bundled skills: (name, SKILL.md text), embedded from `src/skills`.
pub const SKILLS: [(&str, &str); 6] = [
    (
        "sysml-dodaf",
        include_str!("../../../src/skills/sysml-dodaf/SKILL.md"),
    ),
    (
        "sysml-dodaf-reference",
        include_str!("../../../src/skills/sysml-dodaf-reference/SKILL.md"),
    ),
    (
        "sysml-modeling",
        include_str!("../../../src/skills/sysml-modeling/SKILL.md"),
    ),
    (
        "sysml-planning",
        include_str!("../../../src/skills/sysml-planning/SKILL.md"),
    ),
    (
        "sysml-tutor",
        include_str!("../../../src/skills/sysml-tutor/SKILL.md"),
    ),
    (
        "sysml-ui-testing",
        include_str!("../../../src/skills/sysml-ui-testing/SKILL.md"),
    ),
];

fn fail(exit: i32, msg: String) -> Outcome {
    Outcome {
        exit,
        data: json!({ "installed": [], "skipped": [] }),
        diagnostics: vec![],
        error: Some(msg),
        text: String::new(),
    }
}

/// Target folder: `-d DIR`, else `./.claude/skills` with `-p`, else `~/.claude/skills`.
pub fn target(
    project: bool,
    dir: Option<&Path>,
    cwd: &Path,
    home: Option<PathBuf>,
) -> Result<PathBuf, String> {
    if let Some(d) = dir {
        return Ok(cwd.join(d));
    }
    if project {
        return Ok(cwd.join(".claude").join("skills"));
    }
    home.map(|h| h.join(".claude").join("skills"))
        .ok_or_else(|| "cannot find the home folder; use -p or -d".to_string())
}

pub fn run(project: bool, dir: Option<&Path>, force: bool, dry_run: bool) -> Outcome {
    let cwd = std::env::current_dir().unwrap_or_default();
    let home = std::env::var_os("HOME")
        .or_else(|| std::env::var_os("USERPROFILE"))
        .map(PathBuf::from);
    match target(project, dir, &cwd, home) {
        Ok(t) => install(&t, force, dry_run),
        Err(e) => fail(EXIT_IO, e),
    }
}

pub fn install(target: &Path, force: bool, dry_run: bool) -> Outcome {
    let mut installed = Vec::new();
    let mut skipped = Vec::new();
    let mut refused = Vec::new();
    for (name, body) in SKILLS {
        let dest = target.join(name);
        match std::fs::read_to_string(dest.join("SKILL.md")) {
            Ok(old) if old == body => skipped.push(name),
            _ if dest.exists() && !force => refused.push(name),
            _ => installed.push(name),
        }
    }
    if !refused.is_empty() {
        return fail(
            EXIT_FINDINGS,
            format!(
                "{} already in {} and differ from the bundled version (use -f to overwrite)",
                refused.join(", "),
                target.display()
            ),
        );
    }
    let dry = if dry_run { "would " } else { "" };
    let mut text = String::new();
    for name in &installed {
        let dest = target.join(name);
        if !dry_run {
            let body = SKILLS.iter().find(|s| s.0 == *name).unwrap().1;
            let res = match std::fs::remove_dir_all(&dest) {
                Err(e) if e.kind() != std::io::ErrorKind::NotFound => Err(e),
                _ => std::fs::create_dir_all(&dest)
                    .and_then(|_| std::fs::write(dest.join("SKILL.md"), body)),
            };
            if let Err(e) = res {
                return fail(EXIT_IO, format!("cannot write {}: {e}", dest.display()));
            }
        }
        text.push_str(&format!("{dry}install {name} -> {}\n", dest.display()));
    }
    for name in &skipped {
        text.push_str(&format!("{dry}skip {name} (up to date)\n"));
    }
    Outcome {
        exit: EXIT_OK,
        data: json!({ "installed": installed, "skipped": skipped }),
        diagnostics: vec![],
        error: None,
        text: text.trim_end().to_string(),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn install_skip_refuse_force_and_dry_run() {
        let t = std::env::temp_dir().join(format!("sysml-skills-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&t);
        let dry = install(&t, false, true);
        assert_eq!(
            dry.data["installed"].as_array().unwrap().len(),
            SKILLS.len()
        );
        assert!(!t.exists());
        let first = install(&t, false, false);
        assert_eq!(first.exit, 0);
        assert!(t.join("sysml-modeling/SKILL.md").exists());
        let again = install(&t, false, false);
        assert_eq!(
            again.data["skipped"].as_array().unwrap().len(),
            SKILLS.len()
        );
        std::fs::write(t.join("sysml-tutor/SKILL.md"), "edited").unwrap();
        let refused = install(&t, false, false);
        assert_eq!(refused.exit, EXIT_FINDINGS);
        assert!(refused.error.unwrap().contains("sysml-tutor"));
        let forced = install(&t, true, false);
        assert_eq!(forced.data["installed"], json!(["sysml-tutor"]));
        assert_eq!(
            std::fs::read_to_string(t.join("sysml-tutor/SKILL.md")).unwrap(),
            SKILLS[4].1
        );
        let _ = std::fs::remove_dir_all(&t);
    }

    #[test]
    fn target_choice() {
        let cwd = Path::new("/w");
        let home = Some(PathBuf::from("/h"));
        assert_eq!(
            target(true, None, cwd, home.clone()).unwrap(),
            Path::new("/w/.claude/skills")
        );
        assert_eq!(
            target(false, None, cwd, home.clone()).unwrap(),
            Path::new("/h/.claude/skills")
        );
        assert_eq!(
            target(false, Some(Path::new("x")), cwd, home).unwrap(),
            Path::new("/w/x")
        );
        assert!(target(false, None, cwd, None).is_err());
    }
}
