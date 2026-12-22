//! Parity of the Rust edit planner with the recorded plans of the former TypeScript one. `tests/golden/plan/corpus.json`
//! was produced by the TypeScript planner (`scripts/dump-plan-edits.ts`, removed in v0.13.0; the goldens are frozen and
//! maintained by hand) (over operations on
//! release examples and test workspaces). Each case is replayed here: a refusal must be a
//! refusal, a plan must have the same edits (byte offsets) and the same reference counts.
//! Workspaces whose sources are missing (fixtures submodules not checked out) are skipped.
//! `PARITY_REPORT=1 cargo test -p sysml-core --test plan_parity -- --nocapture` prints every divergence.

use serde_json::{json, Value};
use std::collections::BTreeMap;
use std::path::{Path, PathBuf};
use sysml_core::edit::{LoadedDiagram, Op, Project, SourceFile};
use sysml_core::ids::Sidecar;

// Batch 3 operations: one module per group, each maps its corpus cases to an `Op` JSON value.
#[path = "plan_parity/behavior.rs"]
mod behavior;
#[path = "plan_parity/packages.rs"]
mod packages;
#[path = "plan_parity/requirements.rs"]
mod requirements;
#[path = "plan_parity/structural.rs"]
mod structural;

fn repo() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("../..")
}

pub(crate) fn element_id(p: &Project, uri: &str, qn: &str, nth: usize) -> Option<String> {
    let doc = p.doc_by_uri(uri)?;
    let mut found = 0;
    let mut stack: Vec<usize> = doc.tree.roots.iter().rev().copied().collect();
    while let Some(e) = stack.pop() {
        let el = &doc.tree.elements[e];
        if el.qualified_name.as_deref() == Some(qn) {
            if found == nth {
                return Some(doc.ids[e].clone());
            }
            found += 1;
        }
        stack.extend(el.children.iter().rev());
    }
    None
}

/// The ID of an element argument given as `{uri, qn, nth}`.
pub(crate) fn rid(p: &Project, r: &Value) -> Option<String> {
    element_id(
        p,
        r["uri"].as_str()?,
        r["qn"].as_str()?,
        r["nth"].as_u64()? as usize,
    )
}

fn build_op(p: &Project, c: &Value) -> Option<Op> {
    let t = &c["target"];
    let id = element_id(
        p,
        t["uri"].as_str()?,
        t["qn"].as_str()?,
        t["nth"].as_u64()? as usize,
    )?;
    let a = &c["args"];
    let v = match c["op"].as_str()? {
        "rename" => json!({"op": "rename", "id": id, "newName": a["newName"]}),
        "delete" => json!({"op": "delete", "id": id}),
        "create" => json!({
            "op": "create", "owner": id, "kind": a["kind"], "name": a["name"], "type": a["type"],
            "multiplicity": a["multiplicity"], "decl": a["decl"], "position": a["position"]
        }),
        "setShortName" => json!({"op": "setShortName", "id": id, "shortName": a["shortName"]}),
        "setMultiplicity" => {
            json!({"op": "setMultiplicity", "id": id, "multiplicity": a["multiplicity"]})
        }
        "setVisibility" => json!({"op": "setVisibility", "id": id, "visibility": a["visibility"]}),
        "setType" => {
            let type_id = match a.get("typeRef") {
                Some(r) => Some(rid(p, r)?),
                None => None,
            };
            json!({"op": "setType", "id": id, "type": a["type"], "typeId": type_id})
        }
        "setDocumentation" => {
            json!({"op": "setDocumentation", "id": id, "documentation": a["documentation"]})
        }
        "setCommentBody" => json!({"op": "setCommentBody", "id": id, "body": a["body"]}),
        "setDirection" => json!({"op": "setDirection", "id": id, "direction": a["direction"]}),
        "setExpression" => json!({"op": "setExpression", "id": id, "expression": a["expression"]}),
        "connect" => json!({
            "op": "connect", "owner": id, "a": {"id": rid(p, &a["aRef"])?},
            "b": {"id": rid(p, &a["bRef"])?}, "form": a["form"]
        }),
        "flow" => json!({
            "op": "flow", "owner": id, "from": a["from"], "to": a["to"], "name": a["name"],
            "documentation": a["documentation"]
        }),
        "allocate" => json!({"op": "allocate", "source": id, "target": rid(p, &a["targetRef"])?}),
        "dependency" => {
            json!({"op": "dependency", "client": id, "supplier": rid(p, &a["supplierRef"])?})
        }
        "satisfy" => json!({"op": "satisfy", "requirement": id, "by": rid(p, &a["byRef"])?}),
        "specialize" => {
            json!({"op": "specialize", "source": id, "target": rid(p, &a["targetRef"])?})
        }
        "subset" => json!({"op": "subset", "source": id, "target": rid(p, &a["targetRef"])?}),
        "redefine" => json!({
            "op": "redefine", "usage": id, "member": rid(p, &a["memberRef"])?,
            "multiplicity": a["multiplicity"], "value": a["value"]
        }),
        "redefinePath" => json!({"op": "redefinePath", "usage": id, "path": a["path"]}),
        "setSubsetting" => json!({"op": "setSubsetting", "id": id, "refs": a["refs"]}),
        "setRedefinition" => json!({"op": "setRedefinition", "id": id, "refs": a["refs"]}),
        other => structural::build(p, c, &id, other)
            .or_else(|| requirements::build(p, c, &id, other))
            .or_else(|| behavior::build(p, c, &id, other))
            .or_else(|| packages::build(p, c, &id, other))?,
    };
    serde_json::from_value(v).ok()
}

