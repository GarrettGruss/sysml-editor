//! Keeps the files that only belong to one machine out of git: the discovery records, the local
//! hash file `ids.local.json` and the ID backups.
//!
//! In a git repository the patterns go to `info/exclude` of the repository, which is never
//! tracked, so a fresh clone followed by any `sysml` command leaves `git status` empty. Without a
//! repository (or one that cannot be found) `.sysml/.gitignore` is written instead, once.

use std::path::{Path, PathBuf};

/// The file names (inside `.sysml/`) that are local to one machine.
pub const LOCAL_PATTERNS: [&str; 4] = [
    "server.json",
    "server.*.json",
    "ids.local.json",
    "ids.json.bak*",
];

/// The `info/exclude` file of the repository that holds `dir`, if there is one.
fn exclude_file(dir: &Path) -> Option<PathBuf> {
    let abs = std::fs::canonicalize(dir).ok()?;
    for d in abs.ancestors() {
        let g = d.join(".git");
        if g.is_dir() {
            return Some(g.join("info").join("exclude"));
        }
        if g.is_file() {
            // A worktree or submodule: `gitdir: <path>`, and `commondir` names the shared part.
            let t = std::fs::read_to_string(&g).ok()?;
            let gd = d.join(t.trim().strip_prefix("gitdir:")?.trim());
            let common = std::fs::read_to_string(gd.join("commondir"))
                .map(|c| gd.join(c.trim()))
                .unwrap_or(gd);
            return Some(common.join("info").join("exclude"));
        }
    }
    None
}

/// Make sure git ignores the local files of the `.sysml` folder `dir`. Failing is no error.
pub fn ensure_ignored(dir: &Path) {
    match exclude_file(dir) {
        Some(p) => {
            let text = std::fs::read_to_string(&p).unwrap_or_default();
            let missing: Vec<String> = LOCAL_PATTERNS
                .iter()
                .map(|n| format!("**/.sysml/{n}"))
                .filter(|l| !text.lines().any(|t| t.trim() == l))
                .collect();
            if missing.is_empty() {
                return;
            }
            let nl = if text.is_empty() || text.ends_with('\n') {
                ""
            } else {
                "\n"
            };
            if let Some(parent) = p.parent() {
                let _ = std::fs::create_dir_all(parent);
            }
            let _ = std::fs::write(&p, format!("{text}{nl}{}\n", missing.join("\n")));
        }
        None => {
            let p = dir.join(".gitignore");
            if !p.exists() {
                let _ = std::fs::write(p, format!("{}\n", LOCAL_PATTERNS.join("\n")));
            }
        }
    }
}
