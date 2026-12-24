//! The workspace index (design D130): the element trees of the open documents plus the standard
//! library, with a root-name index and a qualified-name index across all of them. Name
//! resolution lives in [`crate::resolve`].

use crate::model::{element_referenced_names, Element, ElementId, ElementTree};
use crate::snapshot::Library;
use std::collections::{HashMap, HashSet};
use std::sync::Arc;

/// An element of the workspace: a document slot and an element index within its tree. Slots
/// below the library size are library documents.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub struct Eid {
    pub doc: u32,
    pub el: u32,
}

/// A workspace document.
#[derive(Debug, Clone)]
pub struct Document {
    pub uri: String,
    pub tree: ElementTree,
    /// Names the tree declares and names it refers to (reverse-index inputs).
    declared: HashSet<String>,
    referenced: HashSet<String>,
    /// Per declared name, a hash of everything resolution can depend on in the elements with
    /// that name (no source positions); and the same for import elements.
    prints: HashMap<String, u64>,
    imports: u64,
}

/// Per-name structural fingerprints of a tree (see [`Document::prints`]).
fn fingerprints(tree: &ElementTree) -> (HashMap<String, u64>, u64) {
    use std::hash::{Hash, Hasher};
    let mut prints: HashMap<String, u64> = HashMap::new();
    let mut imports = 0u64;
    for e in &tree.elements {
        let mut h = std::collections::hash_map::DefaultHasher::new();
        e.kind.hash(&mut h);
        (e.is_definition, e.is_usage, e.is_reference, e.name_implicit).hash(&mut h);
        (&e.name, &e.short_name, &e.qualified_name).hash(&mut h);
        e.owner
            .and_then(|o| tree.elements[o].qualified_name.as_ref())
            .hash(&mut h);
        (&e.types, &e.specializes, &e.subsets, &e.redefines).hash(&mut h);
        (
            &e.references,
            &e.alias_for,
            &e.type_names,
            &e.type_conjugated,
        )
            .hash(&mut h);
        (&e.ends, &e.multiplicity, &e.scope_names).hash(&mut h);
        format!("{:?}{:?}", e.direction, e.visibility).hash(&mut h);
        if let Some(i) = &e.import_info {
            (&i.target, i.wildcard, i.recursive, i.all).hash(&mut h);
        }
        let v = h.finish();
        if e.import_info.is_some() {
            imports = imports.wrapping_add(v);
        }
        for n in [&e.name, &e.short_name].into_iter().flatten() {
            let slot = prints.entry(n.clone()).or_insert(0);
            *slot = slot.wrapping_add(v);
        }
    }
    (prints, imports)
}

impl Document {
    fn new(uri: String, tree: ElementTree) -> Document {
        let (prints, imports) = fingerprints(&tree);
        Document {
            uri,
            declared: tree.declared_names(),
            referenced: tree.referenced_names(),
            tree,
            prints,
            imports,
        }
    }
}

/// Library packages a workspace document may redeclare; the workspace declaration then replaces
/// the bundled one.
const SHADOWABLE_LIBRARY_PACKAGES: &[&str] = &["DocumentAnnotations"];

/// Library plus workspace documents and their indexes.
#[derive(Debug, Clone)]
pub struct Workspace {
    lib: Arc<Library>,
    docs: Vec<Option<Document>>,
    by_uri: HashMap<String, u32>,
    roots: HashMap<String, Vec<Eid>>,
    by_qn: HashMap<String, Vec<Eid>>,
    /// Count of workspace declarations per name or short name.
    declared: HashMap<String, u32>,
    /// Name to the workspace slots that refer to it (the name-to-files reverse index).
    referrers: HashMap<String, Vec<u32>>,
    revision: u64,
    /// URI prefix of the project's own files, when the workspace also holds those of its open
    /// dependencies: their elements come after the project's own ones of the same name.
    home: Option<String>,
}

impl Workspace {
    /// A workspace with no documents on top of `lib`.
    pub fn new(lib: Arc<Library>) -> Workspace {
        Workspace {
            lib,
            docs: Vec::new(),
            by_uri: HashMap::new(),
            roots: HashMap::new(),
            by_qn: HashMap::new(),
            declared: HashMap::new(),
            referrers: HashMap::new(),
            revision: 0,
            home: None,
        }
    }