/// How the diagram parts of a plan (updates, skipped files, sources, nest info) differ from the golden.
fn diagram_diff(plan: &sysml_core::edit::Plan, c: &Value) -> Option<String> {
    let strip = |u: &str| u.strip_prefix("file:///ws/").unwrap_or(u).to_string();
    let mut mine: Vec<Value> = plan
        .sources
        .iter()
        .map(|s| json!([strip(&s.uri), s.length, s.hash]))
        .collect();
    mine.sort_by_key(|v| v[0].as_str().unwrap_or("").to_string());
    let theirs = c.get("sources").cloned().unwrap_or_else(|| json!([]));
    if Value::Array(mine.clone()) != theirs {
        return Some(format!(
            "sources differ\n  rust: {}\n  ts:   {theirs}",
            Value::Array(mine)
        ));
    }
    let mut ups: Vec<Value> = plan
        .diagram_updates
        .iter()
        .map(|d| json!({"uri": d.uri, "text": d.text}))
        .collect();
    ups.sort_by_key(|v| v["uri"].as_str().unwrap_or("").to_string());
    let want = c
        .get("diagramUpdates")
        .cloned()
        .unwrap_or_else(|| json!([]));
    if Value::Array(ups.clone()) != want {
        return Some(format!(
            "diagram updates differ\n  rust: {}\n  ts:   {want}",
            Value::Array(ups)
        ));
    }
    let mut skipped = plan.skipped_diagrams.clone();
    skipped.sort();
    let want = c
        .get("skippedDiagrams")
        .cloned()
        .unwrap_or_else(|| json!([]));
    if json!(skipped) != want {
        return Some(format!(
            "skipped diagrams differ (rust {skipped:?}, ts {want})"
        ));
    }
    if let Some(n) = c.get("nest") {
        let mine = plan.nest.as_ref().map(|n| serde_json::to_value(n).unwrap());
        if mine.as_ref() != Some(n) {
            return Some(format!("nest info differs\n  rust: {mine:?}\n  ts:   {n}"));
        }
    }
    None
}

#[derive(Default)]
struct Stat {
    total: usize,
    same_plan: usize,
    both_refused: usize,
    diffs: Vec<String>,
}

