//! Command behaviour. Only `parse` and `format` run; the edit verbs only parse their arguments.

use crate::args::{Cli, Command, DiagramAction, FailOn, Format};
use crate::check_cmd::usage;
use crate::envelope::{self, EXIT_FINDINGS, EXIT_IO, EXIT_OK};
use serde_json::{json, Value};
use std::path::{Path, PathBuf};
use std::time::Instant;
use sysml_core::Severity;

pub struct Outcome {
    pub exit: i32,
    pub data: Value,
    pub diagnostics: Vec<Value>,
    pub error: Option<String>,
    pub text: String,
}

pub fn run(cli: &Cli) -> i32 {
    crate::headless::set_library_paths(cli.library_path.clone());
    let given = cli.workspace.clone().unwrap_or_else(|| PathBuf::from("."));
    let ws = crate::project_cmd::project_root(&given, cli.no_project, cli.workspace.is_some());
    // Relative FILE arguments stay relative to the folder as given (the cwd or --project),
    // not to the project root found above it, so a run in a subfolder means what it did.
    let base = std::fs::canonicalize(&given).unwrap_or_else(|_| given.clone());
    let rebase = |v: &[PathBuf]| -> Vec<PathBuf> {
        v.iter()
            .map(|f| {
                if ws == given || f.is_absolute() {
                    f.clone()
                } else {
                    base.join(f)
                }
            })
            .collect()
    };
    if let Command::Server {
        stdio: true,
        sub: None,
        ..
    } = &cli.command
    {
        return crate::server_cmd::serve_stdio(&ws);
    }
    if let Command::Mcp { server, sub: None } = &cli.command {
        // Headless `sysml mcp` is trusted, like the CLI edit verbs (D128);
        // SYSML_WORKSPACE_TRUSTED=0 opts out.
        let trust = std::env::var("SYSML_WORKSPACE_TRUSTED")
            .map_or(true, |v| v != "0" && !v.eq_ignore_ascii_case("false"));
        return crate::mcp::serve(&ws, server, trust);
    }
    if let Command::Model {
        action: crate::args::ModelAction::Documents { serve: true, .. },
    } = &cli.command
    {
        return serve_model_documents();
    }

    // `--format md` is only for `export requirements` (#687); elsewhere it is a usage error,
    // not silently text.
    if cli.format == Format::Md
        && !matches!(&cli.command, Command::Export { what, .. } if !what.is_empty())
    {
        eprintln!(
            "error: --format md is only supported by `sysml export requirements`; use --format text or json"
        );
        return crate::check_cmd::EXIT_USAGE;
    }
    let grouped = if cli.no_project || cli.workspace.is_some() {
        None
    } else {
        file_args(&cli.command).and_then(|f| by_project(&ws, &rebase(f)))
    };
    let out = match &cli.command {
        _ if grouped.is_some() => run_grouped(cli, grouped.unwrap_or_default()),
        Command::Mcp { sub: Some(sub), .. } => crate::mcp::sub_command(&ws, sub),
        Command::Server { sub: Some(_), .. } => crate::server_cmd::status(&ws),
        Command::Parse { files, tree, .. } => parse(&ws, &rebase(files), *tree),
        Command::Validate { paths, .. } | Command::Check { files: paths, .. } => {
            file_command(cli, &ws, &rebase(paths)).unwrap()
        }
        Command::Apply { ops, server } => crate::apply_cmd::run(&ws, ops, server),
        Command::Fmt { paths, .. } => file_command(cli, &ws, &rebase(paths)).unwrap(),
        Command::Diagram {
            action:
                DiagramAction::Migrate {
                    files,
                    allow_version_2,
                    to,
                },
        } => diagram_migrate(&ws, &rebase(files), *allow_version_2, to.unwrap_or(2)),
        Command::Diagram {
            action: DiagramAction::Check { paths, .. },
        } => file_command(cli, &ws, &rebase(paths)).unwrap(),
        Command::Diagrams { action } => crate::diagrams_cmd::run(&ws, action),
        Command::Server { sub: None, .. } => usage(
            "sysml server needs --stdio (or the `status` action); sockets and log levels are not supported."
                .to_string(),
        ),
        Command::Skills {
            project,
            dir,
            force,
            dry_run,
        } => crate::skills_cmd::run(*project, dir.as_deref(), *force, *dry_run),
        Command::Init {
            dir,
            name,
            lib,
            from_folder,
            with,
            without,
            dry_run,
        } => crate::project_cmd::init(
            dir.as_deref().unwrap_or(&given),
            name.as_deref(),
            *lib,
            *from_folder,
            &crate::project_cmd::InitExtensions {
                registry: crate::extension_init::registry(),
                with,
                without,
                dry_run: *dry_run,
            },
        ),
        Command::Add {
            dep,
            path,
            version_req,
        } => crate::project_cmd::add(
            &ws,
            &cli.library_path,
            dep,
            path.as_deref(),
            version_req.as_deref(),
        ),
        Command::Remove { dep } => crate::project_cmd::remove(&ws, &cli.library_path, dep),
        Command::Lock { locked, frozen } => {
            crate::project_cmd::lock(&ws, &cli.library_path, *locked, *frozen)
        }
        Command::Sync { locked, frozen } => {
            crate::project_cmd::lock(&ws, &cli.library_path, *locked, *frozen)
        }
        Command::Tree => crate::project_cmd::tree(&ws, &cli.library_path),
        Command::Export {
            what,
            matrix,
            output,
            ..
        } if !what.is_empty() => crate::project_cmd::export_requirements(
            &ws,
            what,
            cli.format == Format::Md,
            *matrix,
            output.as_deref(),
        ),
        Command::Export {
            what: _,
            matrix: _,
            kpar,
            output,
            with_diagrams,
            no_checksum,
        } => {
            crate::project_cmd::export(&ws, *kpar, output.as_deref(), *with_diagrams, !*no_checksum)
        }
        Command::Import { file, dir } => {
            let file = if file.is_absolute() {
                file.clone()
            } else {
                base.join(file)
            };
            let dir = dir.as_ref().map(|d| {
                if d.is_absolute() {
                    d.clone()
                } else {
                    base.join(d)
                }
            });
            crate::project_cmd::import(&file, dir.as_deref(), &base)
        }
        Command::Project {
            action: crate::args::ProjectAction::Check,
        } => crate::project_cmd::check(&ws, &cli.library_path),
        Command::Model {
            action: crate::args::ModelAction::Documents { paths, library, .. },
        } => model_documents(&ws, &rebase(paths), *library),
        Command::ExtensionInit {
            name,
            force,
            dry_run,
        } => crate::extension_init::run_extension(
            &crate::extension_init::registry(),
            &ws,
            name,
            *force,
            *dry_run,
        ),
        Command::Physical { action } => crate::physical_cmd::run(&ws, &base, action),
        Command::Index { check, rebuild_ids } => crate::index_cmd::run(&ws, *check, *rebuild_ids),
        Command::Query {
            name,
            kind,
            id,
            qualified_name,
            limit,
            server,
            ..
        } => crate::query_cmd::run(
            &ws,
            name.as_deref(),
            kind.as_deref(),
            id.as_deref(),
            qualified_name.as_deref(),
            *limit,
            server,
        ),
        other => crate::verbs::run(&ws, other).unwrap_or_else(|| Outcome {
            exit: EXIT_IO,
            data: json!({}),
            diagnostics: vec![],
            error: Some(format!("sysml {} is not implemented yet", other.name())),
            text: String::new(),
        }),
    };
    let name = cli.command.name();
    let note = crate::verbs::headless_note();
    match cli.format {
        Format::Json => {
            let mut env = envelope::build(
                name,
                out.exit,
                out.data,
                out.diagnostics,
                out.error.as_deref(),
            );
            if let Some(n) = note {
                env["note"] = json!(n);
            }
            println!("{env}");
        }
        Format::Text | Format::Md => {
            if cli.quiet {
                let edit = matches!(
                    cli.command,
                    Command::Create { .. }
                        | Command::Rename { .. }
                        | Command::Delete { .. }
                        | Command::Set { .. }
                        | Command::Relate { .. }
                );
                if let Some(qn) = quiet_name(&out.data).filter(|_| edit) {
                    println!("{qn}");
                }
            } else if !out.text.is_empty() {
                println!("{}", out.text);
            }
            if let Some(e) = &out.error {
                eprintln!("error: {e}");
            }
            // The same note went to stderr when the server was looked for.
        }
    }
    out.exit
}

