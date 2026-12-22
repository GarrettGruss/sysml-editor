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
    (reconcile(prev, &inputs, now).unwrap(), trees)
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
    let a = mint_id().unwrap();
    assert!(a.starts_with("e_") && re(&a), "{a}");
    assert_ne!(a, mint_id().unwrap());
    for _ in 0..200 {
        assert!(re(&mint_id().unwrap()));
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
    let dir = std::env::temp_dir().join(format!("sysml-ids-{}", mint_id().unwrap()));
    let (sc, w) = Sidecar::load(&Sidecar::path_for(&dir), &dir).unwrap();
    assert!(w.is_empty());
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
    let dir = std::env::temp_dir().join(format!("sysml-ids-{}", mint_id().unwrap()));
    let (r, _) = run(
        &Sidecar::default(),
        &[("a.sysml", "package P { part def A; }")],
        0,
    );
    let p = Sidecar::path_for(&dir);
    r.sidecar.save(&p).unwrap();
    let left = std::fs::read_dir(p.parent().unwrap()).unwrap().count();
    assert_eq!(left, 1, "no temp files left behind");
    assert_eq!(Sidecar::load(&p, &dir).unwrap().0, r.sidecar);
    std::fs::remove_dir_all(&dir).unwrap();
}

#[test]
fn same_top_level_name_in_two_files_never_swaps() {
    let files = [
        ("a.sysml", "package P { part def A; }"),
        ("b.sysml", "package P { part def B; }"),
    ];
    let (r1, _) = run(&Sidecar::default(), &files, 0);
    assert_ne!(r1.ids[0][0], r1.ids[1][0]);
    let (r2, _) = run(&r1.sidecar, &files, 1);
    assert_eq!(r1.ids, r2.ids);
    let (r3, _) = run(&r2.sidecar, &files, 2);
    assert_eq!(r1.ids, r3.ids);
    // Reversed file order must not swap either.
    let rev = [files[1], files[0]];
    let (r4, _) = run(&r3.sidecar, &rev, 3);
    assert_eq!(r4.ids[0], r1.ids[1]);
    assert_eq!(r4.ids[1], r1.ids[0]);
}

#[test]
fn conflict_marker_file_is_salvaged() {
    let dir = std::env::temp_dir().join(format!("sysml-ids-{}", mint_id().unwrap()));
    std::fs::write(dir.join("x"), "").ok();
    std::fs::create_dir_all(&dir).unwrap();
    std::fs::write(dir.join("a.sysml"), "").unwrap();
    let ent = |f: &str, n: &str| {
        format!("{{\"contentHash\":\"h\",\"file\":\"{f}\",\"kind\":\"part def\",\"ordinal\":0,\"path\":[\"{n}\"]}}")
    };
    let text = format!(
        "{{\n  \"version\": 1,\n  \"elements\": {{\n<<<<<<< HEAD\n    \"e_00000000000a\": {},\n    \"e_00000000000b\": {},\n=======\n    \"e_00000000000b\": {},\n    \"e_00000000000c\": {}\n>>>>>>> other\n  }},\n  \"tombstones\": {{}}\n}}\n",
        ent("a.sysml", "A"),
        ent("gone.sysml", "B"),
        ent("a.sysml", "B2"),
        ent("a.sysml", "C")
    );
    let p = Sidecar::path_for(&dir);
    std::fs::create_dir_all(p.parent().unwrap()).unwrap();
    std::fs::write(&p, text).unwrap();
    let (sc, warnings) = Sidecar::load(&p, &dir).unwrap();
    assert!(!warnings.is_empty());
    assert_eq!(sc.elements.len(), 3);
    assert_eq!(sc.elements["e_00000000000b"].file, "a.sysml");
    std::fs::remove_dir_all(&dir).unwrap();
}

mod split_move {
    use super::*;
    use crate::ids::live::{IdTable, Input};

    const A_FULL: &str = "package A { part def Keep; part def Wheel { attribute r : Real; } }";
    const A_CUT: &str = "package A { part def Keep; }";
    const B_EMPTY: &str = "package B { }";
    const B_WHEEL: &str = "package B { part def Wheel { attribute r : Real; } }";

