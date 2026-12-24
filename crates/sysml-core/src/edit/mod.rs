//! Edit planner (design D128/D133, tasks 4.1 and 4.1a): ID-addressed operations in, a plan out
//! (text edits per file, sidecar ID changes, affected IDs). The core never applies a plan and
//! never imports LSP or VS Code types. Ports `src/edit/` of the TypeScript planner; edits keep
//! formatting and comments because they are splices into the lossless text.
//!
//! Guarantees (same as the TypeScript planner): refuse when a file has syntax errors, is library
//! content or KerML; the edited text must not parse with more errors than before; a rename must
//! keep every resolvable reference resolving to the same declaration. Offsets are byte offsets.

mod add_element;
mod add_member;
mod behavior;
pub(crate) mod behavior_model;
mod comment;
mod connect;
mod decl;
mod delete;
mod delete_impact;
mod diagrams;
mod direction;
mod duplicate;
mod export_package;
mod expression;
pub(crate) use comment::unescape_terminator;
pub(crate) use expression::expression_text;
pub(crate) use requirement_parts::requirement_part_kind;
pub(crate) use variability::{is_portion, is_variant, is_variation, variant_name, variants_of};
mod find_replace;
mod follow;
mod insert;
mod kinds;
mod list_names;
mod move_member;
mod nest;
mod props;
mod redefine;
mod refs;
pub(crate) mod refscan;
mod rename;
mod repair;
mod requirement_parts;
mod requirements;
mod settype;
mod shorthand;
mod specialize;
mod tagging;
#[cfg(test)]
mod tests;
#[cfg(test)]
mod tests_behavior;
#[cfg(test)]
mod tests_diagrams;
#[cfg(test)]
mod tests_doc_prefix;
#[cfg(test)]
mod tests_follow;
#[cfg(test)]
mod tests_format;
#[cfg(test)]
mod tests_packages;
#[cfg(test)]
mod tests_requirements;
#[cfg(test)]
mod tests_structural;
pub(crate) mod text;
mod use_case;
mod variability;

use crate::ids::{reconcile_broken, FileInput, Sidecar};
use crate::lexer::{lex, Token};
use crate::model::{Element, ElementId, ElementTree};
use crate::parser::{parse_with, Dialect};
use crate::workspace::{Eid, Workspace};
use serde::{Deserialize, Serialize};
use std::collections::HashMap;

pub use delete_impact::{format_delete_impact, DeleteImpactReport, DiagramRefs, Location};
pub use diagrams::{
    hash_text, join_qn, serialize_v1, source_of, DiagramItems, DiagramUpdate, EndsRewrite,
    LoadedDiagram, PlanSource,
};
pub use find_replace::{FindReplaceItem, FindReplaceOptions, FindReplacePreview, Scope};
pub use follow::{DependentInput, Dependents, FollowReport, Followed};
pub use kinds::{relationship_kinds, KindEntry};
pub use shorthand::{looks_like_shorthand, parse_shorthand, Shorthand, ShorthandError};
pub use tagging::{MetadataSpec, MetadataValue};
pub use text::apply_edits;

/// One text edit: replace `start..end` (byte offsets) of `uri` with `new_text`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct TextEdit {
    pub uri: String,
    pub start: usize,
    pub end: usize,
    #[serde(rename = "newText")]
    pub new_text: String,
}

/// A change the plan implies for the ID sidecar.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(tag = "change", rename_all = "camelCase")]
pub enum SidecarChange {
    /// The element and everything it owns are gone (tombstoned by the next reconcile).
    Remove { id: String },
    /// The element keeps its ID under a new name.
    Rename {
        id: String,
        #[serde(rename = "newName")]
        new_name: String,
    },
    /// A new element to be given an ID once the edit is applied and reconciled.
    Create {
        owner: String,
        kind: String,
        name: Option<String>,
    },
}

/// References that remain to a deleted element.
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize)]
pub struct Remaining {
    pub count: usize,
    pub unjudged: usize,
    /// Where the first 50 remaining references are (0-based line, UTF-16 column), for the warning after a delete.
    #[serde(skip_serializing_if = "Vec::is_empty")]
    pub locations: Vec<delete_impact::Location>,
}

/// One declared name that a plan changes.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct RenamedName {
    pub uri: String,
    /// Where the name starts in the file before the plan.
    pub start: usize,
    pub new_name: String,
}

/// What an open dependent project must follow when a plan is applied to the project it depends on
/// (design D247). Offsets are byte offsets in the text of `uri` before the plan.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Followable {
    /// Elements whose declared names start at the given places get new names, all in one step (a
    /// rename has one, Find and Replace any number).
    Rename {
        names: Vec<RenamedName>,
        /// The edits of the rename alone (a plan of several steps holds more).
        edits: Vec<TextEdit>,
    },
    /// The element that spans `start..end` is moved to another owner: a dependent changes nothing,
    /// its references that no longer resolve are reported.
    Move {
        uri: String,
        start: usize,
        end: usize,
    },
    /// The element that spans `start..end` is deleted.
    Delete {
        uri: String,
        start: usize,
        end: usize,
    },
}

