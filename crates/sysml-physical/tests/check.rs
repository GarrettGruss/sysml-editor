use std::path::{Path, PathBuf};
use sysml_core::ids::{reconcile, FileInput, Sidecar};
use sysml_core::model::ElementTree;
use sysml_core::parser::parse;
use sysml_core::Severity;
use sysml_physical::alloc::{parse_allocations, write_allocations, Allocation};
use sysml_physical::allocate::{allocate, AllocateError, AllocateOptions};
use sysml_physical::check::{
    CODE_GLOB_EMPTY, CODE_INTERFACE, CODE_REMOVED, CODE_SOURCE_MISSING, CODE_UNALLOCATED,
    CODE_UNTRACED, CODE_VIOLATION,
};
use sysml_physical::run::{check_dir, extract_to_disk, CheckReport, ExtractOptions};

const LOGICAL: &str = "package Logical {\n    part engine { action compute; }\n    part storage { action keep; }\n    interface link connect engine to storage;\n}\n";

fn manifest(extra: &str) -> String {
    format!("[project]\nname = \"p\"\nversion = \"1.0.0\"\n[physical]\nlanguages = [\"rust\"]\nroots = [\"src\"]\n{extra}")
}

fn copy_src(root: &Path) {
    let from = Path::new(env!("CARGO_MANIFEST_DIR")).join("tests/fixtures/rust/src");
    std::fs::create_dir_all(root.join("src")).unwrap();
    for f in ["lib.rs", "util.rs"] {
        std::fs::copy(from.join(f), root.join("src").join(f)).unwrap();
    }
}

fn sysml_files(root: &Path) -> Vec<(String, String)> {
    let mut v = Vec::new();
    let mut stack: Vec<PathBuf> = vec![root.to_path_buf()];
    while let Some(d) = stack.pop() {
        for e in std::fs::read_dir(&d).unwrap() {
            let p = e.unwrap().path();
            if p.is_dir() {
                if !p.file_name().unwrap().to_string_lossy().starts_with('.') {
                    stack.push(p);
                }
            } else if p.extension().is_some_and(|x| x == "sysml") {
                let rel = p
                    .strip_prefix(root)
                    .unwrap()
                    .to_string_lossy()
                    .replace('\\', "/");
                v.push((rel, std::fs::read_to_string(&p).unwrap()));
            }
        }
    }
    v.sort();
    v
}

/// What `sysml index` does: reconcile every file and save `.sysml/ids.json`.
fn index(root: &Path) {
    let files = sysml_files(root);
    let trees: Vec<ElementTree> = files
        .iter()
        .map(|(_, t)| ElementTree::build(&parse(t).cst))
        .collect();
    let inputs: Vec<FileInput> = files
        .iter()
        .zip(&trees)
        .map(|((f, t), tree)| FileInput {
            file: f,
            tree,
            source: t,
        })
        .collect();
    let sc_path = Sidecar::path_for(root);
    let (prev, _) = Sidecar::load(&sc_path, root).unwrap();
    let r = reconcile(&prev, &inputs, 1).unwrap();
    r.sidecar.save(&sc_path).unwrap();
}

struct Project {
    dir: tempfile::TempDir,
}

impl Project {
    fn new(extra_cfg: &str, logical: &str) -> Project {
        let dir = tempfile::tempdir().unwrap();
        let root = dir.path();
        std::fs::write(root.join("sysml.toml"), manifest(extra_cfg)).unwrap();
        copy_src(root);
        std::fs::write(root.join("logical.sysml"), logical).unwrap();
        extract_to_disk(root, &ExtractOptions::default()).unwrap();
        index(root);
        Project { dir }
    }
    fn root(&self) -> &Path {
        self.dir.path()
    }
    fn sidecar(&self) -> Sidecar {
        Sidecar::load(&Sidecar::path_for(self.root()), self.root())
            .unwrap()
            .0
    }
    /// `e_` ID of the element `name` of `kind` in `file`.
    fn id(&self, file: &str, kind: &str, name: &str) -> String {
        self.sidecar()
            .elements
            .iter()
            .find(|(_, e)| e.file == file && e.kind == kind && e.name().trim_matches('\'') == name)
            .unwrap_or_else(|| panic!("no {kind} {name} in {file}"))
            .0
            .clone()
    }
    fn allocate(&self, pairs: &[(&str, &str)]) {
        let a: Vec<Allocation> = pairs.iter().map(|(s, t)| Allocation::new(s, t)).collect();
        std::fs::write(
            self.root().join("allocations.sysml"),
            write_allocations("Allocations", &a),
        )
        .unwrap();
        index(self.root());
    }
    fn check(&self) -> CheckReport {
        check_dir(self.root()).unwrap()
    }
}

