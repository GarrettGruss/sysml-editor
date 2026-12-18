use super::*;
use tree_sitter::Node;

pub struct RustExtractor;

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
            hash: fnv_hex(&norm_ws(source)),
        };
        let root = tree.root_node();
        let mut c = root.walk();
        for n in root.children(&mut c) {
            visit(n, source, &module, &prefix, &logical, None, true, &mut f);
        }
        Ok(f)
    }
}

#[allow(clippy::too_many_arguments)]
fn visit(
    n: Node,
    src: &str,
    module: &str,
    prefix: &str,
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
                    visit(m, src, module, prefix, logical, Some(&tname), false, f);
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
                let mut base: Vec<String> = match first.as_str() {
                    "crate" => Vec::new(),
                    "self" | "super" => logical.to_vec(),
                    _ => continue,
                };
                let mut i = 0;
                while i < segs.len() && matches!(segs[i].as_str(), "crate" | "self" | "super") {
                    if segs[i] == "super" {
                        base.pop();
                    }
                    i += 1;
                }
                let rest = &segs[i..];
                let mut cands = Vec::new();
                for k in (0..=rest.len()).rev() {
                    let mut l = base.clone();
                    l.extend(rest[..k].iter().cloned());
                    cands.push(key_of(prefix, &l));
                }
                f.imports.push(cands);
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
                    visit(m, src, module, prefix, logical, owner, false, f);
                }
            } else {
                let mut l = logical.to_vec();
                l.push(name.to_string());
                f.imports.push(vec![key_of(prefix, &l)]);
            }
        }
        _ => {}
    }
}
