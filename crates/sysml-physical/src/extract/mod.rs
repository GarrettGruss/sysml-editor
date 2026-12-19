//! Source extraction: one [`Extractor`] per language, behind tree-sitter (D181).

mod python;
mod rust;
mod typescript;

use std::collections::BTreeMap;

pub use python::PythonExtractor;
pub use rust::{discover_crates, RustExtractor};
pub use typescript::TypeScriptExtractor;

/// A named code symbol found in a file.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Symbol {
    pub name: String,
    /// Language-qualified name, used as `@CodeRef.symbol`.
    pub qualified: String,
    pub public: bool,
    /// Declared at module level (not a method or nested item).
    pub top_level: bool,
    /// Hash of the symbol text with its own name removed (rename matching, D177).
    pub hash: String,
    /// Simple names of called functions, in source order, unique.
    pub calls: Vec<String>,
}

/// What an extractor learned about one source file.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct FileFacts {
    pub path: String,
    pub language: &'static str,
    /// Module symbol, used as `@CodeRef.symbol` of the module part.
    pub module: String,
    /// Key other files use to import this one.
    pub key: String,
    /// Each import is a list of candidate module keys, most specific first.
    pub imports: Vec<Vec<String>>,
    pub symbols: Vec<Symbol>,
    pub hash: String,
}

pub trait Extractor {
    fn language(&self) -> &'static str;
    fn extensions(&self) -> &'static [&'static str];
    fn extract(&self, path: &str, source: &str) -> Result<FileFacts, String>;
    /// Python keys match by dotted suffix because source roots are not known.
    fn suffix_match(&self) -> bool {
        false
    }
}

/// Languages that share one extractor and one import namespace (JavaScript uses the TypeScript
/// grammar, so a `.ts` file can import a `.js` one).
pub(crate) fn family(language: &str) -> &str {
    if language == "javascript" {
        "typescript"
    } else {
        language
    }
}

pub fn extractor_for(language: &str) -> Option<Box<dyn Extractor>> {
    match language {
        "python" => Some(Box::new(PythonExtractor)),
        "typescript" => Some(Box::new(TypeScriptExtractor)),
        "rust" => Some(Box::new(RustExtractor::default())),
        _ => None,
    }
}

/// FNV-1a 64 as 16 hex digits.
pub(crate) fn fnv_hex(text: &str) -> String {
    let mut h: u64 = 0xcbf2_9ce4_8422_2325;
    for b in text.bytes() {
        h ^= b as u64;
        h = h.wrapping_mul(0x0000_0100_0000_01b3);
    }
    format!("{h:016x}")
}

pub(crate) fn norm_ws(s: &str) -> String {
    s.split_whitespace().collect::<Vec<_>>().join(" ")
}

/// Source shorter than this (ignoring whitespace and comments) is too trivial for hash-based
/// move and rename matching (D177): an empty `__init__.py` must not inherit another's ID.
const MIN_HASH_CHARS: usize = 12;

/// Count of non-whitespace characters outside comments. `hash_comment` selects `#` comments,
/// otherwise `//` and `/* */`.
fn meaningful_chars(src: &str, hash_comment: bool) -> usize {
    let b = src.as_bytes();
    let (mut i, mut n) = (0, 0);
    while i < b.len() {
        let line_comment = if hash_comment {
            b[i] == b'#'
        } else {
            b[i] == b'/' && b.get(i + 1) == Some(&b'/')
        };
        if line_comment {
            while i < b.len() && b[i] != b'\n' {
                i += 1;
            }
        } else if !hash_comment && b[i] == b'/' && b.get(i + 1) == Some(&b'*') {
            i += 2;
            while i < b.len() && !(b[i] == b'*' && b.get(i + 1) == Some(&b'/')) {
                i += 1;
            }
            i += 2;
        } else {
            if !b[i].is_ascii_whitespace() {
                n += 1;
            }
            i += 1;
        }
    }
    n
}

