//! The incremental pipeline against full recomputation (design D130): after random edit
//! sequences the incrementally maintained diagnostics and name resolution equal those of a
//! workspace built from scratch, the parse cache round-trips, and the proportional budgets
//! (an edit costs a small fraction of a cold index) hold in debug builds too.

#[path = "../benches/support/workspace_gen.rs"]
mod gen;

use gen::{mutate, write_workspace, Rng};
use std::collections::HashMap;
use std::path::PathBuf;
use sysml_core::cache::ParseCache;
use sysml_core::engine::Engine;
use sysml_core::pipeline::load_files;
use sysml_core::validate::Diagnostic;
use sysml_core::workspace::Workspace;

fn tmp(name: &str) -> PathBuf {
    let d = PathBuf::from(env!("CARGO_TARGET_TMPDIR")).join(format!("inc-{name}"));
    let _ = std::fs::remove_dir_all(&d);
    d
}

fn engine_from(files: &[(String, PathBuf)], cache: Option<&ParseCache>) -> Engine {
    let mut e = Engine::new(Workspace::with_embedded_library());
    e.add_loaded(load_files(files, cache));
    e
}

/// Every (document, element, reference text) resolved to a stable (uri, element) pair.
type Resolution = (String, usize, String, Option<(String, u32)>);

fn resolutions(e: &Engine) -> Vec<Resolution> {
    let mut out = Vec::new();
    let mut docs: Vec<_> = e.ws.workspace_docs().collect();
    docs.sort_by(|a, b| a.1.uri.cmp(&b.1.uri));
    e.with_resolver(|r| {
        for (slot, d) in docs {
            for (i, el) in d.tree.elements.iter().enumerate() {
                let from = e.ws.eid(slot, i);
                for t in el.type_names.iter().chain(&el.specializes) {
                    let hit = r
                        .resolve(t, from)
                        .map(|id| (e.ws.uri(id.doc).to_string(), id.el));
                    out.push((d.uri.clone(), i, t.clone(), hit));
                }
            }
        }
    });
    out
}

fn assert_same_as_fresh(
    inc: &Engine,
    published: &HashMap<String, Vec<Diagnostic>>,
    files: &[(String, PathBuf)],
    texts: &HashMap<String, String>,
    context: &str,
) {
    let mut fresh = Engine::new(Workspace::with_embedded_library());
    for (key, _) in files {
        fresh.set_text(key, texts[key].clone());
    }
    for (key, diags) in fresh.all_diagnostics() {
        assert_eq!(
            published.get(&key),
            Some(&diags),
            "diagnostics of {key} differ {context}"
        );
    }
    assert_eq!(
        resolutions(inc),
        resolutions(&fresh),
        "resolution {context}"
    );
    // The indexes agree too.
    for name in ["P0", "P1", "P3", "D0_0", "D1_2", "Z"] {
        let a: Vec<_> = inc
            .ws
            .roots_named(name)
            .into_iter()
            .map(|i| (inc.ws.uri(i.doc).to_string(), i.el))
            .collect();
        let b: Vec<_> = fresh
            .ws
            .roots_named(name)
            .into_iter()
            .map(|i| (fresh.ws.uri(i.doc).to_string(), i.el))
            .collect();
        assert_eq!(a, b, "roots_named({name}) {context}");
    }
}

#[test]
fn incremental_equals_full_recompute_after_random_edits() {
    let (mut multi, mut bad) = (0, 0);
    for seed in [1u64, 7, 42] {
        let dir = tmp(&format!("rand{seed}"));
        let files = write_workspace(&dir, 24, 6, 0, seed);
        let mut inc = engine_from(&files, None);
        let mut texts: HashMap<String, String> = files
            .iter()
            .map(|(k, p)| (k.clone(), std::fs::read_to_string(p).unwrap()))
            .collect();
        let mut published: HashMap<String, Vec<Diagnostic>> =
            inc.all_diagnostics().into_iter().collect();
        let mut rng = Rng(seed.wrapping_mul(0x1234_5678_9ABC) | 1);
        for step in 0..30 {
            let key = files[rng.below(files.len())].0.clone();
            if step % 11 == 10 {
                // a deletion
                let affected = inc.remove(&key);
                texts.remove(&key);
                published.remove(&key);
                for (k, d) in inc.diagnostics(&affected) {
                    published.insert(k, d);
                }
                // put it back so later steps and the comparison stay simple
                let text =
                    std::fs::read_to_string(&files.iter().find(|f| f.0 == key).unwrap().1).unwrap();
                texts.insert(key.clone(), text.clone());
                let affected = inc.set_text(&key, text);
                for (k, d) in inc.diagnostics(&affected) {
                    published.insert(k, d);
                }
            } else {
                let next = mutate(&texts[&key], &mut rng);
                texts.insert(key.clone(), next.clone());
                let affected = inc.set_text(&key, next);
                assert!(affected.contains(&key));
                multi += (affected.len() > 1) as usize;
                for (k, d) in inc.diagnostics(&affected) {
                    published.insert(k, d);
                }
            }
            bad += published.values().filter(|d| !d.is_empty()).count();
            assert_same_as_fresh(
                &inc,
                &published,
                &files,
                &texts,
                &format!("(seed {seed}, step {step})"),
            );
        }
    }
    assert!(
        multi > 10 && bad > 10,
        "the edits must exercise dependents and diagnostics ({multi}, {bad})"
    );
}

