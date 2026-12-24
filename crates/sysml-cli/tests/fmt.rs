//! `sysml fmt` and the `format-drift` hint of `sysml check` (D235, D238, D239).

use assert_cmd::Command;
use serde_json::Value;
use std::path::{Path, PathBuf};

fn sysml() -> Command {
    Command::cargo_bin("sysml").unwrap()
}

struct Ws(PathBuf);

impl Ws {
    fn new(tag: &str) -> Ws {
        let p = std::env::temp_dir().join(format!("sysml-fmt-{}-{tag}", std::process::id()));
        let _ = std::fs::remove_dir_all(&p);
        std::fs::create_dir_all(&p).unwrap();
        Ws(p)
    }
    fn write(&self, name: &str, text: &str) {
        let f = self.0.join(name);
        std::fs::create_dir_all(f.parent().unwrap()).unwrap();
        std::fs::write(f, text).unwrap();
    }
    fn read(&self, name: &str) -> String {
        std::fs::read_to_string(self.0.join(name)).unwrap()
    }
    fn run(&self, args: &[&str]) -> (i32, String, String) {
        let o = sysml()
            .args(args)
            .arg("--workspace")
            .arg(&self.0)
            .output()
            .unwrap();
        (
            o.status.code().unwrap(),
            String::from_utf8(o.stdout).unwrap(),
            String::from_utf8(o.stderr).unwrap(),
        )
    }
    fn json(&self, args: &[&str]) -> (i32, Value) {
        let mut a = args.to_vec();
        a.extend(["--format", "json"]);
        let (c, out, _) = self.run(&a);
        (c, serde_json::from_str(&out).expect("one JSON object"))
    }
}

impl Drop for Ws {
    fn drop(&mut self) {
        let _ = std::fs::remove_dir_all(&self.0);
    }
}

const UGLY: &str = "package P{part def A:>B;part def B;}\n";
const NICE: &str = "package P {\n    part def A :> B;\n    part def B;\n}\n";

#[test]
fn fmt_writes_files_and_a_second_run_changes_nothing() {
    let ws = Ws::new("write");
    ws.write("a.sysml", UGLY);
    ws.write("b.sysml", NICE);
    let (code, v) = ws.json(&["fmt"]);
    assert_eq!(code, 0);
    assert_eq!(v["command"], "fmt");
    assert_eq!(v["data"]["checked"], 2);
    assert_eq!(v["data"]["changed"], serde_json::json!(["a.sysml"]));
    assert_eq!(ws.read("a.sysml"), NICE);
    let (code, out, _) = ws.run(&["fmt"]);
    assert_eq!(code, 0);
    assert!(out.contains("2 checked, 0 changed, 0 skipped"), "{out}");
}

#[test]
fn check_writes_nothing_and_exits_1() {
    let ws = Ws::new("check");
    ws.write("a.sysml", "package P { part def Old; }\n");
    ws.run(&["index"]);
    let ids = ws.read(".sysml/ids.json");
    // The text moved on since the sidecar was written: --check leaves the sidecar as it is.
    ws.write("a.sysml", UGLY);
    let (code, out, _) = ws.run(&["fmt", "--check"]);
    assert_eq!(code, 1);
    assert!(out.contains("would change a.sysml"), "{out}");
    assert_eq!(ws.read("a.sysml"), UGLY);
    assert_eq!(ws.read(".sysml/ids.json"), ids);
    ws.write("a.sysml", NICE);
    assert_eq!(ws.run(&["fmt", "--check"]).0, 0);
}

#[test]
fn the_indent_is_the_projects_else_the_files_own() {
    let ws = Ws::new("indent");
    ws.write("a.sysml", "package P {\n\tpart  x;\n}\n");
    ws.run(&["fmt"]);
    assert_eq!(ws.read("a.sysml"), "package P {\n\tpart x;\n}\n");
    ws.write(
        "sysml.toml",
        "[project]\nname = \"p\"\nversion = \"0.1.0\"\n\n[format]\nindent = 2\n",
    );
    ws.run(&["fmt"]);
    assert_eq!(ws.read("a.sysml"), "package P {\n  part x;\n}\n");
}

#[test]
fn syntax_errors_are_skipped_and_exit_1() {
    let ws = Ws::new("skip");
    ws.write("a.sysml", UGLY);
    ws.write("bad.sysml", "package B { part def A\n");
    let (code, v) = ws.json(&["fmt"]);
    assert_eq!(code, 1);
    assert_eq!(v["data"]["changed"], serde_json::json!(["a.sysml"]));
    assert_eq!(v["data"]["skipped"][0]["file"], "bad.sysml");
    assert!(v["data"]["skipped"][0]["error"]
        .as_str()
        .unwrap()
        .contains(':'));
    assert_eq!(ws.read("a.sysml"), NICE);
    assert_eq!(ws.read("bad.sysml"), "package B { part def A\n");
}