/// A successful plan. Never applied by the core.
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize)]
pub struct Plan {
    pub edits: Vec<TextEdit>,
    pub description: String,
    /// IDs of elements the plan changes, removes or reads (owner of an insertion included).
    #[serde(rename = "affectedIds")]
    pub affected_ids: Vec<String>,
    pub sidecar: Vec<SidecarChange>,
    #[serde(
        rename = "remainingReferences",
        skip_serializing_if = "Option::is_none"
    )]
    pub remaining_references: Option<Remaining>,
    /// Rename: references that read like the old name but could not be judged.
    #[serde(skip_serializing_if = "is_zero")]
    pub unjudged: usize,
    /// Rename: where the first references that could not be judged are (uri, 0-based line and column).
    #[serde(skip)]
    pub unjudged_at: Vec<(String, usize, usize)>,
    /// Rename: documents that were not examined (syntax errors).
    #[serde(skip)]
    pub skipped_documents: Vec<String>,
    /// Nest: the qualified names before and after the move (for the diagram files).
    #[serde(skip_serializing_if = "Option::is_none")]
    pub nest: Option<NestInfo>,
    /// Duplicate: the qualified names of the copies.
    #[serde(skip_serializing_if = "Vec::is_empty")]
    pub created: Vec<String>,
    /// Duplicate: for each element asked for, the qualified name of its copy, or null when it was
    /// copied inside another selected element.
    #[serde(rename = "createdFor", skip_serializing_if = "Option::is_none")]
    pub created_for: Option<Vec<Option<String>>>,
    /// Files the plan creates (export of a package).
    #[serde(rename = "newFiles", skip_serializing_if = "Vec::is_empty")]
    pub new_files: Vec<NewFile>,
    /// Behavior plans that name an unnamed control node (`fork;` becomes `fork fork1;`): what a diagram needs to follow it.
    #[serde(rename = "namedNodes", skip_serializing_if = "Vec::is_empty")]
    pub named_nodes: Vec<NamedNode>,
    /// Version 1 diagram files (qualified-name references) whose text the plan changes, with the new text.
    #[serde(rename = "diagramUpdates", skip_serializing_if = "Vec::is_empty")]
    pub diagram_updates: Vec<DiagramUpdate>,
    /// Diagram files that could not be read and were therefore not updated.
    #[serde(rename = "skippedDiagrams", skip_serializing_if = "Vec::is_empty")]
    pub skipped_diagrams: Vec<String>,
    /// `diagrams.toml`: what the plan could not follow (a pattern that stops matching, a deleted root) and what to do.
    #[serde(rename = "diagramListNotes", skip_serializing_if = "Vec::is_empty")]
    pub diagram_list_notes: Vec<String>,
    /// Nodes and edges of the loaded diagrams that show an element the plan removes (a delete), or
    /// that follow an element it changes (version 2 diagrams: no text changes, they reference by ID).
    #[serde(rename = "diagramItems", skip_serializing_if = "Vec::is_empty")]
    pub diagram_items: Vec<DiagramItems>,
    /// The exact text of every document the plan read or edits (and of the diagrams it rewrites),
    /// so a changed text makes the plan stale (`Plan::stale_sources`).
    #[serde(skip_serializing_if = "Vec::is_empty")]
    pub sources: Vec<PlanSource>,
    /// Documents the plan read without editing them (they become sources).
    #[serde(skip)]
    pub reads: Vec<String>,
    /// What the projects that depend on this one follow (rename, delete).
    #[serde(skip)]
    pub follows: Vec<Followable>,
}

/// A file a plan creates.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct NewFile {
    pub uri: String,
    pub text: String,
    /// Refuse to write when the file already exists (`true`); overwrite it otherwise.
    #[serde(rename = "createOnly")]
    pub create_only: bool,
}

/// An unnamed node that a behavior plan gives a name.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct NamedNode {
    /// The diagram reference key of the node before (a locator key), when it has a named owner.
    #[serde(rename = "oldKey")]
    pub old_key: Option<String>,
    /// The qualified reference after the edit (`Owner::fork1`).
    #[serde(rename = "ref")]
    pub new_ref: String,
}

/// The qualified names of a moved element.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct NestInfo {
    #[serde(rename = "oldQn")]
    pub old_qn: String,
    #[serde(rename = "newQn")]
    pub new_qn: Option<String>,
    /// Relationship ends (in the rewritten references) whose text changed; diagram edge locators follow them.
    #[serde(rename = "endsChanges")]
    pub ends_changes: Vec<EndsRewrite>,
}

fn is_zero(n: &usize) -> bool {
    *n == 0
}

/// The plan was refused; nothing may be changed. The text is a sentence for the user.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct Refused {
    pub refused: String,
}

pub type PlanResult = Result<Plan, Refused>;

pub(crate) fn refuse<T>(reason: impl Into<String>) -> Result<T, Refused> {
    Err(Refused {
        refused: reason.into(),
    })
}

/// Where a new member goes in its owner.
#[derive(Debug, Clone, Deserialize, PartialEq, Eq, Default)]
#[serde(rename_all = "camelCase")]
pub enum Position {
    #[default]
    End,
    Start,
    /// After the member with this ID.
    After(String),
}

