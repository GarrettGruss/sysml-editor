//! Following a rename or a delete in the open projects that depend on the edited one (design D247).
//!
//! The own project plans as always. Each dependent then scans its own files for references to the
//! element (the element is found in the dependency's text by its position), takes only edits to its
//! own files, and refuses the whole change, naming itself, when a name would resolve to something
//! else. The core holds no state: the caller hands in the dependents' texts and gets edits back.

use super::delete::delete_edit;
use super::delete_impact::{position, Location};
use super::diagrams;
use super::refscan::scan_references;
use super::rename::{
    attach_rename_diagrams, check_resolution_preserved, unjudged_in_specializing_scope,
    with_implicit_redefiners,
};
use super::{
    apply_edits, refuse, source_of, DiagramUpdate, Followable, LoadedDiagram, Plan, PlanSource,
    Project, Refused, SourceFile, TextEdit,
};
use crate::ids::Sidecar;
use crate::model::names::quote_name;
use crate::workspace::Eid;
use serde::Serialize;
use std::collections::HashSet;

/// One open project that depends on the edited one, as the server holds it.
#[derive(Clone)]
pub struct DependentInput {
    pub name: String,
    pub root: String,
    /// Its own files.
    pub sources: Vec<SourceFile>,
    /// Files it holds that are not its own: the edited project's, others', libraries.
    pub dependencies: Vec<SourceFile>,
    /// Its diagram files (uri, text).
    pub diagrams: Vec<(String, String)>,
    pub sidecar: Sidecar,
}

/// What one dependent did with a plan.
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize)]
pub struct FollowReport {
    pub name: String,
    pub root: String,
    /// Rename: references that were updated.
    pub references: usize,
    /// Delete: uses that stay behind unresolved.
    pub uses: usize,
    /// Delete: imports of the element that are removed.
    pub imports: usize,
    /// Mentions that could not be judged.
    pub unjudged: usize,
    /// Where the first uses are (delete).
    #[serde(skip_serializing_if = "Vec::is_empty")]
    pub locations: Vec<Location>,
}

/// The result for one dependent of a followed plan.
pub(super) struct Part {
    edits: Vec<TextEdit>,
    diagram_updates: Vec<DiagramUpdate>,
    references: usize,
    uses: usize,
    imports: usize,
    unjudged: usize,
    locations: Vec<Location>,
}

struct State {
    input: DependentInput,
    original: Vec<(String, String)>,
    original_diagrams: Vec<(String, String)>,
    report: FollowReport,
}

impl State {
    fn project(&self) -> Project {
        Project::new(&self.input.sources, &self.input.sidecar)
            .with_dependencies(self.input.dependencies.clone())
            .with_diagrams(
                self.input
                    .diagrams
                    .iter()
                    .map(|d| LoadedDiagram::new(d.0.clone(), d.1.clone()))
                    .collect(),
            )
    }
}

/// The dependents of one edit, followed step by step: each step keeps their texts current for the next.
pub struct Dependents {
    list: Vec<State>,
}

/// The edits of all dependents after the last step.
#[derive(Debug, Clone, Default)]
pub struct Followed {
    pub edits: Vec<TextEdit>,
    pub diagram_updates: Vec<DiagramUpdate>,
    /// The texts the edits were planned against.
    pub sources: Vec<PlanSource>,
    /// Final text of every changed file (uri, text).
    pub files: Vec<(String, String)>,
    pub reports: Vec<FollowReport>,
}

impl Followed {
    /// Put the dependents' changes into the plan of the edited project: one plan, one undo.
    pub fn merge_into(&self, plan: &mut Plan) {
        plan.edits.extend(self.edits.iter().cloned());
        plan.diagram_updates
            .extend(self.diagram_updates.iter().cloned());
        plan.sources.extend(self.sources.iter().cloned());
        for r in &self.reports {
            if r.references > 0 {
                plan.description = format!(
                    "{}; {} reference{} in project {}",
                    plan.description,
                    r.references,
                    if r.references == 1 { "" } else { "s" },
                    r.name
                );
            }
            if r.imports > 0 {
                plan.description = format!(
                    "{}; {} import{} in project {}",
                    plan.description,
                    r.imports,
                    if r.imports == 1 { "" } else { "s" },
                    r.name
                );
            }
        }
    }
}

