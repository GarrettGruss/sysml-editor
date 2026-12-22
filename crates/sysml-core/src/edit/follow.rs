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
    check_resolution_preserved, collides_with, is_namespace, location,
    unjudged_in_specializing_scope, with_implicit_redefiners,
};
use super::text::is_name;
use super::{
    apply_edits, refuse, source_of, DiagramUpdate, Followable, LoadedDiagram, Plan, PlanSource,
    Project, Refused, RenamedName, SourceFile, TextEdit,
};
use crate::ids::Sidecar;
use crate::model::names::{quote_name, unquote_name};
use crate::workspace::Eid;
use serde::Serialize;
use std::collections::{HashMap, HashSet};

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
    /// Where the first uses (delete) or the first mentions that could not be judged (rename) are.
    #[serde(skip_serializing_if = "Vec::is_empty")]
    pub locations: Vec<Location>,
    /// Delete: diagram files that show the element; its nodes stay there, unresolved.
    #[serde(skip_serializing_if = "Vec::is_empty")]
    pub diagrams: Vec<String>,
    /// Files that hold the name but have syntax errors: they were not examined and not changed.
    #[serde(rename = "filesNotExamined", skip_serializing_if = "Vec::is_empty")]
    pub not_examined: Vec<String>,
    /// Diagram files that could not be read and were not updated.
    #[serde(rename = "skippedDiagrams", skip_serializing_if = "Vec::is_empty")]
    pub skipped_diagrams: Vec<String>,
}

impl FollowReport {
    /// Add what one more step did.
    fn add(&mut self, r: FollowReport) {
        self.references += r.references;
        self.uses += r.uses;
        self.imports += r.imports;
        self.unjudged += r.unjudged;
        self.locations.extend(r.locations);
        self.locations.truncate(MAX_LOCATIONS);
        for (all, more) in [
            (&mut self.diagrams, r.diagrams),
            (&mut self.not_examined, r.not_examined),
            (&mut self.skipped_diagrams, r.skipped_diagrams),
        ] {
            for u in more {
                if !all.contains(&u) {
                    all.push(u);
                }
            }
        }
    }

    /// Whether the dependent has nothing to do with the change.
    fn is_empty(&self) -> bool {
        self.references + self.uses + self.imports + self.unjudged == 0
            && self.diagrams.is_empty()
            && self.not_examined.is_empty()
            && self.skipped_diagrams.is_empty()
    }
}

const MAX_LOCATIONS: usize = 50;

/// The result for one dependent of a followed plan.
pub(super) struct Part {
    edits: Vec<TextEdit>,
    diagram_updates: Vec<DiagramUpdate>,
    /// What the lists in the dependent could not follow.
    diagram_list_notes: Vec<String>,
    report: FollowReport,
}

struct State {
    input: DependentInput,
    original: Vec<(String, String)>,
    original_diagrams: Vec<(String, String)>,
    notes: Vec<String>,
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
    /// What the `diagrams.toml` lists of the dependents could not follow, each naming its project.
    pub diagram_list_notes: Vec<String>,
}

