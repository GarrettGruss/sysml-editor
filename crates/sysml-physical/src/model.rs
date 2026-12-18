//! The physical model: built from extracted facts, rendered as SysML text (D174, D175).
//! Output is deterministic: files, symbols and edges are sorted.

use crate::config::{Depth, PhysicalConfig};
use crate::extract::{extractor_for, resolve_imports, FileFacts};
use crate::glob::any_match;
use std::collections::{BTreeMap, BTreeSet};
use std::path::Path;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum PKind {
    Package,
    Part,
    Action,
    Dependency,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct CodeRef {
    pub path: String,
    pub symbol: String,
    pub language: String,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum EdgeKind {
    Import,
    /// Best effort, from syntax alone (misses dynamic dispatch).
    Call,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct PElement {
    pub kind: PKind,
    /// Name as written in SysML (already quoted when needed).
    pub name: String,
    pub owner: Option<usize>,
    pub code_ref: Option<CodeRef>,
    /// Source hash used for rename and move matching (D177).
    pub hash: String,
    pub infrastructure: bool,
    /// For dependencies: (from, to, kind).
    pub edge: Option<(usize, usize, EdgeKind)>,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct PhysicalModel {
    pub package: String,
    /// Element 0 is the package; owners always precede their members.
    pub elements: Vec<PElement>,
}

const KEYWORDS: &[&str] = &[
    "about",
    "abstract",
    "accept",
    "action",
    "actor",
    "after",
    "alias",
    "all",
    "allocate",
    "allocation",
    "analysis",
    "and",
    "as",
    "assert",
    "assign",
    "assume",
    "at",
    "attribute",
    "bind",
    "binding",
    "by",
    "calc",
    "case",
    "comment",
    "concern",
    "connect",
    "connection",
    "constraint",
    "decide",
    "def",
    "default",
    "defined",
    "dependency",
    "derived",
    "do",
    "doc",
    "else",
    "end",
    "entry",
    "enum",
    "event",
    "exhibit",
    "exit",
    "expose",
    "false",
    "feature",
    "filter",
    "first",
    "flow",
    "for",
    "fork",
    "frame",
    "from",
    "hastype",
    "if",
    "implies",
    "import",
    "in",
    "include",
    "individual",
    "inout",
    "interface",
    "istype",
    "item",
    "join",
    "language",
    "member",
    "merge",
    "message",
    "meta",
    "metadata",
    "nonunique",
    "not",
    "null",
    "objective",
    "occurrence",
    "of",
    "or",
    "ordered",
    "out",
    "package",
    "part",
    "perform",
    "port",
    "private",
    "protected",
    "public",
    "readonly",
    "redefines",
    "ref",
    "references",
    "render",
    "rendering",
    "rep",
    "require",
    "requirement",
    "return",
    "satisfy",
    "send",
    "snapshot",
    "specializes",
    "stakeholder",
    "standard",
    "state",
    "subject",
    "subsets",
    "succession",
    "terminate",
    "then",
    "timeslice",
    "to",
    "transition",
    "true",
    "type",
    "until",
    "use",
    "variant",
    "variation",
    "verification",
    "verify",
    "via",
    "view",
    "viewpoint",
    "when",
    "while",
    "xor",
];

/// A SysML name for `raw`: non-identifier characters become `_`; keywords are quoted.
pub fn sysml_name(raw: &str) -> String {
    let mut s: String = raw
        .chars()
        .map(|c| {
            if c.is_ascii_alphanumeric() || c == '_' {
                c
            } else {
                '_'
            }
        })
        .collect();
    if s.is_empty() || s.starts_with(|c: char| c.is_ascii_digit()) {
        s.insert(0, '_');
    }
    if KEYWORDS.contains(&s.as_str()) {
        format!("'{s}'")
    } else {
        s
    }
}

fn unique(used: &mut BTreeSet<String>, base: String) -> String {
    let mut n = base.clone();
    let mut i = 2;
    while !used.insert(n.clone()) {
        n = format!("{base}_{i}");
        i += 1;
    }
    n
}

fn q(s: &str) -> String {
    s.replace('\\', "\\\\").replace('"', "\\\"")
}

impl PhysicalModel {
    /// Qualified name (`Pkg::part::action`) of element `i`.
    pub fn qualified(&self, i: usize) -> String {
        let mut parts = vec![self.elements[i].name.clone()];
        let mut cur = self.elements[i].owner;
        while let Some(o) = cur {
            parts.push(self.elements[o].name.clone());
            cur = self.elements[o].owner;
        }
        parts.reverse();
        parts.join("::")
    }

    /// Build the model from extracted files (any order).
    pub fn build(package: &str, cfg: &PhysicalConfig, mut files: Vec<FileFacts>) -> PhysicalModel {
        files.sort_by(|a, b| a.path.cmp(&b.path));
        let imports = resolve_imports(&files);
        let mut els = vec![PElement {
            kind: PKind::Package,
            name: sysml_name(package),
            owner: None,
            code_ref: None,
            hash: String::new(),
            infrastructure: false,
            edge: None,
        }];
        let mut used = BTreeSet::new();
        let mut part_of: Vec<usize> = Vec::new();
        // (file, symbol name) -> action element
        let mut actions: BTreeMap<(usize, String), usize> = BTreeMap::new();
        for (fi, f) in files.iter().enumerate() {
            let infra = any_match(&cfg.infrastructure, &f.path);
            let pi = els.len();
            els.push(PElement {
                kind: PKind::Part,
                name: unique(&mut used, sysml_name(&f.module)),
                owner: Some(0),
                code_ref: Some(CodeRef {
                    path: f.path.clone(),
                    symbol: f.module.clone(),
                    language: f.language.to_string(),
                }),
                hash: f.hash.clone(),
                infrastructure: infra,
                edge: None,
            });
            part_of.push(pi);
            let mut inner = BTreeSet::new();
            let mut syms: Vec<_> = f
                .symbols
                .iter()
                .filter(|s| match cfg.depth {
                    Depth::Module => false,
                    Depth::Public => s.public && s.top_level,
                    Depth::All => true,
                })
                .collect();
            syms.sort_by(|a, b| a.qualified.cmp(&b.qualified));
            for s in syms {
                let ai = els.len();
                els.push(PElement {
                    kind: PKind::Action,
                    name: unique(&mut inner, sysml_name(&s.name)),
                    owner: Some(pi),
                    code_ref: Some(CodeRef {
                        path: f.path.clone(),
                        symbol: s.qualified.clone(),
                        language: f.language.to_string(),
                    }),
                    hash: s.hash.clone(),
                    infrastructure: infra,
                    edge: None,
                });
                actions.entry((fi, s.name.clone())).or_insert(ai);
            }
        }
        let mut deps: Vec<(String, usize, usize, EdgeKind)> = Vec::new();
        for (fi, imp) in imports.iter().enumerate() {
            for &t in imp {
                deps.push((
                    format!(
                        "import_{}_to_{}",
                        els[part_of[fi]].name, els[part_of[t]].name
                    ),
                    part_of[fi],
                    part_of[t],
                    EdgeKind::Import,
                ));
            }
        }
        if cfg.depth != Depth::Module {
            for (fi, f) in files.iter().enumerate() {
                for s in &f.symbols {
                    let Some(&from) = actions.get(&(fi, s.name.clone())) else {
                        continue;
                    };
                    let mut targets: Vec<usize> = Vec::new();
                    for call in &s.calls {
                        let scope = std::iter::once(fi).chain(imports[fi].iter().copied());
                        for sf in scope {
                            let c = actions.get(&(sf, call.clone()));
                            if let Some(&t) = c {
                                if t != from && !targets.contains(&t) {
                                    targets.push(t);
                                }
                                break;
                            }
                        }
                    }
                    targets.sort_by_key(|t| {
                        (
                            els[els[*t].owner.unwrap()].name.clone(),
                            els[*t].name.clone(),
                        )
                    });
                    targets.truncate(cfg.call_edge_limit as usize);
                    for t in targets {
                        deps.push((
                            format!(
                                "call_{}_{}_to_{}_{}",
                                els[els[from].owner.unwrap()].name,
                                els[from].name,
                                els[els[t].owner.unwrap()].name,
                                els[t].name
                            ),
                            from,
                            t,
                            EdgeKind::Call,
                        ));
                    }
                }
            }
        }
        deps.sort_by(|a, b| (a.3 as u8, &a.0).cmp(&(b.3 as u8, &b.0)));
        let mut dused = BTreeSet::new();
        for (name, from, to, kind) in deps {
            els.push(PElement {
                kind: PKind::Dependency,
                name: unique(&mut dused, name),
                owner: Some(0),
                code_ref: None,
                hash: String::new(),
                infrastructure: false,
                edge: Some((from, to, kind)),
            });
        }
        PhysicalModel {
            package: package.to_string(),
            elements: els,
        }
    }

    /// Render the model as SysML text.
    pub fn render(&self) -> String {
        let mut o = String::new();
        o.push_str("// Generated by `sysml physical extract`. Do not edit; regenerate instead.\n");
        o.push_str(&format!(
            "package {} {{\n    private import Physical::*;\n",
            self.elements[0].name
        ));
        let meta = |e: &PElement, ind: &str, o: &mut String| {
            o.push_str(&format!("{ind}// hash: {}\n", e.hash));
            if let Some(c) = &e.code_ref {
                o.push_str(&format!(
                    "{ind}@CodeRef {{ path = \"{}\"; symbol = \"{}\"; 'language' = \"{}\"; }}\n",
                    q(&c.path),
                    q(&c.symbol),
                    q(&c.language)
                ));
            }
            if e.infrastructure {
                o.push_str(&format!("{ind}@Infrastructure;\n"));
            }
        };
        for (i, e) in self.elements.iter().enumerate() {
            if e.kind != PKind::Part {
                continue;
            }
            o.push_str(&format!("    part {} {{\n", e.name));
            meta(e, "        ", &mut o);
            for (j, a) in self.elements.iter().enumerate() {
                if a.kind == PKind::Action && a.owner == Some(i) {
                    let _ = j;
                    o.push_str(&format!("        action {} {{\n", a.name));
                    meta(a, "            ", &mut o);
                    o.push_str("        }\n");
                }
            }
            o.push_str("    }\n");
        }
        for e in &self.elements {
            if let Some((f, t, k)) = e.edge {
                let note = match k {
                    EdgeKind::Import => "import edge",
                    EdgeKind::Call => {
                        "best-effort call edge (syntax only, may miss dynamic dispatch)"
                    }
                };
                o.push_str(&format!(
                    "    /* {note} */\n    dependency {} from {} to {};\n",
                    e.name,
                    self.qualified(f)
                        .split_once("::")
                        .map(|x| x.1)
                        .unwrap_or(""),
                    self.qualified(t)
                        .split_once("::")
                        .map(|x| x.1)
                        .unwrap_or(""),
                ));
            }
        }
        o.push_str("}\n");
        o
    }
}

/// Walk the configured roots and extract every matching source file.
/// `languages` overrides the config when non-empty.
pub fn extract_files(
    root: &Path,
    cfg: &PhysicalConfig,
    languages: &[String],
) -> Result<Vec<FileFacts>, String> {
    let langs: Vec<String> = if languages.is_empty() {
        cfg.languages.clone()
    } else {
        languages.to_vec()
    };
    if langs.is_empty() {
        return Err("no language given: pass --lang or set `languages` in [physical]".into());
    }
    let mut exts = Vec::new();
    for l in &langs {
        let e = extractor_for(l).ok_or_else(|| format!("unsupported language `{l}`"))?;
        exts.push(e);
    }
    let rel = |p: &Path| -> String {
        p.strip_prefix(root)
            .unwrap_or(p)
            .components()
            .map(|c| c.as_os_str().to_string_lossy().into_owned())
            .collect::<Vec<_>>()
            .join("/")
    };
    let mut seen = BTreeSet::new();
    let mut out = Vec::new();
    for r in &cfg.roots {
        let base = root.join(r);
        let walker = walkdir::WalkDir::new(&base)
            .sort_by_file_name()
            .into_iter()
            .filter_entry(|e| {
                if e.depth() == 0 || !e.file_type().is_dir() {
                    return true;
                }
                !any_match(&cfg.exclude, &format!("{}/_", rel(e.path())))
            });
        for ent in walker {
            let ent = ent.map_err(|e| e.to_string())?;
            if !ent.file_type().is_file() {
                continue;
            }
            let path = rel(ent.path());
            let ext = ent
                .path()
                .extension()
                .and_then(|e| e.to_str())
                .unwrap_or("");
            let Some(x) = exts.iter().find(|x| x.extensions().contains(&ext)) else {
                continue;
            };
            if !any_match(&cfg.include, &path) || any_match(&cfg.exclude, &path) {
                continue;
            }
            if !seen.insert(path.clone()) {
                continue;
            }
            let src = std::fs::read_to_string(ent.path()).map_err(|e| format!("{path}: {e}"))?;
            out.push(x.extract(&path, &src).map_err(|e| format!("{path}: {e}"))?);
        }
    }
    Ok(out)
}

/// Extract the physical model of the source tree under `root`.
pub fn extract(
    root: &Path,
    cfg: &PhysicalConfig,
    languages: &[String],
    package: &str,
) -> Result<PhysicalModel, String> {
    Ok(PhysicalModel::build(
        package,
        cfg,
        extract_files(root, cfg, languages)?,
    ))
}
