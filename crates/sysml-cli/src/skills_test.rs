//! Every concrete `sysml ...` command line in the agent skills (`src/skills/*/SKILL.md`) must
//! parse against the real CLI, so the skills cannot drift from the flags (D136).

use clap::error::ErrorKind::{DisplayHelp, DisplayVersion};
use std::path::Path;

/// Split a command line into words, honouring single and double quotes.
fn words(line: &str) -> Vec<String> {
    let mut out = Vec::new();
    let mut cur = String::new();
    let mut quote: Option<char> = None;
    let mut any = false;
    for c in line.chars() {
        match quote {
            Some(q) if c == q => quote = None,
            Some(_) => cur.push(c),
            None if c == '\'' || c == '"' => {
                quote = Some(c);
                any = true;
            }
            None if c.is_whitespace() => {
                if any || !cur.is_empty() {
                    out.push(std::mem::take(&mut cur));
                    any = false;
                }
            }
            None => cur.push(c),
        }
    }
    if any || !cur.is_empty() {
        out.push(cur);
    }
    out
}

/// Concrete command lines: fenced code lines starting `sysml `, and inline code spans starting
/// `sysml ` that contain no placeholder (`<x>`, `...`, `|`, or an all-uppercase word such as NAME).
fn command_lines(text: &str) -> Vec<String> {
    let mut out = Vec::new();
    let mut fenced = false;
    for line in text.lines() {
        if line.trim_start().starts_with("```") {
            fenced = !fenced;
        } else if fenced {
            if line.starts_with("sysml ") {
                out.push(line.to_string());
            }
        } else {
            for (i, span) in line.split('`').enumerate() {
                let placeholder = span.contains('<')
                    || span.contains("...")
                    || span.contains('|')
                    || span.split_whitespace().any(|w| {
                        w.len() > 1 && w.chars().all(|c| c.is_ascii_uppercase() || c == '_')
                    });
                if i % 2 == 1 && span.starts_with("sysml ") && !placeholder {
                    out.push(span.to_string());
                }
            }
        }
    }
    out
}

#[test]
fn every_skill_command_parses() {
    let dir = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../src/skills");
    let mut checked = 0;
    for entry in std::fs::read_dir(&dir).expect("skills dir") {
        let skill = entry.unwrap().path().join("SKILL.md");
        let Ok(text) = std::fs::read_to_string(&skill) else {
            continue;
        };
        for line in command_lines(&text) {
            if let Err(e) =
                crate::args::parse_from(&crate::extension_init::registry(), words(&line))
            {
                if !matches!(e.kind(), DisplayHelp | DisplayVersion) {
                    panic!("{}: `{line}` does not parse: {e}", skill.display());
                }
            }
            checked += 1;
        }
    }
    assert!(
        checked >= 8,
        "found only {checked} command lines in the skills"
    );
}

#[test]
fn skill_command_extraction() {
    let t = "```\nsysml validate\nother\n```\nUse `sysml tool NAME --args JSON` or `sysml mcp status` and `sysml <command> -h`.";
    assert_eq!(command_lines(t), vec!["sysml validate", "sysml mcp status"]);
    assert_eq!(
        words("sysml tool x --args '{\"a\":\"b c\"}'"),
        vec!["sysml", "tool", "x", "--args", "{\"a\":\"b c\"}"]
    );
}