/// The qualified name of the edited element, for `--quiet`.
fn quiet_name(data: &serde_json::Value) -> Option<&str> {
    data["element"]["qualifiedName"]
        .as_str()
        .or_else(|| data["created"]["qualifiedName"].as_str())
        .or_else(|| data["qualifiedName"].as_str())
}

fn io_error(msg: String) -> Outcome {
    Outcome {
        exit: EXIT_IO,
        data: json!({}),
        diagnostics: vec![],
        error: Some(msg),
        text: String::new(),
    }
}

fn collect(dir: &Path, out: &mut Vec<PathBuf>) -> std::io::Result<()> {
    let mut entries: Vec<_> = std::fs::read_dir(dir)?.collect::<Result<_, _>>()?;
    entries.sort_by_key(|e| e.file_name());
    for e in entries {
        let p = e.path();
        let name = e.file_name().to_string_lossy().to_string();
        if p.is_dir() {
            if !name.starts_with('.') && name != "node_modules" && name != "target" {
                collect(&p, out)?;
            }
        } else if matches!(
            p.extension().and_then(|x| x.to_str()),
            Some("sysml" | "kerml")
        ) {
            out.push(p);
        }
    }
    Ok(())
}

fn files_of(ws: &Path, files: &[PathBuf]) -> std::io::Result<Vec<PathBuf>> {
    if files.is_empty() {
        let mut v = Vec::new();
        collect(ws, &mut v)?;
        Ok(v)
    } else {
        Ok(files
            .iter()
            .map(|f| {
                if f.is_absolute() {
                    f.clone()
                } else {
                    ws.join(f)
                }
            })
            .collect())
    }
}

