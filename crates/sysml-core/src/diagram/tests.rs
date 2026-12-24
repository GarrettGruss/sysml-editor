use super::*;
use crate::ids::is_valid_id;
use serde_json::Value;
use std::collections::HashMap;
use std::path::{Path, PathBuf};

// ---- schema validation (schemas/sysmld-v2.schema.json) ----

fn validate(text: &str) -> Vec<String> {
    let schema: Value =
        serde_json::from_str(include_str!("../../../../schemas/sysmld-v2.schema.json")).unwrap();
    let v: Value = serde_json::from_str(text).unwrap();
    let validator = jsonschema::validator_for(&schema).unwrap();
    validator.iter_errors(&v).map(|e| e.to_string()).collect()
}

// ---- helpers ----

fn repo() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("../..")
}

fn find(dir: &Path, out: &mut Vec<PathBuf>) {
    let Ok(rd) = std::fs::read_dir(dir) else {
        return;
    };
    let mut es: Vec<_> = rd.flatten().collect();
    es.sort_by_key(|e| e.file_name());
    for e in es {
        let p = e.path();
        if p.is_dir() {
            if e.file_name() != "node_modules" && e.file_name() != ".git" {
                find(&p, out);
            }
        } else if p.extension().is_some_and(|x| x == "sysmld") {
            out.push(p);
        }
    }
}

fn all_diagrams() -> Vec<PathBuf> {
    let mut v = Vec::new();
    find(&repo().join("test/fixtures"), &mut v);
    find(&repo().join("fixtures"), &mut v);
    v
}

fn tmp(name: &str) -> PathBuf {
    let d = std::env::temp_dir().join(format!("sysmld-{name}-{}", std::process::id()));
    let _ = std::fs::remove_dir_all(&d);
    std::fs::create_dir_all(&d).unwrap();
    d
}

const MODEL: &str = "package P { part def A; part a : A; part b : A; connect a to b; }";

fn model_dir(name: &str) -> (PathBuf, Loaded) {
    let d = tmp(name);
    std::fs::write(d.join("model.sysml"), MODEL).unwrap();
    let l = Loaded::load(&d, 0).unwrap();
    (d, l)
}

fn id_of(l: &Loaded, qn: &str) -> String {
    l.directory().id_for_qualified_name(qn).unwrap()
}

const V1: &str = r##"{
  "version": 1, "kind": "interconnection", "root": "P",
  "sources": ["model.sysml"],
  "nodes": [
    {"id": "n1", "ref": "P", "x": 1, "y": 2.5, "w": 100, "h": 50},
    {"id": "n2", "ref": "P::a", "parent": "n1", "collapsed": true, "style": {"fill": "#fff"}},
    {"id": "n3", "ref": "P::gone", "parent": "n1"}
  ],
  "edges": [
    {"id": "e1", "locator": {"owner": "P", "kind": "connect", "ends": ["a", "b"]}, "source": "n2", "target": "n2",
     "points": [{"x": 1, "y": 2}], "label": {"dx": 1, "dy": 2}},
    {"id": "e2", "locator": {"owner": "P", "kind": "connect", "ends": ["x", "y"]}, "source": "n2", "target": "n2"}
  ],
  "style": {"theme": "dark"}
}"##;

// ---- tests ----

#[test]
fn v1_reads_and_round_trips() {
    let Versioned::V1(d) = read(V1).unwrap() else {
        panic!()
    };
    let again = serde_json::to_value(&d).unwrap();
    assert_eq!(again, serde_json::from_str::<Value>(V1).unwrap());
}

