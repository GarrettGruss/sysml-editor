use std::path::{Path, PathBuf};
use sysml_core::ids::Sidecar;
use sysml_core::parser::parse;
use sysml_physical::{assign_ids, extract, Change, Depth, PhysicalConfig, PhysicalModel};

fn fixture(lang: &str) -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR"))
        .join("tests/fixtures")
        .join(lang)
}

fn model(root: &Path, lang: &str, depth: Depth) -> PhysicalModel {
    let cfg = PhysicalConfig {
        depth,
        ..PhysicalConfig::default()
    };
    extract(root, &cfg, &[lang.to_string()], "Phys").unwrap()
}

fn clean(text: &str) {
    let p = parse(text);
    assert!(p.is_clean(), "{:?}\n{text}", p.errors);
}

#[test]
fn python_fixture() {
    let m = model(&fixture("python"), "python", Depth::Public);
    let t = m.render();
    clean(&t);
    assert!(
        t.contains("path = \"pkg/app.py\"; symbol = \"pkg.app.run\"; 'language' = \"python\""),
        "{t}"
    );
    assert!(t.contains("symbol = \"pkg.util.helper\""));
    assert!(!t.contains("_private"));
    assert!(!t.contains("Service"), "methods only at depth all");
    assert!(
        t.contains("dependency import_pkg_app_to_pkg_util from pkg_app to pkg_util;"),
        "{t}"
    );
    assert!(t.contains("best-effort call edge"));
    assert!(t.contains("from pkg_app::run to pkg_util::helper;"), "{t}");
    assert_eq!(
        t,
        model(&fixture("python"), "python", Depth::Public).render()
    );
    let all = model(&fixture("python"), "python", Depth::All).render();
    clean(&all);
    assert!(all.contains("symbol = \"pkg.app.Service.handle\""));
    assert!(all.contains("_private"));
    let modules = model(&fixture("python"), "python", Depth::Module).render();
    clean(&modules);
    assert!(!modules.contains("action "));
}

#[test]
fn typescript_fixture() {
    let m = model(&fixture("typescript"), "typescript", Depth::Public);
    let t = m.render();
    clean(&t);
    assert!(
        t.contains("symbol = \"src/util#helper\"; 'language' = \"typescript\""),
        "{t}"
    );
    assert!(t.contains("symbol = \"src/app#run\""));
    assert!(!t.contains("hidden"));
    assert!(
        t.contains("dependency import_src_app_to_src_util from src_app to src_util;"),
        "{t}"
    );
    assert!(t.contains("from src_app::run to src_util::helper;"), "{t}");
    clean(&model(&fixture("typescript"), "typescript", Depth::All).render());
}

#[test]
fn rust_fixture() {
    let m = model(&fixture("rust"), "rust", Depth::Public);
    let t = m.render();
    clean(&t);
    assert!(t.contains("'language' = \"rust\""), "{t}");
    assert!(t.contains("::run\""));
    assert!(t.contains("symbol = \"util::helper\""), "{t}");
    assert!(!t.contains("hidden"));
    assert!(t.contains("dependency import_"), "{t}");
    assert!(t.contains("best-effort call edge"));
    let all = model(&fixture("rust"), "rust", Depth::All).render();
    clean(&all);
    assert!(all.contains("Service::handle"));
}

#[test]
fn infrastructure_and_limit() {
    let cfg = PhysicalConfig {
        infrastructure: vec!["**/util.py".into()],
        call_edge_limit: 0,
        ..PhysicalConfig::default()
    };
    let t = extract(&fixture("python"), &cfg, &["python".into()], "Phys")
        .unwrap()
        .render();
    clean(&t);
    assert!(t.contains("@Infrastructure;"));
    assert_eq!(t.matches("@Infrastructure;").count(), 2, "{t}");
    assert!(!t.contains("best-effort"), "{t}");
}

#[test]
fn missing_language_is_an_error() {
    let r = extract(&fixture("python"), &PhysicalConfig::default(), &[], "P");
    assert!(r.is_err());
}

// ---- IDs (D177) ----

struct Run {
    text: String,
    sidecar: Sidecar,
    ids: Vec<String>,
    model: PhysicalModel,
}

