use super::*;
use crate::model::ElementTree;
use crate::parser::parse;

fn tree(src: &str) -> ElementTree {
    let p = parse(src);
    assert!(p.is_clean(), "{:?}", p.errors);
    ElementTree::build(&p.cst)
}

/// Reconcile a set of (file, source) texts; returns the result and a lookup by file + name.
fn run(prev: &Sidecar, files: &[(&str, &str)], now: u64) -> (Reconciled, Vec<ElementTree>) {
    let trees: Vec<ElementTree> = files.iter().map(|(_, s)| tree(s)).collect();
    let inputs: Vec<FileInput> = files
        .iter()
        .zip(&trees)
        .map(|((f, s), t)| FileInput {
            file: f,
            tree: t,
            source: s,
        })
        .collect();
    (reconcile(prev, &inputs, now), trees)
}

fn id_of(r: &Reconciled, trees: &[ElementTree], file: usize, name: &str) -> String {
    let i = trees[file]
        .elements
        .iter()
        .position(|e| e.name.as_deref() == Some(name))
        .unwrap();
    r.ids[file][i].clone()
}

#[test]
fn mint_format_and_uniqueness() {
    let re = |s: &str| is_valid_id(s);
    let a = mint_id();
    assert!(a.starts_with("e_") && re(&a), "{a}");
    assert_ne!(a, mint_id());
    for _ in 0..200 {
        assert!(re(&mint_id()));
    }
    assert!(
        !re("e_ABCDEFGHJKMN") && !re("e_abcdefghijkl") && !re("e_short") && !re("x_0123456789ab")
    );
}

#[test]
fn library_ids_are_deterministic() {
    let a = library_id("2.0", "ScalarValues::Real");
    assert_eq!(a, library_id("2.0", "ScalarValues::Real"));
    assert!(a.starts_with("lib_") && is_valid_id(&a));
    assert_ne!(a, library_id("2.1", "ScalarValues::Real"));
    assert_ne!(a, library_id("2.0", "ScalarValues::Integer"));
}

#[test]
fn unchanged_keeps_ids() {
    let src = "package P { part def A; part def B; }";
    let (r1, t) = run(&Sidecar::default(), &[("a.sysml", src)], 0);
    let (r2, _) = run(&r1.sidecar, &[("a.sysml", src)], 1);
    assert_eq!(r1.ids, r2.ids);
    assert_eq!(r1.sidecar.elements.len(), t[0].elements.len());
    assert!(r2.sidecar.tombstones.is_empty());
}

#[test]
fn rename_keeps_id() {
    let (r1, t1) = run(
        &Sidecar::default(),
        &[("a.sysml", "package P { part def A { attribute x; } }")],
        0,
    );
    let (r2, t2) = run(
        &r1.sidecar,
        &[("a.sysml", "package P { part def Renamed { attribute x; } }")],
        1,
    );
    assert_eq!(id_of(&r1, &t1, 0, "A"), id_of(&r2, &t2, 0, "Renamed"));
    assert_eq!(id_of(&r1, &t1, 0, "x"), id_of(&r2, &t2, 0, "x"));
}

#[test]
fn move_across_files_keeps_id() {
    let (r1, t1) = run(
        &Sidecar::default(),
        &[
            ("a.sysml", "package P { part def A { attribute x; } }"),
            ("b.sysml", "package Q { }"),
        ],
        0,
    );
    let (r2, t2) = run(
        &r1.sidecar,
        &[
            ("a.sysml", "package P { }"),
            ("b.sysml", "package Q { part def A { attribute x; } }"),
        ],
        1,
    );
    assert_eq!(id_of(&r1, &t1, 0, "A"), id_of(&r2, &t2, 1, "A"));
    assert_eq!(id_of(&r1, &t1, 0, "x"), id_of(&r2, &t2, 1, "x"));
    assert!(r2.ambiguities.is_empty());
}

#[test]
fn move_within_file_keeps_id() {
    let (r1, t1) = run(
        &Sidecar::default(),
        &[(
            "a.sysml",
            "package P { part def A { attribute x; } } package Q { }",
        )],
        0,
    );
    let (r2, t2) = run(
        &r1.sidecar,
        &[(
            "a.sysml",
            "package P { } package Q { part def A { attribute x; } }",
        )],
        1,
    );
    assert_eq!(id_of(&r1, &t1, 0, "A"), id_of(&r2, &t2, 0, "A"));
}

#[test]
fn reorder_keeps_ids() {
    let (r1, t1) = run(
        &Sidecar::default(),
        &[(
            "a.sysml",
            "package P { part def A; part def B; part def C; }",
        )],
        0,
    );
    let (r2, t2) = run(
        &r1.sidecar,
        &[(
            "a.sysml",
            "package P { part def C; part def A; part def B; }",
        )],
        1,
    );
    for n in ["A", "B", "C"] {
        assert_eq!(id_of(&r1, &t1, 0, n), id_of(&r2, &t2, 0, n));
    }
}