    fn step(t: &mut IdTable, files: &[(&str, &str)], now: u64) {
        let trees: Vec<ElementTree> = files.iter().map(|(_, s)| tree(s)).collect();
        let ins: Vec<Input> = files
            .iter()
            .zip(&trees)
            .map(|((k, s), tr)| Input {
                key: k,
                rel: k,
                tree: tr,
                source: s,
            })
            .collect();
        t.update(&ins, &[], &[], now).unwrap();
    }

    fn named(t: &IdTable, key: &str, src: &str, name: &str) -> String {
        let tr = tree(src);
        let i = tr
            .elements
            .iter()
            .position(|e| e.name.as_deref() == Some(name))
            .unwrap();
        t.id_of(key, i).unwrap().to_string()
    }

    fn start() -> (IdTable, String) {
        let mut t = IdTable::default();
        step(&mut t, &[("a", A_FULL), ("b", B_EMPTY)], 100);
        let id = named(&t, "a", A_FULL, "Wheel");
        (t, id)
    }

    #[test]
    fn move_over_two_revisions_keeps_id() {
        let (mut t, id) = start();
        step(&mut t, &[("a", A_CUT)], 110);
        assert!(t.has_pending());
        step(&mut t, &[("b", B_WHEEL)], 111);
        assert_eq!(named(&t, "b", B_WHEEL, "Wheel"), id);
        assert!(!t.has_pending());
        assert!(t.sidecar().tombstones.is_empty());
    }

    #[test]
    fn add_after_window_gets_new_id() {
        let (mut t, id) = start();
        step(&mut t, &[("a", A_CUT)], 110);
        step(
            &mut t,
            &[("b", B_WHEEL)],
            110 + super::super::live::PENDING_WINDOW_SECS,
        );
        assert_ne!(named(&t, "b", B_WHEEL, "Wheel"), id);
        assert!(t.sidecar().tombstones.contains_key(&id));
    }

    /// The second file's event can come seconds late; a look-alike added that late under the same
    /// owner with another name is a new element, not a rename.
    #[test]
    fn late_move_keeps_id_and_late_look_alike_does_not() {
        let (mut t, id) = start();
        step(&mut t, &[("a", A_CUT)], 110);
        step(&mut t, &[("b", B_WHEEL)], 118);
        assert_eq!(named(&t, "b", B_WHEEL, "Wheel"), id);

        let (mut t, id) = start();
        let other = "package A { part def Keep; part def Tyre { attribute r : Real; } }";
        step(&mut t, &[("a", A_CUT)], 110);
        step(&mut t, &[("a", other)], 118);
        assert_ne!(named(&t, "a", other, "Tyre"), id);
    }

    #[test]
    fn rename_in_one_file_is_unaffected() {
        let (mut t, id) = start();
        let renamed = "package A { part def Keep; part def Tyre { attribute r : Real; } }";
        step(&mut t, &[("a", renamed)], 110);
        assert!(!t.has_pending());
        assert_eq!(named(&t, "a", renamed, "Tyre"), id);
    }

    #[test]
    fn pending_is_not_written_as_final_and_restart_keeps_state() {
        let dir = std::env::temp_dir().join(format!("sysml-pend-{}", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();
        let p = dir.join("ids.json");
        let (mut t, id) = start();
        step(&mut t, &[("a", A_CUT)], 110);
        t.save(&p, 111, false).unwrap();
        let sc = Sidecar::load(&p, &dir).unwrap().0;
        assert!(sc.tombstones.is_empty());
        assert!(sc.elements.contains_key(&id));
        // Restart inside the window: both files reconcile in one revision, the ID survives.
        let mut t2 = IdTable::new(sc);
        step(&mut t2, &[("a", A_CUT), ("b", B_WHEEL)], 112);
        assert_eq!(named(&t2, "b", B_WHEEL, "Wheel"), id);
        // Shutdown commits what is still pending.
        t.save(&p, 112, true).unwrap();
        assert!(Sidecar::load(&p, &dir)
            .unwrap()
            .0
            .tombstones
            .contains_key(&id));
        let _ = std::fs::remove_dir_all(&dir);
    }
}