fn codes(r: &CheckReport) -> Vec<&str> {
    r.findings.iter().map(|f| f.code.as_str()).collect()
}

fn full(p: &Project) {
    let lib = p.id("physical/model.sysml", "action", "run");
    let helper = p.id("physical/model.sysml", "action", "helper");
    p.allocate(&[
        (&p.id("logical.sysml", "action", "compute"), &lib),
        (&p.id("logical.sysml", "action", "keep"), &helper),
    ]);
}

#[test]
fn rule1_and_rule2_without_allocations() {
    let p = Project::new("", LOGICAL);
    let r = p.check();
    let c = codes(&r);
    assert_eq!(
        c.iter().filter(|c| **c == CODE_UNALLOCATED).count(),
        2,
        "{:?}",
        r.findings
    );
    assert!(
        c.iter().filter(|c| **c == CODE_UNTRACED).count() >= 4,
        "{:#?}",
        r.findings
    );
    let f = r
        .findings
        .iter()
        .find(|f| f.code == CODE_UNALLOCATED)
        .unwrap();
    assert_eq!(f.severity, Severity::Error);
    assert_eq!(f.file, "logical.sysml");
    assert_eq!(f.line, 1);
    assert!(
        f.message.contains("Logical::engine::compute"),
        "{}",
        f.message
    );
    let u = r.findings.iter().find(|f| f.code == CODE_UNTRACED).unwrap();
    assert_eq!(u.severity, Severity::Warning);
    assert_eq!(u.file, "physical/model.sysml");
    assert_eq!(r.errors(), 2);
}

#[test]
fn allocated_model_is_clean() {
    let p = Project::new("architecture-check = true\n", LOGICAL);
    full(&p);
    let r = p.check();
    assert!(r.findings.is_empty(), "{:?}", r.findings);
}

#[test]
fn untraced_can_be_an_error() {
    let p = Project::new("untraced = \"error\"\n", LOGICAL);
    let r = p.check();
    assert!(r
        .findings
        .iter()
        .filter(|f| f.code == CODE_UNTRACED)
        .all(|f| f.severity == Severity::Error));
}

#[test]
fn infrastructure_globs_exempt_elements() {
    let p = Project::new("infrastructure = [\"**/util.rs\"]\n", LOGICAL);
    let r = p.check();
    assert!(
        !r.findings
            .iter()
            .any(|f| f.code == CODE_UNTRACED && f.message.contains("util")),
        "{:?}",
        r.findings
    );
    assert!(r.findings.iter().any(|f| f.code == CODE_UNTRACED));
}

#[test]
fn removed_symbol_is_an_error_naming_its_id() {
    let p = Project::new("", LOGICAL);
    full(&p);
    let helper = p.id("physical/model.sysml", "action", "helper");
    // Remove util.rs and regenerate: helper disappears.
    std::fs::remove_file(p.root().join("src/util.rs")).unwrap();
    std::fs::write(
        p.root().join("src/lib.rs"),
        "pub fn run(n: i32) -> i32 { n }\n",
    )
    .unwrap();
    let rep = extract_to_disk(p.root(), &ExtractOptions::default()).unwrap();
    assert!(!rep.removed.is_empty());
    index(p.root());
    let r = p.check();
    let f = r
        .findings
        .iter()
        .find(|f| f.code == CODE_REMOVED)
        .unwrap_or_else(|| panic!("{:?}", r.findings));
    assert_eq!(f.severity, Severity::Error);
    assert_eq!(f.file, "allocations.sysml");
    // An allocation with no recorded name is reported by the ID (`hints_name_a_removed_target`).
    assert!(f.message.contains(&helper), "{}", f.message);
    assert!(f.line > 0);
}