#[test]
fn upgrade_binds_ids_and_keeps_unresolved() {
    let (_d, l) = model_dir("upgrade");
    let Versioned::V1(v1) = read(V1).unwrap() else {
        panic!()
    };
    let (d2, rep) = upgrade(&v1, &l.directory());
    assert_eq!(d2.version, 2);
    assert_eq!(d2.root.id.as_deref(), Some(id_of(&l, "P").as_str()));
    assert_eq!(
        d2.nodes[1].element.id.as_deref(),
        Some(id_of(&l, "P::a").as_str())
    );
    assert_eq!(d2.nodes[1].element.hint.as_deref(), Some("P::a"));
    assert!(d2.edges[0].element.id.is_some());
    assert_eq!(d2.edges[0].element.locator.as_ref().unwrap().index, None);
    // unresolved: kept with hint/locator and no id, reported
    assert_eq!(d2.nodes[2].element.id, None);
    assert_eq!(d2.nodes[2].element.hint.as_deref(), Some("P::gone"));
    assert_eq!(d2.edges[1].element.id, None);
    assert!(d2.edges[1].element.locator.is_some());
    let keys: Vec<_> = rep.unresolved.iter().map(|u| u.key.as_str()).collect();
    assert_eq!(keys, ["n3", "e2"]);
    // layout and style carry over
    assert_eq!(d2.nodes[0].x.as_ref().unwrap().to_string(), "1");
    assert_eq!(d2.nodes[0].y.as_ref().unwrap().to_string(), "2.5");
    assert_eq!(d2.nodes[1].collapsed, Some(true));
    assert_eq!(d2.nodes[1].parent.as_deref(), Some("n1"));
    assert!(
        validate(&write(&d2)).is_empty(),
        "{:?}",
        validate(&write(&d2))
    );
}

#[test]
fn write_is_deterministic_and_idempotent() {
    let (_d, l) = model_dir("idem");
    let dir = l.directory();
    let Versioned::V1(v1) = read(V1).unwrap() else {
        panic!()
    };
    let (d2, _) = upgrade(&v1, &dir);
    let t1 = write(&d2);
    assert!(t1.ends_with("}\n"));
    let Versioned::V2(mut back) = read(&t1).unwrap() else {
        panic!()
    };
    assert_eq!(back, d2);
    let rep = refresh(&mut back, &dir);
    assert_eq!(rep.hints_updated, 0);
    assert!(rep.rebound.is_empty());
    assert_eq!(write(&back), t1);
}

#[test]
fn missing_sidecar_falls_back_to_hint_and_rebinds() {
    let (d, l) = model_dir("rebind");
    let Versioned::V1(v1) = read(V1).unwrap() else {
        panic!()
    };
    let (v2, _) = upgrade(&v1, &l.directory());
    let old = v2.nodes[1].element.id.clone().unwrap();
    // Fresh clone without .sysml/ids.json: IDs are minted again.
    let fresh = Loaded::load(&d, 0).unwrap();
    assert!(!fresh.had_sidecar);
    assert_ne!(id_of(&fresh, "P::a"), old);
    let mut v2 = v2;
    let rep = refresh(&mut v2, &fresh.directory());
    assert_eq!(
        v2.nodes[1].element.id.as_deref(),
        Some(id_of(&fresh, "P::a").as_str())
    );
    let r = rep.rebound.iter().find(|r| r.key == "n2").unwrap();
    assert_eq!(r.old_id.as_deref(), Some(old.as_str()));
    // the unnamed connect is re-bound through its locator
    assert!(rep.rebound.iter().any(|r| r.key == "e1"));
    assert_eq!(rep.unresolved.len(), 2);
    // second pass: nothing left to do
    let again = refresh(&mut v2, &fresh.directory());
    assert!(again.rebound.is_empty());
}

#[test]
fn rename_keeps_id_and_updates_hint() {
    let (d, l) = model_dir("rename");
    let Versioned::V1(v1) = read(V1).unwrap() else {
        panic!()
    };
    let (mut v2, _) = upgrade(&v1, &l.directory());
    l.save_sidecar(&d).unwrap();
    std::fs::write(
        d.join("model.sysml"),
        MODEL
            .replace("part a :", "part c :")
            .replace("connect a ", "connect c "),
    )
    .unwrap();
    let l2 = Loaded::load(&d, 1).unwrap();
    let rep = refresh(&mut v2, &l2.directory());
    assert_eq!(v2.nodes[1].element.hint.as_deref(), Some("P::c"));
    assert!(rep.hints_updated >= 1);
    assert_eq!(
        v2.nodes[1].element.id.as_deref(),
        Some(id_of(&l, "P::a").as_str())
    );
}

