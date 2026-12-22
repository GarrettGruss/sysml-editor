//! `sysml.toml` project manifest: parse, validate, bundled library table (D150 to D173).
//! No LSP or VS Code types; diagnostics use the crate `Diagnostic` with key ranges.

use crate::{Diagnostic, Position, Severity};
use semver::{Version, VersionReq};

/// Parse a version range in the npm syntax D151 specifies: comparators separated by spaces (`>=1.2 <2`, as well as
/// the comma form), and `x`, `X` or `*` as wildcards (`1.2.x`). A bare version is exact as in npm (`1.2.3` is
/// `=1.2.3`, `1.2` is `1.2.x`), not a caret range as in Cargo. `||` alternatives are not supported (#702).
pub fn parse_range(text: &str) -> Result<VersionReq, semver::Error> {
    let t = text.trim();
    let normalised: String = if t.contains(',') {
        t.to_string()
    } else {
        // `>= 1.2` (an operator and a version split by a space) joins first, then spaces separate comparators.
        let mut parts: Vec<String> = Vec::new();
        for w in t.split_whitespace() {
            match parts.last_mut() {
                Some(l) if l.chars().all(|c| matches!(c, '<' | '>' | '=' | '^' | '~')) => {
                    l.push_str(w)
                }
                _ => parts.push(w.to_string()),
            }
        }
        parts.join(", ")
    };
    // npm reads a bare version as exact (`1.2` = `1.2.x`); Cargo would read it as `^1.2`.
    let exact: Vec<String> = normalised
        .replace('X', "x")
        .split(',')
        .map(|c| {
            let c = c.trim();
            if c.starts_with(|ch: char| ch.is_ascii_digit()) {
                format!("={c}")
            } else {
                c.to_string()
            }
        })
        .collect();
    VersionReq::parse(&exact.join(", "))
}
use toml_edit::{ImDocument, Item, TableLike};

pub const MANIFEST_FILE: &str = "sysml.toml";
pub const CODE_MANIFEST_PARSE: &str = "manifest-parse";
pub const CODE_DEPENDENCY_NAME_MISMATCH: &str = "dependency-name-mismatch";
pub const CODE_UNKNOWN_KEY: &str = "manifest-unknown-key";

/// Kind of a bundled library (D170).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum BundledKind {
    /// Implicit, never listed in `[dependencies]` (D153).
    StandardLibrary,
    /// Named project that can be listed as a dependency.
    Project,
}

/// One entry of the built-in table of bundled libraries.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct BundledLibrary {
    pub name: &'static str,
    pub version: &'static str,
    pub kind: BundledKind,
}

/// Bundled libraries (D170).
pub const BUNDLED_LIBRARIES: &[BundledLibrary] = &[
    // Maps the bundled SysML v2 release tag 2026-09.1 (fixtures/sysml-v2-release) to semver (TBR).
    BundledLibrary {
        name: "standard-library",
        version: "2026.9.1",
        kind: BundledKind::StandardLibrary,
    },
    // Version TBR.
    BundledLibrary {
        name: "dodaf",
        version: "2.2.0",
        kind: BundledKind::Project,
    },
    // Version TBR.
    BundledLibrary {
        name: "nasa-se",
        version: "1.0.0",
        kind: BundledKind::Project,
    },
];

pub fn bundled_libraries() -> &'static [BundledLibrary] {
    BUNDLED_LIBRARIES
}

pub fn bundled_library(name: &str) -> Option<&'static BundledLibrary> {
    BUNDLED_LIBRARIES.iter().find(|l| l.name == name)
}

/// Bundled libraries a project can depend on by name (excludes the implicit standard library).
pub fn bundled_projects() -> impl Iterator<Item = &'static BundledLibrary> {
    BUNDLED_LIBRARIES
        .iter()
        .filter(|l| l.kind == BundledKind::Project)
}

/// Range in the manifest text.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Range {
    pub start: Position,
    pub end: Position,
}