#[test]
fn hints_name_a_removed_target() {
    let p = Project::new("", LOGICAL);
    let mut a = Allocation::new(&p.id("logical.sysml", "action", "compute"), "e_gone");
    a.target_path = Some("src/old.rs".into());
    a.target_symbol = Some("old::thing".into());
    std::fs::write(
        p.root().join("allocations.sysml"),
        write_allocations("A", &[a]),
    )
    .unwrap();
    let r = p.check();
    let f = r.findings.iter().find(|f| f.code == CODE_REMOVED).unwrap();
    assert!(
        f.message.contains("old::thing") && f.message.contains("src/old.rs"),
        "{}",
        f.message
    );
}

#[test]
fn missing_source_is_an_error() {
    let p = Project::new("", LOGICAL);
    let t = p.id("physical/model.sysml", "action", "run");
    std::fs::write(
        p.root().join("allocations.sysml"),
        write_allocations("A", &[Allocation::new("e_nope", &t)]),
    )
    .unwrap();
    assert!(codes(&p.check()).contains(&CODE_SOURCE_MISSING));
}

#[test]
fn allocation_survives_a_move() {
    let p = Project::new("", LOGICAL);
    full(&p);
    // Move util.rs to a new name: helper keeps its ID, so its allocation still resolves.
    std::fs::rename(p.root().join("src/util.rs"), p.root().join("src/tools.rs")).unwrap();
    std::fs::write(
        p.root().join("src/lib.rs"),
        "mod tools;\nuse crate::tools::helper;\npub fn run(n: i32) -> i32 { helper(n) * 2 }\n",
    )
    .unwrap();
    extract_to_disk(p.root(), &ExtractOptions::default()).unwrap();
    index(p.root());
    let r = p.check();
    assert!(!codes(&r).contains(&CODE_REMOVED), "{:?}", r.findings);
    assert_eq!(r.errors(), 0, "{:?}", r.findings);
}

#[test]
fn architecture_rule_is_off_by_default() {
    let logical = "package Logical {\n    part engine { action compute; }\n    part storage { action keep; }\n}\n";
    let p = Project::new("", logical);
    full(&p);
    assert!(p.check().findings.is_empty());
}

#[test]
fn architecture_violation_and_unrealized_interface() {
    let logical = "package Logical {\n    part engine { action compute; }\n    part storage { action keep; }\n}\n";
    let p = Project::new("architecture-check = true\n", logical);
    full(&p);
    let r = p.check();
    let f = r
        .findings
        .iter()
        .find(|f| f.code == CODE_VIOLATION)
        .unwrap_or_else(|| panic!("{:?}", r.findings));
    assert_eq!(f.severity, Severity::Warning);
    assert_eq!(f.file, "physical/model.sysml");
    assert!(f.line > 0);

    // A logical interface with no physical edge: allocate `keep` to an unconnected module.
    let p2 = Project::new("architecture-check = true\n", LOGICAL);
    std::fs::write(p2.root().join("src/lone.rs"), "pub fn alone() {}\n").unwrap();
    extract_to_disk(p2.root(), &ExtractOptions::default()).unwrap();
    index(p2.root());
    p2.allocate(&[
        (
            &p2.id("logical.sysml", "action", "compute"),
            &p2.id("physical/model.sysml", "action", "run"),
        ),
        (
            &p2.id("logical.sysml", "action", "keep"),
            &p2.id("physical/model.sysml", "action", "alone"),
        ),
    ]);
    let r2 = p2.check();
    assert!(codes(&r2).contains(&CODE_INTERFACE), "{:?}", r2.findings);
    assert_eq!(r2.errors(), 0);
}

#[test]
fn extract_is_stable_and_check_mode_writes_nothing() {
    let p = Project::new("", LOGICAL);
    let again = extract_to_disk(p.root(), &ExtractOptions::default()).unwrap();
    assert!(!again.changed, "{:?}", again.written);
    std::fs::write(p.root().join("src/extra.rs"), "pub fn more() {}\n").unwrap();
    let before = std::fs::read_to_string(p.root().join("physical/model.sysml")).unwrap();
    let dry = extract_to_disk(
        p.root(),
        &ExtractOptions {
            check: true,
            ..ExtractOptions::default()
        },
    )
    .unwrap();
    assert!(dry.changed);
    assert_eq!(
        before,
        std::fs::read_to_string(p.root().join("physical/model.sysml")).unwrap()
    );
}