#[test]
fn file_migration_writes_backup_once() {
    let (d, l) = model_dir("file");
    let p = d.join("x.sysmld");
    std::fs::write(&p, V1).unwrap();
    let dir = l.directory();
    // dry run touches nothing
    let o = migrate_file(&p, &dir, false);
    assert_eq!(o.status, FileStatus::Unresolved);
    assert_eq!(std::fs::read_to_string(&p).unwrap(), V1);
    let o = migrate_file(&p, &dir, true);
    assert_eq!(o.from_version, 1);
    assert_eq!(o.report.unresolved.len(), 2);
    assert_eq!(
        std::fs::read_to_string(d.join("x.sysmld.v1.bak")).unwrap(),
        V1
    );
    assert!(matches!(
        read(&std::fs::read_to_string(&p).unwrap()),
        Ok(Versioned::V2(_))
    ));
    // second run: unchanged apart from the still unresolved refs; the file is not rewritten
    let before = std::fs::read_to_string(&p).unwrap();
    let o = migrate_file(&p, &dir, true);
    assert_eq!(o.from_version, 2);
    assert_eq!(o.text.as_deref(), Some(before.as_str()));
    assert_eq!(std::fs::read_to_string(&p).unwrap(), before);
}

#[test]
fn downgrade_writes_version_1_from_the_ids() {
    let (d, l) = model_dir("down");
    let p = d.join("x.sysmld");
    std::fs::write(&p, V1).unwrap();
    let dir = l.directory();
    migrate_file(&p, &dir, true);
    let o = downgrade_file(&p, &dir, true);
    assert_eq!(o.from_version, 2);
    // the two references of V1 that never resolved come back from their hints, and are named
    assert_eq!(o.report.unresolved.len(), 2);
    assert_eq!(o.status, FileStatus::Unresolved);
    let text = std::fs::read_to_string(&p).unwrap();
    let Ok(Versioned::V1(v1)) = read(&text) else {
        panic!("not version 1: {text}");
    };
    let orig: V1Diagram = serde_json::from_str(V1).unwrap();
    assert_eq!(v1.root, orig.root);
    assert_eq!(v1.nodes.len(), orig.nodes.len());
    for (a, b) in v1.nodes.iter().zip(&orig.nodes) {
        assert_eq!(
            (&a.id, &a.reference, &a.locator),
            (&b.id, &b.reference, &b.locator)
        );
    }
    assert!(d.join("x.sysmld.v2.bak").exists());
    // a version 1 file is left alone
    assert_eq!(downgrade_file(&p, &dir, true).status, FileStatus::Unchanged);
}

#[test]
fn downgrade_follows_a_renamed_element_by_id() {
    let (d, l) = model_dir("down-rename");
    let p = d.join("x.sysmld");
    let v1 = r#"{"version":1,"kind":"general","root":"P","sources":["model.sysml"],"nodes":[{"id":"n1","ref":"P::a"}],"edges":[]}"#;
    std::fs::write(&p, v1).unwrap();
    let dir = l.directory();
    let (mut v2, _) = upgrade(&serde_json::from_str(v1).unwrap(), &dir);
    // the file stored the old name; the ID says what it is now
    v2.nodes[0].element.hint = Some("P::old".into());
    assert!(v2.nodes[0].element.id.is_some());
    let (back, rep) = downgrade(&v2, &dir);
    assert!(rep.unresolved.is_empty(), "{:?}", rep.unresolved);
    assert_eq!(back.nodes[0].reference.as_deref(), Some("P::a"));
}

const RICH_MODEL: &str = "package 'My Pkg' { part def A { port p; } part 'the a' : A; part b : A; connect 'the a'.p to b.p; connect 'the a'.p to b.p; action act { first start; then action s1; then done; } }";