fn step(dir: &Path, prev: Option<&Run>) -> (Run, sysml_physical::IdAssignment) {
    let cfg = PhysicalConfig {
        depth: Depth::All,
        ..PhysicalConfig::default()
    };
    let m = extract(dir, &cfg, &["python".into()], "Phys").unwrap();
    let text = m.render();
    let empty = Sidecar::default();
    let a = assign_ids(
        &m,
        &text,
        "phys.sysml",
        prev.map(|p| p.text.as_str()),
        prev.map(|p| &p.sidecar).unwrap_or(&empty),
        1000,
    )
    .unwrap();
    (
        Run {
            text,
            sidecar: Sidecar::from_text(&a.sidecar.to_text()).unwrap(),
            ids: a.ids.clone(),
            model: m,
        },
        a,
    )
}

fn id_of(r: &Run, symbol: &str) -> String {
    let i = r
        .model
        .elements
        .iter()
        .position(|e| e.code_ref.as_ref().is_some_and(|c| c.symbol == symbol))
        .unwrap_or_else(|| panic!("no {symbol} in {}", r.text));
    r.ids[i].clone()
}

fn write(dir: &Path, rel: &str, body: &str) {
    let p = dir.join(rel);
    std::fs::create_dir_all(p.parent().unwrap()).unwrap();
    std::fs::write(p, body).unwrap();
}

const A: &str = "def alpha(x):\n    total = x * 2\n    return total + 7\n";
const B: &str = "def beta(y):\n    return y - 1\n";

#[test]
fn ids_are_stable_without_changes() {
    let d = tempfile::tempdir().unwrap();
    write(d.path(), "a.py", A);
    let (r1, _) = step(d.path(), None);
    let (r2, a2) = step(d.path(), Some(&r1));
    assert_eq!(r1.ids, r2.ids);
    assert!(a2.reused.is_empty() && a2.removed.is_empty());
    assert!(r1.ids.iter().all(|i| i.starts_with("e_")));
}

/// Duplicate `@CodeRef`s (a symbol defined twice, as `#[cfg]` variants are) keep their IDs on
/// an unchanged re-run and are not reported as renamed or moved.
#[test]
fn duplicate_code_refs_are_stable() {
    let d = tempfile::tempdir().unwrap();
    let dup = "def f(x):\n    return x + 1000\n\ndef f(x):\n    return x + 2000\n\n\
               def g(y):\n    return y * 3000\n\ndef g(y):\n    return y * 3000\n";
    write(d.path(), "a.py", dup);
    let (r1, _) = step(d.path(), None);
    let (r2, a2) = step(d.path(), Some(&r1));
    assert_eq!(r1.ids, r2.ids);
    assert!(a2.reused.is_empty(), "{:?}", a2.reused);
    assert!(a2.removed.is_empty(), "{:?}", a2.removed);
}

#[test]
fn id_survives_move() {
    let d = tempfile::tempdir().unwrap();
    write(d.path(), "a.py", A);
    write(d.path(), "b.py", B);
    let (r1, _) = step(d.path(), None);
    let alpha = id_of(&r1, "a.alpha");
    // Move alpha into a new file; a.py keeps nothing.
    std::fs::remove_file(d.path().join("a.py")).unwrap();
    write(d.path(), "c.py", A);
    let (r2, a2) = step(d.path(), Some(&r1));
    assert_eq!(id_of(&r2, "c.alpha"), alpha);
    assert_eq!(id_of(&r2, "b.beta"), id_of(&r1, "b.beta"));
    assert!(a2.reused.iter().any(|r| r.id == alpha
        && r.change == Change::Moved
        && r.old_path == "a.py"
        && r.new_path == "c.py"));
    // The module part moved too (same content).
    assert_eq!(id_of(&r2, "c"), id_of(&r1, "a"));
    assert!(a2.removed.is_empty(), "{:?}", a2.removed);
}

