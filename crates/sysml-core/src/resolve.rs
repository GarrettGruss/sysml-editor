//! SysML name lookup (design D130), ported from `src/model/resolve.ts`.
//!
//! Lexical scopes outward from the element (its own members, then each owner), then the
//! document's top level, then the root packages of all documents. In each namespace: direct
//! members by name or short name, aliases, then imports (`private import A::B;`, `A::*`, `A::**`).
//! Qualified names resolve segment by segment; a namespace declared in several documents is
//! merged; `public import` re-exports are followed (cycles are cut). Only public imports and
//! members are visible from outside a namespace. Members inherited through typing,
//! specialization and subsetting are found when own members and imports yield nothing; library
//! supertypes are not walked.
//!
//! The workspace is immutable while a [`Resolver`] exists, so memoized results never go stale;
//! build a new resolver after a change.

use crate::model::names::split_qualified;
use crate::model::Visibility;
use crate::workspace::{Eid, Workspace};
use std::cell::{Cell, RefCell};
use std::collections::{HashMap, HashSet};

type Guard = Vec<Eid>;

fn with(guard: &Guard, e: Eid) -> Guard {
    let mut g = guard.clone();
    g.push(e);
    g
}

fn push_unique(v: &mut Vec<Eid>, e: Eid) {
    if !v.contains(&e) {
        v.push(e);
    }
}

/// A member `el` inherits.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct InheritedMember {
    pub member: Eid,
    pub declared_in: Eid,
}

/// The memo tables of a [`Resolver`], reusable while the workspace revision is unchanged.
#[derive(Default)]
pub struct ResolverMemo {
    revision: u64,
    target_memo: HashMap<Eid, Vec<Eid>>,
    exported_memo: HashMap<(Eid, String, bool), Vec<Eid>>,
    via_memo: HashMap<(Eid, String), Vec<Eid>>,
    super_memo: HashMap<Eid, Vec<Eid>>,
    inherited_memo: HashMap<Eid, Vec<InheritedMember>>,
    /// The reference index of [`crate::nav::Nav`], built once per workspace revision.
    pub(crate) sites: Option<Vec<crate::nav::Site>>,
}

impl ResolverMemo {
    pub(crate) fn revision(&self) -> u64 {
        self.revision
    }
}

pub struct Resolver<'w> {
    ws: &'w Workspace,
    target_memo: RefCell<HashMap<Eid, Vec<Eid>>>,
    exported_memo: RefCell<HashMap<(Eid, String, bool), Vec<Eid>>>,
    /// Results computed across a cycle cut, valid only within one top-level query.
    scratch_exp: RefCell<HashMap<(Eid, String, bool), Vec<Eid>>>,
    scratch_via: RefCell<HashMap<(Eid, String), Vec<Eid>>>,
    depth: Cell<u32>,
    via_memo: RefCell<HashMap<(Eid, String), Vec<Eid>>>,
    super_memo: RefCell<HashMap<Eid, Vec<Eid>>>,
    super_busy: RefCell<HashSet<Eid>>,
    inherited_memo: RefCell<HashMap<Eid, Vec<InheritedMember>>>,
    /// Bumped whenever a cycle guard cuts a path; results computed across a cut are not memoized.
    cuts: Cell<u32>,
    /// The element whose own reference text is being resolved: it does not hide what it redefines.
    requester: Cell<Option<Eid>>,
}