#[test]
fn bad_physical_table_is_a_finding() {
    let dir = tempfile::tempdir().unwrap();
    std::fs::write(
        dir.path().join("sysml.toml"),
        "[project]\nname = \"p\"\nversion = \"1.0.0\"\n[physical]\ndepth = \"deep\"\n",
    )
    .unwrap();
    let r = check_dir(dir.path()).unwrap();
    assert!(r
        .findings
        .iter()
        .any(|f| f.code == "physical-value" && f.file == "sysml.toml"));
}

fn alloc_opts(logical: &str, physical: &[&str], remove: bool) -> AllocateOptions {
    AllocateOptions {
        logical: logical.to_string(),
        physical: physical.iter().map(|s| s.to_string()).collect(),
        remove,
        file: None,
        ..Default::default()
    }
}

fn alloc_file(p: &Project) -> Vec<Allocation> {
    parse_allocations(&std::fs::read_to_string(p.root().join("allocations.sysml")).unwrap())
        .allocations
}

#[test]
fn glob_allocation_traces_modules_and_entry_points() {
    let p = Project::new("", LOGICAL);
    let compute = p.id("logical.sysml", "action", "compute");
    let keep = p.id("logical.sysml", "action", "keep");
    let mut a = vec![
        Allocation::to_glob(&compute, "src/**"),
        Allocation::to_glob(&keep, "src/**"),
    ];
    std::fs::write(
        p.root().join("allocations.sysml"),
        write_allocations("Allocations", &a),
    )
    .unwrap();
    index(p.root());
    let r = p.check();
    // Rule 1 satisfied, rule 2 satisfied (every module and entry point is under src/**), no rule 3.
    assert!(r.findings.is_empty(), "{:?}", r.findings);
    // A glob that matches nothing is a warning, not an error.
    a.push(Allocation::to_glob(&compute, "nothing/**"));
    std::fs::write(
        p.root().join("allocations.sysml"),
        write_allocations("Allocations", &a),
    )
    .unwrap();
    index(p.root());
    let r = p.check();
    let f = r
        .findings
        .iter()
        .find(|f| f.code == CODE_GLOB_EMPTY)
        .unwrap();
    assert_eq!(f.severity, Severity::Warning);
    assert_eq!(r.errors(), 0);
    assert_eq!(r.findings.len(), 1);
    // A narrower glob leaves the other module untraced.
    std::fs::write(
        p.root().join("allocations.sysml"),
        write_allocations(
            "Allocations",
            &[
                Allocation::to_glob(&compute, "src/lib.rs"),
                Allocation::to_glob(&keep, "src/lib.rs"),
            ],
        ),
    )
    .unwrap();
    index(p.root());
    let r = p.check();
    assert!(
        r.findings
            .iter()
            .all(|f| f.code == CODE_UNTRACED && f.message.contains("util.rs")),
        "{:?}",
        r.findings
    );
    assert!(!r.findings.is_empty());
}

