//! The diagram list (`diagrams.toml`, D218): resolve, check, init and the file steps of build.

use serde_json::{json, Value};
use sysml_core::diagram_list::{DiagramList, DiagramReport, Done};
use sysml_core::edit::{LoadedDiagram, Plan, Project, SourceFile};
use sysml_core::ids::Sidecar;
use sysml_core::tools::{list_build, list_check, list_init, BuildOptions, ListRun, ToolContext};

const MODEL: &str = "package P { part def A; part def B; part def C; part def D; part def Engine; dependency from A to B; dependency from B to C; }\n";

type Files = Vec<(String, String)>;

fn project(diagrams: &[(String, String)]) -> Project {
    project_of(MODEL, diagrams)
}

fn project_of(model: &str, diagrams: &[(String, String)]) -> Project {
    let files = vec![SourceFile {
        uri: "file:///w/m.sysml".into(),
        file: "m.sysml".into(),
        text: model.into(),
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

fn build_with(model: &str, files: &Files, l: &DiagramList, o: &BuildOptions) -> ListRun {
    let p = project_of(model, files);
    let ctx = ToolContext {
        project: &p,
        trusted: true,
    };
    list_build(&ctx, l, &[], o).unwrap()
}

fn build(files: &Files, l: &DiagramList) -> ListRun {
    build_with(MODEL, files, l, &BuildOptions::default())
}

/// The files after a build of `l` from nothing.
fn built(l: &DiagramList) -> Files {
    apply(vec![], &build(&vec![], l).plan)
}

fn check(files: &Files, l: &DiagramList) -> DiagramReport {
    let p = project(files);
    let ctx = ToolContext {
        project: &p,
        trusted: true,
    };
    list_check(&ctx, l, &[]).unwrap().remove(0)
}

fn has(list: &[(String, String)], code: &str) -> bool {
    list.iter().any(|(c, _)| c == code)
}

fn doc(files: &Files) -> Value {
    serde_json::from_str(&files[0].1).unwrap()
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

/// A route that joins the boxes of an edge whose nodes sit side by side in one row.
fn joining(nodes: &Value, e: &Value) -> Value {
    let at = |id: &Value| {
        let n = nodes
            .as_array()
            .unwrap()
            .iter()
            .find(|n| n["id"] == *id)
            .unwrap();
        (n["x"].as_i64().unwrap(), n["y"].as_i64().unwrap() + 30)
    };
    let ((sx, y), (tx, _)) = (at(&e["source"]), at(&e["target"]));
    if sx < tx {
        json!([{"x": sx + 100, "y": y}, {"x": tx, "y": y}])
    } else {
        json!([{"x": sx, "y": y}, {"x": tx + 100, "y": y}])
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

const ABC: &str = "elements = [\"P::A\", \"P::B\", \"P::C\"]\n";

#[test]
fn first_build_creates_the_file_and_asks_for_a_layout() {
    let l = list("elements = [\"P::A\", \"P::B\"]\ndirection = \"right\"\n");
    let run = build(&vec![], &l);
    let plan = run.plan.as_ref().expect("a plan");
    assert_eq!(plan.new_files.len(), 1);
    assert!(plan.new_files[0].create_only);
    assert_eq!(run.reports[0].done, Done::Created);
    assert_eq!(run.needs_layout, ["d.sysmld"]);
    assert!(has(&run.reports[0].problems, "no-layout"));
    let files = apply(vec![], &run.plan);
    assert_eq!(refs(&files), ["P::A", "P::B"], "the root is not listed");
    assert_eq!(doc(&files)["style"]["layoutDirection"], "right");
    // Listed, or without a list of elements, the root is drawn.
    assert_eq!(
        refs(&built(&list("elements = [\"P\", \"P::A\"]\n"))),
        ["P", "P::A"]
    );
    assert_eq!(refs(&built(&list("")))[0], "P");
}

#[test]
fn an_unchanged_diagram_is_left_alone_and_a_laid_out_one_meets_the_bar() {
    let l = list("elements = [\"P::A\", \"P::B\"]\n");
    let mut files = built(&l);
    // Not laid out yet: a second build writes nothing but still asks for a layout.
    let again = build(&files, &l);
    assert!(again.plan.is_none(), "unchanged file is not rewritten");
    assert_eq!(again.reports[0].done, Done::Unchanged);
    assert_eq!(again.needs_layout.len(), 1);
    place(&mut files);
    let done = build(&files, &l);
    assert!(done.plan.is_none());
    assert!(done.needs_layout.is_empty());
    assert!(done.reports[0].ok(), "{}", done.reports[0].line());
    assert!(check(&files, &l).ok());
    // --force asks for the layout of a diagram that meets the bar.
    let o = BuildOptions {
        force: true,
        ..Default::default()
    };
    assert_eq!(build_with(MODEL, &files, &l, &o).needs_layout.len(), 1);
}

/// A diagram of A, B and C as a user left it: styled, framed, one node placed by hand.
fn by_hand() -> Files {
    let mut files = built(&list(ABC));
    place(&mut files);
    let mut v = doc(&files);
    v["frame"] = json!({"title": "Mine"});
    v["banner"] = json!({"text": "DRAFT"});
    v["style"] = json!({"layoutDirection": "down", "legend": true});
    v["nodes"][0]["pinned"] = json!(true);
    v["nodes"][0]["placed"] = json!(true);
    v["nodes"][0]["style"] = json!({"fill": "pink"});
    v["future"] = json!({"kept": 1});
    files[0].1 = serde_json::to_string_pretty(&v).unwrap();
    files
}

#[test]
fn a_build_adds_what_is_missing_and_keeps_what_the_user_added() {
    let files = by_hand();
    let before = doc(&files);
    let l = list("elements = [\"P::A\", \"P::B\", \"P::D\"]\n");
    let r = check(&files, &l);
    for code in ["missing-node", "surplus-node", "surplus-line"] {
        assert!(has(&r.problems, code), "{}", r.line());
    }
    let run = build(&files, &l);
    let rep = &run.reports[0];
    assert_eq!(rep.done, Done::Updated);
    assert_eq!(run.needs_layout.len(), 1, "the new node has no place");
    assert!(has(&rep.warnings, "kept-node") && has(&rep.warnings, "kept-line"));
    assert!(rep.line().contains("P::C"), "{}", rep.line());
    let files = apply(files, &run.plan);
    assert_eq!(refs(&files), ["P::A", "P::B", "P::C", "P::D"]);
    let after = doc(&files);
    for k in ["frame", "banner", "style", "future"] {
        assert_eq!(before[k], after[k], "{k}");
    }
    for i in 0..3 {
        assert_eq!(before["nodes"][i], after["nodes"][i]);
    }
    assert!(after["nodes"][3].get("x").is_none());
    // Kept again, without a second write.
    let again = build(&files, &l);
    assert!(again.plan.is_none());
    assert!(has(&again.reports[0].warnings, "kept-node"));
    // Only an explicit request removes it.
    let o = BuildOptions {
        remove_surplus: true,
        ..Default::default()
    };
    let run = build_with(MODEL, &files, &l, &o);
    assert!(has(&run.reports[0].warnings, "removed-node"));
    assert_eq!(refs(&apply(files, &run.plan)), ["P::A", "P::B", "P::D"]);
}

#[test]
fn what_is_gone_from_the_model_is_removed_and_named() {
    let files = by_hand();
    let model = "package P { part def A; part def B; dependency from A to B; }\n";
    let l = list("elements = [\"P::A\", \"P::B\"]\n");
    let run = build_with(model, &files, &l, &BuildOptions::default());
    let rep = &run.reports[0];
    assert!(has(&rep.warnings, "removed-node") && has(&rep.warnings, "removed-line"));
    assert!(rep.line().contains("P::C"));
    assert!(rep.ok() && run.needs_layout.is_empty(), "{}", rep.line());
    assert_eq!(refs(&apply(files, &run.plan)), ["P::A", "P::B"]);
}

#[test]
fn a_blocked_diagram_is_skipped() {
    let files = by_hand();
    let why = |p: &str| (p == "d.sysmld").then(|| "unsaved changes".to_string());
    let o = BuildOptions {
        blocked: Some(&why),
        ..Default::default()
    };
    let l = list("elements = [\"P::A\", \"P::D\"]\n");
    let run = build_with(MODEL, &files, &l, &o);
    assert!(run.plan.is_none() && run.needs_layout.is_empty());
    assert_eq!(run.reports[0].done, Done::Skipped);
    assert!(!run.reports[0].ok());
    // Nothing to change: nothing to skip.
    let run = build_with(MODEL, &files, &list(ABC), &o);
    assert_eq!(run.reports[0].done, Done::Unchanged);
}

#[test]
fn a_model_with_syntax_errors_is_not_judged() {
    let files = by_hand();
    let p = project_of("package P { part def A; part def }\n", &files);
    let ctx = ToolContext {
        project: &p,
        trusted: true,
    };
    let l = list(ABC);
    let why = list_check(&ctx, &l, &[]).unwrap_err();
    assert!(why.contains("m.sysml:1:"), "the file and the line: {why}");
    assert!(list_build(&ctx, &l, &[], &BuildOptions::default()).is_err());
}

#[test]
fn a_pattern_that_matches_no_entry_and_another_diagram_in_the_file_are_errors() {
    let files = by_hand();
    let p = project(&files);
    let ctx = ToolContext {
        project: &p,
        trusted: true,
    };
    assert!(list_check(&ctx, &list(ABC), &["x/*".to_string()]).is_err());
    let l = DiagramList::parse(
        "[[diagram]]\npath = \"d.sysmld\"\nkind = \"requirements\"\nroot = \"P\"\n",
    )
    .unwrap();
    let run = build(&files, &l);
    assert!(run.plan.is_none());
    assert!(has(&run.reports[0].problems, "other-diagram"));
}

#[test]
fn patterns_and_excludes_pick_the_elements() {
    let l = list("elements = [\"P::*\"]\nexclude = [\"P::Engine\", \"P::D\"]\n");
    assert_eq!(refs(&built(&l)), ["P::A", "P::B", "P::C"]);
    let some = refs(&built(&list("exclude = [\"P::Engine\"]\n")));
    assert!(!some.contains(&"P::Engine".to_string()));
    assert!(some.contains(&"P::D".to_string()));
}

#[test]
fn only_the_listed_kinds_of_line_are_drawn() {
    let all = built(&list(ABC));
    let edges = |f: &Files| doc(f)["edges"].as_array().unwrap().len();
    assert_eq!(edges(&all), 2, "the dependencies are lines");
    let only = list(&format!("{ABC}lines = [\"allocation\"]\n"));
    assert_eq!(edges(&built(&only)), 0);
    // The check holds a file with the dependencies to the list that wants none; the build removes and names them.
    assert!(has(&check(&all, &only).problems, "surplus-line"));
    let run = build(&all, &only);
    assert!(has(&run.reports[0].warnings, "removed-line"));
    let fixed = apply(all, &run.plan);
    assert_eq!(edges(&fixed), 0);
    assert!(build(&fixed, &only).plan.is_none(), "they stay away");
}

#[test]
fn a_package_may_have_the_name_of_a_library_package() {
    let p = project_of(
        "package Ports { part def A; part def B; dependency from A to B; }\n",
        &[],
    );
    assert_eq!(p.ws.with_qualified_name("Ports").len(), 2);
    let ctx = ToolContext {
        project: &p,
        trusted: true,
    };
    let l = DiagramList::parse("[[diagram]]\npath = \"d.sysmld\"\nkind = \"general\"\nroot = \"Ports\"\nelements = [\"Ports::A\", \"Ports::B\"]\n").unwrap();
    let run = list_build(&ctx, &l, &[], &BuildOptions::default()).unwrap();
    assert_eq!(
        run.reports[0].done,
        Done::Created,
        "{:?}",
        run.reports[0].problems
    );
    assert_eq!(run.reports[0].nodes, 2);
}

#[test]
fn a_line_without_a_saved_route_is_for_the_editor_to_measure() {
    let l = list(ABC);
    let mut files = built(&l);
    place(&mut files);
    let run = build(&files, &l);
    assert!(run.plan.is_none() && run.needs_layout.is_empty());
    assert_eq!(run.unmeasured, ["d.sysmld"]);
    let mut v = doc(&files);
    let nodes = v["nodes"].clone();
    for e in v["edges"].as_array_mut().unwrap() {
        e["points"] = joining(&nodes, e);
    }
    files[0].1 = serde_json::to_string_pretty(&v).unwrap();
    assert!(build(&files, &l).unmeasured.is_empty());
    // Another direction asks for a new layout.
    let run = build(&files, &list(&format!("{ABC}direction = \"left\"\n")));
    assert_eq!(
        (run.needs_layout, run.turned),
        (vec!["d.sysmld".to_string()], vec!["d.sysmld".to_string()])
    );
}

#[test]
fn single_lines_can_be_listed_or_left_out() {
    let edges = |f: &Files| doc(f)["edges"].as_array().unwrap().len();
    let one = list(&format!("{ABC}lines = [\"dependency P::A -> P::B\"]\n"));
    let mut files = built(&one);
    assert_eq!(edges(&files), 1);
    place(&mut files);
    assert!(check(&files, &one).ok());
    let rest = list(&format!(
        "{ABC}exclude-lines = [\"dependency P::A -> P::B\"]\n"
    ));
    assert_eq!(edges(&built(&rest)), 1);
    assert!(has(&check(&files, &rest).problems, "missing-line"));
    assert!(has(&check(&files, &rest).problems, "surplus-line"));
    // A listed line that the model does not have is a problem of the build and of the check.
    let none = list(&format!("{ABC}lines = [\"dependency P::A -> P::C\"]\n"));
    let run = build(&vec![], &none);
    let p = run.reports[0]
        .problems
        .iter()
        .find(|p| p.0 == "missing-line");
    assert!(p.unwrap().1.contains("dependency P::A -> P::C"), "{p:?}");
    // `init` writes the lines that a file leaves out, and its check accepts the file.
    let p = project(&files);
    let ctx = ToolContext {
        project: &p,
        trusted: true,
    };
    let (made, _) = list_init(&ctx, None).unwrap();
    assert_eq!(made.entries[0].exclude_lines, ["dependency P::B -> P::C"]);
    assert_eq!(made.entries[0].lines, None);
    assert!(check(&files, &made).ok());
}

/// `flow` and `succession-flow` are two kinds: leaving out one keeps the other (#1009).
#[test]
fn flows_and_succession_flows_are_left_out_apart() {
    let model = "package P { item def I; action def A { action a; action b; action c; flow f of I from a to b; succession flow s of I from b to c; first a then b; } }\n";
    let drawn = |leave: &str| {
        let l = DiagramList::parse(&format!(
            "[[diagram]]\npath = \"d.sysmld\"\nkind = \"actionFlow\"\nroot = \"P::A\"\nexclude-lines = [{leave}]\n"
        ))
        .unwrap();
        let run = build_with(model, &vec![], &l, &BuildOptions::default());
        let files = apply(vec![], &run.plan);
        let mut refs: Vec<String> = doc(&files)["edges"]
            .as_array()
            .unwrap()
            .iter()
            .map(|e| e["ref"].as_str().unwrap_or("succession").to_string())
            .collect();
        refs.sort();
        refs
    };
    assert_eq!(drawn(""), ["P::A::f", "P::A::s", "succession"]);
    assert_eq!(drawn("\"flow\""), ["P::A::s", "succession"]);
    assert_eq!(drawn("\"succession-flow\""), ["P::A::f", "succession"]);
    assert_eq!(drawn("\"succession\""), ["P::A::f", "P::A::s"]);
}

#[test]
fn a_line_the_view_derives_cannot_be_left_out_and_is_reported() {
    let model = "package P { part def A; part def B :> A; }\n";
    let l = list("elements = [\"P::A\", \"P::B\"]\nlines = [\"allocation\"]\n");
    let run = build_with(model, &vec![], &l, &BuildOptions::default());
    assert!(has(&run.reports[0].warnings, "derived-line"));
    let l = list("elements = [\"P::A\", \"P::B\"]\nlines = [\"specialization\"]\n");
    let run = build_with(model, &vec![], &l, &BuildOptions::default());
    assert!(!has(&run.reports[0].warnings, "derived-line"));
}

const FLOW: &str = "package P { action def F { action one { action a; } action two { action b; } action three { action c; } first one.a then two.b; first two.b then three.c; } }\n";

#[test]
fn an_action_flow_takes_its_steps_from_the_list() {
    let l = DiagramList::parse(
        "[[diagram]]\npath = \"d.sysmld\"\nkind = \"actionFlow\"\nroot = \"P::F::one::a\"\nelements = [\"P::F::two::b\"]\n",
    )
    .unwrap();
    let run = build_with(FLOW, &vec![], &l, &BuildOptions::default());
    let files = apply(vec![], &run.plan);
    assert_eq!(refs(&files), ["P::F::one::a", "P::F::two::b"]);
    assert_eq!(doc(&files)["edges"].as_array().unwrap().len(), 1);
    // The steps of the root itself are narrowed to the listed ones.
    let l = DiagramList::parse(
        "[[diagram]]\npath = \"d.sysmld\"\nkind = \"actionFlow\"\nroot = \"P::F\"\nelements = [\"P::F::one\", \"P::F::one::a\"]\n",
    )
    .unwrap();
    let run = build_with(FLOW, &vec![], &l, &BuildOptions::default());
    assert_eq!(
        refs(&apply(vec![], &run.plan)),
        ["P::F", "P::F::one", "P::F::one::a"]
    );
}

#[test]
fn the_start_of_a_state_machine_has_a_name_in_the_list() {
    let model =
        "package P { state def S { entry; then off; state off; state on; transition first off then on; } }\n";
    let of = |entry: &str| {
        DiagramList::parse(&format!("[[diagram]]\npath = \"d.sysmld\"\nkind = \"stateTransition\"\nroot = \"P::S\"\n{entry}")).unwrap()
    };
    let starts = |l: &DiagramList| {
        let run = build_with(model, &vec![], l, &BuildOptions::default());
        assert_ne!(
            run.reports[0].done,
            Done::Failed,
            "{}",
            run.reports[0].line()
        );
        doc(&apply(vec![], &run.plan))["nodes"]
            .as_array()
            .unwrap()
            .iter()
            .filter(|n| n["ref"].is_null())
            .count()
    };
    let all = "elements = [\"P::S::off\", \"P::S::on\", \"start of P::S\"]\n";
    assert_eq!(starts(&of("")), 1);
    assert_eq!(starts(&of(all)), 1);
    assert_eq!(starts(&of("exclude = [\"start of P::S\"]\n")), 0);
}

#[test]
fn an_unknown_name_is_reported_with_the_closest_names() {
    let l = list("elements = [\"P::Egine\", \"P::Nothing*\"]\n");
    let run = build(&vec![], &l);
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
    assert!(has(&check(&vec![], &l).problems, "unknown-name"));
}

#[test]
fn check_reports_a_missing_file_and_bar_problems_of_a_saved_file() {
    let l = list("elements = [\"P::A\", \"P::B\"]\n");
    assert_eq!(check(&vec![], &l).problems[0].0, "missing-file");
    let mut files = built(&l);
    place(&mut files);
    // Two nodes on one place overlap.
    let mut v = doc(&files);
    v["nodes"][1]["x"] = v["nodes"][0]["x"].clone();
    files[0].1 = serde_json::to_string_pretty(&v).unwrap();
    let r = check(&files, &l);
    assert!(has(&r.problems, "node-overlap"), "{}", r.line());
}

#[test]
fn init_lists_the_existing_diagrams_and_check_accepts_them() {
    let mut files = built(&list(ABC));
    place(&mut files);
    let init = |files: &Files| {
        let p = project(files);
        let ctx = ToolContext {
            project: &p,
            trusted: true,
        };
        assert!(list_init(&ctx, Some("nowhere")).is_err());
        list_init(&ctx, None).unwrap()
    };
    let (made, _) = init(&files);
    assert_eq!(made.entries.len(), 1);
    let e = &made.entries[0];
    assert_eq!(e.root, "P");
    assert_eq!(e.elements.as_ref().unwrap(), &["P::A", "P::B", "P::C"]);
    assert_eq!(e.lines, None, "the file shows every line");
    assert!(check(&files, &made).ok());
    // A file whose lines were removed keeps them away.
    let mut v = doc(&files);
    v["edges"] = json!([]);
    files[0].1 = serde_json::to_string_pretty(&v).unwrap();
    files.push(("file:///w/bad.sysmld".into(), "{".into()));
    let (made, left_out) = init(&files);
    assert_eq!(made.entries[0].lines, Some(vec![]));
    assert!(check(&files, &made).ok());
    assert_eq!(left_out[0].0, "bad.sysmld");
}

/// A project on disk, so the tool can read `diagrams.toml` from its folder.
fn on_disk(toml: Option<&str>, diagrams: &[(String, String)]) -> (std::path::PathBuf, Project) {
    static N: std::sync::atomic::AtomicUsize = std::sync::atomic::AtomicUsize::new(0);
    let dir = std::env::temp_dir().join(format!(
        "sysml-build-tool-{}-{}",
        std::process::id(),
        N.fetch_add(1, std::sync::atomic::Ordering::SeqCst)
    ));
    std::fs::create_dir_all(&dir).unwrap();
    if let Some(t) = toml {
        std::fs::write(dir.join("diagrams.toml"), t).unwrap();
    }
    let base = format!("file://{}/", dir.display());
    let files = vec![SourceFile {
        uri: format!("{base}m.sysml"),
        file: "m.sysml".into(),
        text: MODEL.into(),
    }];
    let p = Project::new(&files, &Sidecar::default()).with_diagrams(
        diagrams
            .iter()
            .map(|(u, t)| LoadedDiagram::new(format!("{base}{u}"), t.clone()))
            .collect(),
    );
    (dir, p)
}

const TOML: &str = "[[diagram]]\npath = \"d.sysmld\"\nkind = \"general\"\nroot = \"P\"\n";

#[test]
fn the_build_tool_reads_the_list_and_answers_in_short_lines() {
    let (dir, p) = on_disk(Some(TOML), &[]);
    let ctx = ToolContext {
        project: &p,
        trusted: true,
    };
    let out = sysml_core::tools::call(&ctx, "sysml_build_diagrams", &json!({}));
    assert!(!out.result.is_error, "{}", out.result.text);
    let v: Value = serde_json::from_str(&out.result.text).unwrap();
    assert_eq!(v["needsLayout"], json!(["d.sysmld"]));
    assert_eq!(v["ok"], json!(false));
    assert_eq!(v["summary"], json!("1 diagram: 0 ok, 1 FAIL"));
    assert!(
        v["lines"][0]
            .as_str()
            .unwrap()
            .contains("created - no-layout:"),
        "{v}"
    );
    assert!(out.plan.unwrap().new_files[0].uri.ends_with("/d.sysmld"));
    std::fs::remove_dir_all(dir).ok();
}

#[test]
fn the_build_tool_leaves_an_unsaved_diagram_alone() {
    let first = built(&list(""));
    let (dir, p) = on_disk(Some(TOML), &[("d.sysmld".to_string(), first[0].1.clone())]);
    let ctx = ToolContext {
        project: &p,
        trusted: true,
    };
    // The model grew, so the diagram would change; the editor says it holds it unsaved.
    let out = sysml_core::tools::call(
        &ctx,
        "sysml_build_diagrams",
        &json!({"unsaved": ["d.sysmld"], "force": true}),
    );
    let v: Value = serde_json::from_str(&out.result.text).unwrap();
    assert!(out.plan.is_none());
    assert_eq!(v["needsLayout"], json!([]));
    // The editor gets the reports with the limits of the entry; without `unsaved` they are left out.
    assert_eq!(v["diagrams"][0]["maxCrossings"], json!(10));
    assert!(
        v["lines"][0].as_str().unwrap().starts_with("FAIL d.sysmld"),
        "{v}"
    );
    assert!(v["lines"][0].as_str().unwrap().contains("skipped"));
    std::fs::remove_dir_all(dir).ok();
}

#[test]
fn the_build_tool_says_when_the_list_is_missing() {
    let (dir, p) = on_disk(None, &[]);
    let ctx = ToolContext {
        project: &p,
        trusted: true,
    };
    let out = sysml_core::tools::call(&ctx, "sysml_build_diagrams", &json!({}));
    assert!(out.result.is_error);
    assert!(out.result.text.contains("diagrams.toml not found"));
    std::fs::remove_dir_all(dir).ok();
}

/// A flow of `n` parts with one action each, and the list entry of its view (add-action-swimlanes D226).
fn lanes_case(n: usize, extra: &str) -> (String, DiagramList) {
    let parts: String = (1..=n)
        .map(|i| format!("part p{i} {{ perform action a{i} : Act; }} "))
        .collect();
    let model = format!("package P {{ action def Act; action def S {{ {parts} }} }}");
    let els: Vec<String> = (1..=n).map(|i| format!("\"P::S::p{i}::a{i}\"")).collect();
    let l = DiagramList::parse(&format!("[[diagram]]\npath = \"d.sysmld\"\nkind = \"actionFlow\"\nroot = \"P::S::p1::a1\"\nelements = [{}]\n{extra}", els.join(", "))).unwrap();
    (model, l)
}

#[test]
fn a_built_flow_gets_the_default_of_its_lanes_and_an_existing_one_keeps_what_it_has() {
    let o = BuildOptions::default();
    for (n, on) in [
        (1, None),
        (2, Some(true)),
        (6, Some(true)),
        (7, Some(false)),
    ] {
        let (model, l) = lanes_case(n, "");
        let run = build_with(&model, &vec![], &l, &o);
        let mut files = apply(vec![], &run.plan);
        assert_eq!(doc(&files)["style"]["swimlanes"].as_bool(), on, "{n}");
        assert_eq!(has(&run.reports[0].warnings, "many-performers"), n > 6);

        // The same file as an earlier version wrote it, laid out: the build leaves it alone.
        let mut old = doc(&files);
        old.as_object_mut().unwrap().remove("style");
        files[0].1 = old.to_string();
        place(&mut files);
        let again = build_with(&model, &files, &l, &o);
        assert!(again.plan.is_none(), "{n}: {:?}", again.reports);
        assert!(!has(&again.reports[0].warnings, "many-performers"));

        // A list that asks for no lanes agrees with it as well; one that asks for lanes turns them on.
        let (_, off) = lanes_case(n, "swimlanes = false\n");
        assert!(build_with(&model, &files, &off, &o).plan.is_none());
        let (_, lanes) = lanes_case(n, "swimlanes = true\n");
        let next = apply(files.clone(), &build_with(&model, &files, &lanes, &o).plan);
        assert_eq!(doc(&next)["style"]["swimlanes"], true);
        let back = apply(next.clone(), &build_with(&model, &next, &off, &o).plan);
        assert_eq!(doc(&back)["style"]["swimlanes"], false);
    }
}

#[test]
fn a_build_drops_a_stale_route_and_keeps_positions_and_valid_routes() {
    let l = list(ABC);
    let mut files = built(&l);
    place(&mut files);
    let mut v = doc(&files);
    v["nodes"][1]["x"] = json!(250); // moved by hand
    let good = joining(&v["nodes"], &v["edges"][0]);
    v["edges"][0]["points"] = good.clone();
    v["edges"][1]["points"] = json!([{"x": 5000, "y": 5000}, {"x": 5100, "y": 5000}]);
    files[0].1 = serde_json::to_string_pretty(&v).unwrap();
    let run = build(&files, &l);
    assert!(run.plan.is_some());
    assert_eq!(run.reports[0].done, Done::Updated);
    assert!(run.reports[0]
        .warnings
        .iter()
        .any(|(c, m)| c == "removed-stale-route" && m.contains("routes renewed")));
    assert!(run.reports[0].short().contains("routes renewed"));
    let after = apply(files.clone(), &run.plan);
    let d = doc(&after);
    assert_eq!(d["nodes"], v["nodes"]);
    assert_eq!(d["edges"][0]["points"], good);
    assert!(d["edges"][1].get("points").is_none());
    // The editor still has to draw and measure the line: nothing is said to be finished.
    assert_eq!(run.unmeasured, ["d.sysmld"]);
    assert!(run
        .last_line()
        .unwrap()
        .starts_with("Not measured: 1 diagram has"));
    // A second build finds nothing stale.
    let again = build(&after, &l);
    assert!(again.plan.is_none());
}

#[test]
fn a_build_drops_what_is_saved_for_a_derived_line_that_is_gone() {
    let l = list(ABC);
    let mut files = built(&l);
    place(&mut files);
    let mut v = doc(&files);
    v["derivedEdges"] = json!({"d:composition:n1:n2": {"label": {"dx": 3, "dy": 4}}});
    files[0].1 = serde_json::to_string_pretty(&v).unwrap();
    let run = build(&files, &l);
    assert!(has(&run.reports[0].warnings, "removed-stale-route"));
    let after = apply(files, &run.plan);
    assert!(doc(&after).get("derivedEdges").is_none());
    assert_eq!(doc(&after)["nodes"], v["nodes"]);
    assert!(build(&after, &l).plan.is_none());
}

#[test]
fn a_build_says_that_no_check_is_needed_only_when_everything_is_known() {
    let l = list(ABC);
    let first = build(&vec![], &l);
    assert_eq!(first.last_line(), None, "it needs a layout");
    let mut files = built(&l);
    place(&mut files);
    let mut v = doc(&files);
    let nodes = v["nodes"].clone();
    for e in v["edges"].as_array_mut().unwrap() {
        e["points"] = joining(&nodes, e);
    }
    files[0].1 = serde_json::to_string_pretty(&v).unwrap();
    let run = build(&files, &l);
    assert!(run.reports[0].ok(), "{:?}", run.reports[0].problems);
    assert_eq!(run.last_line().unwrap(), "No further check is needed.");
}

#[test]
fn a_clean_diagram_stays_byte_for_byte() {
    let l = list(ABC);
    let mut files = built(&l);
    place(&mut files);
    let run = build(&files, &l);
    assert!(run.plan.is_none());
}

/// A flow is drawn from pin to pin; its route ends at the pins, half a pin outside the actions.
#[test]
fn a_flow_that_ends_at_the_pins_is_not_stale() {
    let model = "package P { item def I;\n  action act {\n    action a { out item x : I; }\n    action b { in item y : I; }\n    flow of I from a.x to b.y;\n  }\n}\n";
    let l = DiagramList::parse(
        "[[diagram]]\npath = \"d.sysmld\"\nkind = \"actionFlow\"\nroot = \"P::act\"\n",
    )
    .unwrap();
    let o = BuildOptions::default();
    let mut files = apply(vec![], &build_with(model, &vec![], &l, &o).plan);
    let mut v = doc(&files);
    let mut next = 0;
    for n in v["nodes"].as_array_mut().unwrap() {
        let frame = n["ref"] == "P::act";
        n["x"] = json!(if frame { 0 } else { 20 + next * 300 });
        n["y"] = json!(if frame { 0 } else { 20 });
        n["w"] = json!(if frame { 600 } else { 100 });
        n["h"] = json!(if frame { 200 } else { 60 });
        next += i64::from(!frame);
    }
    let set = |v: &mut Value, from: i64, to: i64| {
        v["edges"][0]["points"] = json!([{"x": from, "y": 50}, {"x": to, "y": 50}]);
    };
    // Actions at x 20..120 and 320..420 (all inside the frame at 0, 0).
    set(&mut v, 127, 313);
    files[0].1 = serde_json::to_string_pretty(&v).unwrap();
    assert!(!has(
        &build_with(model, &files, &l, &o).reports[0].warnings,
        "removed-stale-route"
    ));
    set(&mut v, 160, 313);
    files[0].1 = serde_json::to_string_pretty(&v).unwrap();
    assert!(has(
        &build_with(model, &files, &l, &o).reports[0].warnings,
        "removed-stale-route"
    ));
}

/// `sysml_read_diagram`, `sysml_diagram_check` and the build agree on what a stale route is. The
/// TypeScript side runs the same table in `src/diagram/diagram.test.ts`.
#[test]
fn read_check_and_build_agree_on_stale_routes() {
    let table: Value =
        serde_json::from_str(include_str!("../../../test/fixtures/stale-routes.json")).unwrap();
    let model = table["model"].as_str().unwrap();
    for c in table["cases"].as_array().unwrap() {
        let (name, d) = (&c["name"], &c["doc"]);
        let files = vec![("file:///w/d.sysmld".to_string(), d.to_string())];
        let p = project_of(model, &files);
        let ctx = ToolContext {
            project: &p,
            trusted: true,
        };
        let call = |tool: &str, args: Value| -> Value {
            serde_json::from_str(&sysml_core::tools::call(&ctx, tool, &args).result.text).unwrap()
        };
        let read = call("sysml_read_diagram", json!({"path": "d.sysmld"}));
        assert_eq!(read["unresolved"], json!([]), "{name}");
        let stale: Vec<&Value> = read["edges"]
            .as_array()
            .unwrap()
            .iter()
            .filter(|e| e["routeStale"] == true)
            .map(|e| &e["id"])
            .collect();
        assert_eq!(json!(stale), c["stale"], "read: {name}");
        let told = c["stale"] != json!([]);
        let check = call("sysml_diagram_check", json!({"paths": ["d.sysmld"]}));
        assert_eq!(
            check.to_string().contains("stale-route"),
            told,
            "check: {name}"
        );
        let l = DiagramList::parse(&format!(
            "[[diagram]]\npath = \"d.sysmld\"\nkind = {}\nroot = {}\n",
            d["kind"], d["root"]
        ))
        .unwrap();
        let run = build_with(model, &files, &l, &BuildOptions::default());
        assert_eq!(
            has(&run.reports[0].warnings, "removed-stale-route"),
            told,
            "build: {name}"
        );
    }
}