#[derive(Debug, Clone, PartialEq, Eq, Default)]
pub struct ProjectInfo {
    pub name: String,
    pub version: String,
    pub description: Option<String>,
    pub license: Option<String>,
    pub maintainers: Vec<String>,
    pub website: Option<String>,
    pub topics: Vec<String>,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Scope {
    pub include: Vec<String>,
    pub exclude: Vec<String>,
}

impl Default for Scope {
    fn default() -> Self {
        Scope {
            include: vec!["**/*.sysml".to_string(), "**/*.kerml".to_string()],
            exclude: Vec::new(),
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Dependency {
    /// Key in `[dependencies]`.
    pub name: String,
    /// Version range as written, if any.
    pub version_text: Option<String>,
    /// Parsed range, if `version_text` is a valid semver range.
    pub version: Option<VersionReq>,
    /// Path relative to the manifest, if any.
    pub path: Option<String>,
    /// Range of the key, for diagnostics.
    pub key_range: Range,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Library {
    pub standard: bool,
}

/// How `sysml check` reports files whose layout differs from `sysml fmt` (D239).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub enum FormatCheck {
    /// A hint, which changes no exit code (the default).
    #[default]
    Hint,
    Warn,
    Error,
    Off,
}

/// The optional `[format]` table (D237, D239).
#[derive(Debug, Clone, PartialEq, Eq, Default)]
pub struct FormatConfig {
    /// One indent level: `"\t"` or 1 to 8 spaces. `None`: the unit the file already uses.
    pub indent: Option<String>,
    pub check: FormatCheck,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Manifest {
    pub project: ProjectInfo,
    pub scope: Scope,
    /// In file order.
    pub dependencies: Vec<Dependency>,
    pub library: Library,
    pub format: FormatConfig,
}

/// Result of parsing: the manifest when valid, plus all diagnostics (errors and warnings).
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ManifestParse {
    pub manifest: Option<Manifest>,
    pub diagnostics: Vec<Diagnostic>,
}

struct Lines {
    starts: Vec<usize>,
    text: String,
}

impl Lines {
    fn new(text: &str) -> Self {
        let mut starts = vec![0];
        for (i, b) in text.bytes().enumerate() {
            if b == b'\n' {
                starts.push(i + 1);
            }
        }
        Lines {
            starts,
            text: text.to_string(),
        }
    }
    fn pos(&self, off: usize) -> Position {
        let off = off.min(self.text.len());
        let line = self.starts.partition_point(|&s| s <= off) - 1;
        let mut o = self.starts[line];
        let mut character = 0u32;
        for c in self.text[o..].chars() {
            if o >= off {
                break;
            }
            o += c.len_utf8();
            character += c.len_utf16() as u32;
        }
        Position {
            line: line as u32,
            character,
        }
    }
    fn range(&self, span: Option<std::ops::Range<usize>>) -> Range {
        let s = span.unwrap_or(0..0);
        Range {
            start: self.pos(s.start),
            end: self.pos(s.end),
        }
    }
}

fn diag(range: Range, severity: Severity, code: &str, message: String) -> Diagnostic {
    Diagnostic {
        start: range.start,
        end: range.end,
        severity,
        code: code.to_string(),
        message,
    }
}

/// Valid project names: `[a-z0-9][a-z0-9._-]*` (D151).
pub fn is_valid_project_name(name: &str) -> bool {
    let mut cs = name.chars();
    matches!(cs.next(), Some(c) if c.is_ascii_lowercase() || c.is_ascii_digit())
        && cs.all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || matches!(c, '.' | '_' | '-'))
}

const TOP_KEYS: &[&str] = &[
    "project",
    "scope",
    "dependencies",
    "library",
    "physical",
    "format",
];
const PROJECT_KEYS: &[&str] = &[
    "name",
    "version",
    "description",
    "license",
    "maintainers",
    "website",
    "topics",
];
const SCOPE_KEYS: &[&str] = &["include", "exclude"];
const DEP_KEYS: &[&str] = &["version", "path"];
const LIBRARY_KEYS: &[&str] = &["standard"];
const FORMAT_KEYS: &[&str] = &["indent", "check"];

struct Ctx<'a> {
    lines: &'a Lines,
    diags: Vec<Diagnostic>,
}

impl Ctx<'_> {
    fn error(&mut self, span: Option<std::ops::Range<usize>>, msg: String) {
        let r = self.lines.range(span);
        self.diags
            .push(diag(r, Severity::Error, CODE_MANIFEST_PARSE, msg));
    }
    fn unknown_keys(&mut self, table: &dyn TableLike, known: &[&str], section: &str) {
        for (k, _) in table.iter() {
            if !known.contains(&k) {
                let span = table.key(k).and_then(|key| key.span());
                let r = self.lines.range(span);
                let place = if section.is_empty() {
                    String::new()
                } else {
                    format!(" in [{section}]")
                };
                self.diags.push(diag(
                    r,
                    Severity::Warning,
                    CODE_UNKNOWN_KEY,
                    format!("unknown key `{k}`{place}"),
                ));
            }
        }
    }
    fn string(&mut self, table: &dyn TableLike, key: &str, section: &str) -> Option<String> {
        let item = table.get(key)?;
        match item.as_str() {
            Some(s) => Some(s.to_string()),
            None => {
                self.error(
                    item.span(),
                    format!("`{key}` in [{section}] must be a string"),
                );
                None
            }
        }
    }
    fn string_list(
        &mut self,
        table: &dyn TableLike,
        key: &str,
        section: &str,
    ) -> Option<Vec<String>> {
        let item = table.get(key)?;
        let Some(arr) = item.as_array() else {
            self.error(
                item.span(),
                format!("`{key}` in [{section}] must be an array of strings"),
            );
            return None;
        };
        let mut out = Vec::new();
        for v in arr.iter() {
            match v.as_str() {
                Some(s) => out.push(s.to_string()),
                None => {
                    self.error(
                        v.span(),
                        format!("`{key}` in [{section}] must contain only strings"),
                    );
                    return None;
                }
            }
        }
        Some(out)
    }
    /// A table, either a `[key]` header table or an inline `key = { ... }` table.
    fn table<'t>(&mut self, root: &'t dyn TableLike, key: &str) -> Option<&'t dyn TableLike> {
        let item = root.get(key)?;
        match item.as_table_like() {
            Some(t) => Some(t),
            None => {
                self.error(item.span(), format!("[{key}] must be a table"));
                None
            }
        }
    }
}