/// An edit operation, addressed by stable element ID. Mirrors the TypeScript planner entry
/// points `planInsertMember`, `planRename`, `planDeleteElement`, `planSetShortName`,
/// `planSetMultiplicity` and `planSetVisibility`.
#[derive(Debug, Clone, Deserialize, PartialEq, Eq)]
#[serde(tag = "op", rename_all = "camelCase")]
pub enum Op {
    /// Create a member: either a ready declaration (`decl`) or one built from parts.
    Create {
        owner: String,
        decl: Option<String>,
        kind: Option<String>,
        name: Option<String>,
        #[serde(rename = "shortName")]
        short_name: Option<String>,
        /// Written as is.
        #[serde(rename = "type")]
        type_text: Option<String>,
        multiplicity: Option<String>,
        visibility: Option<String>,
        direction: Option<String>,
        /// A `doc` written in the new member's body.
        #[serde(default)]
        documentation: Option<String>,
        /// A value expression, written after `=`.
        #[serde(default)]
        value: Option<String>,
        /// Resolve `type` against the model and the library (an unresolved or ambiguous type is refused, the
        /// import it needs is added); otherwise the text is written as given.
        #[serde(default, rename = "resolveType")]
        resolve_type: bool,
        #[serde(default)]
        position: Position,
    },
    /// Create a member of `owner` the way the agent tool does: the type is an element (written
    /// through the reference writer, adding an import), with optional documentation, metadata and
    /// attribute value in the same edit.
    AddElement {
        owner: String,
        kind: String,
        name: Option<String>,
        #[serde(rename = "shortName")]
        short_name: Option<String>,
        #[serde(rename = "typeId")]
        type_id: Option<String>,
        multiplicity: Option<String>,
        direction: Option<String>,
        #[serde(rename = "ref")]
        is_ref: Option<bool>,
        documentation: Option<String>,
        #[serde(default)]
        metadata: Vec<tagging::MetadataSpec>,
        value: Option<tagging::MetadataValue>,
    },
    Rename {
        id: String,
        #[serde(rename = "newName")]
        new_name: String,
    },
    Delete {
        id: String,
    },
    SetShortName {
        id: String,
        #[serde(rename = "shortName")]
        short_name: Option<String>,
    },
    SetMultiplicity {
        id: String,
        multiplicity: Option<String>,
    },
    SetVisibility {
        id: String,
        visibility: Option<String>,
    },
    /// Set (text or element), keep (neither given: removes) the type of a usage.
    SetType {
        id: String,
        #[serde(rename = "type")]
        type_text: Option<String>,
        #[serde(rename = "typeId")]
        type_id: Option<String>,
        conjugated: Option<bool>,
    },
    /// Add, replace or remove (null or empty) the `doc` of an element.
    SetDocumentation {
        id: String,
        documentation: Option<String>,
    },
    /// Replace the text of an existing `doc` or `comment` element; empty removes it.
    SetCommentBody {
        id: String,
        body: String,
    },
    SetDirection {
        id: String,
        direction: Option<String>,
    },
    SetExpression {
        id: String,
        expression: String,
    },
    /// `connect a to b;`, `interface a to b;` or `bind a = b;` in `owner`.
    Connect {
        owner: String,
        a: End,
        b: End,
        form: Option<String>,
        documentation: Option<String>,
    },
    Flow {
        owner: String,
        from: String,
        to: String,
        name: Option<String>,
        #[serde(rename = "itemType")]
        item_type: Option<End>,
        documentation: Option<String>,
    },
    Allocate {
        source: String,
        target: String,
        owner: Option<String>,
    },
    Satisfy {
        requirement: String,
        by: String,
        owner: Option<String>,
    },
    Dependency {
        client: String,
        supplier: String,
        owner: Option<String>,
    },
    Specialize {
        source: String,
        target: String,
    },
    Subset {
        source: String,
        target: String,
    },
    Redefine {
        usage: String,
        member: String,
        #[serde(rename = "type")]
        type_end: Option<End>,
        multiplicity: Option<String>,
        value: Option<String>,
    },
    RedefinePath {
        usage: String,
        path: String,
        #[serde(rename = "type")]
        type_end: Option<End>,
        multiplicity: Option<String>,
        value: Option<String>,
    },
    SetSubsetting {
        id: String,
        refs: Vec<String>,
    },
    SetRedefinition {
        id: String,
        refs: Vec<String>,
    },
    // @batch3-structural-ops
    /// Move a state, action or part into another owner, rewriting the references that break.
    Nest {
        id: String,
        owner: String,
    },
    /// Change the kind keyword of an element (`part` to `item`, `action` to `state`).
    Convert {
        id: String,
        kind: String,
    },
    /// Replace the reference to `from` in the declaration of `holder` with one to `to`.
    ReplaceReference {
        holder: String,
        from: String,
        to: String,
    },
    /// Swap the two ends of a connection, binding, dependency or succession.
    Reverse {
        id: String,
    },
    /// Copy elements into an owner (their own by default) under unique names.
    Duplicate {
        ids: Vec<String>,
        owner: Option<String>,
        #[serde(rename = "withContents")]
        with_contents: Option<bool>,
        #[serde(rename = "withReferences")]
        with_references: Option<bool>,
        name: Option<String>,
    },
    AddVariant {
        variation: String,
        name: String,
        #[serde(rename = "type")]
        type_end: Option<End>,
    },
    CreateVariation {
        owner: String,
        kind: String,
        definition: Option<bool>,
        name: String,
        #[serde(rename = "type")]
        type_end: Option<End>,
        #[serde(default)]
        variants: Vec<VariantArg>,
    },
    SetVariation {
        id: String,
        on: bool,
    },
    MarkVariant {
        id: String,
    },
    /// Choose (or, without `variant`, clear) the variant of a variation point in a usage.
    SetVariant {
        usage: String,
        point: String,
        variant: Option<String>,
    },
    /// `include use case name : target;` in a use case.
    Include {
        source: String,
        target: String,
        name: Option<String>,
    },
    /// Cut a declaration and reinsert it at the target (a reorder within the same owner).
    MoveMember {
        id: String,
        owner: Option<String>,
        /// `start` or `end` (default).
        position: Option<String>,
        after: Option<String>,
        before: Option<String>,
    },
    /// What deleting the element changes. The plan has no edits; its description is the report text.
    DeleteImpact {
        id: String,
    },
    // @batch3-requirements-ops
    /// Add `#Tag` prefixes and `@Annotation { a = v; }` members to an element.
    AddMetadata {
        id: String,
        specs: Vec<tagging::MetadataSpec>,
    },
    /// Plan `base` (a statement-creating operation), then write metadata on the new statement,
    /// which starts with `keyword`; names resolve from `owner`.
    WithMetadata {
        base: Box<Op>,
        owner: String,
        keyword: String,
        specs: Vec<tagging::MetadataSpec>,
    },
    RemoveMetadata {
        id: String,
        names: Vec<String>,
    },
    /// Set (or, with null, remove) the value of a usage.
    SetValue {
        id: String,
        value: Option<tagging::MetadataValue>,
    },
    /// `require constraint` or `assume constraint` in a requirement.
    AddRequirementConstraint {
        id: String,
        which: String,
        name: Option<String>,
        expression: Option<String>,
    },
    AddStakeholder {
        id: String,
        #[serde(rename = "partUsage")]
        part_usage: String,
        name: Option<String>,
    },
    AddFramedConcern {
        id: String,
        name: Option<String>,
        concern: Option<String>,
    },
    /// Verify a requirement in the verification case `to`, or in a new case named `create`.
    Verify {
        requirement: String,
        to: Option<String>,
        create: Option<String>,
        owner: Option<String>,
    },
    RemoveVerify {
        id: String,
    },
    RemoveSatisfy {
        id: String,
    },
    Derivation {
        original: String,
        derived: Vec<String>,
        owner: Option<String>,
    },
    RemoveDerivation {
        id: String,
        derived: Option<String>,
    },
    AddSection {
        parent: String,
        name: String,
        appendix: Option<bool>,
        after: Option<String>,
        before: Option<String>,
    },
    AddParagraph {
        id: String,
        body: String,
        after: Option<String>,
    },
    // (tagging, requirement parts, requirements editor)

