//! Argument definitions, matching `Commands` in architecture/logical/requirements/cli/cli.schema.json.

use clap::{Arg, ArgAction, ArgGroup, ArgMatches, Args, CommandFactory, FromArgMatches};
use clap::{Parser, Subcommand, ValueEnum};
use std::path::PathBuf;
use sysml_core::init::ProjectInit;

#[derive(Parser, Debug)]
#[command(name = "sysml", version, about = "SysML v2 command line tool")]
pub struct Cli {
    /// Output format
    #[arg(long, value_enum, default_value = "text", global = true)]
    pub format: Format,
    /// Project folder; `--workspace` is an alias (default: the nearest folder with a sysml.toml at or above the current directory, else the current directory)
    #[arg(
        long = "project",
        alias = "workspace",
        value_name = "DIR",
        global = true
    )]
    pub workspace: Option<PathBuf>,
    /// Ignore sysml.toml: use the folder as given, as before manifests existed
    #[arg(long, global = true)]
    pub no_project: bool,
    /// Library folder searched for dependencies by `sysml.toml` (repeatable); each subfolder with a sysml.toml is a library
    #[arg(long, value_name = "DIR", global = true)]
    pub library_path: Vec<PathBuf>,
    /// Terse output: print only the qualified name of the element that create, rename, delete, set or relate edited (nothing for other commands)
    #[arg(short, long, global = true)]
    pub quiet: bool,
    #[command(subcommand)]
    pub command: Command,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, ValueEnum)]
pub enum Format {
    Text,
    Json,
    /// Markdown, only for `export requirements` (other commands refuse it)
    Md,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, ValueEnum)]
pub enum FailOn {
    Error,
    Warning,
    Never,
}

/// Server selection (D137), only on commands that can reach a server.
#[derive(Args, Debug)]
pub struct ServerSel {
    /// Use the server of this process id
    #[arg(long, value_name = "PID", env = "SYSML_SERVER_PID")]
    pub pid: Option<u32>,
    /// Prefer the Extension Development Host when several servers match
    #[arg(long)]
    pub prefer_dev: bool,
}

#[derive(Args, Debug)]
#[command(group(ArgGroup::new("target").required(true).args(["id", "qualified_name"])))]
pub struct Target {
    /// Stable element ID
    #[arg(long)]
    pub id: Option<String>,
    /// Qualified name
    #[arg(long, value_name = "QN")]
    pub qualified_name: Option<String>,
}

