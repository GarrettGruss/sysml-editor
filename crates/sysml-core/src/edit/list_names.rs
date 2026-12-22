//! `diagrams.toml` kept in step with renames, moves and deletes (`add-layout-groups` D218).
//!
//! The names in `root`, `elements` and `exclude` of each `[[diagram]]` follow the element: exact
//! names (also after `start of` and `done of`) are rewritten, and a pattern is rewritten only when
//! its literal leading names are the changed ones. What a pattern matched and no longer matches,
//! and a deleted root, are reported. Only the changed strings of the file are replaced, so comments,
//! order, quotes, line endings and the end of the file stay as they are.

use crate::diagram_list::{is_pattern, quote, segments_match};
use crate::model::names::split_qualified;
use std::collections::HashSet;
use std::ops::Range;
use toml_edit::{ImDocument, Item, Value};

type Segs = Vec<String>;

/// Which key a name was found in.
#[derive(Clone, Copy, PartialEq, Eq)]
enum Field {
    Root,
    Elements,
    Exclude,
}

/// What to do with one name.
#[derive(Clone, PartialEq, Eq)]
enum Verdict {
    Keep,
    Set(String),
    Drop,
}

const FORMS: [&str; 2] = ["start of ", "done of "];

/// The form prefix (`start of `, `done of ` or nothing) and the name after it.
fn split_form(s: &str) -> (&str, &str) {
    for f in FORMS {
        if let Some(r) = s.strip_prefix(f) {
            return (f, r);
        }
    }
    ("", s)
}

/// The string written in place of `old` (its text in the file), in the same kind of quotes.
fn requoted(old: &str, new: &str) -> String {
    if old.starts_with('\'') && !new.contains('\'') {
        return format!("'{new}'");
    }
    quote(new)
}

/// The byte after the comma that follows `from`, before `to`; comments are passed over.
fn after_comma(text: &str, from: usize, to: usize) -> Option<usize> {
    let mut comment = false;
    for (i, b) in text.as_bytes()[from..to].iter().enumerate() {
        match b {
            b'\n' => comment = false,
            b'#' => comment = true,
            b',' if !comment => return Some(from + i + 1),
            _ => {}
        }
    }
    None
}

/// The parts of the text to take out so the elements `drop` leave an array written as `spans`
/// (`end`: its closing bracket). Comments stay.
fn removals(text: &str, spans: &[Range<usize>], drop: &[bool], end: usize) -> Vec<Range<usize>> {
    let mut out = Vec::new();
    let mut n = spans.len();
    // The last ones, with no comma after them: the comma before them goes too.
    let last_kept = drop.iter().rposition(|d| !d);
    if let (Some(k), Some(last)) = (last_kept, spans.last()) {
        let tail = spans[k].end..last.end;
        if k + 1 < n
            && after_comma(text, last.end, end).is_none()
            && !text[tail.clone()].contains('#')
        {
            out.push(tail);
            n = k + 1;
        }
    }
    for i in (0..n).filter(|&i| drop[i]) {
        let next = spans.get(i + 1).map_or(end, |s| s.start);
        let start = spans[i].start;
        let mut stop = after_comma(text, spans[i].end, next).unwrap_or(spans[i].end);
        stop += text[stop..end].len() - text[stop..end].trim_start_matches([' ', '\t']).len();
        let line = text[..start].rfind('\n').map_or(0, |x| x + 1);
        let rest = &text[stop..];
        let eol = ["\r\n", "\n"].iter().find(|e| rest.starts_with(**e));
        match eol {
            // Alone on its line: the line goes.
            Some(e) if text[line..start].trim().is_empty() => out.push(line..stop + e.len()),
            _ => out.push(start..stop),
        }
    }
    out
}

/// Gives the verdict for each of the names of a key: `(path of the diagram, key, names)`.
type Judge<'a> = dyn FnMut(&str, Field, &[&str]) -> Vec<Verdict> + 'a;

