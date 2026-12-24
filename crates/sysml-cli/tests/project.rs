//! Project manifest commands (tasks 4.1 to 4.5): init, add, remove, lock, sync, tree and
//! `project check`, run through the real binary.

use assert_cmd::Command;
use serde_json::Value;
use std::fs;
use std::path::{Path, PathBuf};

fn sysml(dir: &Path) -> Command {
    let mut c = Command::cargo_bin("sysml").unwrap();
    c.current_dir(dir);
    c
}

fn run(dir: &Path, args: &[&str]) -> (i32, Value, String) {
    let out = sysml(dir)
        .args(args)
        .args(["--format", "json"])
        .output()
        .unwrap();
    let v: Value = serde_json::from_slice(&out.stdout)
        .unwrap_or_else(|e| panic!("not JSON ({e}): {}", String::from_utf8_lossy(&out.stdout)));
    (
        out.status.code().unwrap(),
        v,
        String::from_utf8_lossy(&out.stderr).to_string(),
    )
}

struct Tmp(PathBuf);
impl Tmp {
    fn new(tag: &str) -> Self {
        let p = std::env::temp_dir().join(format!("sysml-project-{}-{tag}", std::process::id()));
        let _ = fs::remove_dir_all(&p);
        fs::create_dir_all(&p).unwrap();
        Tmp(fs::canonicalize(p).unwrap())
    }
    fn join(&self, s: &str) -> PathBuf {
        self.0.join(s)
    }
}
impl Drop for Tmp {
    fn drop(&mut self) {
        let _ = fs::remove_dir_all(&self.0);
    }
}

const COMMENTED: &str = "# My vehicle model\n[project]\nname = \"app\" # the name\nversion = \"0.1.0\"\n\n# Libraries\n[dependencies]\n# keep this note\nnasa-se = \"^1.0.0\"   # pinned by the lead\n\n[scope]\nexclude = [\"build/**\"]\n";

fn app(tag: &str, manifest: &str) -> Tmp {
    let t = Tmp::new(tag);
    fs::write(t.join("sysml.toml"), manifest).unwrap();
    fs::write(t.join("model.sysml"), "package P {}\n").unwrap();
    t
}

fn make_lib(root: &Path, dir: &str, name: &str, version: &str) {
    fs::create_dir_all(root.join(dir)).unwrap();
    fs::write(
        root.join(dir).join("sysml.toml"),
        format!("[project]\nname = \"{name}\"\nversion = \"{version}\"\n"),
    )
    .unwrap();
    fs::write(root.join(dir).join("lib.sysml"), "package L {}\n").unwrap();
}

#[test]
fn init_creates_manifest_and_starter_and_refuses_overwrite() {
    let t = Tmp::new("init");
    let dir = t.join("My Vehicle");
    let (code, v, _) = run(&t.0, &["init", dir.to_str().unwrap()]);
    assert_eq!(code, 0, "{v}");
    assert_eq!(v["data"]["name"], "my-vehicle");
    let text = fs::read_to_string(dir.join("sysml.toml")).unwrap();
    assert!(text.contains("name = \"my-vehicle\"") && text.contains("version = \"0.1.0\""));
    assert!(fs::read_to_string(dir.join("model.sysml"))
        .unwrap()
        .contains("package MyVehicle"));
    // The generated manifest is valid.
    let (code, _, _) = run(&dir, &["project", "check"]);
    assert_eq!(code, 0);
    let (code, v, _) = run(&dir, &["init"]);
    assert_eq!(code, 2);
    assert!(v["error"].as_str().unwrap().contains("already exists"));
}

#[test]
fn init_skips_the_starter_model_when_the_folder_has_sysml_files() {
    let t = Tmp::new("init-existing");
    fs::write(t.join("existing.sysml"), "package E;\n").unwrap();
    let (code, v, _) = run(&t.0, &["init", "--name", "existing"]);
    assert_eq!(code, 0, "{v}");
    assert!(!t.join("model.sysml").exists());
    assert_eq!(v["data"]["created"], serde_json::json!(["sysml.toml"]));
}

#[test]
fn init_lib_name_and_from_folder() {
    let t = Tmp::new("init2");
    fs::create_dir_all(t.join("src/deep")).unwrap();
    fs::write(t.join("src/deep/a.sysml"), "package A {}\n").unwrap();
    fs::write(t.join("top.kerml"), "package K {}\n").unwrap();
    let (code, _, _) = run(&t.0, &["init", "--from-folder", "--name", "demo"]);
    assert_eq!(code, 0);
    let text = fs::read_to_string(t.join("sysml.toml")).unwrap();
    assert!(
        text.contains("include = [\"*.kerml\", \"src/**/*.sysml\"]"),
        "{text}"
    );
    // Existing model files: no starter written.
    assert!(!t.join("model.sysml").exists());
    let l = Tmp::new("init3");
    let (code, _, _) = run(&l.0, &["init", "--lib", "--name", "vlib"]);
    assert_eq!(code, 0);
    assert!(fs::read_to_string(l.join("model.sysml"))
        .unwrap()
        .starts_with("library package Vlib"));
    let (code, _, _) = run(&l.0, &["init", "x", "--name", "Bad Name"]);
    assert_eq!(code, 2);
}