const RICH: &str = r##"{
  "version": 1, "kind": "general", "root": "'My Pkg'", "sources": ["model.sysml"],
  "nodes": [
    {"id": "n1", "ref": "'My Pkg'::'the a'", "x": 1.25, "y": -2, "w": 100, "h": 50, "style": {"fill": "#fff", "z": [1, {"b": 1, "a": 2}]}},
    {"id": "n2", "ref": "'My Pkg'::b", "collapsed": false, "key": "mine", "hint": 3},
    {"id": "n3", "ref": "'My Pkg'::act"},
    {"id": "n4", "locator": {"owner": "'My Pkg'::act", "kind": "start", "ends": []}, "parent": "n3"},
    {"id": "n5", "locator": {"owner": "'My Pkg'::act", "kind": "done", "ends": []}, "parent": "n3"},
    {"id": "n6", "ref": "ScalarValues::Real"},
    {"id": "pin:n1:p", "ref": "'My Pkg'::A::p", "pin": true, "parent": "n1"}
  ],
  "edges": [
    {"id": "e1", "locator": {"owner": "'My Pkg'", "kind": "connect", "ends": ["'the a'.p", "b.p"], "index": 1}, "source": "n1", "target": "n2",
     "points": [{"x": 1, "y": 2}, {"x": 1.5, "y": 2}], "label": {"dx": 1, "dy": 2, "wrap": false}, "snap": {"src": {"side": "L", "index": 2}}}
  ],
  "derivedEdges": {"d:composition:n1:n2": {"points": [{"x": 0, "y": 1}], "label": {"dx": 3, "dy": 4}}},
  "banner": "X", "frame": {"title": "T"},
  "style": {"theme": "dark"}
}"##;

/// #912: version 1 to 2 and back in separate runs (each loads the workspace again) is the same
/// diagram, also for the references whose ID is derived (`start`, `done`, library elements).
#[test]
fn round_trip_in_two_runs_gives_the_same_diagram() {
    let d = tmp("round");
    std::fs::write(d.join("model.sysml"), RICH_MODEL).unwrap();
    let p = d.join("x.sysmld");
    std::fs::write(&p, RICH).unwrap();
    let l = Loaded::load(&d, 0).unwrap();
    let o = migrate_file(&p, &l.directory(), true);
    assert_eq!(o.status, FileStatus::Migrated, "{:?}", o.report);
    l.save_sidecar(&d).unwrap();
    let o = downgrade_file(&p, &Loaded::load(&d, 1).unwrap().directory(), true);
    assert_eq!(o.status, FileStatus::Migrated, "{:?}", o.report);
    let back: Value = serde_json::from_str(&std::fs::read_to_string(&p).unwrap()).unwrap();
    assert_eq!(back, serde_json::from_str::<Value>(RICH).unwrap());
}

/// #912: a rename between the two runs is followed by ID, below a renamed owner too.
#[test]
fn round_trip_follows_a_rename_in_between() {
    let d = tmp("round-rename");
    std::fs::write(d.join("model.sysml"), RICH_MODEL).unwrap();
    let p = d.join("x.sysmld");
    std::fs::write(&p, RICH).unwrap();
    let l = Loaded::load(&d, 0).unwrap();
    migrate_file(&p, &l.directory(), true);
    l.save_sidecar(&d).unwrap();
    let renamed = RICH_MODEL
        .replace("action act ", "action run ")
        .replace("part b :", "part 'new b' :")
        .replace("to b.p", "to 'new b'.p");
    std::fs::write(d.join("model.sysml"), renamed).unwrap();
    let o = downgrade_file(&p, &Loaded::load(&d, 1).unwrap().directory(), true);
    assert_eq!(o.status, FileStatus::Migrated, "{:?}", o.report);
    let Ok(Versioned::V1(v1)) = read(&std::fs::read_to_string(&p).unwrap()) else {
        panic!()
    };
    assert_eq!(v1.nodes[1].reference.as_deref(), Some("'My Pkg'::'new b'"));
    assert_eq!(v1.nodes[3].locator.as_ref().unwrap().owner, "'My Pkg'::run");
}