#[test]
fn parse_cache_round_trips_and_invalidates() {
    let dir = tmp("cache");
    let files = write_workspace(&dir.join("ws"), 12, 5, 20, 3);
    let cache = ParseCache::at(dir.join("cache"));
    let cold = load_files(&files, Some(&cache));
    assert!(cold.iter().all(|f| !f.from_cache));
    let warm = load_files(&files, Some(&cache));
    assert!(
        warm.iter().all(|f| f.from_cache),
        "second load hits the cache"
    );
    for (a, b) in cold.iter().zip(&warm) {
        assert_eq!(
            a.parsed.tree.to_golden_json(),
            b.parsed.tree.to_golden_json()
        );
        assert_eq!(a.parsed.errors, b.parsed.errors);
    }
    let from_cold = engine_from(&files, None).all_diagnostics();
    let from_warm = engine_from(&files, Some(&cache)).all_diagnostics();
    assert_eq!(from_cold, from_warm);
    // A changed file (different size) misses; the others still hit.
    std::fs::write(&files[0].1, "package Changed { part def X; }\n").unwrap();
    let again = load_files(&files, Some(&cache));
    assert!(!again[0].from_cache);
    assert!(again[1..].iter().all(|f| f.from_cache));
    // Corrupt entries are a miss, not an error.
    for e in std::fs::read_dir(dir.join("cache")).unwrap() {
        std::fs::write(e.unwrap().path(), b"garbage").unwrap();
    }
    assert!(load_files(&files, Some(&cache))
        .iter()
        .all(|f| !f.from_cache));
}

/// Work done by one edit, counted in source bytes of the files re-parsed and re-validated
/// (the edited file plus its dependents). Deterministic, unlike wall-clock time under load.
fn edit_work(e: &mut Engine, key: &str, rng: &mut Rng, rounds: usize) -> usize {
    let text = e.text(key).unwrap().to_string();
    let mut worst = 0;
    for _ in 0..rounds {
        let next = mutate(&text, rng);
        let affected = e.set_text(key, next);
        let diags = e.diagnostics(&affected);
        assert_eq!(diags.len(), affected.len());
        let bytes: usize = affected.iter().map(|k| e.text(k).unwrap().len()).sum();
        worst = worst.max(bytes);
    }
    worst
}

#[test]
fn edit_cost_is_a_small_fraction_of_a_cold_index() {
    let dir = tmp("budget");
    // 150 small files plus one big file of about 5,000 lines in the middle.
    let mut files = write_workspace(&dir, 150, 10, 60, 5);
    let big = dir.join("f00075.sysml");
    std::fs::write(&big, gen::file_text(75, 1000, 0, 5)).unwrap();
    assert!(std::fs::read_to_string(&big).unwrap().lines().count() >= 4_900);
    files.sort();

    let mut e = engine_from(&files, None);
    e.all_diagnostics();
    // A cold index parses and validates every file once.
    let cold: usize = files.iter().map(|f| e.text(&f.0).unwrap().len()).sum();

    let mut rng = Rng(99);
    // A typical file: an edit re-processes a small fraction of a cold index.
    let small = edit_work(&mut e, &files[10].0, &mut rng, 5);
    eprintln!("cold {cold} bytes, worst small edit {small} bytes");
    assert!(
        small * 10 < cold,
        "an edit ({small} bytes) must cost far less than a cold index ({cold} bytes)"
    );
    // The 5,000-line file: the edit costs about what that file alone costs, plus its
    // dependents, not the workspace.
    let key = files.iter().find(|f| f.1 == big).unwrap().0.clone();
    let alone = e.text(&key).unwrap().len();
    let big_edit = edit_work(&mut e, &key, &mut rng, 5);
    eprintln!("big file alone {alone} bytes, worst big edit {big_edit} bytes");
    assert!(
        big_edit < alone * 4,
        "big edit {big_edit} bytes vs the file alone {alone} bytes"
    );

    // Warm start from the cache re-parses nothing.
    let cache = ParseCache::at(dir.join("cache"));
    load_files(&files, Some(&cache));
    let warm = load_files(&files, Some(&cache));
    assert!(
        warm.iter().all(|f| f.from_cache),
        "warm start parses no file"
    );
}