#[test]
fn add_bundled_writes_caret_range_keeps_comments_and_locks() {
    let t = app("add", COMMENTED);
    let (code, v, _) = run(&t.0, &["add", "dodaf"]);
    assert_eq!(code, 0, "{v}");
    assert_eq!(v["data"]["version"], "^2.2.0");
    let text = fs::read_to_string(t.join("sysml.toml")).unwrap();
    let golden = COMMENTED.replace(
        "nasa-se = \"^1.0.0\"   # pinned by the lead\n",
        "nasa-se = \"^1.0.0\"   # pinned by the lead\ndodaf = \"^2.2.0\"\n",
    );
    assert_eq!(text, golden);
    let lock = fs::read_to_string(t.join("sysml.lock")).unwrap();
    assert!(lock.contains("name = \"dodaf\"") && lock.contains("name = \"nasa-se\""));
}

#[test]
fn add_replaces_existing_range_and_keeps_trailing_comment() {
    let t = app("replace", COMMENTED);
    let (code, _, _) = run(&t.0, &["add", "nasa-se", "--version", "^1"]);
    assert_eq!(code, 0);
    let text = fs::read_to_string(t.join("sysml.toml")).unwrap();
    assert!(
        text.contains("nasa-se = \"^1\"   # pinned by the lead\n"),
        "{text}"
    );
    assert!(text.contains("# keep this note\n"));
}

#[test]
fn add_path_dependency_is_relative_to_the_project_and_remove_undoes_it() {
    let t = Tmp::new("path");
    make_lib(&t.0, "libs/vlib", "vlib", "1.2.0");
    fs::create_dir_all(t.join("app")).unwrap();
    fs::write(
        t.join("app/sysml.toml"),
        "[project]\nname = \"app\"\nversion = \"0.1.0\"\n\n[dependencies]\n",
    )
    .unwrap();
    let app = t.join("app");
    let (code, v, _) = run(&app, &["add", "vlib", "--path", "../libs/vlib"]);
    assert_eq!(code, 0, "{v}");
    let text = fs::read_to_string(app.join("sysml.toml")).unwrap();
    assert!(
        text.contains("vlib = { path = \"../libs/vlib\" }"),
        "{text}"
    );
    assert!(fs::read_to_string(app.join("sysml.lock"))
        .unwrap()
        .contains("name = \"vlib\""));
    let (code, v, _) = run(&app, &["tree"]);
    assert_eq!(code, 0);
    assert_eq!(v["data"]["dependencies"][0]["name"], "vlib");
    assert_eq!(v["data"]["dependencies"][0]["version"], "1.2.0");
    let (code, _, _) = run(&app, &["remove", "vlib"]);
    assert_eq!(code, 0);
    let text = fs::read_to_string(app.join("sysml.toml")).unwrap();
    assert!(!text.contains("vlib"));
    assert!(!fs::read_to_string(app.join("sysml.lock"))
        .unwrap()
        .contains("vlib"));
    let (code, _, _) = run(&app, &["remove", "vlib"]);
    assert_eq!(code, 2);
}

#[test]
fn add_unknown_or_unsatisfied_changes_nothing() {
    let t = app("bad", COMMENTED);
    let (code, v, _) = run(&t.0, &["add", "no-such-lib"]);
    assert_eq!(code, 1);
    assert_eq!(v["diagnostics"][0]["code"], "dependency-unresolved");
    let (code, v, _) = run(&t.0, &["add", "dodaf", "--version", "^9"]);
    assert_eq!(code, 1);
    assert_eq!(v["diagnostics"][0]["code"], "dependency-version");
    let (code, _, _) = run(&t.0, &["add", "dodaf", "--version", "not a range"]);
    assert_eq!(code, 2);
    assert_eq!(fs::read_to_string(t.join("sysml.toml")).unwrap(), COMMENTED);
    assert!(!t.join("sysml.lock").exists());
}

#[test]
fn add_from_library_path() {
    let t = Tmp::new("libpath");
    make_lib(&t.0, "libs/vlib-1", "vlib", "1.0.0");
    make_lib(&t.0, "libs/vlib-2", "vlib", "1.4.0");
    fs::create_dir_all(t.join("app")).unwrap();
    fs::write(
        t.join("app/sysml.toml"),
        "[project]\nname = \"app\"\nversion = \"0.1.0\"\n",
    )
    .unwrap();
    let (code, v, _) = run(
        &t.join("app"),
        &[
            "add",
            "vlib",
            "--library-path",
            t.join("libs").to_str().unwrap(),
        ],
    );
    assert_eq!(code, 0, "{v}");
    let text = fs::read_to_string(t.join("app/sysml.toml")).unwrap();
    assert!(text.contains("[dependencies]\nvlib = \"^1.4.0\""), "{text}");
}

