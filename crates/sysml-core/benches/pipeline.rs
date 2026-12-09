//! Performance budgets of design D130 on a generated workspace of about 10 MB and 150,000
//! elements: cold index under 3 s (4 cores), warm (parse cache hit) under 500 ms, a single-file
//! edit of a 5,000-line file to updated diagnostics under 100 ms, and the root listing of the
//! workspace under 30 ms. The budgets are asserted once before the criterion runs; set
//! `SYSML_BENCH_NO_ASSERT=1` to only print them on a slower machine.

#[path = "support/workspace_gen.rs"]
mod gen;

use criterion::{criterion_group, criterion_main, Criterion};
use gen::{mutate, write_workspace, Rng};
use std::path::PathBuf;
use std::time::{Duration, Instant};
use sysml_core::cache::ParseCache;
use sysml_core::engine::Engine;
use sysml_core::pipeline::load_files;
use sysml_core::workspace::Workspace;

const FILES: usize = 1000;
const DEFS: usize = 38;
const PAD: usize = 125;

fn index(files: &[(String, PathBuf)], cache: Option<&ParseCache>) -> Engine {
    let mut e = Engine::new(Workspace::with_embedded_library());
    e.add_loaded(load_files(files, cache));
    e
}

fn check(name: &str, got: Duration, budget: Duration) {
    println!("budget {name}: {got:?} (limit {budget:?})");
    if std::env::var_os("SYSML_BENCH_NO_ASSERT").is_none() {
        assert!(got < budget, "{name} took {got:?}, budget {budget:?}");
    }
}

fn pipeline(c: &mut Criterion) {
    let root = PathBuf::from(env!("CARGO_TARGET_TMPDIR")).join("bench-workspace");
    let _ = std::fs::remove_dir_all(&root);
    let mut files = write_workspace(&root.join("ws"), FILES, DEFS, PAD, 1);
    let big = root.join("ws").join("f00500.sysml");
    std::fs::write(&big, gen::file_text(500, 1000, 0, 1)).unwrap();
    files.sort();
    let bytes: u64 = files
        .iter()
        .map(|f| std::fs::metadata(&f.1).unwrap().len())
        .sum();
    let cache = ParseCache::at(root.join("cache"));

    let t = Instant::now();
    let e = index(&files, Some(&cache));
    let cold = t.elapsed();
    let elements: usize =
        e.ws.workspace_docs()
            .map(|(_, d)| d.tree.elements.len())
            .sum();
    println!(
        "workspace: {} files, {:.1} MB, {elements} elements; cores: {}",
        files.len(),
        bytes as f64 / 1e6,
        std::thread::available_parallelism().map_or(1, |n| n.get())
    );
    check("cold index", cold, Duration::from_secs(3));

    let t = Instant::now();
    let mut warm_engine = index(&files, Some(&cache));
    let warm = t.elapsed();
    check("warm index", warm, Duration::from_millis(500));

    // Single-file edit of the 5,000-line file to updated diagnostics.
    let key = files.iter().find(|f| f.1 == big).unwrap().0.clone();
    let text = warm_engine.text(&key).unwrap().to_string();
    let mut rng = Rng(7);
    let (mut worst, mut worst_all) = (Duration::ZERO, Duration::ZERO);
    let mut dependents = 0;
    for _ in 0..10 {
        let next = mutate(&text, &mut rng);
        let t = Instant::now();
        let affected = warm_engine.set_text(&key, next);
        // First pass: the edited document. Second pass: its dependents.
        let diags = warm_engine.diagnostics(std::slice::from_ref(&key));
        worst = worst.max(t.elapsed());
        let rest: Vec<String> = affected.iter().filter(|k| **k != key).cloned().collect();
        dependents = dependents.max(rest.len());
        let more = warm_engine.diagnostics(&rest);
        worst_all = worst_all.max(t.elapsed());
        std::hint::black_box((diags, more));
    }
    println!(
        "edit to all dependents published: {worst_all:?} (up to {dependents} dependents; not asserted)"
    );
    check(
        "5,000-line edit to diagnostics",
        worst,
        Duration::from_millis(100),
    );

    // The root listing of the workspace (the model/tree root request, once it exists, is this
    // walk plus serialization).
    let t = Instant::now();
    let roots: Vec<String> = warm_engine
        .ws
        .workspace_docs()
        .flat_map(|(slot, d)| {
            warm_engine
                .ws
                .doc_roots(slot)
                .filter_map(|r| warm_engine.ws.el(r).name.clone())
                .collect::<Vec<_>>()
                .into_iter()
                .chain(std::iter::once(d.uri.clone()))
        })
        .collect();
    check(
        "workspace root listing",
        t.elapsed(),
        Duration::from_millis(30),
    );
    std::hint::black_box(roots);

    let mut g = c.benchmark_group("pipeline");
    g.sample_size(10);
    g.measurement_time(Duration::from_secs(10));
    g.bench_function("cold_index_no_cache", |b| b.iter(|| index(&files, None)));
    g.bench_function("warm_index_cache_hit", |b| {
        b.iter(|| index(&files, Some(&cache)))
    });
    let mut e = index(&files, Some(&cache));
    g.bench_function("edit_5000_lines_to_diagnostics", |b| {
        b.iter(|| {
            let next = mutate(&text, &mut rng);
            let affected = e.set_text(&key, next);
            e.diagnostics(&affected)
        })
    });
    g.finish();
}

criterion_group!(benches, pipeline);
criterion_main!(benches);