fn rel(ws: &Path, p: &Path) -> String {
    p.strip_prefix(ws)
        .unwrap_or(p)
        .to_string_lossy()
        .replace('\\', "/")
}

fn tree_json(t: &sysml_core::model::ElementTree, id: usize) -> serde_json::Value {
    let e = t.get(id);
    let mut v = json!({
        "kind": e.kind,
        "name": e.name,
        "range": {
            "start": {"line": e.span.start_pos.line, "character": e.span.start_pos.column},
            "end": {"line": e.span.end_pos.line, "character": e.span.end_pos.column},
        },
        "children": e.children.iter().map(|c| tree_json(t, *c)).collect::<Vec<_>>(),
    });
    if let Some(q) = &e.qualified_name {
        v["qualifiedName"] = json!(q);
    }
    if let Some(q) = &e.short_name {
        v["shortName"] = json!(q);
    }
    v
}

/// 0-based line and UTF-16 column of a byte offset; `starts` are the byte offsets of the line starts.
fn position_at(text: &str, starts: &[usize], offset: usize) -> sysml_core::Position {
    let mut o = offset.min(text.len());
    while !text.is_char_boundary(o) {
        o -= 1;
    }
    let line = starts.partition_point(|&s| s <= o) - 1;
    let character = text[starts[line]..o].encode_utf16().count() as u32;
    sysml_core::Position {
        line: line as u32,
        character,
    }
}