    // @batch3-behavior-ops
    /// `first a then b;` in `owner` (an end may be `{"text": "start"}` or `done`).
    AddSuccession {
        owner: String,
        source: End,
        target: End,
        guard: Option<String>,
    },
    AddTransition {
        owner: String,
        source: End,
        target: End,
        trigger: Option<String>,
        guard: Option<String>,
        effect: Option<String>,
    },
    /// Re-plan a transition from its parts (absent parts keep their text, empty ones clear it).
    SetTransition {
        id: String,
        trigger: Option<String>,
        guard: Option<String>,
        effect: Option<String>,
    },
    AddMessage {
        owner: String,
        from: String,
        to: String,
        name: Option<String>,
        #[serde(rename = "itemType")]
        item_type: Option<End>,
        /// `to` names a part to create in the same edit.
        #[serde(rename = "newPart", default)]
        new_part: bool,
        /// Write the message after the message with this index in time order (default: after the last
        /// one); `-1` writes it before the first message.
        #[serde(default)]
        after: Option<i64>,
    },
    /// Delete a node or message with the statements that connect it.
    DeleteBehavior {
        id: String,
    },
    /// The `start` or `done` node of an action or state.
    AddPseudoNode {
        owner: String,
        kind: String,
        target: Option<String>,
    },
    AddStateAction {
        id: String,
        kind: String,
        text: String,
    },
    SetStateAction {
        id: String,
        kind: String,
        text: String,
    },
    RemoveStateAction {
        id: String,
        kind: String,
    },
    AddConnectedNode {
        owner: String,
        source: End,
        kind: String,
        relation: String,
        name: String,
    },
    /// Move a package to its own new file (or copy it there); `mode` is `move` (default) or `copy`.
    ExportPackage {
        id: String,
        #[serde(rename = "targetUri")]
        target_uri: String,
        mode: Option<String>,
    },
    /// `private import <target>::*;` at the start of the package `owner`.
    ImportPackage {
        owner: String,
        target: String,
    },
    /// Find and replace over names and documentation; `only` lists the item IDs of the preview to apply.
    FindReplace {
        find: String,
        replace: String,
        scope: Option<String>,
        #[serde(rename = "matchCase")]
        match_case: Option<bool>,
        #[serde(rename = "wholeWord")]
        whole_word: Option<bool>,
        only: Option<Vec<String>>,
    },
    /// A member with a resolved type, an import where it needs one and an optional doc comment.
    AddMember {
        owner: String,
        kind: String,
        name: Option<String>,
        #[serde(rename = "shortName")]
        short_name: Option<String>,
        #[serde(rename = "type")]
        type_end: Option<End>,
        documentation: Option<String>,
    },
    /// Move one end (`source` or `target`) of a succession, transition or flow to `node`.
    Reconnect {
        id: String,
        end: String,
        node: End,
    },
}

/// A variant to add to a variation: a name and, optionally, the definition it is typed by.
#[derive(Debug, Clone, Deserialize, PartialEq, Eq)]
pub struct VariantArg {
    pub name: String,
    #[serde(rename = "type")]
    pub type_end: Option<End>,
}

/// An element (by ID) or text written as is, where an operation takes a reference.
#[derive(Debug, Clone, Deserialize, PartialEq, Eq, Default)]
pub struct End {
    pub id: Option<String>,
    pub text: Option<String>,
}

/// One source file of a project.
#[derive(Clone)]
pub struct SourceFile {
    pub uri: String,
    /// Workspace-relative path stored in the sidecar.
    pub file: String,
    pub text: String,
}

/// A parsed document with the data the planner needs.
pub struct Doc {
    pub uri: String,
    pub file: String,
    pub text: String,
    pub toks: Vec<Token>,
    pub tree: ElementTree,
    /// Syntax errors (parse errors plus error nodes).
    pub errors: usize,
    pub slot: u32,
    /// Stable ID of each element, by element index.
    pub ids: Vec<String>,
}

/// The workspace documents with their texts, the library and the element IDs.
pub struct Project {
    pub ws: Workspace,
    pub docs: Vec<Doc>,
    /// Loaded diagram files whose references a plan keeps in step (see `with_diagrams`).
    pub diagrams: Vec<LoadedDiagram>,
    /// Files of manifest dependencies: indexed for name resolution, queries and the DoDAF checks,
    /// but not documents of the project (never checked, edited or given IDs).
    pub dependencies: Vec<SourceFile>,
    by_id: HashMap<String, (usize, ElementId)>,
    /// The sidecar after reconciling, so `with_texts` keeps the IDs of unchanged elements.
    sidecar: Sidecar,
}

fn dialect_of(uri: &str) -> Dialect {
    let path = uri.split(['?', '#']).next().unwrap_or(uri);
    Dialect::from_extension(path.rsplit('.').next().unwrap_or(""))
}

impl Project {
    /// Parse the files, index them on top of the embedded library and give every element its
    /// stable ID through the reconciler (`prev` is the current sidecar).
    pub fn new(files: &[SourceFile], prev: &Sidecar) -> Project {
        let mut ws = Workspace::with_embedded_library();
        let mut docs = Vec::new();
        for f in files {
            let parsed = parse_with(&f.text, dialect_of(&f.uri));
            let errors = parsed.errors.len() + parsed.error_node_count();
            let tree = ElementTree::build(&parsed.cst);
            let slot = ws.set_document(&f.uri, tree.clone());
            docs.push(Doc {
                uri: f.uri.clone(),
                file: f.file.clone(),
                text: f.text.clone(),
                toks: lex(&f.text),
                tree,
                errors,
                slot,
                ids: Vec::new(),
            });
        }
        let inputs: Vec<FileInput> = docs
            .iter()
            .map(|d| FileInput {
                file: &d.file,
                tree: &d.tree,
                source: &d.text,
            })
            .collect();
        let broken: Vec<bool> = docs.iter().map(|d| d.errors > 0).collect();
        let (ids, sidecar) = reconcile_broken(prev, &inputs, &broken, 0)
            .map(|r| (r.ids, r.sidecar))
            .unwrap_or_default();
        drop(inputs);
        let mut by_id = HashMap::new();
        for (i, d) in docs.iter_mut().enumerate() {
            d.ids = ids.get(i).cloned().unwrap_or_default();
            for (el, id) in d.ids.iter().enumerate() {
                by_id.insert(id.clone(), (i, el));
            }
        }
        Project {
            ws,
            docs,
            diagrams: Vec::new(),
            dependencies: Vec::new(),
            by_id,
            sidecar,
        }
    }

    /// The same project with the files of its manifest dependencies indexed on top of the
    /// workspace files (see [`crate::dependencies::dependency_sources`]).
    pub fn with_dependencies(mut self, deps: Vec<SourceFile>) -> Project {
        for f in &deps {
            let parsed = parse_with(&f.text, dialect_of(&f.uri));
            self.ws
                .set_document(&f.uri, ElementTree::build(&parsed.cst));
        }
        self.dependencies = deps;
        self
    }

    /// The same project with diagram files loaded: version 1 files (qualified names) are rewritten by
    /// rename, find and replace and package moves; version 2 files (stable IDs) never change, the
    /// plans report their nodes and edges that follow or go with an element.
    pub fn with_diagrams(mut self, diagrams: Vec<LoadedDiagram>) -> Project {
        self.diagrams = diagrams;
        self
    }

