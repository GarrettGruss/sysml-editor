//! Division of a shared `.sysml/ids.json` among the open projects (D245).
//!
//! An ID file written before projects had models of their own holds the entries of every root of
//! the workspace. Loading divides it: the entries of one file move together to the ID file of the
//! project the file belongs to. Nothing is lost: the old file is copied to `ids.json.bak` first,
//! the targets are written before the old file is trimmed, and a crash or a failure between two
//! steps leaves every entry in at least one file, so the next load finishes the work.

use super::sidecar::{Entry, Sidecar};
use std::collections::{BTreeMap, BTreeSet};
use std::path::{Path, PathBuf};

/// Where the entries of one file go.
pub struct Route {
    /// Index into the targets given to [`migrate`].
    pub target: usize,
    /// The file as the target's ID file stores it.
    pub file: String,
    /// The elements the file holds now.
    pub now: Names,
}

/// The elements of a file as it is now, each as the names of its owners and its own.
pub type Names = BTreeSet<Vec<String>>;

/// The names of an entry's owners and its own, when all owners are live in `sc`.
fn names_of(sc: &Sidecar, e: &Entry) -> Option<Vec<String>> {
    let (name, owners) = e.path.split_last()?;
    let mut out: Vec<String> = owners
        .iter()
        .map(|o| sc.elements.get(o).map(|o| o.name().to_string()))
        .collect::<Option<_>>()?;
    out.push(name.clone());
    Some(out)
}

/// Complete `base`, whose own entries for `file` win, with what `more` knows of that file
/// (`more_file` there) since the two parted: the server ran with one model for all projects for a
/// while, or another machine did. Only the elements the file holds `now` count:
/// - an ID both have takes the entry of `more` when only that one names an element of `now` (it was
///   renamed meanwhile);
/// - an ID only `more` has is added when no entry of `base` stands for that element (it was added
///   meanwhile). Not when the two share no ID: then they are two numberings of the same elements.
///
/// Returns the IDs taken from `more`.
pub fn complete(
    base: &mut Sidecar,
    file: &str,
    more: &Sidecar,
    more_file: &str,
    now: &Names,
) -> BTreeSet<String> {
    let mut taken = BTreeSet::new();
    let place = |e: &Entry| {
        let owner = e.owner().map(str::to_string);
        (owner, e.kind.clone(), e.name().to_string(), e.ordinal)
    };
    let mut places: BTreeSet<_> = base
        .elements
        .values()
        .filter(|e| e.file == file)
        .map(place)
        .collect();
    let mut news: Vec<(&String, &Entry)> = more
        .elements
        .iter()
        .filter(|(_, e)| e.file == more_file)
        .collect();
    let related = news
        .iter()
        .any(|(id, _)| base.elements.get(*id).is_some_and(|b| b.file == file));
    if !related {
        return taken;
    }
    // Owners first: a member is looked up below the names its owners have by then.
    news.sort_by_key(|(_, e)| e.path.len());
    for (id, e) in news {
        let owners = &e.path[..e.path.len().saturating_sub(1)];
        if !names_of(more, e).is_some_and(|n| now.contains(&n))
            || !owners.iter().all(|o| base.elements.contains_key(o))
            || places.contains(&place(e))
        {
            continue;
        }
        match file_of(base, id) {
            None => {}
            Some(f) if f == file && base.elements.contains_key(id) => {
                let old = &base.elements[id];
                if names_of(base, old).is_some_and(|n| now.contains(&n)) {
                    continue;
                }
                places.remove(&place(old));
            }
            Some(_) => continue,
        }
        let mut e = e.clone();
        e.file = file.to_string();
        places.insert(place(&e));
        base.elements.insert(id.clone(), e);
        taken.insert(id.clone());
    }
    taken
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
    /// Entries dropped because the target already had other entries for their file.
    pub dropped: usize,
    /// Targets that could not be written, with the reason; their entries stay in the old file.
    pub failed: Vec<(usize, String)>,
    /// The entries of the failed targets, as the target would have stored them. The caller uses
    /// them as that project's IDs: with new IDs for the same elements, a later save would write
    /// those, and the next division would then prefer them over the old ones.
    pub pending: Vec<(usize, Sidecar)>,
    /// Why the old file still holds entries that were written to their targets.
    pub untrimmed: Option<String>,
    /// The copy of the old file, when entries were moved or dropped.
    pub backup: Option<PathBuf>,
}