/// Parse and validate a `sysml.toml` text. Never panics; invalid input gives `manifest: None`
/// and a `manifest-parse` error. Unknown keys give warnings (D151).
pub fn parse_manifest(text: &str) -> ManifestParse {
    let lines = Lines::new(text);
    let mut cx = Ctx {
        lines: &lines,
        diags: Vec::new(),
    };
    let doc = match ImDocument::parse(text) {
        Ok(d) => d,
        Err(e) => {
            cx.error(e.span(), format!("invalid TOML: {}", e.message()));
            return ManifestParse {
                manifest: None,
                diagnostics: cx.diags,
            };
        }
    };
    let root: &dyn TableLike = doc.as_table();
    cx.unknown_keys(root, TOP_KEYS, "");
    let failed_before = |cx: &Ctx| {
        cx.diags
            .iter()
            .filter(|d| d.severity == Severity::Error)
            .count()
    };

    // [project]
    let mut project = ProjectInfo::default();
    match cx.table(root, "project") {
        None => {
            if root.get("project").is_none() {
                cx.error(
                    Some(0..0),
                    "missing [project] table with `name` and `version`".into(),
                );
            }
        }
        Some(t) => {
            cx.unknown_keys(t, PROJECT_KEYS, "project");
            match cx.string(t, "name", "project") {
                Some(n) => {
                    if !is_valid_project_name(&n) {
                        let sp = t.get("name").and_then(Item::span);
                        cx.error(
                            sp,
                            format!("invalid project name `{n}`: use [a-z0-9][a-z0-9._-]*"),
                        );
                    }
                    project.name = n;
                }
                None => {
                    if t.get("name").is_none() {
                        cx.error(
                            root.get("project").and_then(Item::span),
                            "[project] needs `name`".into(),
                        );
                    }
                }
            }
            match cx.string(t, "version", "project") {
                Some(v) => {
                    if Version::parse(&v).is_err() {
                        let sp = t.get("version").and_then(Item::span);
                        cx.error(sp, format!("`version` `{v}` is not a semantic version"));
                    }
                    project.version = v;
                }
                None => {
                    if t.get("version").is_none() {
                        cx.error(
                            root.get("project").and_then(Item::span),
                            "[project] needs `version`".into(),
                        );
                    }
                }
            }
            project.description = cx.string(t, "description", "project");
            project.license = cx.string(t, "license", "project");
            project.website = cx.string(t, "website", "project");
            project.maintainers = cx
                .string_list(t, "maintainers", "project")
                .unwrap_or_default();
            project.topics = cx.string_list(t, "topics", "project").unwrap_or_default();
        }
    }

    // [scope]
    let mut scope = Scope::default();
    if let Some(t) = cx.table(root, "scope") {
        cx.unknown_keys(t, SCOPE_KEYS, "scope");
        if let Some(v) = cx.string_list(t, "include", "scope") {
            scope.include = v;
        }
        if let Some(v) = cx.string_list(t, "exclude", "scope") {
            scope.exclude = v;
        }
    }

    // [library]
    let mut library = Library { standard: true };
    if let Some(t) = cx.table(root, "library") {
        cx.unknown_keys(t, LIBRARY_KEYS, "library");
        if let Some(item) = t.get("standard") {
            match item.as_bool() {
                Some(true) => {}
                Some(false) => {
                    cx.error(
                        item.span(),
                        "`standard = false` is not supported yet (D166)".into(),
                    );
                    library.standard = false;
                }
                None => cx.error(
                    item.span(),
                    "`standard` in [library] must be a boolean".into(),
                ),
            }
        }
    }

    // [format]
    let mut format = FormatConfig::default();
    if let Some(t) = cx.table(root, "format") {
        cx.unknown_keys(t, FORMAT_KEYS, "format");
        if let Some(item) = t.get("indent") {
            match (item.as_integer(), item.as_str()) {
                (Some(n), _) if (1..=8).contains(&n) => {
                    format.indent = Some(" ".repeat(n as usize))
                }
                (_, Some("tab")) => format.indent = Some("\t".into()),
                _ => cx.error(
                    item.span(),
                    "`indent` in [format] must be a number from 1 to 8 or \"tab\"".into(),
                ),
            }
        }
        if let Some(item) = t.get("check") {
            match item.as_str() {
                Some("hint") => {}
                Some("warn") => format.check = FormatCheck::Warn,
                Some("error") => format.check = FormatCheck::Error,
                Some("off") => format.check = FormatCheck::Off,
                _ => cx.error(
                    item.span(),
                    "`check` in [format] must be \"hint\", \"warn\", \"error\" or \"off\"".into(),
                ),
            }
        }
    }

    // [dependencies]
    let mut dependencies = Vec::new();
    if let Some(t) = cx.table(root, "dependencies") {
        for (name, item) in t.iter() {
            let key_range = lines.range(t.key(name).and_then(|k| k.span()));
            let mut dep = Dependency {
                name: name.to_string(),
                version_text: None,
                version: None,
                path: None,
                key_range,
            };
            if bundled_library(name).is_some_and(|l| l.kind == BundledKind::StandardLibrary) {
                cx.error(
                    t.key(name).and_then(|k| k.span()),
                    format!("`{name}` is implicit and must not be listed"),
                );
            } else if !is_valid_project_name(name) {
                cx.error(
                    t.key(name).and_then(|k| k.span()),
                    format!("invalid dependency name `{name}`"),
                );
            }
            let mut ver: Option<(String, Option<std::ops::Range<usize>>)> = None;
            if let Some(s) = item.as_str() {
                ver = Some((s.to_string(), item.span()));
            } else if let Some(tl) = item.as_table_like() {
                for (k, _) in tl.iter() {
                    if !DEP_KEYS.contains(&k) {
                        let span = tl.key(k).and_then(|key| key.span());
                        let r = lines.range(span);
                        cx.diags.push(diag(
                            r,
                            Severity::Warning,
                            CODE_UNKNOWN_KEY,
                            format!("unknown key `{k}` in dependency `{name}`"),
                        ));
                    }
                }
                if let Some(v) = tl.get("version") {
                    match v.as_str() {
                        Some(s) => ver = Some((s.to_string(), v.span())),
                        None => {
                            cx.error(v.span(), format!("`version` of `{name}` must be a string"))
                        }
                    }
                }
                if let Some(p) = tl.get("path") {
                    match p.as_str() {
                        Some(s) => dep.path = Some(s.to_string()),
                        None => cx.error(p.span(), format!("`path` of `{name}` must be a string")),
                    }
                }
                if tl.get("version").is_none() && tl.get("path").is_none() {
                    cx.error(
                        item.span(),
                        format!("dependency `{name}` needs `version` or `path`"),
                    );
                }
            } else {
                cx.error(
                    item.span(),
                    format!("dependency `{name}` must be a version string or a table"),
                );
            }
            if let Some((text, span)) = ver {
                match parse_range(&text) {
                    Ok(req) => dep.version = Some(req),
                    Err(e) => cx.error(
                        span,
                        format!("invalid version range `{text}` for `{name}`: {e}"),
                    ),
                }
                dep.version_text = Some(text);
            }
            dependencies.push(dep);
        }
    }

    let errors = failed_before(&cx);
    let manifest = (errors == 0).then_some(Manifest {
        project,
        scope,
        dependencies,
        library,
        format,
    });
    ManifestParse {
        manifest,
        diagnostics: cx.diags,
    }
}