    /// The present text of a document or a loaded diagram (for `Plan::stale_sources`).
    pub fn current_text(&self, uri: &str) -> Option<String> {
        self.doc_by_uri(uri).map(|d| d.text.clone()).or_else(|| {
            self.diagrams
                .iter()
                .find(|d| d.uri == uri)
                .map(|d| d.text.clone())
        })
    }

    /// The same project with some documents replaced by new texts (used to check a plan).
    pub fn with_texts(&self, changes: &HashMap<String, String>) -> Project {
        let mut files: Vec<SourceFile> = self
            .docs
            .iter()
            .map(|d| SourceFile {
                uri: d.uri.clone(),
                file: d.file.clone(),
                text: changes
                    .get(&d.uri)
                    .cloned()
                    .unwrap_or_else(|| d.text.clone()),
            })
            .collect();
        // Texts for URIs of a dependency replace its text; other URIs the project does not hold are new files.
        let mut deps = self.dependencies.clone();
        for f in &mut deps {
            if let Some(t) = changes.get(&f.uri) {
                f.text = t.clone();
            }
        }
        let mut added: Vec<(&String, &String)> = changes
            .iter()
            .filter(|(u, _)| {
                !self.docs.iter().any(|d| &d.uri == *u)
                    && !self.dependencies.iter().any(|d| &d.uri == *u)
            })
            .collect();
        added.sort();
        for (uri, text) in added {
            files.push(SourceFile {
                uri: uri.clone(),
                file: file_name(uri),
                text: text.clone(),
            });
        }
        Project::new(&files, &self.sidecar).with_dependencies(deps)
    }

    pub fn doc_by_uri(&self, uri: &str) -> Option<&Doc> {
        self.docs.iter().find(|d| d.uri == uri)
    }

    /// The element with qualified name `qn`; of equal names in this project and in a dependency
    /// (or another project), this project's own one. The standard library's comes before both.
    pub fn own_first(&self, qn: &str) -> Option<Eid> {
        let all = self.ws.with_qualified_name(qn);
        if let Some(&e) = all.first().filter(|e| self.ws.is_library(**e)) {
            return Some(e);
        }
        all.iter()
            .copied()
            .find(|e| self.doc_of(*e).is_some())
            .or_else(|| all.first().copied())
    }

    pub fn doc_of(&self, id: Eid) -> Option<&Doc> {
        self.docs.iter().find(|d| d.slot == id.doc)
    }

    /// The element of a planner ID, or of `qn:<qualified name>`, which also names library
    /// elements (they have no planner ID; they can only be referred to, never edited).
    pub fn eid_of_id(&self, id: &str) -> Option<Eid> {
        if let Some(qn) = id.strip_prefix("qn:") {
            // Of equal names in this project and a dependency, the project's own one.
            return self.own_first(qn);
        }
        let &(d, el) = self.by_id.get(id)?;
        Some(Eid {
            doc: self.docs[d].slot,
            el: el as u32,
        })
    }

    /// The sidecar after reconciling the documents against the previous one.
    pub fn sidecar(&self) -> &Sidecar {
        &self.sidecar
    }

    pub fn id_of(&self, e: Eid) -> Option<&str> {
        self.doc_of(e)?.ids.get(e.el as usize).map(String::as_str)
    }

    pub fn el(&self, e: Eid) -> &Element {
        self.ws.el(e)
    }

    /// Plan one operation.
    pub fn plan(&self, op: &Op) -> PlanResult {
        let mut plan = self.plan_op(op)?;
        self.finish_plan(op, &mut plan);
        Ok(plan)
    }

    /// Fill in what every plan carries: the sources it was computed from, and what loaded diagrams
    /// need to know of it.
    fn finish_plan(&self, op: &Op, plan: &mut Plan) {
        let reads: Vec<String> = std::mem::take(&mut plan.reads);
        let mut sources = std::mem::take(&mut plan.sources);
        let uris: Vec<String> = plan
            .edits
            .iter()
            .map(|e| e.uri.clone())
            .chain(reads)
            .collect();
        for uri in uris {
            if sources.iter().any(|s| s.uri == uri) {
                continue;
            }
            if let Some(d) = self.doc_by_uri(&uri) {
                sources.push(diagrams::source_of(&uri, &d.text));
            }
        }
        plan.sources = sources;
        if !self.diagrams.is_empty() && plan.diagram_items.is_empty() {
            let (ids, qn) = match op {
                Op::Delete { id } | Op::DeleteBehavior { id } => self.subtree_ids(id),
                _ => (plan.affected_ids.iter().cloned().collect(), None),
            };
            plan.diagram_items = diagrams::items_for(self, &ids, qn.as_deref());
            if matches!(op, Op::Delete { .. } | Op::DeleteBehavior { .. }) {
                // A delete also rewrites the loaded diagram files: a closed diagram is written, an open one follows.
                let (updates, srcs) = diagrams::without_items(self, &plan.diagram_items);
                plan.diagram_updates = updates;
                plan.sources.extend(srcs);
                plan.skipped_diagrams = diagrams::skipped(&self.diagrams);
                if let Some(qn) = qn.as_deref() {
                    let gone =
                        |e: crate::workspace::Eid| self.id_of(e).is_some_and(|i| ids.contains(i));
                    diagrams::attach_list_delete(plan, self, &gone, qn);
                }
            }
        }
    }

    /// The IDs of an element and everything it owns, and its qualified name.
    pub(crate) fn subtree_ids(
        &self,
        id: &str,
    ) -> (std::collections::HashSet<String>, Option<String>) {
        let mut ids = std::collections::HashSet::new();
        let Some(root) = self.eid_of_id(id) else {
            return (ids, None);
        };
        let mut stack = vec![root];
        while let Some(e) = stack.pop() {
            if let Some(i) = self.id_of(e) {
                ids.insert(i.to_string());
            }
            stack.extend(self.ws.members(e));
        }
        (ids, self.el(root).qualified_name.clone())
    }

