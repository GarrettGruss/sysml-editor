# Pilot of the planning skill on `cli` (#1042, task 4.1)

One block for each change of a `cli` requirement. The file decides which commands get built.

## Task 3.6: `cli.schema.json` moves beside `cli.sysml` (branch `feat/cli-schema-beside-model`)

- **Change:** a contract file moves into the model folder; CLI-02, CLI-07 and CLI-10 lose the path from their text and depend on a new `Artifact`. CLI-02 and CLI-10 are `done`, their four scenarios name a test. CLI-07 is `open` (#1066): CLI-07.2 is not true.
- **Way:** one pull request (text, code, tests, OQ7 approved earlier). The skill step "stop before code" did not apply.
- **`plan.py check`:** found nothing in the end. It ran only after everything was written, so it was not tried against a wrong state (no wrong path, no missing test).
- **By hand:**
  - `git grep` for the old path, then editing 14 files with `sed` (Rust `include_str!`, doc comments, three Python tools, `.gitattributes`, conventions, surfaces). Nothing checks that every reader follows except the build.
  - Removing the `// evidence when moved` comments of the three requirements once their scenarios name tests, and the `@Owns { glob }` of the file in `structure/cli.sysml` (the file left the `schemas/*` part of the physical universe).
  - Running `sysml fmt` before `physical extract` leaves a `format-drift` hint on `physical/model.sysml`; the order is not in the brief or the skill.
  - Finding the tests of the six scenarios: reading `tests/*.rs` for a name. No command lists the tests that touch a requirement.
  - `plan.py` refuses the repository's own `sysml` (0.15.0 against `SYSML_VERSION` 0.14.0); an installed 0.14.0 was needed through `SYSML_BIN`.
- **Guessed by the author, now answered in the conventions (section 14):**
  - An `Artifact` that code reads already: `done`.
  - A change in one pull request without approval: straight to `done`, no `@Issue`.
  - `path` starts at the folder of the SysML file.
  - The `// evidence` comment goes as soon as a scenario names its test.
  - Order: `fmt` (files written by hand), `check`, `physical extract`, `physical check`, `plan.py check`. The hint on `physical/model.sysml` stays in any order that ends with `extract`.
  - A scenario that is not true: `open` with an issue; neither text nor test is bent.
- **Found by the review, not by a check:** `plan.py` proves that a test exists, not that it shows what the scenario says. Of the six scenarios marked `done`:
  - CLI-07.2 was untrue, and its test compared two different forms.
  - CLI-02.2 ("each command") tested three of 30 commands. The full table showed that the answers of `fmt --stdin` and `diagram check` did not fit the schema, and that 13 commands had no definition of their result. The schema has them now.
  - CLI-07.1 ("`data` equals") compared the files, not `data`. CLI-02.1 ("any command") tested `parse`, CLI-10.1 (`sysml query -h`) tested `parse` and `fmt`.
  - CLI-10: `sysml planning -h` had no examples, and those of `planning init` and `physical init` were not in the schema.
  - The acceptance case starts from an empty `architecture/`, where the program no longer compiles without the schema.
- **For the choice of commands:** nothing here asks for a new one. What helped was to read each scenario beside its test, word by word.

## #1066: `sysml query` reports what `sysml_get_element` reports (branch `feat/query-same-facts`)

- **Change:** `query` adds `keyword` (kind as written in SysML), `startLine` and `endLine` (from 1) to each match and to its text form; CLI-07 becomes `done`, CLI-07.2 names the equal fields and its test, a new CLI-07.3 covers `create` and `validate`.
- **Way:** one pull request with text, code and tests (no approval needed, as the task said). The skill's "stop before code" did not apply.
- **`plan.py check`:** found nothing, run once at the end (needed `SYSML_BIN=~/.cache/sysml-0.14.0/sysml`). It would not have found the real problem below.
- **CLI-07, command by command:** `rename`, `delete`, `set`, `relate`: `data` equal, tested (CLI-07.1; also a refusal). `tool`: tested for each tool. `query`: was untrue, now true for the named fields. `create` and `validate`: nothing tested them against the tools; the old test skipped `create`'s data. Their reports differ in form (diagnostics 0-based with `code` against 1-based `problems`; `changes` against `filesChanged`) but state the same facts, so a test was added and CLI-07.3 says exactly which. `validate` and the tool were not byte-equal, so "equal" is only true for the facts.
- **By hand:** regenerating `bundle.generated.ts` after editing the skill; `fmt`, `check`, `physical extract`, `physical check` in the brief's order; the hint `format-drift` on `physical/model.sysml` stays.
- **Guessed:** whether to add the fields to every `Element` or to `query` only (query only; the schema marks them optional). Whether a third scenario was allowed to make a requirement true (yes, it is the only way to make "all of its text true").
- **Skill gap:** nothing says what to do when a requirement names several commands and only some are tested: check each, add a scenario or keep it `open`.
