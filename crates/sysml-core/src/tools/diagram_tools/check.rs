//! `sysml_diagram_check` and `sysml diagram check` (#677): the problems of diagram files, with
//! the same resolution as `sysml_read_diagram` (library elements, quoted names, aliases,
//! successions and other unnamed statements, dependency files) and the editor's route fit.

use super::{abs_box, files, items, resolve_diagram, stale_routes, File};
use crate::diagram::check::{
    crossing_pairs, crossings_problem, line_overlap_problem, overlap_pairs, overlaps,
    DiagramProblem, Pt, MISSING_END, OVERLAP, STALE_ROUTE, UNKNOWN_ELEMENT, UNREADABLE,
    UNRESOLVED_DERIVED, UNRESOLVED_PIN,
};
use crate::resolve::Resolver;
use crate::tools::{json_out, Handled, ToolContext};
use crate::validate::Severity;
use serde_json::{json, Value};
use std::collections::{HashMap, HashSet};

fn points(v: Option<&Value>) -> Vec<Pt> {
    v.and_then(Value::as_array)
        .map(|a| {
            a.iter()
                .filter_map(|p| Some((p.get("x")?.as_f64()?, p.get("y")?.as_f64()?)))
                .collect()
        })
        .unwrap_or_default()
}

fn problem(
    item: Option<&str>,
    sev: Severity,
    code: &'static str,
    message: String,
) -> DiagramProblem {
    DiagramProblem {
        item: item.map(str::to_string),
        severity: sev,
        code,
        message,
    }
}

/// `limit`: the crossings the list `diagrams.toml` allows this diagram; without one every crossing
/// is told.
fn check_file(ctx: &ToolContext, f: &File, limit: usize) -> Vec<DiagramProblem> {
    match &f.doc {
        Ok(d) => check_doc(ctx, f, d, limit),
        Err(p) => {
            // The editor refuses the file; a version 1 file with node and edge lists is still
            // checked, so a missing end node is named, but the file stays an error.
            let raw: Option<Value> = serde_json::from_str(f.text.trim_start_matches('\u{feff}'))
                .ok()
                .filter(|v: &Value| {
                    v["version"] == 1 && v["nodes"].is_array() && v["edges"].is_array()
                });
            let found: Vec<DiagramProblem> = raw
                .map(|d| check_doc(ctx, f, &d, limit))
                .unwrap_or_default()
                .into_iter()
                .filter(|q| q.severity == Severity::Error)
                .collect();
            if found.is_empty() {
                vec![problem(None, Severity::Error, UNREADABLE, p.clone())]
            } else {
                found
            }
        }
    }
}