#[derive(Subcommand, Debug)]
pub enum Command {
    /// `sysml <name> init` of a registered extension (D275): made by `parse_from`, not by clap.
    #[command(skip)]
    ExtensionInit {
        name: &'static str,
        force: bool,
        dry_run: bool,
    },
    /// Parse files and report counts and diagnostics
    Parse {
        files: Vec<PathBuf>,
        /// Include the element tree
        #[arg(long)]
        tree: bool,
        /// Do not load the standard libraries
        #[arg(long)]
        no_libraries: bool,
    },
    /// Validate files against the standard library
    Validate {
        paths: Vec<PathBuf>,
        /// Lowest severity that makes the exit status 1
        #[arg(long, value_enum, default_value = "error")]
        fail_on: FailOn,
        /// Only report diagnostics with this code (repeatable)
        #[arg(long, value_name = "CODE")]
        rule: Vec<String>,
        /// Report at most this many diagnostics
        #[arg(long, value_name = "N")]
        max_diagnostics: Option<usize>,
        #[command(flatten)]
        server: ServerSel,
    },
    /// Check files after writing SysML text: syntax, names, rules, optional DoDAF plan
    Check {
        /// Files to report on (default: the whole workspace); all files are still read so references resolve
        files: Vec<PathBuf>,
        /// Also report DoDAF plan gaps as warnings
        #[arg(long)]
        dodaf: bool,
        /// Also exit 1 when there are warnings (default: only errors fail), for CI
        #[arg(long)]
        strict: bool,
    },
    /// Run tool operations from a JSON list as one all-or-nothing transaction
    Apply {
        /// File holding `[{ "tool": NAME, "args": {...} }, ...]`, or `-` for stdin
        #[arg(long, value_name = "FILE|-")]
        ops: String,
        #[command(flatten)]
        server: ServerSel,
    },
    /// Format the project's SysML and KerML files (alias: `format`)
    #[command(alias = "format")]
    Fmt {
        /// Files or folders; default: the project's own files
        paths: Vec<PathBuf>,
        /// Write nothing; exit 1 when a file would change
        #[arg(long, conflicts_with = "write")]
        check: bool,
        /// Read one text from standard input and write the result to standard output
        #[arg(long, conflicts_with_all = ["check", "write"])]
        stdin: bool,
        /// Accepted for scripts written for `sysml format`; files are written by default
        #[arg(long, hide = true)]
        write: bool,
    },
    /// Create an element in an owner
    Create {
        /// Element kind, for example `part`, `part def`, `attribute`
        kind: String,
        name: String,
        /// Qualified name of the owner
        #[arg(long = "in", value_name = "OWNER")]
        owner: String,
        /// Check that the owner is declared in this file
        #[arg(long, value_name = "FILE")]
        file: Option<PathBuf>,
        /// ID of the owner (instead of its qualified name)
        #[arg(long)]
        id: Option<String>,
        /// Type of the new usage
        #[arg(long = "type", value_name = "TYPE")]
        ty: Option<String>,
        /// Documentation text (`doc /* ... */`)
        #[arg(long, value_name = "TEXT")]
        doc: Option<String>,
        /// Metadata, repeatable: `Name` or `#Name` (a tag), `Name:key=value;key=value` (an annotation; values typed like --value, "quoted" forces text)
        #[arg(long, value_name = "SPEC")]
        metadata: Vec<String>,
        /// Value of an attribute usage: true/false or an exactly written number, else text
        #[arg(long, value_name = "VALUE")]
        value: Option<String>,
        /// Value written as source text, for an expression such as `10 [kg]` or an enum literal
        #[arg(long, value_name = "TEXT", conflicts_with = "value")]
        value_raw: Option<String>,
        /// Create a ref usage that cites an element (`ref item x : T;`)
        #[arg(long = "ref")]
        is_ref: bool,
        #[arg(long)]
        dry_run: bool,
        #[command(flatten)]
        server: ServerSel,
    },
    /// Build or refresh the element index and stable IDs
    Index {
        /// Do not write; exit 1 when IDs are ambiguous
        #[arg(long)]
        check: bool,
        /// Mint all IDs again from the current text
        #[arg(long)]
        rebuild_ids: bool,
    },
    /// Find elements
    #[command(group(ArgGroup::new("by").required(true).args(["name", "kind", "id", "qualified_name"]).multiple(true)))]
    Query {
        /// Name pattern; `*` and `?` match
        #[arg(long, value_name = "PATTERN")]
        name: Option<String>,
        /// Element kind, for example `PartUsage`
        #[arg(long)]
        kind: Option<String>,
        #[arg(long)]
        id: Option<String>,
        #[arg(long, value_name = "QN")]
        qualified_name: Option<String>,
        /// Report at most this many matches
        #[arg(long, value_name = "N", default_value_t = 100)]
        limit: usize,
        #[command(flatten)]
        server: ServerSel,
    },
    /// Rename an element and its references
    Rename {
        #[command(flatten)]
        target: Target,
        new_name: String,
        #[arg(long)]
        dry_run: bool,
        #[command(flatten)]
        server: ServerSel,
    },
    /// Delete an element
    Delete {
        #[command(flatten)]
        target: Target,
        /// Delete even when other elements refer to it
        #[arg(long)]
        force: bool,
        #[arg(long)]
        dry_run: bool,
        #[command(flatten)]
        server: ServerSel,
    },
    /// Set properties of an element
    Set {
        #[command(flatten)]
        target: Target,
        #[arg(value_name = "KEY=VALUE", required = true, value_parser = key_value)]
        pairs: Vec<String>,
        #[arg(long)]
        dry_run: bool,
        #[command(flatten)]
        server: ServerSel,
    },
    /// Add a relationship between two elements
    Relate {
        kind: String,
        #[arg(long, value_name = "QN")]
        from: String,
        #[arg(long, value_name = "QN")]
        to: String,
        #[arg(long)]
        dry_run: bool,
        #[command(flatten)]
        server: ServerSel,
    },
    /// Work with diagram files
    Diagram {
        #[command(subcommand)]
        action: DiagramAction,
    },
    /// Create, lay out, check and save many diagrams in one call, from a list (diagrams.toml)
    Diagrams {
        #[command(subcommand)]
        action: DiagramsAction,
    },
    /// Run a model tool by name
    Tool {
        name: String,
        /// Tool arguments as JSON
        #[arg(long, value_name = "JSON", conflicts_with = "args_file")]
        args: Option<String>,
        /// Read the tool arguments from a file
        #[arg(long, value_name = "FILE")]
        args_file: Option<PathBuf>,
        #[command(flatten)]
        server: ServerSel,
    },
    /// Run the language server, or list the live servers
    Server {
        /// Serve on stdin and stdout
        #[arg(long)]
        stdio: bool,
        #[command(subcommand)]
        sub: Option<ServerSub>,
    },
    /// Install the agent skills bundled in this binary
    Skills {
        /// Install into ./.claude/skills instead of ~/.claude/skills
        #[arg(short = 'p', long = "local", conflicts_with = "dir")]
        project: bool,
        /// Install into this folder
        #[arg(short = 'd', long, value_name = "DIR")]
        dir: Option<PathBuf>,
        /// Overwrite skills that differ from the bundled version
        #[arg(short = 'f', long)]
        force: bool,
        /// Show what would be installed without writing
        #[arg(short = 'n', long)]
        dry_run: bool,
    },
    /// Create a sysml.toml project manifest
    Init {
        /// Folder to initialise (default: the project folder or the current directory)
        dir: Option<PathBuf>,
        /// Project name (default: the folder name)
        #[arg(long, value_name = "NAME")]
        name: Option<String>,
        /// Mark the project as a library meant to be depended on
        #[arg(long)]
        lib: bool,
        /// Infer [scope].include globs from the existing .sysml and .kerml files
        #[arg(long)]
        from_folder: bool,
        /// Also run the init of this extension, although it does not fit by itself (repeatable)
        #[arg(long, value_name = "NAME")]
        with: Vec<String>,
        /// Leave out the init of this extension (repeatable)
        #[arg(long, value_name = "NAME")]
        without: Vec<String>,
        /// Show what would be written without writing
        #[arg(short = 'n', long)]
        dry_run: bool,
    },
    /// Add a dependency to sysml.toml and update sysml.lock
    Add {
        /// Dependency name
        dep: String,
        /// Path to a project folder, relative to the current directory
        #[arg(long, value_name = "DIR")]
        path: Option<PathBuf>,
        /// Version range in npm syntax, for example `^2.2.0` (default: `^` the version found)
        #[arg(long = "version", value_name = "RANGE")]
        version_req: Option<String>,
    },
    /// Remove a dependency from sysml.toml and update sysml.lock
    Remove {
        /// Dependency name
        dep: String,
    },
    /// Resolve the dependencies and write sysml.lock
    Lock {
        /// Fail instead of changing sysml.lock
        #[arg(long)]
        locked: bool,
        /// Like --locked, and resolve nothing that is not in sysml.lock
        #[arg(long)]
        frozen: bool,
    },
    /// Resolve and verify the dependencies and write sysml.lock (no cache is filled)
    Sync {
        /// Fail instead of changing sysml.lock
        #[arg(long)]
        locked: bool,
        /// Like --locked, and resolve nothing that is not in sysml.lock
        #[arg(long)]
        frozen: bool,
    },
    /// Print the resolved dependency tree
    Tree,
    /// Export the project as a KerML project archive (.kpar)
    Export {
        /// `requirements PACKAGE`: write the requirements specification of PACKAGE as Markdown
        #[arg(value_names = ["WHAT", "PACKAGE"], num_args = 0..=2)]
        what: Vec<String>,
        /// `export requirements`: write the verification matrix table instead of the document
        #[arg(long)]
        matrix: bool,
        /// Write a .kpar archive (.project.json, .meta.json and the model files)
        #[arg(long)]
        kpar: bool,
        /// Archive path (default: NAME-VERSION.kpar in the project folder)
        #[arg(short, long, value_name = "FILE")]
        output: Option<PathBuf>,
        /// Also include .sysmld diagrams and .sysml/ids.json
        #[arg(long)]
        with_diagrams: bool,
        /// Leave the SHA-256 checksums out of .meta.json
        #[arg(long)]
        no_checksum: bool,
    },
    /// Import a KerML project archive (.kpar) into a new folder
    Import {
        /// The .kpar archive
        file: PathBuf,
        /// New folder to write (default: ./NAME from the archive's project name; must be empty or missing)
        #[arg(
            short = 'd',
            long = "dir",
            visible_alias = "output",
            short_alias = 'o',
            value_name = "DIR"
        )]
        dir: Option<PathBuf>,
    },
    /// Work with the project manifest
    Project {
        #[command(subcommand)]
        action: ProjectAction,
    },
    /// Extract and check the physical model generated from source code
    Physical {
        #[command(subcommand)]
        action: PhysicalAction,
    },
    /// Print the element model of the project (the language server's `model/documents`)
    Model {
        #[command(subcommand)]
        action: ModelAction,
    },
    /// Run the MCP server on stdio for an agent
    Mcp {
        #[command(flatten)]
        server: ServerSel,
        #[command(subcommand)]
        sub: Option<McpSub>,
    },
}

