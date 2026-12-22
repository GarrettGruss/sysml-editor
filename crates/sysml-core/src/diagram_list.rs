//! `diagrams.toml`: the committed list of a project's diagrams (`add-layout-groups` D218).
//!
//! This module reads and validates the list, matches element patterns, writes a list from existing
//! diagram files (`sysml diagrams init`) and formats the one line per diagram that `check` and
//! `build` answer with. What needs the model (resolving names, creating and updating diagram
//! files, checking a saved file) is in `tools::diagram_list`.
//!
//! Entry points for callers:
//! - [`DiagramList::parse`]: read and validate the text of `diagrams.toml`.
//! - [`matches_pattern`]: whether a qualified name matches a pattern (`*` inside one name).
//! - [`closest`]: the names nearest to a name that does not resolve.
//! - [`init_text`]: the text of a list.
//! - [`DiagramReport`]: one line per diagram, as text and JSON.
//!
//! No LSP or VS Code types.

use crate::model::names::split_qualified;
use serde_json::{json, Value};
use toml_edit::{ImDocument, Item, TableLike};

pub const FILE_NAME: &str = "diagrams.toml";
pub const DEFAULT_MAX_ELEMENTS: usize = 20;
pub const DEFAULT_MAX_CROSSINGS: usize = 10;

/// The diagram kinds of `sysml_create_diagram`.
pub const KINDS: [&str; 6] = [
    "general",
    "interconnection",
    "requirements",
    "actionFlow",
    "stateTransition",
    "sequence",
];
/// The kinds of line of the view model that `lines` can name.
pub const LINE_KINDS: [&str; 19] = [
    "allocation",
    "association",
    "binding",
    "composition",
    "connection",
    "dependency",
    "derivation",
    "flow",
    "generic",
    "include",
    "interface",
    "message",
    "satisfy",
    "specialization",
    "subsetting",
    "succession",
    "transition",
    "typing",
    "verify",
];
pub const DIRECTIONS: [&str; 4] = ["down", "right", "left", "up"];
/// Layout strategies and algorithms a list may name (D215, D216).
pub const STRATEGIES: [&str; 9] = [
    "auto",
    "layered",
    "columns",
    "tree",
    "radial",
    "stress",
    "grid",
    "two-sided",
    "hub",
];

/// One `[[diagram]]` of the list.
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct Entry {
    /// Workspace-relative path of the `.sysmld` file.
    pub path: String,
    pub kind: String,
    /// Qualified name of the root element.
    pub root: String,
    /// Qualified names or patterns; `None`: what the view of `root` draws by itself (its direct
    /// members, or the steps, states or participants it owns).
    pub elements: Option<Vec<String>>,
    pub exclude: Vec<String>,
    /// Kinds of line to draw; `None`: every kind the view draws.
    pub lines: Option<Vec<String>>,
    pub direction: Option<String>,
    pub strategy: Option<String>,
    pub max_elements: Option<usize>,
    pub max_crossings: Option<usize>,
}

/// A whole list.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct DiagramList {
    pub max_elements: usize,
    pub max_crossings: usize,
    pub entries: Vec<Entry>,
}

impl Default for DiagramList {
    fn default() -> Self {
        DiagramList {
            max_elements: DEFAULT_MAX_ELEMENTS,
            max_crossings: DEFAULT_MAX_CROSSINGS,
            entries: Vec::new(),
        }
    }
}

fn strings(it: &Item, what: &str, errs: &mut Vec<String>) -> Option<Vec<String>> {
    let Some(a) = it.as_array() else {
        errs.push(format!("{what} must be a list of strings."));
        return None;
    };
    let mut out = Vec::new();
    for v in a.iter() {
        match v.as_str() {
            Some(s) => out.push(s.to_string()),
            None => {
                errs.push(format!("{what} must be a list of strings."));
                return None;
            }
        }
    }
    Some(out)
}

fn count(it: &Item, what: &str, errs: &mut Vec<String>) -> Option<usize> {
    match it.as_integer() {
        Some(n) if n >= 0 => Some(n as usize),
        _ => {
            errs.push(format!("{what} must be a whole number of 0 or more."));
            None
        }
    }
}

fn one_of(it: &Item, what: &str, allowed: &[&str], errs: &mut Vec<String>) -> Option<String> {
    match it.as_str() {
        Some(s) if allowed.contains(&s) => Some(s.to_string()),
        Some(s) => {
            errs.push(format!(
                "{what} \"{s}\" is not known; use {}.",
                allowed.join(", ")
            ));
            None
        }
        None => {
            errs.push(format!("{what} must be a string."));
            None
        }
    }
}

