//! `contained`: plans are never written outside the workspace roots.
use std::path::PathBuf;

fn dir(tag: &str) -> PathBuf {
    let d = std::env::temp_dir().join(format!("sysml-contained-{}-{tag}", std::process::id()));
    let _ = std::fs::remove_dir_all(&d);
    std::fs::create_dir_all(d.join("ws/sub")).unwrap();
    std::fs::create_dir_all(d.join("outside")).unwrap();
    d
}

#[test]
fn inside_outside_dotdot_absolute_and_symlinks() {
    let d = dir("a");
    let roots = [d.join("ws")];
    assert!(sysml_ls::contained(&d.join("ws/a.sysml"), &roots));
    assert!(sysml_ls::contained(&d.join("ws/sub/new/b.sysml"), &roots));
    assert!(!sysml_ls::contained(
        &d.join("ws/../outside/x.sysml"),
        &roots
    ));
    assert!(!sysml_ls::contained(
        &d.join("ws/sub/../../outside/x.sysml"),
        &roots
    ));
    assert!(!sysml_ls::contained(
        &d.join("ws/new/../../outside/x.sysml"),
        &roots
    ));
    assert!(!sysml_ls::contained(
        std::path::Path::new("/etc/passwd"),
        &roots
    ));
    assert!(!sysml_ls::contained(&d.join("outside/x.sysml"), &roots));
    #[cfg(unix)]
    {
        std::os::unix::fs::symlink(d.join("outside"), d.join("ws/link")).unwrap();
        assert!(!sysml_ls::contained(&d.join("ws/link/x.sysml"), &roots));
    }
    let _ = std::fs::remove_dir_all(&d);
}
