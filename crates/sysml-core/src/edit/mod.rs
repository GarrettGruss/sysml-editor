//! Edit planner (design D128/D133, tasks 4.1 and 4.1a): ID-addressed operations in, a plan out
//! (text edits per file, sidecar ID changes, affected IDs). The core never applies a plan and
//! never imports LSP or VS Code types. Ports `src/edit/` of the TypeScript planner; edits keep
//! formatting and comments because they are splices into the lossless text.
//!
//! Guarantees (same as the TypeScript planner): refuse when a file has syntax errors, is library
//! content or KerML; the edited text must not parse with more errors than before; a rename must
//! keep every resolvable reference resolving to the same declaration. Offsets are byte offsets.

mod decl;
mod delete;
mod insert;
mod props;
mod refscan;
mod rename;
#[cfg(test)]
mod tests;
mod text;

use crate::ids::{reconcile, FileInput, Sidecar};
use crate::lexer::{lex, Token};
use crate::model::{Element, ElementId, ElementTree};
use crate::parser::{parse_with, Dialect};
use crate::workspace::{Eid, Workspace};
use serde::{Deserialize, Serialize};
use std::collections::HashMap;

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
        #[serde(default)]
        position: Position,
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
}

/// One source file of a project.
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
    by_id: HashMap<String, (usize, ElementId)>,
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
        let ids = reconcile(prev, &inputs, 0)
            .map(|r| r.ids)
            .unwrap_or_default();
        drop(inputs);
        let mut by_id = HashMap::new();
        for (i, d) in docs.iter_mut().enumerate() {
            d.ids = ids.get(i).cloned().unwrap_or_default();
            for (el, id) in d.ids.iter().enumerate() {
                by_id.insert(id.clone(), (i, el));
            }
        }
        Project { ws, docs, by_id }
    }

    /// The same project with some documents replaced by new texts (used to check a plan).
    pub fn with_texts(&self, changes: &HashMap<String, String>) -> Project {
        let files: Vec<SourceFile> = self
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
        Project::new(&files, &Sidecar::default())
    }

    pub fn doc_by_uri(&self, uri: &str) -> Option<&Doc> {
        self.docs.iter().find(|d| d.uri == uri)
    }

    pub fn doc_of(&self, id: Eid) -> Option<&Doc> {
        self.docs.iter().find(|d| d.slot == id.doc)
    }

    pub fn eid_of_id(&self, id: &str) -> Option<Eid> {
        let &(d, el) = self.by_id.get(id)?;
        Some(Eid {
            doc: self.docs[d].slot,
            el: el as u32,
        })
    }

    pub fn id_of(&self, e: Eid) -> Option<&str> {
        self.doc_of(e)?.ids.get(e.el as usize).map(String::as_str)
    }

    pub fn el(&self, e: Eid) -> &Element {
        self.ws.el(e)
    }

    /// Plan one operation.
    pub fn plan(&self, op: &Op) -> PlanResult {
        let by_id = |id: &str| {
            self.eid_of_id(id).ok_or_else(|| Refused {
                refused: format!("No element has the ID {id}; refresh and try again."),
            })
        };
        match op {
            Op::Create { owner, .. } => insert::plan_create(self, by_id(owner)?, op),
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
        }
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
                return refuse(format!(
                    "The edit would leave a syntax error in {}; nothing was changed.",
                    file_name(uri)
                ));
            }
            texts.insert(uri.to_string(), new);
        }
        Ok(texts)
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
