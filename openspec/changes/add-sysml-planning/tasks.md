# Tasks

Each numbered group is one pull request, except group 4, which is a period of normal work. Order: 1 to 4; groups 5 to 7 can run beside the pilot; 8 needs the result of the pilot and ends this change. Groups 9 and 10 are named here for the order, and are planned in the model then.

Before group 1: v0.14.0 is released, and OQ1, OQ2 and OQ4 of `design.md` are answered.

## 1. Conventions and library
Touches: `architecture/planning/` (new), `architecture/logical/CONVENTIONS.md`, `architecture/README.md`, `architecture/tools/requirements/`.
- [ ] 1.1 In the pull request that brings this change into the deploy branch, because CI runs `h_verify.py` since #1028: bring the requirements of this change into the model, as for every open change: prefix `PLN` for `planning` in `h_spec.py` and `h_verify.py`, map lines, `h_gen.py`. Verify: `h_verify.py` reports 0 problems (until then it stops with "a change adds a capability without a prefix")
- [ ] 1.2 `planning/library.sysml` with `ManagedRequirement`, `Decision`, `Task`, `Artifact`; `planning/SYSML_VERSION` (D262, D265, D266, D269, D273). Verify: `sysml check --strict` and `sysml physical check` on `architecture/` report nothing, with the released and with the built `sysml`
- [ ] 1.3 `planning/decisions.sysml` with D260 to D273 as short records, linked to the `planning` requirements. Verify: `sysml export requirements Decisions --format md` shows each with its links
- [ ] 1.4 A section "Planned work" in the conventions: status words, change of a requirement in force, decision, task, plan file, artifact, numbers, one example of each. Verify: the examples pass `sysml check --strict` in a scratch project