#[test]
fn delete_then_recreate_gets_new_id_and_tombstone() {
    let (r1, t1) = run(
        &Sidecar::default(),
        &[("a.sysml", "package P { part def A; part def B; }")],
        100,
    );
    let old = id_of(&r1, &t1, 0, "A");
    let (r2, _) = run(
        &r1.sidecar,
        &[("a.sysml", "package P { part def B; }")],
        200,
    );
    assert!(!r2.sidecar.elements.contains_key(&old));
    assert_eq!(r2.sidecar.tombstones[&old].deleted_at, 200);
    let (r3, t3) = run(
        &r2.sidecar,
        &[("a.sysml", "package P { part def A; part def B; }")],
        300,
    );
    assert_ne!(old, id_of(&r3, &t3, 0, "A"));
    assert!(r3.sidecar.tombstones.contains_key(&old));
    // Tombstones expire after 30 days.
    let (r4, _) = run(
        &r3.sidecar,
        &[("a.sysml", "package P { part def A; part def B; }")],
        200 + 31 * 86400,
    );
    assert!(r4.sidecar.tombstones.is_empty());
}

#[test]
fn duplicate_content_is_deterministic() {
    let src = "package P { part def D; part def D; }";
    let (r1, _) = run(&Sidecar::default(), &[("a.sysml", src)], 0);
    let (r2, _) = run(&r1.sidecar, &[("a.sysml", src)], 1);
    assert_eq!(r1.ids, r2.ids);
    assert_ne!(r1.ids[0][1], r1.ids[0][2]);
}

#[test]
fn ambiguous_rename_mints_and_reports() {
    let (r1, _) = run(
        &Sidecar::default(),
        &[("a.sysml", "package P { part def A; part def B; }")],
        0,
    );
    let (r2, _) = run(
        &r1.sidecar,
        &[("a.sysml", "package P { part def X; part def Y; }")],
        1,
    );
    assert_eq!(r2.ambiguities.len(), 1);
    assert_eq!(r2.ambiguities[0].rule, 2);
    for id in r2.sidecar.elements.keys() {
        if id != &r2.ids[0][0] {
            assert!(!r1.sidecar.elements.contains_key(id));
        }
    }
}

#[test]
fn missing_sidecar_mints_all() {
    let dir = std::env::temp_dir().join(format!("sysml-ids-{}", mint_id()));
    let sc = Sidecar::load(&Sidecar::path_for(&dir)).unwrap();
    assert!(sc.elements.is_empty());
    let (r, t) = run(&sc, &[("a.sysml", "package P { part def A; }")], 0);
    assert_eq!(r.sidecar.elements.len(), t[0].elements.len());
    assert!(r.ids[0].iter().all(|i| is_valid_id(i)));
}

#[test]
fn sidecar_round_trip_is_byte_stable_sorted_one_per_line() {
    let (r, _) = run(
        &Sidecar::default(),
        &[(
            "a.sysml",
            "package P { part def A { attribute x; } part def B; }",
        )],
        5,
    );
    let (r2, _) = run(
        &r.sidecar,
        &[("a.sysml", "package P { part def A { attribute x; } }")],
        6,
    );
    let text = r2.sidecar.to_text();
    let back = Sidecar::from_text(&text).unwrap();
    assert_eq!(back, r2.sidecar);
    assert_eq!(back.to_text(), text);
    assert!(text.ends_with("}\n"));
    // One element per line, sorted by ID.
    let (elements_part, tomb_part) = text.split_once("\"tombstones\"").unwrap();
    let ids: Vec<&str> = elements_part
        .lines()
        .filter(|l| l.starts_with("    \"e_"))
        .map(|l| &l[5..l.find("\":").unwrap()])
        .collect();
    let mut sorted = ids.clone();
    sorted.sort();
    assert_eq!(ids, sorted);
    assert_eq!(ids.len(), r2.sidecar.elements.len());
    assert_eq!(
        tomb_part
            .lines()
            .filter(|l| l.starts_with("    \"e_"))
            .count(),
        1
    );
}

#[test]
fn save_and_load_atomic() {
    let dir = std::env::temp_dir().join(format!("sysml-ids-{}", mint_id()));
    let (r, _) = run(
        &Sidecar::default(),
        &[("a.sysml", "package P { part def A; }")],
        0,
    );
    let p = Sidecar::path_for(&dir);
    r.sidecar.save(&p).unwrap();
    assert!(!p.with_extension("json.tmp").exists());
    assert_eq!(Sidecar::load(&p).unwrap(), r.sidecar);
    std::fs::remove_dir_all(&dir).unwrap();
}