/// Error diagnostics of one parse: the parser's errors, plus the first error node or lexer error
/// token when the parser recorded none, so a text is rejected exactly when `is_clean` is false.
fn diagnostics_of(text: &str, parsed: &sysml_core::parser::Parse) -> Vec<sysml_core::Diagnostic> {
    use sysml_core::syntax_kind::SyntaxKind;
    let mut starts = vec![0];
    starts.extend(text.match_indices('\n').map(|(i, _)| i + 1));
    let mk = |s: usize, e: usize, m: String| sysml_core::Diagnostic {
        start: position_at(text, &starts, s),
        end: position_at(text, &starts, e.max(s)),
        severity: Severity::Error,
        code: "syntax".to_string(),
        message: m,
    };
    let mut out: Vec<_> = parsed
        .errors
        .iter()
        .map(|e| mk(e.offset, e.offset, e.message.clone()))
        .collect();
    if out.is_empty() && parsed.error_node_count() > 0 {
        let node = parsed
            .cst
            .root()
            .descendants()
            .into_iter()
            .find(|n| n.kind() == SyntaxKind::ErrorNode);
        let (s, e) = match node {
            Some(n) => (n.start(), n.end()),
            None => parsed
                .cst
                .tokens()
                .iter()
                .find(|t| t.kind == SyntaxKind::Error)
                .map_or((0, 0), |t| (t.start, t.end)),
        };
        out.push(mk(s, e, "unexpected input".to_string()));
    }
    out
}

fn severity(s: Severity) -> &'static str {
    match s {
        Severity::Error => "error",
        Severity::Warning => "warning",
        Severity::Information => "information",
        Severity::Hint => "hint",
    }
}

fn parse(ws: &Path, files: &[PathBuf], tree: bool) -> Outcome {
    let start = Instant::now();
    let list = match files_of(ws, files) {
        Ok(l) => l,
        Err(e) => return io_error(e.to_string()),
    };
    let (mut elements, mut diagnostics, mut errors) = (0, Vec::new(), 0);
    let mut lines = Vec::new();
    let mut trees: Vec<serde_json::Value> = Vec::new();
    for f in &list {
        let text = match std::fs::read_to_string(f) {
            Ok(t) => t,
            Err(e) => return io_error(format!("{}: {e}", f.display())),
        };
        let dialect = sysml_core::parser::Dialect::from_extension(
            f.extension().and_then(|e| e.to_str()).unwrap_or(""),
        );
        let parsed = sysml_core::parser::parse_with(&text, dialect);
        let etree = sysml_core::model::ElementTree::build(&parsed.cst);
        elements += etree.elements.len();
        if tree {
            for r in &etree.roots {
                let mut n = tree_json(&etree, *r);
                n["file"] = json!(rel(ws, f));
                trees.push(n);
            }
        }
        for d in diagnostics_of(&text, &parsed) {
            if d.severity == Severity::Error {
                errors += 1;
            }
            lines.push(format!(
                "{}:{}:{}: {} {}: {}",
                rel(ws, f),
                d.start.line + 1,
                d.start.character + 1,
                severity(d.severity),
                d.code,
                d.message
            ));
            diagnostics.push(json!({
                "file": rel(ws, f),
                "range": {
                    "start": {"line": d.start.line, "character": d.start.character},
                    "end": {"line": d.end.line, "character": d.end.character},
                },
                "severity": severity(d.severity),
                "code": d.code,
                "message": d.message,
            }));
        }
    }
    let mut data = json!({
        "files": list.len(),
        "elements": elements,
        "elapsedMs": start.elapsed().as_secs_f64() * 1000.0,
    });
    if tree {
        data["tree"] = json!(trees);
    }
    Outcome {
        exit: if errors > 0 { EXIT_FINDINGS } else { EXIT_OK },
        text: {
            lines.push(format!(
                "{} files, {elements} elements, {errors} errors",
                list.len()
            ));
            lines.join("\n")
        },
        data,
        diagnostics,
        error: None,
    }
}

