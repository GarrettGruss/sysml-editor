## Why

There is no Format Document, Format on Save or `sysml fmt` for `.sysml` and `.kerml` files. The server advertises no formatting provider, and `sysml-core` has only a placeholder (`format_stub`, which the CLI's internal `format` helper calls and which returns its input). Editor and tool edits print tidy text for the lines they change, so hand-written and generated text drift apart (#778). `sysml check` cannot report that drift (#647) until a canonical printer exists.

## What Changes

- A formatter in `sysml-core` that rewrites only layout (indentation, spacing, blank lines, trailing whitespace) and keeps every token, comment, doc comment, metadata body, textual representation body and quoted name byte for byte. The rules are derived from the edit planner's printer and from the official fixtures, with a before and after example per rule (design D230 to D236).
- Guarantees: a file with syntax errors is not formatted; the formatted file parses to the same model with the same element IDs; formatting twice changes nothing.
- CLI `sysml fmt [PATHS] [--check]`, LSP `textDocument/formatting` and `textDocument/rangeFormatting`, so Format Document, Format Selection and `editor.formatOnSave` work.
- `sysml check` reports a `format-drift` hint for files that `sysml fmt` would change, with a fix hint. `--strict` does not fail on it unless the project opts in (D239), so existing CI does not break.
- Indent size and tabs come from the editor's formatting options in the LSP, and from an optional `[format]` table of `sysml.toml` for the CLI (D237).

## Capabilities

### New Capabilities
- `formatter`: canonical layout rules, preservation guarantees, `sysml fmt`, LSP formatting, drift diagnostic.

## Impact

- New `crates/sysml-core/src/format/` module (replaces `format_stub` in `lib.rs`), `crates/sysml-cli` (`fmt` verb and `check_cmd.rs`), `crates/sysml-ls/src/lib.rs` (capabilities and two requests), `crates/sysml-core/src/manifest.rs` (`[format]`), `package.json` setting description, README and the sysml-modeling skill.
- The edit planner is not rewritten: its printer is the source of the rules, and a parity test keeps both printing the same text for a new element (D230).
- Decisions D230 to D241. Milestone v0.14.0. Fixes #778 and #647.