/// Hash of a whole file; empty (never matched by hash) when the file is trivial.
pub(crate) fn file_hash(source: &str, hash_comment: bool) -> String {
    if meaningful_chars(source, hash_comment) < MIN_HASH_CHARS {
        return String::new();
    }
    fnv_hex(&norm_ws(source))
}

pub(crate) fn symbol_hash(text: &str, name: &str) -> String {
    let body = text.replacen(name, "", 1);
    if body.chars().filter(|c| !c.is_whitespace()).count() < MIN_HASH_CHARS {
        return String::new();
    }
    fnv_hex(&norm_ws(&body))
}

pub(crate) fn text<'a>(n: tree_sitter::Node, src: &'a str) -> &'a str {
    &src[n.byte_range()]
}

/// Collect the simple names of call targets below `node`. Iterative, so deeply nested source
/// cannot overflow the stack.
pub(crate) fn collect_calls(
    node: tree_sitter::Node,
    src: &str,
    call_kind: &str,
    out: &mut Vec<String>,
) {
    let mut cur = node.walk();
    loop {
        let n = cur.node();
        if n.kind() == call_kind {
            if let Some(f) = n.child_by_field_name("function") {
                if let Some(name) = callee_name(f, src) {
                    if !out.contains(&name) {
                        out.push(name);
                    }
                }
            }
        }
        if cur.goto_first_child() {
            continue;
        }
        loop {
            if cur.node() == node {
                return;
            }
            if cur.goto_next_sibling() {
                break;
            }
            if !cur.goto_parent() {
                return;
            }
        }
    }
}

fn callee_name(n: tree_sitter::Node, src: &str) -> Option<String> {
    match n.kind() {
        "identifier" | "property_identifier" | "field_identifier" => Some(text(n, src).into()),
        "attribute" => callee_name(n.child_by_field_name("attribute")?, src),
        "member_expression" => callee_name(n.child_by_field_name("property")?, src),
        "field_expression" => callee_name(n.child_by_field_name("field")?, src),
        "scoped_identifier" => callee_name(n.child_by_field_name("name")?, src),
        "generic_function" => callee_name(n.child_by_field_name("function")?, src),
        _ => None,
    }
}

pub(crate) fn parse_with(
    lang: tree_sitter::Language,
    src: &str,
) -> Result<tree_sitter::Tree, String> {
    let mut p = tree_sitter::Parser::new();
    p.set_language(&lang).map_err(|e| e.to_string())?;
    p.parse(src, None).ok_or_else(|| "parse failed".to_string())
}

/// Resolve each file's imports to other files of the same language. Returns, per file index,
/// the sorted unique indexes it imports (never itself).
pub fn resolve_imports(files: &[FileFacts]) -> Vec<Vec<usize>> {
    let mut by_lang: BTreeMap<&str, BTreeMap<&str, usize>> = BTreeMap::new();
    for (i, f) in files.iter().enumerate() {
        by_lang
            .entry(family(f.language))
            .or_default()
            .insert(&f.key, i);
    }
    files
        .iter()
        .enumerate()
        .map(|(i, f)| {
            let keys = &by_lang[family(f.language)];
            let suffix = extractor_for(family(f.language)).is_some_and(|e| e.suffix_match());
            let mut out: Vec<usize> = Vec::new();
            for cands in &f.imports {
                let hit = cands.iter().find_map(|c| {
                    if let Some(&j) = keys.get(c.as_str()) {
                        return Some(j);
                    }
                    if suffix {
                        let tail = format!(".{c}");
                        let mut m: Vec<(&str, usize)> = keys
                            .iter()
                            .filter(|(k, _)| k.ends_with(&tail))
                            .map(|(k, &j)| (*k, j))
                            .collect();
                        m.sort();
                        return m.first().map(|x| x.1);
                    }
                    None
                });
                if let Some(j) = hit {
                    if j != i && !out.contains(&j) {
                        out.push(j);
                    }
                }
            }
            out.sort_by(|a, b| files[*a].path.cmp(&files[*b].path));
            out
        })
        .collect()
}
