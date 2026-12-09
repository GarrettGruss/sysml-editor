//! Argument definitions, matching `Commands` in schemas/cli.schema.json.

use clap::{ArgGroup, Args, Parser, Subcommand, ValueEnum};
use std::path::PathBuf;

#[derive(Parser, Debug)]
#[command(name = "sysml", version, about = "SysML v2 command line tool")]
pub struct Cli {
    /// Output format
    #[arg(long, value_enum, default_value = "text", global = true)]
    pub format: Format,
    /// Workspace folder (default: current directory)
    #[arg(long, value_name = "DIR", global = true)]
    pub workspace: Option<PathBuf>,
    /// Suppress text output on stdout
    #[arg(short, long, global = true)]
    pub quiet: bool,
    #[command(subcommand)]
    pub command: Command,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, ValueEnum)]
pub enum Format {
    Text,
    Json,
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
    /// Format files
    Format {
        files: Vec<PathBuf>,
        /// Exit 1 when a file would change
        #[arg(long, conflicts_with = "write")]
        check: bool,
        /// Write changes in place
        #[arg(long)]
        write: bool,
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
        /// Serve on a local socket
        #[arg(long, value_name = "PATH")]
        socket: Option<PathBuf>,
        /// Log level
        #[arg(long, value_name = "LEVEL")]
        log_level: Option<String>,
        #[command(subcommand)]
        sub: Option<ServerSub>,
    },
    /// Run the MCP server on stdio for an agent
    Mcp {
        #[command(flatten)]
        server: ServerSel,
        /// Treat the workspace as trusted when running headless (write tools are refused otherwise)
        #[arg(long, env = "SYSML_WORKSPACE_TRUSTED")]
        trust: bool,
        #[command(subcommand)]
        sub: Option<McpSub>,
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
    /// Migrate diagram files to version 2 (stable IDs); the original is kept as FILE.v1.bak
    Migrate {
        #[arg(required = true)]
        files: Vec<PathBuf>,
    },
}

impl Command {
    /// The `command` value of the envelope.
    pub fn name(&self) -> &'static str {
        match self {
            Command::Parse { .. } => "parse",
            Command::Validate { .. } => "validate",
            Command::Format { .. } => "format",
            Command::Rename { .. } => "rename",
            Command::Delete { .. } => "delete",
            Command::Set { .. } => "set",
            Command::Relate { .. } => "relate",
            Command::Diagram { .. } => "diagram",
            Command::Tool { .. } => "tool",
            Command::Server { .. } => "server",
            Command::Mcp { .. } => "mcp",
        }
    }
}

fn key_value(s: &str) -> Result<String, String> {
    match s.split_once('=') {
        Some((k, _)) if !k.is_empty() => Ok(s.to_string()),
        _ => Err("expected KEY=VALUE".to_string()),
    }
}