fn diagram_migrate(ws: &Path, files: &[PathBuf], allow_v2: bool, to: u8) -> Outcome {
    use sysml_core::diagram::{downgrade_file, migrate_file, FileStatus, Loaded};
    if to == 2 && !allow_v2 {
        return usage(
            "Nothing was written. Version 2 diagrams (stable IDs) cannot be opened by the editor, the Markdown preview or the web viewer yet, only by the CLI and the language server. Add --allow-version-2 if you use only the CLI. To turn version 2 files back into version 1, run `sysml diagram migrate --to 1 FILE`."
                .to_string(),
        );
    }
    let now = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map_or(0, |d| d.as_secs());
    let loaded = match Loaded::load(ws, now) {
        Ok(l) => l,
        Err(e) => return io_error(e),
    };
    let dir = loaded.directory();
    let (mut out, mut lines, mut worst) = (Vec::new(), Vec::new(), EXIT_OK);
    let mut any_ok = false;
    for f in files {
        let path = if f.is_absolute() {
            f.clone()
        } else {
            ws.join(f)
        };
        let o = if to == 1 {
            downgrade_file(&path, &dir, true)
        } else {
            migrate_file(&path, &dir, true)
        };
        let name = rel(ws, &path);
        match o.status {
            FileStatus::Error => worst = EXIT_IO,
            FileStatus::Unresolved if worst == EXIT_OK => worst = EXIT_FINDINGS,
            _ => {}
        }
        any_ok |= o.status != FileStatus::Error;
        for u in &o.report.unresolved {
            lines.push(format!("{name}: unresolved {} ({})", u.key, u.hint));
        }
        for r in &o.report.rebound {
            lines.push(format!("{name}: rebound {} to {}", r.key, r.new_id));
        }
        if let Some(e) = &o.error {
            lines.push(format!("{name}: error: {e}"));
        }
        lines.push(format!("{name}: {}", o.status.as_str()));
        out.push(json!({"file": name, "status": o.status.as_str(),
                        "unresolvedRefs": o.report.unresolved.len()}));
    }
    if any_ok && to == 2 {
        if let Err(e) = loaded.save_sidecar(ws) {
            return io_error(format!("{}: {e}", ws.display()));
        }
    }
    Outcome {
        exit: worst,
        text: lines.join("\n"),
        data: json!({ "files": out }),
        diagnostics: vec![],
        error: None,
    }
}

/// Files of the given paths: a directory is searched for `.sysml` and `.kerml` files.
fn expand(ws: &Path, paths: &[PathBuf]) -> std::io::Result<Vec<PathBuf>> {
    if paths.is_empty() {
        return files_of(ws, &[]);
    }
    let mut out = Vec::new();
    for f in files_of(ws, paths)? {
        if f.is_dir() {
            collect(&f, &mut out)?;
        } else {
            out.push(f);
        }
    }
    Ok(out)
}