    /// The URI (with a trailing slash) of the project this workspace is the model of; set before
    /// documents are added.
    pub fn set_home(&mut self, prefix: String) {
        self.home = Some(prefix);
    }

    /// Whether the document belongs to a dependency (always false without a home).
    pub fn is_dependency_doc(&self, doc: u32) -> bool {
        self.home
            .as_ref()
            .is_some_and(|h| !self.is_library_doc(doc) && !self.uri(doc).starts_with(h.as_str()))
    }

    /// Bumped on every change; caches built from the workspace are valid for one revision.
    pub fn revision(&self) -> u64 {
        self.revision
    }

    /// Whether any document, library included, declares `name` (or a short name `name`).
    pub fn is_declared_name(&self, name: &str) -> bool {
        self.declared.contains_key(name) || self.lib.declared_names().contains(name)
    }

    /// A workspace on top of the embedded standard library.
    pub fn with_embedded_library() -> Workspace {
        Workspace::new(Library::embedded())
    }

    pub fn library(&self) -> &Arc<Library> {
        &self.lib
    }

    /// Root elements of the library documents.
    pub fn library_roots(&self) -> Vec<Eid> {
        (0..self.lib_len())
            .flat_map(|d| self.doc_roots(d))
            .collect()
    }

    fn lib_len(&self) -> u32 {
        self.lib.docs.len() as u32
    }

    /// Add or replace the document `uri`. Returns its slot.
    pub fn set_document(&mut self, uri: &str, tree: ElementTree) -> u32 {
        self.update_document(uri, tree).0
    }

    /// Add or replace the document `uri` and update only its share of the indexes. Returns its
    /// slot and the slots of the other documents that refer to a name the old or the new
    /// version declares (the documents whose resolution may change).
    pub fn update_document(&mut self, uri: &str, tree: ElementTree) -> (u32, Vec<u32>) {
        let base = self.lib_len();
        let doc = Document::new(uri.to_string(), tree);
        let mut names: HashSet<String> = doc.declared.clone();
        let mut all = false;
        let mut created = false;
        let slot = if let Some(&s) = self.by_uri.get(uri) {
            let old = self.docs[(s - base) as usize].take().expect("slot");
            self.unindex(s, &old);
            // Only names whose elements changed structurally can change a dependent; a changed
            // import can change what any name means, so then every document is a dependent.
            names = old
                .prints
                .keys()
                .chain(doc.prints.keys())
                .filter(|n| old.prints.get(*n) != doc.prints.get(*n))
                .cloned()
                .collect();
            all = old.imports != doc.imports;
            self.docs[(s - base) as usize] = Some(doc);
            s
        } else {
            self.docs.push(Some(doc));
            let s = base + self.docs.len() as u32 - 1;
            self.by_uri.insert(uri.to_string(), s);
            created = true;
            s
        };
        self.index_slot(slot);
        self.revision += 1;
        let deps = if all {
            self.workspace_docs()
                .map(|(s, _)| s)
                .filter(|s| *s != slot)
                .collect()
        } else {
            let mut deps = self.dependents_of(&names, slot);
            if created {
                deps.extend(self.sharing_imports(self.tree(slot), slot));
                deps.sort_unstable();
                deps.dedup();
            }
            deps
        };
        (slot, deps)
    }

    /// Add many new documents at once (cold start); later duplicates of a URI replace earlier
    /// ones. The indexes are built once.
    pub fn add_documents(&mut self, docs: Vec<(String, ElementTree)>) {
        for (uri, tree) in docs {
            let base = self.lib_len();
            let doc = Document::new(uri.clone(), tree);
            if let Some(&s) = self.by_uri.get(&uri) {
                let old = self.docs[(s - base) as usize].take().expect("slot");
                self.unindex(s, &old);
                self.docs[(s - base) as usize] = Some(doc);
                self.index_slot(s);
            } else {
                self.docs.push(Some(doc));
                let s = base + self.docs.len() as u32 - 1;
                self.by_uri.insert(uri, s);
                self.index_slot(s);
            }
        }
        self.revision += 1;
    }

