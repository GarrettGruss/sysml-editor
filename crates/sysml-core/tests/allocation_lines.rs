//! `@Allocation` records are drawn as derived `allocation` lines (#731).

use serde_json::{json, Value};
use sysml_core::edit::{LoadedDiagram, Project, SourceFile};
use sysml_core::tools::{call, ToolContext};

const BASE: &str = "package L { part def Fn; part def Fm; }\npackage Ph {\n  part m1 { @CodeRef { path = \"src/a/x.rs\"; } }\n  part m2 { @CodeRef { path = \"src/a/y.rs\"; } }\n  part m3 { @CodeRef { path = \"lib/z.rs\"; } }\n}\n";

fn files(text: &str) -> Vec<SourceFile> {
    vec![SourceFile {
        uri: "file:///ws/m.sysml".into(),
        file: "m.sysml".into(),
        text: text.into(),
    }]
}

fn id(p: &Project, qn: &str) -> String {
    let e = p.ws.with_qualified_name(qn)[0];
    p.id_of(e).unwrap().to_string()
}

/// Builds the allocation text, given a function from element name to its `e_` ID.
type Allocs = dyn Fn(&dyn Fn(&str) -> String) -> String;

/// Edges listed by `sysml_read_diagram` for `nodes` (qualified names) with `allocs` appended to the model.
fn derived(allocs: &Allocs, nodes: &[&str]) -> Vec<Value> {
    let p1 = Project::new(&files(BASE), &Default::default());
    let text = format!("{BASE}package A {{\n{}\n}}\n", allocs(&|qn| id(&p1, qn)));
    let nodes_json: Vec<Value> = nodes
        .iter()
        .enumerate()
        .map(|(i, q)| json!({"id": format!("n{i}"), "ref": q}))
        .collect();
    let diagram = json!({"version":1,"kind":"general","root":"L","sources":["m.sysml"],"nodes":nodes_json,"edges":[]}).to_string();
    let p = Project::new(&files(&text), p1.sidecar()).with_diagrams(vec![LoadedDiagram::new(
        "file:///ws/a.sysmld".to_string(),
        &diagram,
    )]);
    let ctx = ToolContext {
        project: &p,
        trusted: true,
    };
    let out = call(&ctx, "sysml_read_diagram", &json!({"path": "a.sysmld"}));
    assert!(!out.result.is_error, "{}", out.result.text);
    let v: Value = serde_json::from_str(&out.result.text).unwrap();
    v["edges"]
        .as_array()
        .cloned()
        .unwrap_or_default()
        .into_iter()
        .filter(|e| e["relationship"] == "allocation")
        .collect()
}

fn rec(src: &str, tail: &str) -> String {
    format!("  allocation a1 {{ @Allocation {{ source = \"{src}\"; {tail} }} }}\n")
}

#[test]
fn single_target_draws_one_line() {
    let e = derived(
        &|i| rec(&i("L::Fn"), &format!("target = \"{}\";", i("Ph::m1"))),
        &["L::Fn", "Ph::m1"],
    );
    assert_eq!(e.len(), 1, "{e:?}");
    assert_eq!(
        (e[0]["source"].as_str(), e[0]["target"].as_str()),
        (Some("n0"), Some("n1"))
    );
}

#[test]
fn several_targets_draw_a_line_each() {
    let e = derived(
        &|i| {
            format!(
                "{}  allocation a2 {{ @Allocation {{ source = \"{}\"; target = \"{}\"; }} }}\n",
                rec(&i("L::Fn"), &format!("target = \"{}\";", i("Ph::m1"))),
                i("L::Fn"),
                i("Ph::m2")
            )
        },
        &["L::Fn", "Ph::m1", "Ph::m2"],
    );
    assert_eq!(e.len(), 2, "{e:?}");
}

#[test]
fn glob_draws_a_line_to_each_matching_part_drawn() {
    let e = derived(
        &|i| rec(&i("L::Fn"), "targetGlob = \"src/**\";"),
        &["L::Fn", "Ph::m1", "Ph::m2", "Ph::m3"],
    );
    let mut t: Vec<&str> = e.iter().map(|x| x["target"].as_str().unwrap()).collect();
    t.sort();
    assert_eq!(t, ["n1", "n2"], "{e:?}");
}

#[test]
fn glob_with_braces_and_exclusions_draws_a_line_to_each_match() {
    let e = derived(
        &|i| {
            rec(
                &i("L::Fn"),
                "targetGlob = \"src/a/{x,y}.rs;lib/{z}.rs;!src/a/y.rs\";",
            )
        },
        &["L::Fn", "Ph::m1", "Ph::m2", "Ph::m3"],
    );
    let mut t: Vec<&str> = e.iter().map(|x| x["target"].as_str().unwrap()).collect();
    t.sort();
    assert_eq!(t, ["n1", "n3"], "{e:?}");
}

#[test]
fn only_one_end_drawn_gives_no_line() {
    let e = derived(
        &|i| rec(&i("L::Fn"), &format!("target = \"{}\";", i("Ph::m1"))),
        &["L::Fn"],
    );
    assert!(e.is_empty(), "{e:?}");
    let g = derived(
        &|i| rec(&i("L::Fn"), "targetGlob = \"src/**\";"),
        &["L::Fn", "Ph::m3"],
    );
    assert!(g.is_empty(), "{g:?}");
}
