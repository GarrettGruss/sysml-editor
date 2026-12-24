//! The `[physical]` table of `sysml.toml` (D180). Unknown keys warn with the manifest's
//! `manifest-unknown-key` code; bad values are `physical-value` errors.

use sysml_core::manifest::{parse_manifest, CODE_UNKNOWN_KEY};
use sysml_core::{Diagnostic, Position, Severity};
use toml_edit::{ImDocument, Item};

pub const CODE_PHYSICAL_VALUE: &str = "physical-value";
/// `languages = []`: the table waits to be filled in (D275).
pub const CODE_PHYSICAL_NO_LANGUAGE: &str = "physical-no-language";

const KEYS: &[&str] = &[
    "source",
    "languages",
    "roots",
    "include",
    "exclude",
    "extend-exclude",
    "gitignore",
    "files",
    "single-owner",
    "infrastructure",
    "depth",
    "call-edge-limit",
    "untraced",
    "architecture-check",
];
const NO_LANGUAGE: &str = "`languages` in [physical] is empty, so there is no physical model yet: name rust, typescript or python and the source folders in `roots`, or run `sysml physical init --force` when there is source code";
const LANGUAGES: &[&str] = &["python", "typescript", "rust"];

/// Granularity of the extracted model (D180).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Depth {
    Module,
    /// Modules plus public entry points (default).
    Public,
    All,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct PhysicalConfig {
    /// Empty means: use `--lang`.
    pub languages: Vec<String>,
    /// Folder that SRC defaults to, relative to the project folder (for example `..`). `roots`
    /// are relative to it. `None`: the project folder.
    pub source: Option<String>,
    pub roots: Vec<String>,
    pub include: Vec<String>,
    pub exclude: Vec<String>,
    /// Patterns added to `exclude` (the defaults or the configured list).
    pub extend_exclude: Vec<String>,
    /// Skip files that git ignores (`.gitignore`, `.git/info/exclude`) when the source folder is in
    /// a git work tree. Default true.
    pub gitignore: bool,
    /// Files that become file-level parts (`@CodeRef { language = "file"; }`, no symbols) so they
    /// can be allocated, for example shell scripts and workflow files.
    pub files: Vec<String>,
    /// Warn when a module is allocated to two or more structural leaf components.
    pub single_owner: bool,
    pub infrastructure: Vec<String>,
    pub depth: Depth,
    /// Maximum call edges emitted per element (TBR).
    pub call_edge_limit: u32,
    /// Report untraced physical elements as errors instead of warnings (D178 rule 2).
    pub untraced_error: bool,
    /// Run the optional architecture-violation rule (D178 rule 4). Off by default.
    pub architecture_check: bool,
}

impl PhysicalConfig {
    /// `exclude` plus `extend-exclude`.
    pub fn excludes(&self) -> Vec<String> {
        self.exclude
            .iter()
            .chain(&self.extend_exclude)
            .cloned()
            .collect()
    }
}