fn entry_of(t: &dyn TableLike, at: &str, errs: &mut Vec<String>) -> Entry {
    let mut e = Entry::default();
    for (k, v) in t.iter() {
        let what = format!("{at}: `{k}`");
        match k {
            "path" => match v.as_str() {
                Some(s) => e.path = s.to_string(),
                None => errs.push(format!("{what} must be a string.")),
            },
            "kind" => e.kind = one_of(v, &what, &KINDS, errs).unwrap_or_default(),
            "root" => match v.as_str() {
                Some(s) => e.root = s.to_string(),
                None => errs.push(format!("{what} must be a string.")),
            },
            "elements" => e.elements = strings(v, &what, errs),
            "exclude" => e.exclude = strings(v, &what, errs).unwrap_or_default(),
            "lines" => {
                if let Some(l) = strings(v, &what, errs) {
                    for x in &l {
                        if !LINE_KINDS.contains(&x.as_str()) {
                            errs.push(format!(
                                "{what} \"{x}\" is not a kind of line; use {}.",
                                LINE_KINDS.join(", ")
                            ));
                        }
                    }
                    e.lines = Some(l);
                }
            }
            "direction" => e.direction = one_of(v, &what, &DIRECTIONS, errs),
            "strategy" => e.strategy = one_of(v, &what, &STRATEGIES, errs),
            "max-elements" => e.max_elements = count(v, &what, errs),
            "max-crossings" => e.max_crossings = count(v, &what, errs),
            _ => errs.push(format!("{at}: unknown key `{k}`.")),
        }
    }
    if e.path.is_empty() {
        errs.push(format!("{at}: `path` is missing."));
    } else if !e.path.ends_with(".sysmld")
        || e.path.starts_with('/')
        || e.path.contains(['\\', ':'])
        || e.path
            .split('/')
            .any(|s| s.is_empty() || s.starts_with('.'))
    {
        errs.push(format!(
            "{at}: `path` \"{}\" must be a path below the project, with `/`, that ends in .sysmld.",
            e.path
        ));
    }
    if e.kind.is_empty() && t.get("kind").is_none() {
        errs.push(format!("{at}: `kind` is missing."));
    }
    if e.root.is_empty() {
        errs.push(format!("{at}: `root` is missing."));
    }
    e
}

impl DiagramList {
    /// Read and validate the text of `diagrams.toml`. Every problem is listed, each naming the
    /// entry (its number and path).
    pub fn parse(text: &str) -> Result<DiagramList, Vec<String>> {
        let doc =
            ImDocument::parse(text).map_err(|e| vec![e.to_string().trim_end().to_string()])?;
        let mut errs = Vec::new();
        let mut list = DiagramList::default();
        for (k, v) in doc.iter() {
            match k {
                "defaults" => {
                    let Some(t) = v.as_table_like() else {
                        errs.push("`defaults` must be a table.".to_string());
                        continue;
                    };
                    for (dk, dv) in t.iter() {
                        let what = format!("defaults: `{dk}`");
                        match dk {
                            "max-elements" => {
                                if let Some(n) = count(dv, &what, &mut errs) {
                                    list.max_elements = n;
                                }
                            }
                            "max-crossings" => {
                                if let Some(n) = count(dv, &what, &mut errs) {
                                    list.max_crossings = n;
                                }
                            }
                            _ => errs.push(format!("defaults: unknown key `{dk}`.")),
                        }
                    }
                }
                "diagram" => {
                    let Some(tables) = v.as_array_of_tables() else {
                        errs.push("`diagram` must be written as [[diagram]].".to_string());
                        continue;
                    };
                    for (i, t) in tables.iter().enumerate() {
                        let at = match t.get("path").and_then(Item::as_str) {
                            Some(p) => format!("diagram {} ({p})", i + 1),
                            None => format!("diagram {}", i + 1),
                        };
                        list.entries.push(entry_of(t, &at, &mut errs));
                    }
                }
                _ => errs.push(format!("unknown key `{k}`.")),
            }
        }
        let mut seen = std::collections::HashSet::new();
        for e in &list.entries {
            if !e.path.is_empty() && !seen.insert(e.path.clone()) {
                errs.push(format!("`{}` is listed twice.", e.path));
            }
        }
        if errs.is_empty() {
            Ok(list)
        } else {
            Err(errs)
        }
    }