#[test]
fn lock_sync_locked_and_frozen() {
    let t = app(
        "lock",
        "[project]\nname = \"app\"\nversion = \"0.1.0\"\n\n[dependencies]\ndodaf = \"^2\"\n",
    );
    // Nothing locked yet.
    let (code, v, _) = run(&t.0, &["lock", "--locked"]);
    assert_eq!(code, 1);
    assert_eq!(v["diagnostics"][0]["code"], "lock-stale");
    assert!(!t.join("sysml.lock").exists());
    let (code, v, _) = run(&t.0, &["sync", "--frozen"]);
    assert_eq!(code, 1);
    assert_eq!(v["diagnostics"][0]["code"], "lock-stale");
    // Write, then locked passes and never writes.
    let (code, v, _) = run(&t.0, &["sync"]);
    assert_eq!(code, 0);
    assert_eq!(v["data"]["written"], true);
    let (code, v, _) = run(&t.0, &["lock"]);
    assert_eq!((code, &v["data"]["written"]), (0, &Value::Bool(false)));
    assert_eq!(run(&t.0, &["lock", "--locked"]).0, 0);
    assert_eq!(run(&t.0, &["sync", "--frozen"]).0, 0);
    // A new dependency in the manifest makes the lock stale; frozen refuses to resolve it.
    let m = fs::read_to_string(t.join("sysml.toml")).unwrap();
    fs::write(t.join("sysml.toml"), format!("{m}nasa-se = \"^1\"\n")).unwrap();
    let before = fs::read_to_string(t.join("sysml.lock")).unwrap();
    let (code, v, _) = run(&t.0, &["lock", "--locked"]);
    assert_eq!(code, 1);
    assert!(v["diagnostics"][0]["message"]
        .as_str()
        .unwrap()
        .contains("nasa-se"));
    let (code, v, _) = run(&t.0, &["lock", "--frozen"]);
    assert_eq!(code, 1);
    assert!(v["diagnostics"][0]["message"]
        .as_str()
        .unwrap()
        .contains("--frozen"));
    assert_eq!(fs::read_to_string(t.join("sysml.lock")).unwrap(), before);
}

#[test]
fn locked_fails_when_a_dependency_changed() {
    let t = Tmp::new("hash");
    make_lib(&t.0, "libs/vlib", "vlib", "1.0.0");
    fs::create_dir_all(t.join("app")).unwrap();
    fs::write(
        t.join("app/sysml.toml"),
        "[project]\nname = \"app\"\nversion = \"0.1.0\"\n\n[dependencies]\nvlib = { path = \"../libs/vlib\" }\n",
    )
    .unwrap();
    let app = t.join("app");
    assert_eq!(run(&app, &["lock"]).0, 0);
    assert_eq!(run(&app, &["lock", "--locked"]).0, 0);
    fs::write(t.join("libs/vlib/lib.sysml"), "package L { part def X; }\n").unwrap();
    let (code, v, _) = run(&app, &["sync", "--locked"]);
    assert_eq!(code, 1);
    assert!(v["diagnostics"][0]["message"]
        .as_str()
        .unwrap()
        .contains("hash differs"));
    // project check reports it as a warning only.
    let (code, v, _) = run(&app, &["project", "check"]);
    assert_eq!(code, 0);
    assert_eq!(v["data"]["summary"]["warnings"], 1);
}

#[test]
fn tree_text_shows_nested_dependencies() {
    let t = Tmp::new("tree");
    make_lib(&t.0, "libs/inner", "inner", "0.3.0");
    fs::create_dir_all(t.join("libs/outer")).unwrap();
    fs::write(
        t.join("libs/outer/sysml.toml"),
        "[project]\nname = \"outer\"\nversion = \"1.0.0\"\n\n[dependencies]\ninner = { path = \"../inner\" }\n",
    )
    .unwrap();
    fs::create_dir_all(t.join("app")).unwrap();
    fs::write(
        t.join("app/sysml.toml"),
        "[project]\nname = \"app\"\nversion = \"0.1.0\"\n\n[dependencies]\nouter = { path = \"../libs/outer\" }\n",
    )
    .unwrap();
    let out = sysml(&t.join("app")).arg("tree").output().unwrap();
    assert_eq!(out.status.code(), Some(0));
    let text = String::from_utf8(out.stdout).unwrap();
    assert!(text.starts_with("app 0.1.0\n"), "{text}");
    assert!(
        text.contains("├── outer 1.0.0 (path)\n│   └── inner 0.3.0 (path)\n"),
        "{text}"
    );
    assert!(text.contains("└── standard-library "), "{text}");
}

#[test]
fn project_check_reports_manifest_and_resolution_errors() {
    let t = app(
        "check",
        "[project]\nname = \"app\"\nversion = \"0.1.0\"\n\n[dependencies]\nghost = \"^1\"\n",
    );
    let (code, v, _) = run(&t.0, &["project", "check"]);
    assert_eq!(code, 1);
    assert_eq!(v["data"]["summary"]["errors"], 1);
    assert_eq!(v["diagnostics"][0]["code"], "dependency-unresolved");
    assert_eq!(v["diagnostics"][0]["file"], "sysml.toml");
    let b = app("check2", "[project\n");
    let (code, v, _) = run(&b.0, &["project", "check"]);
    assert_eq!(code, 1);
    assert_eq!(v["diagnostics"][0]["code"], "manifest-parse");
}

