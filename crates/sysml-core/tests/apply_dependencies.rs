//! `apply::run_ops` (LSP `sysml/applyOps`, `sysml apply`) never edits a dependency project's file.
use serde_json::{json, Value};
use sysml_core::apply::{run_ops, Op};
use sysml_core::edit::SourceFile;
use sysml_core::ids::Sidecar;

fn file(uri: &str, file: &str, text: &str) -> SourceFile {
    SourceFile {
        uri: uri.into(),
        file: file.into(),
        text: text.into(),
    }
}

#[test]
fn an_op_that_would_edit_a_dependency_file_is_refused() {
    let own = vec![file(
        "file:///w/a.sysml",
        "a.sysml",
        "package P { part def A; }\n",
    )];
    let deps = vec![file(
        "file:///lib/l.sysml",
        "lib/l.sysml",
        "package L { part def T; }\n",
    )];
    // The first op succeeds; the second would edit the dependency, so the whole list fails.
    let ops = [
        Op {
            tool: "sysml_rename_element".into(),
            args: json!({"element": "P::A", "newName": "B"}),
        },
        Op {
            tool: "sysml_rename_element".into(),
            args: json!({"element": "L::T", "newName": "U"}),
        },
    ];
    let r = run_ops(
        "file:///w/",
        own,
        deps,
        vec![],
        &Sidecar::default(),
        &ops,
        true,
    );
    let f = match r {
        Ok(a) => panic!("not refused: {:?}", a.files),
        Err(f) => f,
    };
    assert_eq!(f.index, 2);
    assert_eq!(f.tool, "sysml_rename_element");
}

#[test]
fn ops_on_own_files_still_resolve_names_in_dependencies() {
    let own = vec![file(
        "file:///w/a.sysml",
        "a.sysml",
        "package P { part def A; }\n",
    )];
    let deps = vec![file(
        "file:///lib/l.sysml",
        "lib/l.sysml",
        "package L { part def T; }\n",
    )];
    let ops = [Op {
        tool: "sysml_create_element".into(),
        args: json!({"owner": "P", "kind": "part", "name": "t", "type": "L::T"}),
    }];
    let a = run_ops(
        "file:///w/",
        own,
        deps,
        vec![],
        &Sidecar::default(),
        &ops,
        true,
    )
    .unwrap_or_else(|f| panic!("{}", f.error));
    assert!(
        a.files.iter().all(|(u, _)| u == "file:///w/a.sysml"),
        "{:?}",
        a.files
    );
}

/// #767: a qualified name with an unquoted keyword segment resolves like the quoted form.
#[test]
fn diagram_tools_accept_an_unquoted_keyword_segment() {
    let own = || {
        vec![file(
            "file:///w/a.sysml",
            "a.sysml",
            "package P { part def S { part 'interaction'; } part def Q; }\n",
        )]
    };
    let diagram = |ops: &[Op]| {
        let a = run_ops(
            "file:///w/",
            own(),
            vec![],
            vec![],
            &Sidecar::default(),
            ops,
            true,
        )
        .unwrap_or_else(|f| panic!("op {}: {}", f.index, f.error));
        a.files
            .iter()
            .find(|(u, _)| u.ends_with("d.sysmld"))
            .map(|f| f.1.clone())
            .unwrap_or_else(|| panic!("{:?}", a.files))
    };
    let create = |els: Value| Op {
        tool: "sysml_create_diagram".into(),
        args: json!({"root": "P::S", "kind": "general", "path": "d.sysmld", "elements": els}),
    };
    let d = diagram(&[create(json!(["P::S::interaction"]))]);
    assert!(d.contains("\"P::S::'interaction'\""), "{d}");
    let d = diagram(&[
        create(json!([])),
        Op {
            tool: "sysml_add_to_diagram".into(),
            args: json!({"path": "d.sysmld", "elements": ["P::S::interaction"]}),
        },
    ]);
    assert!(d.contains("\"P::S::'interaction'\""), "{d}");
    // An already quoted name is kept as it is.
    let d = diagram(&[create(json!(["P::S::'interaction'"]))]);
    assert!(d.contains("\"P::S::'interaction'\""), "{d}");
}