/// #912: no backup is lost when a file is migrated again after an edit.
#[test]
fn an_older_backup_is_kept_and_the_newest_has_the_plain_name() {
    let (d, l) = model_dir("backups");
    let dir = l.directory();
    let p = d.join("x.sysmld");
    let second = V1.replace("\"x\": 1, \"y\": 2.5", "\"x\": 77, \"y\": 2.5");
    for text in [V1, V1, second.as_str()] {
        std::fs::write(&p, text).unwrap();
        migrate_file(&p, &dir, true);
        downgrade_file(&p, &dir, true);
    }
    let get = |n: &str| std::fs::read_to_string(d.join(n)).unwrap();
    assert_eq!(get("x.sysmld.v1.bak"), second);
    assert_eq!(get("x.sysmld.v1.bak.1"), V1);
    assert!(!d.join("x.sysmld.v1.bak.2").exists());
    assert!(get("x.sysmld.v2.bak").contains("77"));
    assert!(d.join("x.sysmld.v2.bak.1").exists());
}

#[test]
fn bad_files_are_errors() {
    let (d, l) = model_dir("bad");
    let p = d.join("bad.sysmld");
    std::fs::write(&p, "{\"version\": 3}").unwrap();
    assert_eq!(
        migrate_file(&p, &l.directory(), true).status,
        FileStatus::Error
    );
    std::fs::write(&p, "not json").unwrap();
    assert_eq!(
        migrate_file(&p, &l.directory(), true).status,
        FileStatus::Error
    );
}