#[test]
fn scope_and_folders_select_files() {
    let ws = Ws::new("scope");
    ws.write(
        "sysml.toml",
        "[project]\nname = \"p\"\nversion = \"0.1.0\"\n\n[scope]\ninclude = [\"src/**/*.sysml\"]\n",
    );
    ws.write("src/a.sysml", UGLY);
    ws.write("src/sub/c.sysml", UGLY);
    ws.write("other/o.sysml", UGLY);
    let (_, out, _) = ws.run(&["fmt", "--check", "src/sub"]);
    assert!(
        out.contains("would change src/sub/c.sysml") && out.contains("1 checked"),
        "{out}"
    );
    let (_, v) = ws.json(&["fmt", "--check"]);
    assert_eq!(v["data"]["checked"], 2);
    ws.run(&["fmt"]);
    assert_eq!(ws.read("other/o.sysml"), UGLY);
    assert_eq!(ws.read("src/a.sysml"), NICE);
}

#[test]
fn stdin_filters_and_reports_syntax_errors() {
    let o = sysml()
        .args(["fmt", "--stdin"])
        .write_stdin(UGLY)
        .output()
        .unwrap();
    assert_eq!(o.status.code(), Some(0));
    assert_eq!(String::from_utf8(o.stdout).unwrap(), NICE);
    let o = sysml()
        .args(["fmt", "--stdin"])
        .write_stdin("part def A {")
        .output()
        .unwrap();
    assert_eq!(o.status.code(), Some(1));
    assert!(o.stdout.is_empty());
    assert!(!o.stderr.is_empty());
}

#[test]
fn format_stays_as_an_alias() {
    let ws = Ws::new("alias");
    ws.write("a.sysml", UGLY);
    let (code, _, _) = ws.run(&["format", "--write"]);
    assert_eq!(code, 0);
    assert_eq!(ws.read("a.sysml"), NICE);
}

fn ids_of(ws: &Ws) -> Value {
    serde_json::from_str(&ws.read(".sysml/ids.json")).unwrap()
}

fn id_named(ids: &Value, name: &str) -> Option<String> {
    ids["elements"]
        .as_object()?
        .iter()
        .find(|(_, e)| {
            e.get("deletedAt").is_none()
                && e["path"]
                    .as_array()
                    .and_then(|p| p.last())
                    .is_some_and(|n| n == name)
        })
        .map(|(k, _)| k.clone())
}

#[test]
fn ids_survive_a_rename_by_hand_followed_by_fmt() {
    let ws = Ws::new("ids");
    ws.write(
        "a.sysml",
        "package P {\n    part def Foo{attribute mass:Real; attribute size:Real;}\n}\n",
    );
    assert_eq!(ws.run(&["check"]).0, 0);
    let before = id_named(&ids_of(&ws), "Foo").expect("Foo has an ID");
    // Renamed in text since the last check; the layout change of `fmt` alters its content hash.
    ws.write(
        "a.sysml",
        "package P {\n    part def Bar{attribute mass:Real; attribute size:Real;}\n}\n",
    );
    assert_eq!(ws.run(&["fmt"]).0, 0);
    assert!(ws
        .read("a.sysml")
        .contains("part def Bar {\n        attribute mass : Real;"));
    assert_eq!(id_named(&ids_of(&ws), "Bar"), Some(before));
}

#[test]
fn fmt_without_a_sidecar_does_not_create_one() {
    let ws = Ws::new("nosidecar");
    ws.write("a.sysml", UGLY);
    ws.run(&["fmt"]);
    assert!(!Path::new(&ws.0.join(".sysml/ids.json")).exists());
}

#[test]
fn drift_is_a_hint_that_never_fails_check() {
    let ws = Ws::new("drift");
    ws.write("a.sysml", UGLY);
    let (code, v) = ws.json(&["check", "--strict"]);
    assert_eq!(code, 0);
    assert_eq!(v["data"]["summary"]["warnings"], 0);
    assert_eq!(v["data"]["summary"]["hints"], 1);
    let d = &v["diagnostics"][0];
    assert_eq!(d["code"], "format-drift");
    assert_eq!(d["severity"], "hint");
    assert_eq!(d["range"]["start"]["line"], 0);
    ws.run(&["fmt"]);
    let (_, v) = ws.json(&["check"]);
    assert!(v["diagnostics"].as_array().unwrap().is_empty());
}

