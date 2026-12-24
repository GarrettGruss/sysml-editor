# Tasks

Each numbered group is one pull request, except group 4, which is a period of normal work. Order: 1, 2a, 2, 5a, 3, 4; groups 5 to 7 can run beside the pilot; 8 needs the result of the pilot and ends this change. Groups 9 and 10 are named here for the order, and are planned in the model then.

Before group 1: v0.14.0 is released. The open questions of `design.md` were answered on 2026-12-23.

## 1. Conventions and library
Touches: `architecture/planning/` (new), `architecture/logical/CONVENTIONS.md`, `architecture/README.md`, `architecture/tools/requirements/`.
- [x] 1.1 In the pull request that brings this change into the deploy branch, because CI runs `h_verify.py` since #1028: bring the requirements of this change into the model, as for every open change: prefix `PLN` for `planning` in `h_spec.py` and `h_verify.py`, map lines, `h_gen.py`. Verify: `h_verify.py` reports 0 problems (until then it stops with "a change adds a capability without a prefix")
- [x] 1.2 `planning/library.sysml` with `Artifact`; `planning/SYSML_VERSION` (D269, D273). Verify: `sysml check --strict` and `sysml physical check` on `architecture/` report nothing, with the released and with the built `sysml`
- [x] 1.3 `docs/adr/README.md` with form, status words, numbers and when an ADR is written (at most 60 lines, TBR), and the first one: `docs/adr/1042-sysml-planning.md`, made from `design.md` of this change (D265); need and scope from `proposal.md` go into issue #1042 (D266). Verify: the ADR has every decision D260 to D275 with what was rejected; `design.md` then only points to it
- [x] 1.4 A section "Planned work" in the conventions: status words, new, changed and removed requirement, what git is used for (with the commands), issue and `Rationale`, artifact, numbers, scenario, one example of each (D262 to D266, D274). Verify: the examples pass `sysml check --strict` in a scratch project

## 2a. Extensions register their `init` (D275)
Touches: `crates/sysml-core` (interface and writer), `crates/sysml-cli` (registration, commands, help), `crates/sysml-physical`, `src/client/project-commands.ts`, `schemas/cli.schema.json`, `docs/`, README. Does not depend on group 2.
- [x] 2a.1 The interface in the core: an extension plans steps, the core writes them, all or none, never over a file that differs. Verify: unit tests with an extension made for the test: new file, same file, file that differs, table that is there, error in one of two plans, dry run
- [x] 2a.2 `sysml init` runs the registered extensions that fit, with `--with`, `--without` and `--dry-run`; `sysml <extension> init` runs one in a project that exists. Verify: CLI tests; the JSON answer lists the steps of each extension and agrees with the schema; `sysml init` where a `sysml.toml` is names the init commands
- [x] 2a.3 `sysml physical init` writes `[physical]` with the languages and source folders that it found. Verify: tests with a Rust, a TypeScript, a Python project, a mixed one and one without code; `sysml physical extract` then works without editing the table
- [x] 2a.4 The requirements for it in the specs of this change (`project-manifest`, `physical-model`, `planning`) and in the model. Verify: `h_verify.py` reports 0 problems
- [x] 2a.5 `--with physical` without source code writes a table to complete; `--force` keeps what a person wrote; `sysml <name> init` and its help come from the registry. Verify: CLI tests; the test extension `second` runs as a command with no other change