    /// The entries whose path matches one of `patterns` (`*` and `**` over `/`), or all.
    pub fn select(&self, patterns: &[String]) -> Vec<&Entry> {
        self.entries
            .iter()
            .filter(|e| patterns.is_empty() || crate::glob::any_match(patterns, &e.path))
            .collect()
    }

    /// The limit of elements of an entry.
    pub fn max_elements_of(&self, e: &Entry) -> usize {
        e.max_elements.unwrap_or(self.max_elements)
    }

    /// The limit of crossings of an entry.
    pub fn max_crossings_of(&self, e: &Entry) -> usize {
        e.max_crossings.unwrap_or(self.max_crossings)
    }
}

/// Whether a pattern has a wildcard.
pub fn is_pattern(p: &str) -> bool {
    p.contains(['*', '?'])
}

fn seg_match(p: &[char], s: &[char]) -> bool {
    match p.first() {
        None => s.is_empty(),
        Some('*') => (0..=s.len()).any(|i| seg_match(&p[1..], &s[i..])),
        Some('?') => !s.is_empty() && seg_match(&p[1..], &s[1..]),
        Some(c) => s.first() == Some(c) && seg_match(&p[1..], &s[1..]),
    }
}

/// Whether the qualified name `qn` matches `pattern`. `*` matches inside one name segment, so
/// `A::*Tools` matches `A::CoreTools` and not `A::B::CoreTools`; a pattern without a wildcard
/// matches the name itself (quoted or not).
pub fn matches_pattern(pattern: &str, qn: &str) -> bool {
    let (p, q) = (split_qualified(pattern), split_qualified(qn));
    p.len() == q.len()
        && p.iter().zip(&q).all(|(a, b)| {
            seg_match(
                &a.chars().collect::<Vec<_>>(),
                &b.chars().collect::<Vec<_>>(),
            )
        })
}

fn distance(a: &str, b: &str) -> usize {
    let (a, b): (Vec<char>, Vec<char>) = (a.chars().collect(), b.chars().collect());
    let mut prev: Vec<usize> = (0..=b.len()).collect();
    for (i, ca) in a.iter().enumerate() {
        let mut cur = vec![i + 1];
        for (j, cb) in b.iter().enumerate() {
            cur.push(
                (prev[j] + usize::from(ca != cb))
                    .min(prev[j + 1] + 1)
                    .min(cur[j] + 1),
            );
        }
        prev = cur;
    }
    prev[b.len()]
}

/// Up to three of `names` nearest to `name` (by the edit distance of the last segment, then of
/// the whole name); none when nothing is within half the length.
pub fn closest(name: &str, names: &[String]) -> Vec<String> {
    let last = |s: &str| split_qualified(s).pop().unwrap_or_default().to_lowercase();
    let want = last(name);
    let mut scored: Vec<(usize, usize, &String)> = names
        .iter()
        .map(|n| (distance(&want, &last(n)), distance(name, n), n))
        .filter(|(d, _, _)| *d <= want.chars().count().div_ceil(2))
        .collect();
    scored.sort();
    scored.dedup_by(|a, b| a.2 == b.2);
    scored.into_iter().take(3).map(|x| x.2.clone()).collect()
}

fn quote(s: &str) -> String {
    serde_json::to_string(s).unwrap_or_else(|_| format!("\"{s}\""))
}

/// The text of a list.
pub fn list_text(list: &DiagramList) -> String {
    let mut s = String::new();
    s.push_str("[defaults]\n");
    s.push_str(&format!("max-elements = {}\n", list.max_elements));
    s.push_str(&format!("max-crossings = {}\n", list.max_crossings));
    for e in &list.entries {
        s.push_str("\n[[diagram]]\n");
        s.push_str(&format!("path = {}\n", quote(&e.path)));
        s.push_str(&format!("kind = {}\n", quote(&e.kind)));
        s.push_str(&format!("root = {}\n", quote(&e.root)));
        let arr = |v: &[String]| v.iter().map(|x| quote(x)).collect::<Vec<_>>().join(", ");
        if let Some(v) = &e.elements {
            s.push_str(&format!("elements = [{}]\n", arr(v)));
        }
        if !e.exclude.is_empty() {
            s.push_str(&format!("exclude = [{}]\n", arr(&e.exclude)));
        }
        if let Some(l) = &e.lines {
            s.push_str(&format!("lines = [{}]\n", arr(l)));
        }
        if let Some(d) = &e.direction {
            s.push_str(&format!("direction = {}\n", quote(d)));
        }
        if let Some(d) = &e.strategy {
            s.push_str(&format!("strategy = {}\n", quote(d)));
        }
        if let Some(n) = e.max_elements {
            s.push_str(&format!("max-elements = {n}\n"));
        }
        if let Some(n) = e.max_crossings {
            s.push_str(&format!("max-crossings = {n}\n"));
        }
    }
    s
}