#[test]
fn nearest_manifest_upward_project_flag_alias_and_no_project() {
    let t = app("upward", "[project]\nname = \"app\"\nversion = \"0.1.0\"\n");
    fs::create_dir_all(t.join("sub/deeper")).unwrap();
    let sub = t.join("sub/deeper");
    // From a subfolder the project root is found upward.
    let (code, v, _) = run(&sub, &["tree"]);
    assert_eq!(code, 0);
    assert_eq!(v["data"]["name"], "app");
    let (code, v, _) = run(&sub, &["parse"]);
    assert_eq!(code, 0);
    assert_eq!(v["data"]["files"], 1, "parse runs on the project root: {v}");
    // A relative FILE stays relative to the folder the command ran in, not the project root.
    fs::write(sub.join("s.sysml"), "part def S;\n").unwrap();
    let (code, v, _) = run(&sub, &["parse", "s.sysml"]);
    assert_eq!((code, &v["data"]["files"]), (0, &Value::from(1)), "{v}");
    let (code, v, _) = run(&sub, &["check", "s.sysml"]);
    assert_eq!(code, 0, "{v}");
    fs::remove_file(sub.join("s.sysml")).unwrap();
    // --project and its alias --workspace name the folder explicitly.
    let other = Tmp::new("upward-other");
    for flag in ["--project", "--workspace"] {
        let (code, v, _) = run(&other.0, &["tree", flag, t.0.to_str().unwrap()]);
        assert_eq!(
            (code, v["data"]["name"].as_str()),
            (0, Some("app")),
            "{flag}"
        );
    }
    // An explicit --project DIR is used as given and is not searched upward (#702).
    let (code, v, _) = run(&other.0, &["tree", "--project", sub.to_str().unwrap()]);
    assert_eq!(
        code, 2,
        "a subfolder given with --project has no project of its own: {v}"
    );
    // --no-project keeps the folder as given.
    let (code, v, _) = run(&sub, &["parse", "--no-project"]);
    assert_eq!(code, 0);
    assert_eq!(v["data"]["files"], 0);
    // No manifest anywhere: project commands say so, other commands are unchanged.
    let (code, v, _) = run(&other.0, &["tree"]);
    assert_eq!(code, 2);
    assert!(v["error"].as_str().unwrap().contains("sysml init"));
    fs::write(other.join("a.sysml"), "part def A;\n").unwrap();
    let (code, v, _) = run(&other.0, &["parse"]);
    assert_eq!((code, &v["data"]["files"]), (0, &Value::from(1)));
}

#[test]
fn help_has_examples() {
    for cmd in [
        "init", "add", "remove", "lock", "sync", "tree", "export", "import",
    ] {
        let out = sysml(Path::new(".")).args([cmd, "-h"]).output().unwrap();
        let text = String::from_utf8(out.stdout).unwrap();
        assert!(text.contains("Examples:"), "{cmd}: {text}");
    }
}

fn kpar_project(tag: &str) -> Tmp {
    let t = Tmp::new(tag);
    fs::write(
        t.join("sysml.toml"),
        "[project]\nname = \"app\"\nversion = \"0.1.0\"\n\n[dependencies]\ndodaf = \"^2.2.0\"\n",
    )
    .unwrap();
    fs::write(t.join("model.sysml"), "package App { part def X; }\n").unwrap();
    fs::create_dir_all(t.join("d")).unwrap();
    fs::write(t.join("d/v.sysmld"), "{}").unwrap();
    fs::create_dir_all(t.join(".sysml")).unwrap();
    fs::write(t.join(".sysml/ids.json"), "{}").unwrap();
    t
}

fn entries(v: &Value) -> Vec<String> {
    v["data"]["entries"]
        .as_array()
        .unwrap()
        .iter()
        .map(|e| e.as_str().unwrap().to_string())
        .collect()
}

#[test]
fn export_kpar_writes_a_readable_deterministic_archive() {
    let t = kpar_project("kpar");
    let run_export = |args: &[&str]| {
        let out = sysml(&t.0)
            .env("SOURCE_DATE_EPOCH", "1700000000")
            .arg("export")
            .args(args)
            .args(["--format", "json"])
            .output()
            .unwrap();
        (
            out.status.code().unwrap(),
            serde_json::from_slice::<Value>(&out.stdout).unwrap(),
        )
    };
    let (code, v) = run_export(&["--kpar"]);
    assert_eq!(code, 0, "{v}");
    let path = t.join("app-0.1.0.kpar");
    assert!(path.is_file());
    assert_eq!(entries(&v), [".project.json", ".meta.json", "model.sysml"]);
    let first = fs::read(&path).unwrap();
    assert_eq!(&first[..2], b"PK");
    let (_, _) = run_export(&["--kpar"]);
    assert_eq!(first, fs::read(&path).unwrap());

    let (_, v) = run_export(&[
        "--kpar",
        "--with-diagrams",
        "--no-checksum",
        "-o",
        "out.kpar",
    ]);
    assert_eq!(v["data"]["checksums"], false);
    assert!(entries(&v).contains(&"d/v.sysmld".to_string()));
    assert!(entries(&v).contains(&".sysml/ids.json".to_string()));
    assert!(t.join("out.kpar").is_file());
}

#[test]
fn export_needs_a_format_and_a_manifest() {
    let t = kpar_project("kpar-usage");
    assert_eq!(run(&t.0, &["export"]).0, 2);
    let bare = Tmp::new("kpar-bare");
    assert_eq!(run(&bare.0, &["export", "--kpar"]).0, 2);
}