#[derive(Subcommand, Debug)]
pub enum ModelAction {
    /// Print the whole element model of the workspace documents as the language server's `model/documents` answer
    Documents {
        /// Only these documents (default: every workspace document)
        paths: Vec<PathBuf>,
        /// Also include the library documents the chosen documents resolve into
        #[arg(long)]
        library: bool,
        /// Answer many requests: read one JSON request per line on stdin
        /// (`{"workspace": DIR, "library": BOOL}`) and write one JSON line per answer
        /// (`{"data": ...}` or `{"error": ...}`); the library documents are serialized once
        #[arg(long, conflicts_with = "paths")]
        serve: bool,
    },
}

#[derive(Subcommand, Debug)]
pub enum ProjectAction {
    /// Validate sysml.toml, the dependencies and sysml.lock
    Check,
}

#[derive(Subcommand, Debug)]
pub enum PhysicalAction {
    /// Generate the physical SysML model from source code (python, typescript, rust)
    Extract {
        /// Source folder that @CodeRef paths and the `roots` of [physical] are relative to (relative to --project when given; default: the project folder)
        src: Option<PathBuf>,
        /// Language to read (repeatable); default: `languages` of [physical]
        #[arg(long = "lang", value_name = "LANG")]
        lang: Vec<String>,
        /// Output file, relative to the project folder
        #[arg(long, value_name = "FILE", default_value = "physical/model.sysml")]
        out: String,
        /// Name of the generated package
        #[arg(long, value_name = "NAME", default_value = "PhysicalModel")]
        package: String,
        /// Write nothing; exit 1 when the model differs structurally (elements, renames, moves, @CodeRef, call edges); symbol-hash-only differences pass
        #[arg(long)]
        check: bool,
    },
    /// Allocate a logical element to physical ones (or remove the allocation) in the allocation file
    Allocate {
        /// Logical element: qualified name or e_ ID (omit with --batch)
        logical: Option<String>,
        /// Physical element: path[::symbol] (a short symbol works when unambiguous), qualified name,
        /// e_ ID, or a glob such as src/dodaf/** or src/{a,b}.rs; `!GLOB` excludes paths from the globs
        #[arg(num_args = 0.., value_name = "PHYSICAL")]
        physical: Vec<String>,
        /// A glob even without wildcards, for example --glob esbuild.mjs (repeatable)
        #[arg(long, value_name = "GLOB")]
        glob: Vec<String>,
        /// Allocate many at once: a file (or - for stdin) with one `LOGICAL TARGET [TARGET...]` per
        /// line; `#` starts a comment
        #[arg(long, value_name = "FILE")]
        batch: Option<String>,
        /// Remove the allocations instead of adding them
        #[arg(long)]
        remove: bool,
        /// Allocation file, relative to the project folder
        #[arg(long, value_name = "FILE", default_value = "allocations.sysml")]
        file: String,
    },
    /// Report drift between the logical model, the allocations and the physical model
    Check {
        /// Also exit 1 when there are warnings (default: only errors fail), for CI
        #[arg(long)]
        strict: bool,
    },
}