    /// Drop the document `uri` if present.
    pub fn remove_document(&mut self, uri: &str) {
        self.take_document(uri);
    }

    /// Drop the document `uri`; returns the slots of the documents that referred to a name it
    /// declared.
    pub fn take_document(&mut self, uri: &str) -> Vec<u32> {
        let base = self.lib_len();
        let Some(s) = self.by_uri.remove(uri) else {
            return Vec::new();
        };
        let old = self.docs[(s - base) as usize].take().expect("slot");
        self.unindex(s, &old);
        self.revision += 1;
        let mut deps = self.dependents_of(&old.declared, s);
        deps.extend(self.sharing_imports(&old.tree, s));
        deps.sort_unstable();
        deps.dedup();
        deps
    }

    /// Add names the document `uri` refers to that its tree does not hold (metadata tags, which
    /// are read from the text), so a change of their declaration lists the document too.
    pub fn add_references(&mut self, uri: &str, names: impl IntoIterator<Item = String>) {
        let Some(&s) = self.by_uri.get(uri) else {
            return;
        };
        let at = (s - self.lib_len()) as usize;
        let Some(d) = self.docs[at].as_mut() else {
            return;
        };
        for n in names {
            if d.referenced.insert(n.clone()) {
                self.referrers.entry(n).or_default().push(s);
            }
        }
    }