#[test]
fn parity_with_typescript_planner() {
    let corpus: Value = serde_json::from_str(
        &std::fs::read_to_string(match std::env::var_os("PARITY_CORPUS") {
            Some(p) => PathBuf::from(p),
            None => repo().join("crates/sysml-core/tests/golden/plan/corpus.json"),
        })
        .unwrap(),
    )
    .unwrap();
    let mut projects: BTreeMap<String, Option<Project>> = BTreeMap::new();
    let mut with_diagrams: BTreeMap<String, Option<Project>> = BTreeMap::new();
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
        let diagram_files: Vec<LoadedDiagram> = corpus["diagrams"][name]
            .as_array()
            .map(|a| {
                a.iter()
                    .filter_map(|f| {
                        let rel = f.as_str()?;
                        let text = std::fs::read_to_string(repo().join(rel)).ok()?;
                        Some(LoadedDiagram::new(format!("file:///ws/{rel}"), text))
                    })
                    .collect()
            })
            .unwrap_or_default();
        if !diagram_files.is_empty() {
            with_diagrams.insert(
                name.clone(),
                ok.then(|| Project::new(&list, &Sidecar::default()).with_diagrams(diagram_files)),
            );
        }
        projects.insert(
            name.clone(),
            ok.then(|| Project::new(&list, &Sidecar::default())),
        );
    }
    let mut stats: BTreeMap<String, Stat> = BTreeMap::new();
    let mut skipped = 0;
    for c in corpus["cases"].as_array().unwrap() {
        let with = c["diagrams"].as_bool().unwrap_or(false);
        let Some(Some(p)) =
            (if with { &with_diagrams } else { &projects }).get(c["workspace"].as_str().unwrap())
        else {
            skipped += 1;
            continue;
        };
        let kind = format!(
            "{}{}",
            c["op"].as_str().unwrap(),
            if with { "+diagrams" } else { "" }
        );
        let s = stats.entry(kind).or_default();
        s.total += 1;
        let label = format!(
            "{} {} {} {}",
            c["workspace"].as_str().unwrap(),
            c["op"].as_str().unwrap(),
            c["target"]["qn"],
            c["args"]
        );
        if c["op"] == "previewFindReplace" {
            let mine = serde_json::to_value(
                p.preview_find_replace(&packages::preview_options(&c["args"])),
            )
            .unwrap();
            if mine == c["result"] {
                s.same_plan += 1;
            } else {
                s.diffs.push(format!(
                    "{label}: preview differs\n  rust: {mine}\n  ts:   {}",
                    c["result"]
                ));
            }
            continue;
        }
        let Some(op) = build_op(p, c) else {
            s.diffs
                .push(format!("{label}: element not found in Rust model"));
            continue;
        };
        if let Some(expect) = c.get("result") {
            // A read-only operation: the golden holds the report the TypeScript planner returned.
            let Op::DeleteImpact { id } = &op else {
                s.diffs
                    .push(format!("{label}: no replay for a result case"));
                continue;
            };
            let mine = p
                .delete_impact(id, &[])
                .map(|r| serde_json::to_value(r).unwrap())
                .unwrap_or(Value::Null);
            // The two counts for the editor's confirmation (ownedCount, deletedWith) are not in the TypeScript report.
            let mut mine = mine;
            if let Some(o) = mine["direct"].as_object_mut() {
                o.remove("ownedCount");
            }
            if let Some(o) = mine["indirect"].as_object_mut() {
                o.remove("deletedWith");
            }
            if mine == *expect {
                s.same_plan += 1;
            } else {
                s.diffs.push(format!(
                    "{label}: report differs\n  rust: {mine}\n  ts:   {expect}"
                ));
            }
            continue;
        }
        let got = p.plan(&op);
        let expect_ok = c["ok"].as_bool().unwrap();
        match (got, expect_ok) {
            (Err(_), false) => s.both_refused += 1,
            (Err(r), true) => s.diffs.push(format!(
                "{label}: Rust refused ({}), TypeScript planned",
                r.refused
            )),
            (Ok(_), false) => s.diffs.push(format!(
                "{label}: Rust planned, TypeScript refused ({})",
                c["reason"].as_str().unwrap_or("")
            )),
            (Ok(plan), true) => {
                let mut sorted = plan.edits.clone();
                sorted.sort_by(|a, b| (&a.uri, a.start, a.end).cmp(&(&b.uri, b.start, b.end)));
                let mine = serde_json::to_value(&sorted).unwrap();
                let theirs = &c["edits"];
                // `createOnly` is a Rust-side flag the TypeScript plan does not carry.
                let mut files = serde_json::to_value(&plan.new_files).unwrap();
                for f in files.as_array_mut().into_iter().flatten() {
                    if let Some(o) = f.as_object_mut() {
                        o.remove("createOnly");
                    }
                }
                let want_files = c.get("newFiles").cloned().unwrap_or_else(|| json!([]));
                let rem = plan.remaining_references.as_ref().map_or(
                    Value::Null,
                    |r| json!({"count": r.count, "unjudged": r.unjudged}),
                );
                if mine != *theirs {
                    s.diffs.push(format!(
                        "{label}: edits differ\n  rust: {mine}\n  ts:   {theirs}"
                    ));
                } else if files != want_files {
                    s.diffs.push(format!(
                        "{label}: new files differ\n  rust: {files}\n  ts:   {want_files}"
                    ));
                } else if let Some(d) = diagram_diff(&plan, c) {
                    s.diffs.push(format!("{label}: {d}"));
                } else if rem != c["remaining"]
                    || plan.unjudged != c["unjudged"].as_u64().unwrap() as usize
                {
                    s.diffs.push(format!("{label}: reference counts differ (rust remaining {rem}, unjudged {}; ts remaining {}, unjudged {})", plan.unjudged, c["remaining"], c["unjudged"]));
                } else {
                    s.same_plan += 1;
                }
            }
        }
    }
    let report = std::env::var_os("PARITY_REPORT").is_some();
    let mut total = 0;
    let mut matched = 0;
    for (k, s) in &stats {
        let m = s.same_plan + s.both_refused;
        total += s.total;
        matched += m;
        println!(
            "parity {k}: {m}/{} ({:.1}%), plans equal {}, both refused {}",
            s.total,
            100.0 * m as f64 / s.total as f64,
            s.same_plan,
            s.both_refused
        );
        if report {
            for d in &s.diffs {
                println!("  DIFF {d}");
            }
        }
    }
    println!("parity total: {matched}/{total}, skipped {skipped} (sources missing)");
    // Every remaining divergence is listed in plan_allow.json with the side believed correct; the
    // test fails on an unlisted divergence and on a stale entry.
    let allow_path = repo().join("crates/sysml-core/tests/golden/plan/plan_allow.json");
    let mut cases: Vec<String> = stats
        .values()
        .flat_map(|s| s.diffs.iter())
        .map(|d| d.split_once(": ").map_or(d.clone(), |x| x.0.to_string()))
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
            "unlisted divergences from the TypeScript planner: {unlisted:#?}"
        );
        assert!(
            stale.is_empty(),
            "stale plan_allow.json entries: {stale:#?}"
        );
        println!("parity allowlist: {} entries", allow.len());
    }
}