## 2. Planning script and CI
Touches: `architecture/tools/plan.py` (new) with tests, `.github/workflows/ci.yml`.
- [x] 2.1 `plan.py list`, text and Markdown, by issue, and the ADRs that are `proposed` (D268). Verify: a test on a small model with one open and one finished requirement, one open scenario and one ADR
- [x] 2.2 `plan.py check [--since REF]` with every rule of the spec. Verify: one test for each error of the requirements "Open requirements name their issue", "Errors in decision records", "Evidence for done", "Errors in the words of planning" and "Errors in artifacts", and one model without errors
- [x] 2.3 The script works on a temporary copy with the `sysml` of `SYSML_VERSION` (D269). Verify: `git status` is empty after each command, in a test
- [x] 2.4 CI installs that release with `scripts/install.sh` and runs `plan.py check --since <base>` (`h_verify.py` already runs there since #1028). Verify: a pull request with a requirement without status fails, and is then closed

## 5a. Scenarios in document and matrix, before group 3
Touches: `crates/sysml-core/src/tools/requirements_model.rs`, the matrix, `src/requirements/`, `src/webview/requirements/`, goldens, `docs/requirements-document.md`.
- [x] 5a.1 Document, export and tool answer hold the verification cases inside a requirement with text, method and test; the editor shows and edits them (D274). Verify: golden with one case inside and one in another package; view test; integration test that an edited text is saved
- [x] 5a.2 Matrix status "no method", in summary and filters. Verify: unit tests with the method on the case, on its definition and missing; the goldens of the DoDAF example are read again, and each changed row is explained in the pull request

## 3. `cli` moves, and the skill
Touches: `architecture/logical/requirements/cli.sysml`, `openspec/specs/cli/` (deleted), `architecture/tools/requirements/`, two diagrams, `.claude/skills/sysml-planning/`, `CLAUDE.md`, `CONTRIBUTING.md`.
- [x] 3.1 `h_gen.py`, `h_spec.py` and `h_verify.py` leave out capabilities that live in the model, and print which. Verify: `h_gen.py` leaves `cli.sysml` as it is; `h_verify.py` reports 0 problems for the others
- [x] 3.2 Convert `cli.sysml` with a script that the other capabilities use later (D272, D274) and delete `openspec/specs/cli`. Verify: the 12 requirements and 27 scenarios have unchanged text and numbers; every scenario is a verification case of its requirement; no ID of a requirement changes in `ids.json`; the matrix shows no requirement of `cli` as "covered" by a case without a test
- [x] 3.3 Draw again the two `satisfaction/` diagrams that showed the generated links; `gen_diagram_list.py` leaves out open elements. Verify: `sysml diagrams check --project architecture` has no `FAIL`
- [x] 3.4 The skill in `src/skills/sysml-planning/`, general, and the crate `sysml-planning` with `init`, registered as in 2a (D270, D275); this repository gets its copy by `sysml planning init`. Verify: `sysml init` in an empty git repository writes the skill at its root; an agent that has only the skill proposes, finishes and drops one invented change of each kind (new, changed, removed) in a scratch clone, and the drop gives back the exact earlier model; `plan.py check` passes after each step
- [ ] 3.5 `CLAUDE.md` (planning paragraph) and `CONTRIBUTING.md` ("Planning", checks before merging, who may merge a proposal, `docs/adr`): `cli` is planned in the model, everything else in OpenSpec. Verify: the maintainer reviews the wording
- [x] 3.6 `schemas/cli.schema.json` moves to `architecture/logical/requirements/cli/` with an `Artifact` in `cli.sysml`, and every code, test, script and text that names the old path follows (D273, OQ7). Verify: `git grep "schemas/cli.schema.json"` finds only the archive, the galleries and the `$id`; cargo and unit tests, `h_verify.py` and `verify_surfaces.py` pass

## 4. Pilot on `cli`
No pull request of its own. Every change of a `cli` requirement goes through the skill, at least two in several pull requests with an ADR, three small changes and one drop (OQ5). At least one changes the text of a requirement in force, one change has a JSON schema and one a mockup (D273).
- [ ] 4.1 For each change, a file in `docs/adr/1042-sysml-planning/pilot/` (`<issue or pull request>-<name>.md`): way (one pull request or several), what `plan.py check` found, what was done by hand and went wrong, what the maintainer missed in the review. Verify: the folder has a file for every merged change of `cli`
- [ ] 4.2 Two proposals at the same time that touch `cli`. Verify: the note says what conflicted and how it was solved

## 5. Status, reason and values in document, matrix and tools (Rust)
Touches: `crates/sysml-core/src/tools/requirements_model.rs`, the element tools, `schemas/mcp-tools.schema.json`, goldens, the TypeScript reader of the same data, `docs/requirements-document.md`.
- [x] 5.1 Read the values of `StatusInfo`, `Rationale`, `Issue` and of declared attributes; `sysml_get_element` returns them. Verify: unit tests, among them quotation marks and an annotation without values; contract test
- [x] 5.2 Document and Markdown export show them. Verify: golden of a requirement with all of them, and an unchanged golden of one without
- [x] 5.3 Matrix status "open", not counted. Verify: unit test with 12 satisfied requirements and one open
- [x] 5.4 Document, export and element details list the artifacts of an element with role, status and path. Verify: golden with one contract and one design

## 6. Requirements editor
Touches: `src/requirements/`, `src/webview/requirements/`.
- [x] 6.1 Mark for open requirements, reason below the text, filter for open ones. Verify: view tests and a screenshot in the pull request
- [x] 6.2 An artifact opens from the requirement: text files in the editor, HTML in the browser, never inside a page of the extension. Verify: integration test for a schema and a mockup

## 7. Planned functions in the physical check
Touches: `crates/sysml-physical/src/check.rs`, `docs/`.
- [x] 7.1 An open function needs no allocation; one with an allocation is a warning (D267). Verify: tests for the three scenarios of the spec; `sysml physical check` on `architecture/` is unchanged

## 8. Result of the pilot, and the plan for the commands
Touches: `architecture/planning/`.
- [ ] 8.1 Summary for the maintainer: what the notes of group 4 show, which rules and steps go, which commands are needed. Verify: the maintainer decides to go on, to change or to go back
- [ ] 8.2 Proposal with an ADR, by the skill, for the crate `sysml-planning` with only those commands, the library as part of the product, and the way in from the extension (D271). Verify: `plan.py check` passes and the maintainer approves it
- Its steps are in its issue, not in this file. When `sysml planning` is released, it replaces `plan.py`.

- [ ] 8.3 Archive this change (`openspec archive`). Verify: `openspec validate --all` lists `planning` among the specs. Groups 9 and 10 follow from a proposal in the model

## 9. The other 22 capabilities, and `planning` (outline, not tracked here)
The pilot may change it. Needs a release with #1039 and groups 5 to 7. One pull request for each batch of about five capabilities (TBR), the diagram editor alone.
- Convert each batch as in 3.1 to 3.3, on a day without open changes to these capabilities. Verify: text unchanged by script, all checks of `architecture/README.md`.
- Open OpenSpec changes are finished and archived before their capability moves. Verify: `openspec list` shows none for the batch.

## 10. End of OpenSpec (outline, not tracked here)
- Delete `openspec/specs`, `openspec/config.yaml`, `h_gen.py`, `h_spec.py`, `h_verify.py`, `mapedit.py`, `map/`, `ids.tsv`, the six OpenSpec skills and the commands `opsx`; correct `CLAUDE.md`, `CONTRIBUTING.md`, the README files and the source of the acceptance case. Verify: no file outside `openspec/changes/archive` tells a reader to use OpenSpec, and CI is green.
- `openspec/changes/archive` stays with a line that says it is frozen. Verify: the decision numbers cited in the code are still found there.
