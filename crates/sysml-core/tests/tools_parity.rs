//! Parity of the Rust tool handlers with the recorded results of the former TypeScript tools. `tests/golden/tools/corpus.json`
//! was produced by the TypeScript core (`scripts/dump-tool-results.ts`, removed in v0.13.0; the goldens are frozen and
//! maintained by hand) (every tool call and result over the
//! fixtures workspaces; write tools also record the resulting texts). Each call is replayed with
//! `tools::call`: a refusal must be the same sentence, a result the same JSON, and the plan of a
//! write tool must produce the same file texts. Workspaces whose sources are missing (fixtures
//! not checked out) are skipped.
//! Every divergence is listed in `golden/tools/tools_allow.json` with its reason; the test fails
//! on an unlisted divergence and on a stale entry.
//! `PARITY_REPORT=1 cargo test -p sysml-core --test tools_parity -- --nocapture` prints them.

use serde_json::{json, Value};
use std::collections::BTreeMap;
use std::path::{Path, PathBuf};
use sysml_core::edit::{apply_edits, LoadedDiagram, Project, SourceFile};
use sysml_core::ids::Sidecar;
use sysml_core::tools::{call, contract_tool, validate_schema, ToolContext};

fn repo() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("../..")
}

/// Compare two JSON values; the first difference as a path.
fn diff(a: &Value, b: &Value, path: &str) -> Option<String> {
    match (a, b) {
        (Value::Object(x), Value::Object(y)) => {
            for k in x.keys().chain(y.keys()) {
                match (x.get(k), y.get(k)) {
                    (Some(p), Some(q)) => {
                        if let Some(d) = diff(p, q, &format!("{path}.{k}")) {
                            return Some(d);
                        }
                    }
                    (Some(p), None) => return Some(format!("{path}.{k} only in rust: {p}")),
                    (None, Some(q)) => return Some(format!("{path}.{k} only in ts: {q}")),
                    _ => {}
                }
            }
            None
        }
        (Value::Array(x), Value::Array(y)) => {
            if x.len() != y.len() {
                return Some(format!("{path} length rust {} ts {}", x.len(), y.len()));
            }
            x.iter()
                .zip(y)
                .enumerate()
                .find_map(|(i, (p, q))| diff(p, q, &format!("{path}[{i}]")))
        }
        _ => (a != b).then(|| format!("{path}: rust {a} ts {b}")),
    }
}

/// The tools that read or write diagram files.
const DIAGRAM_TOOLS: &[&str] = &[
    "sysml_list_diagrams",
    "sysml_read_diagram",
    "sysml_layout_diagram",
    "sysml_apply_diagram_aspect",
    "sysml_remove_from_diagram",
    "sysml_diagram_view",
    "sysml_show_hide_diagram_members",
    "sysml_create_diagram",
    "sysml_add_to_diagram",
    "sysml_shown_in",
    "sysml_dodaf_generate",
];

#[derive(Default)]
struct Stat {
    total: usize,
    same: usize,
    diffs: Vec<(String, String)>,
}