    fn plan_op(&self, op: &Op) -> PlanResult {
        let by_id = |id: &str| {
            self.eid_of_id(id).ok_or_else(|| Refused {
                refused: format!("No element has the ID {id}; refresh and try again."),
            })
        };
        match op {
            Op::Create { owner, .. } => insert::plan_create(self, by_id(owner)?, op),
            Op::AddElement { owner, .. } => add_element::plan_add_element(self, by_id(owner)?, op),
            Op::Rename { id, new_name } => rename::plan_rename(self, by_id(id)?, new_name),
            Op::Delete { id } => delete::plan_delete(self, by_id(id)?),
            Op::SetShortName { id, short_name } => {
                props::plan_set_short_name(self, by_id(id)?, short_name.as_deref())
            }
            Op::SetMultiplicity { id, multiplicity } => {
                props::plan_set_multiplicity(self, by_id(id)?, multiplicity.as_deref())
            }
            Op::SetVisibility { id, visibility } => {
                props::plan_set_visibility(self, by_id(id)?, visibility.as_deref())
            }
            Op::SetType {
                id,
                type_text,
                type_id,
                conjugated,
            } => {
                let ty = match (type_id, type_text) {
                    (Some(t), _) => Some(settype::TypeArg::Element(by_id(t)?)),
                    (None, Some(t)) => Some(settype::TypeArg::Text(t.clone())),
                    _ => None,
                };
                settype::plan_set_type(self, by_id(id)?, ty, *conjugated)
            }
            Op::SetDocumentation { id, documentation } => {
                comment::plan_set_documentation(self, by_id(id)?, documentation.as_deref())
            }
            Op::SetCommentBody { id, body } => {
                comment::plan_set_comment_body(self, by_id(id)?, body)
            }
            Op::SetDirection { id, direction } => {
                direction::plan_set_direction(self, by_id(id)?, direction.as_deref())
            }
            Op::SetExpression { id, expression } => {
                expression::plan_set_expression(self, by_id(id)?, expression)
            }
            Op::Connect {
                owner,
                a,
                b,
                form,
                documentation,
            } => connect::plan_connect(
                self,
                by_id(owner)?,
                &end_arg(self, a)?,
                &end_arg(self, b)?,
                form.as_deref().unwrap_or("connect"),
                documentation.as_deref(),
            ),
            Op::Flow {
                owner,
                from,
                to,
                name,
                item_type,
                documentation,
            } => connect::plan_flow(
                self,
                by_id(owner)?,
                from,
                to,
                &connect::FlowSpec {
                    name: name.clone(),
                    item_type: item_type.as_ref().map(|e| end_arg(self, e)).transpose()?,
                    documentation: documentation.clone(),
                },
            ),
            Op::Allocate {
                source,
                target,
                owner,
            } => connect::plan_allocate(
                self,
                by_id(source)?,
                by_id(target)?,
                owner.as_deref().map(by_id).transpose()?,
            ),
            Op::Satisfy {
                requirement,
                by,
                owner,
            } => connect::plan_satisfy(
                self,
                by_id(requirement)?,
                by_id(by)?,
                owner.as_deref().map(by_id).transpose()?,
            ),
            Op::Dependency {
                client,
                supplier,
                owner,
            } => connect::plan_dependency(
                self,
                by_id(client)?,
                by_id(supplier)?,
                owner.as_deref().map(by_id).transpose()?,
            ),
            Op::Specialize { source, target } => {
                specialize::plan_specialize(self, by_id(source)?, by_id(target)?)
            }
            Op::Subset { source, target } => {
                specialize::plan_subset(self, by_id(source)?, by_id(target)?)
            }
            Op::Redefine {
                usage,
                member,
                type_end,
                multiplicity,
                value,
            } => redefine::plan_redefine(
                self,
                by_id(usage)?,
                by_id(member)?,
                &redefine::RedefineSpec {
                    ty: type_end.as_ref().map(|e| end_arg(self, e)).transpose()?,
                    multiplicity: multiplicity.clone(),
                    value: value.clone(),
                },
            ),
            Op::RedefinePath {
                usage,
                path,
                type_end,
                multiplicity,
                value,
            } => redefine::plan_redefine_path(
                self,
                by_id(usage)?,
                path,
                &redefine::RedefineSpec {
                    ty: type_end.as_ref().map(|e| end_arg(self, e)).transpose()?,
                    multiplicity: multiplicity.clone(),
                    value: value.clone(),
                },
            ),
            Op::SetSubsetting { id, refs } => {
                shorthand::plan_set_subsetting(self, by_id(id)?, refs)
            }
            Op::SetRedefinition { id, refs } => {
                shorthand::plan_set_redefinition(self, by_id(id)?, refs)
            } // @batch3-structural-arms
            Op::Nest { id, owner } => nest::plan_nest(self, by_id(id)?, by_id(owner)?),
            Op::Convert { id, kind } => repair::plan_convert(self, by_id(id)?, kind),
            Op::ReplaceReference { holder, from, to } => {
                repair::plan_replace_reference(self, by_id(holder)?, by_id(from)?, by_id(to)?)
            }
            Op::Reverse { id } => repair::plan_reverse(self, by_id(id)?),
            Op::Duplicate {
                ids,
                owner,
                with_contents,
                with_references,
                name,
            } => {
                let els = ids
                    .iter()
                    .map(|i| by_id(i))
                    .collect::<Result<Vec<_>, _>>()?;
                duplicate::plan_duplicate(
                    self,
                    &els,
                    &duplicate::DuplicateOptions {
                        owner: owner.as_deref().map(by_id).transpose()?,
                        with_contents: with_contents.unwrap_or(true),
                        with_references: with_references.unwrap_or(true),
                        name: name.clone(),
                    },
                )
            }
            Op::AddVariant {
                variation,
                name,
                type_end,
            } => variability::plan_add_variant(
                self,
                by_id(variation)?,
                &variability::VariantSpec {
                    name: name.clone(),
                    ty: type_end.as_ref().map(|e| end_arg(self, e)).transpose()?,
                },
            ),
            Op::CreateVariation {
                owner,
                kind,
                definition,
                name,
                type_end,
                variants,
            } => variability::plan_create_variation(
                self,
                by_id(owner)?,
                &variability::VariationSpec {
                    kind: kind.clone(),
                    definition: definition.unwrap_or(false),
                    name: name.clone(),
                    ty: type_end.as_ref().map(|e| end_arg(self, e)).transpose()?,
                    variants: variants
                        .iter()
                        .map(|v| {
                            Ok(variability::VariantSpec {
                                name: v.name.clone(),
                                ty: v.type_end.as_ref().map(|e| end_arg(self, e)).transpose()?,
                            })
                        })
                        .collect::<Result<Vec<_>, Refused>>()?,
                },
            ),
            Op::SetVariation { id, on } => variability::plan_set_variation(self, by_id(id)?, *on),
            Op::MarkVariant { id } => variability::plan_mark_variant(self, by_id(id)?),
            Op::SetVariant {
                usage,
                point,
                variant,
            } => variability::plan_set_variant(
                self,
                by_id(usage)?,
                by_id(point)?,
                variant.as_deref().map(by_id).transpose()?,
            ),
            Op::Include {
                source,
                target,
                name,
            } => use_case::plan_include(self, by_id(source)?, by_id(target)?, name.as_deref()),
            Op::MoveMember {
                id,
                owner,
                position,
                after,
                before,
            } => move_member::plan_move_member(
                self,
                by_id(id)?,
                &move_member::MoveTarget {
                    owner: owner.as_deref().map(by_id).transpose()?,
                    position: position.clone(),
                    after: after.as_deref().map(by_id).transpose()?,
                    before: before.as_deref().map(by_id).transpose()?,
                },
                false,
            ),
            Op::DeleteImpact { id } => {
                let report = self.delete_impact(id, &[])?;
                Ok(Plan {
                    description: delete_impact::format_delete_impact(&report),
                    affected_ids: vec![id.clone()],
                    ..Plan::default()
                })
            }
            // @batch3-requirements-arms
            Op::AddMetadata { .. }
            | Op::WithMetadata { .. }
            | Op::RemoveMetadata { .. }
            | Op::SetValue { .. }
            | Op::AddRequirementConstraint { .. }
            | Op::AddStakeholder { .. }
            | Op::AddFramedConcern { .. }
            | Op::Verify { .. }
            | Op::RemoveVerify { .. }
            | Op::RemoveSatisfy { .. }
            | Op::Derivation { .. }
            | Op::RemoveDerivation { .. }
            | Op::AddSection { .. }
            | Op::AddParagraph { .. } => requirements::dispatch(self, op),
            // @batch3-behavior-arms
            Op::AddSuccession {
                owner,
                source,
                target,
                guard,
            } => {
                let o = by_id(owner)?;
                behavior::plan_add_succession(
                    self,
                    o,
                    behavior::node_arg(self, o, source)?,
                    behavior::node_arg(self, o, target)?,
                    guard.as_deref(),
                )
            }
            Op::AddTransition {
                owner,
                source,
                target,
                trigger,
                guard,
                effect,
            } => {
                let o = by_id(owner)?;
                behavior::plan_add_transition(
                    self,
                    o,
                    behavior::node_arg(self, o, source)?,
                    behavior::node_arg(self, o, target)?,
                    &behavior::TParts {
                        trigger: trigger.clone(),
                        guard: guard.clone(),
                        effect: effect.clone(),
                    },
                )
            }
            Op::SetTransition {
                id,
                trigger,
                guard,
                effect,
            } => behavior::plan_set_transition(
                self,
                by_id(id)?,
                &behavior::TParts {
                    trigger: trigger.clone(),
                    guard: guard.clone(),
                    effect: effect.clone(),
                },
            ),
            Op::AddMessage {
                owner,
                from,
                to,
                name,
                item_type,
                new_part,
                after,
            } => {
                if after.is_some_and(|k| k < -1) {
                    return refuse("The message position must be -1 (before the first message) or the index of a message.");
                }
                behavior::plan_add_message(
                    self,
                    by_id(owner)?,
                    from,
                    to,
                    &behavior::MessageSpec {
                        name: name.clone(),
                        item_type: item_type.as_ref().map(|e| end_arg(self, e)).transpose()?,
                        new_part: *new_part,
                        after: after.filter(|k| *k >= 0).map(|k| k as usize),
                        before_first: *after == Some(-1),
                    },
                )
            }
            Op::DeleteBehavior { id } => behavior::plan_delete_behavior(self, by_id(id)?),
            Op::AddPseudoNode {
                owner,
                kind,
                target,
            } => behavior::plan_add_pseudo_node(
                self,
                by_id(owner)?,
                kind,
                target.as_deref().map(by_id).transpose()?,
            ),
            Op::AddStateAction { id, kind, text } => {
                behavior::plan_add_state_action(self, by_id(id)?, kind, text)
            }
            Op::SetStateAction { id, kind, text } => {
                behavior::plan_set_state_action(self, by_id(id)?, kind, text)
            }
            Op::RemoveStateAction { id, kind } => {
                behavior::plan_remove_state_action(self, by_id(id)?, kind)
            }
            Op::AddConnectedNode {
                owner,
                source,
                kind,
                relation,
                name,
            } => {
                let o = by_id(owner)?;
                behavior::plan_add_connected_node(
                    self,
                    o,
                    behavior::node_arg(self, o, source)?,
                    kind,
                    relation,
                    name,
                )
            }
            Op::ExportPackage {
                id,
                target_uri,
                mode,
            } => export_package::plan_export_package(
                self,
                by_id(id)?,
                &export_package::ExportOptions {
                    target_uri,
                    copy: mode.as_deref() == Some("copy"),
                },
            ),
            Op::AddMember {
                owner,
                kind,
                name,
                short_name,
                type_end,
                documentation,
            } => add_member::plan_add_member(
                self,
                by_id(owner)?,
                &add_member::AddMember {
                    kind: kind.clone(),
                    name: name.clone(),
                    short_name: short_name.clone(),
                    ty: type_end.as_ref().map(|e| end_arg(self, e)).transpose()?,
                    documentation: documentation.clone(),
                },
            ),
            Op::ImportPackage { owner, target } => {
                export_package::plan_import_package(self, by_id(owner)?, by_id(target)?)
            }
            Op::FindReplace {
                find,
                replace,
                scope,
                match_case,
                whole_word,
                only,
            } => find_replace::plan_find_replace(
                self,
                &FindReplaceOptions {
                    find: find.clone(),
                    replace: replace.clone(),
                    scope: Scope::parse(scope.as_deref()),
                    match_case: match_case.unwrap_or(false),
                    whole_word: whole_word.unwrap_or(false),
                },
                only.as_ref()
                    .map(|v| v.iter().cloned().collect::<std::collections::HashSet<_>>())
                    .as_ref(),
            ),
            Op::Reconnect { id, end, node } => {
                let st = by_id(id)?;
                let owner = self.ws.owner(st).unwrap_or(st);
                behavior::plan_reconnect(self, st, end, behavior::node_arg(self, owner, node)?)
            }
        }
    }