#[derive(Subcommand, Debug)]
pub enum McpSub {
    /// Register the MCP server with the agent configuration
    Install,
    /// Show whether a server is live for the workspace
    Status,
}

#[derive(Subcommand, Debug)]
pub enum ServerSub {
    /// List every live server of the workspace
    Status,
}

#[derive(Subcommand, Debug)]
pub enum DiagramAction {
    /// Migrate diagram files to version 2 (stable IDs, the editor cannot open them yet; needs
    /// --allow-version-2) or back to version 1 (--to 1). The original is kept as FILE.v1.bak
    /// (FILE.v2.bak with --to 1)
    Migrate {
        #[arg(required = true)]
        files: Vec<PathBuf>,
        /// Write version 2 anyway: the editor, Markdown preview and web viewer cannot read it
        #[arg(long)]
        allow_version_2: bool,
        /// Write this version: 1 turns version 2 files back into version 1 (from the IDs, falling
        /// back to the stored hint)
        #[arg(long, value_name = "VERSION", value_parser = clap::value_parser!(u8).range(1..=2))]
        to: Option<u8>,
    },
    /// Check .sysmld files (files or folders, recursively; default the workspace)
    Check {
        paths: Vec<PathBuf>,
        /// Fail (exit 1) on warnings too
        #[arg(long)]
        strict: bool,
    },
}