#[test]
fn parity_with_typescript_tools() {
    let corpus: Value = serde_json::from_str(
        &std::fs::read_to_string(match std::env::var_os("PARITY_CORPUS") {
            Some(p) => PathBuf::from(p),
            None => repo().join("crates/sysml-core/tests/golden/tools/corpus.json"),
        })
        .unwrap(),
    )
    .unwrap();
    // The project of each workspace, and one that also holds its diagram files (for the diagram tools:
    // the TypeScript model tools of the dump do not see diagram files).
    let mut projects: BTreeMap<String, Option<(Project, Project)>> = BTreeMap::new();
    for (name, files) in corpus["workspaces"].as_object().unwrap() {
        let mut list = Vec::new();
        let mut ok = true;
        for f in files.as_array().unwrap() {
            let rel = f.as_str().unwrap();
            match std::fs::read_to_string(repo().join(rel)) {
                Ok(text) => list.push(SourceFile {
                    uri: format!("file:///ws/{rel}"),
                    file: rel.to_string(),
                    text,
                }),
                Err(_) => ok = false,
            }
        }
        // The diagram files of the workspace (.sysmld), which the tools read and write.
        let mut diagrams = Vec::new();
        if let Some(ds) = corpus["diagrams"][name].as_array() {
            for d in ds {
                let rel = d.as_str().unwrap();
                match std::fs::read_to_string(repo().join(rel)) {
                    Ok(text) => {
                        diagrams.push(LoadedDiagram::new(format!("file:///ws/{rel}"), text))
                    }
                    Err(_) => ok = false,
                }
            }
        }
        projects.insert(
            name.clone(),
            ok.then(|| {
                (
                    Project::new(&list, &Sidecar::default()),
                    Project::new(&list, &Sidecar::default()).with_diagrams(diagrams),
                )
            }),
        );
    }
    let mut stats: BTreeMap<String, Stat> = BTreeMap::new();
    let mut skipped = 0;
    // Contract check: every successful Rust result matches the tool's `outputSchema`.
    let mut contract_problems: Vec<String> = Vec::new();
    for c in corpus["cases"].as_array().unwrap() {
        let Some(Some((plain, with_diagrams))) = projects.get(c["workspace"].as_str().unwrap())
        else {
            skipped += 1;
            continue;
        };
        let tool = c["tool"].as_str().unwrap();
        let p = if DIAGRAM_TOOLS.contains(&tool) {
            with_diagrams
        } else {
            plain
        };
        let label = format!("{} {tool} {}", c["workspace"].as_str().unwrap(), c["args"]);
        let s = stats.entry(tool.to_string()).or_default();
        s.total += 1;
        let ctx = ToolContext {
            project: p,
            trusted: true,
        };
        let out = call(&ctx, tool, &c["args"]);
        let expect_ok = c["ok"].as_bool().unwrap();
        if let Some(structured) = out.result.structured() {
            let def = contract_tool(tool).expect("tool is in the contract");
            let schema = &def["outputSchema"];
            let problems = validate_schema(&structured, schema, "result", schema);
            if !problems.is_empty() {
                contract_problems.push(format!("{label}: {}", problems.join("; ")));
            }
        }
        let problem: Option<String> = if out.result.is_error {
            if expect_ok {
                Some(format!("Rust errored: {}", out.result.text))
            } else if out.result.text != c["error"].as_str().unwrap_or("") {
                Some(format!(
                    "error text differs\n  rust: {}\n  ts:   {}",
                    out.result.text, c["error"]
                ))
            } else {
                None
            }
        } else if !expect_ok {
            Some(format!(
                "Rust succeeded, TypeScript refused: {}",
                c["error"]
            ))
        } else {
            let mine: Value = serde_json::from_str(&out.result.text)
                .unwrap_or_else(|_| json!({ "text": out.result.text }));
            // #857: a diagram description reports the files its shown elements are in now, while the
            // frozen TypeScript goldens keep the stored (possibly stale) `sources`. Only that field of a
            // diagram description is exempt; every other field of the case is still compared.
            let (mut mine, mut want) = (mine, c["result"].clone());
            strip_diagram_sources(&mut mine);
            strip_diagram_sources(&mut want);
            // `sysml_guide` returns the bundled skill text, which changes with every skill edit while the golden is
            // frozen (#721): compare only the first line (the heading, or the topic list's first entry).
            let mut found = if tool == "sysml_guide" {
                let first = |v: &Value| {
                    v["text"]
                        .as_str()
                        .and_then(|t| t.lines().next())
                        .map(str::to_string)
                };
                let (a, b) = (first(&mine), first(&want));
                (a.is_none() || a != b).then(|| format!("guide heading differs: {a:?} vs {b:?}"))
            } else {
                diff(&mine, &want, "result")
            };
            if found.is_none() {
                if let Some(want) = c.get("texts") {
                    let mut got = serde_json::Map::new();
                    if let Some(plan) = &out.plan {
                        let mut uris: Vec<&str> =
                            plan.edits.iter().map(|e| e.uri.as_str()).collect();
                        uris.sort();
                        uris.dedup();
                        for u in uris {
                            let group: Vec<&_> = plan.edits.iter().filter(|e| e.uri == u).collect();
                            let text = apply_edits(&p.doc_by_uri(u).unwrap().text, &group).unwrap();
                            got.insert(
                                u.trim_start_matches("file:///ws/").to_string(),
                                json!(text),
                            );
                        }
                        // Diagram files and new files the plan carries, by their text.
                        for u in &plan.diagram_updates {
                            got.insert(
                                u.uri.trim_start_matches("file:///ws/").to_string(),
                                json!(u.text),
                            );
                        }
                        for n in &plan.new_files {
                            got.insert(
                                n.uri.trim_start_matches("file:///ws/").to_string(),
                                json!(n.text),
                            );
                        }
                    }
                    if let Some(plan) = &out.plan {
                        for nf in &plan.new_files {
                            got.insert(
                                nf.uri.trim_start_matches("file:///ws/").to_string(),
                                json!(nf.text),
                            );
                        }
                    }
                    found = diff(&Value::Object(got), want, "texts");
                }
            }
            found
        };
        match problem {
            None => s.same += 1,
            Some(d) => s.diffs.push((label, d)),
        }
    }
    let report = std::env::var_os("PARITY_REPORT").is_some();
    let (mut total, mut matched) = (0, 0);
    for (k, s) in &stats {
        total += s.total;
        matched += s.same;
        println!(
            "parity {k}: {}/{} ({:.1}%)",
            s.same,
            s.total,
            100.0 * s.same as f64 / s.total as f64
        );
        if report {
            for (l, d) in &s.diffs {
                println!("  DIFF {l}: {d}");
            }
        }
    }
    println!("parity total: {matched}/{total}, skipped {skipped} (sources missing)");
    assert!(
        contract_problems.is_empty(),
        "results that do not match their outputSchema: {contract_problems:#?}"
    );
    let allow_path = repo().join("crates/sysml-core/tests/golden/tools/tools_allow.json");
    let mut cases: Vec<String> = stats
        .values()
        .flat_map(|s| s.diffs.iter().map(|d| d.0.clone()))
        .collect();
    cases.sort();
    cases.dedup();
    if skipped == 0 {
        if std::env::var_os("PARITY_WRITE_ALLOW").is_some() {
            let list: Vec<Value> = cases
                .iter()
                .map(|c| json!({"case": c, "side": "?", "reason": "?"}))
                .collect();
            std::fs::write(
                &allow_path,
                serde_json::to_string_pretty(&list).unwrap() + "\n",
            )
            .unwrap();
        }
        let allow: Vec<Value> =
            serde_json::from_str(&std::fs::read_to_string(&allow_path).unwrap()).unwrap();
        let allowed: Vec<&str> = allow.iter().map(|e| e["case"].as_str().unwrap()).collect();
        let unlisted: Vec<&String> = cases
            .iter()
            .filter(|c| !allowed.contains(&c.as_str()))
            .collect();
        let stale: Vec<&&str> = allowed
            .iter()
            .filter(|a| !cases.iter().any(|c| c == **a))
            .collect();
        assert!(
            unlisted.is_empty(),
            "unlisted divergences from the TypeScript tools: {unlisted:#?}"
        );
        assert!(
            stale.is_empty(),
            "stale tools_allow.json entries: {stale:#?}"
        );
        println!("parity allowlist: {} entries", allow.len());
    }
}

/// Removes `sources` from every diagram description (an object with `kind`, `root` and `nodes`) in `v`.
fn strip_diagram_sources(v: &mut Value) {
    match v {
        Value::Object(m) => {
            if m.contains_key("kind") && m.contains_key("root") && m.contains_key("nodes") {
                m.remove("sources");
            }
            m.values_mut().for_each(strip_diagram_sources);
        }
        Value::Array(a) => a.iter_mut().for_each(strip_diagram_sources),
        _ => {}
    }
}