    /// Slots of the documents that declare the namespace owning the import `e` of `tree` (they
    /// share its members and imports with `tree`'s), and the namespace's names.
    fn importing_namespace<'t>(
        &self,
        tree: &'t ElementTree,
        e: &Element,
    ) -> (Vec<u32>, Vec<&'t String>) {
        let Some(o) = e.owner.map(|o| &tree.elements[o]) else {
            return (Vec::new(), Vec::new());
        };
        let base = self.lib_len();
        let docs = o
            .qualified_name
            .as_ref()
            .and_then(|q| self.by_qn.get(q))
            .into_iter()
            .flatten()
            .map(|e| e.doc)
            .filter(|d| *d >= base)
            .collect();
        (
            docs,
            [&o.name, &o.short_name].into_iter().flatten().collect(),
        )
    }

    /// Documents other than `except` that declare a namespace into which `tree` imports: when
    /// `tree` comes or goes, so do its imports there, and any name written in them may change.
    fn sharing_imports(&self, tree: &ElementTree, except: u32) -> Vec<u32> {
        tree.elements
            .iter()
            .filter(|e| e.import_info.is_some())
            .flat_map(|e| self.importing_namespace(tree, e).0)
            .filter(|s| *s != except)
            .collect()
    }

    /// Documents whose resolution may change when `names` change: the referrers of the names,
    /// then, transitively, the referrers of the names that a referrer derives from them (an
    /// element that specializes, types, subsets, redefines or aliases one of the names passes the
    /// change on under its own name; an import passes it on under the name of the namespace that
    /// imports, also to the other documents that declare that namespace). The changed document
    /// itself (`except`) passes changes on but is not listed. A visited set ends cycles.
    fn dependents_of(&self, names: &HashSet<String>, except: u32) -> Vec<u32> {
        let base = self.lib_len();
        let mut docs: HashSet<u32> = HashSet::new();
        let mut seen: HashSet<&str> = names.iter().map(String::as_str).collect();
        let mut frontier: Vec<&str> = seen.iter().copied().collect();
        let mut scratch = HashSet::new();
        while !frontier.is_empty() {
            let current: HashSet<&str> = frontier.drain(..).collect();
            let hit: HashSet<u32> = current
                .iter()
                .filter_map(|n| self.referrers.get(*n))
                .flatten()
                .copied()
                .collect();
            for s in hit {
                docs.insert(s);
                let Some(d) = self.docs[(s - base) as usize].as_ref() else {
                    continue;
                };
                for e in &d.tree.elements {
                    scratch.clear();
                    element_referenced_names(e, &mut scratch);
                    if !scratch.iter().any(|r| current.contains(r.as_str())) {
                        continue;
                    }
                    let mut passed: Vec<&String> =
                        [&e.name, &e.short_name].into_iter().flatten().collect();
                    if e.import_info.is_some() {
                        let (sharing, owner) = self.importing_namespace(&d.tree, e);
                        docs.extend(sharing);
                        passed.extend(owner);
                    }
                    for n in passed {
                        if seen.insert(n.as_str()) {
                            frontier.push(n.as_str());
                        }
                    }
                }
            }
        }
        docs.remove(&except);
        let mut out: Vec<u32> = docs.into_iter().collect();
        out.sort_unstable();
        out
    }

    /// Remove `slot`'s entries from every index (`old` is the document that was in it).
    fn unindex(&mut self, slot: u32, old: &Document) {
        let drop_slot = |m: &mut HashMap<String, Vec<Eid>>, key: &String| {
            if let Some(v) = m.get_mut(key) {
                v.retain(|e| e.doc != slot);
                if v.is_empty() {
                    m.remove(key);
                }
            }
        };
        for e in &old.tree.elements {
            if let Some(qn) = &e.qualified_name {
                drop_slot(&mut self.by_qn, qn);
            }
        }
        for r in &old.tree.roots {
            let e = &old.tree.elements[*r];
            for n in [&e.name, &e.short_name].into_iter().flatten() {
                drop_slot(&mut self.roots, n);
            }
        }
        for n in &old.declared {
            if let Some(c) = self.declared.get_mut(n) {
                *c -= 1;
                if *c == 0 {
                    self.declared.remove(n);
                }
            }
        }
        for n in &old.referenced {
            if let Some(v) = self.referrers.get_mut(n) {
                v.retain(|s| *s != slot);
                if v.is_empty() {
                    self.referrers.remove(n);
                }
            }
        }
    }

    /// Add `slot`'s document to every index, keeping each list ordered by slot.
    fn index_slot(&mut self, slot: u32) {
        let base = self.lib_len();
        let d = self.docs[(slot - base) as usize].as_ref().expect("slot");
        let mut roots = HashMap::new();
        let mut by_qn = HashMap::new();
        index_tree(slot, &d.tree, &mut roots, &mut by_qn);
        let (docs, home) = (&self.docs, self.home.as_deref());
        // The project's own documents first, then in the order they came.
        let order = |e: &Eid| {
            let late = home.is_some_and(|h| {
                docs[(e.doc - base) as usize]
                    .as_ref()
                    .is_some_and(|d| !d.uri.starts_with(h))
            });
            (late, e.doc)
        };
        for (k, v) in roots {
            let list = self.roots.entry(k).or_default();
            list.extend(v);
            list.sort_by_key(order);
        }
        for (k, v) in by_qn {
            let list = self.by_qn.entry(k).or_default();
            list.extend(v);
            list.sort_by_key(order);
        }
        for n in &d.declared {
            *self.declared.entry(n.clone()).or_insert(0) += 1;
        }
        for n in &d.referenced {
            self.referrers.entry(n.clone()).or_default().push(slot);
        }
    }

    /// The slot of a workspace document.
    pub fn slot_of(&self, uri: &str) -> Option<u32> {
        self.by_uri.get(uri).copied()
    }

    /// Slots and URIs of the workspace (non-library) documents.
    pub fn workspace_docs(&self) -> impl Iterator<Item = (u32, &Document)> {
        let base = self.lib_len();
        self.docs
            .iter()
            .enumerate()
            .filter_map(move |(i, d)| d.as_ref().map(|d| (base + i as u32, d)))
    }

    pub fn tree(&self, doc: u32) -> &ElementTree {
        let n = self.lib_len();
        if doc < n {
            &self.lib.docs[doc as usize].tree
        } else {
            &self.docs[(doc - n) as usize]
                .as_ref()
                .expect("removed document")
                .tree
        }
    }

    pub fn uri(&self, doc: u32) -> &str {
        let n = self.lib_len();
        if doc < n {
            &self.lib.docs[doc as usize].uri
        } else {
            &self.docs[(doc - n) as usize]
                .as_ref()
                .expect("removed document")
                .uri
        }
    }

    pub fn is_library_doc(&self, doc: u32) -> bool {
        doc < self.lib_len()
    }

    pub fn is_library(&self, id: Eid) -> bool {
        self.is_library_doc(id.doc)
    }

    pub fn el(&self, id: Eid) -> &Element {
        &self.tree(id.doc).elements[id.el as usize]
    }

    pub fn owner(&self, id: Eid) -> Option<Eid> {
        self.el(id).owner.map(|o| Eid {
            doc: id.doc,
            el: o as u32,
        })
    }

    pub fn members(&self, id: Eid) -> impl Iterator<Item = Eid> + '_ {
        let doc = id.doc;
        self.el(id)
            .children
            .iter()
            .map(move |c| Eid { doc, el: *c as u32 })
    }

    pub fn doc_roots(&self, doc: u32) -> impl Iterator<Item = Eid> + '_ {
        self.tree(doc)
            .roots
            .iter()
            .map(move |r| Eid { doc, el: *r as u32 })
    }

    pub fn eid(&self, doc: u32, el: ElementId) -> Eid {
        Eid { doc, el: el as u32 }
    }

    /// Root elements across all documents with this name or short name.
    pub fn roots_named(&self, name: &str) -> Vec<Eid> {
        let mut out: Vec<Eid> = self.lib.roots.get(name).cloned().unwrap_or_default();
        if let Some(w) = self.roots.get(name) {
            out.extend_from_slice(w);
        }
        self.unshadowed(name, out)
    }

    /// Qualified names of workspace elements that end with the segments of `tail` (`unit::radio`
    /// matches `A::B::unit::radio`), the shortest first, at most `cap`; the name itself is not listed.
    pub fn qualified_names_ending(&self, tail: &str, cap: usize) -> Vec<&str> {
        let suffix = format!("::{tail}");
        let mut out: Vec<&str> = self
            .by_qn
            .keys()
            .map(String::as_str)
            .filter(|k| k.ends_with(&suffix))
            .collect();
        out.sort_unstable_by_key(|k| (k.len(), *k));
        out.truncate(cap);
        out
    }

    /// Elements with this qualified name across all documents (merged declarations).
    pub fn with_qualified_name(&self, qn: &str) -> Vec<Eid> {
        let mut out: Vec<Eid> = self.lib.by_qn.get(qn).cloned().unwrap_or_default();
        if let Some(w) = self.by_qn.get(qn) {
            out.extend_from_slice(w);
        }
        let root = qn.split("::").next().unwrap_or("");
        self.unshadowed(root, out)
    }

    fn unshadowed(&self, root: &str, list: Vec<Eid>) -> Vec<Eid> {
        if !SHADOWABLE_LIBRARY_PACKAGES.contains(&root)
            || list.len() < 2
            || !list.iter().any(|e| self.is_library(*e))
        {
            return list;
        }
        let ws_declares = self.roots.get(root).is_some_and(|v| !v.is_empty());
        if !ws_declares {
            return list;
        }
        list.into_iter().filter(|e| !self.is_library(*e)).collect()
    }
}

/// Fill the root-name and qualified-name indexes of one document.
pub(crate) fn index_tree(
    doc: u32,
    tree: &ElementTree,
    roots: &mut HashMap<String, Vec<Eid>>,
    by_qn: &mut HashMap<String, Vec<Eid>>,
) {
    for (i, e) in tree.elements.iter().enumerate() {
        if let Some(qn) = &e.qualified_name {
            by_qn
                .entry(qn.clone())
                .or_default()
                .push(Eid { doc, el: i as u32 });
        }
    }
    for r in &tree.roots {
        let e = &tree.elements[*r];
        let id = Eid { doc, el: *r as u32 };
        if let Some(n) = &e.name {
            roots.entry(n.clone()).or_default().push(id);
        }
        if let Some(s) = &e.short_name {
            if e.name.as_ref() != Some(s) {
                roots.entry(s.clone()).or_default().push(id);
            }
        }
    }
}