#[test]
fn allocate_resolves_names_paths_and_ids_and_is_idempotent() {
    let p = Project::new("", LOGICAL);
    let compute = p.id("logical.sysml", "action", "compute");
    let keep = p.id("logical.sysml", "action", "keep");
    let run_id = p.id("physical/model.sysml", "action", "run");
    // Find the symbol of the `run` entry point in the generated model.
    let model = std::fs::read_to_string(p.root().join("physical/model.sysml")).unwrap();
    let symbol = model
        .lines()
        .find(|l| {
            l.contains("@CodeRef") && l.contains("path = \"src/lib.rs\"") && l.contains("::run")
        })
        .map(|l| {
            let i = l.find("symbol = \"").unwrap() + 10;
            l[i..].split('"').next().unwrap().to_string()
        });
    let sym = symbol.expect("run entry point in model");
    let spec = format!("src/lib.rs::{sym}");
    let r = allocate(
        p.root(),
        &alloc_opts("Logical::engine::compute", &["src/lib.rs", &spec], false),
    )
    .unwrap();
    assert!(r.changed);
    assert_eq!(r.added.len(), 2);
    let a = alloc_file(&p);
    assert_eq!(a.len(), 2);
    assert!(a.iter().all(|x| x.source == compute));
    assert!(a
        .iter()
        .any(|x| x.target == run_id && x.target_symbol.as_deref() == Some(sym.as_str())));
    assert!(a
        .iter()
        .all(|x| x.target_path.as_deref() == Some("src/lib.rs")));
    // Idempotent: the same call changes nothing, even by ID.
    let before = std::fs::read_to_string(p.root().join("allocations.sysml")).unwrap();
    let r = allocate(
        p.root(),
        &alloc_opts(&compute, &["src/lib.rs", &run_id], false),
    )
    .unwrap();
    assert!(!r.changed && r.added.is_empty() && r.unchanged.len() == 2);
    assert_eq!(
        std::fs::read_to_string(p.root().join("allocations.sysml")).unwrap(),
        before
    );
    // A glob target and the second logical function; the file stays sorted.
    allocate(p.root(), &alloc_opts(&keep, &["src/**"], false)).unwrap();
    index(p.root());
    let a = alloc_file(&p);
    assert_eq!(a.len(), 3);
    let mut sorted = a.clone();
    sorted.sort_by(|x, y| (&x.source, &x.target).cmp(&(&y.source, &y.target)));
    assert_eq!(
        a.iter().map(|x| x.key()).collect::<Vec<_>>(),
        sorted.iter().map(|x| x.key()).collect::<Vec<_>>()
    );
    assert!(a.iter().any(|x| x.target_glob.as_deref() == Some("src/**")));
    assert!(p.check().findings.is_empty());
    // Remove one; removing again is a no-op.
    let r = allocate(p.root(), &alloc_opts(&keep, &["src/**"], true)).unwrap();
    assert_eq!(r.removed.len(), 1);
    let r = allocate(p.root(), &alloc_opts(&keep, &["src/**"], true)).unwrap();
    assert!(!r.changed && r.removed.is_empty());
    assert_eq!(alloc_file(&p).len(), 2);
}

#[test]
fn allocate_normalises_the_file_and_never_overwrites_model_content() {
    let p = Project::new("", LOGICAL);
    let keep = p.id("logical.sysml", "action", "keep");
    allocate(p.root(), &alloc_opts(&keep, &["src/lib.rs"], false)).unwrap();
    // `./allocations.sysml` is the same file: the existing allocation is kept.
    let mut o = alloc_opts(&keep, &["src/**"], false);
    o.file = Some("./allocations.sysml".into());
    allocate(p.root(), &o).unwrap();
    assert_eq!(alloc_file(&p).len(), 2);
    // A file with model content is refused, not overwritten.
    let before = std::fs::read_to_string(p.root().join("logical.sysml")).unwrap();
    o.file = Some("logical.sysml".into());
    assert!(allocate(p.root(), &o).is_err());
    assert_eq!(
        std::fs::read_to_string(p.root().join("logical.sysml")).unwrap(),
        before
    );
    o.file = Some(".".into());
    assert!(allocate(p.root(), &o).is_err());
}

#[test]
fn allocate_reports_unresolved_and_ambiguous_specs() {
    let p = Project::new("", LOGICAL);
    for (logical, phys) in [
        ("Logical::nope", "src/lib.rs"),
        ("Logical::engine::compute", "src/missing.rs"),
        ("Logical::engine::compute", "e_notthere"),
    ] {
        let e = allocate(p.root(), &alloc_opts(logical, &[phys], false)).unwrap_err();
        assert!(matches!(e, AllocateError::Usage(_)), "{e:?}");
    }
    assert!(!p.root().join("allocations.sysml").exists());
    // A custom file inside the project; a path outside it is refused.
    let mut o = alloc_opts("Logical::engine::compute", &["src/lib.rs"], false);
    o.file = Some("../x.sysml".into());
    assert!(allocate(p.root(), &o).is_err());
    o.file = Some("arch/alloc.sysml".into());
    assert!(allocate(p.root(), &o).unwrap().changed);
    assert!(p.root().join("arch/alloc.sysml").exists());
}

