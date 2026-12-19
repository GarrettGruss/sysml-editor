use super::*;
use tree_sitter::Node;

pub struct TypeScriptExtractor;

fn module_symbol(path: &str) -> String {
    let p = ["tsx", "mts", "cts", "ts", "mjs", "cjs", "js"]
        .iter()
        .find_map(|e| path.strip_suffix(&format!(".{e}")))
        .unwrap_or(path);
    p.strip_suffix("/index").unwrap_or(p).to_string()
}

fn join_rel(dir: &str, rel: &str) -> String {
    let mut parts: Vec<&str> = dir.split('/').filter(|s| !s.is_empty()).collect();
    for seg in rel.split('/') {
        match seg {
            "." | "" => {}
            ".." => {
                parts.pop();
            }
            s => parts.push(s),
        }
    }
    parts.join("/")
}

impl Extractor for TypeScriptExtractor {
    fn language(&self) -> &'static str {
        "typescript"
    }
    fn extensions(&self) -> &'static [&'static str] {
        &["ts", "tsx", "mts", "cts", "js", "mjs", "cjs"]
    }

    fn extract(&self, path: &str, source: &str) -> Result<FileFacts, String> {
        let lang = if path.ends_with(".tsx") {
            tree_sitter_typescript::LANGUAGE_TSX
        } else {
            tree_sitter_typescript::LANGUAGE_TYPESCRIPT
        };
        let tree = parse_with(lang.into(), source)?;
        let module = module_symbol(path);
        let dir = path.rsplit_once('/').map(|x| x.0).unwrap_or("");
        let mut f = FileFacts {
            path: path.to_string(),
            language: if matches!(path.rsplit('.').next(), Some("js" | "mjs" | "cjs")) {
                "javascript"
            } else {
                "typescript"
            },
            module: module.clone(),
            key: module.clone(),
            imports: Vec::new(),
            symbols: Vec::new(),
            hash: file_hash(source, false),
        };
        let root = tree.root_node();
        let mut c = root.walk();
        for n in root.children(&mut c) {
            let (inner, public) = if n.kind() == "export_statement" {
                if let Some(s) = n.child_by_field_name("source") {
                    add_import(s, source, dir, &mut f);
                }
                match n.child_by_field_name("declaration") {
                    Some(d) => (d, true),
                    None => continue,
                }
            } else {
                (n, false)
            };
            match inner.kind() {
                "import_statement" => {
                    if let Some(s) = inner.child_by_field_name("source") {
                        add_import(s, source, dir, &mut f);
                    }
                }
                "function_declaration" | "generator_function_declaration" => {
                    add_fn(inner, inner, source, &module, None, public, &mut f)
                }
                "lexical_declaration" | "variable_declaration" => {
                    let mut c2 = inner.walk();
                    for d in inner.children(&mut c2) {
                        if d.kind() != "variable_declarator" {
                            continue;
                        }
                        if let Some(v) = d.child_by_field_name("value") {
                            if matches!(v.kind(), "arrow_function" | "function_expression") {
                                add_fn(d, d, source, &module, None, public, &mut f);
                            }
                        }
                    }
                }
                "class_declaration" | "abstract_class_declaration" => {
                    let Some(nm) = inner.child_by_field_name("name") else {
                        continue;
                    };
                    let cname = text(nm, source).to_string();
                    if let Some(body) = inner.child_by_field_name("body") {
                        let mut c2 = body.walk();
                        for m in body.children(&mut c2) {
                            if m.kind() == "method_definition" {
                                add_fn(m, m, source, &module, Some(&cname), public, &mut f);
                            }
                        }
                    }
                }
                _ => {}
            }
        }
        Ok(f)
    }
}

fn add_import(s: Node, src: &str, dir: &str, f: &mut FileFacts) {
    let raw = text(s, src).trim_matches(|c| c == '"' || c == '\'' || c == '`');
    if !raw.starts_with('.') {
        return;
    }
    let p = join_rel(dir, raw);
    let p = ["tsx", "mts", "cts", "ts", "mjs", "cjs", "js"]
        .iter()
        .find_map(|e| p.strip_suffix(&format!(".{e}")).map(String::from))
        .unwrap_or(p);
    let p = p.strip_suffix("/index").map(String::from).unwrap_or(p);
    f.imports.push(vec![p]);
}

fn add_fn(
    def: Node,
    body: Node,
    src: &str,
    module: &str,
    class: Option<&str>,
    public: bool,
    f: &mut FileFacts,
) {
    let Some(nm) = def.child_by_field_name("name") else {
        return;
    };
    let name = text(nm, src).to_string();
    let full = match class {
        Some(c) => format!("{c}.{name}"),
        None => name.clone(),
    };
    let mut calls = Vec::new();
    collect_calls(body, src, "call_expression", &mut calls);
    f.symbols.push(Symbol {
        qualified: format!("{module}#{full}"),
        name: full,
        public,
        top_level: class.is_none(),
        hash: symbol_hash(text(def, src), &name),
        calls,
    });
}