    /// What deleting an element changes (read-only; design D109). `diagrams` are the loaded
    /// diagram files whose nodes are counted.
    pub fn delete_impact(
        &self,
        id: &str,
        diagrams: &[DiagramRefs],
    ) -> Result<DeleteImpactReport, Refused> {
        let e = self.eid_of_id(id).ok_or_else(|| Refused {
            refused: format!("No element has the ID {id}; refresh and try again."),
        })?;
        Ok(delete_impact::plan_delete_impact(self, e, diagrams))
    }

    /// Validate the edits and wrap them in a plan; `affected` are the elements the plan changes or reads.
    /// `finish`, and every existing name must keep resolving to the same element (type changes
    /// can change inherited name resolution).
    pub(crate) fn finish_resolving(
        &self,
        edits: Vec<TextEdit>,
        affected: &[Eid],
        description: String,
    ) -> PlanResult {
        let texts = self.validate(&edits)?;
        rename::check_untouched_resolution_preserved(self, &edits, &texts)?;
        self.finish(edits, affected, description)
    }

    pub(crate) fn finish(
        &self,
        edits: Vec<TextEdit>,
        affected: &[Eid],
        description: String,
    ) -> PlanResult {
        self.validate(&edits)?;
        let mut ids: Vec<String> = Vec::new();
        for &e in affected {
            if let Some(id) = self.id_of(e) {
                if !ids.iter().any(|i| i == id) {
                    ids.push(id.to_string());
                }
            }
        }
        Ok(Plan {
            edits,
            description,
            affected_ids: ids,
            ..Plan::default()
        })
    }