#[test]
fn id_survives_rename() {
    let d = tempfile::tempdir().unwrap();
    write(d.path(), "a.py", A);
    let (r1, _) = step(d.path(), None);
    let alpha = id_of(&r1, "a.alpha");
    write(d.path(), "a.py", &A.replace("alpha", "gamma"));
    let (r2, a2) = step(d.path(), Some(&r1));
    assert_eq!(id_of(&r2, "a.gamma"), alpha);
    assert!(a2
        .reused
        .iter()
        .any(|r| r.id == alpha && r.change == Change::Renamed && r.new_symbol == "a.gamma"));
    assert!(a2.sidecar.elements.contains_key(&alpha));
    assert!(a2.removed.is_empty());
}

// ---- Stale hashes (#779): the body changed after the model was generated, then a rename or move.

const MAIN: &str = "from a import alpha\n\ndef main():\n    return alpha(1000)\n";
/// `A` with another body.
const A2: &str = "def alpha(x):\n    return x * 3000 - 5\n";

fn stale_project() -> (tempfile::TempDir, Run) {
    let d = tempfile::tempdir().unwrap();
    write(d.path(), "a.py", &format!("{A}\n\n{B}"));
    write(d.path(), "main.py", MAIN);
    write(d.path(), "z.py", "def zeta(z):\n    return z * 77777\n");
    let (r, _) = step(d.path(), None);
    (d, r)
}

#[test]
fn stale_hash_rename_is_matched_by_edges() {
    let (d, r1) = stale_project();
    let a = format!("{A2}\n\n{B}").replace("alpha", "gamma");
    write(d.path(), "a.py", &a);
    write(d.path(), "main.py", &MAIN.replace("alpha", "gamma"));
    let (r2, a2) = step(d.path(), Some(&r1));
    assert_eq!(id_of(&r2, "a.gamma"), id_of(&r1, "a.alpha"));
    assert_eq!(a2.reused.len(), 1, "{:?}", a2.reused);
    assert!(a2.reused[0].by_structure && a2.reused[0].change == Change::Renamed);
    assert!(a2.removed.is_empty());
}

#[test]
fn unrelated_replacement_and_ambiguous_rename_are_not_matched() {
    // Nothing calls the new function, so it is not taken for the old one.
    let (d, r1) = stale_project();
    let new = "def gamma(q):\n    return q * 4000 - 9\n";
    write(d.path(), "a.py", &format!("{new}\n\n{B}"));
    write(d.path(), "main.py", "def main():\n    return 1000 + 1\n");
    let (r2, a2) = step(d.path(), Some(&r1));
    assert!(!r2.ids.contains(&id_of(&r1, "a.alpha")));
    assert!(a2.reused.is_empty(), "{:?}", a2.reused);
    assert_eq!(a2.removed[0].candidates[0].1, "a.gamma");
    // Two functions appeared: no guess, both are candidates.
    let (d, r1) = stale_project();
    let two = format!("{new}\n\ndef delta(q):\n    return q * 5000 - 9\n\n{B}");
    write(d.path(), "a.py", &two);
    write(d.path(), "main.py", &MAIN.replace("alpha", "gamma"));
    let (r2, a2) = step(d.path(), Some(&r1));
    assert!(!r2.ids.contains(&id_of(&r1, "a.alpha")));
    assert!(a2.reused.is_empty(), "{:?}", a2.reused);
    assert_eq!(a2.removed.len(), 1);
    assert_eq!(a2.removed[0].candidates.len(), 2);
}

#[test]
fn stale_hash_function_move_is_matched_by_name_and_edges() {
    let (d, r1) = stale_project();
    write(d.path(), "a.py", B);
    write(
        d.path(),
        "z.py",
        &format!("def zeta(z):\n    return z * 77777\n\n{A2}"),
    );
    write(d.path(), "main.py", &MAIN.replace("from a", "from z"));
    let (r2, a2) = step(d.path(), Some(&r1));
    assert_eq!(id_of(&r2, "z.alpha"), id_of(&r1, "a.alpha"));
    assert_eq!(a2.reused.len(), 1, "{:?}", a2.reused);
    assert!(a2.reused[0].by_structure && a2.reused[0].change == Change::Moved);
    // Moved, but without a caller there is no evidence: reported, not matched.
    let (d, r1) = stale_project();
    write(d.path(), "a.py", A);
    write(d.path(), "y.py", "def beta(y):\n    return y - 90000\n");
    let (_, a2) = step(d.path(), Some(&r1));
    assert!(a2.reused.is_empty(), "{:?}", a2.reused);
    assert_eq!(a2.removed[0].candidates[0].1, "y.beta");
}

