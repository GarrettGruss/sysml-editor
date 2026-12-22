//! Two project folders in one window (#996): the name of a dependency's file in a diagram, and Problems.

use lsp_server::{Connection, Message, Notification, Request};
use serde_json::{json, Value};
use std::time::Duration;

struct Client {
    conn: Connection,
    handle: Option<std::thread::JoinHandle<()>>,
    next: i32,
}

impl Client {
    fn start(roots: &[&std::path::Path]) -> Client {
        let (server, conn) = Connection::memory();
        let handle = std::thread::spawn(move || {
            sysml_ls::run(&server).unwrap();
        });
        let mut c = Client {
            conn,
            handle: Some(handle),
            next: 1,
        };
        let folders: Vec<Value> = roots
            .iter()
            .map(|r| json!({"uri": format!("file://{}", r.display()), "name": r.file_name().unwrap().to_string_lossy()}))
            .collect();
        c.request(
            "initialize",
            json!({"capabilities": {}, "workspaceFolders": folders, "initializationOptions": {"projects": true}}),
        );
        c.notify("initialized", json!({}));
        c
    }

    fn request(&mut self, method: &str, params: Value) -> Value {
        let id = self.next;
        self.next += 1;
        self.conn
            .sender
            .send(Message::Request(Request::new(
                id.into(),
                method.into(),
                params,
            )))
            .unwrap();
        loop {
            if let Message::Response(r) = self
                .conn
                .receiver
                .recv_timeout(Duration::from_secs(20))
                .unwrap()
            {
                if r.id == id.into() {
                    return r.response_result.unwrap_or(Value::Null);
                }
            }
        }
    }

    fn notify(&self, method: &str, params: Value) {
        self.conn
            .sender
            .send(Message::Notification(Notification::new(
                method.into(),
                params,
            )))
            .unwrap();
    }

    /// The diagnostics published for the file `name`, waiting for one that has `code`.
    fn diagnostics_with(&self, name: &str, code: &str) -> Option<Value> {
        let end = std::time::Instant::now() + Duration::from_secs(20);
        while std::time::Instant::now() < end {
            if let Ok(Message::Notification(n)) =
                self.conn.receiver.recv_timeout(Duration::from_millis(500))
            {
                if n.method == "textDocument/publishDiagnostics"
                    && n.params["uri"].as_str().is_some_and(|u| u.ends_with(name))
                {
                    if let Some(d) = n.params["diagnostics"]
                        .as_array()
                        .and_then(|a| a.iter().find(|d| d["code"] == code))
                    {
                        return Some(d.clone());
                    }
                }
            }
        }
        None
    }

    fn stop(mut self) {
        self.request("shutdown", Value::Null);
        self.notify("exit", Value::Null);
        self.handle.take().unwrap().join().unwrap();
    }
}

fn tmp(name: &str) -> std::path::PathBuf {
    let d = std::env::temp_dir().join(format!("sysml-ls-{name}-{}", std::process::id()));
    let _ = std::fs::remove_dir_all(&d);
    std::fs::create_dir_all(&d).unwrap();
    d
}

fn project(
    dir: &std::path::Path,
    name: &str,
    deps: &str,
    file: &str,
    text: &str,
) -> std::path::PathBuf {
    let root = dir.join(name);
    std::fs::create_dir_all(&root).unwrap();
    std::fs::write(
        root.join("sysml.toml"),
        format!("[project]\nname = \"{name}\"\nversion = \"0.1.0\"\n{deps}"),
    )
    .unwrap();
    std::fs::write(root.join(file), text).unwrap();
    root
}

const DEPENDS: &str = "[dependencies]\nlib = { path = \"../lib\" }\n";

#[test]
fn a_dependency_element_in_a_diagram_is_named_by_its_project_not_by_a_path_of_this_machine() {
    let dir = tmp("tf-sources");
    let lib = project(
        &dir,
        "lib",
        "",
        "core.sysml",
        "package Lib { part def Gear; }\n",
    );
    let app = project(
        &dir,
        "app",
        DEPENDS,
        "core.sysml",
        "package App { part def Car; }\n",
    );
    let old = lib.join("core.sysml");
    std::fs::write(
        app.join("d.sysmld"),
        format!(
            r#"{{"version":1,"kind":"general","root":"App::Car","sources":["","{}","core.sysml"],"nodes":[{{"id":"n1","ref":"App::Car"}}],"edges":[]}}"#,
            old.display()
        ),
    )
    .unwrap();
    let mut c = Client::start(&[&lib, &app]);
    let r = c.request(
        "sysml/tool",
        json!({"name": "sysml_add_to_diagram", "trusted": true, "apply": false,
               "arguments": {"path": "d.sysmld", "elements": ["Lib::Gear"], "project": app.to_string_lossy(), "full": true}}),
    );
    assert_eq!(r["isError"], false, "{r}");
    let text = r["plan"]["diagramUpdates"][0]["text"]
        .as_str()
        .unwrap_or_default()
        .to_string();
    assert!(text.contains("\"lib/core.sysml\""), "{text}");
    assert!(!text.contains(&*old.to_string_lossy()), "{text}");
    assert!(
        !text.contains("\"\""),
        "the empty entry of an old file is replaced: {text}"
    );
    c.stop();
}

#[test]
fn a_package_that_shadows_a_dependency_package_is_a_problem_of_its_file() {
    let dir = tmp("tf-shadow");
    let lib = project(
        &dir,
        "lib",
        "",
        "core.sysml",
        "package Core { part def Frame; }\n",
    );
    let app = project(
        &dir,
        "app",
        DEPENDS,
        "core.sysml",
        "package Core { part def Frame; }\n",
    );
    let c = Client::start(&[&lib, &app]);
    let d = c.diagnostics_with("app/core.sysml", "dependency-shadowed");
    assert!(d.is_some(), "no dependency-shadowed problem");
    assert_eq!(d.unwrap()["severity"], 2);
    c.stop();
}

#[test]
fn a_dependency_is_named_by_its_manifest_whatever_its_folder_is_called_open_or_not() {
    for open in [true, false] {
        let dir = tmp(if open { "tf-name-open" } else { "tf-name-shut" });
        let lib = project(
            &dir,
            "lib",
            "",
            "core.sysml",
            "package Lib { part def Gear; }\n",
        );
        let lib_there = dir.join("lib-checkout");
        std::fs::rename(&lib, &lib_there).unwrap();
        let app = project(
            &dir,
            "app",
            "[dependencies]\nlib = { path = \"../lib-checkout\" }\n",
            "core.sysml",
            "package App { part def Car; }\n",
        );
        std::fs::write(
            app.join("d.sysmld"),
            r#"{"version":1,"kind":"general","root":"App::Car","sources":["core.sysml"],"nodes":[{"id":"n1","ref":"App::Car"}],"edges":[]}"#,
        )
        .unwrap();
        let roots: &[&std::path::Path] = if open { &[&app, &lib_there] } else { &[&app] };
        let mut c = Client::start(roots);
        let r = c.request(
            "sysml/tool",
            json!({"name": "sysml_add_to_diagram", "trusted": true, "apply": false,
                   "arguments": {"path": "d.sysmld", "elements": ["Lib::Gear"], "project": app.to_string_lossy()}}),
        );
        let text = r["plan"]["diagramUpdates"][0]["text"]
            .as_str()
            .unwrap_or_default()
            .to_string();
        assert!(text.contains("\"lib/core.sysml\""), "open {open}: {r}");
        c.stop();
    }
}