#[test]
fn schema_rejects_bad_v2() {
    assert!(!validate(r#"{"version":2,"kind":"general","root":{"hint":"P"},"sources":[],"nodes":[{"key":"n1","id":"nope"}],"edges":[]}"#).is_empty());
    assert!(!validate(r#"{"version":2,"kind":"general","root":{"hint":"P"},"sources":[],"nodes":[{"key":"n1"}],"edges":[]}"#).is_empty());
    assert!(validate(r#"{"version":2,"kind":"general","root":{"hint":"P"},"sources":[],"nodes":[{"key":"n1","hint":"P"}],"edges":[]}"#).is_empty());
}

/// Migrate every diagram under test/ and fixtures/ (read-only: nothing is written there).
#[test]
fn migrates_every_fixture_diagram() {
    let files = all_diagrams();
    assert!(files.len() >= 100, "found {}", files.len());
    let mut loaded: HashMap<PathBuf, Loaded> = HashMap::new();
    let (mut items, mut resolved, mut unresolved, mut named_unres, mut locs_unres) =
        (0, 0, 0, 0, 0);
    let out = tmp("fixtures");
    let mut invalid = 0;
    for f in &files {
        let dirp = f.parent().unwrap().to_path_buf();
        let l = loaded
            .entry(dirp.clone())
            .or_insert_with(|| Loaded::load(&dirp, 0).unwrap());
        let dir = l.directory();
        let o = migrate_file(f, &dir, false);
        if f.file_name().unwrap() == "invalid.sysmld" {
            assert_eq!(o.status, FileStatus::Error);
            invalid += 1;
            continue;
        }
        assert_eq!(o.error, None, "{}", f.display());
        assert_eq!(o.from_version, 1, "{}", f.display());
        let text = o.text.unwrap();
        let errs = validate(&text);
        assert!(errs.is_empty(), "{}: {errs:?}", f.display());
        let Versioned::V2(mut v2) = read(&text).unwrap() else {
            panic!()
        };
        // v1 -> v2 keeps every node and edge, and the v2 text round-trips
        let Versioned::V1(v1) = read(&std::fs::read_to_string(f).unwrap()).unwrap() else {
            panic!()
        };
        assert_eq!(v1.nodes.len(), v2.nodes.len());
        assert_eq!(v1.edges.len(), v2.edges.len());
        assert_eq!(write(&v2), text);
        // idempotent
        let rep = refresh(&mut v2, &dir);
        assert!(
            rep.rebound.is_empty() && rep.hints_updated == 0,
            "{}",
            f.display()
        );
        assert_eq!(write(&v2), text, "{}", f.display());
        // a real file migration in a copy
        let copy = out.join(format!(
            "{}-{}",
            loaded.len(),
            f.file_name().unwrap().to_string_lossy()
        ));
        std::fs::copy(f, &copy).unwrap();
        let w = migrate_file(&copy, &dir, true);
        assert_eq!(w.text.as_deref(), Some(text.as_str()));
        assert!(copy
            .with_file_name(format!(
                "{}.v1.bak",
                copy.file_name().unwrap().to_string_lossy()
            ))
            .exists());
        let n = 1 + v1.nodes.len() + v1.edges.len();
        items += n;
        unresolved += o.report.unresolved.len();
        resolved += n - o.report.unresolved.len();
        for u in &o.report.unresolved {
            if u.hint.contains(": ") && !u.hint.contains("::") || u.hint.contains(": ") {
                locs_unres += 1;
            } else {
                named_unres += 1;
            }
        }
    }
    eprintln!(
        "fixtures: {} diagrams ({invalid} intentionally invalid, left alone), {items} references, {resolved} resolved, {unresolved} unresolved ({named_unres} named, {locs_unres} unnamed statements)",
        files.len()
    );
    let _ = std::fs::remove_dir_all(&out);
    assert!(resolved > unresolved);
}

#[test]
fn library_refs_get_lib_ids() {
    use std::sync::Arc;
    let (_d, l) = model_dir("lib");
    let mut lib = crate::snapshot::Library::empty();
    lib.version = "test-1".into();
    lib.by_qn.insert("Actions::Action::start".into(), vec![]);
    let trees: Vec<_> = l.trees.iter().collect();
    let srcs: Vec<&str> = l.sources.iter().map(String::as_str).collect();
    let dir = WorkspaceDirectory::new(&trees, &l.ids, &srcs, Some(Arc::new(lib)));
    let v1 = r#"{"version":1,"kind":"general","root":"P","sources":[],"nodes":[{"id":"n1","ref":"Actions::Action::start"},{"id":"n2","ref":"Actions::Nope"}],"edges":[]}"#;
    let Versioned::V1(v1) = read(v1).unwrap() else {
        panic!()
    };
    let (mut d2, rep) = upgrade(&v1, &dir);
    let id = d2.nodes[0].element.id.clone().unwrap();
    assert_eq!(
        id,
        crate::ids::library_id("test-1", "Actions::Action::start")
    );
    assert_eq!(rep.unresolved.len(), 1);
    assert!(validate(&write(&d2)).is_empty());
    let rep = refresh(&mut d2, &dir);
    assert!(rep.rebound.is_empty() && rep.hints_updated == 0);
}

fn dir_of(src: &str, name: &str) -> (PathBuf, Loaded) {
    let d = tmp(name);
    std::fs::write(d.join("model.sysml"), src).unwrap();
    let l = Loaded::load(&d, 0).unwrap();
    (d, l)
}

#[test]
fn satisfy_end_binds_without_by_keyword() {
    let src = "package P { requirement def R; part pump; part bypassValve; part by2; satisfy R by bypassValve; }";
    let (_d, l) = dir_of(src, "sat");
    let t = &l.trees[0];
    let sat = t.elements.iter().find(|e| e.kind == "satisfy").unwrap();
    assert_eq!(sat.ends, ["R", "bypassValve"]);
    let v1 = r#"{"version":1,"kind":"general","root":"P","sources":[],"nodes":[{"id":"n1","ref":"P"}],"edges":[{"id":"e1","locator":{"owner":"P","kind":"satisfy","ends":["R","bypassValve"]},"source":"n1","target":"n1"}]}"#;
    let Versioned::V1(v1) = read(v1).unwrap() else {
        panic!()
    };
    let (d2, rep) = upgrade(&v1, &l.directory());
    assert!(rep.unresolved.is_empty(), "{rep:?}");
    assert!(d2.edges[0].element.id.is_some());
}

#[test]
fn twin_implied_successions_get_distinct_ids() {
    let src = "package P { action a { first start; then action x; then action y; first start; then action x; } }";
    let (_d, l) = dir_of(src, "twins");
    let loc = |i: Option<u32>| {
        format!(
            r#"{{"owner":"P::a","kind":"succession","ends":["start","x"]{}}}"#,
            i.map(|i| format!(r#","index":{i}"#)).unwrap_or_default()
        )
    };
    let v1 = format!(
        r#"{{"version":1,"kind":"actionFlow","root":"P::a","sources":[],"nodes":[{{"id":"n1","ref":"P::a"}}],"edges":[{{"id":"e1","locator":{},"source":"n1","target":"n1"}},{{"id":"e2","locator":{},"source":"n1","target":"n1"}}]}}"#,
        loc(Some(0)),
        loc(Some(1))
    );
    let Versioned::V1(v1) = read(&v1).unwrap() else {
        panic!()
    };
    let dir = l.directory();
    let (mut d2, rep) = upgrade(&v1, &dir);
    assert!(rep.unresolved.is_empty(), "{rep:?}");
    let (a, b) = (
        d2.edges[0].element.id.clone(),
        d2.edges[1].element.id.clone(),
    );
    assert!(a.is_some() && b.is_some() && a != b);
    assert_eq!(d2.edges[1].element.locator.as_ref().unwrap().index, Some(1));
    assert!(refresh(&mut d2, &dir).rebound.is_empty());
}

#[test]
fn collapsed_false_and_colliding_fields_survive() {
    let (_d, l) = model_dir("coll");
    let v1 = r#"{"version":1,"kind":"general","root":"P","sources":[],"nodes":[{"id":"n1","ref":"P","collapsed":false,"hint":"keep","key":"k"}],"edges":[]}"#;
    let Versioned::V1(v1) = read(v1).unwrap() else {
        panic!()
    };
    let (d2, _) = upgrade(&v1, &l.directory());
    let text = write(&d2);
    assert!(text.contains("\"collapsed\": false"));
    assert!(text.contains("\"x-v1-hint\": \"keep\"") && text.contains("\"x-v1-key\": \"k\""));
    let Versioned::V2(back) = read(&text).unwrap() else {
        panic!()
    };
    assert_eq!(back.nodes[0].key, "n1");
    assert_eq!(back.nodes[0].element.hint.as_deref(), Some("P"));
    assert_eq!(write(&back), text);
}

#[test]
fn ids_in_written_files_are_valid() {
    let (_d, l) = model_dir("valid");
    let Versioned::V1(v1) = read(V1).unwrap() else {
        panic!()
    };
    let (d2, _) = upgrade(&v1, &l.directory());
    for id in d2.nodes.iter().filter_map(|n| n.element.id.as_ref()) {
        assert!(is_valid_id(id));
    }
}

// ---- the mark of a route drawn by hand (#1073) ----

#[test]
fn byhand_is_optional_valid_and_kept_when_read_and_written() {
    let with = |hand: &str| {
        format!(
            r#"{{"version":2,"kind":"general","root":{{"id":"{}"}},"sources":[],"nodes":[],"edges":[{{"key":"e1","id":"{}","source":"n1","target":"n2","points":[{{"x":0,"y":0}},{{"x":10,"y":0}}]{hand}}}]}}"#,
            "01HZZZZZZZZZZZZZZZZZZZZZZZ", "01HZZZZZZZZZZZZZZZZZZZZZZZ"
        )
    };
    // A file without the mark and one with it are valid; an older reader keeps the key it does not know.
    assert!(validate(&with("")).iter().all(|e| !e.contains("byHand")));
    assert!(validate(&with(r#","byHand":true"#))
        .iter()
        .all(|e| !e.contains("byHand")));
    assert!(!validate(&with(r#","byHand":"yes""#)).is_empty());
    let Ok(Versioned::V2(d)) = read(&with(r#","byHand":true"#)) else {
        panic!("not read")
    };
    assert_eq!(d.edges[0].extra.get("byHand"), Some(&Value::Bool(true)));
    assert!(write(&d).contains("\"byHand\": true"));
    let Ok(Versioned::V2(plain)) = read(&with("")) else {
        panic!("not read")
    };
    assert!(!write(&plain).contains("byHand"));
}