impl<'w> Resolver<'w> {
    pub fn new(ws: &'w Workspace) -> Resolver<'w> {
        Resolver {
            ws,
            target_memo: RefCell::default(),
            exported_memo: RefCell::default(),
            scratch_exp: RefCell::default(),
            scratch_via: RefCell::default(),
            depth: Cell::new(0),
            via_memo: RefCell::default(),
            super_memo: RefCell::default(),
            super_busy: RefCell::default(),
            inherited_memo: RefCell::default(),
            cuts: Cell::new(0),
            requester: Cell::new(None),
        }
    }

    /// A resolver that starts with the memos of an earlier one; the memo is ignored when the
    /// workspace changed since it was taken.
    pub fn with_memo(ws: &'w Workspace, memo: ResolverMemo) -> Resolver<'w> {
        let r = Resolver::new(ws);
        if memo.revision == ws.revision() {
            *r.target_memo.borrow_mut() = memo.target_memo;
            *r.exported_memo.borrow_mut() = memo.exported_memo;
            *r.via_memo.borrow_mut() = memo.via_memo;
            *r.super_memo.borrow_mut() = memo.super_memo;
            *r.inherited_memo.borrow_mut() = memo.inherited_memo;
        }
        r
    }

    /// The memo tables, to keep for the current workspace revision.
    pub fn into_memo(self) -> ResolverMemo {
        ResolverMemo {
            revision: self.ws.revision(),
            target_memo: self.target_memo.into_inner(),
            exported_memo: self.exported_memo.into_inner(),
            via_memo: self.via_memo.into_inner(),
            super_memo: self.super_memo.into_inner(),
            inherited_memo: self.inherited_memo.into_inner(),
            sites: None,
        }
    }

    pub fn workspace(&self) -> &'w Workspace {
        self.ws
    }

    /// The first candidate of [`Resolver::resolve_all`].
    pub fn resolve(&self, name: &str, from: Eid) -> Option<Eid> {
        self.resolve_all(name, from).into_iter().next()
    }

    /// `resolve_all` for a reference written in `requester` (resolved from `scope`): the requester's
    /// own `redefines` does not hide the feature it redefines.
    pub fn resolve_all_for(&self, name: &str, scope: Eid, requester: Eid) -> Vec<Eid> {
        let saved = self.requester.replace(Some(requester));
        let r = self.resolve_all(name, scope);
        self.requester.set(saved);
        r
    }

    /// All candidates for a name, in priority order: the innermost lexical scope that yields
    /// any match wins. More than one result means the name is ambiguous.
    pub fn resolve_all(&self, name: &str, from: Eid) -> Vec<Eid> {
        self.depth.set(self.depth.get() + 1);
        let r = self.resolve_all_inner(name, from);
        self.depth.set(self.depth.get() - 1);
        if self.depth.get() == 0 {
            self.scratch_exp.borrow_mut().clear();
            self.scratch_via.borrow_mut().clear();
        }
        r
    }

    fn resolve_all_inner(&self, name: &str, from: Eid) -> Vec<Eid> {
        let mut segs = split_qualified(name);
        if segs.is_empty() {
            return Vec::new();
        }
        let mut cands: Vec<Eid>;
        if segs[0] == "$" {
            segs.remove(0);
            if segs.is_empty() {
                return Vec::new();
            }
            cands = self.ws.roots_named(&segs[0]);
        } else {
            cands = self.lexical(&segs[0], from, &Vec::new(), None);
        }
        for seg in segs.iter().skip(1) {
            if cands.is_empty() {
                break;
            }
            let mut next = Vec::new();
            for c in &cands {
                for m in self.exported(*c, seg, &Vec::new(), false) {
                    push_unique(&mut next, m);
                }
            }
            cands = next;
        }
        cands
    }

    fn members_of(&self, eq: &[Eid]) -> Vec<Eid> {
        eq.iter().flat_map(|s| self.ws.members(*s)).collect()
    }

    fn lexical(&self, seg: &str, from: Eid, guard: &Guard, no_imports_at: Option<Eid>) -> Vec<Eid> {
        let from_implicit = self.ws.el(from).name_implicit;
        let mut scope = Some(from);
        while let Some(s) = scope {
            let eqs = self.equivalents(s);
            let members = self.members_of(&eqs);
            let mut r = self.in_scope(&members, seg, guard, Some(s) == no_imports_at);
            // An implicitly named redefinition is found by the name it redefines, but not by its own redefines clause.
            r.retain(|e| *e != from || !from_implicit);
            if !r.is_empty() {
                return r;
            }
            if Some(s) != no_imports_at && !self.super_busy.borrow().contains(&s) {
                let inh = self.inherited_lookup(s, seg, false, Some(from));
                if !inh.is_empty() {
                    return inh;
                }
            }
            scope = self.ws.owner(s);
        }
        let roots: Vec<Eid> = self.ws.doc_roots(from.doc).collect();
        let r = self.in_scope(&roots, seg, guard, Some(from) == no_imports_at);
        if !r.is_empty() {
            return r;
        }
        self.ws.roots_named(seg)
    }

    /// Members visible by simple name inside a namespace: own members, aliases, then all imports.
    fn in_scope(&self, members: &[Eid], seg: &str, guard: &Guard, skip_imports: bool) -> Vec<Eid> {
        let mut out = Vec::new();
        for m in members {
            let e = self.ws.el(*m);
            if e.kind == "import" || e.kind == "expose" || !matches(e, seg) {
                continue;
            }
            if e.kind == "alias" {
                if let Some(t) = self.alias_target(*m, guard) {
                    push_unique(&mut out, t);
                }
            } else {
                push_unique(&mut out, *m);
            }
        }
        if !out.is_empty() || skip_imports {
            return out;
        }
        for imp in members {
            let e = self.ws.el(*imp);
            if e.kind != "import" || e.import_info.is_none() {
                continue;
            }
            for r in self.via_import(*imp, seg, guard) {
                push_unique(&mut out, r);
            }
        }
        out
    }

    /// What `seg` means inside `ns` when reached from outside: public members, aliases, public imports.
    fn exported(&self, ns: Eid, seg: &str, guard: &Guard, all: bool) -> Vec<Eid> {
        if guard.contains(&ns) {
            self.cuts.set(self.cuts.get() + 1);
            return Vec::new();
        }
        let eq = self.equivalents(ns);
        let key = (eq[0], seg.to_string(), all);
        if let Some(m) = self.scratch_exp.borrow().get(&key) {
            return m.clone();
        }
        if let Some(m) = self.exported_memo.borrow().get(&key) {
            return m.clone();
        }
        let before = self.cuts.get();
        let result = self.exported_uncached(ns, &eq, seg, guard, all);
        if self.cuts.get() == before {
            self.exported_memo.borrow_mut().insert(key, result.clone());
        } else {
            self.scratch_exp.borrow_mut().insert(key, result.clone());
        }
        result
    }

    fn exported_uncached(
        &self,
        ns: Eid,
        eq: &[Eid],
        seg: &str,
        guard: &Guard,
        all: bool,
    ) -> Vec<Eid> {
        let mut out = Vec::new();
        let g2 = with(guard, ns);
        let members = self.members_of(eq);
        for m in &members {
            let e = self.ws.el(*m);
            if e.kind == "import"
                || e.kind == "expose"
                || (!all && e.visibility == Some(Visibility::Private))
                || !matches(e, seg)
            {
                continue;
            }
            if e.kind == "alias" {
                if let Some(t) = self.alias_target(*m, guard) {
                    push_unique(&mut out, t);
                }
            } else {
                push_unique(&mut out, *m);
            }
        }
        if !out.is_empty() {
            return out;
        }
        for imp in &members {
            let e = self.ws.el(*imp);
            if e.kind != "import"
                || e.import_info.is_none()
                || (!all && e.visibility != Some(Visibility::Public))
            {
                continue;
            }
            for r in self.via_import(*imp, seg, &g2) {
                push_unique(&mut out, r);
            }
        }
        if !out.is_empty() {
            return out;
        }
        self.inherited_lookup(ns, seg, all, None)
    }

    /// What `el` is typed by or specializes, resolved from its owner; memoized, empty while `el`
    /// is being resolved.
    pub fn supertypes(&self, id: Eid) -> Vec<Eid> {
        let e = self.ws.el(id);
        if e.type_names.len() + e.specializes.len() + e.subsets.len() + e.redefines.len() == 0 {
            return Vec::new();
        }
        if let Some(m) = self.super_memo.borrow().get(&id) {
            return m.clone();
        }
        if self.super_busy.borrow().contains(&id) {
            self.cuts.set(self.cuts.get() + 1);
            return Vec::new();
        }
        let before = self.cuts.get();
        self.super_busy.borrow_mut().insert(id);
        let owner_scope = self.ws.owner(id).unwrap_or(id);
        let mut out = Vec::new();
        let named = e
            .type_names
            .iter()
            .chain(&e.specializes)
            .chain(&e.subsets)
            .map(|t| (t, owner_scope))
            .chain(
                e.redefines
                    .iter()
                    .map(|t| (t, if e.name_implicit { id } else { owner_scope })),
            );
        for (text, scope) in named {
            if let Some(t) = self.resolve_all_for(text, scope, id).first() {
                if *t != id {
                    push_unique(&mut out, *t);
                }
            }
        }
        self.super_busy.borrow_mut().remove(&id);
        if self.cuts.get() == before {
            self.super_memo.borrow_mut().insert(id, out.clone());
        }
        out
    }

    /// Named members `ns` inherits through its supertypes; the nearest level with a match wins.
    fn inherited_lookup(&self, ns: Eid, seg: &str, all: bool, from: Option<Eid>) -> Vec<Eid> {
        let mut level = self.supertypes(ns);
        if level.is_empty() {
            return Vec::new();
        }
        // A feature `ns` redefines is replaced by the redefinition, not inherited.
        if self.equivalents(ns).iter().any(|s| {
            self.ws.members(*s).any(|m| {
                Some(m) != from
                    && Some(m) != self.requester.get()
                    && redefines_name(self.ws.el(m), seg)
            })
        }) {
            return Vec::new();
        }
        let mut seen: HashSet<Eid> = HashSet::from([ns]);
        for _ in 0..32 {
            if level.is_empty() {
                break;
            }
            let mut out = Vec::new();
            let mut next = Vec::new();
            let mut hidden = false;
            for t in &level {
                if !seen.insert(*t) {
                    continue;
                }
                for s in self.equivalents(*t) {
                    for m in self.ws.members(s) {
                        let e = self.ws.el(m);
                        if matches!(e.kind.as_str(), "import" | "expose" | "alias")
                            || (!all && e.visibility == Some(Visibility::Private))
                        {
                            continue;
                        }
                        // An implicitly named redefinition is not found through its own type.
                        if Some(m) == from && e.name_implicit {
                            continue;
                        }
                        if matches(e, seg) {
                            push_unique(&mut out, m);
                        } else if redefines_name(e, seg) {
                            hidden = true;
                        }
                    }
                }
                next.extend(self.supertypes(*t));
            }
            if !out.is_empty() {
                return out;
            }
            if hidden {
                return Vec::new();
            }
            level = next;
        }
        Vec::new()
    }

    fn via_import(&self, imp: Eid, seg: &str, guard: &Guard) -> Vec<Eid> {
        if guard.contains(&imp) {
            self.cuts.set(self.cuts.get() + 1);
            return Vec::new();
        }
        let key = (imp, seg.to_string());
        if let Some(m) = self.scratch_via.borrow().get(&key) {
            return m.clone();
        }
        if let Some(m) = self.via_memo.borrow().get(&key) {
            return m.clone();
        }
        let before = self.cuts.get();
        let result = self.via_import_uncached(imp, seg, guard);
        if self.cuts.get() == before {
            self.via_memo.borrow_mut().insert(key, result.clone());
        } else {
            self.scratch_via.borrow_mut().insert(key, result.clone());
        }
        result
    }

    fn via_import_uncached(&self, imp: Eid, seg: &str, guard: &Guard) -> Vec<Eid> {
        let g2 = with(guard, imp);
        let info = self.ws.el(imp).import_info.clone().unwrap_or_default();
        let targets = self.import_target(imp, &g2);
        let mut out = Vec::new();
        for t in targets {
            if !info.wildcard {
                // An imported alias is named by the import (the target resolves through the alias).
                let te = self.ws.el(t);
                if te.name.as_deref() == Some(seg)
                    || te.short_name.as_deref() == Some(seg)
                    || split_qualified(&info.target).last().map(String::as_str) == Some(seg)
                {
                    push_unique(&mut out, t);
                }
            } else {
                for m in self.exported(t, seg, &g2, info.all) {
                    push_unique(&mut out, m);
                }
            }
            if info.recursive {
                for d in self.descendants(t, seg) {
                    push_unique(&mut out, d);
                }
            }
        }
        out
    }

    /// The namespaces an import names. The first segment is looked up among the importing
    /// namespace's own members (imports at that level are not consulted), then in enclosing
    /// scopes, then root packages.
    fn import_target(&self, imp: Eid, guard: &Guard) -> Vec<Eid> {
        if let Some(m) = self.target_memo.borrow().get(&imp) {
            return m.clone();
        }
        let before = self.cuts.get();
        let target = self
            .ws
            .el(imp)
            .import_info
            .as_ref()
            .map(|i| i.target.clone())
            .unwrap_or_default();
        let r = self.qualified(
            &target,
            &|first| self.lexical_no_own_imports(first, imp, guard),
            guard,
        );
        if self.cuts.get() == before {
            self.target_memo.borrow_mut().insert(imp, r.clone());
        }
        r
    }

    fn lexical_no_own_imports(&self, first: &str, imp: Eid, guard: &Guard) -> Vec<Eid> {
        if let Some(scope) = self.ws.owner(imp) {
            return self.lexical(first, scope, guard, Some(scope));
        }
        let roots: Vec<Eid> = self.ws.doc_roots(imp.doc).collect();
        let r = self.in_scope(&roots, first, guard, true);
        if r.is_empty() {
            self.ws.roots_named(first)
        } else {
            r
        }
    }

    fn lexical_root_of(&self, first: &str, el: Eid, guard: &Guard) -> Vec<Eid> {
        let roots: Vec<Eid> = self.ws.doc_roots(el.doc).collect();
        let r = self.in_scope(&roots, first, guard, false);
        if r.is_empty() {
            self.ws.roots_named(first)
        } else {
            r
        }
    }

    fn alias_target(&self, alias: Eid, guard: &Guard) -> Option<Eid> {
        let target = self.ws.el(alias).alias_for.clone()?;
        if guard.contains(&alias) {
            self.cuts.set(self.cuts.get() + 1);
            return None;
        }
        let g2 = with(guard, alias);
        let r = match self.ws.owner(alias) {
            Some(scope) => {
                self.qualified(&target, &|first| self.lexical(first, scope, &g2, None), &g2)
            }
            None => self.qualified(
                &target,
                &|first| self.lexical_root_of(first, alias, &g2),
                &g2,
            ),
        };
        r.into_iter().next()
    }

    fn qualified(&self, text: &str, first: &dyn Fn(&str) -> Vec<Eid>, guard: &Guard) -> Vec<Eid> {
        let mut segs = split_qualified(text);
        if segs.is_empty() {
            return Vec::new();
        }
        let mut cands: Vec<Eid>;
        if segs[0] == "$" {
            segs.remove(0);
            if segs.is_empty() {
                return Vec::new();
            }
            cands = self.ws.roots_named(&segs[0]);
        } else {
            cands = first(&segs[0]);
        }
        for seg in segs.iter().skip(1) {
            if cands.is_empty() {
                break;
            }
            let mut next = Vec::new();
            for c in &cands {
                for m in self.exported(*c, seg, guard, false) {
                    push_unique(&mut next, m);
                }
            }
            cands = next;
        }
        cands
    }

    fn descendants(&self, ns: Eid, seg: &str) -> Vec<Eid> {
        let mut out = Vec::new();
        let mut seen = HashSet::new();
        self.walk_descendants(ns, seg, &mut seen, &mut out);
        out
    }

    fn walk_descendants(&self, e: Eid, seg: &str, seen: &mut HashSet<Eid>, out: &mut Vec<Eid>) {
        for s in self.equivalents(e) {
            if !seen.insert(s) {
                continue;
            }
            for m in self.ws.members(s) {
                let me = self.ws.el(m);
                if me.kind == "import" || me.visibility == Some(Visibility::Private) {
                    continue;
                }
                if !me.name_implicit
                    && (me.name.as_deref() == Some(seg) || me.short_name.as_deref() == Some(seg))
                    && me.kind != "alias"
                {
                    push_unique(out, m);
                }
                self.walk_descendants(m, seg, seen, out);
            }
        }
    }

    /// All declarations merged with `e` (a package declared in several documents).
    pub(crate) fn equivalents(&self, id: Eid) -> Vec<Eid> {
        let e = self.ws.el(id);
        let Some(qn) = &e.qualified_name else {
            return vec![id];
        };
        if e.owner.is_none() && e.kind != "package" && e.kind != "library package" {
            return vec![id];
        }
        let all = self.ws.with_qualified_name(qn);
        if all.len() > 1 && all.contains(&id) {
            all
        } else {
            vec![id]
        }
    }

    // ---- inherited members and supertypes as the validator sees them

    /// The elements `id` is typed by, specializes, subsets or redefines, without duplicates. A
    /// redefinition is a specialization of the redefined feature (KerML: `Redefinition` is a kind
    /// of `Subsetting`, which is a kind of `Specialization`), also when the feature writes its own type or a subsetting, so it
    /// inherits that feature's members too (D183, same as the editor).
    pub fn supertypes_of(&self, id: Eid) -> Vec<Eid> {
        let e = self.ws.el(id);
        let mut out = Vec::new();
        for text in e.type_names.iter().chain(&e.specializes).chain(&e.subsets) {
            if let Some(t) = self.resolve(text, id) {
                if t != id {
                    push_unique(&mut out, t);
                }
            }
        }
        for text in &e.redefines {
            if let Some(t) = self.redefined(text, id) {
                push_unique(&mut out, t);
            }
        }
        out
    }

    /// The feature `text` (a `redefines` of `id`) names: a feature the owner inherits comes first,
    /// so a member of `id` with the same name is not taken for it.
    pub fn redefined(&self, text: &str, id: Eid) -> Option<Eid> {
        let segs = split_qualified(text);
        if let ([seg], Some(owner)) = (segs.as_slice(), self.ws.owner(id)) {
            let hit = self.inherited_lookup(owner, seg, false, Some(id));
            if let Some(t) = hit.into_iter().find(|t| *t != id) {
                return Some(t);
            }
        }
        self.resolve_all_for(text, id, id)
            .into_iter()
            .find(|t| *t != id && self.ws.owner(*t) != Some(id))
    }

    fn own_names(&self, id: Eid) -> HashSet<String> {
        let mut names = HashSet::new();
        for m in self.ws.members(id) {
            let e = self.ws.el(m);
            if let Some(n) = &e.name {
                names.insert(n.clone());
            }
            if let Some(n) = &e.short_name {
                names.insert(n.clone());
            }
            for r in &e.redefines {
                if let Some(last) = split_qualified(r).pop() {
                    names.insert(last);
                }
            }
        }
        names
    }

    fn is_feature(&self, m: Eid) -> bool {
        let e = self.ws.el(m);
        e.is_usage
            && e.name.is_some()
            && e.kind != "import"
            && e.kind != "expose"
            && e.ends.len() < 2
    }

    /// Members `element` inherits, nearest declaration first (breadth first over the declared
    /// types and supertypes). Library supertypes are not walked.
    pub fn inherited_members(&self, element: Eid) -> Vec<InheritedMember> {
        if let Some(m) = self.inherited_memo.borrow().get(&element) {
            return m.clone();
        }
        let mut taken = self.own_names(element);
        let mut seen: HashSet<Eid> = HashSet::from([element]);
        let mut out = Vec::new();
        let mut level = self.supertypes_of(element);
        for _ in 0..32 {
            if level.is_empty() {
                break;
            }
            let mut next = Vec::new();
            let mut level_names = HashSet::new();
            for t in &level {
                if !seen.insert(*t) || self.ws.is_library(*t) {
                    continue;
                }
                for m in self.ws.members(*t) {
                    let e = self.ws.el(m);
                    if !self.is_feature(m) || taken.contains(e.name.as_deref().unwrap_or("")) {
                        continue;
                    }
                    out.push(InheritedMember {
                        member: m,
                        declared_in: *t,
                    });
                    level_names.insert(e.name.clone().unwrap_or_default());
                    for r in &e.redefines {
                        if let Some(last) = split_qualified(r).pop() {
                            level_names.insert(last);
                        }
                    }
                }
                level_names.extend(self.own_names(*t));
                next.extend(self.supertypes_of(*t));
            }
            taken.extend(level_names);
            level = next;
        }
        self.inherited_memo
            .borrow_mut()
            .insert(element, out.clone());
        out
    }
}

/// Whether `m` is found by `seg`: by its name or short name; an implicitly named redefinition
/// by the name it redefines.
fn matches(m: &crate::model::Element, seg: &str) -> bool {
    if !m.name_implicit {
        return m.name.as_deref() == Some(seg) || m.short_name.as_deref() == Some(seg);
    }
    redefines_name(m, seg)
}

/// Whether `m` redefines a feature called `seg`.
fn redefines_name(m: &crate::model::Element, seg: &str) -> bool {
    m.redefines
        .iter()
        .any(|r| split_qualified(r).last().map(String::as_str) == Some(seg))
}