    /// Whether the document of `e` may be edited; returns it.
    pub(crate) fn check_element(&self, e: Eid) -> Result<&Doc, Refused> {
        if self.ws.is_library(e) {
            return refuse(format!(
                "{} is standard library content and is read-only.",
                file_name(self.ws.uri(e.doc))
            ));
        }
        let Some(doc) = self.doc_of(e) else {
            return refuse("The element is not loaded in the model, so it cannot be edited.");
        };
        let name = file_name(&doc.uri);
        if doc
            .uri
            .split(['?', '#'])
            .next()
            .is_some_and(|p| p.to_ascii_lowercase().ends_with(".kerml"))
        {
            return refuse(format!(
                "{name} is a KerML file; editing KerML files is not supported."
            ));
        }
        if doc.errors > 0 {
            return refuse(format!(
                "{name} has a syntax error. Fix the error before editing the model; no text was changed."
            ));
        }
        Ok(doc)
    }

    pub(crate) fn describe(&self, e: Eid) -> String {
        let el = self.el(e);
        el.qualified_name
            .clone()
            .or_else(|| el.name.clone())
            .unwrap_or_else(|| format!("unnamed {}", el.kind))
    }

    /// Re-parse every changed document: a plan that leaves more syntax errors than before is refused.
    pub(crate) fn validate(&self, edits: &[TextEdit]) -> Result<HashMap<String, String>, Refused> {
        let mut texts = HashMap::new();
        let mut uris: Vec<&str> = edits.iter().map(|e| e.uri.as_str()).collect();
        uris.dedup();
        for uri in uris {
            if texts.contains_key(uri) {
                continue;
            }
            let Some(doc) = self.doc_by_uri(uri) else {
                return refuse(format!(
                    "{} is not loaded, so the edit cannot be checked.",
                    file_name(uri)
                ));
            };
            let group: Vec<&TextEdit> = edits.iter().filter(|e| e.uri == uri).collect();
            let new = match apply_edits(&doc.text, &group) {
                Ok(t) => t,
                Err(e) => {
                    return refuse(format!(
                        "The planned edits for {} conflict ({e}); nothing was changed.",
                        file_name(uri)
                    ))
                }
            };
            let p = parse_with(&new, dialect_of(uri));
            let errors = p.errors.len() + p.error_node_count();
            if errors > doc.errors {
                let detail = p
                    .errors
                    .first()
                    .map(|e| format!(" ({})", describe_parse_error(e, &new)))
                    .unwrap_or_default();
                return refuse(format!(
                    "The edit would leave a syntax error in {}{detail}; nothing was changed.",
                    file_name(uri)
                ));
            }
            texts.insert(uri.to_string(), new);
        }
        Ok(texts)
    }
}

fn end_arg(p: &Project, e: &End) -> Result<connect::EndArg, Refused> {
    match (&e.id, &e.text) {
        (Some(id), _) => p
            .eid_of_id(id)
            .map(connect::EndArg::El)
            .ok_or_else(|| Refused {
                refused: format!("No element has the ID {id}; refresh and try again."),
            }),
        (None, Some(t)) => Ok(connect::EndArg::Text(t.clone())),
        _ => refuse("A reference needs an element ID or text."),
    }
}

pub(crate) fn vis_str(v: crate::model::Visibility) -> &'static str {
    match v {
        crate::model::Visibility::Public => "public",
        crate::model::Visibility::Private => "private",
        crate::model::Visibility::Protected => "protected",
    }
}

pub(crate) fn file_name(uri: &str) -> String {
    uri.split(['?', '#'])
        .next()
        .unwrap_or(uri)
        .rsplit('/')
        .next()
        .unwrap_or(uri)
        .to_string()
}

/// Run a JSON array of operations (or one operation) against a project, returning a JSON array
/// of results (`Plan` or `{"refused": ...}`). Used by the parity test and the LSP layer.
pub fn plan_json(project: &Project, ops: &str) -> Result<String, String> {
    let v: serde_json::Value = serde_json::from_str(ops).map_err(|e| e.to_string())?;
    let list = match v {
        serde_json::Value::Array(a) => a,
        one => vec![one],
    };
    let mut out = Vec::new();
    for o in list {
        let op: Op = serde_json::from_value(o).map_err(|e| e.to_string())?;
        out.push(
            match project.plan(&op) {
                Ok(p) => serde_json::to_value(p),
                Err(r) => serde_json::to_value(r),
            }
            .map_err(|e| e.to_string())?,
        );
    }
    serde_json::to_string(&out).map_err(|e| e.to_string())
}

/// The parser's first error as `message at line L, column C of the new text` (#858).
fn describe_parse_error(e: &crate::parser::ParseError, text: &str) -> String {
    let off = e.offset.min(text.len());
    let before = &text.as_bytes()[..off];
    let line = before.iter().filter(|&&b| b == b'\n').count() + 1;
    let col = off
        - before
            .iter()
            .rposition(|&b| b == b'\n')
            .map_or(0, |i| i + 1)
        + 1;
    format!("{} at line {line}, column {col} of the new text", e.message)
}
