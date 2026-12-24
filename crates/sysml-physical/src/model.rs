//! The physical model: built from extracted facts, rendered as SysML text (D174, D175).
//! Output is deterministic: files, symbols and edges are sorted.

use crate::config::{Depth, PhysicalConfig};
use crate::extract::{extractor_for, resolve_imports, FileFacts};
use crate::glob::any_match;
use std::collections::{BTreeMap, BTreeSet};
use std::path::Path;
use sysml_core::model::names::quote_name;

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

/// Sanitize `raw` to identifier characters (non-identifier characters become `_`).
fn sanitize(raw: &str) -> String {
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
    s
}

/// A SysML name for `raw`: non-identifier characters become `_`; reserved words are quoted.
pub fn sysml_name(raw: &str) -> String {
    quote_name(&sanitize(raw))
}

/// The bare form of a name made by [`sysml_name`] (quotes removed; lossless after sanitizing).
fn bare(name: &str) -> &str {
    name.trim_matches('\'')
}

/// A name unique within `used`, compared and suffixed in bare form, quoted when reserved.
fn unique(used: &mut BTreeSet<String>, base: String) -> String {
    let base = bare(&base).to_string();
    let mut n = base.clone();
    let mut i = 2;
    while !used.insert(n.clone()) {
        n = format!("{base}_{i}");
        i += 1;
    }
    quote_name(&n)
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
                        bare(&els[part_of[fi]].name),
                        bare(&els[part_of[t]].name)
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
                                bare(&els[els[from].owner.unwrap()].name),
                                bare(&els[from].name),
                                bare(&els[els[t].owner.unwrap()].name),
                                bare(&els[t].name)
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
        return Err("no language given: set `languages` and `roots` in [physical] of sysml.toml, or pass --lang; `sysml physical init` finds them when there is source code (with --force when it wrote the table before)".into());
    }
    let excludes = cfg.excludes();
    let mut exts = Vec::new();
    for l in &langs {
        let e = if l == "rust" {
            let crates =
                crate::extract::discover_crates(root, &cfg.roots, &|p| any_match(&excludes, p));
            Box::new(crate::extract::RustExtractor { crates }) as Box<dyn crate::extract::Extractor>
        } else {
            extractor_for(l).ok_or_else(|| format!("unsupported language `{l}`"))?
        };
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
    let tracked = if cfg.gitignore {
        git_visible(root)
    } else {
        None
    };
    let visible = |path: &str| tracked.as_ref().is_none_or(|t| t.contains(path));
    let mut seen = BTreeSet::new();
    let mut out = Vec::new();
    let canon_root = root
        .canonicalize()
        .map_err(|e| format!("{}: {e}", root.display()))?;
    for r in &cfg.roots {
        let base = root.join(r);
        let outside = crate::config::root_escapes(r)
            || base
                .canonicalize()
                .is_ok_and(|c| !c.starts_with(&canon_root));
        if outside {
            return Err(format!(
                "{}: root `{r}` resolves outside the project directory",
                crate::config::CODE_PHYSICAL_VALUE
            ));
        }
        let walker = walkdir::WalkDir::new(&base)
            .sort_by_file_name()
            .into_iter()
            .filter_entry(|e| {
                if e.depth() == 0 || !e.file_type().is_dir() {
                    return true;
                }
                !any_match(&excludes, &format!("{}/_", rel(e.path())))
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
            if !any_match(&cfg.include, &path) || any_match(&excludes, &path) || !visible(&path) {
                continue;
            }
            if !seen.insert(path.clone()) {
                continue;
            }
            let src = std::fs::read_to_string(ent.path()).map_err(|e| format!("{path}: {e}"))?;
            out.push(x.extract(&path, &src).map_err(|e| format!("{path}: {e}"))?);
        }
    }
    // File-level elements (`files`): any file type, no symbols. A file an extractor read keeps its
    // module element.
    for pat in &cfg.files {
        for path in files_matching(root, pat)? {
            if any_match(&excludes, &path) || !visible(&path) || !seen.insert(path.clone()) {
                continue;
            }
            let src =
                std::fs::read_to_string(root.join(&path)).map_err(|e| format!("{path}: {e}"))?;
            out.push(FileFacts {
                path: path.clone(),
                language: "file",
                module: path.clone(),
                key: path.clone(),
                imports: Vec::new(),
                symbols: Vec::new(),
                hash: crate::extract::file_hash(&src, true),
            });
        }
    }
    Ok(out)
}

/// Files below `root` that match `pattern`. The walk starts at the literal folder prefix of the
/// pattern and goes only as deep as the pattern, so `esbuild.mjs` never walks the repository.
fn files_matching(root: &Path, pattern: &str) -> Result<Vec<String>, String> {
    let pat = pattern.trim_start_matches("./");
    let segs: Vec<&str> = pat.split('/').collect();
    let is_glob = |s: &str| s.contains(['*', '?', '{']);
    let lit = segs
        .iter()
        .take(segs.len() - 1)
        .take_while(|s| !is_glob(s))
        .count();
    let dir = segs[..lit].join("/");
    let depth = if pat.contains("**") {
        usize::MAX
    } else {
        segs.len() - lit
    };
    let base = root.join(&dir);
    if !base.is_dir() || crate::config::root_escapes(&dir) {
        return Ok(Vec::new());
    }
    // A pattern without `/` names a file of the source folder, not a file at any depth.
    let anchored = if segs.len() == 1 {
        format!("**/{pat}")
    } else {
        pat.to_string()
    };
    let mut out = Vec::new();
    for ent in walkdir::WalkDir::new(&base)
        .max_depth(depth)
        .sort_by_file_name()
    {
        let ent = ent.map_err(|e| e.to_string())?;
        if !ent.file_type().is_file() {
            continue;
        }
        let path = ent
            .path()
            .strip_prefix(root)
            .unwrap_or(ent.path())
            .components()
            .map(|c| c.as_os_str().to_string_lossy().into_owned())
            .collect::<Vec<_>>()
            .join("/");
        if crate::glob::glob_match(&anchored, &path) {
            out.push(path);
        }
    }
    Ok(out)
}

/// Paths (relative to `root`, `/` separated) that git tracks or that are untracked but not
/// ignored. `None` when `root` is not in a git work tree or git is unavailable.
pub(crate) fn git_visible(root: &Path) -> Option<BTreeSet<String>> {
    let o = std::process::Command::new("git")
        .arg("-C")
        .arg(root)
        .args([
            "ls-files",
            "-z",
            "--cached",
            "--others",
            "--exclude-standard",
        ])
        .stderr(std::process::Stdio::null())
        .output()
        .ok()?;
    if !o.status.success() {
        return None;
    }
    Some(
        String::from_utf8_lossy(&o.stdout)
            .split('\0')
            .filter(|p| !p.is_empty())
            .map(String::from)
            .collect(),
    )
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
