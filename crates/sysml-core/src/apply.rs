//! `apply --ops` (D163): many tool operations as one all-or-nothing transaction over one
//! snapshot. Each operation is planned on the result of the previous ones; nothing here touches
//! the disk, the caller writes [`Applied::files`] only when every operation succeeded.

use crate::edit::{
    apply_edits, source_of, Dependents, DiagramUpdate, FollowReport, LoadedDiagram, NewFile, Plan,
    Project, SourceFile, TextEdit,
};
use crate::ids::Sidecar;
use crate::tools::{self, ToolContext};
use serde_json::Value;
use std::collections::BTreeMap;

/// One operation of the list: `{ "tool": NAME, "args": {...} }`.
#[derive(Debug, Clone, PartialEq)]
pub struct Op {
    pub tool: String,
    pub args: Value,
}

/// Read the operation list of the JSON file text. Every problem with the list itself (not JSON,
/// not a list, an entry without `tool`, an unknown or MCP-only tool) is a usage error.
pub fn parse_ops(text: &str) -> Result<Vec<Op>, String> {
    let v: Value = serde_json::from_str(text)
        .map_err(|e| format!("The operations are not valid JSON: {e}"))?;
    let list = v
        .as_array()
        .ok_or("The operations must be a JSON list of { \"tool\": NAME, \"args\": {...} }.")?;
    if list.is_empty() {
        return Err("The operation list is empty.".into());
    }
    let mut out = Vec::new();
    for (i, o) in list.iter().enumerate() {
        let tool = o
            .get("tool")
            .and_then(Value::as_str)
            .ok_or_else(|| format!("Operation {}: `tool` (a tool name) is required.", i + 1))?;
        if !tools::CORE_TOOLS.contains(&tool) {
            return Err(format!(
                "Operation {}: unknown or MCP-only tool \"{tool}\". Valid names: {}.",
                i + 1,
                tools::CORE_TOOLS.join(", ")
            ));
        }
        let args = o
            .get("args")
            .cloned()
            .unwrap_or_else(|| Value::Object(Default::default()));
        if !args.is_object() {
            return Err(format!("Operation {}: `args` must be an object.", i + 1));
        }
        out.push(Op {
            tool: tool.to_string(),
            args,
        });
    }
    Ok(out)
}

/// The result of one operation that ran.
#[derive(Debug, Clone, PartialEq)]
pub struct OpResult {
    /// 1-based position in the list.
    pub index: usize,
    pub tool: String,
    pub summary: String,
    pub output: Value,
}

/// The operation that failed; nothing was changed.
#[derive(Debug, Clone, PartialEq)]
pub struct OpFailure {
    /// 1-based position in the list.
    pub index: usize,
    pub tool: String,
    pub error: String,
}

/// A transaction that succeeded: the final text of every file it changed or created (URI and
/// text, sorted by URI).
#[derive(Debug, Clone, PartialEq)]
pub struct Applied {
    pub results: Vec<OpResult>,
    pub files: Vec<(String, String)>,
    /// The sidecar of the final state: the IDs the operations minted or kept. Save this one, not
    /// a reconcile of the old sidecar, so a diagram written in the transaction still resolves.
    pub sidecar: Sidecar,
    /// The whole transaction as one plan for a client that applies it (one minimal text edit per
    /// changed source file, version 1 diagram updates, new files).
    pub plan: Plan,
    /// What the open projects that depend on the edited one changed or lost (D247).
    pub followed: Vec<FollowReport>,
    /// An operation renamed or deleted an element, which projects that depend on this one follow.
    pub follows: bool,
}

/// The one-edit text change from `old` to `new` (common prefix and suffix trimmed, byte offsets).
fn minimal_edit(uri: &str, old: &str, new: &str) -> TextEdit {
    let mut s = old
        .bytes()
        .zip(new.bytes())
        .take_while(|(a, b)| a == b)
        .count();
    while !old.is_char_boundary(s) || !new.is_char_boundary(s) {
        s -= 1;
    }
    let max = old.len().min(new.len()) - s;
    let mut e = old
        .bytes()
        .rev()
        .zip(new.bytes().rev())
        .take(max)
        .take_while(|(a, b)| a == b)
        .count();
    while !old.is_char_boundary(old.len() - e) || !new.is_char_boundary(new.len() - e) {
        e -= 1;
    }
    TextEdit {
        uri: uri.to_string(),
        start: s,
        end: old.len() - e,
        new_text: new[s..new.len() - e].to_string(),
    }
}

