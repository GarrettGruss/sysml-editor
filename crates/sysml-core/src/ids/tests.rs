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

/// A copy nearer to the root than its original is a new element.
#[test]
fn a_shallower_copy_does_not_take_the_id() {
    let old = "package P { package Q { part def A { attribute x; } } }";
    let (r1, t1) = run(&Sidecar::default(), &[("a.sysml", old)], 0);
    let copy = "package Q { part def A { attribute x; } }";
    for files in [
        vec![("a.sysml", old), ("b.sysml", copy)],
        vec![("0.sysml", copy), ("a.sysml", old)],
    ] {
        let (r2, _) = run(&r1.sidecar, &files, 1);
        let i = files.iter().position(|f| f.0 == "a.sysml").unwrap();
        assert_eq!(r2.ids[i], r1.ids[0]);
        assert!(r2.sidecar.tombstones.is_empty());
    }
    assert_eq!(r1.ids[0].len(), t1[0].elements.len());
}

/// The state another clone saved is loaded over the local hashes of this one (`git pull`).
#[test]
fn stale_hashes_after_a_pull_give_no_wrong_id() {
    let (dir, sc) = saved("package P { part def A { attribute x; } part def B { attribute y; } }");
    let lp = dir.join(".sysml/ids.local.json");
    let local = std::fs::read_to_string(&lp).unwrap();
    let id = |s: &Sidecar, n: &str| {
        let mut it = s.elements.iter().filter(|(_, e)| e.name() == n);
        it.next().unwrap().0.clone()
    };
    // There: A was renamed to C, and a new A got the text of B, whose own text changed.
    let theirs = [(
        "a.sysml",
        "package P { part def C { attribute x; } part def B { attribute z; } }",
    )];
    let (r, _) = run(&sc, &theirs, 1);
    let theirs = [(
        "a.sysml",
        "package P { part def C { attribute x; } part def A { attribute y; } part def B { attribute z; } }",
    )];
    let (r, _) = run(&r.sidecar, &theirs, 2);
    r.sidecar.save(&Sidecar::path_for(&dir)).unwrap();
    std::fs::write(&lp, local).unwrap();
    let (here, _) = run(&reload(&dir), &theirs, 3);
    assert_eq!(here.ids, r.ids);
    assert_eq!(id(&here.sidecar, "C"), id(&sc, "A"));
    assert_eq!(id(&here.sidecar, "B"), id(&sc, "B"));
    std::fs::remove_dir_all(&dir).unwrap();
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
fn sidecar_round_trip_is_byte_stable_in_text_order_one_per_line() {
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
        6 * 86400,
    );
    let text = r2.sidecar.to_text();
    let back = Sidecar::from_text(&text).unwrap();
    assert!(back.elements.keys().eq(r2.sidecar.elements.keys()));
    assert_eq!(back.to_text(), text);
    assert!(!text.contains(&r2.sidecar.elements.values().next().unwrap().content_hash));
    assert!(text.ends_with("}\n"));
    // One element per line, in the order of the text (P, A, x).
    let (elements_part, tomb_part) = text.split_once("\"tombstones\"").unwrap();
    let ids: Vec<&str> = elements_part
        .lines()
        .filter(|l| l.starts_with("    \"e_") && !l.contains("deletedAt"))
        .map(|l| &l[5..l.find("\":").unwrap()])
        .collect();
    assert_eq!(ids, r2.ids[0]);
    assert_eq!(ids.len(), r2.sidecar.elements.len());
    // The deleted element (B) keeps its line in the same block, after its neighbour x; the
    // `tombstones` block is empty.
    assert_eq!(tomb_part.trim(), ": {}\n}".trim());
    let lines: Vec<&str> = elements_part
        .lines()
        .filter(|l| l.starts_with("    \"e_"))
        .collect();
    assert_eq!(lines.len(), 4);
    assert!(lines[3].contains("\"deletedAt\":518400"), "{}", lines[3]);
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
    let left = std::fs::read_dir(p.parent().unwrap())
        .unwrap()
        .filter(|e| {
            e.as_ref()
                .unwrap()
                .file_name()
                .to_string_lossy()
                .ends_with(".tmp")
        })
        .count();
    assert_eq!(left, 0, "no temp files left behind");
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
                broken: false,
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

/// Files with syntax errors (#1000): no ID is lost or given to another element.
mod broken_files {
    use super::*;
    use crate::ids::live::PENDING_WINDOW_SECS;
    use crate::ids::{reconcile_broken, IdTable, Input};

    const GOOD: &str = "package G { part def Keep; }";
    const BAD: &str =
        "package P { part def Wheel { attribute r; attribute s = 2; } part def Axle; }";
    const BAD_BROKEN: &str =
        "package P { part def ( Wheel { attribute r; attribute s = 2; } part def Axle; ";

    fn check(prev: &Sidecar, files: &[(&str, &str)]) -> Sidecar {
        let parsed: Vec<_> = files.iter().map(|(_, s)| parse(s)).collect();
        let trees: Vec<_> = parsed.iter().map(|p| ElementTree::build(&p.cst)).collect();
        let broken: Vec<bool> = parsed.iter().map(|p| !p.is_clean()).collect();
        let inputs: Vec<FileInput> = files
            .iter()
            .zip(&trees)
            .map(|((file, source), tree)| FileInput { file, tree, source })
            .collect();
        reconcile_broken(prev, &inputs, &broken, 100)
            .unwrap()
            .sidecar
    }

    fn id(sc: &Sidecar, name: &str) -> String {
        let mut it = sc.elements.iter().filter(|(_, e)| e.name() == name);
        let id = it.next().unwrap_or_else(|| panic!("no {name}")).0.clone();
        assert!(it.next().is_none(), "two of {name}");
        id
    }

    #[test]
    fn break_and_repair_changes_nothing() {
        let start = check(
            &Sidecar::default(),
            &[("a", GOOD), ("b", BAD), ("c", "part def C;")],
        );
        for broken in [
            BAD_BROKEN,
            "package P { part def Wheel {",
            "package P { part def Wh",
            "",
            "}{",
        ] {
            let mid = check(
                &start,
                &[("a", GOOD), ("b", broken), ("c", "part def ; ; C (")],
            );
            if !broken.is_empty() {
                assert_eq!(mid, start, "{broken}");
            }
            let end = check(&mid, &[("a", GOOD), ("b", BAD), ("c", "part def C;")]);
            if !broken.is_empty() {
                assert_eq!(end, start, "{broken}");
            }
        }
    }

    #[test]
    fn a_move_out_of_or_into_a_broken_file_keeps_the_ids() {
        let start = check(&Sidecar::default(), &[("a", GOOD), ("b", BAD)]);
        let wheel = "part def Wheel { attribute r; attribute s = 2; }";
        let good = format!("package G {{ part def Keep; {wheel} }}");
        let mid = check(
            &start,
            &[("a", &good), ("b", "package P { part def Axle; ")],
        );
        assert_eq!(id(&mid, "Wheel"), id(&start, "Wheel"));
        assert_eq!(mid.elements[&id(&mid, "Wheel")].file, "a");
        assert_eq!(id(&mid, "s"), id(&start, "s"));
        let end = check(&mid, &[("a", &good), ("b", "package P { part def Axle; }")]);
        for n in ["Wheel", "r", "s", "Axle", "Keep"] {
            assert_eq!(id(&end, n), id(&start, n), "{n}");
        }
        // Into the broken file: gone from the good one, taken up when the file is repaired.
        let into = BAD.replace("Axle; }", "Axle; part def Keep; }");
        let g = "package G { }";
        let mid = check(
            &start,
            &[("a", g), ("b", &into.replace("Axle; ", "( Axle; "))],
        );
        assert!(mid.tombstones.is_empty());
        let end = check(&mid, &[("a", g), ("b", &into)]);
        assert_eq!(id(&end, "Keep"), id(&start, "Keep"));
    }

    #[test]
    fn a_copy_does_not_take_the_id_of_the_broken_original() {
        let start = check(&Sidecar::default(), &[("a", GOOD), ("b", BAD)]);
        let good = "package G { part def Keep; part def Wheel { attribute r; attribute s = 2; } }";
        let mid = check(&start, &[("a", good), ("b", BAD_BROKEN)]);
        let end = check(&mid, &[("a", good), ("b", BAD)]);
        assert_eq!(end.elements[&id(&start, "Wheel")].file, "b");
        assert_eq!(end.elements[&id(&start, "s")].file, "b");
        assert!(end.tombstones.is_empty());
    }

    #[test]
    fn a_renamed_broken_file_keeps_its_ids_and_a_deletion_elsewhere_is_final() {
        let start = check(&Sidecar::default(), &[("a", GOOD), ("b", BAD)]);
        let mid = check(&start, &[("a", "package G { }"), ("b2", BAD_BROKEN)]);
        assert!(mid.tombstones.contains_key(&id(&start, "Keep")));
        assert_eq!(mid.tombstones.len(), 1);
        let end = check(&mid, &[("a", "package G { }"), ("b2", BAD)]);
        for n in ["P", "Wheel", "r", "s", "Axle"] {
            assert_eq!(id(&end, n), id(&start, n), "{n}");
        }
    }

    #[test]
    fn a_running_server_keeps_the_ids_of_a_file_that_stays_broken() {
        let mut t = IdTable::default();
        let step = |t: &mut IdTable, f: &str, s: &str, now: u64| {
            let p = parse(s);
            let tr = ElementTree::build(&p.cst);
            let input = Input {
                key: f,
                rel: f,
                tree: &tr,
                source: s,
                broken: !p.is_clean(),
            };
            t.update(&[input], &[], &[], now).unwrap();
        };
        step(&mut t, "a", GOOD, 100);
        step(&mut t, "b", BAD, 100);
        let start = t.sidecar().clone();
        let mut now = 100;
        for text in [BAD_BROKEN, "package P { part def Wh", "package P { ("] {
            now += 5 * PENDING_WINDOW_SECS;
            step(&mut t, "b", text, now);
            step(
                &mut t,
                "a",
                "package G { part def Keep; part def New; }",
                now + 1,
            );
            t.flush_pending(now + 2 * PENDING_WINDOW_SECS, true);
        }
        step(&mut t, "b", BAD, now + 100);
        t.flush_pending(now + 200, true);
        for n in ["P", "Wheel", "r", "s", "Axle", "Keep"] {
            assert_eq!(id(t.sidecar(), n), id(&start, n), "{n}");
        }
        // Cut from the broken file first, pasted into the other one much later.
        step(&mut t, "b", "package P { part def ( Axle; ", now + 300);
        let good = "package G { part def Keep; part def Wheel { attribute r; attribute s = 2; } }";
        step(&mut t, "a", good, now + 400);
        step(&mut t, "b", "package P { part def Axle; }", now + 500);
        t.flush_pending(now + 600, true);
        for n in ["Wheel", "r", "s", "Axle"] {
            assert_eq!(id(t.sidecar(), n), id(&start, n), "{n}");
        }
    }
}

/// A project folder with `a.sysml` reconciled and saved; returns the folder and the saved sidecar.
fn saved(src: &str) -> (std::path::PathBuf, Sidecar) {
    let dir = std::env::temp_dir().join(format!("sysml-ids-{}", mint_id().unwrap()));
    std::fs::create_dir_all(&dir).unwrap();
    let (r, _) = run(&Sidecar::default(), &[("a.sysml", src)], 0);
    r.sidecar.save(&Sidecar::path_for(&dir)).unwrap();
    (dir, r.sidecar)
}

fn reload(dir: &std::path::Path) -> Sidecar {
    Sidecar::load(&Sidecar::path_for(dir), dir).unwrap().0
}

#[test]
fn ids_file_holds_no_hash_and_a_text_edit_does_not_change_it() {
    let (dir, sc) = saved("package P { part def A { attribute x; } }");
    let text = std::fs::read_to_string(Sidecar::path_for(&dir)).unwrap();
    assert!(!text.contains(&sc.elements.values().next().unwrap().content_hash));
    let (r2, _) = run(
        &sc,
        &[(
            "a.sysml",
            "package P { part def A { attribute x : Real; } }",
        )],
        1,
    );
    assert_ne!(r2.sidecar, sc, "hashes differ");
    assert_eq!(r2.sidecar.to_text(), sc.to_text());
    r2.sidecar.save(&Sidecar::path_for(&dir)).unwrap();
    assert_eq!(
        std::fs::read_to_string(Sidecar::path_for(&dir)).unwrap(),
        text
    );
    assert_eq!(reload(&dir), r2.sidecar);
    std::fs::remove_dir_all(&dir).unwrap();
}

#[test]
fn rename_with_editor_closed_keeps_id_with_local_file_and_mints_without() {
    let (dir, sc) = saved("package P { part def A { attribute x; } }");
    let renamed = [("a.sysml", "package P { part def B { attribute x; } }")];
    let a_id = sc
        .elements
        .iter()
        .find(|(_, e)| e.name() == "A")
        .unwrap()
        .0
        .clone();
    let (r, t) = run(&reload(&dir), &renamed, 1);
    assert_eq!(id_of(&r, &t, 0, "B"), a_id);
    std::fs::remove_file(dir.join(".sysml/ids.local.json")).unwrap();
    let (r, t) = run(&reload(&dir), &renamed, 1);
    assert_ne!(id_of(&r, &t, 0, "B"), a_id);
    assert_eq!(r.sidecar.elements.len(), 3);
    std::fs::remove_dir_all(&dir).unwrap();
}

#[test]
fn damaged_or_foreign_local_file_is_ignored() {
    let (dir, sc) = saved("package P { part def A; }");
    let lp = dir.join(".sysml/ids.local.json");
    std::fs::write(&lp, "{ not json").unwrap();
    assert!(reload(&dir)
        .elements
        .values()
        .all(|e| e.content_hash.is_empty()));
    // Hashes recorded for another state of the ID file (here: the entry moved to another file).
    std::fs::write(&lp, sc.local_text().unwrap()).unwrap();
    let mut moved = sc.clone();
    for e in moved.elements.values_mut() {
        e.file = "b.sysml".into();
    }
    std::fs::write(Sidecar::path_for(&dir), moved.to_text()).unwrap();
    assert!(reload(&dir)
        .elements
        .values()
        .all(|e| e.content_hash.is_empty()));
    std::fs::remove_dir_all(&dir).unwrap();
}

#[test]
fn old_file_with_hashes_is_read_and_written_in_the_new_form() {
    let (dir, sc) = saved("package P { part def A; }");
    let mut old = String::from("{\n  \"version\": 1,\n  \"elements\": {\n");
    let rows: Vec<String> = sc
        .elements
        .iter()
        .map(|(id, e)| {
            format!(
                "    \"{id}\": {{\"contentHash\":\"{}\",\"file\":\"a.sysml\",\"kind\":\"{}\",\"ordinal\":0,\"path\":{}}}",
                e.content_hash, e.kind, serde_json::json!(e.path)
            )
        })
        .collect();
    old.push_str(&rows.join(",\n"));
    old.push_str("\n  },\n  \"tombstones\": {}\n}\n");
    std::fs::remove_file(dir.join(".sysml/ids.local.json")).unwrap();
    std::fs::write(Sidecar::path_for(&dir), old).unwrap();
    let got = reload(&dir);
    assert_eq!(got, sc, "hashes from the old file are used");
    got.save(&Sidecar::path_for(&dir)).unwrap();
    let text = std::fs::read_to_string(Sidecar::path_for(&dir)).unwrap();
    assert!(!text.contains(&sc.elements.values().next().unwrap().content_hash));
    assert!(dir.join(".sysml/ids.local.json").exists());
    std::fs::remove_dir_all(&dir).unwrap();
}

#[test]
fn tombstone_hash_goes_to_the_local_file_too() {
    let (dir, sc) = saved("package P { part def A; part def B; }");
    let (r, _) = run(&sc, &[("a.sysml", "package P { part def B; }")], 5 * 86400);
    assert_eq!(r.sidecar.tombstones.len(), 1);
    r.sidecar.save(&Sidecar::path_for(&dir)).unwrap();
    let t = std::fs::read_to_string(Sidecar::path_for(&dir)).unwrap();
    assert!(t.contains("deletedAt"));
    assert_eq!(reload(&dir), r.sidecar);
    std::fs::remove_dir_all(&dir).unwrap();
}

/// #1055: a deleted element keeps its line where it stood (between its neighbours), with
/// `deletedAt`; and nothing else about it changes.
#[test]
fn a_deleted_element_keeps_its_line_and_comes_back_with_its_id() {
    let (r, _) = run(
        &Sidecar::default(),
        &[(
            "a.sysml",
            "package P { part def A; part def B; part def C; part def D; }",
        )],
        0,
    );
    let id = |sc: &Sidecar, n: &str| {
        sc.elements
            .iter()
            .find(|(_, e)| e.name() == n)
            .unwrap()
            .0
            .clone()
    };
    let b = id(&r.sidecar, "B");
    let (r2, _) = run(
        &r.sidecar,
        &[(
            "a.sysml",
            "package P { part def A; part def C; part def D; }",
        )],
        3 * 86400,
    );
    let (r3, _) = run(
        &r2.sidecar,
        &[("a.sysml", "package P { part def A; part def C; }")],
        4 * 86400,
    );
    let text = r3.sidecar.to_text();
    let order: Vec<String> = text
        .lines()
        .filter(|l| l.starts_with("    \"e_"))
        .map(|l| l[5..l.find("\":").unwrap()].to_string())
        .collect();
    let pos = |i: &str| order.iter().position(|o| o == i).unwrap();
    let (a, c, d) = (
        id(&r.sidecar, "A"),
        id(&r.sidecar, "C"),
        id(&r.sidecar, "D"),
    );
    assert!(
        pos(&a) < pos(&b) && pos(&b) < pos(&c) && pos(&c) < pos(&d),
        "{text}"
    );
    assert!(text.contains("\"tombstones\": {}"));
    // Written, read and written again: same bytes, same tombstones.
    let back = Sidecar::from_text(&text).unwrap();
    assert_eq!(back.tombstones.len(), 2);
    assert_eq!(back.to_text(), text);
    // A tombstone is no match for a re-created element (OQ2, as before this change); what it
    // keeps is its data: the entry of B is the one it had as a live element.
    assert_eq!(back.tombstones[&b].entry.path, r.sidecar.elements[&b].path);
    assert_eq!(back.tombstones[&b].entry.file, r.sidecar.elements[&b].file);
}
