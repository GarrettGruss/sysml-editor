//! Print the diagnostics of each file given on the command line (or listed one per line on
//! stdin when there are none) as JSON lines, validated alone on top of the embedded standard
//! library. Used by `scripts/compare-diagnostics.ts` to compare against the TypeScript validator.

use std::io::BufRead;
use sysml_core::model::ElementTree;
use sysml_core::parser::{parse_with, Dialect};
use sysml_core::validate::validate_document;
use sysml_core::workspace::Workspace;

fn esc(s: &str) -> String {
    let mut out = String::from("\"");
    for c in s.chars() {
        match c {
            '"' => out.push_str("\\\""),
            '\\' => out.push_str("\\\\"),
            '\n' => out.push_str("\\n"),
            '\r' => out.push_str("\\r"),
            '\t' => out.push_str("\\t"),
            c if (c as u32) < 0x20 => out.push_str(&format!("\\u{:04x}", c as u32)),
            c => out.push(c),
        }
    }
    out.push('"');
    out
}

fn main() {
    let mut files: Vec<String> = std::env::args().skip(1).collect();
    if files.is_empty() {
        files = std::io::stdin()
            .lock()
            .lines()
            .map_while(Result::ok)
            .collect();
    }
    let mut ws = Workspace::with_embedded_library();
    for f in files {
        let Ok(text) = std::fs::read_to_string(&f) else {
            continue;
        };
        let ext = f.rsplit('.').next().unwrap_or("");
        let parsed = parse_with(&text, Dialect::from_extension(ext));
        let clean = parsed.is_clean();
        let uri = format!("file://{f}");
        let diags = if clean {
            ws.set_document(&uri, ElementTree::build(&parsed.cst));
            let d = validate_document(&ws, &uri, &text, &parsed.errors);
            ws.remove_document(&uri);
            d
        } else {
            Vec::new()
        };
        let items: Vec<String> = diags
            .iter()
            .map(|d| {
                format!(
                    "{{\"code\":{},\"severity\":{},\"message\":{},\"line\":{},\"column\":{},\"endLine\":{},\"endColumn\":{}}}",
                    esc(&d.code),
                    esc(d.severity.as_str()),
                    esc(&d.message),
                    d.start.line,
                    d.start.column,
                    d.end.line,
                    d.end.column
                )
            })
            .collect();
        println!(
            "{{\"file\":{},\"clean\":{},\"diagnostics\":[{}]}}",
            esc(&f),
            clean,
            items.join(",")
        );
    }
}