impl Default for PhysicalConfig {
    fn default() -> Self {
        PhysicalConfig {
            languages: Vec::new(),
            source: None,
            roots: vec![".".to_string()],
            include: vec!["**/*".to_string()],
            exclude: [
                "**/node_modules/**",
                "**/target/**",
                "**/.git/**",
                "**/dist/**",
                // Rust tests.
                "**/tests.rs",
                "**/tests_*.rs",
                "**/tests/**",
                // TypeScript tests.
                "**/*.test.ts",
                "**/*.spec.ts",
                "**/test/**",
            ]
            .map(String::from)
            .to_vec(),
            extend_exclude: Vec::new(),
            gitignore: true,
            files: Vec::new(),
            single_owner: false,
            infrastructure: Vec::new(),
            depth: Depth::Public,
            call_edge_limit: 20,
            untraced_error: false,
            architecture_check: false,
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct PhysicalParse {
    /// `None` when the manifest has no `[physical]` table (the table is optional) or a value is
    /// invalid.
    pub config: Option<PhysicalConfig>,
    /// Manifest diagnostics plus the `[physical]` ones.
    pub diagnostics: Vec<Diagnostic>,
}

fn pos(text: &str, off: usize) -> Position {
    let off = off.min(text.len());
    let before = &text[..off];
    let line = before.matches('\n').count();
    let start = before.rfind('\n').map_or(0, |i| i + 1);
    let character = text[start..off].chars().map(|c| c.len_utf16() as u32).sum();
    Position {
        line: line as u32,
        character,
    }
}

fn diag(
    text: &str,
    span: Option<std::ops::Range<usize>>,
    sev: Severity,
    code: &str,
    msg: String,
) -> Diagnostic {
    let s = span.unwrap_or(0..0);
    Diagnostic {
        start: pos(text, s.start),
        end: pos(text, s.end),
        severity: sev,
        code: code.to_string(),
        message: msg,
    }
}

/// True when a configured root is absolute or climbs out of the project directory with `..`
/// (checked lexically; symlinks are not followed).
pub fn root_escapes(root: &str) -> bool {
    let p = std::path::Path::new(root);
    if p.is_absolute() || root.starts_with('/') || root.starts_with('\\') {
        return true;
    }
    let mut depth = 0i32;
    for c in root.split(['/', '\\']) {
        match c {
            "" | "." => {}
            ".." => {
                depth -= 1;
                if depth < 0 {
                    return true;
                }
            }
            _ => depth += 1,
        }
    }
    false
}

/// Parse the manifest text and its `[physical]` table.
pub fn parse_physical(text: &str) -> PhysicalParse {
    let mut diagnostics = parse_manifest(text).diagnostics;
    let Ok(doc) = ImDocument::parse(text) else {
        return PhysicalParse {
            config: None,
            diagnostics,
        };
    };
    let Some(item) = doc.as_table().get("physical") else {
        return PhysicalParse {
            config: None,
            diagnostics,
        };
    };
    let Some(t) = item.as_table_like() else {
        diagnostics.push(diag(
            text,
            item.span(),
            Severity::Error,
            CODE_PHYSICAL_VALUE,
            "[physical] must be a table".into(),
        ));
        return PhysicalParse {
            config: None,
            diagnostics,
        };
    };
    let mut errs = Vec::new();
    let mut cfg = PhysicalConfig::default();
    for (k, _) in t.iter() {
        if !KEYS.contains(&k) {
            let span = t.key(k).and_then(|key| key.span());
            diagnostics.push(diag(
                text,
                span,
                Severity::Warning,
                CODE_UNKNOWN_KEY,
                format!("unknown key `{k}` in [physical]"),
            ));
        }
    }
    let list = |key: &str, errs: &mut Vec<Diagnostic>| -> Option<Vec<String>> {
        let item = t.get(key)?;
        let bad = |errs: &mut Vec<Diagnostic>, span| {
            errs.push(diag(
                text,
                span,
                Severity::Error,
                CODE_PHYSICAL_VALUE,
                format!("`{key}` in [physical] must be an array of strings"),
            ));
        };
        let Some(arr) = item.as_array() else {
            bad(errs, item.span());
            return None;
        };
        let mut out = Vec::new();
        for v in arr.iter() {
            match v.as_str() {
                Some(s) => out.push(s.to_string()),
                None => {
                    bad(errs, v.span());
                    return None;
                }
            }
        }
        Some(out)
    };
    if let Some(v) = list("languages", &mut errs) {
        let span = t.get("languages").and_then(Item::span);
        for l in &v {
            if !LANGUAGES.contains(&l.as_str()) {
                errs.push(diag(
                    text,
                    span.clone(),
                    Severity::Error,
                    CODE_PHYSICAL_VALUE,
                    format!("unsupported language `{l}`: use python, typescript or rust"),
                ));
            }
        }
        if v.is_empty() {
            diagnostics.push(diag(
                text,
                span,
                Severity::Hint,
                CODE_PHYSICAL_NO_LANGUAGE,
                NO_LANGUAGE.into(),
            ));
        }
        cfg.languages = v;
    }
    if let Some(item) = t.get("source") {
        match item.as_str() {
            Some(s) if !s.is_empty() => cfg.source = Some(s.to_string()),
            _ => errs.push(diag(
                text,
                item.span(),
                Severity::Error,
                CODE_PHYSICAL_VALUE,
                "`source` in [physical] must be a non-empty folder path".into(),
            )),
        }
    }
    if let Some(v) = list("roots", &mut errs) {
        if v.is_empty() {
            errs.push(diag(
                text,
                t.get("roots").and_then(Item::span),
                Severity::Error,
                CODE_PHYSICAL_VALUE,
                "`roots` in [physical] must not be empty".into(),
            ));
        } else {
            let span = t.get("roots").and_then(Item::span);
            for r in v.iter().filter(|r| root_escapes(r)) {
                errs.push(diag(
                    text,
                    span.clone(),
                    Severity::Error,
                    CODE_PHYSICAL_VALUE,
                    format!("root `{r}` in [physical] resolves outside the project directory"),
                ));
            }
            cfg.roots = v;
        }
    }
    if let Some(v) = list("include", &mut errs) {
        cfg.include = v;
    }
    if let Some(v) = list("exclude", &mut errs) {
        cfg.exclude = v;
    }
    if let Some(v) = list("extend-exclude", &mut errs) {
        cfg.extend_exclude = v;
    }
    if let Some(v) = list("files", &mut errs) {
        cfg.files = v;
    }
    for (key, slot) in [
        ("gitignore", &mut cfg.gitignore),
        ("single-owner", &mut cfg.single_owner),
    ] {
        if let Some(item) = t.get(key) {
            match item.as_bool() {
                Some(b) => *slot = b,
                None => errs.push(diag(
                    text,
                    item.span(),
                    Severity::Error,
                    CODE_PHYSICAL_VALUE,
                    format!("`{key}` in [physical] must be true or false"),
                )),
            }
        }
    }
    if let Some(v) = list("infrastructure", &mut errs) {
        cfg.infrastructure = v;
    }
    if let Some(item) = t.get("depth") {
        match item.as_str() {
            Some("module") => cfg.depth = Depth::Module,
            Some("public") => cfg.depth = Depth::Public,
            Some("all") => cfg.depth = Depth::All,
            _ => errs.push(diag(
                text,
                item.span(),
                Severity::Error,
                CODE_PHYSICAL_VALUE,
                "`depth` in [physical] must be \"module\", \"public\" or \"all\"".into(),
            )),
        }
    }
    if let Some(item) = t.get("call-edge-limit") {
        match item.as_integer().and_then(|n| u32::try_from(n).ok()) {
            Some(n) => cfg.call_edge_limit = n,
            None => errs.push(diag(
                text,
                item.span(),
                Severity::Error,
                CODE_PHYSICAL_VALUE,
                "`call-edge-limit` in [physical] must be a non-negative integer".into(),
            )),
        }
    }
    if let Some(item) = t.get("untraced") {
        match item.as_str() {
            Some("warning") => cfg.untraced_error = false,
            Some("error") => cfg.untraced_error = true,
            _ => errs.push(diag(
                text,
                item.span(),
                Severity::Error,
                CODE_PHYSICAL_VALUE,
                "`untraced` in [physical] must be \"warning\" or \"error\"".into(),
            )),
        }
    }
    if let Some(item) = t.get("architecture-check") {
        match item.as_bool() {
            Some(b) => cfg.architecture_check = b,
            None => errs.push(diag(
                text,
                item.span(),
                Severity::Error,
                CODE_PHYSICAL_VALUE,
                "`architecture-check` in [physical] must be true or false".into(),
            )),
        }
    }
    let ok = errs.is_empty();
    diagnostics.extend(errs);
    PhysicalParse {
        config: ok.then_some(cfg),
        diagnostics,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const BASE: &str = "[project]\nname = \"p\"\nversion = \"1.0.0\"\n";

    fn parse(extra: &str) -> PhysicalParse {
        parse_physical(&format!("{BASE}{extra}"))
    }
    fn count(p: &PhysicalParse, sev: Severity) -> usize {
        p.diagnostics.iter().filter(|d| d.severity == sev).count()
    }

    #[test]
    fn absent_table_gives_no_config_and_no_diagnostics() {
        let p = parse("");
        assert!(p.config.is_none());
        assert!(p.diagnostics.is_empty());
    }

    #[test]
    fn empty_table_gives_defaults() {
        let p = parse("[physical]\n");
        assert_eq!(p.config, Some(PhysicalConfig::default()));
        assert!(p.diagnostics.is_empty());
        let c = p.config.unwrap();
        assert_eq!(c.depth, Depth::Public);
        assert_eq!(c.roots, vec!["."]);
    }

    #[test]
    fn parses_all_keys() {
        let p = parse(
            "[physical]\nlanguages = [\"python\", \"rust\"]\nroots = [\"src\"]\ninclude = [\"src/**\"]\nexclude = [\"**/test/**\"]\ninfrastructure = [\"**/util/**\"]\ndepth = \"all\"\ncall-edge-limit = 5\nuntraced = \"error\"\narchitecture-check = true\n",
        );
        assert!(p.diagnostics.is_empty(), "{:?}", p.diagnostics);
        let c = p.config.unwrap();
        assert_eq!(c.languages, vec!["python", "rust"]);
        assert_eq!(c.roots, vec!["src"]);
        assert_eq!(c.include, vec!["src/**"]);
        assert_eq!(c.exclude, vec!["**/test/**"]);
        assert_eq!(c.infrastructure, vec!["**/util/**"]);
        assert_eq!(c.depth, Depth::All);
        assert_eq!(c.call_edge_limit, 5);
        assert!(c.untraced_error);
        assert!(c.architecture_check);
    }

    #[test]
    fn default_exclude_covers_rust_and_typescript_tests() {
        use crate::glob::any_match;
        let ex = PhysicalConfig::default().exclude;
        for p in [
            "src/tests.rs",
            "src/a/tests_extra.rs",
            "crates/x/tests/it.rs",
            "src/a.test.ts",
            "web/b.spec.ts",
            "test/c.ts",
            "node_modules/x/y.ts",
        ] {
            assert!(any_match(&ex, p), "{p}");
        }
        for p in ["src/lib.rs", "src/testing.rs", "src/a.ts", "src/contest.rs"] {
            assert!(!any_match(&ex, p), "{p}");
        }
    }

    #[test]
    fn source_key_is_parsed_and_validated() {
        let c = parse("[physical]\nsource = \"..\"\nroots = [\"src\"]\n")
            .config
            .unwrap();
        assert_eq!(c.source.as_deref(), Some(".."));
        assert_eq!(parse("[physical]\n").config.unwrap().source, None);
        for bad in ["source = 3", "source = \"\""] {
            assert!(
                parse(&format!("[physical]\n{bad}\n")).config.is_none(),
                "{bad}"
            );
        }
        // roots stay inside the source folder: `..` as a root is still refused.
        assert!(parse("[physical]\nsource = \"..\"\nroots = [\"../x\"]\n")
            .config
            .is_none());
    }

    #[test]
    fn unknown_key_warns_with_manifest_code() {
        let p = parse("[physical]\nbogus = 1\n");
        assert!(p.config.is_some());
        assert_eq!(count(&p, Severity::Warning), 1);
        let d = &p.diagnostics[0];
        assert_eq!(d.code, CODE_UNKNOWN_KEY);
        assert_eq!(d.start.line, 4);
    }

    #[test]
    fn physical_is_not_an_unknown_top_level_key() {
        let p = parse("[physical]\ndepth = \"module\"\n");
        assert!(p.diagnostics.is_empty());
    }

    #[test]
    fn bad_values_are_errors() {
        for extra in [
            "[physical]\ndepth = \"deep\"\n",
            "[physical]\ndepth = 3\n",
            "[physical]\nlanguages = [\"cobol\"]\n",
            "[physical]\nlanguages = \"python\"\n",
            "[physical]\nroots = []\n",
            "[physical]\nroots = [\"../x\"]\n",
            "[physical]\nroots = [\"src\", \"/etc\"]\n",
            "[physical]\nroots = [\"a/../../b\"]\n",
            "[physical]\ninclude = [1]\n",
            "[physical]\ncall-edge-limit = -1\n",
            "[physical]\ncall-edge-limit = \"x\"\n",
            "[physical]\nuntraced = \"fatal\"\n",
            "[physical]\narchitecture-check = \"yes\"\n",
        ] {
            let p = parse(extra);
            assert!(p.config.is_none(), "{extra}");
            assert!(
                p.diagnostics
                    .iter()
                    .any(|d| d.severity == Severity::Error && d.code == CODE_PHYSICAL_VALUE),
                "{extra}"
            );
        }
    }

    #[test]
    fn non_table_physical_is_an_error() {
        let p = parse_physical(&format!("physical = 1\n{BASE}"));
        assert!(p.config.is_none());
        assert_eq!(count(&p, Severity::Error), 1);
    }

    #[test]
    fn invalid_toml_gives_manifest_error_only() {
        let p = parse_physical("[physical\n");
        assert!(p.config.is_none());
        assert_eq!(p.diagnostics[0].code, "manifest-parse");
    }
}