fn validate(
    ws: &Path,
    paths: &[PathBuf],
    fail_on: FailOn,
    rules: &[String],
    max: Option<usize>,
    sel: &crate::args::ServerSel,
) -> Outcome {
    use sysml_core::model::ElementTree;
    use sysml_core::validate::{validate_document, Severity as Sev};
    use sysml_core::workspace::Workspace;
    // With a live server its unsaved text is validated instead of the file on disk.
    let unsaved = match crate::verbs::unsaved(ws, sel) {
        Ok(u) => u.unwrap_or_default(),
        Err(o) => return o,
    };
    let mut list = match expand(ws, paths) {
        Ok(l) => l,
        Err(e) => return io_error(e.to_string()),
    };
    let dirs = match files_of(ws, paths) {
        Ok(_) if paths.is_empty() => vec![ws.to_path_buf()],
        Ok(l) => l.into_iter().filter(|p| p.is_dir()).collect(),
        Err(e) => return io_error(e.to_string()),
    };
    let held = crate::headless::overlay(&mut list, &dirs, &unsaved.texts);
    let mut world = Workspace::with_embedded_library();
    let mut docs = Vec::new();
    for f in &list {
        let text = match held.get(f) {
            Some(t) => t.clone(),
            None => match std::fs::read_to_string(f) {
                Ok(t) => t,
                Err(e) => return io_error(format!("{}: {e}", f.display())),
            },
        };
        let dialect = sysml_core::parser::Dialect::from_extension(
            f.extension().and_then(|e| e.to_str()).unwrap_or(""),
        );
        let parsed = sysml_core::parser::parse_with(&text, dialect);
        let uri = rel(ws, f);
        world.set_document(&uri, ElementTree::build(&parsed.cst));
        docs.push((uri, text, parsed.errors));
    }
    let (mut errors, mut warnings) = (0, 0);
    let mut all = Vec::new();
    for (uri, text, errs) in &docs {
        for d in validate_document(&world, uri, text, errs) {
            if !rules.is_empty() && !rules.contains(&d.code) {
                continue;
            }
            match d.severity {
                Sev::Error => errors += 1,
                Sev::Warning => warnings += 1,
                Sev::Hint => {}
            }
            all.push((uri.clone(), d));
        }
    }
    // Physical drift rules (D178) apply when the workspace holds a generated physical model or
    // an allocation file.
    let texts: Vec<(String, String)> = docs
        .iter()
        .map(|(u, t, _)| (u.clone(), t.clone()))
        .collect();
    if sysml_physical::applies(&texts) {
        let sidecar = sysml_core::ids::Sidecar::load(&sysml_core::ids::Sidecar::path_for(ws), ws)
            .map(|(s, _)| s)
            .unwrap_or_default();
        let (cfg, _) = sysml_physical::run::load_config(ws);
        for f in sysml_physical::check(&texts, &sidecar, &cfg) {
            if !rules.is_empty() && !rules.contains(&f.code) {
                continue;
            }
            let sev = if f.severity == Severity::Error {
                errors += 1;
                Sev::Error
            } else {
                warnings += 1;
                Sev::Warning
            };
            let pos = sysml_core::model::Position {
                line: f.line,
                column: f.column,
            };
            all.push((
                f.file,
                sysml_core::validate::Diagnostic {
                    code: f.code,
                    severity: sev,
                    message: f.message,
                    start: pos,
                    end: pos,
                    element: None,
                },
            ));
        }
    }
    let truncated = max.is_some_and(|m| all.len() > m);
    if let Some(m) = max {
        all.truncate(m);
    }
    let mut lines = Vec::new();
    let mut diagnostics = Vec::new();
    for (uri, d) in &all {
        let sev = d.severity.as_str();
        lines.push(format!(
            "{uri}:{}:{}: {sev} {}: {}",
            d.start.line + 1,
            d.start.column + 1,
            d.code,
            d.message
        ));
        diagnostics.push(json!({
            "file": uri,
            "range": {
                "start": {"line": d.start.line, "character": d.start.column},
                "end": {"line": d.end.line, "character": d.end.column},
            },
            "severity": sev,
            "code": d.code,
            "message": d.message,
        }));
    }
    lines.push(format!(
        "{} files, {errors} errors, {warnings} warnings{}",
        list.len(),
        if truncated { " (output truncated)" } else { "" }
    ));
    let fail = match fail_on {
        FailOn::Error => errors > 0,
        FailOn::Warning => errors + warnings > 0,
        FailOn::Never => false,
    };
    let mut data =
        json!({"files": list.len(), "summary": {"errors": errors, "warnings": warnings}});
    if truncated {
        data["truncated"] = json!(true);
    }
    crate::verbs::note_unsaved(&mut data, held.keys().map(|p| rel(ws, p)).collect());
    Outcome {
        exit: if fail { EXIT_FINDINGS } else { EXIT_OK },
        data,
        diagnostics,
        error: None,
        text: lines.join(
            "
",
        ),
    }
}