impl Followed {
    /// Put the dependents' changes into the plan of the edited project: one plan, one undo.
    pub fn merge_into(&self, plan: &mut Plan) {
        plan.edits.extend(self.edits.iter().cloned());
        plan.diagram_updates
            .extend(self.diagram_updates.iter().cloned());
        plan.sources.extend(self.sources.iter().cloned());
        plan.diagram_list_notes
            .extend(self.diagram_list_notes.iter().cloned());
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
                    notes: Vec::new(),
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
        for f in &plan.follows {
            // Every dependent is planned against the texts before the step, so a name that reaches
            // it through another dependent (an import, a redefinition there) still resolves; the
            // edits of those before it are what its copies of their files read afterwards.
            let mut done: Vec<TextEdit> = match f {
                Followable::Rename { edits, .. } => edits.clone(),
                Followable::Delete { .. } | Followable::Move { .. } => Vec::new(),
            };
            let mut moved: Vec<TextEdit> = Vec::new();
            for st in &mut self.list {
                let part = {
                    let p = st.project();
                    match f {
                        Followable::Rename { names, .. } => p.follow_rename(names, &done),
                        Followable::Delete { uri, start, end } => {
                            p.follow_delete(uri, *start, *end)
                        }
                        Followable::Move { uri, start, end } => {
                            p.follow_delete(uri, *start, *end).map(|part| {
                                // Nothing is edited there: what stays behind is reported.
                                part.map(|mut part| {
                                    part.edits.clear();
                                    part.diagram_updates.clear();
                                    part.diagram_list_notes.clear();
                                    part.report.uses += part.report.imports;
                                    part.report.imports = 0;
                                    part
                                })
                            })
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
                st.report.add(part.report);
                st.notes.extend(
                    part.diagram_list_notes
                        .into_iter()
                        .map(|n| format!("In project {}: {n}", st.input.name)),
                );
                done.extend(part.edits.iter().cloned());
                moved.extend(part.edits);
            }
            // The other dependents' copies of the files that changed.
            for st in &mut self.list {
                apply_to_sources(&mut st.input.dependencies, &moved)?;
            }
        }
        // The edited project's files, as they are after the plan.
        for st in &mut self.list {
            apply_to_sources(&mut st.input.dependencies, &plan.edits)?;
            for n in &plan.new_files {
                if is_model_file(&n.uri) && !st.input.dependencies.iter().any(|d| d.uri == n.uri) {
                    st.input.dependencies.push(SourceFile {
                        uri: n.uri.clone(),
                        file: n.uri.clone(),
                        text: n.text.clone(),
                    });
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
            out.diagram_list_notes.extend(st.notes);
            if !st.report.is_empty() {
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
            let mut st = Dependents::new(vec![input]).list.remove(0);
            if let Ok(Some(part)) = st.project().follow_delete(uri, start, end) {
                st.report.add(part.report);
                if !st.report.is_empty() {
                    out.push(st.report);
                }
            }
        }
        out
    }
}

fn is_model_file(uri: &str) -> bool {
    uri.ends_with(".sysml") || uri.ends_with(".kerml")
}

/// The locations of the first `at` (uri, byte offset).
fn locations(p: &Project, at: &[(String, usize)]) -> Vec<Location> {
    at.iter()
        .take(MAX_LOCATIONS)
        .filter_map(|(uri, off)| {
            let (line, column) = position(&p.doc_by_uri(uri)?.text, *off);
            Some(Location {
                uri: uri.clone(),
                line,
                column,
            })
        })
        .collect()
}

/// Of the files a scan skipped (syntax errors), those that hold one of the names.
fn skipped_with(p: &Project, skipped: &[String], names: &HashSet<&str>) -> Vec<String> {
    let holds = |d: &super::Doc| {
        d.toks
            .iter()
            .any(|t| is_name(t) && names.contains(unquote_name(t.text(&d.text)).as_str()))
    };
    skipped
        .iter()
        .filter(|u| p.doc_by_uri(u).is_some_and(holds))
        .cloned()
        .collect()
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
    /// Whether a file of this project (not of a dependency) declares the qualified name.
    fn declares(&self, qn: &str) -> bool {
        let all = self.ws.with_qualified_name(qn);
        all.iter().any(|&e| self.doc_of(e).is_some())
    }

    /// The element of a dependency file that starts at `start` (a name or a whole span), when the
    /// file is held as a dependency here, not as an own file.
    fn dependency_slot(&self, uri: &str) -> Option<u32> {
        let slot = self.ws.slot_of(uri)?;
        (!self.ws.is_library_doc(slot) && !self.docs.iter().any(|d| d.slot == slot)).then_some(slot)
    }

    /// The edits of this project that follow a rename of elements in dependencies it holds: its
    /// references to them, its diagram files. `None` when no file of them is held here. `dep_edits`
    /// are the edits of the plan (declarations included); the new texts of the dependency files are
    /// checked against.
    pub(super) fn follow_rename(
        &self,
        names: &[RenamedName],
        dep_edits: &[TextEdit],
    ) -> Result<Option<Part>, Refused> {
        // The renamed elements as this project holds them, with their new names.
        let mut elements: Vec<(Eid, String, &str)> = Vec::new();
        for n in names {
            let Some(slot) = self.dependency_slot(&n.uri) else {
                continue;
            };
            let found =
                self.ws.tree(slot).elements.iter().position(|e| {
                    !e.name_implicit && e.name_span.is_some_and(|s| s.start == n.start)
                });
            let Some(i) = found else { continue };
            let id = Eid {
                doc: slot,
                el: i as u32,
            };
            let Some(qn) = self.el(id).qualified_name.clone() else {
                continue;
            };
            // A name this project declares itself always means its own element here, so nothing
            // refers to the renamed one. Packages of one name are read as one: they go on.
            if self.declares(&qn) && !is_namespace(&self.el(id).kind) {
                continue;
            }
            elements.push((id, qn, &n.new_name));
        }
        if elements.is_empty() {
            return Ok(None);
        }
        // The declarations the plan renames. Another one with the same name (this project's own, or
        // of another dependency) keeps it.
        let edited: HashSet<(&str, usize)> = dep_edits
            .iter()
            .map(|e| (e.uri.as_str(), e.start))
            .collect();
        let renamed = |d: Eid| {
            self.el(d)
                .name_span
                .is_some_and(|s| edited.contains(&(self.ws.uri(d.doc), s.start)))
        };
        let mut decls: Vec<Eid> = Vec::new();
        let mut known: HashSet<Eid> = HashSet::new();
        // Declarations that keep the name of a renamed element.
        let mut others: Vec<(&str, Eid)> = Vec::new();
        // The new name of each old one, and of each qualified name.
        let mut new_of: HashMap<String, &str> = HashMap::new();
        let mut paths: HashMap<String, String> = HashMap::new();
        for (element, qn, new_name) in &elements {
            for d in self.ws.with_qualified_name(qn) {
                if self.ws.is_library(d) {
                    continue;
                }
                if d == *element || renamed(d) {
                    if known.insert(d) {
                        decls.push(d);
                    }
                } else {
                    others.push((qn, d));
                }
            }
            if known.insert(*element) {
                decls.push(*element);
            }
            if let Some(n) = &self.el(*element).name {
                new_of.insert(n.clone(), new_name);
            }
            paths.insert(diagrams::seg_key(qn), new_name.to_string());
        }
        for (element, _, new_name) in &elements {
            if let Some(clash) = collides_with(self, *element, &decls, new_name) {
                return refuse(format!(
                    "it would then have two elements named '{new_name}' in the same scope ({}).",
                    location(self, clash)
                ));
            }
        }
        let targets = with_implicit_redefiners(self, &decls);
        let scan = scan_references(self, &targets, false);
        for (qn, o) in &others {
            // Only references to an element of this very name are in doubt.
            let same: Vec<Eid> = elements
                .iter()
                .filter(|(_, q, _)| q == qn)
                .map(|(e, ..)| *e)
                .collect();
            let used = if elements.len() == 1 {
                !scan.replacements.is_empty()
            } else {
                let t = with_implicit_redefiners(self, &same);
                !scan_references(self, &t, false).replacements.is_empty()
            };
            if used {
                return refuse(format!(
                    "{qn} is also declared at {}, which keeps the name, so its references cannot be told apart.",
                    location(self, *o)
                ));
            }
        }
        if let Some(msg) = unjudged_in_specializing_scope(self, &scan, &decls) {
            return refuse(msg);
        }
        let quoted = |written: &str| {
            let old = unquote_name(written);
            quote_name(new_of.get(&old).copied().unwrap_or(&old))
        };
        let mut edits: Vec<TextEdit> = Vec::new();
        let mut seen = HashSet::new();
        for r in &scan.replacements {
            let d = &self.docs[r.doc];
            if seen.insert((d.uri.clone(), r.tok.start)) {
                edits.push(TextEdit {
                    uri: d.uri.clone(),
                    start: r.tok.start,
                    end: r.tok.end,
                    new_text: quoted(r.tok.text(&d.text)),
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
        if !self.diagrams.is_empty() {
            let ends = diagrams::ends_rewrites(self, &scan, &|_, _| true, &|ch, text| {
                diagrams::swapped_text(ch, text, &|t| quoted(t.text(text)))
            });
            // A feature of a dependency that redefines an element without a name of its own.
            for &t in targets.iter().filter(|t| !known.contains(t)) {
                let own = self.docs.iter().any(|d| d.slot == t.doc);
                let e = self.el(t);
                if let (false, Some(q), Some(n)) = (own, &e.qualified_name, &e.name) {
                    if let Some(new) = new_of.get(n) {
                        paths.insert(diagrams::seg_key(q), new.to_string());
                    }
                }
            }
            // A name this project declares itself is its own element, also when the renamed one had the same.
            let map = |s: &str| {
                (!self.declares(s))
                    .then(|| diagrams::map_names(&paths, s))
                    .flatten()
            };
            diagrams::attach(&mut plan, self, Some((&map, &ends)));
            diagrams::attach_list(&mut plan, self, &map);
            diagrams::attach_v2_hints(&mut plan, self, &map);
        }
        let old_names = new_of.keys().map(String::as_str).collect();
        Ok(Some(Part {
            report: FollowReport {
                references: edits.len(),
                unjudged: scan.unjudged.len(),
                locations: locations(self, &scan.unjudged),
                not_examined: skipped_with(self, &scan.skipped, &old_names),
                skipped_diagrams: plan.skipped_diagrams,
                ..FollowReport::default()
            },
            edits,
            diagram_updates: plan.diagram_updates,
            diagram_list_notes: plan.diagram_list_notes,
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
            // What this project declares itself is what it refers to, not the dependency's.
            .filter(|(_, e)| {
                is_namespace(&e.kind)
                    || !e.qualified_name.as_ref().is_some_and(|q| self.declares(q))
            })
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
                if locations.len() < MAX_LOCATIONS {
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
        let names = targets
            .iter()
            .filter_map(|&t| self.el(t).name.as_deref())
            .collect();
        // The outermost element first: the others lie below its name.
        let shown = targets
            .first()
            .and_then(|&t| self.el(t).qualified_name.as_deref())
            .filter(|qn| !self.declares(qn))
            .map(|qn| diagrams::showing(self, qn))
            .unwrap_or_default();
        // The names of the deleted element in the lists: handled as inside one project.
        let mut plan = Plan::default();
        if let Some(qn) = targets
            .first()
            .and_then(|&t| self.el(t).qualified_name.clone())
            .filter(|qn| !self.declares(qn))
        {
            diagrams::attach_list_delete(&mut plan, self, &inside, &qn);
        }
        let (diagram_updates, diagram_list_notes) = (plan.diagram_updates, plan.diagram_list_notes);
        Ok(Some(Part {
            report: FollowReport {
                uses,
                imports: imports.len(),
                unjudged: scan.unjudged.len(),
                locations,
                diagrams: shown,
                not_examined: skipped_with(self, &scan.skipped, &names),
                ..FollowReport::default()
            },
            edits,
            diagram_updates,
            diagram_list_notes,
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
