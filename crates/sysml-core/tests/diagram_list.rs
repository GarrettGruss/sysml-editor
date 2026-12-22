//! The diagram list (`diagrams.toml`, D218): resolve, check, init and the file steps of build.

use serde_json::{json, Value};
use sysml_core::diagram_list::{DiagramList, Done};
use sysml_core::edit::{LoadedDiagram, Plan, Project, SourceFile};
use sysml_core::ids::Sidecar;
use sysml_core::tools::{list_build, list_check, list_init, ToolContext};

const MODEL: &str = "package P { part def A; part def B; part def C; part def D; part def Engine; dependency from A to B; dependency from B to C; }\n";

fn project(diagrams: &[(String, String)]) -> Project {
    let files = vec![SourceFile {
        uri: "file:///w/m.sysml".into(),
        file: "m.sysml".into(),
        text: MODEL.into(),
    }];
    Project::new(&files, &Sidecar::default()).with_diagrams(
        diagrams
            .iter()
            .map(|(u, t)| LoadedDiagram::new(u.clone(), t.clone()))
            .collect(),
    )
}

fn list(entry: &str) -> DiagramList {
    DiagramList::parse(&format!(
        "[[diagram]]\npath = \"d.sysmld\"\nkind = \"general\"\nroot = \"P\"\n{entry}"
    ))
    .unwrap()
}

/// The diagram files after a plan: what the plan writes replaces what was there.
fn apply(mut files: Vec<(String, String)>, plan: &Option<Plan>) -> Vec<(String, String)> {
    for (uri, text) in plan
        .iter()
        .flat_map(|p| {
            p.new_files
                .iter()
                .map(|f| (f.uri.clone(), f.text.clone()))
                .chain(
                    p.diagram_updates
                        .iter()
                        .map(|d| (d.uri.clone(), d.text.clone())),
                )
        })
        .collect::<Vec<_>>()
    {
        files.retain(|(u, _)| *u != uri);
        files.push((uri, text));
    }
    files
}

/// A saved layout as the editor writes it: every node placed side by side, no routes.
fn place(files: &mut [(String, String)]) {
    for (_, text) in files.iter_mut() {
        let mut v: Value = serde_json::from_str(text).unwrap();
        for (i, n) in v["nodes"].as_array_mut().unwrap().iter_mut().enumerate() {
            if n.get("x").is_none() {
                n["x"] = json!(i as i64 * 200);
                n["y"] = json!(0);
                n["w"] = json!(100);
                n["h"] = json!(60);
            }
        }
        *text = serde_json::to_string_pretty(&v).unwrap();
    }
}

fn refs(files: &[(String, String)]) -> Vec<String> {
    let v: Value = serde_json::from_str(&files[0].1).unwrap();
    v["nodes"]
        .as_array()
        .unwrap()
        .iter()
        .filter_map(|n| n["ref"].as_str().map(str::to_string))
        .collect()
}

#[test]
fn first_build_creates_the_file_and_asks_for_a_layout() {
    let p = project(&[]);
    let ctx = ToolContext {
        project: &p,
        trusted: true,
    };
    let l = list("elements = [\"P::A\", \"P::B\"]\n");
    let run = list_build(&ctx, &l, &[], false);
    let plan = run.plan.as_ref().expect("a plan");
    assert_eq!(plan.new_files.len(), 1);
    assert!(plan.new_files[0].create_only);
    assert_eq!(run.reports[0].done, Done::Created);
    assert_eq!(run.needs_layout, 1);
    assert!(run.reports[0]
        .problems
        .iter()
        .any(|(c, _)| c == "no-layout"));
    let files = apply(vec![], &run.plan);
    assert_eq!(refs(&files), ["P", "P::A", "P::B"]);
}