fn check_doc(ctx: &ToolContext, f: &File, doc: &Value, limit: usize) -> Vec<DiagramProblem> {
    let mut out = Vec::new();
    let res = resolve_diagram(ctx, f, doc);
    let nodes = items(doc, "nodes");
    let by_id: HashMap<&str, &Value> = nodes
        .iter()
        .map(|n| (n["id"].as_str().unwrap_or_default(), n))
        .collect();
    let unresolved = |id: &str| res.get(id).is_some_and(Option::is_none);
    for n in nodes {
        let id = n["id"].as_str().unwrap_or_default();
        if !unresolved(id) {
            continue;
        }
        let what = n["ref"].as_str().unwrap_or(id);
        if n["pin"].as_bool() == Some(true) || id.starts_with("pin:") {
            out.push(problem(
                Some(id),
                Severity::Warning,
                UNRESOLVED_PIN,
                format!("Pin {id} cannot be resolved to a model element ({what})."),
            ));
        } else {
            out.push(problem(
                Some(id),
                Severity::Error,
                UNKNOWN_ELEMENT,
                format!("{id} refers to an element that no longer exists ({what})."),
            ));
        }
    }
    // Crossings and overlaps count what is drawn, as the bar of a build does.
    let shown = super::super::diagram_model::visible_document(doc);
    let shown: HashSet<&str> = items(&shown, "nodes")
        .iter()
        .filter_map(|n| n["id"].as_str())
        .collect();
    let drawn = |id: &Value| id.as_str().is_some_and(|i| shown.contains(i));
    let mut routes: Vec<(String, Vec<Pt>)> = Vec::new();
    let stale = stale_routes(ctx, &Resolver::new(&ctx.project.ws), &f.uri, doc);
    for e in items(doc, "edges") {
        let id = e["id"].as_str().unwrap_or_default();
        if unresolved(id) {
            let loc = &e["locator"];
            let what = e["ref"].as_str().map(str::to_string).unwrap_or_else(|| {
                format!(
                    "{}: {} {}",
                    loc["owner"].as_str().unwrap_or_default(),
                    loc["kind"].as_str().unwrap_or_default(),
                    loc["ends"]
                        .as_array()
                        .map(|a| a
                            .iter()
                            .filter_map(Value::as_str)
                            .collect::<Vec<_>>()
                            .join(", "))
                        .unwrap_or_default()
                )
            });
            out.push(problem(
                Some(id),
                Severity::Error,
                UNKNOWN_ELEMENT,
                format!("{id} refers to an element that no longer exists ({what})."),
            ));
        }
        let mut ok = true;
        for end in ["source", "target"] {
            let key = e[end].as_str().unwrap_or_default();
            if !by_id.contains_key(key) {
                ok = false;
                out.push(problem(
                    Some(id),
                    Severity::Error,
                    MISSING_END,
                    format!("Edge {id} has no {end} node {key}."),
                ));
            }
        }
        let p = points(e.get("points"));
        if ok && p.len() >= 2 {
            if stale.iter().any(|s| s == id) {
                out.push(problem(Some(id), Severity::Warning, STALE_ROUTE, format!("The route of edge {id} no longer joins its end nodes; move a node or reroute the line.")));
            }
            if drawn(&e["source"]) && drawn(&e["target"]) {
                routes.push((id.to_string(), p));
            }
        }
    }
    let mut trees: HashMap<String, String> = HashMap::new();
    if let Some(de) = doc.get("derivedEdges").and_then(Value::as_object) {
        let r = Resolver::new(&ctx.project.ws);
        let res2 = super::super::diagram_model::resolve_doc(ctx, &f.uri, doc);
        let mut derived: HashSet<String> = HashSet::new();
        for e in super::super::diagram_model::view_model(ctx, &r, doc, &res2).edges {
            if !e.derived {
                continue;
            }
            if e.style == "specialization" {
                trees.insert(e.id.clone(), e.target);
            }
            derived.insert(e.id);
        }
        for (id, layout) in de {
            if !derived.contains(id) {
                out.push(problem(Some(id), Severity::Warning, UNRESOLVED_DERIVED, format!("Derived line {id} has a saved route but the model no longer derives it between nodes of the diagram.")));
                continue;
            }
            let p = points(layout.get("points"));
            if p.len() >= 2 {
                routes.push((id.clone(), p));
            }
        }
    }
    for g in crate::diagram::groups::problems(doc) {
        out.push(problem(
            g.group.as_deref(),
            Severity::Warning,
            g.code,
            g.message,
        ));
    }
    let pairs = crossing_pairs(&routes);
    if pairs.len() > limit {
        out.extend(crossings_problem(&pairs));
    }
    out.extend(line_overlap_problem(&overlap_pairs(&routes, &trees)));
    // Overlaps between nodes that are not nested (positions are relative to the parent).
    let ancestors = |start: &str| -> HashSet<&str> {
        let mut v = HashSet::new();
        let mut k = start;
        while let Some(p) = by_id.get(k).and_then(|n| n["parent"].as_str()) {
            if !v.insert(p) {
                break;
            }
            k = p;
        }
        v
    };
    let rects: Vec<(&str, _)> = nodes
        .iter()
        .filter_map(|n| {
            let id = n["id"].as_str().filter(|_| drawn(&n["id"]))?;
            Some((id, abs_box(&by_id, id, 0)?))
        })
        .collect();
    for i in 0..rects.len() {
        for &(b, rb) in &rects[i + 1..] {
            let (a, ra) = rects[i];
            if ancestors(a).contains(b) || ancestors(b).contains(a) {
                continue;
            }
            if overlaps(ra, rb) {
                out.push(problem(
                    Some(a),
                    Severity::Warning,
                    OVERLAP,
                    format!("Nodes {a} and {b} overlap."),
                ));
            }
        }
    }
    out
}

