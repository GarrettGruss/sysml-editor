## Why

Agents spend about 125 CLI calls building one model, because every element is one `sysml create` or `sysml tool` call. A model of about 300 lines could be written in a few file writes. The rule "edit the model only through the tools, not by writing .sysml text" forces the slow path for new content, where the tools add the least value.

## What Changes

- New default for new content: agents write SysML text directly (packages, definitions, usages, connections, flows, messages, requirements, DoDAF metadata tags) and then run one check (D158).
- Add `sysml check [files...] [--dodaf] [--format json|text]` to the Rust CLI in `sysml-core`: parse, resolve, run the editor's semantic rules, optionally the DoDAF plan, and print one compact problem list with file:line:col, code, message and fix hint; exit codes 0, 1, 2 (D159, D160).
- Define how `check` and the `ids.json` reconciler interact, and what a rename done in text does (D161).
- Keep the tools for refactors: rename, delete with impact, move, export, `redefine_feature`, diagrams and live UI (D162).
- Add `sysml apply --ops <file.json>` to run many tool operations in one call and one transaction, all or nothing, for agents without file write access (D163).
- Live editor: files changed on disk reload; the per-edit save rule is replaced by "run `sysml check` after writing" (D164).
- Rule change in every place that says to edit only through the tools (D165).
- Rewrite the `sysml-modeling` and `sysml-dodaf` skills for text first, with a compact SysML pattern cheat-sheet for DoDAF tags (D166).
- Acceptance: the `one-liner` case measures call count; target under about 15 calls with the same grade (D167).

## Capabilities

### New Capabilities
- `text-first-authoring`: the check workflow, the transactional apply, ID behaviour and the rule wording.

### Modified Capabilities
- `cli`: adds `check` and `apply` verbs.
- `agent-integration`: server instructions and skills say to write new content as text.

## Impact

- `crates/sysml-core` (check, apply), the CLI crate, `src/skills/instructions.ts`, `src/skills/sysml-modeling/SKILL.md`, `src/skills/sysml-dodaf/SKILL.md`, the regenerated `src/skills/bundle.generated.ts`, `CLAUDE.md`, `README.md`, `docs/agents.md`, `test/acceptance/cases/one-liner`, `schemas/cli.schema.json`.
- Builds on the v0.9.0 Rust core, language server and `ids.json`. Depends on `rewrite-language-server`.