#[test]
fn source_key_is_the_default_source_folder() {
    let dir = tempfile::tempdir().unwrap();
    let root = dir.path().join("arch");
    std::fs::create_dir_all(&root).unwrap();
    copy_src(dir.path());
    std::fs::write(
        root.join("sysml.toml"),
        "[project]\nname = \"p\"\nversion = \"1.0.0\"\n[physical]\nsource = \"..\"\nlanguages = [\"rust\"]\nroots = [\"src\"]\n"
            ,
    )
    .unwrap();
    let r = extract_to_disk(&root, &ExtractOptions::default()).unwrap();
    assert!(r.elements > 1);
    let model = std::fs::read_to_string(root.join("physical/model.sysml")).unwrap();
    assert!(model.contains("path = \"src/lib.rs\""), "{model}");
    // An explicit SRC overrides it: no src folder inside arch/.
    let r = extract_to_disk(
        &root,
        &ExtractOptions {
            source: Some(root.clone()),
            ..Default::default()
        },
    );
    assert!(r.is_err() || r.unwrap().elements <= 1);
}

#[test]
fn retargeting_one_allocation_keeps_the_names_and_ids_of_the_others() {
    let p = Project::new("", LOGICAL);
    let keep = p.id("logical.sysml", "action", "keep");
    let compute = p.id("logical.sysml", "action", "compute");
    allocate(p.root(), &alloc_opts(&compute, &["src/lib.rs"], false)).unwrap();
    allocate(p.root(), &alloc_opts(&keep, &["src/util.rs"], false)).unwrap();
    index(p.root());
    let ids = |p: &Project| -> std::collections::BTreeMap<String, String> {
        p.sidecar()
            .elements
            .iter()
            .filter(|(_, e)| e.file == "allocations.sysml" && e.kind == "allocation")
            .map(|(id, e)| (e.name().to_string(), id.clone()))
            .collect()
    };
    let before = ids(&p);
    assert_eq!(before.len(), 2);
    // Retarget `keep` from util.rs to lib.rs.
    allocate(p.root(), &alloc_opts(&keep, &["src/util.rs"], true)).unwrap();
    allocate(p.root(), &alloc_opts(&keep, &["src/lib.rs"], false)).unwrap();
    index(p.root());
    let after = ids(&p);
    let compute_name = before.keys().find(|k| k.contains(&compute)).unwrap();
    assert_eq!(after.get(compute_name), before.get(compute_name));
    // Writing the unchanged set again gives identical text.
    let text = std::fs::read_to_string(p.root().join("allocations.sysml")).unwrap();
    allocate(p.root(), &alloc_opts(&keep, &["src/lib.rs"], false)).unwrap();
    assert_eq!(
        std::fs::read_to_string(p.root().join("allocations.sysml")).unwrap(),
        text
    );
}

#[test]
fn allocate_short_symbols_negation_braces_explicit_globs_and_batch() {
    let p = Project::new("", LOGICAL);
    let compute = "Logical::engine::compute";
    // Short symbol: the tail of the full `@CodeRef` symbol.
    let r = allocate(p.root(), &alloc_opts(compute, &["src/lib.rs::run"], false)).unwrap();
    assert_eq!(r.added.len(), 1);
    assert!(r.added[0]["targetSymbol"]
        .as_str()
        .unwrap()
        .ends_with("run"));
    let e = allocate(p.root(), &alloc_opts(compute, &["src/lib.rs::nope"], false)).unwrap_err();
    assert!(e.message().contains("Symbols there"), "{}", e.message());
    // Negation: stored in one glob spec; brace lists and explicit globs work.
    let r = allocate(
        p.root(),
        &alloc_opts(
            compute,
            &["src/**", "!src/util.rs", "src/{lib,util}.rs"],
            false,
        ),
    )
    .unwrap();
    assert_eq!(r.added.len(), 2);
    let a = alloc_file(&p);
    assert!(a
        .iter()
        .any(|x| x.target_glob.as_deref() == Some("src/**;!src/util.rs")));
    assert!(allocate(p.root(), &alloc_opts(compute, &["!x"], false)).is_err());
    let mut o = alloc_opts("Logical::storage::keep", &[], false);
    o.globs = vec!["src/lib.rs".into()];
    // A glob naming one file; the unrelated `logical` of a batch line goes in the same write.
    o.batch = vec![sysml_physical::allocate::AllocateRequest {
        logical: "Logical::storage".into(),
        physical: vec!["glob:src/util.rs".into()],
        globs: vec![],
    }];
    let r = allocate(p.root(), &o).unwrap();
    assert_eq!(r.added.len(), 2, "{:?}", r.added);
    assert!(alloc_file(&p)
        .iter()
        .any(|x| x.target_glob.as_deref() == Some("src/util.rs")));
    // The header no longer claims that every target is an e_ ID.
    let text = std::fs::read_to_string(p.root().join("allocations.sysml")).unwrap();
    assert!(text.contains("targetGlob replaces target"), "{text}");
    // Batch file text.
    let b = sysml_physical::allocate::parse_batch("# c\nA x y\n\nB z # tail\n").unwrap();
    assert_eq!(b.len(), 2);
    assert_eq!(b[0].physical, ["x", "y"]);
    assert_eq!(b[1].physical, ["z"]);
    // `#` inside a word is part of a TypeScript symbol, not a comment.
    let b = sysml_physical::allocate::parse_batch("A src/a.ts::src/a#f\n").unwrap();
    assert_eq!(b[0].physical, ["src/a.ts::src/a#f"]);
    assert!(sysml_physical::allocate::parse_batch("A\n").is_err());
}

