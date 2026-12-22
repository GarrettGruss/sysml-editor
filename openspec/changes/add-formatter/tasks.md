# Tasks

Each numbered group is sized for one agent PR and names the files it touches. Group 1 first; 2, 3 and 4 depend on 1 and do not overlap each other; 5 depends on 2 to 4. Decisions D230 to D241 are in design.md.

## 1. Formatter core (`sysml-core`)
- [ ] 1.1 `crates/sysml-core/src/format/` (`mod.rs`, `rules.rs`, `trivia.rs`): token and trivia rewrite, rules of D231, comment and body preservation (D232), `FormatOptions` (D237); remove `format_stub` from `crates/sysml-core/src/lib.rs`
- [ ] 1.2 Safety checks of D233 (syntax errors skipped, model, ID and token re-check) and range formatting (D234)
- [ ] 1.3 `crates/sysml-core/src/format/tests.rs`: one test per rule example, preservation cases, fixture round trip with element IDs and idempotence, planner parity (D230, D241); `[format]` table in `crates/sysml-core/src/manifest.rs` (`indent`, `check`)

## 2. CLI (`crates/sysml-cli`)
- [ ] 2.1 `sysml fmt [PATHS] [--check] [--stdin]` in `commands.rs`, `verbs.rs`, `args.rs`, `help.rs` replacing the stub call; JSON envelope; exit codes (D238); CLI tests
- [ ] 2.2 `format-drift` hint and `--no-format` in `check_cmd.rs`; `[format] check` levels; test that `--strict` does not change the exit code by default (D239)

## 3. Language server (`crates/sysml-ls`)
- [ ] 3.1 `documentFormattingProvider` and `documentRangeFormattingProvider` in `src/lib.rs`, minimal edits, read-only files return none (D240); tests in `tests/lsp.rs`

## 4. Extension and docs
- [ ] 4.1 Confirm the language client forwards formatting for `.sysml` and `.kerml` (`src/client/index.ts` document selector); integration test of Format Document and Format Selection in `test/` (one VS Code run at a time)
- [ ] 4.2 README formatting section, `sysml-modeling` skill and `skills` text (`sysml fmt` after writing text), CHANGELOG entry

## 5. Architecture model
- [ ] 5.1 Regenerate `architecture/physical/`, `architecture/.sysml/ids.json` and `architecture/allocations.sysml` for the new `format` module (allocate it to the editing component)
