//! Keeps the files of `.sysml/` that only belong to one machine out of git: the discovery records,
//! the local hash file `ids.local.json` and the ID backups. `.sysml/.gitignore` lists them and
//! itself, so git shows nothing new in the project and nothing outside `.sysml/` is touched.

use std::path::Path;

/// What `.sysml/.gitignore` lists: itself, then the files that are local to one machine.
const PATTERNS: [&str; 5] = [
    ".gitignore",
    "server.json",
    "server.*.json",
    "ids.local.json",
    "ids.json.bak*",
];

/// `name` matches the glob `pat`, in which `*` stands for any text.
fn matches(pat: &str, name: &str) -> bool {
    match pat.split_once('*') {
        None => pat == name,
        Some((start, rest)) => name.strip_prefix(start).is_some_and(|n| {
            (0..=n.len()).any(|i| n.is_char_boundary(i) && matches(rest, &n[i..]))
        }),
    }
}

/// Make sure git ignores the file `name` of the `.sysml` folder `dir`; call it before the file is
/// written. A `.gitignore` that has a line for `name` (also `!name`) stays as it is. One that has
/// none (committed, or left by 0.14.0) gets the missing lines. Failing is no error.
pub fn ensure_ignored(dir: &Path, name: &str) {
    let path = dir.join(".gitignore");
    let text = match std::fs::read_to_string(&path) {
        Ok(t) => t,
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => String::new(),
        Err(_) => return,
    };
    let pattern = |l: &str| {
        let l = l.trim();
        let l = l.strip_prefix('!').unwrap_or(l);
        l.strip_prefix('/').unwrap_or(l).to_string()
    };
    let have: Vec<String> = text.lines().map(pattern).collect();
    if have.iter().any(|p| matches(p, name)) {
        return;
    }
    let mut out = text;
    if !out.is_empty() && !out.ends_with('\n') {
        out.push('\n');
    }
    for p in PATTERNS.iter().filter(|p| !have.iter().any(|h| h == *p)) {
        out.push_str(p);
        out.push('\n');
    }
    let _ = super::sidecar::write_atomic(&path, out.as_bytes());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn writes_once_and_completes_a_file_that_lacks_the_name() {
        let dir =
            std::env::temp_dir().join(format!("sysml-ign-{}", crate::ids::mint_id().unwrap()));
        let p = dir.join(".gitignore");
        let all = PATTERNS.join("\n") + "\n";
        ensure_ignored(&dir, "ids.local.json");
        assert_eq!(std::fs::read_to_string(&p).unwrap(), all);
        // (text before, text after)
        for (old, new) in [
            (
                "server.json\nserver.*.json\n",
                "server.json\nserver.*.json\n.gitignore\nids.local.json\nids.json.bak*\n",
            ),
            ("/ids.local.json", "/ids.local.json"),
            ("*\n!ids.json\n", "*\n!ids.json\n"),
            ("*.local.json\n", "*.local.json\n"),
            ("!ids.local.json\n", "!ids.local.json\n"),
        ] {
            std::fs::write(&p, old).unwrap();
            ensure_ignored(&dir, "ids.local.json");
            assert_eq!(std::fs::read_to_string(&p).unwrap(), new, "{old}");
        }
        std::fs::remove_dir_all(&dir).unwrap();
    }
}