fn is_diagram(uri: &str) -> bool {
    uri.ends_with(".sysmld") || crate::diagram_list::is_list(uri)
}

struct State {
    root_uri: String,
    sources: Vec<SourceFile>,
    /// Files of dependency projects: indexed, never edited.
    dependencies: Vec<SourceFile>,
    diagrams: Vec<(String, String)>,
}

impl State {
    fn has(&self, uri: &str) -> bool {
        self.sources.iter().any(|f| f.uri == uri) || self.diagrams.iter().any(|d| d.0 == uri)
    }

    fn put(&mut self, uri: &str, text: &str) {
        if is_diagram(uri) {
            match self.diagrams.iter_mut().find(|d| d.0 == uri) {
                Some(d) => d.1 = text.to_string(),
                None => self.diagrams.push((uri.to_string(), text.to_string())),
            }
        } else {
            match self.sources.iter_mut().find(|f| f.uri == uri) {
                Some(f) => f.text = text.to_string(),
                None => self.sources.push(SourceFile {
                    uri: uri.to_string(),
                    file: uri.strip_prefix(&self.root_uri).unwrap_or(uri).to_string(),
                    text: text.to_string(),
                }),
            }
        }
    }

    fn text(&self, uri: &str) -> Option<&str> {
        self.sources
            .iter()
            .find(|f| f.uri == uri)
            .map(|f| f.text.as_str())
            .or_else(|| {
                self.diagrams
                    .iter()
                    .find(|d| d.0 == uri)
                    .map(|d| d.1.as_str())
            })
    }

    /// Apply a plan to the in-memory files.
    fn apply(&mut self, plan: &Plan) -> Result<(), String> {
        let mut uris: Vec<&str> = plan.edits.iter().map(|e| e.uri.as_str()).collect();
        uris.sort();
        uris.dedup();
        for uri in uris {
            if self.dependencies.iter().any(|f| f.uri == uri) {
                return Err(format!(
                    "{} belongs to a dependency project and cannot be edited.",
                    uri.strip_prefix(&self.root_uri).unwrap_or(uri)
                ));
            }
            let old = self
                .text(uri)
                .ok_or_else(|| format!("The plan edits {uri}, which is not in the workspace."))?
                .to_string();
            let edits: Vec<&TextEdit> = plan.edits.iter().filter(|e| e.uri == uri).collect();
            let new = apply_edits(&old, &edits)?;
            self.put(uri, &new);
        }
        for f in &plan.new_files {
            if f.create_only && self.has(&f.uri) {
                return Err(format!(
                    "{} already exists.",
                    f.uri.strip_prefix(&self.root_uri).unwrap_or(&f.uri)
                ));
            }
            self.put(&f.uri, &f.text);
        }
        for d in &plan.diagram_updates {
            self.put(&d.uri, &d.text);
        }
        Ok(())
    }

    fn project(&self, sidecar: &Sidecar) -> Project {
        let files: Vec<SourceFile> = self
            .sources
            .iter()
            .map(|f| SourceFile {
                uri: f.uri.clone(),
                file: f.file.clone(),
                text: f.text.clone(),
            })
            .collect();
        Project::new(&files, sidecar)
            .with_dependencies(self.dependencies.clone())
            .with_diagrams(
                self.diagrams
                    .iter()
                    .map(|d| LoadedDiagram::new(d.0.clone(), d.1.clone()))
                    .collect(),
            )
    }
}

