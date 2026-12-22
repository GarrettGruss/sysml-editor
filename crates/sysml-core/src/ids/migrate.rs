//! Division of a shared `.sysml/ids.json` among the open projects (D245).
//!
//! An ID file written before projects had models of their own holds the entries of every root of
//! the workspace. Loading divides it: the entries of one file move together to the ID file of the
//! project the file belongs to. Nothing is lost: the old file is copied to `ids.json.bak` first,
//! the targets are written before the old file is trimmed, and a crash or a failure between two
//! steps leaves every entry in at least one file, so the next load finishes the work.

use super::sidecar::Sidecar;
use std::collections::{BTreeMap, BTreeSet};
use std::path::{Path, PathBuf};

/// Where the entries of one file go.
pub struct Route {
    /// Index into the targets given to [`migrate`].
    pub target: usize,
    /// The file as the target's ID file stores it.
    pub file: String,
}

/// A step that has just finished (a test can stop the run after it, as a crash would).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Step {
    Backup,
    Target(usize),
    Source,
}

#[derive(Debug, Default, PartialEq, Eq)]
pub struct Outcome {
    /// Entries (elements and tombstones) written to a target and removed from the old file.
    pub moved: usize,
    /// Entries dropped because the target already had entries for their file.
    pub dropped: usize,
    /// Targets that could not be written, with the reason; their entries stay in the old file.
    pub failed: Vec<(usize, String)>,
}