/// The problems of the diagram files at `paths` (workspace-relative; every diagram when empty),
/// each with its path. An unknown path is an error.
pub fn check_diagrams(
    ctx: &ToolContext,
    paths: &[String],
) -> Result<(usize, Vec<(String, DiagramProblem)>), String> {
    let all = files(ctx);
    for p in paths {
        if !all.iter().any(|f| &f.path == p) {
            return Err(format!(
                "No diagram file \"{p}\". Use sysml_list_diagrams for the available paths."
            ));
        }
    }
    let chosen: Vec<&File> = all
        .iter()
        .filter(|f| paths.is_empty() || paths.contains(&f.path))
        .collect();
    let mut out = Vec::new();
    let limits = super::list::listed_limits(ctx);
    for f in &chosen {
        let limit = limits.get(&f.path).copied().unwrap_or(0);
        for p in check_file(ctx, f, limit) {
            out.push((f.path.clone(), p));
        }
    }
    Ok((chosen.len(), out))
}

/// One problem as a diagnostic of `sysml check --format json`.
pub fn diagnostic_json(file: &str, p: &DiagramProblem) -> Value {
    json!({
        "file": file,
        "range": {"start": {"line": 0, "character": 0}, "end": {"line": 0, "character": 0}},
        "severity": p.severity.as_str(),
        "code": p.code,
        "message": match &p.item { Some(i) => format!("[{i}] {}", p.message), None => p.message.clone() },
    })
}

/// `sysml_diagram_check`.
pub(in crate::tools) fn tool(ctx: &ToolContext, a: &Value) -> Handled {
    let paths: Vec<String> = a["paths"]
        .as_array()
        .map(|v| {
            v.iter()
                .filter_map(Value::as_str)
                .map(str::to_string)
                .collect()
        })
        .unwrap_or_default();
    let strict = a["strict"].as_bool() == Some(true);
    let (files, problems) = check_diagrams(ctx, &paths)?;
    let errors = problems
        .iter()
        .filter(|(_, p)| p.severity == Severity::Error)
        .count();
    let warnings = problems.len() - errors;
    let mut out = json!({
        "files": files,
        "summary": {"errors": errors, "warnings": warnings},
        "ok": errors == 0 && !(strict && warnings > 0),
        "diagnostics": problems.iter().map(|(f, p)| diagnostic_json(f, p)).collect::<Vec<_>>(),
    });
    let unmeasured = crossings_not_measured(ctx, &paths);
    if !unmeasured.is_empty() {
        // Over every diagram the answer is a number and one sentence; the paths are for `paths`.
        let note = "These diagrams have lines but store no route for them, so their crossings are not measured: no edge-crossings warning does not mean no crossings. `sysml_build_diagrams` measures those in `diagrams.toml` (ok there needs no check); open another one in the editor to measure it.";
        out["crossings"] = if paths.is_empty() {
            json!({
                "measured": false,
                "notMeasuredCount": unmeasured.len(),
                "note": "Their crossings are not measured (no stored routes); pass `paths` to list which.",
            })
        } else {
            json!({"measured": false, "notMeasured": unmeasured, "note": note})
        };
    }
    json_out(out)
}

/// The paths of the checked diagrams that have lines but store no route for any of them.
fn crossings_not_measured(ctx: &ToolContext, paths: &[String]) -> Vec<String> {
    files(ctx)
        .iter()
        .filter(|f| paths.is_empty() || paths.contains(&f.path))
        .filter(|f| {
            f.doc.as_ref().is_ok_and(|d| {
                let lines = super::line_ids(ctx, &f.uri, d);
                !lines.is_empty() && super::routed_lines(d, &lines) == 0
            })
        })
        .map(|f| f.path.clone())
        .collect()
}