#[test]
fn stale_hash_file_move_keeps_module_and_function_ids() {
    let (d, r1) = stale_project();
    std::fs::remove_file(d.path().join("a.py")).unwrap();
    write(d.path(), "c.py", &format!("{A2}\n\n{B}"));
    write(d.path(), "main.py", &MAIN.replace("from a", "from c"));
    let (r2, a2) = step(d.path(), Some(&r1));
    for (new, old) in [("c", "a"), ("c.alpha", "a.alpha"), ("c.beta", "a.beta")] {
        assert_eq!(id_of(&r2, new), id_of(&r1, old), "{new}");
    }
    let guessed = a2.reused.iter().filter(|r| r.by_structure).count();
    assert_eq!((a2.reused.len(), guessed), (3, 2), "{:?}", a2.reused);
    assert!(a2.removed.is_empty());
}

/// `A.b_c` and `A_b.c` are both the action `A_b_c`; the ID of one must not pass to the other.
#[test]
fn same_action_name_does_not_inherit_a_removed_id() {
    let d = tempfile::tempdir().unwrap();
    let class =
        |c: &str, f: &str, n: u32| format!("class {c}:\n    def {f}(self):\n        return {n}\n");
    write(d.path(), "a.py", &class("A", "b_c", 1000));
    let (r1, _) = step(d.path(), None);
    write(d.path(), "a.py", &class("A_b", "c", 2000));
    let (r2, a2) = step(d.path(), Some(&r1));
    let old = id_of(&r1, "a.A.b_c");
    assert_ne!(id_of(&r2, "a.A_b.c"), old);
    assert_eq!(a2.removed.len(), 1);
    assert_eq!(a2.sidecar.tombstones[&old].entry.name(), "A_b_c");
}

#[test]
fn removed_symbol_is_dropped_and_tombstoned() {
    let d = tempfile::tempdir().unwrap();
    write(d.path(), "a.py", &format!("{A}\n\n{B}"));
    let (r1, _) = step(d.path(), None);
    let beta = id_of(&r1, "a.beta");
    write(d.path(), "a.py", A);
    let (r2, a2) = step(d.path(), Some(&r1));
    assert!(!r2.ids.contains(&beta));
    assert_eq!(a2.removed.len(), 1);
    assert_eq!(a2.removed[0].id, beta);
    assert_eq!(a2.removed[0].symbol, "a.beta");
    assert!(!a2.sidecar.elements.contains_key(&beta));
    assert!(a2.sidecar.tombstones.contains_key(&beta));
    // A new symbol gets a fresh ID.
    write(
        d.path(),
        "a.py",
        &format!("{A}\n\ndef delta():\n    return 99\n"),
    );
    let (r3, a3) = step(d.path(), Some(&r2));
    assert_ne!(id_of(&r3, "a.delta"), beta);
    assert!(a3.reused.is_empty());
}

#[test]
fn reserved_and_colliding_names_parse() {
    let d = tempfile::tempdir().unwrap();
    // Module and symbol names that are SysML/KerML reserved words, plus sanitizing collisions.
    write(
        d.path(),
        "class.py",
        "def language():\n    return struct()\n\ndef struct():\n    return 1\n\nclass function:\n    def type(self):\n        return language()\n",
    );
    write(
        d.path(),
        "class_.py",
        "from class import language\n\ndef var():\n    return language()\n",
    );
    write(d.path(), "my-mod.py", "def x():\n    return 1\n");
    write(d.path(), "my_mod.py", "def x():\n    return 2\n");
    let (r1, _) = step(d.path(), None);
    clean(&r1.text);
    let (r2, a2) = step(d.path(), Some(&r1));
    assert_eq!(r1.ids, r2.ids);
    assert!(a2.reused.is_empty() && a2.removed.is_empty());
    let mut deep = String::from("def f():\n    return ");
    deep.push_str(&"g(".repeat(5000));
    deep.push_str(&")".repeat(5000));
    deep.push('\n');
    write(d.path(), "deep.py", &deep);
    let (r3, _) = step(d.path(), Some(&r2));
    clean(&r3.text);
}