fn engine_of(docs: &[(&str, &str)]) -> Engine {
    let mut e = Engine::new(Workspace::with_embedded_library());
    for (k, t) in docs {
        e.set_text(k, t.to_string());
    }
    e
}

fn codes_of(e: &Engine, key: &str) -> Vec<String> {
    e.diagnostics(&[key.to_string()])[0]
        .1
        .iter()
        .map(|d| d.code.clone())
        .collect()
}

#[test]
fn dependents_follow_public_reexports_and_aliases() {
    let (a, b, c) = (
        "file:///t/a.sysml",
        "file:///t/b.sysml",
        "file:///t/c.sysml",
    );
    let mut e = engine_of(&[
        (a, "package A { private import B::*; part e : Engine; }"),
        (b, "package B { public import C::*; }"),
        (c, "package C { part def Engine; }"),
    ]);
    assert!(codes_of(&e, a).is_empty());
    let affected = e.set_text(c, "package C { part def Motor; }".into());
    assert!(affected.contains(&a.to_string()), "{affected:?}");
    assert_eq!(codes_of(&e, a), ["unresolved-name"]);

    // An alias passes the change on under its own name: A never mentions C's name.
    let mut e = engine_of(&[
        (a, "package A { private import B::*; part e : Al; }"),
        (b, "package B { private import C::*; alias Al for Engine; }"),
        (c, "package C { part def Engine; }"),
    ]);
    assert!(codes_of(&e, a).is_empty());
    let affected = e.set_text(c, "package C { part def Motor; }".into());
    assert!(affected.contains(&a.to_string()), "{affected:?}");
    assert_eq!(codes_of(&e, a), ["unresolved-name"]);
}

#[test]
fn dependents_follow_a_three_hop_specialization_chain() {
    let (a, b, c, d) = (
        "file:///t/a.sysml",
        "file:///t/b.sysml",
        "file:///t/c.sysml",
        "file:///t/d.sysml",
    );
    let mut e = engine_of(&[
        (a, "package A { private import B::*; part def Z :> T1; }"),
        (b, "package B { private import C::*; part def T1 :> T2; }"),
        (c, "package C { private import D::*; part def T2 :> T3; }"),
        (d, "package D { part def T3; }"),
    ]);
    let affected = e.set_text(d, "package D { part def T4; }".into());
    for k in [a, b, c] {
        assert!(
            affected.contains(&k.to_string()),
            "{k} missing in {affected:?}"
        );
    }
    let fresh = engine_of(&[
        (a, "package A { private import B::*; part def Z :> T1; }"),
        (b, "package B { private import C::*; part def T1 :> T2; }"),
        (c, "package C { private import D::*; part def T2 :> T3; }"),
        (d, "package D { part def T4; }"),
    ]);
    assert_eq!(e.all_diagnostics(), fresh.all_diagnostics());
}

#[test]
fn nav_reference_index_is_cached_per_revision() {
    use sysml_core::nav::Nav;
    let a = "file:///t/a.sysml";
    let mut e = engine_of(&[(a, "package A { part def X; part y : X; }")]);
    let refs = |e: &Engine| {
        let get = |u: &str| e.text(u);
        let nav = Nav::new(&e.ws, &get).with_memo(e.take_memo());
        let t = nav.target_at(a, 21).unwrap();
        let n = nav.references(t.element(), true).len();
        e.put_memo(nav.into_memo());
        n
    };
    let first = refs(&e);
    assert_eq!(first, refs(&e), "a cached index answers the same");
    e.set_text(
        a,
        "package A { part def X; part y : X; part z : X; }".into(),
    );
    assert_eq!(refs(&e), first + 1, "an edit invalidates the cached index");
}