fn zip_of(entries: &[(&str, &[u8])]) -> Vec<u8> {
    use std::io::Write;
    let mut buf = std::io::Cursor::new(Vec::new());
    let mut z = zip::ZipWriter::new(&mut buf);
    let o = zip::write::SimpleFileOptions::default();
    for (n, b) in entries {
        z.start_file(*n, o).unwrap();
        z.write_all(b).unwrap();
    }
    z.finish().unwrap();
    buf.into_inner()
}

fn import(dir: &Path, args: &[&str]) -> (i32, Value) {
    let (c, v, _) = run(dir, &[&["import"], args].concat());
    (c, v)
}

#[test]
fn import_round_trips_an_export_with_diagrams() {
    let t = kpar_project("imp-rt");
    let out = sysml(&t.0)
        .args(["export", "--kpar", "--with-diagrams", "-o", "out.kpar"])
        .output()
        .unwrap();
    assert_eq!(out.status.code(), Some(0));
    let (code, v) = import(&t.0, &["out.kpar", "-d", "restored"]);
    assert_eq!(code, 0, "{v}");
    let r = t.join("restored");
    assert_eq!(v["data"]["dependencies"][0], "dodaf");
    assert_eq!(
        fs::read_to_string(r.join("model.sysml")).unwrap(),
        "package App { part def X; }\n"
    );
    assert!(r.join("d/v.sysmld").is_file());
    assert!(r.join(".sysml/ids.json").is_file());
    let manifest = fs::read_to_string(r.join("sysml.toml")).unwrap();
    assert!(manifest.contains("dodaf = \"^2.2.0\""), "{manifest}");
    // The restored project is a valid project and exports the same model files.
    let (code, _, _) = run(&r, &["project", "check"]);
    assert_eq!(code, 0);
    // A second import into the same folder is refused.
    assert_eq!(import(&t.0, &["out.kpar", "-d", "restored"]).0, 2);
}

#[test]
fn import_rejects_unsafe_paths_and_bad_checksums_and_reports_unsupported() {
    let t = Tmp::new("imp-bad");
    let proj: &[u8] = br#"{"name":"p","version":"1.0.0"}"#;
    fs::write(
        t.join("slip.kpar"),
        zip_of(&[
            (".project.json", proj),
            (".meta.json", b"{}"),
            ("../evil.sysml", b"x"),
        ]),
    )
    .unwrap();
    let (code, v) = import(&t.0, &["slip.kpar", "-d", "slip"]);
    assert_eq!(code, 1, "{v}");
    assert_eq!(v["diagnostics"][0]["code"], "kpar-unsafe-path");
    assert!(!t.join("slip").exists());
    assert!(!t.0.parent().unwrap().join("evil.sysml").exists());

    let meta = br#"{"checksum":{"a.sysml":[{"value":"00","algorithm":"SHA256"}]}}"#;
    fs::write(
        t.join("sum.kpar"),
        zip_of(&[
            (".project.json", proj),
            (".meta.json", meta),
            ("a.sysml", b"package A;"),
        ]),
    )
    .unwrap();
    let (code, v) = import(&t.0, &["sum.kpar", "-d", "sum"]);
    assert_eq!(code, 1);
    assert_eq!(v["diagnostics"][0]["code"], "kpar-checksum-mismatch");
    assert!(!t.join("sum").exists());

    fs::write(
        t.join("fmt.kpar"),
        zip_of(&[
            (".project.json", proj),
            (".meta.json", b"{}"),
            ("a.sysml", b"package A;"),
            ("m.xmi", b"<xmi/>"),
        ]),
    )
    .unwrap();
    let (code, v) = import(&t.0, &["fmt.kpar", "-d", "fmt"]);
    assert_eq!(code, 0, "{v}");
    assert_eq!(v["data"]["skipped"][0], "m.xmi");
    assert_eq!(v["diagnostics"][0]["code"], "kpar-unsupported-format");
    assert!(!t.join("fmt/m.xmi").exists());
}

// ------------------------------------------------------------- bundled dependency resolution (#704)

const DEP_MODEL: &str =
    "package Arch {\n  private import DoDAF::*;\n  #Capability part def Respond;\n}\n";

fn dodaf_app(tag: &str) -> Tmp {
    let t = app(
        tag,
        "[project]\nname = \"app\"\nversion = \"0.1.0\"\n\n[dependencies]\ndodaf = \"*\"\n",
    );
    fs::write(t.join("model.sysml"), DEP_MODEL).unwrap();
    t
}

#[test]
fn dependency_packages_resolve_in_check_query_and_dodaf_generate() {
    let t = dodaf_app("dep-resolve");
    let (c, v, _) = run(&t.0, &["check", "--strict"]);
    let diags = v["diagnostics"].to_string();
    assert_eq!(c, 0, "{v}");
    assert!(!diags.contains("unresolved-name"), "{diags}");
    let (_, v, _) = run(&t.0, &["check", "--dodaf"]);
    assert!(
        !v["diagnostics"].to_string().contains("library-missing"),
        "{v}"
    );
    let (_, v, _) = run(&t.0, &["query", "--name", "Capability"]);
    assert_eq!(
        v["data"]["matches"][0]["qualifiedName"], "DoDAF::Capability",
        "{v}"
    );
    let out = sysml(&t.0)
        .args([
            "tool",
            "sysml_dodaf_generate",
            "--args",
            "{\"root\":\"Arch\"}",
            "--format",
            "json",
        ])
        .output()
        .unwrap();
    let text = String::from_utf8_lossy(&out.stdout);
    assert!(!text.contains("not in the model"), "{text}");
}