/// Run `ops` in order on the snapshot (`sources`, `diagrams` as (uri, text), `root_uri` the
/// workspace folder with a trailing slash, `sidecar` the stored IDs). The first operation that
/// fails stops the run with its 1-based index and error; the snapshot is then simply dropped.
pub fn run_ops(
    root_uri: &str,
    sources: Vec<SourceFile>,
    dependencies: Vec<SourceFile>,
    diagrams: Vec<(String, String)>,
    sidecar: &Sidecar,
    ops: &[Op],
    trusted: bool,
) -> Result<Applied, OpFailure> {
    run_ops_following(
        root_uri,
        sources,
        dependencies,
        diagrams,
        sidecar,
        ops,
        trusted,
        None,
    )
}

/// `run_ops` that also keeps the open projects depending on this one in step: each operation's plan
/// is followed in `dependents` (a rename or delete changes their files too), and a dependent that
/// cannot follow fails the operation, naming itself (D247).
#[allow(clippy::too_many_arguments)]
pub fn run_ops_following(
    root_uri: &str,
    sources: Vec<SourceFile>,
    dependencies: Vec<SourceFile>,
    diagrams: Vec<(String, String)>,
    sidecar: &Sidecar,
    ops: &[Op],
    trusted: bool,
    mut dependents: Option<Dependents>,
) -> Result<Applied, OpFailure> {
    let original: BTreeMap<String, String> = sources
        .iter()
        .map(|f| (f.uri.clone(), f.text.clone()))
        .chain(diagrams.iter().cloned())
        .collect();
    let mut st = State {
        root_uri: root_uri.to_string(),
        sources,
        dependencies,
        diagrams,
    };
    let mut sc = sidecar.clone();
    let mut results = Vec::new();
    let mut follows = false;
    for (i, op) in ops.iter().enumerate() {
        let fail = |error: String| OpFailure {
            index: i + 1,
            tool: op.tool.clone(),
            error,
        };
        let project = st.project(&sc);
        let ctx = ToolContext {
            project: &project,
            trusted,
        };
        let out = tools::call(&ctx, &op.tool, &op.args);
        if out.result.is_error {
            return Err(fail(out.result.text));
        }
        let output = out
            .result
            .structured()
            .unwrap_or_else(|| Value::Object(Default::default()));
        let summary = output
            .get("description")
            .and_then(Value::as_str)
            .or_else(|| output.get("text").and_then(Value::as_str))
            .unwrap_or("done")
            .to_string();
        let next_sc = project.sidecar().clone();
        if let Some(plan) = &out.plan {
            drop(project);
            st.apply(plan).map_err(fail)?;
            follows |= !plan.follows.is_empty();
            if let Some(d) = dependents.as_mut() {
                d.step(plan).map_err(|r| fail(r.refused))?;
            }
        }
        sc = next_sc;
        results.push(OpResult {
            index: i + 1,
            tool: op.tool.clone(),
            summary,
            output,
        });
    }
    let final_sidecar = st.project(&sc).sidecar().clone();
    let mut files: Vec<(String, String)> = st
        .sources
        .iter()
        .map(|f| (f.uri.clone(), f.text.clone()))
        .chain(st.diagrams.iter().cloned())
        .filter(|(u, t)| original.get(u) != Some(t))
        .collect();
    files.sort();
    let mut plan = Plan {
        description: format!("{} operations", results.len()),
        ..Plan::default()
    };
    for (uri, text) in &files {
        match original.get(uri) {
            Some(old) if is_diagram(uri) => {
                plan.diagram_updates.push(DiagramUpdate {
                    uri: uri.clone(),
                    text: text.clone(),
                });
                plan.sources.push(source_of(uri, old));
            }
            Some(old) => {
                plan.edits.push(minimal_edit(uri, old, text));
                plan.sources.push(source_of(uri, old));
            }
            None => plan.new_files.push(NewFile {
                uri: uri.clone(),
                text: text.clone(),
                create_only: true,
            }),
        }
    }
    let mut followed = Vec::new();
    if let Some(d) = dependents {
        let done = d.finish();
        done.merge_into(&mut plan);
        files.extend(done.files);
        files.sort();
        followed = done.reports;
    }
    Ok(Applied {
        results,
        files,
        sidecar: final_sidecar,
        plan,
        followed,
        follows,
    })
}
