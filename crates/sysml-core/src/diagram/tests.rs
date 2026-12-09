use super::*;
use crate::ids::is_valid_id;
use serde_json::{json, Value};
use std::collections::HashMap;
use std::path::{Path, PathBuf};

// ---- a small JSON Schema checker (the subset schemas/sysmld-v2.schema.json uses) ----

fn resolve<'a>(root: &'a Value, r: &str) -> &'a Value {
    let mut v = root;
    for p in r.trim_start_matches("#/").split('/') {
        v = &v[p];
    }
    v
}

fn check(root: &Value, s: &Value, v: &Value, at: &str, errs: &mut Vec<String>) {
    if let Some(r) = s.get("$ref").and_then(Value::as_str) {
        return check(root, resolve(root, r), v, at, errs);
    }
    if let Some(t) = s.get("type").and_then(Value::as_str) {
        let ok = match t {
            "object" => v.is_object(),
            "array" => v.is_array(),
            "string" => v.is_string(),
            "number" => v.is_number(),
            "integer" => v.is_i64() || v.is_u64(),
            "boolean" => v.is_boolean(),
            _ => true,
        };
        if !ok {
            errs.push(format!("{at}: expected {t}"));
            return;
        }
    }
    if let Some(e) = s.get("enum").and_then(Value::as_array) {
        if !e.contains(v) {
            errs.push(format!("{at}: {v} not in enum"));
        }
    }
    if s.get("pattern").is_some() && !v.as_str().is_some_and(is_valid_id) {
        errs.push(format!("{at}: {v} is not a valid element id"));
    }
    if let (Some(m), Some(x)) = (s.get("minLength").and_then(Value::as_u64), v.as_str()) {
        if (x.len() as u64) < m {
            errs.push(format!("{at}: too short"));
        }
    }
    if let (Some(m), Some(x)) = (s.get("minimum").and_then(Value::as_f64), v.as_f64()) {
        if x < m {
            errs.push(format!("{at}: below minimum"));
        }
    }
    if let Some(obj) = v.as_object() {
        for r in s
            .get("required")
            .and_then(Value::as_array)
            .into_iter()
            .flatten()
        {
            if !obj.contains_key(r.as_str().unwrap()) {
                errs.push(format!("{at}: missing {r}"));
            }
        }
        if let Some(any) = s.get("anyOf").and_then(Value::as_array) {
            let hit = any.iter().any(|a| {
                a["required"]
                    .as_array()
                    .unwrap()
                    .iter()
                    .all(|r| obj.contains_key(r.as_str().unwrap()))
            });
            if !hit {
                errs.push(format!("{at}: no reference (id, hint or locator)"));
            }
        }
        let props = s.get("properties").and_then(Value::as_object);
        for (k, x) in obj {
            match props.and_then(|p| p.get(k)) {
                Some(ps) => check(root, ps, x, &format!("{at}/{k}"), errs),
                None if s.get("additionalProperties") == Some(&json!(false)) => {
                    errs.push(format!("{at}: unexpected {k}"))
                }
                None => {}
            }
        }
    }
    if let (Some(items), Some(arr)) = (s.get("items"), v.as_array()) {
        for (i, x) in arr.iter().enumerate() {
            check(root, items, x, &format!("{at}/{i}"), errs);
        }
    }
}

fn validate(text: &str) -> Vec<String> {
    let schema: Value =
        serde_json::from_str(include_str!("../../../../schemas/sysmld-v2.schema.json")).unwrap();
    let v: Value = serde_json::from_str(text).unwrap();
    let mut errs = Vec::new();
    check(&schema, &schema, &v, "#", &mut errs);
    errs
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
    assert!(d2.nodes[1].collapsed);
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