impl Dependents {
    pub fn new(inputs: Vec<DependentInput>) -> Dependents {
        Dependents {
            list: inputs
                .into_iter()
                .map(|input| State {
                    original: input
                        .sources
                        .iter()
                        .map(|f| (f.uri.clone(), f.text.clone()))
                        .collect(),
                    original_diagrams: input.diagrams.clone(),
                    report: FollowReport {
                        name: input.name.clone(),
                        root: input.root.clone(),
                        ..FollowReport::default()
                    },
                    input,
                })
                .collect(),
        }
    }

    pub fn is_empty(&self) -> bool {
        self.list.is_empty()
    }

    /// Follow one plan of the edited project. Refused, naming the project, when one dependent cannot
    /// follow safely; the caller then drops everything.
    pub fn step(&mut self, plan: &Plan) -> Result<(), Refused> {
        for i in 0..self.list.len() {
            let st = &mut self.list[i];
            for f in &plan.follows {
                let part = {
                    let p = st.project();
                    match f {
                        Followable::Rename {
                            uri,
                            name_start,
                            new_name,
                        } => p.follow_rename(uri, *name_start, new_name, &plan.edits),
                        Followable::Delete { uri, start, end } => {
                            p.follow_delete(uri, *start, *end)
                        }
                    }
                    .map_err(|e| Refused {
                        refused: format!(
                            "Project {} cannot follow: {} Nothing was changed.",
                            st.input.name,
                            e.refused.trim_end_matches(" Nothing was changed.")
                        ),
                    })?
                };
                let Some(part) = part else { continue };
                apply_to_sources(&mut st.input.sources, &part.edits)?;
                for u in part.diagram_updates {
                    match st.input.diagrams.iter_mut().find(|d| d.0 == u.uri) {
                        Some(d) => d.1 = u.text,
                        None => st.input.diagrams.push((u.uri, u.text)),
                    }
                }
                st.report.references += part.references;
                st.report.uses += part.uses;
                st.report.imports += part.imports;
                st.report.unjudged += part.unjudged;
                if st.report.locations.len() < 50 {
                    st.report.locations.extend(part.locations);
                    st.report.locations.truncate(50);
                }
            }
            // The edited project's files, as they are after the plan.
            let mut uris: Vec<&str> = plan.edits.iter().map(|e| e.uri.as_str()).collect();
            uris.sort();
            uris.dedup();
            for uri in uris {
                let Some(dep) = st.input.dependencies.iter_mut().find(|d| d.uri == uri) else {
                    continue;
                };
                let es: Vec<&TextEdit> = plan.edits.iter().filter(|e| e.uri == uri).collect();
                dep.text = apply_edits(&dep.text, &es).map_err(|e| Refused { refused: e })?;
            }
            // Another dependent that holds a changed file of this one sees its new text.
            let changed: Vec<(String, String)> = st
                .input
                .sources
                .iter()
                .map(|f| (f.uri.clone(), f.text.clone()))
                .collect();
            for (j, other) in self.list.iter_mut().enumerate() {
                if j == i {
                    continue;
                }
                for (uri, text) in &changed {
                    if let Some(dep) = other.input.dependencies.iter_mut().find(|d| d.uri == *uri) {
                        dep.text = text.clone();
                    }
                }
            }
        }
        Ok(())
    }

    /// The edits against the texts the dependents started with.
    pub fn finish(self) -> Followed {
        let mut out = Followed::default();
        for st in self.list {
            for f in &st.input.sources {
                let Some((_, old)) = st.original.iter().find(|o| o.0 == f.uri) else {
                    continue;
                };
                if *old == f.text {
                    continue;
                }
                out.edits.push(minimal_edit(&f.uri, old, &f.text));
                out.sources.push(source_of(&f.uri, old));
                out.files.push((f.uri.clone(), f.text.clone()));
            }
            for d in &st.input.diagrams {
                let Some((_, old)) = st.original_diagrams.iter().find(|o| o.0 == d.0) else {
                    continue;
                };
                if *old == d.1 {
                    continue;
                }
                out.diagram_updates.push(DiagramUpdate {
                    uri: d.0.clone(),
                    text: d.1.clone(),
                });
                out.sources.push(source_of(&d.0, old));
                out.files.push((d.0.clone(), d.1.clone()));
            }
            if st.report.references + st.report.uses + st.report.imports + st.report.unjudged > 0 {
                out.reports.push(st.report);
            }
        }
        out
    }