#[test]
fn an_unchanged_diagram_is_left_alone_and_a_laid_out_one_meets_the_bar() {
    let l = list("elements = [\"P::A\", \"P::B\"]\n");
    let p = project(&[]);
    let mut files = apply(
        vec![],
        &list_build(
            &ToolContext {
                project: &p,
                trusted: true,
            },
            &l,
            &[],
            false,
        )
        .plan,
    );
    // Not laid out yet: a second build writes nothing but still asks for a layout.
    let p = project(&files);
    let again = list_build(
        &ToolContext {
            project: &p,
            trusted: true,
        },
        &l,
        &[],
        false,
    );
    assert!(again.plan.is_none(), "unchanged file is not rewritten");
    assert_eq!(again.reports[0].done, Done::Unchanged);
    assert_eq!(again.needs_layout, 1);
    place(&mut files);
    let p = project(&files);
    let ctx = ToolContext {
        project: &p,
        trusted: true,
    };
    let done = list_build(&ctx, &l, &[], false);
    assert!(done.plan.is_none());
    assert_eq!(done.needs_layout, 0);
    assert!(done.reports[0].ok(), "{}", done.reports[0].line());
    assert!(list_check(&ctx, &l, &[])[0].ok());
    // --force asks for the layout of a diagram that meets the bar.
    assert_eq!(list_build(&ctx, &l, &[], true).needs_layout, 1);
}

#[test]
fn a_changed_list_adds_and_removes_nodes_and_keeps_the_places() {
    let mut files = apply(
        vec![],
        &list_build(
            &ToolContext {
                project: &project(&[]),
                trusted: true,
            },
            &list("elements = [\"P::A\", \"P::B\", \"P::C\"]\n"),
            &[],
            false,
        )
        .plan,
    );
    place(&mut files);
    let before: Value = serde_json::from_str(&files[0].1).unwrap();
    let l = list("elements = [\"P::A\", \"P::B\", \"P::D\"]\n");
    let p = project(&files);
    let ctx = ToolContext {
        project: &p,
        trusted: true,
    };
    let stale = list_check(&ctx, &l, &[]);
    let codes: Vec<&str> = stale[0].problems.iter().map(|(c, _)| c.as_str()).collect();
    assert!(
        codes.contains(&"missing-node") && codes.contains(&"surplus-node"),
        "{codes:?}"
    );
    assert!(stale[0].line().contains("P::D") && stale[0].line().contains("P::C"));
    let run = list_build(&ctx, &l, &[], false);
    assert_eq!(run.reports[0].done, Done::Updated);
    assert_eq!(run.needs_layout, 1, "the new node has no place");
    let files = apply(files, &run.plan);
    assert_eq!(refs(&files), ["P", "P::A", "P::B", "P::D"]);
    let after: Value = serde_json::from_str(&files[0].1).unwrap();
    let place_of = |v: &Value, q: &str| {
        v["nodes"]
            .as_array()
            .unwrap()
            .iter()
            .find(|n| n["ref"] == q)
            .map(|n| (n["x"].clone(), n["w"].clone()))
            .unwrap()
    };
    assert_eq!(place_of(&before, "P::A"), place_of(&after, "P::A"));
    assert_eq!(place_of(&before, "P::B"), place_of(&after, "P::B"));
    assert!(after["nodes"]
        .as_array()
        .unwrap()
        .iter()
        .find(|n| n["ref"] == "P::D")
        .unwrap()
        .get("x")
        .is_none());
}

#[test]
fn patterns_and_excludes_pick_the_elements() {
    let p = project(&[]);
    let ctx = ToolContext {
        project: &p,
        trusted: true,
    };
    let l = list("elements = [\"P::*\"]\nexclude = [\"P::Engine\", \"P::D\"]\n");
    let files = apply(vec![], &list_build(&ctx, &l, &[], false).plan);
    assert_eq!(refs(&files), ["P", "P::A", "P::B", "P::C"]);
    let l = list("exclude = [\"P::Engine\"]\n");
    let files = apply(vec![], &list_build(&ctx, &l, &[], false).plan);
    assert!(!refs(&files).contains(&"P::Engine".to_string()));
    assert!(refs(&files).contains(&"P::D".to_string()));
}

