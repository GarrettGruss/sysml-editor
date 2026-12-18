use super::*;
use tree_sitter::Node;

/// Rust extractor; `crates` maps a workspace crate identifier to its
/// directory prefix (the folder holding its `Cargo.toml`).
#[derive(Default)]
pub struct RustExtractor {
    pub crates: std::collections::BTreeMap<String, String>,
}

/// Find workspace crates under `roots` (relative to `root`): the identifier is
/// `[lib] name` or the package name with `-` replaced by `_`.
pub fn discover_crates(
    root: &std::path::Path,
    roots: &[String],
    skip: &dyn Fn(&str) -> bool,
) -> std::collections::BTreeMap<String, String> {
    let mut out = std::collections::BTreeMap::new();
    for r in roots {
        let walker = walkdir::WalkDir::new(root.join(r))
            .sort_by_file_name()
            .into_iter()
            .filter_entry(|e| {
                let n = e.file_name().to_string_lossy();
                !(e.depth() > 0 && e.file_type().is_dir() && (n == "target" || n == ".git"))
            });
        for ent in walker.flatten() {
            if !ent.file_type().is_file() || ent.file_name() != "Cargo.toml" {
                continue;
            }
            let Some(dir) = ent.path().parent() else {
                continue;
            };
            let rel = dir
                .strip_prefix(root)
                .unwrap_or(dir)
                .components()
                .map(|c| c.as_os_str().to_string_lossy().into_owned())
                .collect::<Vec<_>>()
                .join("/");
            if skip(&format!("{rel}/Cargo.toml")) {
                continue;
            }
            let Ok(txt) = std::fs::read_to_string(ent.path()) else {
                continue;
            };
            let Ok(doc) = txt.parse::<toml_edit::DocumentMut>() else {
                continue;
            };
            let lib = doc
                .get("lib")
                .and_then(|l| l.get("name"))
                .and_then(|n| n.as_str());
            let pkg = doc
                .get("package")
                .and_then(|p| p.get("name"))
                .and_then(|n| n.as_str());
            if let Some(name) = lib.map(String::from).or(pkg.map(|n| n.replace('-', "_"))) {
                out.entry(name).or_insert(rel);
            }
        }
    }
    out
}

/// (crate prefix as `a/b`, logical module segments) of a source path.
fn locate(path: &str) -> (String, Vec<String>) {
    let p = path.strip_suffix(".rs").unwrap_or(path);
    let comps: Vec<&str> = p.split('/').collect();
    let (prefix, rest): (&[&str], &[&str]) = match comps.iter().position(|c| *c == "src") {
        Some(i) => (&comps[..i], &comps[i + 1..]),
        None => (&[], &comps[..]),
    };
    let mut logical: Vec<String> = rest.iter().map(|s| s.to_string()).collect();
    let root_file = logical.len() == 1 && (logical[0] == "lib" || logical[0] == "main");
    if logical.last().map(String::as_str) == Some("mod") || root_file {
        logical.pop();
    }
    (prefix.join("/"), logical)
}

fn key_of(prefix: &str, logical: &[String]) -> String {
    format!("{prefix}::{}", logical.join("::"))
}

fn flatten(n: Node, src: &str, prefix: &[String], out: &mut Vec<Vec<String>>) {
    let split = |s: &str| -> Vec<String> {
        s.split("::")
            .map(|x| x.trim().to_string())
            .filter(|x| !x.is_empty())
            .collect()
    };
    match n.kind() {
        "use_as_clause" => {
            if let Some(p) = n.child_by_field_name("path") {
                flatten(p, src, prefix, out);
            }
        }
        "use_wildcard" => {
            let t = text(n, src).trim_end_matches('*').to_string();
            let mut v = prefix.to_vec();
            v.extend(split(&t));
            out.push(v);
        }
        "use_list" => {
            let mut c = n.walk();
            for ch in n.named_children(&mut c) {
                flatten(ch, src, prefix, out);
            }
        }
        "scoped_use_list" => {
            let mut v = prefix.to_vec();
            if let Some(p) = n.child_by_field_name("path") {
                v.extend(split(text(p, src)));
            }
            if let Some(l) = n.child_by_field_name("list") {
                flatten(l, src, &v, out);
            }
        }
        _ => {
            let mut v = prefix.to_vec();
            v.extend(split(text(n, src)));
            out.push(v);
        }
    }
}

impl Extractor for RustExtractor {
    fn language(&self) -> &'static str {
        "rust"
    }
    fn extensions(&self) -> &'static [&'static str] {
        &["rs"]
    }

    fn extract(&self, path: &str, source: &str) -> Result<FileFacts, String> {
        let tree = parse_with(tree_sitter_rust::LANGUAGE.into(), source)?;
        let (prefix, logical) = locate(path);
        let module = {
            let mut m: Vec<String> = if prefix.is_empty() {
                Vec::new()
            } else {
                prefix.split('/').map(String::from).collect()
            };
            m.extend(logical.iter().cloned());
            if m.is_empty() {
                path.to_string()
            } else {
                m.join("::")
            }
        };
        let mut f = FileFacts {
            path: path.to_string(),
            language: "rust",
            module: module.clone(),
            key: key_of(&prefix, &logical),
            imports: Vec::new(),
            symbols: Vec::new(),
            hash: file_hash(source, false),
        };
        let root = tree.root_node();
        let mut paths = Vec::new();
        collect_crate_paths(root, source, &self.crates, &mut paths);
        for segs in paths {
            let Some(first) = segs.first() else { continue };
            let Some(pfx) = self.crates.get(first) else {
                continue;
            };
            let cands = import_cands(pfx, &[], &segs[1..]);
            if !f.imports.contains(&cands) {
                f.imports.push(cands);
            }
        }
        let mut c = root.walk();
        for n in root.children(&mut c) {
            visit(
                n,
                source,
                &module,
                &prefix,
                &self.crates,
                &logical,
                None,
                true,
                &mut f,
            );
        }
        Ok(f)
    }
}