/// What a build did to a diagram.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Done {
    Created,
    Updated,
    LaidOut,
    Unchanged,
    /// Left alone: the diagram is open with changes that are not saved.
    Skipped,
    /// Not built: the entry or the file is wrong.
    Failed,
}

impl Done {
    pub fn as_str(self) -> &'static str {
        match self {
            Done::Created => "created",
            Done::Updated => "updated",
            Done::LaidOut => "laid out",
            Done::Unchanged => "unchanged",
            Done::Skipped => "skipped",
            Done::Failed => "failed",
        }
    }
}

/// The answer for one diagram of `check` or `build`.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct DiagramReport {
    pub path: String,
    pub nodes: usize,
    pub crossings: usize,
    pub done: Done,
    /// `(code, message)` of each problem.
    pub problems: Vec<(String, String)>,
    pub warnings: Vec<(String, String)>,
}

impl DiagramReport {
    /// A diagram meets the bar when it has no problem (a warning does not count).
    pub fn ok(&self) -> bool {
        self.problems.is_empty()
    }

    /// `ok` or `FAIL`, the path, the nodes, the crossings, what was done and the problems.
    pub fn line(&self) -> String {
        let mut s = format!(
            "{} {} nodes={} crossings={} {}",
            if self.ok() { "ok" } else { "FAIL" },
            self.path,
            self.nodes,
            self.crossings,
            self.done.as_str()
        );
        for (c, m) in self.problems.iter().chain(&self.warnings) {
            s.push_str(&format!("\n  {c}: {m}"));
        }
        s
    }

    /// One line for any diagram: `ok` or `FAIL`, the path, the nodes, the crossings, what was
    /// done, and for a diagram that fails what is wrong (`code: message; ...`).
    pub fn short(&self) -> String {
        let mut s = format!(
            "{} {} nodes={} crossings={} {}",
            if self.ok() { "ok" } else { "FAIL" },
            self.path,
            self.nodes,
            self.crossings,
            self.done.as_str()
        );
        if !self.ok() {
            let what: Vec<String> = self
                .problems
                .iter()
                .map(|(c, m)| format!("{c}: {m}"))
                .collect();
            s.push_str(&format!(" - {}", what.join("; ")));
        }
        s
    }

    pub fn json(&self) -> Value {
        let p = |v: &[(String, String)]| {
            v.iter()
                .map(|(c, m)| json!({"code": c, "message": m}))
                .collect::<Vec<_>>()
        };
        json!({
            "ok": self.ok(),
            "path": self.path,
            "nodes": self.nodes,
            "crossings": self.crossings,
            "done": self.done.as_str(),
            "problems": p(&self.problems),
            "warnings": p(&self.warnings),
        })
    }
}