#[derive(Subcommand, Debug)]
pub enum DiagramsAction {
    /// Write diagrams.toml from the existing .sysmld files (all, or those below FOLDER) or from a JSON list
    Init {
        folder: Option<String>,
        /// Take the entries from a JSON file ("-": stdin): an array of { path, kind, root, elements, lines, ... }, or an object with it as `diagrams`; an existing diagrams.toml keeps its other entries
        #[arg(long, value_name = "FILE", conflicts_with_all = ["folder", "force"])]
        from: Option<PathBuf>,
        /// Replace an existing diagrams.toml
        #[arg(long)]
        force: bool,
    },
    /// Check the listed diagrams against the list and the bar, without the editor
    Check {
        /// Only the diagrams whose path matches (`*` and `**`)
        patterns: Vec<String>,
    },
    /// Create or update all listed diagrams in one call: files, layout, check, save. Needs the project open in VS Code for the layout
    Build {
        /// Only the diagrams whose path matches (`*` and `**`)
        patterns: Vec<String>,
        /// Lay out every diagram again, not only those that miss the bar
        #[arg(long)]
        force: bool,
        /// Remove the nodes and lines that the list does not name; without this they are kept and reported
        #[arg(long)]
        remove_surplus: bool,
        /// Print a line for every diagram, not only for those that need attention
        #[arg(long)]
        all: bool,
        /// Lay out the nodes the user placed by hand, too
        #[arg(long)]
        replace_placed: bool,
        #[command(flatten)]
        server: ServerSel,
    },
}

