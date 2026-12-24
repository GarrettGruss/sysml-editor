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

## #1071: a server that answers late is not "no server" (branch `fix/slow-server`)

- **Change:** new requirement CLI-13 (`done`, four scenarios with tests). `discovery.rs` tells a dead record, a late server and an unreadable record apart; commands wait 25 x 200 ms (5 s, TBR) for a late one, then exit 4 (`sysml mcp`: an error per call) and write nothing.
- **Way:** one pull request with text, code and tests. No existing requirement in `cli.sysml` or OpenSpec (LSP-09 only says dead records are ignored and deleted) said anything against it, so no text changed, one added.
- **Cause, found in the code:** `live_records` deleted a record (and its socket) whenever the process was not live or the socket did not take a connection, and also when the file could not be read or parsed. So a refused or blocked connection, a read that fails while the file is replaced (Windows), or a pipe that is missing between two clients (the server made the next pipe instance only after handing out the first) removed a running server's record for good. The test waited for the record of the workspace; the project record was written after it. Which of these happened in the CI run cannot be told from the log.
- **Windows:** `tasklist` text search (slow, and a pid contained in another number counted as alive) is replaced by `OpenProcess`/`GetProcessTimes`, which also detects a reused pid. Not compiled or run here (no mingw); CI `rust-windows` is the check.
- **`plan.py check`:** found nothing; run at the end.
- **By hand:** choosing the next number (CLI-13), the satisfy (`HeadlessAccess`, where the evidence comment named `discovery.rs`), the `fmt`/`extract`/`check` order, regenerating the skills bundle. One existing test (`a_record_whose_socket_does_not_accept_is_removed...`) stated the old rule and was changed to a reused pid; nothing pointed from the requirements to it.
- **Guessed:** where a "TBR" value goes (in the doc text and in a code comment); whether a half-written record is a requirement (it is CLI-13.4); that `sysml mcp` should not exit at start for a late server.
- **Skill gap:** nothing says how to treat an existing test that encodes the behaviour being changed, or whether a bug fix needs a requirement at all.
