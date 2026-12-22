//! `diagrams.toml` kept in step with renames, moves and deletes (`add-layout-groups` D218).
//!
//! The names in `root`, `elements` and `exclude` of each `[[diagram]]` follow the element: exact
//! names (also after `start of` and `done of`) are rewritten, and a pattern is rewritten only when
//! its literal leading names are the changed ones. A pattern that matched the old name and would
//! not match the new one, or that names a deleted element, is left as it is and reported. Comments,
//! order and layout of the file are kept (`toml_edit`).

use crate::diagram_list::{is_pattern, matches_pattern};
use crate::model::names::split_qualified;
use toml_edit::{DocumentMut, Item, Value};

/// Which key a name was found in.
#[derive(Clone, Copy, PartialEq, Eq)]
pub(super) enum Field {
    Root,
    Elements,
    Exclude,
}

/// What to do with one name.
pub(super) enum Verdict {
    Keep,
    Set(String),
    Drop,
}

const FORMS: [&str; 2] = ["start of ", "done of "];

/// The form prefix (`start of `, `done of ` or nothing) and the name after it.
fn split_form(s: &str) -> (&str, &str) {
    for f in FORMS {
        if let Some(r) = s.strip_prefix(f) {
            return (f, r.trim_start());
        }
    }
    ("", s)
}

fn set_str(v: &mut Value, s: String) {
    let decor = v.decor().clone();
    let mut n = Value::from(s);
    *n.decor_mut() = decor;
    *v = n;
}

/// Run `f(path, field, name)` over every name of the list and apply what it answers. None when
/// nothing changed or the text is not a list.
pub(super) fn visit(text: &str, f: &mut dyn FnMut(&str, Field, &str) -> Verdict) -> Option<String> {
    let mut doc: DocumentMut = text.parse().ok()?;
    let mut changed = false;
    let tables = doc.get_mut("diagram")?.as_array_of_tables_mut()?;
    for t in tables.iter_mut() {
        let path = t
            .get("path")
            .and_then(Item::as_str)
            .unwrap_or("")
            .to_string();
        if let Some(Item::Value(v)) = t.get_mut("root") {
            if let Some(Verdict::Set(n)) = v.as_str().map(|s| one(&path, Field::Root, s, f)) {
                set_str(v, n);
                changed = true;
            }
        }
        for (key, field) in [("elements", Field::Elements), ("exclude", Field::Exclude)] {
            let Some(Item::Value(Value::Array(a))) = t.get_mut(key) else {
                continue;
            };
            let mut drop = Vec::new();
            for (i, v) in a.iter_mut().enumerate() {
                let Some(s) = v.as_str() else { continue };
                match one(&path, field, s, f) {
                    Verdict::Keep => {}
                    Verdict::Set(n) => {
                        set_str(v, n);
                        changed = true;
                    }
                    Verdict::Drop => drop.push(i),
                }
            }
            for i in drop.into_iter().rev() {
                a.remove(i);
                changed = true;
            }
        }
    }
    changed.then(|| doc.to_string())
}

/// The verdict for one string, with its `start of` or `done of` form kept.
fn one(
    path: &str,
    field: Field,
    s: &str,
    f: &mut dyn FnMut(&str, Field, &str) -> Verdict,
) -> Verdict {
    let (form, name) = split_form(s);
    match f(path, field, name) {
        Verdict::Set(n) => Verdict::Set(format!("{form}{n}")),
        v => v,
    }
}

/// The leading names of a pattern that have no wildcard, as text, and the rest.
fn literal_prefix(p: &str) -> (String, String) {
    let parts: Vec<&str> = p.split("::").collect();
    let n = parts.iter().take_while(|s| !is_pattern(s)).count();
    (parts[..n].join("::"), parts[n..].join("::"))
}

