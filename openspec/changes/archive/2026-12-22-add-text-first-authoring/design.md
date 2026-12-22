# Design

## Context

In v0.9.0 the CLI runs without VS Code and shares the core with the language server. The `sysml-acceptance` one-liner case needs about 125 calls because the tool surface is one element per call. Text is the native format of the model and an agent writes it well in bulk. Decision numbers continue after D157 (`add-logical-physical-model`).

## Decisions

### D158: Write new content as SysML text, then check
For new content the agent writes `.sysml` files (several elements per write), then runs `sysml check`. The tools stay the way to change existing content where a text edit is risky (D162).

### D159: `check` is a new verb, not a flag on `validate`
`sysml validate` reports parse and resolution diagnostics for CI. `check` adds the editor's semantic rules (including "a usage must not change a feature it inherits from its definition"), the optional DoDAF plan, and fix hints, over named files or the workspace. A new verb keeps `validate` output and exit codes stable; `check` reuses the same diagnostics code and `validate` stays a subset.
Alternative: `validate --rules --dodaf`. Rejected: it changes the meaning of an existing, documented command.

### D160: Output and exit codes
`sysml check [files...] [--dodaf] [--format json|text]`. Files default to the whole workspace; named files are checked in the context of the whole workspace so references resolve. Text format prints one line per problem: `path:line:col severity code message (hint: ...)`, sorted by file and position, with a count line. JSON uses the existing cli envelope with problems in `diagnostics`. Exit 0: no errors (warnings allowed). Exit 1: one or more errors. Exit 2: usage error (bad arguments, an unknown file, a malformed operation list). Exit 3: I/O or internal error, as for every command (`ExitCodes`). Exit 4: no server could be chosen (`apply` only). With `--dodaf` the plan gaps are reported as problems with a `dodaf.` code prefix and severity warning, so gaps do not fail a check (see Q2).

### D161: IDs and renames in text
The `ids.json` reconciler matches elements across text edits by qualified name. `check` runs the reconciler, so new elements get IDs and unchanged names keep theirs; JSON output reports counts (kept, added, orphaned). A rename done in text looks like one removed and one added element: the old ID is orphaned and the new element gets a new ID, so diagrams and references by ID lose the link. If the content hash matches exactly one orphan in the same file, `check` reports a probable rename with a hint to use `sysml rename`, and does not move the ID on its own. Recommendation: renames go through `sysml rename`, which rewrites references and keeps IDs.

### D162: Tools remain for refactors
`rename`, `delete` with impact, move, export, `redefine_feature`, diagram tools and the live UI tools are unchanged.

### D163: `sysml apply --ops <file.json>`
The file holds a list of `{ "tool": NAME, "args": {...} }`. All operations run in one transaction against one snapshot: each sees the result of the previous one, and any failure rolls back all, writes nothing, and reports the index and error. Success writes all files together, reconciles IDs once and prints the `check` problem list. It is for agents without file write access (`--ops -` reads stdin). With a live workspace server it goes to the server as one `sysml/applyOps` request (so it plans on open buffers and the editor applies it once); otherwise it runs on the files on disk. The IDs the operations minted or kept are the ones stored. The headless write is best-effort all-or-nothing: if a rename fails the originals are restored; if anything fails after files were written the result says `written: true` and exits 3.

### D164: Live editor reloads, per-edit save rule replaced
The editor watches workspace files and reloads a changed file into the model, the tree and open diagrams without a prompt, unless the open document has unsaved edits (then it keeps the buffer and shows a conflict notice). "Every edit is saved at once" stays true for UI and tool edits; for agents the instruction becomes "run `sysml check` after writing". Diagram layout rules are unchanged.

### D165: Rule wording to change
Replace "edit the model only through the tools, not by writing .sysml text" with "write new content as SysML text, then run `sysml check`; use the tools for refactors (rename, delete, move, redefine)". Places in v0.9.0 found by grep:
- `src/skills/instructions.ts` line 6 (MCP server instructions) and line 8 (save rule).
- `src/skills/sysml-modeling/SKILL.md` (intro line 19, "Edit the model" section, the "saved at once" bullet at line 59).
- `src/skills/sysml-dodaf/SKILL.md` line 17.
- `src/skills/bundle.generated.ts` (regenerate; never edit by hand).
- `CLAUDE.md` line 20 ("saved at once" rule) and its agents section.
- `README.md` line 151 (agents paragraph) and `docs/agents.md` line 123 ("One edit, saved at once") and line 215 (skills section).
- `.claude/skills/sysml-acceptance/SKILL.md` builder brief, if it carries tool-only wording.
Task 5.1 repeats the grep before editing, since later changes may add more.

### D166: Skills rewritten
`sysml-modeling`: read the tree, write text, `sysml check`, fix by the hints, then tools for refactors. `sysml-dodaf`: tag with metadata written inline. A cheat-sheet of about 40 lines lists the SysML patterns per DoDAF view (capability, performer, activity, exchange, requirement, tag annotation syntax) taken from the DoDAF library.

### D167: Acceptance measure
The `one-liner` case records tool and CLI call count. Target: under about 15 calls with the same grader result as the v0.9.0 baseline (about 125 calls). Information only, as D91.

## Open questions

- Q1: Is a formatter needed? `sysml format` exists in v0.9.0. Decide whether agents run it after writing (stable layout, clean diffs) or `check` reports formatting drift as info.
- Q2: How strict is `check` by default: do warnings or DoDAF gaps fail it, and is a `--strict` flag enough?
- Q3: Partial files mid-write: `check` runs only on explicit call (agents write whole files), but the live editor may reload a half-written file. Candidate: debounce the reload and keep the last good model while a file has syntax errors.

## Risks

- Text edits can break references or diagram links; `check` and D161 limit this.
- Agents may skip `check`; the instructions and skills state it as the last step.