/// What one target gets.
struct Part {
    target: usize,
    /// The target's file with the new entries.
    merged: Sidecar,
    /// Only the new entries.
    added: Sidecar,
    /// Old files whose entries need not stay in the old file any more.
    finished: Vec<String>,
    dropped: BTreeSet<String>,
    /// Entries the target had that a later one of the old file replaced.
    replaced: usize,
    blocked: Option<String>,
}

fn ids_of<'a>(sc: &'a Sidecar, file: &'a str) -> impl Iterator<Item = &'a String> {
    let live = sc.elements.iter().filter(move |(_, e)| e.file == file);
    let dead = sc.tombstones.iter();
    let dead = dead.filter(move |(_, t)| t.entry.file == file);
    live.map(|(id, _)| id).chain(dead.map(|(id, _)| id))
}

/// The file an ID belongs to in `sc`.
fn file_of<'a>(sc: &'a Sidecar, id: &str) -> Option<&'a str> {
    let live = sc.elements.get(id).map(|e| e.file.as_str());
    live.or_else(|| sc.tombstones.get(id).map(|t| t.entry.file.as_str()))
}

/// Work out what the target at `root` gets of `old`; nothing is written.
fn part(old: &Sidecar, target: usize, root: &Path, files: &[(&String, &Route)]) -> Part {
    let (sc, mut blocked) = match Sidecar::load(&Sidecar::path_for(root), root) {
        Ok((sc, w)) => (sc, w.into_iter().next()),
        Err(e) => (Sidecar::default(), Some(e)),
    };
    let own: BTreeSet<String> = sc.elements.values().map(|e| e.file.clone()).collect();
    let before: BTreeSet<String> = sc.elements.keys().cloned().collect();
    let mut p = Part {
        target,
        merged: sc,
        added: Sidecar::default(),
        finished: Vec::new(),
        dropped: BTreeSet::new(),
        replaced: 0,
        blocked: blocked.take(),
    };
    for (old_file, to) in files {
        let new_file = &to.file;
        if own.contains(new_file) {
            // The target's own entries win (D245 rule 2); what it does not know yet is added.
            for id in complete(&mut p.merged, new_file, old, old_file, &to.now) {
                if before.contains(&id) {
                    p.replaced += 1;
                } else {
                    p.added
                        .elements
                        .insert(id.clone(), p.merged.elements[&id].clone());
                }
            }
            let lost = ids_of(old, old_file).filter(|id| file_of(&p.merged, id).is_none());
            p.dropped.extend(lost.cloned());
            p.finished.push((*old_file).clone());
            continue;
        }
        if ids_of(old, old_file)
            .any(|id| file_of(&p.merged, id).is_some_and(|f| f != new_file.as_str()))
        {
            // The same ID names another file there: keep these entries where they are.
            continue;
        }
        for (id, e) in old.elements.iter().filter(|(_, e)| &e.file == *old_file) {
            if file_of(&p.merged, id).is_none() {
                let mut e = e.clone();
                e.file = new_file.clone();
                p.added.elements.insert(id.clone(), e);
            }
        }
        for (id, t) in &old.tombstones {
            if &t.entry.file == *old_file && file_of(&p.merged, id).is_none() {
                let mut t = t.clone();
                t.entry.file = new_file.clone();
                p.added.tombstones.insert(id.clone(), t);
            }
        }
        p.finished.push((*old_file).clone());
    }
    p.merged.elements.extend(p.added.elements.clone());
    p.merged.tombstones.extend(p.added.tombstones.clone());
    p
}

/// Copy `src` beside itself, complete or not at all. The first copy is never replaced; when IDs
/// are about to be dropped that no earlier copy holds, a numbered one is added.
fn back_up(src: &Path, dropped: &BTreeSet<String>) -> Result<PathBuf, String> {
    let mut n = 1;
    let to = loop {
        let bak = src.with_file_name(match n {
            1 => "ids.json.bak".to_string(),
            n => format!("ids.json.bak.{n}"),
        });
        match std::fs::read_to_string(&bak) {
            Err(e) if e.kind() == std::io::ErrorKind::NotFound => break bak,
            Err(e) => return Err(format!("{}: {e}", bak.display())),
            Ok(text) => {
                let held = |id: &String| text.contains(&format!("\"{id}\""));
                if dropped.iter().all(held) {
                    return Ok(bak);
                }
            }
        }
        n += 1;
    };
    let text = std::fs::read(src).map_err(|e| format!("{}: {e}", src.display()))?;
    super::sidecar::write_atomic(&to, &text).map_err(|e| format!("{}: {e}", to.display()))?;
    ignore_backups(src);
    Ok(to)
}