#[test]
fn drift_level_comes_from_sysml_toml() {
    for (level, strict_exit, plain_exit, shown) in [
        ("warn", 1, 0, true),
        ("error", 1, 1, true),
        ("off", 0, 0, false),
    ] {
        let ws = Ws::new(&format!("lvl-{level}"));
        ws.write(
            "sysml.toml",
            &format!(
                "[project]\nname = \"p\"\nversion = \"0.1.0\"\n\n[format]\ncheck = \"{level}\"\n"
            ),
        );
        ws.write("a.sysml", UGLY);
        assert_eq!(ws.run(&["check", "--strict"]).0, strict_exit, "{level}");
        let (code, v) = ws.json(&["check"]);
        assert_eq!(code, plain_exit, "{level}");
        assert_eq!(
            !v["diagnostics"].as_array().unwrap().is_empty(),
            shown,
            "{level}"
        );
    }
}

const TOML: &str = "[project]\nname = \"p\"\nversion = \"0.1.0\"\n";

#[cfg(unix)]
#[test]
fn permissions_and_links_are_kept_and_read_only_files_are_skipped() {
    use std::os::unix::fs::{symlink, PermissionsExt};
    let ws = Ws::new("meta");
    let mode = |n: &str| {
        std::fs::metadata(ws.0.join(n))
            .unwrap()
            .permissions()
            .mode()
            & 0o777
    };
    let chmod = |n: &str, m: u32| {
        std::fs::set_permissions(ws.0.join(n), std::fs::Permissions::from_mode(m)).unwrap()
    };
    ws.write("m.sysml", UGLY);
    chmod("m.sysml", 0o640);
    ws.write("ro.sysml", UGLY);
    chmod("ro.sysml", 0o444);
    ws.write("real/text.txt", UGLY);
    symlink("real/text.txt", ws.0.join("link.sysml")).unwrap();
    let out = Ws::new("meta-out");
    out.write("o.sysml", UGLY);
    symlink(out.0.join("o.sysml"), ws.0.join("outside.sysml")).unwrap();
    let (code, v) = ws.json(&["fmt"]);
    assert_eq!(code, 1);
    assert_eq!(
        v["data"]["changed"],
        serde_json::json!(["link.sysml", "m.sysml"])
    );
    assert_eq!(v["data"]["skipped"][0]["file"], "ro.sysml");
    assert_eq!(ws.read("ro.sysml"), UGLY);
    assert_eq!((mode("m.sysml"), mode("ro.sysml")), (0o640, 0o444));
    assert!(std::fs::symlink_metadata(ws.0.join("link.sysml"))
        .unwrap()
        .is_symlink());
    assert_eq!(ws.read("real/text.txt"), NICE);
    assert_eq!(out.read("o.sysml"), UGLY);
    let left = std::fs::read_dir(&ws.0)
        .unwrap()
        .flatten()
        .filter(|e| e.file_name().to_string_lossy().ends_with(".tmp"))
        .count();
    assert_eq!(left, 0);
}

#[test]
fn line_endings_byte_order_mark_and_kerml() {
    let ws = Ws::new("bytes");
    ws.write(
        "a.sysml",
        &format!("\u{feff}{}", UGLY.replace('\n', "\r\n")),
    );
    ws.write("k.kerml", "package K{class A;}\n");
    assert_eq!(ws.run(&["fmt"]).0, 0);
    assert_eq!(
        ws.read("a.sysml"),
        format!("\u{feff}{}", NICE.replace('\n', "\r\n"))
    );
    assert_eq!(ws.read("k.kerml"), "package K {\n    class A;\n}\n");
}

#[test]
fn a_file_that_is_not_text_does_not_stop_the_others() {
    let ws = Ws::new("binary");
    std::fs::write(ws.0.join("a.sysml"), [0xff, 0xfe, 0x00]).unwrap();
    ws.write("b.sysml", UGLY);
    let (code, v) = ws.json(&["fmt"]);
    assert_eq!(code, 1);
    assert_eq!(v["data"]["skipped"][0]["file"], "a.sysml");
    assert_eq!(ws.read("b.sysml"), NICE);
}

