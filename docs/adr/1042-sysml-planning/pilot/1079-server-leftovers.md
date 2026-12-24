# #1079: server record leftovers (branch `fix/server-leftovers`)

- **Change:** new requirements CLI-15 (`done`, two scenarios) and CLI-16 (`done`, three scenarios); `note` added to the envelope in `cli.schema.json`. No existing requirement changed (CLI-13 and CLI-14 stay as they are); point 2 of the issue (time limit on Windows) is code and a unit test in `winpipe.rs`, no requirement: CLI-13 says already that a server that does not answer ends the command.
- **Way:** one pull request with text, code and tests, status straight to `done` as the conventions allow.
- **Choice for point 1:** the files are still used beside a record of another system, and the answer carries the note (envelope `note`; in MCP a content item of its own, once, as the text may be JSON that is parsed). A refusal would lock out somebody in a container whose project holds an old record of another machine, with no server to ask and no way to tell that the record is old; the note lets an agent stop and tell the user. Not guaranteed to keep an agent from writing: it only reads the note afterwards.
- **By hand:** next numbers (CLI-15, CLI-16), the two `satisfy` lines, `fmt`/`extract`/`check` order, the schema property.
- **Guessed:** CLI-16.2 and CLI-16.1 share one test; whether the note belongs in the envelope (top level) or in `data` (CheckResult has no free property); I took the envelope.
- **Skill gap:** nothing says where a cross-cutting note of an answer goes when each result type is closed; nothing on a requirement that shares one test between two scenarios.
- **`plan.py check --since`:** no errors.