impl Command {
    /// The `command` value of the envelope.
    pub fn name(&self) -> &'static str {
        match self {
            Command::ExtensionInit { name, .. } => name,
            Command::Parse { .. } => "parse",
            Command::Validate { .. } => "validate",
            Command::Check { .. } => "check",
            Command::Apply { .. } => "apply",
            Command::Fmt { .. } => "fmt",
            Command::Create { .. } => "create",
            Command::Index { .. } => "index",
            Command::Query { .. } => "query",
            Command::Rename { .. } => "rename",
            Command::Delete { .. } => "delete",
            Command::Set { .. } => "set",
            Command::Relate { .. } => "relate",
            Command::Diagram { .. } => "diagram",
            Command::Diagrams { .. } => "diagrams",
            Command::Tool { .. } => "tool",
            Command::Server { .. } => "server",
            Command::Mcp { .. } => "mcp",
            Command::Skills { .. } => "skills",
            Command::Init { .. } => "init",
            Command::Add { .. } => "add",
            Command::Remove { .. } => "remove",
            Command::Lock { .. } => "lock",
            Command::Sync { .. } => "sync",
            Command::Tree => "tree",
            Command::Export { .. } => "export",
            Command::Import { .. } => "import",
            Command::Project { .. } => "project",
            Command::Physical { .. } => "physical",
            Command::Model { .. } => "model",
        }
    }
}

/// The command tree: the derived commands plus `<name> init` for every registered extension. An
/// extension that has a command already (`physical`) gets `init` below it, another one gets a
/// command of its own.
pub fn command(reg: &[Box<dyn ProjectInit>]) -> clap::Command {
    let mut root = Cli::command();
    for ext in reg {
        let init = clap::Command::new("init")
            .about(ext.summary())
            .arg(
                Arg::new("force")
                    .short('f')
                    .long("force")
                    .action(ArgAction::SetTrue)
                    .help("Replace what an earlier init wrote: a file that differs, or a table of sysml.toml that nobody edited since"),
            )
            .arg(
                Arg::new("dry_run")
                    .short('n')
                    .long("dry-run")
                    .action(ArgAction::SetTrue)
                    .help("Show what would be written without writing"),
            );
        root = if root.find_subcommand(ext.name()).is_some() {
            root.mut_subcommand(ext.name(), |c| c.subcommand(init))
        } else {
            root.subcommand(
                clap::Command::new(ext.name())
                    .about(format!("Set up the extension `{}`", ext.name()))
                    .subcommand_required(true)
                    .arg_required_else_help(true)
                    .subcommand(init),
            )
        };
    }
    root
}

/// Parse the arguments. `<name> init` of an extension is taken before the derived parser sees it.
pub fn parse_from<I, T>(reg: &[Box<dyn ProjectInit>], args: I) -> Result<Cli, clap::Error>
where
    I: IntoIterator<Item = T>,
    T: Into<std::ffi::OsString> + Clone,
{
    let m = command(reg).try_get_matches_from(args)?;
    match extension_init(reg, &m) {
        Some(command) => Ok(Cli {
            format: *m.get_one("format").expect("has a default"),
            workspace: m.get_one("workspace").cloned(),
            no_project: m.get_flag("no_project"),
            library_path: m
                .get_many("library_path")
                .map(|v| v.cloned().collect())
                .unwrap_or_default(),
            quiet: m.get_flag("quiet"),
            command,
        }),
        None => Cli::from_arg_matches(&m).map_err(|e| e.format(&mut command(reg))),
    }
}

fn extension_init(reg: &[Box<dyn ProjectInit>], m: &ArgMatches) -> Option<Command> {
    let (group, sub) = m.subcommand()?;
    let ext = reg.iter().find(|e| e.name() == group)?;
    let ("init", init) = sub.subcommand()? else {
        return None;
    };
    Some(Command::ExtensionInit {
        name: ext.name(),
        force: init.get_flag("force"),
        dry_run: init.get_flag("dry_run"),
    })
}

fn key_value(s: &str) -> Result<String, String> {
    match s.split_once('=') {
        Some((k, _)) if !k.is_empty() => Ok(s.to_string()),
        _ => Err("expected KEY=VALUE".to_string()),
    }
}