#[test]
fn a_path_that_is_not_the_projects_own_is_refused_and_nothing_is_written() {
    let ws = Ws::new("own");
    ws.write(
        "sysml.toml",
        &format!("{TOML}\n[scope]\ninclude = [\"**/*\"]\nexclude = [\"gen\"]\n"),
    );
    ws.write("a.sysml", UGLY);
    ws.write("notes.md", "x\n");
    ws.write("gen/g.sysml", UGLY);
    ws.write("lib/sysml.toml", TOML);
    ws.write("lib/l.sysml", UGLY);
    let out = Ws::new("own-out");
    out.write("o.sysml", UGLY);
    let outside = out.0.join("o.sysml");
    for p in [
        "gen/g.sysml",
        "lib/l.sysml",
        "notes.md",
        outside.to_str().unwrap(),
        out.0.to_str().unwrap(),
    ] {
        let (code, _, err) = ws.run(&["fmt", "a.sysml", p]);
        assert_ne!(code, 0, "{p}");
        assert!(err.contains("not one of the own files"), "{p}: {err}");
    }
    assert_eq!(ws.read("a.sysml"), UGLY);
    // `check` reports drift for exactly the files `fmt` writes.
    let (_, v) = ws.json(&["check"]);
    assert_eq!(v["data"]["summary"]["hints"], 1);
    let (_, v) = ws.json(&["fmt"]);
    assert_eq!(v["data"]["changed"], serde_json::json!(["a.sysml"]));
    assert_eq!(v["data"]["checked"], 1);
    assert_eq!(ws.read("lib/l.sysml"), UGLY);
    assert_eq!(out.read("o.sysml"), UGLY);
}

#[test]
fn a_manifest_that_does_not_parse_stops_fmt() {
    let ws = Ws::new("badtoml");
    ws.write("sysml.toml", "[scope\n");
    ws.write("a.sysml", UGLY);
    let (code, _, err) = ws.run(&["fmt"]);
    assert_ne!(code, 0);
    assert!(err.contains("sysml.toml"), "{err}");
    assert_eq!(ws.read("a.sysml"), UGLY);
}

#[test]
fn an_element_moved_by_hand_to_a_file_that_is_formatted_keeps_its_id() {
    let ws = Ws::new("moved");
    ws.write(
        "a.sysml",
        "package A {\n    part def Keep;\n    part def Moved {\n        attribute mass : Real;\n    }\n}\n",
    );
    ws.write("b.sysml", "package B {\n    part def Other;\n}\n");
    ws.write("bad.sysml", "package C {\n    part def Broken;\n}\n");
    ws.run(&["check"]);
    let ids = ids_of(&ws);
    let moved = id_named(&ids, "Moved").unwrap();
    let broken = id_named(&ids, "Broken").unwrap();
    // `a` stays formatted; only `b` is written. `bad` cannot be read and keeps its entries.
    ws.write("a.sysml", "package A {\n    part def Keep;\n}\n");
    ws.write(
        "b.sysml",
        "package B {\n    part def Other{}\n    part def Moved {\n        attribute mass : Real;\n    }\n}\n",
    );
    ws.write("bad.sysml", "package C {\n    part def Broken;\n");
    let (code, v) = ws.json(&["fmt"]);
    assert_eq!(code, 1);
    assert_eq!(v["data"]["changed"], serde_json::json!(["b.sysml"]));
    let ids = ids_of(&ws);
    assert_eq!(id_named(&ids, "Moved"), Some(moved));
    assert_eq!(id_named(&ids, "Broken"), Some(broken));
}

#[test]
fn the_command_a_drift_hint_names_works_from_the_folder_it_was_printed_in() {
    let ws = Ws::new("hintcmd");
    ws.write("proj/sysml.toml", TOML);
    ws.write("proj/sub/a.sysml", UGLY);
    for (cwd, args) in [
        ("", vec!["check", "--project", "proj"]),
        ("proj", vec!["check"]),
        ("proj/sub", vec!["check"]),
    ] {
        ws.write("proj/sub/a.sysml", UGLY);
        let dir = ws.0.join(cwd);
        let o = sysml().current_dir(&dir).args(&args).output().unwrap();
        let out = String::from_utf8(o.stdout).unwrap();
        assert!(out.contains("check = \"off\""), "{out}");
        let line = out.lines().find(|l| l.contains("format-drift")).unwrap();
        let cmd = line
            .split("hint: run `sysml ")
            .nth(1)
            .and_then(|r| r.split('`').next())
            .unwrap();
        let o = sysml()
            .current_dir(&dir)
            .args(cmd.split_whitespace())
            .output()
            .unwrap();
        assert_eq!(o.status.code(), Some(0), "{cmd}");
        assert_eq!(ws.read("proj/sub/a.sysml"), NICE, "{cmd}");
    }
}
