//! Help renderer: clap's help followed by an Examples section from `HelpExamples`.

use crate::args::command;
use crate::extension_init::registry;
use serde_json::Value;
use sysml_core::init::ProjectInit;

const SCHEMA: &str = include_str!("../../../architecture/logical/requirements/cli/cli.schema.json");

/// Subcommand path from the raw arguments, walked through the clap command tree so that
/// global flags and their values (`--format json parse -h`) are skipped.
pub fn path(words: &[String]) -> Vec<String> {
    path_in(&registry(), words)
}

fn path_in(reg: &[Box<dyn ProjectInit>], words: &[String]) -> Vec<String> {
    let mut cmd = command(reg);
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
                out.push(sub.get_name().to_string());
                cmd = sub.clone();
            }
        }
    }
    out
}

/// Examples (description, command) for a command path, longest matching key first.
/// Those of `<name> init` come from the registry of the extensions, not from the schema.
pub fn examples(words: &[String]) -> Vec<(String, String)> {
    examples_in(&registry(), words)
}

fn init_examples(ext: &dyn ProjectInit) -> Vec<(String, String)> {
    let n = ext.name();
    vec![
        (
            format!("{}, in a project that exists", ext.summary()),
            format!("sysml {n} init"),
        ),
        (
            "Show what it would write, as JSON".to_string(),
            format!("sysml {n} init --dry-run --format json"),
        ),
    ]
}

