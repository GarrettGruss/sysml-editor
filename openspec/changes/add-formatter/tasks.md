# Tasks

Each numbered group is one agent PR and names the files it touches. Do them in the stated order; 3 and 4 depend on 2 only and do not overlap; 5 depends on 4. Decisions D230 to D241 are in design.md. Every PR regenerates `architecture/physical/` and `architecture/.sysml/ids.json`; group 1 allocates the new module in `architecture/allocations.sysml` to the source formatter component.

## 1. Formatter core: spacing, indent, comments (`sysml-core`)
- [x] 1.1 `crates/sysml-core/src/format/` (`mod.rs`, `rules.rs`, `trivia.rs`): rules 1 to 9 and 11 to 14 of D231, comments and bodies (D232), indent option (D236, D237)
- [x] 1.2 Syntax error skip and the token and tree check (D233); `detect_indent_unit` skips comment lines (D237)
- [x] 1.3 `format/tests.rs`: rule examples, comment positions, line endings, KerML, all fixtures with IDs and a second run (D241)

## 2. Formatter core: one member per line and planner parity (`sysml-core`)
- [x] 2.1 Rule 10 of D231 with the kept forms; tests per form; fixture run again
- [x] 2.2 Planner parity test and the planner fix in `edit/requirement_parts.rs` (D230)
- [x] 2.3 `[format]` table (`indent`, `check`) in `crates/sysml-core/src/manifest.rs` (D237, D239)

## 3. CLI (`crates/sysml-cli`, `schemas/cli.schema.json`)
- [x] 3.1 `sysml fmt` with the `format` alias in `args.rs`, `commands.rs`, `help.rs`; scope and folders, `--stdin`, envelope, exit codes (D238); remove `format_stub` from `crates/sysml-core/src/lib.rs`
- [x] 3.2 IDs reconciled before and after the write (D235); test with a rename by hand
- [x] 3.3 `Hint` severity in `crates/sysml-core/src/validate.rs` and `check.rs`; `format-drift` in `check_cmd.rs`; `--strict` unchanged by hints (D239)

## 4. Language server (`crates/sysml-ls`)
- [x] 4.1 Two providers in `src/lib.rs`, edits for changed lines, range filter, no edits for files that are not the project's own (D234, D240); tests in `tests/lsp.rs`
- [x] 4.2 Request `sysml/format` for a whole project (D238); test with an open buffer and a file with a syntax error

## 5. Extension (`src/client/`, `src/extension.ts`, `package.json`, `test/integration/`)
- [x] 5.1 `sysml.formatProject` and `sysml.listUnformattedFiles` in a new `src/client/format-commands.ts` (+ test), registered in `src/extension.ts` and `package.json` (D238)
- [x] 5.2 Integration test of both commands, Format Document, Format Selection and `editor.formatOnSave` for `.sysml` and `.kerml` (the client's document selector in `src/client/index.ts` already covers both)

## 6. Docs
- [x] 6.1 README formatting section, `src/skills/sysml-modeling/SKILL.md` (`sysml fmt` after writing text) with `src/skills/bundle.generated.ts`, `architecture/` logical action `sysml format` renamed to `sysml fmt` (the repo keeps no CHANGELOG)