#[test]
fn root_outside_project_is_an_error() {
    let d = tempfile::tempdir().unwrap();
    let proj = d.path().join("proj");
    write(&proj, "a.py", A);
    write(d.path(), "other/b.py", B);
    let mut cfg = PhysicalConfig {
        roots: vec!["../other".into()],
        ..PhysicalConfig::default()
    };
    let e = extract(&proj, &cfg, &["python".into()], "Phys").unwrap_err();
    assert!(e.contains("physical-value") && e.contains("outside"), "{e}");
    cfg.roots = vec![d.path().join("other").to_string_lossy().into_owned()];
    assert!(extract(&proj, &cfg, &["python".into()], "Phys").is_err());
    #[cfg(unix)]
    {
        std::os::unix::fs::symlink(d.path().join("other"), proj.join("link")).unwrap();
        cfg.roots = vec!["link".into()];
        assert!(extract(&proj, &cfg, &["python".into()], "Phys").is_err());
    }
    cfg.roots = vec![".".into()];
    assert!(extract(&proj, &cfg, &["python".into()], "Phys").is_ok());
}

#[test]
fn trivial_files_do_not_match_by_hash() {
    let d = tempfile::tempdir().unwrap();
    write(d.path(), "a/__init__.py", "");
    write(d.path(), "a/m.py", A);
    let (r1, _) = step(d.path(), None);
    std::fs::remove_file(d.path().join("a/__init__.py")).unwrap();
    write(d.path(), "b/__init__.py", "");
    let (_r2, a2) = step(d.path(), Some(&r1));
    assert!(a2.reused.is_empty(), "{:?}", a2.reused);
}

fn rust_imports(files: &[(&str, &str)], file: &str) -> Vec<Vec<String>> {
    static N: std::sync::atomic::AtomicUsize = std::sync::atomic::AtomicUsize::new(0);
    let n = N.fetch_add(1, std::sync::atomic::Ordering::SeqCst);
    let d = std::env::temp_dir().join(format!("sysml-rs-edges-{}-{n}", std::process::id()));
    let _ = std::fs::remove_dir_all(&d);
    for (p, b) in files {
        write(&d, p, b);
    }
    let cfg = PhysicalConfig {
        roots: vec![".".into()],
        ..PhysicalConfig::default()
    };
    let facts = sysml_physical::extract_files(&d, &cfg, &["rust".to_string()]).unwrap();
    let _ = std::fs::remove_dir_all(&d);
    facts
        .into_iter()
        .find(|f| f.path.ends_with(file))
        .unwrap()
        .imports
}

const CRATES: &[(&str, &str)] = &[
    ("crates/core/Cargo.toml", "[package]\nname = \"my-core\"\n"),
    ("crates/core/src/lib.rs", "pub mod a;\n"),
    ("crates/core/src/a.rs", ""),
    (
        "crates/other/Cargo.toml",
        "[package]\nname = \"other\"\n[lib]\nname = \"oth\"\n",
    ),
    ("crates/other/src/lib.rs", ""),
];

fn with_user(body: &'static str) -> Vec<(&'static str, &'static str)> {
    let mut v = CRATES.to_vec();
    v.push(("crates/app/src/main.rs", body));
    v
}

fn firsts(imps: &[Vec<String>]) -> Vec<String> {
    imps.iter().map(|c| c[0].clone()).collect()
}

#[test]
fn rust_cross_crate_use_edges() {
    let plain = rust_imports(&with_user("use my_core::a::f;\n"), "app/src/main.rs");
    assert_eq!(firsts(&plain), vec!["crates/core::a::f"]);
    assert!(plain[0].contains(&"crates/core::a".to_string()));
    let grouped = rust_imports(
        &with_user("pub use my_core::{a, a::g};\nuse oth::x;\n"),
        "app/src/main.rs",
    );
    assert_eq!(
        firsts(&grouped),
        vec!["crates/core::a", "crates/core::a::g", "crates/other::x"]
    );
    let nested = rust_imports(&with_user("use my_core::{a::{b, c}};\n"), "app/src/main.rs");
    assert_eq!(
        firsts(&nested),
        vec!["crates/core::a::b", "crates/core::a::c"]
    );
}