#[test]
fn workspace_package_shadowing_a_dependency_is_reported() {
    let t = dodaf_app("dep-shadow");
    fs::write(
        t.join("DoDAF.sysml"),
        "package DoDAF {\n  metadata def Capability;\n}\n",
    )
    .unwrap();
    let (c, v, _) = run(&t.0, &["check"]);
    assert_eq!(c, 0, "{v}");
    let d = v["diagnostics"].as_array().unwrap();
    assert!(
        d.iter()
            .any(|x| x["code"] == "dependency-shadowed" && x["severity"] == "warning"),
        "{v}"
    );
}

#[test]
fn apply_refuses_to_edit_a_path_dependency() {
    let t = Tmp::new("apply-dep");
    make_lib(&t.0, "vlib", "vlib", "1.0.0");
    fs::write(t.join("vlib/lib.sysml"), "package L { part def T; }\n").unwrap();
    fs::create_dir_all(t.join("app")).unwrap();
    fs::write(
        t.join("app/sysml.toml"),
        "[project]\nname = \"app\"\nversion = \"0.1.0\"\n\n[dependencies]\nvlib = { path = \"../vlib\" }\n",
    )
    .unwrap();
    fs::write(t.join("app/model.sysml"), "package P { part t : L::T; }\n").unwrap();
    let ops = t.join("ops.json");
    fs::write(
        &ops,
        r#"[{"tool": "sysml_rename_element", "args": {"element": "L::T", "newName": "U"}}]"#,
    )
    .unwrap();
    let (code, v, _) = run(&t.join("app"), &["apply", "--ops", ops.to_str().unwrap()]);
    assert_ne!(code, 0, "{v}");
    assert_eq!(
        fs::read_to_string(t.join("vlib/lib.sysml")).unwrap(),
        "package L { part def T; }\n"
    );
    assert_eq!(
        fs::read_to_string(t.join("app/model.sysml")).unwrap(),
        "package P { part t : L::T; }\n"
    );
}

// ---------------------------------------------------------------- extension inits (D275)

fn git_repo(tag: &str, files: &[(&str, &str)]) -> Tmp {
    let t = Tmp::new(tag);
    fs::create_dir_all(t.join(".git")).unwrap();
    for (p, text) in files {
        let f = t.join(p);
        fs::create_dir_all(f.parent().unwrap()).unwrap();
        fs::write(f, text).unwrap();
    }
    t
}

#[test]
fn init_without_code_runs_only_planning_and_has_the_same_files() {
    let t = Tmp::new("init-nocode");
    let (code, v, _) = run(&t.0, &["init"]);
    assert_eq!(code, 0, "{v}");
    assert_eq!(
        v["data"]["created"],
        serde_json::json!(["sysml.toml", "model.sysml"])
    );
    let names: Vec<_> = v["data"]["extensions"]
        .as_array()
        .unwrap()
        .iter()
        .map(|e| e["name"].as_str().unwrap())
        .collect();
    assert_eq!(names, ["planning"]);
    assert!(!fs::read_to_string(t.join("sysml.toml"))
        .unwrap()
        .contains("[physical]"));
}

#[test]
fn init_writes_physical_for_rust_and_extract_works_unedited() {
    let t = git_repo(
        "init-rust",
        &[
            ("src/lib.rs", "pub fn run() {}\n"),
            ("target/x.rs", "fn x() {}\n"),
        ],
    );
    let (code, v, _) = run(&t.0, &["init"]);
    assert_eq!(code, 0, "{v}");
    let ext = &v["data"]["extensions"][0];
    assert_eq!(ext["name"], "physical");
    assert_eq!(ext["steps"][0]["kind"], "table");
    assert_eq!(ext["steps"][0]["action"], "update");
    let text = fs::read_to_string(t.join("sysml.toml")).unwrap();
    assert!(
        text.contains("languages = [\"rust\"]") && text.contains("roots = [\"src\"]"),
        "{text}"
    );
    let (code, v, _) = run(&t.0, &["physical", "extract"]);
    assert_eq!(code, 0, "{v}");
    assert!(t.join("physical/model.sysml").exists());
    // `extract` writes the same library as `init`.
    let (_, v, _) = run(&t.0, &["physical", "init"]);
    assert_eq!(
        v["data"]["extensions"][0]["steps"][1]["action"],
        "unchanged"
    );
}

#[test]
fn init_in_a_subfolder_points_source_to_the_repository() {
    let t = git_repo(
        "init-sub",
        &[
            ("crates/a.rs", "pub fn a() {}\n"),
            ("web/b.ts", "export const b = 1;\n"),
            ("tools/c.py", "def c(): pass\n"),
        ],
    );
    let d = t.join("architecture");
    let (code, v, _) = run(&t.0, &["init", d.to_str().unwrap()]);
    assert_eq!(code, 0, "{v}");
    let text = fs::read_to_string(d.join("sysml.toml")).unwrap();
    assert!(text.contains("source = \"..\""), "{text}");
    assert!(
        text.contains("languages = [\"python\", \"typescript\", \"rust\"]"),
        "{text}"
    );
    let (code, v, _) = run(&d, &["physical", "extract"]);
    assert_eq!(code, 0, "{v}");
}