/// `dependency-name-mismatch` (D153, D156): the dependency's own `[project].name` must equal its
/// key. Returns the diagnostic on the key range, or `None` when they agree.
pub fn check_dependency_name(dep: &Dependency, actual_name: &str) -> Option<Diagnostic> {
    (dep.name != actual_name).then(|| {
        diag(
            dep.key_range,
            Severity::Error,
            CODE_DEPENDENCY_NAME_MISMATCH,
            format!(
                "dependency key `{}` does not match the project name `{}`",
                dep.name, actual_name
            ),
        )
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    const FULL: &str = r#"# comment
[project]
name = "vehicle-architecture"
version = "0.1.0"
description = "d"
license = "MIT"
maintainers = ["A"]
website = "https://example.org"
topics = ["automotive"]

[scope]
include = ["src/**/*.sysml"]
exclude = ["**/node_modules/**"]

[dependencies]
dodaf = "^2.2"
nasa-se = { version = "1", path = "../libs/nasa-se" }
vehicle-lib = { path = "../vehicle-lib" }

[library]
standard = true
"#;

    fn errors(p: &ManifestParse) -> Vec<&Diagnostic> {
        p.diagnostics
            .iter()
            .filter(|d| d.severity == Severity::Error)
            .collect()
    }

    #[test]
    fn format_table() {
        let base = "[project]\nname = \"a\"\nversion = \"1.0.0\"\n";
        let m = parse_manifest(base).manifest.unwrap();
        assert_eq!(m.format, FormatConfig::default());
        let m = parse_manifest(&format!("{base}[format]\nindent = 2\ncheck = \"warn\"\n"));
        assert!(m.diagnostics.is_empty(), "{:?}", m.diagnostics);
        let f = m.manifest.unwrap().format;
        assert_eq!(f.indent.as_deref(), Some("  "));
        assert_eq!(f.check, FormatCheck::Warn);
        let m = parse_manifest(&format!(
            "{base}[format]\nindent = \"tab\"\ncheck = \"off\"\n"
        ));
        let f = m.manifest.unwrap().format;
        assert_eq!(f.indent.as_deref(), Some("\t"));
        assert_eq!(f.check, FormatCheck::Off);
        for bad in [
            "indent = 0",
            "indent = 9",
            "indent = \"x\"",
            "check = \"loud\"",
        ] {
            let p = parse_manifest(&format!("{base}[format]\n{bad}\n"));
            assert!(p.manifest.is_none(), "{bad}");
        }
        let p = parse_manifest(&format!("{base}[format]\nwidth = 80\n"));
        assert!(p.manifest.is_some() && !p.diagnostics.is_empty());
    }

    #[test]
    fn parses_full_manifest() {
        let p = parse_manifest(FULL);
        assert!(p.diagnostics.is_empty(), "{:?}", p.diagnostics);
        let m = p.manifest.unwrap();
        assert_eq!(m.project.name, "vehicle-architecture");
        assert_eq!(m.project.maintainers, vec!["A"]);
        assert_eq!(m.scope.include, vec!["src/**/*.sysml"]);
        assert_eq!(m.dependencies.len(), 3);
        assert_eq!(m.dependencies[0].name, "dodaf");
        assert!(m.dependencies[0]
            .version
            .as_ref()
            .unwrap()
            .matches(&Version::new(2, 2, 5)));
        assert_eq!(m.dependencies[1].path.as_deref(), Some("../libs/nasa-se"));
        assert!(m.dependencies[2].version.is_none());
        assert_eq!(m.dependencies[0].key_range.start.line, 15);
    }

    #[test]
    fn defaults() {
        let m = parse_manifest("[project]\nname=\"a\"\nversion=\"1.0.0\"\n")
            .manifest
            .unwrap();
        assert_eq!(m.scope, Scope::default());
        assert!(m.dependencies.is_empty());
        assert!(m.library.standard);
    }

    #[test]
    fn toml_syntax_error_is_manifest_parse() {
        let p = parse_manifest("[project\nname = 1");
        assert!(p.manifest.is_none());
        let e = errors(&p);
        assert_eq!(e.len(), 1);
        assert_eq!(e[0].code, CODE_MANIFEST_PARSE);
    }

    #[test]
    fn missing_project_and_bad_fields() {
        assert_eq!(errors(&parse_manifest("")).len(), 1);
        let p = parse_manifest("[project]\nname = \"Bad Name\"\nversion = \"x\"\n");
        assert!(p.manifest.is_none());
        let e = errors(&p);
        assert_eq!(e.len(), 2);
        assert_eq!((e[0].start.line, e[1].start.line), (1, 2));
        assert!(e.iter().all(|d| d.code == CODE_MANIFEST_PARSE));
    }

    #[test]
    fn unknown_keys_warn_only() {
        let t = "[project]\nname=\"a\"\nversion=\"1.0.0\"\nfoo=1\n[extra]\nx=1\n[dependencies]\nd={path=\"p\",bar=2}\n";
        let p = parse_manifest(t);
        assert!(p.manifest.is_some());
        let w: Vec<_> = p
            .diagnostics
            .iter()
            .map(|d| (d.severity, d.start.line))
            .collect();
        assert_eq!(
            w,
            vec![
                (Severity::Warning, 4),
                (Severity::Warning, 3),
                (Severity::Warning, 7)
            ]
        );
    }

    #[test]
    fn invalid_range_and_empty_dependency() {
        let t = "[project]\nname=\"a\"\nversion=\"1.0.0\"\n[dependencies]\nx = \"not a range\"\ny = {}\n";
        let p = parse_manifest(t);
        assert!(p.manifest.is_none());
        let lines: Vec<_> = errors(&p).iter().map(|d| d.start.line).collect();
        assert_eq!(lines, vec![4, 5]);
    }

    #[test]
    fn standard_library_not_listed_and_not_disabled() {
        let t = "[project]\nname=\"a\"\nversion=\"1.0.0\"\n[dependencies]\nstandard-library = \"1\"\n[library]\nstandard = false\n";
        assert_eq!(errors(&parse_manifest(t)).len(), 2);
    }

    #[test]
    fn name_mismatch_diagnostic_has_key_range() {
        let t =
            "[project]\nname=\"a\"\nversion=\"1.0.0\"\n[dependencies]\nlib = { path = \"../l\" }\n";
        let m = parse_manifest(t).manifest.unwrap();
        let dep = &m.dependencies[0];
        assert!(check_dependency_name(dep, "lib").is_none());
        let d = check_dependency_name(dep, "other").unwrap();
        assert_eq!(d.code, CODE_DEPENDENCY_NAME_MISMATCH);
        assert_eq!(d.severity, Severity::Error);
        assert_eq!(
            (d.start.line, d.start.character, d.end.character),
            (4, 0, 3)
        );
    }

    #[test]
    fn inline_tables_are_read() {
        let t = "project = { name = \"a\", version = \"1.0.0\" }\ndependencies = { dodaf = \"^2.2\" }\n";
        let p = parse_manifest(t);
        assert!(p.diagnostics.is_empty(), "{:?}", p.diagnostics);
        let m = p.manifest.unwrap();
        assert_eq!(m.project.name, "a");
        assert_eq!(m.dependencies[0].name, "dodaf");
        let p = parse_manifest("project = { name = \"a\" }\n");
        assert!(p.manifest.is_none());
    }

    #[test]
    fn bundled_table() {
        assert_eq!(bundled_library("dodaf").unwrap().kind, BundledKind::Project);
        assert_eq!(
            bundled_library("standard-library").unwrap().kind,
            BundledKind::StandardLibrary
        );
        assert!(bundled_library("nope").is_none());
        let names: Vec<_> = bundled_projects().map(|l| l.name).collect();
        assert_eq!(names, vec!["dodaf", "nasa-se"]);
        for l in bundled_libraries() {
            assert!(Version::parse(l.version).is_ok());
            assert!(is_valid_project_name(l.name));
        }
        // The default range from the spec example matches the bundled DoDAF version.
        assert!(parse_range(">=1.2 <2")
            .unwrap()
            .matches(&Version::parse("1.5.0").unwrap()));
        assert!(!parse_range(">= 1.2 <2")
            .unwrap()
            .matches(&Version::parse("2.0.0").unwrap()));
        assert!(parse_range("1.2.X")
            .unwrap()
            .matches(&Version::parse("1.2.9").unwrap()));
        assert!(parse_range("^1 || ^2").is_err());
        // A bare version is exact as in npm, not a caret range.
        assert!(!parse_range("1.2.3")
            .unwrap()
            .matches(&Version::parse("1.2.4").unwrap()));
        assert!(!parse_range("1.2")
            .unwrap()
            .matches(&Version::parse("1.3.0").unwrap()));
        let req = VersionReq::parse("^2.2").unwrap();
        assert!(req.matches(&Version::parse(bundled_library("dodaf").unwrap().version).unwrap()));
    }
}
