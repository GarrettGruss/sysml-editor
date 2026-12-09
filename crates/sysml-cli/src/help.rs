//! Help renderer: clap's help followed by an Examples section from `HelpExamples`.

use clap::CommandFactory;
use serde_json::Value;

const SCHEMA: &str = include_str!("../../../schemas/cli.schema.json");

/// Subcommand path from the raw arguments, walked through the clap command tree so that
/// global flags and their values (`--format json parse -h`) are skipped.
pub fn path(words: &[String]) -> Vec<String> {
    let mut cmd = crate::args::Cli::command();
    let mut out = Vec::new();
    let mut skip_value = false;
    for w in words {
        if skip_value {
            skip_value = false;
        } else if let Some(long) = w.strip_prefix("--") {
            if !long.contains('=') {
                skip_value = cmd
                    .get_arguments()
                    .any(|a| a.get_long() == Some(long) && a.get_action().takes_values());
            }
        } else if !w.starts_with('-') {
            if let Some(sub) = cmd.find_subcommand(w) {
                out.push(w.clone());
                cmd = sub.clone();
            }
        }
    }
    out
}

/// Examples (description, command) for a command path, longest matching key first.
pub fn examples(words: &[String]) -> Vec<(String, String)> {
    let schema: Value = serde_json::from_str(SCHEMA).expect("embedded schema is valid JSON");
    let all = &schema["$defs"]["HelpExamples"]["properties"];
    let p = path(words);
    let p: Vec<&str> = p.iter().map(String::as_str).collect();
    for n in (1..=p.len().min(2)).rev() {
        if let Some(list) = all
            .get(p[..n].join(" "))
            .and_then(|e| e.get("const"))
            .and_then(Value::as_array)
        {
            return list
                .iter()
                .map(|e| {
                    (
                        e["description"].as_str().unwrap_or("").to_string(),
                        e["command"].as_str().unwrap_or("").to_string(),
                    )
                })
                .collect();
        }
    }
    Vec::new()
}

pub fn render(clap_help: &str, words: &[String]) -> String {
    let ex = examples(words);
    let mut out = clap_help.trim_end().to_string();
    out.push('\n');
    if !ex.is_empty() {
        out.push_str("\nExamples:\n");
        for (desc, cmd) in ex {
            out.push_str(&format!("  {desc}\n    {cmd}\n\n"));
        }
        out.truncate(out.trim_end().len());
        out.push('\n');
    }
    out
}