#[test]
fn init_with_and_without_and_dry_run() {
    let t = git_repo("init-with", &[("src/lib.rs", "pub fn run() {}\n")]);
    let (code, v, _) = run(&t.0, &["init", "--without", "physical", "--dry-run"]);
    assert_eq!(code, 0, "{v}");
    assert_eq!(v["data"]["extensions"][0]["name"], "planning");
    assert!(!t.join("sysml.toml").exists(), "dry run writes nothing");
    assert!(!t.join(".claude").exists(), "dry run writes nothing");
    let (code, v, _) = run(&t.0, &["init", "--without", "physical"]);
    assert_eq!(code, 0, "{v}");
    assert!(!fs::read_to_string(t.join("sysml.toml"))
        .unwrap()
        .contains("[physical]"));
    // --with takes one that does not fit: a table to complete, and every command copes with it.
    let n = git_repo("init-with2", &[("README.md", "x\n")]);
    let (code, v, _) = run(&n.0, &["init", "--with", "physical"]);
    assert_eq!(code, 0, "{v}");
    let steps = &v["data"]["extensions"][0]["steps"];
    assert_eq!(steps[0]["action"], "update");
    assert_eq!(steps[1]["target"], "physical/Physical.sysml");
    assert_eq!(steps[2]["kind"], "note");
    let text = fs::read_to_string(n.join("sysml.toml")).unwrap();
    assert!(
        text.contains("# No source code was found") && text.contains("languages = []"),
        "{text}"
    );
    let (code, v, _) = run(&n.0, &["check", "--strict"]);
    assert_eq!(code, 0, "{v}");
    assert_eq!(v["diagnostics"][0]["code"], "physical-no-language", "{v}");
    let (code, v, _) = run(&n.0, &["physical", "check", "--strict"]);
    assert_eq!(code, 0, "{v}");
    let (code, v, _) = run(&n.0, &["physical", "extract"]);
    assert_eq!(code, 2, "{v}");
    assert!(v["error"].as_str().unwrap().contains("`languages`"), "{v}");
    assert!(!n.join("physical/model.sysml").exists());
    // `@CodeRef` works without `extract`, in any language.
    fs::write(
        n.join("reqs.sysml"),
        "package Reqs {\n    private import Physical::*;\n    part p {\n        @CodeRef { path = \"a.c\"; symbol = \"f\"; 'language' = \"c\"; }\n    }\n}\n",
    )
    .unwrap();
    let (code, v, _) = run(&n.0, &["check", "--strict"]);
    assert_eq!(code, 0, "{v}");
    // Code comes later: --force writes the table again, and extract works.
    fs::create_dir_all(n.join("src")).unwrap();
    fs::write(n.join("src/lib.rs"), "pub fn run() {}\n").unwrap();
    let (_, v, _) = run(&n.0, &["physical", "init"]);
    let action = |v: &Value| v["data"]["extensions"][0]["steps"][0]["action"].clone();
    assert_eq!(action(&v), "differs", "{v}");
    assert_eq!(fs::read_to_string(n.join("sysml.toml")).unwrap(), text);
    let (code, v, _) = run(&n.0, &["physical", "init", "--force"]);
    assert_eq!((code, action(&v)), (0, "replace".into()), "{v}");
    let (code, v, _) = run(&n.0, &["physical", "extract"]);
    assert_eq!(code, 0, "{v}");
    // What a person changed stays, also with --force.
    let mine = fs::read_to_string(n.join("sysml.toml"))
        .unwrap()
        .replace("roots = [\"src\"]", "roots = [\"src\"]\ndepth = \"all\"");
    fs::write(n.join("sysml.toml"), &mine).unwrap();
    fs::write(n.join("src/a.py"), "x = 1\n").unwrap();
    let (code, v, _) = run(&n.0, &["physical", "init", "--force"]);
    assert_eq!((code, action(&v)), (0, "kept".into()), "{v}");
    assert_eq!(fs::read_to_string(n.join("sysml.toml")).unwrap(), mine);
    // An unknown name lists the extensions.
    let (code, v, _) = run(&n.0, &["init", "--with", "nope"]);
    assert_eq!(code, 2);
    assert!(v["error"].as_str().unwrap().contains("physical"), "{v}");
}

#[test]
fn init_where_a_manifest_is_names_the_extension_commands() {
    let t = app("init-names", COMMENTED);
    let (code, v, _) = run(&t.0, &["init"]);
    assert_eq!(code, 2);
    assert!(
        v["error"].as_str().unwrap().contains("sysml physical init"),
        "{v}"
    );
}