#[test]
fn rust_external_crate_and_mod_decl_give_no_edges() {
    let ext = rust_imports(
        &with_user("use serde::Serialize;\nuse std::fmt;\n"),
        "app/src/main.rs",
    );
    assert!(ext.is_empty(), "{ext:?}");
    let m = rust_imports(&with_user("mod x;\n"), "app/src/main.rs");
    assert!(m.is_empty(), "{m:?}");
}

#[test]
fn rust_path_qualified_crate_edges() {
    let call = rust_imports(
        &with_user("fn f() { my_core::a::run(1); }\n"),
        "app/src/main.rs",
    );
    assert_eq!(firsts(&call), vec!["crates/core::a::run"]);
    assert!(call[0].contains(&"crates/core::a".to_string()));
    let ty = rust_imports(
        &with_user("fn f(x: &my_core::a::T) -> Option<oth::U> { None }\n"),
        "app/src/main.rs",
    );
    assert_eq!(firsts(&ty), vec!["crates/core::a::T", "crates/other::U"]);
    let root = rust_imports(&with_user("fn f() { oth::top(); }\n"), "app/src/main.rs");
    assert_eq!(firsts(&root), vec!["crates/other::top"]);
    assert_eq!(root[0].last().unwrap(), "crates/other::");
    let dup = rust_imports(
        &with_user("use my_core::a::run;\nfn f() { my_core::a::run(); my_core::a::run(); }\n"),
        "app/src/main.rs",
    );
    assert_eq!(dup.len(), 1, "{dup:?}");
}

#[test]
fn javascript_files_and_file_level_elements() {
    let d = tempfile::tempdir().unwrap();
    write(
        d.path(),
        "esbuild.mjs",
        "import { x } from \"./src/lib.js\";\nexport function build() { return x(); }\n",
    );
    write(
        d.path(),
        "src/lib.ts",
        "export function x() { return 1; }\n",
    );
    write(d.path(), "src/old.cjs", "function legacy() { return 2; }\n");
    write(
        d.path(),
        "scripts/install.sh",
        "#!/bin/sh\necho installing the binary now\n",
    );
    write(
        d.path(),
        "scripts/deep/other.sh",
        "#!/bin/sh\necho nested script text\n",
    );
    write(
        d.path(),
        ".github/workflows/deploy.yml",
        "name: guard\non: push\n",
    );
    let cfg = PhysicalConfig {
        roots: vec![".".into()],
        files: vec![
            "scripts/*.sh".into(),
            ".github/workflows/*.yml".into(),
            "esbuild.mjs".into(),
        ],
        ..PhysicalConfig::default()
    };
    let m = extract(d.path(), &cfg, &["typescript".into()], "Phys").unwrap();
    let t = m.render();
    clean(&t);
    // .mjs and .cjs are read with the TypeScript grammar; the language is javascript.
    assert!(
        t.contains("path = \"esbuild.mjs\"; symbol = \"esbuild\"; 'language' = \"javascript\""),
        "{t}"
    );
    assert!(t.contains("symbol = \"esbuild#build\""), "{t}");
    assert!(t.contains("path = \"src/old.cjs\""), "{t}");
    // A .ts file and a .mjs file share one import namespace.
    assert!(t.contains("dependency import_esbuild_to_src_lib"), "{t}");
    // File-level parts have no symbols; a pattern without `/` and `*` matches one folder only.
    assert!(
        t.contains(
            "path = \"scripts/install.sh\"; symbol = \"scripts/install.sh\"; 'language' = \"file\""
        ),
        "{t}"
    );
    assert!(t.contains("path = \".github/workflows/deploy.yml\""), "{t}");
    assert!(!t.contains("scripts/deep"), "{t}");
    assert_eq!(
        t.matches("path = \"esbuild.mjs\"").count(),
        2,
        "module and entry point only: {t}"
    );
}