/// Run `f(path, field, names)` over the names of each key of each diagram and apply the verdicts
/// it answers, one for each name. None when nothing changed or the text is not a list.
fn visit(text: &str, f: &mut Judge) -> Option<String> {
    let body = text.strip_prefix('\u{feff}').unwrap_or(text);
    let doc = ImDocument::parse(body).ok()?;
    let mut edits: Vec<(Range<usize>, String)> = Vec::new();
    for t in doc.get("diagram")?.as_array_of_tables()?.iter() {
        let path = t.get("path").and_then(Item::as_str).unwrap_or("");
        for (key, field) in [
            ("root", Field::Root),
            ("elements", Field::Elements),
            ("exclude", Field::Exclude),
        ] {
            let Some(v) = t.get(key).and_then(Item::as_value) else {
                continue;
            };
            let values: Vec<&Value> = match v {
                Value::Array(a) if field != Field::Root => a.iter().collect(),
                v if field == Field::Root => vec![v],
                _ => continue,
            };
            let Some(names) = values
                .iter()
                .map(|v| v.as_str())
                .collect::<Option<Vec<_>>>()
            else {
                continue;
            };
            let verdicts = f(path, field, &names);
            let Some(spans) = values.iter().map(|v| v.span()).collect::<Option<Vec<_>>>() else {
                continue;
            };
            for (span, verdict) in spans.iter().zip(&verdicts) {
                if let Verdict::Set(n) = verdict {
                    edits.push((span.clone(), requoted(&body[span.clone()], n)));
                }
            }
            let drop: Vec<bool> = verdicts.iter().map(|v| *v == Verdict::Drop).collect();
            if let (true, Some(all)) = (drop.contains(&true), v.span()) {
                let gone = removals(body, &spans, &drop, all.end - 1);
                edits.extend(gone.into_iter().map(|r| (r, String::new())));
            }
        }
    }
    if edits.is_empty() {
        return None;
    }
    edits.sort_by_key(|(r, _)| std::cmp::Reverse(r.start));
    let mut out = body.to_string();
    for (r, n) in edits {
        out.replace_range(r, &n);
    }
    Some(format!("{}{out}", &text[..text.len() - body.len()]))
}

/// The leading names of a pattern that have no wildcard, as written, and the rest.
fn literal_prefix(p: &str) -> (&str, &str) {
    let (mut quoted, mut escaped, mut at) = (false, false, 0);
    for (i, c) in p.char_indices() {
        match c {
            _ if escaped => escaped = false,
            '\\' if quoted => escaped = true,
            '\'' => quoted = !quoted,
            '*' | '?' => return (p[..at].trim_end_matches("::"), &p[at..]),
            ':' if !quoted && p[..i].ends_with(':') => at = i + 1,
            _ => {}
        }
    }
    (p, "")
}

fn some_of(names: &[String]) -> String {
    let mut s = names.iter().take(3).cloned().collect::<Vec<_>>().join(", ");
    if names.len() > 3 {
        s.push_str(&format!(" and {} more", names.len() - 3));
    }
    s
}

/// A rename or move: `map` gives the new text of a name under the changed one; `moved` holds the
/// old and new name of every element that has another one now, to report what a pattern lost.
pub(super) fn after_map(
    text: &str,
    map: &dyn Fn(&str) -> Option<String>,
    moved: &[(Segs, Segs)],
    notes: &mut Vec<String>,
) -> Option<String> {
    visit(text, &mut |path, field, specs| {
        let verdicts: Vec<Verdict> = specs
            .iter()
            .map(|spec| {
                let (form, name) = split_form(spec);
                let new = if is_pattern(name) {
                    let (lit, rest) = literal_prefix(name);
                    (!lit.is_empty())
                        .then(|| map(lit))
                        .flatten()
                        .map(|n| format!("{n}::{rest}"))
                } else {
                    map(name)
                };
                // The same name in other quotes is no change.
                match new.filter(|n| split_qualified(n) != split_qualified(name)) {
                    Some(n) => Verdict::Set(format!("{form}{n}")),
                    None => Verdict::Keep,
                }
            })
            .collect();
        let now: Vec<(&str, Segs)> = specs
            .iter()
            .zip(&verdicts)
            .map(|(old, v)| match v {
                Verdict::Set(n) => split_form(n),
                _ => split_form(old),
            })
            .map(|(form, name)| (form, split_qualified(name)))
            .collect();
        for spec in specs.iter().filter(|s| is_pattern(s)) {
            let (form, name) = split_form(spec);
            let before = split_qualified(name);
            let lost: Vec<String> = moved
                .iter()
                .filter(|(old, new)| {
                    segments_match(&before, old)
                        && !now
                            .iter()
                            .any(|(f, n)| *f == form && segments_match(n, new))
                })
                .map(|(_, new)| super::diagrams::join_qn(new))
                .collect();
            if lost.is_empty() {
                continue;
            }
            let (key, side) = match field {
                Field::Exclude => ("exclude", "off"),
                _ => ("elements", "on"),
            };
            let (it, names) = if lost.len() == 1 {
                ("it", "the name")
            } else {
                ("them", "the names")
            };
            notes.push(format!(
                "diagrams.toml, entry {path}: the `{key}` pattern \"{spec}\" no longer matches {}, renamed or moved now. To keep {it} {side} the diagram, add {names} to `{key}` or change the pattern.",
                some_of(&lost)
            ));
        }
        verdicts
    })
}