## 2. Planning script and CI
Touches: `architecture/tools/plan.py` (new) with tests, `.github/workflows/ci.yml`.
- [ ] 2.1 `plan.py list`, text and Markdown, with marked words (D268); by plan, with what is left of each (D264). Verify: a test on a small model with one open, one changed, one removed and one finished requirement
- [ ] 2.2 `plan.py check [--since REF]` with every rule of the spec. Verify: one test for each error of the requirements "End of a plan", "Tasks deliver requirements", "Decision records", "Evidence for done", "Errors in proposed changes" and "Errors in artifacts", and one model without errors
- [ ] 2.3 `plan.py since REF`. Verify: a test with two commits; run on the commit before b811ca71 and on b811ca71, and compare the answer with the diff of `openspec/specs` that this commit brought into the model
- [ ] 2.4 The script works on a temporary copy with the `sysml` of `SYSML_VERSION` (D269). Verify: `git status` is empty after each command, in a test
- [ ] 2.5 CI installs that release with `scripts/install.sh` and runs `plan.py check --since <base>` (`h_verify.py` already runs there since #1028). Verify: a pull request with a requirement without status fails, and is then closed

## 3. `cli` moves, and the skill
Touches: `architecture/logical/requirements/cli.sysml`, `openspec/specs/cli/` (deleted), `architecture/tools/requirements/`, two diagrams, `.claude/skills/sysml-planning/`, `CLAUDE.md`, `CONTRIBUTING.md`.
- [ ] 3.1 `h_gen.py`, `h_spec.py` and `h_verify.py` leave out capabilities that live in the model, and print which. Verify: `h_gen.py` leaves `cli.sysml` as it is; `h_verify.py` reports 0 problems for the others
- [ ] 3.2 Convert `cli.sysml` (D272) and delete `openspec/specs/cli`. Verify: a script finds the 12 requirements and 27 scenarios with unchanged text; no ID of a requirement changes in `ids.json`
- [ ] 3.3 Draw again the two `satisfaction/` diagrams that showed the generated links; `gen_diagram_list.py` leaves out open elements. Verify: `sysml diagrams check --project architecture` has no `FAIL`
- [ ] 3.4 The skill (D270). Verify: an agent that has only the skill plans, finishes and drops one invented change in a scratch copy; `plan.py check` passes after each step
- [ ] 3.5 `CLAUDE.md` (planning paragraph) and `CONTRIBUTING.md` ("Planning", checks before merging, who may merge a plan): `cli` is planned in the model, everything else in OpenSpec. Verify: the maintainer reviews the wording
- [ ] 3.6 `schemas/cli.schema.json` moves to `architecture/logical/requirements/cli/` with an `Artifact` in `cli.sysml`, and every code, test, script and text that names the old path follows (D273, OQ7). Verify: `git grep "schemas/cli.schema.json"` finds only the archive, the galleries and the `$id`; cargo and unit tests, `h_verify.py` and `verify_surfaces.py` pass

## 4. Pilot on `cli`
No pull request of its own. Every change of a `cli` requirement goes through the skill, at least two plans, three small changes and one drop (OQ5). One of the plans has a JSON schema that changes and one a mockup (D273).
- [ ] 4.1 For each change, a line in `architecture/planning/plans/pilot/notes.md`, the note of the plan file `pilot.sysml`: way (one pull request or plan), what `plan.py check` found, what was done by hand and went wrong, what the maintainer missed in the review. Verify: the file has a line for every merged change of `cli`
- [ ] 4.2 Two plans at the same time that touch `cli`. Verify: the note says what conflicted and how it was solved

## 5. Status, reason and values in document, matrix and tools (Rust)
Touches: `crates/sysml-core/src/tools/requirements_model.rs`, the element tools, `schemas/mcp-tools.schema.json`, goldens, the TypeScript reader of the same data, `docs/requirements-document.md`.
- [ ] 5.1 Read the values of `StatusInfo`, `Rationale`, `Issue` and of declared attributes; `sysml_get_element` returns them. Verify: unit tests, among them quotation marks and an annotation without values; contract test
- [ ] 5.2 Document and Markdown export show them. Verify: golden of a requirement with all of them, and an unchanged golden of one without
- [ ] 5.3 Matrix status "open", not counted. Verify: unit test with 12 satisfied requirements and one open
- [ ] 5.4 Document, export and element details list the artifacts of an element with role, status and path. Verify: golden with one artifact of each role

## 6. Requirements editor
Touches: `src/requirements/`, `src/webview/requirements/`.
- [ ] 6.1 Mark for open requirements, reason below the text, filter for open ones. Verify: view tests and a screenshot in the pull request
- [ ] 6.2 Current and proposed text side by side with marked words; each can be edited (D262). Verify: view tests; integration test that a typed quotation mark gives a valid file
- [ ] 6.3 An artifact opens from the requirement: text files in the editor, HTML in the browser, never inside a page of the extension. Verify: integration test for a schema and a mockup

## 7. Planned functions in the physical check
Touches: `crates/sysml-physical/src/check.rs`, `docs/`.
- [ ] 7.1 An open function needs no allocation; one with an allocation is a warning (D267). Verify: tests for the three scenarios of the spec; `sysml physical check` on `architecture/` is unchanged

## 8. Result of the pilot, and the plan for the commands
Touches: `architecture/planning/`.
- [ ] 8.1 Summary for the maintainer: what the notes of group 4 show, which rules and steps go, which commands are needed. Verify: the maintainer decides to go on, to change or to go back
- [ ] 8.2 Plan in the model, by the skill, for the crate `sysml-planning` with only those commands, the library and skill as part of the product, and the way in from the extension (D271). Verify: `plan.py check` passes and the maintainer approves the plan
- Its work is done as tasks of that plan, not of this file. When `sysml planning` is released, it replaces `plan.py`.

- [ ] 8.3 Archive this change (`openspec archive`). Verify: `openspec validate --all` lists `planning` among the specs. Groups 9 and 10 follow from a plan in the model

## 9. The other 22 capabilities, and `planning` (outline, not tracked here)
The pilot may change it. Needs a release with #1039 and groups 5 to 7. One pull request for each batch of about five capabilities (TBR), the diagram editor alone.
- Convert each batch as in 3.1 to 3.3, on a day without open changes to these capabilities. Verify: text unchanged by script, all checks of `architecture/README.md`.
- Open OpenSpec changes are finished and archived before their capability moves. Verify: `openspec list` shows none for the batch.

## 10. End of OpenSpec (outline, not tracked here)
- Delete `openspec/specs`, `openspec/config.yaml`, `h_gen.py`, `h_spec.py`, `h_verify.py`, `mapedit.py`, `map/`, `ids.tsv`, the six OpenSpec skills and the commands `opsx`; correct `CLAUDE.md`, `CONTRIBUTING.md`, the README files and the source of the acceptance case. Verify: no file outside `openspec/changes/archive` tells a reader to use OpenSpec, and CI is green.
- `openspec/changes/archive` stays with a line that says it is frozen. Verify: the decision numbers cited in the code are still found there.