/// Divide the ID file at `source_root` among the `targets` (project roots). `route` names the
/// target of an entry's `file`, or `None` when the file stays (it belongs to the source's own
/// project, or to no open project). `after` is called after each step; returning `true` stops
/// the run there with an error, which is how the tests simulate a crash.
pub fn migrate(
    source_root: &Path,
    targets: &[PathBuf],
    route: &dyn Fn(&str) -> Option<Route>,
    after: &mut dyn FnMut(Step) -> bool,
) -> Result<Outcome, String> {
    let src = Sidecar::path_for(source_root);
    if !src.exists() {
        return Ok(Outcome::default());
    }
    let (old, _warnings) = Sidecar::load(&src, source_root)?;
    // old file -> (target, new file), for every file with an entry that has to move
    let mut groups: BTreeMap<String, (usize, String)> = BTreeMap::new();
    let files = old
        .elements
        .values()
        .map(|e| &e.file)
        .chain(old.tombstones.values().map(|t| &t.entry.file));
    for f in files {
        if !groups.contains_key(f) {
            if let Some(r) = route(f) {
                if r.target < targets.len() {
                    groups.insert(f.clone(), (r.target, r.file));
                }
            }
        }
    }
    if groups.is_empty() {
        return Ok(Outcome::default());
    }
    let bak = src.with_file_name("ids.json.bak");
    if !bak.exists() {
        std::fs::copy(&src, &bak).map_err(|e| format!("{}: {e}", bak.display()))?;
    }
    if after(Step::Backup) {
        return Err("interrupted after the backup".into());
    }
    let mut out = Outcome::default();
    let mut done: BTreeSet<String> = BTreeSet::new();
    for (ti, root) in targets.iter().enumerate() {
        let mine: Vec<(&String, &String)> = groups
            .iter()
            .filter(|(_, (t, _))| *t == ti)
            .map(|(old_file, (_, new_file))| (old_file, new_file))
            .collect();
        if mine.is_empty() {
            continue;
        }
        let tpath = Sidecar::path_for(root);
        let mut sc = match Sidecar::load(&tpath, root) {
            Ok((sc, _)) => sc,
            Err(e) => {
                out.failed.push((ti, e));
                continue;
            }
        };
        let has_entries: BTreeSet<String> = sc
            .elements
            .values()
            .map(|e| e.file.clone())
            .chain(sc.tombstones.values().map(|t| t.entry.file.clone()))
            .collect();
        let mut finished: Vec<&String> = Vec::new();
        let (mut moved, mut dropped) = (0, 0);
        let mut changed = false;
        for (old_file, new_file) in mine {
            let n = old
                .elements
                .values()
                .filter(|e| &e.file == old_file)
                .count()
                + old
                    .tombstones
                    .values()
                    .filter(|t| &t.entry.file == old_file)
                    .count();
            if has_entries.contains(new_file) {
                // The target's own entries win (D245 rule 2).
                dropped += n;
                finished.push(old_file);
                continue;
            }
            let clash = old
                .elements
                .iter()
                .filter(|(_, e)| &e.file == old_file)
                .map(|(id, _)| id)
                .chain(
                    old.tombstones
                        .iter()
                        .filter(|(_, t)| &t.entry.file == old_file)
                        .map(|(id, _)| id),
                )
                .any(|id| sc.elements.contains_key(id) || sc.tombstones.contains_key(id));
            if clash {
                // The same ID names another file there: keep these entries where they are.
                continue;
            }
            for (id, e) in old.elements.iter().filter(|(_, e)| &e.file == old_file) {
                let mut e = e.clone();
                e.file = new_file.clone();
                sc.elements.insert(id.clone(), e);
            }
            for (id, t) in old
                .tombstones
                .iter()
                .filter(|(_, t)| &t.entry.file == old_file)
            {
                let mut t = t.clone();
                t.entry.file = new_file.clone();
                sc.tombstones.insert(id.clone(), t);
            }
            moved += n;
            changed = true;
            finished.push(old_file);
        }
        if changed {
            if let Err(e) = sc.save(&tpath) {
                out.failed.push((ti, format!("{}: {e}", tpath.display())));
                continue;
            }
        }
        out.moved += moved;
        out.dropped += dropped;
        done.extend(finished.into_iter().cloned());
        if after(Step::Target(ti)) {
            return Err(format!("interrupted after target {ti}"));
        }
    }
    if !done.is_empty() {
        let mut rest = old;
        rest.elements.retain(|_, e| !done.contains(&e.file));
        rest.tombstones.retain(|_, t| !done.contains(&t.entry.file));
        rest.save(&src)
            .map_err(|e| format!("{}: {e}", src.display()))?;
        if after(Step::Source) {
            return Err("interrupted after the old file".into());
        }
    }
    Ok(out)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::ids::sidecar::Entry;

    fn entry(file: &str, name: &str) -> Entry {
        Entry {
            file: file.into(),
            path: vec![name.into()],
            kind: "package".into(),
            ordinal: 0,
            content_hash: "h".into(),
        }
    }

    struct Fx {
        dir: PathBuf,
    }
    impl Fx {
        fn new(tag: &str) -> Fx {
            let dir = std::env::temp_dir().join(format!(
                "sysml-migrate-{tag}-{}-{:x}",
                std::process::id(),
                std::time::SystemTime::now()
                    .duration_since(std::time::UNIX_EPOCH)
                    .unwrap()
                    .as_nanos()
            ));
            std::fs::create_dir_all(dir.join("a")).unwrap();
            std::fs::create_dir_all(dir.join("b")).unwrap();
            Fx { dir }
        }
        fn a(&self) -> PathBuf {
            self.dir.join("a")
        }
        fn b(&self) -> PathBuf {
            self.dir.join("b")
        }
    }
    impl Drop for Fx {
        fn drop(&mut self) {
            let _ = std::fs::remove_dir_all(&self.dir);
        }
    }

    /// Old file at `a` with two files of `a`, two of `b` (stored as `../b/...`), one of a closed folder.
    fn old_file(fx: &Fx) -> Sidecar {
        let mut sc = Sidecar::default();
        sc.elements
            .insert("e_aaaaaaaaaaaa".into(), entry("m.sysml", "A"));
        sc.elements
            .insert("e_bbbbbbbbbbbb".into(), entry("../b/x.sysml", "X"));
        sc.elements
            .insert("e_cccccccccccc".into(), entry("../b/x.sysml", "Y"));
        sc.elements.insert(
            "e_dddddddddddd".into(),
            entry("file:///closed/z.sysml", "Z"),
        );
        sc.tombstones.insert(
            "e_eeeeeeeeeeee".into(),
            crate::ids::sidecar::Tombstone {
                entry: entry("../b/old.sysml", "O"),
                deleted_at: 5,
            },
        );
        sc.save(&Sidecar::path_for(&fx.a())).unwrap();
        sc
    }

    fn route(f: &str) -> Option<Route> {
        f.strip_prefix("../b/").map(|r| Route {
            target: 0,
            file: r.to_string(),
        })
    }

    fn load(root: &Path) -> Sidecar {
        Sidecar::load(&Sidecar::path_for(root), root).unwrap().0
    }

    fn ids(sc: &Sidecar) -> BTreeSet<String> {
        sc.elements
            .keys()
            .chain(sc.tombstones.keys())
            .cloned()
            .collect()
    }

    #[test]
    fn moves_the_entries_of_a_file_together_and_keeps_ids() {
        let fx = Fx::new("move");
        let old = old_file(&fx);
        let out = migrate(&fx.a(), &[fx.b()], &route, &mut |_| false).unwrap();
        assert_eq!((out.moved, out.dropped), (3, 0));
        let (a, b) = (load(&fx.a()), load(&fx.b()));
        assert_eq!(
            ids(&a),
            ["e_aaaaaaaaaaaa", "e_dddddddddddd"]
                .map(String::from)
                .into()
        );
        assert_eq!(b.elements["e_bbbbbbbbbbbb"].file, "x.sysml");
        assert_eq!(b.elements["e_cccccccccccc"].file, "x.sysml");
        assert_eq!(b.tombstones["e_eeeeeeeeeeee"].entry.file, "old.sysml");
        assert_eq!(b.tombstones["e_eeeeeeeeeeee"].deleted_at, 5);
        // the folder that is not open is unchanged, and is no tombstone
        assert_eq!(a.elements["e_dddddddddddd"], old.elements["e_dddddddddddd"]);
        assert!(a.tombstones.is_empty());
        let bak = Sidecar::path_for(&fx.a()).with_file_name("ids.json.bak");
        assert_eq!(
            Sidecar::from_text(&std::fs::read_to_string(bak).unwrap()).unwrap(),
            old
        );
    }

    #[test]
    fn the_targets_own_entries_win() {
        let fx = Fx::new("wins");
        old_file(&fx);
        let mut own = Sidecar::default();
        own.elements
            .insert("e_ffffffffffff".into(), entry("x.sysml", "X"));
        own.save(&Sidecar::path_for(&fx.b())).unwrap();
        let out = migrate(&fx.a(), &[fx.b()], &route, &mut |_| false).unwrap();
        assert_eq!(out.dropped, 2);
        let b = load(&fx.b());
        assert!(b.elements.contains_key("e_ffffffffffff"));
        assert!(!b.elements.contains_key("e_bbbbbbbbbbbb"));
        assert_eq!(b.tombstones["e_eeeeeeeeeeee"].entry.file, "old.sysml");
        assert!(!load(&fx.a()).elements.contains_key("e_bbbbbbbbbbbb"));
    }

    #[test]
    fn an_existing_backup_is_kept() {
        let fx = Fx::new("bak");
        old_file(&fx);
        let bak = Sidecar::path_for(&fx.a()).with_file_name("ids.json.bak");
        std::fs::write(&bak, "first").unwrap();
        migrate(&fx.a(), &[fx.b()], &route, &mut |_| false).unwrap();
        assert_eq!(std::fs::read_to_string(&bak).unwrap(), "first");
    }

    #[test]
    fn an_unwritable_target_leaves_the_entries_in_the_old_file() {
        let fx = Fx::new("ro");
        let old = old_file(&fx);
        std::fs::write(fx.b().join(".sysml"), "a file, so no folder can be made").unwrap();
        let out = migrate(&fx.a(), &[fx.b()], &route, &mut |_| false).unwrap();
        assert_eq!(out.failed.len(), 1);
        assert_eq!(out.moved, 0);
        assert_eq!(load(&fx.a()), old);
        // once it can be written, the next load moves them
        std::fs::remove_file(fx.b().join(".sysml")).unwrap();
        let out = migrate(&fx.a(), &[fx.b()], &route, &mut |_| false).unwrap();
        assert_eq!(out.moved, 3);
        assert_eq!(load(&fx.b()).elements.len(), 2);
    }

    #[test]
    fn a_crash_after_any_step_loses_nothing_and_the_next_run_finishes() {
        for stop in [Step::Backup, Step::Target(0), Step::Source] {
            let fx = Fx::new("crash");
            let old = old_file(&fx);
            let r = migrate(&fx.a(), &[fx.b()], &route, &mut |s| s == stop);
            assert!(r.is_err(), "{stop:?}");
            let union: BTreeSet<String> = ids(&load(&fx.a()))
                .union(&ids(&load(&fx.b())))
                .cloned()
                .collect();
            assert_eq!(union, ids(&old), "{stop:?}");
            migrate(&fx.a(), &[fx.b()], &route, &mut |_| false).unwrap();
            let (a, b) = (load(&fx.a()), load(&fx.b()));
            assert_eq!(ids(&a).len() + ids(&b).len(), ids(&old).len(), "{stop:?}");
            assert_eq!(b.elements["e_bbbbbbbbbbbb"].file, "x.sysml", "{stop:?}");
            assert!(!a.elements.contains_key("e_bbbbbbbbbbbb"), "{stop:?}");
        }
    }

    #[test]
    fn running_twice_changes_nothing() {
        let fx = Fx::new("twice");
        old_file(&fx);
        migrate(&fx.a(), &[fx.b()], &route, &mut |_| false).unwrap();
        let (a, b) = (load(&fx.a()), load(&fx.b()));
        let out = migrate(&fx.a(), &[fx.b()], &route, &mut |_| false).unwrap();
        assert_eq!(out, Outcome::default());
        assert_eq!((load(&fx.a()), load(&fx.b())), (a, b));
    }

    #[test]
    fn an_id_that_names_another_file_in_the_target_stays_behind() {
        let fx = Fx::new("clash");
        old_file(&fx);
        let mut own = Sidecar::default();
        own.elements
            .insert("e_bbbbbbbbbbbb".into(), entry("other.sysml", "Q"));
        own.save(&Sidecar::path_for(&fx.b())).unwrap();
        migrate(&fx.a(), &[fx.b()], &route, &mut |_| false).unwrap();
        assert!(load(&fx.a()).elements.contains_key("e_bbbbbbbbbbbb"));
        assert_eq!(load(&fx.b()).elements["e_bbbbbbbbbbbb"].file, "other.sysml");
    }
}