/// Keep the backups out of git: they are of use on this machine only. The folder's `.gitignore` is
/// the one that lists the discovery records; a line is added once. Failing to is no error.
fn ignore_backups(src: &Path) {
    const LINE: &str = "ids.json.bak*";
    let p = src.with_file_name(".gitignore");
    let text =
        std::fs::read_to_string(&p).unwrap_or_else(|_| "server.json\nserver.*.json\n".into());
    if text.lines().any(|l| l.trim() == LINE) {
        return;
    }
    let nl = if text.ends_with('\n') || text.is_empty() {
        ""
    } else {
        "\n"
    };
    let _ = std::fs::write(&p, format!("{text}{nl}{LINE}\n"));
}

/// Make the renames in the folder of `path` durable, so a power failure cannot keep the trimmed
/// old file and lose the new one.
fn sync_folder(path: &Path) {
    #[cfg(unix)]
    if let Some(d) = path.parent().and_then(|d| std::fs::File::open(d).ok()) {
        let _ = d.sync_all();
    }
    #[cfg(not(unix))]
    let _ = path;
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
    let (old, warnings) = Sidecar::load(&src, source_root)?;
    // old file -> (target, new file), for every file with an entry that has to move
    let mut groups: BTreeMap<String, Route> = BTreeMap::new();
    let files = old
        .elements
        .values()
        .map(|e| &e.file)
        .chain(old.tombstones.values().map(|t| &t.entry.file));
    for f in files {
        if !groups.contains_key(f) {
            if let Some(r) = route(f) {
                if r.target < targets.len() {
                    groups.insert(f.clone(), r);
                }
            }
        }
    }
    if groups.is_empty() {
        return Ok(Outcome::default());
    }
    let mut parts: Vec<Part> = Vec::new();
    for (ti, root) in targets.iter().enumerate() {
        let mine: Vec<(&String, &Route)> = groups.iter().filter(|(_, r)| r.target == ti).collect();
        if !mine.is_empty() {
            parts.push(part(&old, ti, root, &mine));
        }
    }
    let mut out = Outcome::default();
    let dropped = parts.iter().flat_map(|p| p.dropped.clone()).collect();
    // A file in conflict or damaged is left for the user to repair: rewriting it would drop the
    // lines that cannot be read.
    let ready = match warnings.first() {
        Some(w) => Err(w.clone()),
        None => back_up(&src, &dropped),
    };
    match ready {
        Ok(bak) => out.backup = Some(bak),
        Err(e) => parts
            .iter_mut()
            .for_each(|p| p.blocked = Some(p.blocked.take().unwrap_or_else(|| e.clone()))),
    }
    if after(Step::Backup) {
        return Err("interrupted after the backup".into());
    }
    let mut done: BTreeSet<String> = BTreeSet::new();
    for p in parts {
        let tpath = Sidecar::path_for(&targets[p.target]);
        let n = p.added.elements.len() + p.added.tombstones.len() + p.replaced;
        let written = match p.blocked {
            Some(e) => Err(e),
            None if n == 0 => Ok(()),
            None => p
                .merged
                .save(&tpath)
                .map_err(|e| format!("{}: {e}", tpath.display())),
        };
        if let Err(e) = written {
            out.failed.push((p.target, e));
            out.pending.push((p.target, p.added));
            continue;
        }
        sync_folder(&tpath);
        out.moved += n;
        out.dropped += p.dropped.len();
        done.extend(p.finished);
        if after(Step::Target(p.target)) {
            return Err(format!("interrupted after target {}", p.target));
        }
    }
    if !done.is_empty() {
        // Read again: another server may have written the file since.
        let trimmed = match Sidecar::load(&src, source_root) {
            Ok((mut now, w)) if w.is_empty() => {
                let gone = |id: &String, f: &String| {
                    done.contains(f) && file_of(&old, id) == Some(f.as_str())
                };
                now.elements.retain(|id, e| !gone(id, &e.file));
                now.tombstones.retain(|id, t| !gone(id, &t.entry.file));
                now.save(&src)
                    .map_err(|e| format!("{}: {e}", src.display()))
            }
            Ok((_, w)) => Err(w[0].clone()),
            Err(e) => Err(e),
        };
        out.untrimmed = trimmed.err();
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
            now: Names::new(),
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
        let ignored = std::fs::read_to_string(bak.with_file_name(".gitignore"));
        assert!(ignored.is_ok_and(|t| t.contains("server.json\n") && t.contains("ids.json.bak*")));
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

    #[test]
    fn the_entries_of_a_failed_target_are_handed_to_the_caller() {
        let fx = Fx::new("pending");
        let old = old_file(&fx);
        std::fs::write(fx.b().join(".sysml"), "a file, so no folder can be made").unwrap();
        let out = migrate(&fx.a(), &[fx.b()], &route, &mut |_| false).unwrap();
        let (t, sc) = &out.pending[0];
        assert_eq!((*t, ids(sc).len()), (0, 3));
        assert_eq!(sc.elements["e_bbbbbbbbbbbb"].file, "x.sysml");
        // The project saves these IDs itself later; the next run then has nothing left to move.
        std::fs::remove_file(fx.b().join(".sysml")).unwrap();
        sc.save(&Sidecar::path_for(&fx.b())).unwrap();
        let out = migrate(&fx.a(), &[fx.b()], &route, &mut |_| false).unwrap();
        assert_eq!((out.moved, out.dropped), (0, 0));
        let mut all = ids(&load(&fx.a()));
        all.extend(ids(&load(&fx.b())));
        assert_eq!(all, ids(&old));
        assert!(!load(&fx.a()).elements.contains_key("e_bbbbbbbbbbbb"));
    }

    #[test]
    fn no_backup_no_change() {
        let fx = Fx::new("nobak");
        let old = old_file(&fx);
        // A folder in the place of the copy: it can be neither read nor written.
        std::fs::create_dir_all(fx.a().join(".sysml/ids.json.bak")).unwrap();
        let out = migrate(&fx.a(), &[fx.b()], &route, &mut |_| false).unwrap();
        assert_eq!((out.moved, out.failed.len(), out.pending.len()), (0, 1, 1));
        assert_eq!(load(&fx.a()), old);
        assert!(!Sidecar::path_for(&fx.b()).exists());
    }

    #[test]
    fn a_file_in_conflict_is_not_rewritten() {
        for (side, other) in [("a", "b"), ("b", "a")] {
            let fx = Fx::new("conflict");
            old_file(&fx);
            let p = Sidecar::path_for(&fx.dir.join(side));
            let text = std::fs::read_to_string(Sidecar::path_for(&fx.a())).unwrap();
            let text = format!("<<<<<<< ours\n{text}=======\nnot json\n>>>>>>> theirs\n");
            std::fs::create_dir_all(p.parent().unwrap()).unwrap();
            std::fs::write(&p, &text).unwrap();
            let q = Sidecar::path_for(&fx.dir.join(other));
            let before = std::fs::read_to_string(&q).ok();
            let out = migrate(&fx.a(), &[fx.b()], &route, &mut |_| false).unwrap();
            assert_eq!(out.failed.len(), 1, "{side}");
            assert_eq!(std::fs::read_to_string(&p).unwrap(), text, "{side}");
            assert_eq!(std::fs::read_to_string(&q).ok(), before, "{side}");
        }
    }

    #[test]
    fn dropped_ids_no_backup_holds_get_another_backup() {
        let fx = Fx::new("bak2");
        old_file(&fx);
        migrate(&fx.a(), &[fx.b()], &route, &mut |_| false).unwrap();
        let dir = fx.a().join(".sysml");
        let first = std::fs::read_to_string(dir.join("ids.json.bak")).unwrap();
        // An older editor opened the workspace and gave the files of b new IDs in the old file.
        let mut again = load(&fx.a());
        again
            .elements
            .insert("e_gggggggggggg".into(), entry("../b/x.sysml", "X"));
        again.save(&Sidecar::path_for(&fx.a())).unwrap();
        let out = migrate(&fx.a(), &[fx.b()], &route, &mut |_| false).unwrap();
        assert_eq!((out.moved, out.dropped), (0, 1));
        assert_eq!(out.backup, Some(dir.join("ids.json.bak.2")));
        let text = |n: &str| std::fs::read_to_string(dir.join(n)).unwrap();
        assert!(text("ids.json.bak.2").contains("e_gggggggggggg"));
        assert_eq!(text("ids.json.bak"), first);
        assert!(load(&fx.b()).elements.contains_key("e_bbbbbbbbbbbb"));
    }

    #[test]
    fn tombstones_alone_do_not_win_over_live_entries() {
        let fx = Fx::new("tomb");
        old_file(&fx);
        let mut own = Sidecar::default();
        own.tombstones.insert(
            "e_ffffffffffff".into(),
            crate::ids::sidecar::Tombstone {
                entry: entry("x.sysml", "Gone"),
                deleted_at: 1,
            },
        );
        own.save(&Sidecar::path_for(&fx.b())).unwrap();
        migrate(&fx.a(), &[fx.b()], &route, &mut |_| false).unwrap();
        let b = load(&fx.b());
        assert!(b.elements.contains_key("e_bbbbbbbbbbbb"));
        assert!(b.tombstones.contains_key("e_ffffffffffff"));
    }

    #[test]
    fn entries_another_server_wrote_meanwhile_stay() {
        let fx = Fx::new("two");
        old_file(&fx);
        let a = fx.a();
        migrate(&a, &[fx.b()], &route, &mut |s| {
            if s == Step::Target(0) {
                let mut now = load(&a);
                now.elements
                    .insert("e_hhhhhhhhhhhh".into(), entry("new.sysml", "N"));
                now.save(&Sidecar::path_for(&a)).unwrap();
            }
            false
        })
        .unwrap();
        let now = load(&a);
        assert!(now.elements.contains_key("e_hhhhhhhhhhhh"));
        assert!(!now.elements.contains_key("e_bbbbbbbbbbbb"));
    }

    /// What happened while one model held all projects: a rename with other content, a new element.
    #[test]
    fn the_targets_entries_are_completed_with_what_came_later() {
        let fx = Fx::new("later");
        let member = |owner: &str, file: &str, name: &str, hash: &str| Entry {
            path: vec![owner.into(), name.into()],
            content_hash: hash.into(),
            ..entry(file, name)
        };
        let (pkg, engine, wheel, new) = (
            "e_aaaaaaaaaaaa",
            "e_bbbbbbbbbbbb",
            "e_cccccccccccc",
            "e_dddddddddddd",
        );
        let mut own = Sidecar::default();
        own.elements.insert(pkg.into(), entry("x.sysml", "P"));
        own.elements
            .insert(engine.into(), member(pkg, "x.sysml", "Engine", "1"));
        own.elements
            .insert(wheel.into(), member(pkg, "x.sysml", "Tyre", "1"));
        own.save(&Sidecar::path_for(&fx.b())).unwrap();
        let mut old = Sidecar::default();
        let f = "../b/x.sysml";
        old.elements.insert(pkg.into(), entry(f, "P"));
        old.elements
            .insert(engine.into(), member(pkg, f, "Motor", "2"));
        // The project renamed this one itself: the old name does not come back.
        old.elements
            .insert(wheel.into(), member(pkg, f, "Wheel", "1"));
        old.elements.insert(new.into(), member(pkg, f, "New", "3"));
        old.elements
            .insert("e_eeeeeeeeeeee".into(), member(pkg, f, "Gone", "4"));
        old.save(&Sidecar::path_for(&fx.a())).unwrap();
        let now: Names = [
            vec!["P"],
            vec!["P", "Motor"],
            vec!["P", "Tyre"],
            vec!["P", "New"],
        ]
        .iter()
        .map(|n| n.iter().map(|s| s.to_string()).collect())
        .collect();
        let route = |f: &str| {
            route(f).map(|r| Route {
                now: now.clone(),
                ..r
            })
        };
        let out = migrate(&fx.a(), &[fx.b()], &route, &mut |_| false).unwrap();
        assert_eq!((out.moved, out.dropped), (2, 1));
        let b = load(&fx.b());
        let name = |id: &str| b.elements[id].name().to_string();
        assert_eq!(
            (name(engine), name(wheel), name(new)),
            ("Motor".into(), "Tyre".into(), "New".into())
        );
        assert!(b.elements.values().all(|e| e.file == "x.sysml"));
        assert_eq!(load(&fx.a()), Sidecar::default());
    }
}