#[test]
fn negated_glob_leaves_the_excluded_module_untraced() {
    let p = Project::new("", LOGICAL);
    let compute = p.id("logical.sysml", "action", "compute");
    let keep = p.id("logical.sysml", "action", "keep");
    let a = vec![
        Allocation::to_glob(&compute, "src/**;!src/util.rs"),
        Allocation::to_glob(&keep, "src/lib.rs"),
    ];
    std::fs::write(
        p.root().join("allocations.sysml"),
        write_allocations("Allocations", &a),
    )
    .unwrap();
    let r = p.check();
    let untraced: Vec<_> = r
        .findings
        .iter()
        .filter(|f| f.code == CODE_UNTRACED)
        .collect();
    assert!(
        untraced.iter().all(|f| f.message.contains("util.rs")),
        "{untraced:?}"
    );
    assert!(!untraced.is_empty());
}

#[test]
fn removed_target_hint_and_single_owner_rule() {
    let p = Project::new("", LOGICAL);
    let engine = p.id("logical.sysml", "part", "engine");
    let storage = p.id("logical.sysml", "part", "storage");
    let a = vec![
        Allocation::to_glob(&engine, "src/**"),
        Allocation::to_glob(&storage, "src/lib.rs"),
        Allocation::new(&engine, "e_gone00000000"),
    ];
    std::fs::write(
        p.root().join("allocations.sysml"),
        write_allocations("Allocations", &a),
    )
    .unwrap();
    let r = p.check();
    let removed = r.findings.iter().find(|f| f.code == CODE_REMOVED).unwrap();
    assert!(
        removed.message.contains("sysml physical allocate --remove"),
        "{}",
        removed.message
    );
    // Off by default.
    assert!(!codes(&r).contains(&"physical-allocation-multiple-owners"));
    let mut manifest_text = std::fs::read_to_string(p.root().join("sysml.toml")).unwrap();
    manifest_text.push_str("single-owner = true\n");
    std::fs::write(p.root().join("sysml.toml"), manifest_text).unwrap();
    let r = p.check();
    let m: Vec<_> = r
        .findings
        .iter()
        .filter(|f| f.code == "physical-allocation-multiple-owners")
        .collect();
    assert!(!m.is_empty());
    assert!(m.iter().all(|f| f.severity == Severity::Warning));
    assert!(
        m[0].message.contains("engine") && m[0].message.contains("storage"),
        "{}",
        m[0].message
    );
}

#[test]
fn gitignored_files_are_not_extracted() {
    let dir = tempfile::tempdir().unwrap();
    let root = dir.path();
    let git = |args: &[&str]| {
        std::process::Command::new("git")
            .arg("-C")
            .arg(root)
            .args(args)
            .output()
            .is_ok_and(|o| o.status.success())
    };
    if !git(&["init", "-q"]) {
        return; // git not installed
    }
    std::fs::write(root.join("sysml.toml"), manifest("")).unwrap();
    copy_src(root);
    std::fs::write(root.join(".gitignore"), "src/util.rs\n").unwrap();
    let model = |extra: &str| {
        std::fs::write(root.join("sysml.toml"), manifest(extra)).unwrap();
        extract_to_disk(root, &ExtractOptions::default()).unwrap();
        std::fs::read_to_string(root.join("physical/model.sysml")).unwrap()
    };
    let m = model("");
    assert!(
        m.contains("src/lib.rs") && !m.contains("src/util.rs"),
        "{m}"
    );
    assert!(model("gitignore = false\n").contains("src/util.rs"));
    // `extend-exclude` adds to the default excludes.
    let m = model("extend-exclude = [\"src/lib.rs\"]\ngitignore = false\n");
    assert!(
        !m.contains("path = \"src/lib.rs\"") && m.contains("src/util.rs"),
        "{m}"
    );
}

