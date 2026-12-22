//! The state that belongs to one project: its engine (files, parse results), its element IDs and
//! the bookkeeping that follows from them (D242). The server keeps what belongs to a URI (open
//! documents, versions, published diagnostics) and reaches the model through this type.

use std::collections::BTreeSet;
use std::path::PathBuf;
use std::time::Instant;

use sysml_core::engine::Engine;
use sysml_core::ids::IdTable;

/// One model: an engine, the IDs of its elements and the work still to do on them.
pub(crate) struct ProjectModel {
    pub(crate) engine: Engine,
    /// Documents whose diagnostics are stale after an edit elsewhere (dependents), validated
    /// in a second pass after the edited documents were published.
    pub(crate) pending: BTreeSet<String>,
    /// Stable IDs handed out by the model requests.
    pub(crate) ids: IdTable,
    /// Files whose IDs are to be reconciled at the end of the current change.
    pub(crate) touch: BTreeSet<String>,
    /// Home of `.sysml/ids.json` and base of the paths stored in it.
    pub(crate) root: Option<PathBuf>,
    /// Since when the sidecar has unsaved changes (saved after a quiet moment).
    pub(crate) ids_dirty_since: Option<Instant>,
}

impl ProjectModel {
    pub(crate) fn new(engine: Engine, root: Option<PathBuf>) -> ProjectModel {
        ProjectModel {
            engine,
            pending: BTreeSet::new(),
            ids: IdTable::default(),
            touch: BTreeSet::new(),
            root,
            ids_dirty_since: None,
        }
    }
}