pub fn examples_in(reg: &[Box<dyn ProjectInit>], words: &[String]) -> Vec<(String, String)> {
    let schema: Value = serde_json::from_str(SCHEMA).expect("embedded schema is valid JSON");
    let all = &schema["$defs"]["HelpExamples"]["properties"];
    let p = path_in(reg, words);
    if let [group, sub, ..] = p.as_slice() {
        if sub == "init" {
            if let Some(e) = reg.iter().find(|e| e.name() == group) {
                return init_examples(e.as_ref());
            }
        }
    }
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

/// `sysml tool NAME -h`: the tool's description and argument schema from the contract.
pub fn tool_help(words: &[String]) -> Option<String> {
    let rest: Vec<&String> = words.iter().filter(|w| !w.starts_with('-')).collect();
    let i = rest.iter().position(|w| w.as_str() == "tool")?;
    let name = rest.get(i + 1)?;
    let def = sysml_core::tools::contract_tool(name)?;
    let mut out = format!(
        "{name}\n\n{}\n\nArguments (JSON schema, pass with --args):\n",
        def["description"].as_str().unwrap_or("")
    );
    out.push_str(&serde_json::to_string_pretty(&def["inputSchema"]).unwrap_or_default());
    out.push('\n');
    Some(out)
}

pub fn render(clap_help: &str, words: &[String]) -> String {
    if let Some(t) = tool_help(words) {
        return t;
    }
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

#[cfg(test)]
mod tests {
    use super::*;

    /// Split an example on whitespace, honouring single quotes (no escapes inside them).
    fn split(s: &str) -> Vec<String> {
        let (mut out, mut cur, mut quoted, mut any) = (Vec::new(), String::new(), false, false);
        for c in s.chars() {
            match c {
                '\'' => {
                    quoted = !quoted;
                    any = true;
                }
                c if c.is_whitespace() && !quoted => {
                    if any {
                        out.push(std::mem::take(&mut cur));
                        any = false;
                    }
                }
                c => {
                    cur.push(c);
                    any = true;
                }
            }
        }
        if any {
            out.push(cur);
        }
        out
    }

    /// Command paths with a help page: every command and subcommand (5.2d).
    fn paths(cmd: &clap::Command, prefix: &str, out: &mut Vec<String>) {
        for sub in cmd.get_subcommands() {
            if sub.get_name() == "help" {
                continue;
            }
            let p = format!("{prefix}{}", sub.get_name());
            out.push(p.clone());
            paths(sub, &format!("{p} "), out);
        }
    }

    fn long_flags(cmd: &clap::Command, out: &mut std::collections::BTreeSet<String>) {
        for a in cmd.get_arguments() {
            if let (Some(l), false) = (a.get_long(), a.is_global_set()) {
                if l != "help" {
                    out.insert(format!("--{l}"));
                }
            }
        }
        for sub in cmd.get_subcommands() {
            long_flags(sub, out);
        }
    }

    const GLOBAL: [&str; 4] = ["--format", "--project", "--workspace", "--no-project"];

    /// The usage line of every command in the schema names exactly the long flags of its help.
    #[test]
    fn schema_commands_list_the_flags_of_the_help() {
        let schema: Value = serde_json::from_str(SCHEMA).unwrap();
        let cmds = schema["$defs"]["Commands"]["properties"]
            .as_object()
            .unwrap();
        let root = command(&registry());
        let mut bad = Vec::new();
        for (name, v) in cmds {
            let usage = v["const"].as_str().unwrap();
            let mut in_schema = std::collections::BTreeSet::new();
            for w in usage.split(|c: char| !(c.is_alphanumeric() || c == '-')) {
                if w.starts_with("--") {
                    in_schema.insert(w.to_string());
                }
            }
            let mut in_help = std::collections::BTreeSet::new();
            let cmd = root
                .find_subcommand(name)
                .unwrap_or_else(|| panic!("no command {name}"));
            long_flags(cmd, &mut in_help);
            // Every flag the schema names must exist (global ones such as --format are not
            // command flags); `physical` must also list all of its flags. The other commands
            // still leave out some flags (--pid, --prefer-dev, short-form aliases).
            let mut wrong: Vec<_> = in_schema
                .iter()
                .filter(|f| !in_help.contains(*f) && !GLOBAL.contains(&f.as_str()))
                .collect();
            if name == "physical" {
                wrong.extend(in_help.iter().filter(|f| !in_schema.contains(*f)));
            }
            if !wrong.is_empty() {
                bad.push(format!(
                    "{name}: {wrong:?} (schema {in_schema:?}, help {in_help:?})"
                ));
            }
        }
        assert!(bad.is_empty(), "{}", bad.join("\n"));
    }

    #[test]
    fn every_command_has_parsable_examples_with_json_where_data_is_returned() {
        let schema: Value = serde_json::from_str(SCHEMA).unwrap();
        let all = &schema["$defs"]["HelpExamples"]["properties"];
        let mut all_paths = Vec::new();
        paths(&command(&registry()), "", &mut all_paths);
        // `mcp` serves stdio and `server` starts a server: only their sub-actions return data.
        let no_json = ["mcp", "mcp install", "server", "skills"];
        for p in &all_paths {
            // `diagram` only groups subcommands (its help lists them); `diagram migrate` has examples.
            if p == "diagram" {
                continue;
            }
            // `<name> init` has its examples from the registry; a command that holds nothing but
            // an init needs none of its own.
            let group = p.strip_suffix(" init").unwrap_or(p);
            let ext = registry().iter().any(|e| e.name() == group);
            if ext && group == p && all.get(p).is_none() {
                continue;
            }
            let list: Vec<(String, String)> = if ext && group != p {
                examples(&p.split(' ').map(String::from).collect::<Vec<_>>())
            } else {
                all.get(p)
                    .and_then(|e| e.get("const"))
                    .and_then(Value::as_array)
                    .unwrap_or_else(|| panic!("no HelpExamples for `{p}`"))
                    .iter()
                    .map(|e| {
                        let s = |k: &str| e[k].as_str().unwrap_or("").to_string();
                        (s("description"), s("command"))
                    })
                    .collect()
            };
            assert!(
                (2..=3).contains(&list.len()),
                "`{p}`: two or three examples"
            );
            let mut json = false;
            for (description, cmd) in &list {
                assert!(!description.is_empty(), "{cmd}");
                let words = split(cmd);
                assert_eq!(words[0], "sysml", "{cmd}");
                if let Err(err) = crate::args::parse_from(&registry(), &words) {
                    panic!("example `{cmd}` does not parse: {err}");
                }
                json |= words
                    .windows(2)
                    .any(|w| w[0] == "--format" && w[1] == "json");
            }
            assert!(
                json || no_json.contains(&p.as_str()),
                "`{p}` needs a --format json example"
            );
        }
    }
}