const PLANNED: &str = "package Logical {\n    part engine { action compute; }\n    action def Plan { @StatusInfo { status = StatusKind::open; } }\n    action def Keep;\n}\n";

#[test]
fn planned_function_without_code_is_not_reported() {
    let p = Project::new("", PLANNED);
    let r = p.check();
    let un: Vec<_> = r
        .findings
        .iter()
        .filter(|f| f.code == CODE_UNALLOCATED)
        .collect();
    // `compute` and `Keep` are reported; `Plan` is not.
    assert_eq!(un.len(), 2, "{:?}", r.findings);
    assert!(!un.iter().any(|f| f.message.contains("Plan")));
}

#[test]
fn planned_function_with_code_is_a_warning() {
    let p = Project::new("", PLANNED);
    let run = p.id("physical/model.sysml", "action", "run");
    p.allocate(&[(&p.id("logical.sysml", "action def", "Plan"), &run)]);
    let r = p.check();
    let w: Vec<_> = r
        .findings
        .iter()
        .filter(|f| f.code == sysml_physical::check::CODE_PLANNED_BUILT)
        .collect();
    assert_eq!(w.len(), 1, "{:?}", r.findings);
    assert_eq!(w[0].severity, Severity::Warning);
    assert!(w[0].message.contains("Logical::Plan"), "{}", w[0].message);
}

#[test]
fn function_without_status_stays_an_error() {
    let p = Project::new("", PLANNED);
    let r = p.check();
    let f = r
        .findings
        .iter()
        .find(|f| f.code == CODE_UNALLOCATED && f.message.contains("Logical::Keep"))
        .unwrap();
    assert_eq!(f.severity, Severity::Error);
}

#[test]
fn an_open_status_is_read_in_each_form_and_not_from_other_text() {
    let p = Project::new(
        "",
        "package Logical {
    action def A { @ModelingMetadata::StatusInfo /* planned */ { originator = \"status = none\"; :>> status = StatusKind::open; } }
    action def B;
    metadata StatusInfo about B { status = StatusKind::open; }
    action def 'C d';
    package Inner { metadata s : StatusInfo about 'C d' { status = open; } }
    action def Done { @StatusInfo { status = StatusKind::done; } }
    action def Text { @StatusInfo { originator = \"status = StatusKind::open\"; } }
    action def Comment { @StatusInfo { /* status = StatusKind::open; */ status = StatusKind::closed; } }
    action def Other { @MyStatusInfo { status = StatusKind::open; } }
}
",
    );
    let r = p.check();
    let un: Vec<&str> = r
        .findings
        .iter()
        .filter(|f| f.code == CODE_UNALLOCATED)
        .map(|f| f.message.split('`').nth(1).unwrap())
        .collect();
    assert_eq!(
        un,
        [
            "Logical::Done",
            "Logical::Text",
            "Logical::Comment",
            "Logical::Other"
        ]
    );
}

#[test]
fn planned_function_that_satisfies_a_requirement_or_points_to_removed_code_is_not_built() {
    let p = Project::new(
        "",
        "package Logical {
    requirement def R;
    requirement r : R;
    action def Plan { @StatusInfo { status = StatusKind::open; } }
    action plan : Plan { @StatusInfo { status = StatusKind::open; } }
    satisfy r by plan;
}
",
    );
    let about_plan = |r: &CheckReport| -> Vec<String> {
        r.findings
            .iter()
            .filter(|f| f.message.contains("Logical::"))
            .map(|f| f.code.clone())
            .collect()
    };
    assert!(about_plan(&p.check()).is_empty());
    // The code it is allocated to is gone: that is reported, and nothing says that it is built.
    p.allocate(&[(
        &p.id("logical.sysml", "action def", "Plan"),
        "e_000000000000",
    )]);
    let r = p.check();
    assert!(about_plan(&r).is_empty(), "{:?}", r.findings);
    assert!(codes(&r).contains(&CODE_REMOVED), "{:?}", r.findings);
}