/// A delete of `qn` and everything below it: exact names under it leave `elements` and `exclude`;
/// a root that is gone and a pattern that matches nothing now are reported. `gone` and `left` are
/// the names of the deleted elements and of all others (a package can be written in two places).
pub(super) fn after_delete(
    text: &str,
    qn: &str,
    gone: &HashSet<Segs>,
    left: &HashSet<Segs>,
    notes: &mut Vec<String>,
) -> Option<String> {
    let top = split_qualified(qn);
    let is_gone = |n: &Segs| n.starts_with(&top) && !left.contains(n);
    visit(text, &mut |path, field, specs| {
        let one = |spec: &&str| {
            let segs = split_qualified(split_form(spec).1);
            if is_pattern(spec) {
                let matches = |set: &HashSet<Segs>| set.iter().any(|n| segments_match(&segs, n));
                if field == Field::Elements && matches(gone) && !matches(left) {
                    notes.push(format!(
                        "diagrams.toml, entry {path}: the `elements` pattern \"{spec}\" matches nothing after the delete of {qn}. Remove it from `elements` or change it."
                    ));
                }
                return Verdict::Keep;
            }
            if !is_gone(&segs) {
                return Verdict::Keep;
            }
            if field == Field::Root {
                notes.push(format!(
                    "diagrams.toml, entry {path}: its `root` {spec} was deleted. Give the entry another root, or remove the entry."
                ));
                return Verdict::Keep;
            }
            Verdict::Drop
        };
        specs.iter().map(one).collect()
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    const LIST: &str = "# top\n[defaults]\nmax-elements = 20\n\n[[diagram]]\npath = \"a.sysmld\" # keep\nkind = \"general\"\nroot = \"Pkg::Sys\"\nelements = [\n  \"Pkg::Sys::A\", # first\n  'start of Pkg::Sys::B',\n  \"Pkg::Sys::*Tool\",\n  \"Other::X\",\n]\nexclude = [\"Pkg::Sys::A::inner\"]\n\n[[diagram]]\npath = \"b.sysmld\"\nkind = \"general\"\nroot = \"Other\"\n";

    fn segs(names: &[&str]) -> HashSet<Segs> {
        names.iter().map(|n| split_qualified(n)).collect()
    }

    /// The list after `old` became `new` in a model that has `names`, and the notes.
    fn rename_in(
        list: &str,
        names: &[&str],
        old: &str,
        new: &str,
    ) -> (Option<String>, Vec<String>) {
        let (o, n) = (split_qualified(old), split_qualified(new));
        let map = |s: &str| super::super::diagrams::map_prefix(&o, &n, s);
        let moved: Vec<_> = names
            .iter()
            .filter_map(|q| Some((split_qualified(q), split_qualified(&map(q)?))))
            .collect();
        let mut notes = Vec::new();
        (after_map(list, &map, &moved, &mut notes), notes)
    }

    fn rename(old: &str, new: &str) -> (Option<String>, Vec<String>) {
        rename_in(LIST, &[old], old, new)
    }

    fn entry(keys: &str) -> String {
        format!("[[diagram]]\npath = \"d.sysmld\"\nkind = \"general\"\nroot = \"R\"\n{keys}\n")
    }

    #[test]
    fn rename_follows_exact_names_and_literal_patterns() {
        let (t, notes) = rename("Pkg::Sys", "Pkg::Sys2");
        assert_eq!(t.unwrap(), LIST.replace("Pkg::Sys", "Pkg::Sys2"));
        assert!(notes.is_empty(), "{notes:?}");
    }

    #[test]
    fn a_pattern_that_stops_matching_is_reported_not_changed() {
        let (t, notes) = rename("Pkg::Sys::HandTool", "Pkg::Sys::Hand");
        assert!(t.is_none());
        assert_eq!(notes, ["diagrams.toml, entry a.sysmld: the `elements` pattern \"Pkg::Sys::*Tool\" no longer matches Pkg::Sys::Hand, renamed or moved now. To keep it on the diagram, add the name to `elements` or change the pattern."]);
    }

    #[test]
    fn a_pattern_that_lost_what_is_below_the_element_is_reported() {
        let list = entry("elements = [\"*Sys::Tools::*\"]");
        let names = ["ASys", "ASys::Tools", "ASys::Tools::a", "ASys::Tools::b"];
        let (t, notes) = rename_in(&list, &names, "ASys", "System");
        assert!(t.is_none());
        assert_eq!(notes.len(), 1, "{notes:?}");
        assert!(notes[0].contains("System::Tools::a, System::Tools::b"));
        // Still listed by its own name: nothing to do.
        let list = entry("elements = [\"P::aTool\", \"P::*Tool\"]");
        let (t, notes) = rename_in(&list, &["P::aTool"], "P::aTool", "P::a");
        assert!(t.unwrap().contains("[\"P::a\", \"P::*Tool\"]"));
        assert!(notes.is_empty(), "{notes:?}");
    }

    #[test]
    fn quoted_names_prefixes_and_children() {
        let list = entry("elements = [\"'My Pkg'::Sub::*\", \"'My Pkg'::Sub\", \"'My Pkg 2'::Sub\", \"MyP::x\", \"MyPkg::x\", 'MyP::y', \"start of MyP\"]");
        let (t, _) = rename_in(&list, &[], "'My Pkg'", "Other");
        assert_eq!(t.unwrap(), list.replace("'My Pkg'", "Other"));
        let (t, _) = rename_in(&list, &[], "MyP", "'a \"b\"'");
        let t = t.unwrap();
        assert!(t.contains("\"'a \\\"b\\\"'::x\", \"MyPkg::x\", \"'a \\\"b\\\"'::y\", \"start of 'a \\\"b\\\"'\""), "{t}");
        crate::diagram_list::DiagramList::parse(&t).unwrap();
    }

    #[test]
    fn line_endings_a_missing_final_newline_and_a_mark_stay() {
        let list = format!("\u{feff}{}", LIST.trim_end().replace('\n', "\r\n"));
        let (t, _) = rename_in(&list, &[], "Pkg::Sys", "Pkg::S");
        assert_eq!(t.unwrap(), list.replace("Pkg::Sys", "Pkg::S"));
        let t = after_delete(
            &list,
            "Pkg::Sys::B",
            &segs(&[]),
            &segs(&[]),
            &mut Vec::new(),
        );
        assert_eq!(
            t.unwrap(),
            list.replace("  'start of Pkg::Sys::B',\r\n", "")
        );
    }

    #[test]
    fn delete_keeps_the_comments_of_an_array() {
        let del = |keys: &str, qn: &str| {
            let t = after_delete(&entry(keys), qn, &segs(&[]), &segs(&[]), &mut Vec::new());
            let t = t.unwrap();
            crate::diagram_list::DiagramList::parse(&t).unwrap();
            let head = entry("");
            t[head.len() - 1..].trim_end().to_string()
        };
        assert_eq!(del("elements = [\"A\", \"B\"]", "A"), "elements = [\"B\"]");
        assert_eq!(del("elements = [\"A\", \"B\"]", "B"), "elements = [\"A\"]");
        assert_eq!(
            del("elements = [\"A\", \"B::c\", \"B\"]", "B"),
            "elements = [\"A\"]"
        );
        assert_eq!(del("elements = [\"A\"]", "A"), "elements = []");
        assert_eq!(
            del(
                "elements = [\n  # tools, all\n  \"A\",\n  \"B\", # b, too\n  \"C\" # c\n]",
                "A"
            ),
            "elements = [\n  # tools, all\n  \"B\", # b, too\n  \"C\" # c\n]"
        );
        assert_eq!(
            del("elements = [\n  \"B\", # b, too\n  \"C\" # c\n]", "C"),
            "elements = [\n  \"B\", # b, too\n  # c\n]"
        );
    }

    #[test]
    fn delete_drops_exact_names_and_reports_the_root() {
        let mut notes = Vec::new();
        let none = segs(&[]);
        let t = after_delete(LIST, "Pkg::Sys::A", &none, &none, &mut notes).unwrap();
        assert!(!t.contains("Pkg::Sys::A\""));
        assert!(!t.contains("inner"));
        assert!(t.contains("start of Pkg::Sys::B"));
        assert!(notes.is_empty());
        let gone = segs(&["Pkg::Sys", "Pkg::Sys::HandTool"]);
        let t = after_delete(LIST, "Pkg::Sys", &gone, &segs(&["Pkg"]), &mut notes);
        assert!(t.is_some());
        assert!(
            notes[0].contains("its `root` Pkg::Sys was deleted"),
            "{notes:?}"
        );
        assert!(
            notes[1].contains("\"Pkg::Sys::*Tool\" matches nothing"),
            "{notes:?}"
        );
        // A package written in two places: what the other one holds stays.
        let left = segs(&["Pkg::Sys", "Pkg::Sys::B"]);
        let t = after_delete(LIST, "Pkg::Sys", &gone, &left, &mut Vec::new()).unwrap();
        assert!(t.contains("start of Pkg::Sys::B") && !t.contains("Pkg::Sys::A"));
    }
}