/// The planner's new text is in the formatter's layout (D230): every corpus operation is planned
/// on a formatted copy of its workspace, and formatting the edited files changes nothing.
/// Operations that take text away are left out: they may leave an empty body over two lines or a
/// blank line next to a brace, which the formatter then cleans up.
#[test]
fn plans_keep_formatted_files_formatted() {
    use sysml_core::format::{format_text, FormatOptions};
    let fmt = |uri: &str, text: &str| {
        let d = sysml_core::parser::Dialect::from_extension(uri.rsplit('.').next().unwrap_or(""));
        format_text(text, d, &FormatOptions::default()).ok()
    };
    let corpus: Value = serde_json::from_str(
        &std::fs::read_to_string(repo().join("crates/sysml-core/tests/golden/plan/corpus.json"))
            .unwrap(),
    )
    .unwrap();
    let mut projects: BTreeMap<String, Project> = BTreeMap::new();
    for (name, files) in corpus["workspaces"].as_object().unwrap() {
        let list: Option<Vec<SourceFile>> = files
            .as_array()
            .unwrap()
            .iter()
            .map(|f| {
                let rel = f.as_str()?;
                let text = std::fs::read_to_string(repo().join(rel)).ok()?;
                let uri = format!("file:///ws/{rel}");
                Some(SourceFile {
                    text: fmt(&uri, &text).unwrap_or(text),
                    uri,
                    file: rel.to_string(),
                })
            })
            .collect();
        if let Some(l) = list {
            projects.insert(name.clone(), Project::new(&l, &Sidecar::default()));
        }
    }
    let mut bad: BTreeMap<String, Vec<String>> = BTreeMap::new();
    let mut checked = 0;
    for c in corpus["cases"].as_array().unwrap() {
        let op_name = c["op"].as_str().unwrap();
        let removes = op_name.starts_with("remove")
            || op_name.starts_with("delete")
            || matches!(op_name, "moveMember" | "exportPackage")
            || (op_name == "setVariant" && c["args"]["variantRef"].is_null());
        if c["args"]["decl"].is_string() || op_name == "previewFindReplace" || removes {
            continue;
        }
        let Some(p) = projects.get(c["workspace"].as_str().unwrap()) else {
            continue;
        };
        let Some(plan) = build_op(p, c).and_then(|op| p.plan(&op).ok()) else {
            continue;
        };
        let mut texts: Vec<(String, String)> = Vec::new();
        for d in &p.docs {
            let es: Vec<_> = plan.edits.iter().filter(|e| e.uri == d.uri).collect();
            if !es.is_empty() && fmt(&d.uri, &d.text).as_ref() == Some(&d.text) {
                texts.push((
                    d.uri.clone(),
                    sysml_core::edit::apply_edits(&d.text, &es).unwrap(),
                ));
            }
        }
        for f in &plan.new_files {
            texts.push((f.uri.clone(), f.text.clone()));
        }
        for (uri, text) in texts {
            let Some(out) = fmt(&uri, &text) else {
                continue;
            };
            checked += 1;
            if out != text {
                let at = out
                    .lines()
                    .zip(text.lines())
                    .position(|(a, b)| a != b)
                    .unwrap_or(0);
                let show = |s: &str| {
                    s.lines()
                        .skip(at.saturating_sub(1))
                        .take(3)
                        .collect::<Vec<_>>()
                        .join("\n    ")
                };
                bad.entry(op_name.to_string()).or_default().push(format!(
                    "{} {}\n  planner:\n    {}\n  formatter:\n    {}",
                    c["target"]["qn"],
                    c["args"],
                    show(&text),
                    show(&out)
                ));
            }
        }
    }
    println!("{checked} edited files checked");
    let list: Vec<String> = bad
        .iter()
        .map(|(op, v)| {
            format!(
                "{op}: {} files\n{}",
                v.len(),
                v[..v.len().min(3)].join("\n")
            )
        })
        .collect();
    assert!(list.is_empty(), "{}", list.join("\n"));
}
