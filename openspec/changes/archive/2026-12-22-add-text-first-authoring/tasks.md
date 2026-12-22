# Tasks

## 1. Check verb. Files: `crates/sysml-core`, CLI crate, `schemas/cli.schema.json`
- [x] 1.1 Implement `sysml check` over files or workspace with semantic rules and fix hints (D159, D160)
- [x] 1.2 Add `--dodaf` plan problems and exit codes 0, 1, 2; test each (D160)
- [x] 1.3 Run the ID reconciler from check and report kept, added, orphaned, probable rename (D161)

## 2. Apply verb
- [x] 2.1 Implement `sysml apply --ops <file|->` as one all-or-nothing transaction (D163)
- [x] 2.2 Tests: success, failure at operation k rolls back, later operations see earlier results

## 3. Live editor
- [x] 3.1 Reload files changed on disk; conflict notice when the buffer is dirty (D164) (done: src/client/sync-open-documents.ts, #874)
- [x] 3.2 Keep the last good model while a file has syntax errors (Q3) (done: server-index keeps the last good model)

## 4. Skills and cheat-sheet
- [x] 4.1 Rewrite `sysml-modeling` and `sysml-dodaf` for text first (D166)
- [x] 4.2 Add the DoDAF tag pattern cheat-sheet; regenerate `bundle.generated.ts`

## 5. Rule wording
- [x] 5.1 Re-run the grep for "only through the" tools wording and "not by writing .sysml text"; update every place in D165

## 6. Acceptance and docs
- [x] 6.1 Run the `one-liner` case, record call count against the 125 baseline (D167) (done: the one-liner and later cases have been run)
- [x] 6.2 Update `docs/agents.md`, `README.md`, `CLAUDE.md`; resolve Q1 to Q3 (docs and CLAUDE.md done) (Q1 to Q3 resolved: check reports format-drift, warnings do not fail it, `--strict` exists)