/// `sysml model documents`: the `model/documents` answer of the language server for the project folder.
fn model_documents(ws: &Path, paths: &[PathBuf], library: bool) -> Outcome {
    let paths: Vec<String> = paths
        .iter()
        .map(|p| p.to_string_lossy().to_string())
        .collect();
    match sysml_ls::model_documents(ws, &paths, library) {
        Ok(data) => {
            let n = data["documents"].as_array().map_or(0, Vec::len);
            let missing = data["missing"].as_array().map_or(0, Vec::len);
            Outcome {
                exit: if missing == 0 { EXIT_OK } else { EXIT_FINDINGS },
                text: format!("{n} documents, {missing} missing"),
                data,
                diagnostics: vec![],
                error: None,
            }
        }
        Err(e) => Outcome {
            exit: EXIT_IO,
            data: json!({}),
            diagnostics: vec![],
            error: Some(e),
            text: String::new(),
        },
    }
}

/// `sysml model documents --serve`: one `model/documents` answer per request line on stdin.
fn serve_model_documents() -> i32 {
    use std::io::{BufRead, Write};
    let mut cache = sysml_ls::LibraryCache::default();
    let stdout = std::io::stdout();
    for line in std::io::stdin().lock().lines() {
        let Ok(line) = line else { return EXIT_IO };
        if line.trim().is_empty() {
            continue;
        }
        let answer = match serde_json::from_str::<Value>(&line) {
            Err(e) => json!({"error": format!("bad request: {e}")}),
            Ok(req) => match req["workspace"].as_str() {
                None => json!({"error": "bad request: no workspace"}),
                Some(ws) => {
                    let library = req["library"].as_bool().unwrap_or(true);
                    match sysml_ls::model_documents_cached(Path::new(ws), &[], library, &mut cache)
                    {
                        Ok(data) => json!({"data": data}),
                        Err(e) => json!({"error": e}),
                    }
                }
            },
        };
        let mut out = stdout.lock();
        if writeln!(out, "{answer}")
            .and_then(|()| out.flush())
            .is_err()
        {
            return EXIT_IO;
        }
    }
    EXIT_OK
}

/// The FILE arguments of the commands that take files and work on their project: `check`,
/// `validate`, `fmt` (also `format`) and `diagram check`. `query` and `parse` take none (`query`
/// reads the project only); `fmt --stdin` has no files.
fn file_args(c: &Command) -> Option<&[PathBuf]> {
    match c {
        Command::Validate { paths, .. } | Command::Fmt { paths, .. } => Some(paths),
        Command::Check { files, .. } => Some(files),
        Command::Diagram {
            action: DiagramAction::Check { paths, .. },
        } => Some(paths),
        _ => None,
    }
}

/// Run `check`, `validate`, `fmt` or `diagram check` on the project at `ws` for `files`.
fn file_command(cli: &Cli, ws: &Path, files: &[PathBuf]) -> Option<Outcome> {
    Some(match &cli.command {
        Command::Validate {
            fail_on,
            rule,
            max_diagnostics,
            server,
            ..
        } => validate(ws, files, *fail_on, rule, *max_diagnostics, server),
        Command::Check { dodaf, strict, .. } => crate::check_cmd::run(ws, files, *dodaf, *strict),
        Command::Fmt { check, stdin, .. } => {
            crate::fmt_cmd::run(ws, files, *check, *stdin, cli.format == Format::Json)
        }
        Command::Diagram {
            action: DiagramAction::Check { strict, .. },
        } => crate::diagram_check_cmd::run(ws, files, *strict),
        _ => return None,
    })
}