#[test]
fn only_the_listed_kinds_of_line_are_drawn() {
    let p = project(&[]);
    let ctx = ToolContext {
        project: &p,
        trusted: true,
    };
    let all = apply(
        vec![],
        &list_build(
            &ctx,
            &list("elements = [\"P::A\", \"P::B\", \"P::C\"]\n"),
            &[],
            false,
        )
        .plan,
    );
    let n_all = serde_json::from_str::<Value>(&all[0].1).unwrap()["edges"]
        .as_array()
        .unwrap()
        .len();
    assert!(n_all >= 2, "the dependencies are lines");
    let none = apply(
        vec![],
        &list_build(
            &ctx,
            &list("elements = [\"P::A\", \"P::B\", \"P::C\"]\nlines = [\"allocation\"]\n"),
            &[],
            false,
        )
        .plan,
    );
    assert!(serde_json::from_str::<Value>(&none[0].1).unwrap()["edges"]
        .as_array()
        .unwrap()
        .is_empty());
    // The check holds a file with the dependencies to the list that wants none.
    let p = project(&all);
    let ctx = ToolContext {
        project: &p,
        trusted: true,
    };
    let r = list_check(
        &ctx,
        &list("elements = [\"P::A\", \"P::B\", \"P::C\"]\nlines = [\"allocation\"]\n"),
        &[],
    );
    assert!(r[0].problems.iter().any(|(c, _)| c == "surplus-line"));
    let run = list_build(
        &ctx,
        &list("elements = [\"P::A\", \"P::B\", \"P::C\"]\nlines = [\"allocation\"]\n"),
        &[],
        false,
    );
    let fixed = apply(all, &run.plan);
    assert!(serde_json::from_str::<Value>(&fixed[0].1).unwrap()["edges"]
        .as_array()
        .unwrap()
        .is_empty());
}

#[test]
fn an_unknown_name_is_reported_with_the_closest_names() {
    let p = project(&[]);
    let ctx = ToolContext {
        project: &p,
        trusted: true,
    };
    let l = list("elements = [\"P::Egine\", \"P::Nothing*\"]\n");
    let run = list_build(&ctx, &l, &[], false);
    assert!(run.plan.is_none());
    let r = &run.reports[0];
    assert!(!r.ok());
    let text = r.line();
    assert!(
        text.contains("\"P::Egine\" does not exist; did you mean P::Engine"),
        "{text}"
    );
    assert!(
        text.contains("pattern \"P::Nothing*\" matches nothing"),
        "{text}"
    );
    let c = list_check(&ctx, &l, &[]);
    assert!(c[0].line().contains("unknown-name"));
}

#[test]
fn check_reports_a_missing_file_and_bar_problems_of_a_saved_file() {
    let l = list("elements = [\"P::A\", \"P::B\"]\n");
    let p = project(&[]);
    let r = list_check(
        &ToolContext {
            project: &p,
            trusted: true,
        },
        &l,
        &[],
    );
    assert_eq!(r[0].problems[0].0, "missing-file");
    let mut files = apply(
        vec![],
        &list_build(
            &ToolContext {
                project: &p,
                trusted: true,
            },
            &l,
            &[],
            false,
        )
        .plan,
    );
    place(&mut files);
    // Two nodes on one place overlap.
    let mut v: Value = serde_json::from_str(&files[0].1).unwrap();
    v["nodes"][2]["x"] = v["nodes"][1]["x"].clone();
    files[0].1 = serde_json::to_string_pretty(&v).unwrap();
    let p = project(&files);
    let r = list_check(
        &ToolContext {
            project: &p,
            trusted: true,
        },
        &l,
        &[],
    );
    assert!(
        r[0].problems.iter().any(|(c, _)| c == "node-overlap"),
        "{}",
        r[0].line()
    );
}

#[test]
fn init_lists_the_existing_diagrams_and_check_accepts_them() {
    let l = list("elements = [\"P::A\", \"P::B\", \"P::C\"]\n");
    let mut files = apply(
        vec![],
        &list_build(
            &ToolContext {
                project: &project(&[]),
                trusted: true,
            },
            &l,
            &[],
            false,
        )
        .plan,
    );
    place(&mut files);
    let p = project(&files);
    let ctx = ToolContext {
        project: &p,
        trusted: true,
    };
    let made = list_init(&ctx, None).unwrap();
    assert_eq!(made.entries.len(), 1);
    assert_eq!(made.entries[0].root, "P");
    assert_eq!(made.entries[0].elements, ["P::A", "P::B", "P::C"]);
    assert!(list_check(&ctx, &made, &[])[0].ok());
    assert!(list_init(&ctx, Some("nowhere")).is_err());
}
