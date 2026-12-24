# Pilot of the planning skill on `cli` (#1042, task 4.1)

One block for each change of a `cli` requirement. The file decides which commands get built.

## Task 3.6: `cli.schema.json` moves beside `cli.sysml` (branch `feat/cli-schema-beside-model`)

- **Change:** a contract file moves into the model folder; CLI-02, CLI-07 and CLI-10 lose the path from their text and depend on a new `Artifact`; all six scenarios got a method and a test (one test was written for CLI-02.2, one for CLI-07.2).
- **Way:** one pull request (text, code, tests, OQ7 approved earlier). The skill step "stop before code" did not apply.
- **`plan.py check`:** found nothing in the end. It ran only after everything was written, so it was not tried against a wrong state (no wrong path, no missing test).
- **By hand:**
  - `git grep` for the old path, then editing 14 files with `sed` (Rust `include_str!`, doc comments, three Python tools, `.gitattributes`, conventions, surfaces). Nothing checks that every reader follows except the build.
  - Removing the `// evidence when moved` comments of the three requirements once their scenarios name tests, and the `@Owns { glob }` of the file in `structure/cli.sysml` (the file left the `schemas/*` part of the physical universe).
  - Running `sysml fmt` before `physical extract` leaves a `format-drift` hint on `physical/model.sysml`; the order is not in the brief or the skill.
  - Finding the tests of the six scenarios: reading `tests/*.rs` for a name. No command lists the tests that touch a requirement.
  - `plan.py` refuses the repository's own `sysml` (0.15.0 against `SYSML_VERSION` 0.14.0); an installed 0.14.0 was needed through `SYSML_BIN`.
- **Guessing:**
  - Status of the `Artifact` when the file is already read by code: the skill says `contract` is `open` until code follows; here code exists, so `done` was chosen.
  - Whether the requirement is `open` or goes straight to `done` in a one-pull-request change: the skill says `done` in the pull request that makes it true, but text that changed is "new text", so both words are possible.
  - `@Issue` on a requirement that is `done` at once: left out.
  - A scenario whose text and test differ in form (CLI-07.2 says "identical" kind and range; `query` and `get_element` give `PartDefinition` against `part def`, and 0-based ranges against 1-based lines). The test compares the facts. The conventions do not say whether the scenario text or the test is changed.
  - `path` of the `Artifact` is relative to the SysML file (`cli/cli.schema.json`); the skill example writes `reqs/answer.schema.json` for `reqs.sysml`, which reads the same way, but the conventions say "folder beside it with the same name", which a reader must combine.
  - The skill does not say where the evidence for a `satisfy` goes when the old `// evidence` comment is deleted.