/// The project of a file or folder named on the command line: the nearest `sysml.toml` above the
/// file it stands for, else above the link. A file in a downloaded dependency (`.sysml/deps`) has
/// none: it is not the user's to change.
pub fn project_of(p: &Path) -> Option<PathBuf> {
    let find = |p: &Path| {
        let dir = if p.is_dir() { p } else { p.parent()? };
        sysml_core::project::find_project_root(dir)
    };
    let real = crate::headless::canon(p).ok();
    let link = p
        .parent()
        .and_then(|d| crate::headless::canon(d).ok())
        .and_then(|d| Some(d.join(p.file_name()?)));
    [real, link]
        .into_iter()
        .flatten()
        .find_map(|p| find(&p))
        .filter(|r| !r.components().any(|c| c.as_os_str() == ".sysml"))
}

/// The files named on the command line by project, when the current folder is in none (a manifest
/// there, like `--project`, decides for all files). `None` when no file has a project, so the
/// command works as before. Files without one stay with `ws`.
fn by_project(ws: &Path, files: &[PathBuf]) -> Option<Vec<(PathBuf, Vec<PathBuf>)>> {
    let here = crate::headless::canon(ws).ok()?;
    if here.join(sysml_core::manifest::MANIFEST_FILE).is_file() {
        return None;
    }
    let mut groups: Vec<(PathBuf, Vec<PathBuf>)> = Vec::new();
    let mut found = false;
    for f in files {
        let abs = here.join(f);
        let root = project_of(&abs);
        found |= root.is_some();
        let key = root.unwrap_or_else(|| here.clone());
        match groups.iter_mut().find(|g| g.0 == key) {
            Some(g) => g.1.push(abs),
            None => groups.push((key, vec![abs])),
        }
    }
    found.then_some(groups)
}

/// For a file that is not handled: its project and the option that takes it.
pub fn project_hint(p: &Path, root: &Path) -> String {
    match project_of(p) {
        Some(r) if r != root => format!(
            " It belongs to the project at {}: use `--project {}`.",
            r.display(),
            if r.to_string_lossy().contains(' ') {
                format!("\"{}\"", r.display())
            } else {
                r.display().to_string()
            }
        ),
        _ => String::new(),
    }
}

/// One run per project; one summary per project when there are several.
fn run_grouped(cli: &Cli, groups: Vec<(PathBuf, Vec<PathBuf>)>) -> Outcome {
    // `fmt` writes nothing when one of the files is refused, whatever project it is in.
    if matches!(cli.command, Command::Fmt { .. }) {
        for (root, files) in &groups {
            if let Err(o) = crate::fmt_cmd::select(root, files) {
                return o;
            }
        }
    }
    let one = groups.len() == 1;
    let mut outs = Vec::new();
    for (root, files) in groups {
        let o = file_command(cli, &root, &files)
            .unwrap_or_else(|| io_error("not a file command".into()));
        outs.push((root, o));
    }
    if one {
        return outs.remove(0).1;
    }
    let mut exit = 0;
    let mut text = Vec::new();
    let mut diagnostics = Vec::new();
    let mut errors = Vec::new();
    let mut projects = Vec::new();
    for (root, o) in outs {
        exit = exit.max(o.exit);
        text.push(format!("project {}:\n{}", root.display(), o.text));
        // File names are relative to their project, so each says which one.
        diagnostics.extend(o.diagnostics.into_iter().map(|mut d| {
            d["project"] = json!(root.to_string_lossy());
            d
        }));
        if let Some(e) = o.error {
            errors.push(format!("{}: {e}", root.display()));
        }
        let mut d = o.data;
        d["project"] = json!(root.to_string_lossy());
        projects.push(d);
    }
    Outcome {
        exit,
        data: json!({"projects": projects}),
        diagnostics,
        error: (!errors.is_empty()).then(|| errors.join("\n")),
        text: text.join("\n"),
    }
}