/// A rename or move: `map` gives the new text of a name under the changed one; `renamed` is the
/// element itself (old and new qualified name), used to report patterns.
pub(super) fn after_map(
    text: &str,
    map: &dyn Fn(&str) -> Option<String>,
    renamed: Option<(&str, &str)>,
    notes: &mut Vec<String>,
) -> Option<String> {
    visit(text, &mut |path, _, name| {
        if !is_pattern(name) {
            return map(name).map_or(Verdict::Keep, Verdict::Set);
        }
        let (lit, rest) = literal_prefix(name);
        if !lit.is_empty() && !name.contains('\'') {
            if let Some(n) = map(&lit) {
                return Verdict::Set(format!("{n}::{rest}"));
            }
        }
        if let Some((old, new)) = renamed {
            if matches_pattern(name, old) && !matches_pattern(name, new) {
                notes.push(format!(
                    "diagrams.toml: the pattern `{name}` of {path} matched {old}, which is now {new}, and no longer does. Change it by hand."
                ));
            }
        }
        Verdict::Keep
    })
}

/// A delete of `qn` (and everything below it): exact names under it leave `elements` and
/// `exclude`; a root or a pattern that names it is reported.
pub(super) fn after_delete(text: &str, qn: &str, notes: &mut Vec<String>) -> Option<String> {
    let gone = split_qualified(qn);
    let under = |n: &str| {
        let s = split_qualified(n);
        s.len() >= gone.len() && s[..gone.len()] == gone[..]
    };
    visit(text, &mut |path, field, name| {
        if is_pattern(name) {
            let (lit, _) = literal_prefix(name);
            if !lit.is_empty() && under(&lit) {
                notes.push(format!(
                    "diagrams.toml: the pattern `{name}` of {path} names the deleted {qn}. Change it by hand."
                ));
            }
            return Verdict::Keep;
        }
        if !under(name) {
            return Verdict::Keep;
        }
        if field == Field::Root {
            notes.push(format!(
                "diagrams.toml: the root `{name}` of {path} was deleted. Change it by hand."
            ));
            return Verdict::Keep;
        }
        Verdict::Drop
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    const LIST: &str = "# top\n[defaults]\nmax-elements = 20\n\n[[diagram]]\npath = \"a.sysmld\" # keep\nkind = \"general\"\nroot = \"Pkg::Sys\"\nelements = [\n  \"Pkg::Sys::A\", # first\n  'start of Pkg::Sys::B',\n  \"Pkg::Sys::*Tool\",\n  \"Other::X\",\n]\nexclude = [\"Pkg::Sys::A::inner\"]\n\n[[diagram]]\npath = \"b.sysmld\"\nkind = \"general\"\nroot = \"Other\"\n";

    fn rename(old: &str, new: &str) -> (Option<String>, Vec<String>) {
        let (o, n) = (split_qualified(old), split_qualified(new));
        let map = |s: &str| super::super::diagrams::map_prefix(&o, &n, s);
        let mut notes = Vec::new();
        (after_map(LIST, &map, Some((old, new)), &mut notes), notes)
    }

    #[test]
    fn rename_follows_exact_names_and_literal_patterns() {
        let (t, notes) = rename("Pkg::Sys", "Pkg::Sys2");
        let t = t.unwrap();
        assert!(t.contains("root = \"Pkg::Sys2\""));
        assert!(t.contains("\"Pkg::Sys2::A\", # first"));
        assert!(t.contains("start of Pkg::Sys2::B"));
        assert!(t.contains("\"Pkg::Sys2::*Tool\""));
        assert!(t.contains("\"Other::X\""));
        assert!(t.starts_with("# top\n"));
        assert!(t.contains("path = \"a.sysmld\" # keep"));
        assert!(notes.is_empty());
    }

    #[test]
    fn a_pattern_that_stops_matching_is_reported_not_changed() {
        let (t, notes) = rename("Pkg::Sys::HandTool", "Pkg::Sys::Hand");
        assert!(t.is_none());
        assert_eq!(notes.len(), 1, "{notes:?}");
        assert!(notes[0].contains("Pkg::Sys::*Tool"));
    }

    #[test]
    fn delete_drops_exact_names_and_reports_the_root() {
        let mut notes = Vec::new();
        let t = after_delete(LIST, "Pkg::Sys::A", &mut notes).unwrap();
        assert!(!t.contains("Pkg::Sys::A\""));
        assert!(!t.contains("inner"));
        assert!(t.contains("start of Pkg::Sys::B"));
        assert!(notes.is_empty());
        let t = after_delete(LIST, "Pkg::Sys", &mut notes);
        assert!(t.is_some());
        assert!(notes.iter().any(|n| n.contains("root")), "{notes:?}");
        assert!(notes.iter().any(|n| n.contains("pattern")), "{notes:?}");
    }
}