/// Candidate module keys for a path, deepest module first.
fn import_cands(pfx: &str, base: &[String], rest: &[String]) -> Vec<String> {
    (0..=rest.len())
        .rev()
        .map(|k| {
            let mut l = base.to_vec();
            l.extend(rest[..k].iter().cloned());
            key_of(pfx, &l)
        })
        .collect()
}

/// Path expressions and type paths outside `use` whose first segment is a workspace crate.
fn collect_crate_paths(
    n: Node,
    src: &str,
    crates: &std::collections::BTreeMap<String, String>,
    out: &mut Vec<Vec<String>>,
) {
    match n.kind() {
        "use_declaration" => return,
        "mod_item"
            if n.child_by_field_name("name")
                .is_some_and(|x| text(x, src) == "tests") =>
        {
            return
        }
        "scoped_identifier" | "scoped_type_identifier" => {
            let segs: Vec<String> = text(n, src)
                .split("::")
                .map(|x| x.trim().to_string())
                .filter(|x| !x.is_empty())
                .collect();
            if segs.len() > 1 && crates.contains_key(&segs[0]) {
                out.push(segs);
            }
            // Only the outermost path counts; arguments inside it may hold other paths.
            let mut c = n.walk();
            for ch in n.named_children(&mut c) {
                if !matches!(ch.kind(), "scoped_identifier" | "scoped_type_identifier") {
                    collect_crate_paths(ch, src, crates, out);
                }
            }
            return;
        }
        _ => {}
    }
    let mut c = n.walk();
    for ch in n.children(&mut c) {
        collect_crate_paths(ch, src, crates, out);
    }
}

#[allow(clippy::too_many_arguments)]
fn visit(
    n: Node,
    src: &str,
    module: &str,
    prefix: &str,
    crates: &std::collections::BTreeMap<String, String>,
    logical: &[String],
    owner: Option<&str>,
    top: bool,
    f: &mut FileFacts,
) {
    match n.kind() {
        "function_item" => {
            let Some(nm) = n.child_by_field_name("name") else {
                return;
            };
            let name = text(nm, src).to_string();
            let full = match owner {
                Some(o) => format!("{o}::{name}"),
                None => name.clone(),
            };
            let mut calls = Vec::new();
            collect_calls(n, src, "call_expression", &mut calls);
            let mut c = n.walk();
            let public = n
                .children(&mut c)
                .any(|x| x.kind() == "visibility_modifier");
            f.symbols.push(Symbol {
                qualified: format!("{module}::{full}"),
                name: full,
                public,
                top_level: top && owner.is_none(),
                hash: symbol_hash(text(n, src), &name),
                calls,
            });
        }
        "impl_item" => {
            let Some(t) = n.child_by_field_name("type") else {
                return;
            };
            let tname = text(t, src)
                .split('<')
                .next()
                .unwrap_or("")
                .trim()
                .to_string();
            if let Some(body) = n.child_by_field_name("body") {
                let mut c = body.walk();
                for m in body.children(&mut c) {
                    visit(
                        m,
                        src,
                        module,
                        prefix,
                        crates,
                        logical,
                        Some(&tname),
                        false,
                        f,
                    );
                }
            }
        }
        "use_declaration" => {
            let Some(arg) = n.child_by_field_name("argument") else {
                return;
            };
            let mut paths = Vec::new();
            flatten(arg, src, &[], &mut paths);
            for segs in paths {
                let Some(first) = segs.first() else { continue };
                let mut pfx = prefix;
                let mut base: Vec<String> = match first.as_str() {
                    "crate" => Vec::new(),
                    "self" | "super" => logical.to_vec(),
                    other => match crates.get(other) {
                        Some(p) => {
                            pfx = p.as_str();
                            Vec::new()
                        }
                        None => continue,
                    },
                };
                let ext =
                    pfx != prefix || (first != "crate" && first != "self" && first != "super");
                let mut i = 0;
                if ext {
                    i = 1;
                }
                while !ext
                    && i < segs.len()
                    && matches!(segs[i].as_str(), "crate" | "self" | "super")
                {
                    if segs[i] == "super" {
                        base.pop();
                    }
                    i += 1;
                }
                let rest = &segs[i..];
                let cands = import_cands(pfx, &base, rest);
                if !f.imports.contains(&cands) {
                    f.imports.push(cands);
                }
            }
        }
        "mod_item" => {
            let Some(nm) = n.child_by_field_name("name") else {
                return;
            };
            let name = text(nm, src);
            if let Some(body) = n.child_by_field_name("body") {
                if name == "tests" {
                    return;
                }
                let mut c = body.walk();
                for m in body.children(&mut c) {
                    visit(m, src, module, prefix, crates, logical, owner, false, f);
                }
            }
        }
        _ => {}
    }
}