#[test]
fn physical_init_in_a_project_that_exists_keeps_the_file_and_can_run_again() {
    let t = git_repo("physinit", &[("src/a.py", "def a(): pass\n")]);
    fs::write(t.join("sysml.toml"), COMMENTED).unwrap();
    let (code, v, _) = run(&t.0, &["physical", "init", "--dry-run"]);
    assert_eq!(code, 0, "{v}");
    assert_eq!(fs::read_to_string(t.join("sysml.toml")).unwrap(), COMMENTED);
    let (code, _, _) = run(&t.0, &["physical", "init"]);
    assert_eq!(code, 0);
    let text = fs::read_to_string(t.join("sysml.toml")).unwrap();
    assert!(
        text.starts_with(COMMENTED) && text.contains("languages = [\"python\"]"),
        "{text}"
    );
    let (code, v, _) = run(&t.0, &["physical", "init"]);
    assert_eq!(code, 0);
    assert_eq!(
        v["data"]["extensions"][0]["steps"][0]["action"],
        "unchanged"
    );
    assert_eq!(fs::read_to_string(t.join("sysml.toml")).unwrap(), text);
    // No code: the table to complete.
    let n = app("physinit-none", COMMENTED);
    let (code, _, _) = run(&n.0, &["physical", "init"]);
    assert_eq!(code, 0);
    let text = fs::read_to_string(n.join("sysml.toml")).unwrap();
    assert!(
        text.starts_with(COMMENTED) && text.contains("languages = []"),
        "{text}"
    );
}

#[cfg(unix)]
#[test]
fn init_does_not_write_through_a_symbolic_link() {
    let t = Tmp::new("init-link");
    let out = t.join("out.toml");
    let p = t.join("p");
    fs::create_dir_all(&p).unwrap();
    // A link that points nowhere yet.
    std::os::unix::fs::symlink(&out, p.join("sysml.toml")).unwrap();
    let (code, v, _) = run(&p, &["init"]);
    assert_eq!(code, 2, "{v}");
    assert!(!out.exists() && !p.join("model.sysml").exists());
    fs::write(&out, COMMENTED).unwrap();
    let (code, v, _) = run(&p, &["physical", "init"]);
    assert_eq!(code, 2, "{v}");
    assert_eq!(fs::read_to_string(&out).unwrap(), COMMENTED);
}

#[test]
fn an_error_leaves_no_new_folder_behind() {
    let t = Tmp::new("init-nofolder");
    let (code, _, _) = run(&t.0, &["init", "new", "--with", "nope"]);
    assert_eq!(code, 2);
    assert!(!t.join("new").exists());
}

const SKILL: &str = include_str!("../../../src/skills/sysml-planning/SKILL.md");

#[test]
fn init_in_an_empty_git_repository_writes_the_skill_at_its_root() {
    let t = git_repo("skill-root", &[]);
    let (code, v, _) = run(&t.0, &["init"]);
    assert_eq!(code, 0, "{v}");
    assert_eq!(
        fs::read_to_string(t.join(".claude/skills/sysml-planning/SKILL.md")).unwrap(),
        SKILL
    );
    // From a subfolder of the repository the skill still goes to the root.
    let d = t.join("model");
    let (code, v, _) = run(&t.0, &["init", d.to_str().unwrap()]);
    assert_eq!(code, 0, "{v}");
    assert!(!d.join(".claude").exists());
    let step = &v["data"]["extensions"][0]["steps"][0];
    assert_eq!(step["action"], "unchanged", "{v}");
}

#[test]
fn init_that_cannot_write_the_skill_names_the_way_round() {
    let t = git_repo("skill-inway", &[(".claude", "a file\n")]);
    let (code, v, _) = run(&t.0, &["init"]);
    assert_eq!(code, 2, "{v}");
    let e = v["error"].as_str().unwrap();
    assert!(
        e.contains("not a folder") && e.contains("sysml init --without planning"),
        "{e}"
    );
    assert!(!t.join("sysml.toml").exists());
    let (code, _, _) = run(&t.0, &["init", "--without", "planning"]);
    assert_eq!(code, 0);
}

#[test]
fn planning_init_keeps_a_skill_that_differs_and_force_replaces_it() {
    let t = app("skill-differs", COMMENTED);
    let f = t.join(".claude/skills/sysml-planning/SKILL.md");
    let (code, _, _) = run(&t.0, &["planning", "init"]);
    assert_eq!(code, 0);
    assert_eq!(fs::read_to_string(&f).unwrap(), SKILL);
    fs::write(&f, "an older version\n").unwrap();
    let (code, v, _) = run(&t.0, &["planning", "init"]);
    assert_eq!(code, 0, "{v}");
    assert_eq!(v["data"]["extensions"][0]["steps"][0]["action"], "differs");
    assert_eq!(fs::read_to_string(&f).unwrap(), "an older version\n");
    let (code, v, _) = run(&t.0, &["planning", "init", "--dry-run", "--force"]);
    assert_eq!(code, 0, "{v}");
    assert_eq!(fs::read_to_string(&f).unwrap(), "an older version\n");
    let (code, _, _) = run(&t.0, &["planning", "init", "--force"]);
    assert_eq!(code, 0);
    assert_eq!(fs::read_to_string(&f).unwrap(), SKILL);
    // sysml.toml is not touched by this init.
    assert_eq!(fs::read_to_string(t.join("sysml.toml")).unwrap(), COMMENTED);
}

#[test]
fn init_without_planning_writes_no_skill() {
    let t = git_repo("skill-without", &[]);
    let (code, v, _) = run(&t.0, &["init", "--without", "planning"]);
    assert_eq!(code, 0, "{v}");
    assert!(!t.join(".claude").exists());
}