/// The answer of a build in a few lines: one line for each diagram that is not fine, then the
/// sum of all (the lines of `sysml diagrams build` and of `sysml_build_diagrams`).
pub fn build_lines(reports: &[DiagramReport]) -> Vec<String> {
    let fine: Vec<&DiagramReport> = reports.iter().filter(|r| r.ok()).collect();
    let mut counts: Vec<(&'static str, usize)> = Vec::new();
    for r in &fine {
        let w = r.done.as_str();
        match counts.iter_mut().find(|(k, _)| *k == w) {
            Some(c) => c.1 += 1,
            None => counts.push((w, 1)),
        }
    }
    let by: Vec<String> = counts.iter().map(|(k, n)| format!("{n} {k}")).collect();
    let failing = reports.len() - fine.len();
    let mut out: Vec<String> = reports
        .iter()
        .filter(|r| !r.ok())
        .map(DiagramReport::short)
        .collect();
    out.push(format!(
        "{} diagrams: {} ok{}, {failing} FAIL",
        reports.len(),
        fine.len(),
        if by.is_empty() {
            String::new()
        } else {
            format!(" ({})", by.join(", "))
        }
    ));
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    const GOOD: &str = r#"
[defaults]
max-elements = 12

[[diagram]]
path = "diagrams/a.sysmld"
kind = "general"
root = "P"
elements = ["P::*Tools", "P::Q::x"]
lines = ["allocation"]
direction = "right"

[[diagram]]
path = "diagrams/b.sysmld"
kind = "interconnection"
root = "P::S"
"#;

    #[test]
    fn the_build_answer_sums_the_fine_diagrams_in_one_line() {
        let mk = |p: &str, done, problems: Vec<(String, String)>| DiagramReport {
            path: p.into(),
            nodes: 3,
            crossings: 0,
            done,
            problems,
            warnings: vec![],
        };
        let r = vec![
            mk("a", Done::Created, vec![]),
            mk("b", Done::Unchanged, vec![]),
            mk("c", Done::Unchanged, vec![]),
            mk(
                "d",
                Done::LaidOut,
                vec![("crossings".into(), "14 crossings".into())],
            ),
        ];
        let l = build_lines(&r);
        assert_eq!(l.len(), 2);
        assert_eq!(
            l[0],
            "FAIL d nodes=3 crossings=0 laid out - crossings: 14 crossings"
        );
        assert_eq!(l[1], "4 diagrams: 3 ok (1 created, 2 unchanged), 1 FAIL");
    }

    #[test]
    fn reads_a_list_with_defaults() {
        let l = DiagramList::parse(GOOD).unwrap();
        assert_eq!(l.max_elements, 12);
        assert_eq!(l.max_crossings, 10);
        assert_eq!(l.entries.len(), 2);
        assert_eq!(l.entries[0].lines, Some(vec!["allocation".to_string()]));
        assert_eq!(l.max_elements_of(&l.entries[1]), 12);
        assert_eq!(l.select(&["diagrams/b.*".to_string()]).len(), 1);
        assert_eq!(l.select(&[]).len(), 2);
    }

    #[test]
    fn reports_every_problem_with_the_entry() {
        let e = DiagramList::parse(
            "[[diagram]]\npath = \"x.json\"\nkind = \"nope\"\nroot = \"P\"\nlines = [\"imports\"]\nbad = 1\n\n[[diagram]]\npath = \"y.sysmld\"\nkind = \"general\"\n",
        )
        .unwrap_err();
        let all = e.join("\n");
        assert!(
            all.contains("diagram 1 (x.json): `path` \"x.json\""),
            "{all}"
        );
        assert!(all.contains("`kind` \"nope\" is not known"), "{all}");
        assert!(all.contains("\"imports\" is not a kind of line"), "{all}");
        assert!(all.contains("unknown key `bad`"), "{all}");
        assert!(
            all.contains("diagram 2 (y.sysmld): `root` is missing"),
            "{all}"
        );
        assert!(DiagramList::parse("[[diagram]\n").is_err());
        let dup = DiagramList::parse(&format!(
            "{GOOD}\n[[diagram]]\npath=\"diagrams/a.sysmld\"\nkind=\"general\"\nroot=\"P\"\n"
        ))
        .unwrap_err();
        assert!(dup[0].contains("listed twice"));
    }

    #[test]
    fn star_matches_inside_one_name() {
        assert!(matches_pattern("A::*Tools", "A::CoreTools"));
        assert!(!matches_pattern("A::*Tools", "A::B::CoreTools"));
        assert!(matches_pattern("A::B", "A::'B'"));
        assert!(matches_pattern("P::crates__*__x", "P::crates__core__x"));
        assert!(!matches_pattern("A::*", "A"));
    }

    #[test]
    fn closest_names_are_near_misses() {
        let names: Vec<String> = ["P::Engine", "P::Engines", "P::Wheel", "Q::Engin"]
            .iter()
            .map(|s| s.to_string())
            .collect();
        let c = closest("P::Egine", &names);
        assert_eq!(c[0], "P::Engine");
        assert!(!c.contains(&"P::Wheel".to_string()));
        assert!(closest("P::Zzzzzzzz", &names).is_empty());
    }

    #[test]
    fn written_text_reads_back() {
        let l = DiagramList::parse(GOOD).unwrap();
        assert_eq!(DiagramList::parse(&list_text(&l)).unwrap(), l);
    }

    #[test]
    fn a_report_line_names_the_problems() {
        let r = DiagramReport {
            path: "a.sysmld".into(),
            nodes: 3,
            crossings: 0,
            done: Done::Created,
            problems: vec![("no-layout".into(), "3 nodes have no saved position.".into())],
            warnings: vec![],
        };
        assert!(r
            .line()
            .starts_with("FAIL a.sysmld nodes=3 crossings=0 created\n  no-layout:"));
        assert_eq!(r.json()["ok"], false);
    }
}
