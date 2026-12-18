use super::*;
use tree_sitter::Node;

pub struct PythonExtractor;

fn module_symbol(path: &str) -> String {
    let p = path
        .strip_suffix(".pyi")
        .or_else(|| path.strip_suffix(".py"))
        .unwrap_or(path);
    let mut parts: Vec<&str> = p.split('/').collect();
    if parts.len() > 1 && parts.last() == Some(&"__init__") {
        parts.pop();
    }
    parts.join(".")
}

fn is_package_file(path: &str) -> bool {
    path.ends_with("/__init__.py") || path == "__init__.py"
}

impl Extractor for PythonExtractor {
    fn language(&self) -> &'static str {
        "python"
    }
    fn extensions(&self) -> &'static [&'static str] {
        &["py"]
    }
    fn suffix_match(&self) -> bool {
        true
    }

    fn extract(&self, path: &str, source: &str) -> Result<FileFacts, String> {
        let tree = parse_with(tree_sitter_python::LANGUAGE.into(), source)?;
        let module = module_symbol(path);
        let package: Vec<&str> = {
            let mut p: Vec<&str> = module.split('.').collect();
            if !is_package_file(path) {
                p.pop();
            }
            p
        };
        let mut f = FileFacts {
            path: path.to_string(),
            language: "python",
            module: module.clone(),
            key: module.clone(),
            imports: Vec::new(),
            symbols: Vec::new(),
            hash: fnv_hex(&norm_ws(source)),
        };
        let root = tree.root_node();
        let mut c = root.walk();
        for n in root.children(&mut c) {
            visit(n, source, &module, &package, None, &mut f);
        }
        Ok(f)
    }
}

fn add_symbol(def: Node, src: &str, module: &str, class: Option<&str>, f: &mut FileFacts) {
    let Some(nm) = def.child_by_field_name("name") else {
        return;
    };
    let name = text(nm, src).to_string();
    let (qualified, simple) = match class {
        Some(c) => (format!("{module}.{c}.{name}"), format!("{c}.{name}")),
        None => (format!("{module}.{name}"), name.clone()),
    };
    let mut calls = Vec::new();
    collect_calls(def, src, "call", &mut calls);
    let _ = simple;
    f.symbols.push(Symbol {
        public: !name.starts_with('_'),
        top_level: class.is_none(),
        hash: symbol_hash(text(def, src), &name),
        name: match class {
            Some(c) => format!("{c}.{name}"),
            None => name,
        },
        qualified,
        calls,
    });
}

fn visit(
    n: Node,
    src: &str,
    module: &str,
    package: &[&str],
    class: Option<&str>,
    f: &mut FileFacts,
) {
    match n.kind() {
        "decorated_definition" => {
            if let Some(d) = n.child_by_field_name("definition") {
                visit(d, src, module, package, class, f);
            }
        }
        "function_definition" => add_symbol(n, src, module, class, f),
        "class_definition" if class.is_none() => {
            let Some(nm) = n.child_by_field_name("name") else {
                return;
            };
            let cname = text(nm, src).to_string();
            if let Some(body) = n.child_by_field_name("body") {
                let mut c = body.walk();
                for ch in body.children(&mut c) {
                    visit(ch, src, module, package, Some(&cname), f);
                }
            }
        }
        "import_statement" if class.is_none() => {
            let mut c = n.walk();
            for nm in n.children_by_field_name("name", &mut c) {
                let raw = match nm.kind() {
                    "aliased_import" => nm
                        .child_by_field_name("name")
                        .map(|x| text(x, src))
                        .unwrap_or(""),
                    _ => text(nm, src),
                };
                let segs: Vec<&str> = raw.split('.').collect();
                let cands = (1..=segs.len())
                    .rev()
                    .map(|k| segs[..k].join("."))
                    .collect();
                f.imports.push(cands);
            }
        }
        "import_from_statement" if class.is_none() => {
            let Some(m) = n.child_by_field_name("module_name") else {
                return;
            };
            let raw = text(m, src);
            let dots = raw.chars().take_while(|c| *c == '.').count();
            let rest = &raw[dots..];
            let mut base: Vec<String> = if dots > 0 {
                let keep = package.len().saturating_sub(dots - 1);
                package[..keep].iter().map(|s| s.to_string()).collect()
            } else {
                Vec::new()
            };
            if !rest.is_empty() {
                base.extend(rest.split('.').map(String::from));
            }
            let base_s = base.join(".");
            let mut c = n.walk();
            let mut names: Vec<String> = Vec::new();
            for nm in n.children_by_field_name("name", &mut c) {
                let r = match nm.kind() {
                    "aliased_import" => nm
                        .child_by_field_name("name")
                        .map(|x| text(x, src))
                        .unwrap_or(""),
                    _ => text(nm, src),
                };
                names.push(r.to_string());
            }
            if names.is_empty() && !base_s.is_empty() {
                f.imports.push(vec![base_s.clone()]);
            }
            for nm in names {
                let mut cands = Vec::new();
                cands.push(if base_s.is_empty() {
                    nm.clone()
                } else {
                    format!("{base_s}.{nm}")
                });
                if !base_s.is_empty() {
                    cands.push(base_s.clone());
                }
                f.imports.push(cands);
            }
        }
        _ => {}
    }
}