    /// What a delete would leave behind in each dependent, without planning anything.
    pub fn preview_delete(
        inputs: Vec<DependentInput>,
        uri: &str,
        start: usize,
        end: usize,
    ) -> Vec<FollowReport> {
        let mut out = Vec::new();
        for input in inputs {
            let st = Dependents::new(vec![input]).list.remove(0);
            if let Ok(Some(part)) = st.project().follow_delete(uri, start, end) {
                out.push(FollowReport {
                    uses: part.uses,
                    imports: part.imports,
                    unjudged: part.unjudged,
                    locations: part.locations,
                    ..st.report
                });
            }
        }
        out
    }
}

fn apply_to_sources(sources: &mut [SourceFile], edits: &[TextEdit]) -> Result<(), Refused> {
    let mut uris: Vec<&str> = edits.iter().map(|e| e.uri.as_str()).collect();
    uris.sort();
    uris.dedup();
    for uri in uris {
        let Some(f) = sources.iter_mut().find(|f| f.uri == uri) else {
            continue;
        };
        let es: Vec<&TextEdit> = edits.iter().filter(|e| e.uri == uri).collect();
        f.text = apply_edits(&f.text, &es).map_err(|e| Refused { refused: e })?;
    }
    Ok(())
}

/// The one edit from `old` to `new` (common start and end trimmed, byte offsets).
pub(super) fn minimal_edit(uri: &str, old: &str, new: &str) -> TextEdit {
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

impl Project {
    /// The element of a dependency file that starts at `start` (a name or a whole span), when the
    /// file is held as a dependency here, not as an own file.
    fn dependency_slot(&self, uri: &str) -> Option<u32> {
        let slot = self.ws.slot_of(uri)?;
        (!self.ws.is_library_doc(slot) && !self.docs.iter().any(|d| d.slot == slot)).then_some(slot)
    }

    /// The edits of this project that follow a rename in a dependency it holds: its references to the
    /// element, its diagram files. `None` when the file is not held here. `dep_edits` are the edits of
    /// the plan (declarations included); the new texts of the dependency files are checked against.
    pub(super) fn follow_rename(
        &self,
        uri: &str,
        name_start: usize,
        new_name: &str,
        dep_edits: &[TextEdit],
    ) -> Result<Option<Part>, Refused> {
        let Some(slot) = self.dependency_slot(uri) else {
            return Ok(None);
        };
        let Some(i) =
            self.ws.tree(slot).elements.iter().position(|e| {
                !e.name_implicit && e.name_span.is_some_and(|s| s.start == name_start)
            })
        else {
            return Ok(None);
        };
        let element = Eid {
            doc: slot,
            el: i as u32,
        };
        let el = self.el(element);
        let Some(qn) = el.qualified_name.clone() else {
            return Ok(None);
        };
        let mut decls: Vec<Eid> = self
            .ws
            .with_qualified_name(&qn)
            .into_iter()
            .filter(|d| !self.ws.is_library(*d) && !self.docs.iter().any(|x| x.slot == d.doc))
            .collect();
        if !decls.contains(&element) {
            decls.push(element);
        }
        let targets = with_implicit_redefiners(self, &decls);
        let scan = scan_references(self, &targets, false);
        if let Some(msg) = unjudged_in_specializing_scope(self, &scan, &decls) {
            return refuse(msg);
        }
        let quoted = quote_name(new_name);
        let mut edits: Vec<TextEdit> = Vec::new();
        let mut seen = HashSet::new();
        for r in &scan.replacements {
            let u = &self.docs[r.doc].uri;
            if seen.insert((u.clone(), r.tok.start)) {
                edits.push(TextEdit {
                    uri: u.clone(),
                    start: r.tok.start,
                    end: r.tok.end,
                    new_text: quoted.clone(),
                });
            }
        }
        let mut texts = self.validate(&edits)?;
        // What the dependency's files read after the plan.
        let mut all = edits.clone();
        let mut dep_uris: Vec<&str> = dep_edits
            .iter()
            .filter(|e| self.dependencies.iter().any(|d| d.uri == e.uri))
            .map(|e| e.uri.as_str())
            .collect();
        dep_uris.sort();
        dep_uris.dedup();
        for u in dep_uris {
            let Some(dep) = self.dependencies.iter().find(|d| d.uri == u) else {
                continue;
            };
            let es: Vec<&TextEdit> = dep_edits.iter().filter(|e| e.uri == u).collect();
            let new = apply_edits(&dep.text, &es).map_err(|e| Refused { refused: e })?;
            texts.insert(u.to_string(), new);
            all.extend(es.into_iter().cloned());
        }
        check_resolution_preserved(self, &all, &texts, None)?;
        let mut plan = Plan::default();
        attach_rename_diagrams(&mut plan, self, &scan, Some(&qn), new_name);
        if !self.diagrams.is_empty() {
            let old_segs = crate::model::names::split_qualified(&qn);
            let mut new_segs = old_segs[..old_segs.len() - 1].to_vec();
            new_segs.push(new_name.to_string());
            diagrams::attach_v2_hints(&mut plan, self, &old_segs, &new_segs);
        }
        Ok(Some(Part {
            references: scan.replacements.len(),
            unjudged: scan.unjudged.len(),
            edits,
            diagram_updates: plan.diagram_updates,
            uses: 0,
            imports: 0,
            locations: Vec::new(),
        }))
    }

    /// What deleting the element that spans `start..end` of a dependency file leaves in this
    /// project: its imports of the element are removed, its other uses stay behind unresolved.
    pub(super) fn follow_delete(
        &self,
        uri: &str,
        start: usize,
        end: usize,
    ) -> Result<Option<Part>, Refused> {
        let Some(slot) = self.dependency_slot(uri) else {
            return Ok(None);
        };
        let tree = self.ws.tree(slot);
        let inside = |e: Eid| {
            e.doc == slot && {
                let s = tree.elements[e.el as usize].span;
                s.start >= start && s.end <= end
            }
        };
        let targets: Vec<Eid> = tree
            .elements
            .iter()
            .enumerate()
            .filter(|(_, e)| e.name.is_some() && e.span.start >= start && e.span.end <= end)
            .map(|(i, _)| Eid {
                doc: slot,
                el: i as u32,
            })
            .collect();
        if targets.is_empty() {
            return Ok(None);
        }
        let scan = scan_references(self, &targets, true);
        let mut import_set: Vec<Eid> = Vec::new();
        for r in &scan.replacements {
            if self.el(r.holder).kind == "import" && !import_set.contains(&r.holder) {
                import_set.push(r.holder);
            }
        }
        let still_resolves = |imp: Eid| {
            let Some(t) = self.el(imp).import_info.as_ref().map(|i| i.target.clone()) else {
                return false;
            };
            targets.iter().any(|&x| {
                let Some(qn) = &self.el(x).qualified_name else {
                    return false;
                };
                (*qn == t || qn.ends_with(&format!("::{t}")))
                    && self
                        .ws
                        .with_qualified_name(qn)
                        .into_iter()
                        .any(|o| !inside(o))
            })
        };
        let imports: Vec<Eid> = import_set
            .into_iter()
            .filter(|&i| !still_resolves(i))
            .collect();
        let mut seen = HashSet::new();
        let mut uses = 0;
        let mut locations = Vec::new();
        for r in &scan.replacements {
            if self.el(r.holder).kind == "import" {
                continue;
            }
            if seen.insert((r.doc, r.run_start)) {
                uses += 1;
                if locations.len() < 50 {
                    let d = &self.docs[r.doc];
                    let (line, column) = position(&d.text, r.tok.start);
                    locations.push(Location {
                        uri: d.uri.clone(),
                        line,
                        column,
                    });
                }
            }
        }
        let mut raw: Vec<TextEdit> = Vec::new();
        for imp in &imports {
            if let Some(d) = self.doc_of(*imp) {
                raw.push(delete_edit(d, imp.el as usize)?);
            }
        }
        raw.sort_by(|a, b| (a.uri.as_str(), a.start).cmp(&(b.uri.as_str(), b.start)));
        let mut edits: Vec<TextEdit> = Vec::new();
        for e in raw {
            match edits.last_mut() {
                Some(last) if last.uri == e.uri && e.start <= last.end => {
                    last.end = last.end.max(e.end)
                }
                _ => edits.push(e),
            }
        }
        if !edits.is_empty() {
            self.validate(&edits)?;
        }
        Ok(Some(Part {
            edits,
            diagram_updates: Vec::new(),
            references: 0,
            uses,
            imports: imports.len(),
            unjudged: scan.unjudged.len(),
            locations,
        }))
    }

    /// The deleted element as a dependent follows it.
    pub fn follow_of_delete(&self, id: &str) -> Option<Followable> {
        let e = self.eid_of_id(id)?;
        let el = self.el(e);
        Some(Followable::Delete {
            uri: self.ws.uri(e.doc).to_string(),
            start: el.span.start,
            end: el.span.end,
        })
    }
}
