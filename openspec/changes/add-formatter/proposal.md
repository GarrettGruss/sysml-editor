## Why

There is no Format Document or Format on Save for `.sysml` and `.kerml` files, and the CLI verb `sysml format` calls a placeholder (`format_stub`) that returns its input. Editor and tool edits print tidy text for the lines they change, so hand-written and generated text drift apart (#778). `sysml check` cannot report that drift (#647) until a canonical printer exists.

## What Changes

- A formatter in `sysml-core` that changes only whitespace and line breaks and keeps every token, comment, doc body, textual representation body and quoted name. The rules come from the edit planner's printer and from measurements of the official models, with an example per rule (D230 to D232).
- One member per line, except for the short bodies the official models clearly prefer on one line (D231 rule 10). No blank lines are inserted between definitions, a recorded deviation from the wording of #778.
- Guarantees: a file with syntax errors is not formatted; the result parses to the same model with the same element IDs; formatting twice changes nothing (D233, D235).
- CLI `sysml fmt [PATHS] [--check] [--stdin]`, replacing `sysml format`, which stays as an alias (D238).
- LSP `textDocument/formatting` and `textDocument/rangeFormatting`, so Format Document, Format Selection and `editor.formatOnSave` work. The extension sets no `formatOnSave` default.
- Two extension commands: format every file of the current project, and list the files that would change (D238).
- `sysml check` reports a `format-drift` hint for files `sysml fmt` would change. `--strict` does not fail on it unless the project opts in (D239).
- The indent unit comes from the editor, from an optional `[format]` table of `sysml.toml`, or from the file itself (D237).

## Capabilities

### New Capabilities
- `formatter`: canonical layout rules, preservation guarantees, `sysml fmt`, LSP formatting, drift report.

## Impact

- New `crates/sysml-core/src/format/`; `crates/sysml-core/src/{lib,manifest,validate,check}.rs` and `edit/{text,requirement_parts}.rs`; `crates/sysml-cli`; `crates/sysml-ls/src/lib.rs`; `src/client/` and `package.json` (two commands); `schemas/cli.schema.json`; README and the `sysml-modeling` skill.
- JSON output of `sysml check` gains the severity `hint` and the count `hints`; `sysml format` output gains `skipped` and its `command` becomes `fmt`.
- Decisions D230 to D241. Milestone v0.14.0. Fixes #778 and #647.
