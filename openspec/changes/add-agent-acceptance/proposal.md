## Why

The editor claims agents can design a DoDAF 2.02 model from a vague start and generate the document. Nothing checks that claim end to end. Unit tests cover tools one at a time; no test shows that an agent, given only a one-line prompt, a writeup or a CONOPS, can use the MCP tools to build a complete, consistent architecture. We need a repeatable, graded acceptance test whose cases live in GitHub issues.

## What Changes

- Add an issue template (label `acceptance`) that holds a test case: starting input, a "must contain" list, number of runs N, model and effort, and grader model (D86).
- Add the skill `sysml-acceptance`, run by a lead agent in the user's own interactive Claude Code session. It reads the issue, dispatches N builder subagents one at a time, each in its own workspace folder with its own VS Code dev host, then a separate grader agent, then publishes results (D87 to D90).
- Define three scoring layers, reported as information only: deterministic checks, must-contain coverage queried through MCP tools, and a rubric LLM judge (D91).
- Publish an issue comment with a score table, commit artifacts to branch `acceptance/<issue>-<date>`, record extension commit and skill versions, open linked bug issues after the verdict, and ask the maintainer to review before the issue is closed (D92).
- Add seed cases under `test/acceptance/cases/` (D93).
- Out of scope: a GitHub Action. Subscription terms forbid automated, non-human access except through an API key. A future CI variant using an API key or Vertex/Bedrock workload identity federation, restricted by label, is noted only (D94).

## Capabilities

### New Capabilities
- `agent-acceptance`: the case format, run protocol, grading layers and publication rules.

## Impact

- Adds `.github/ISSUE_TEMPLATE/acceptance.yml`, `.claude/skills/sysml-acceptance/` (a maintainer skill, not shipped with the extension), `test/acceptance/cases/`, `docs/acceptance.md`, and a small pure module in `test/acceptance/` (no `vscode` import) for the deterministic checks and summary statistics.
- Depends on `add-dodaf-generation` (`sysml_dodaf_generate`, `sysml-dodaf` skill) and the MCP tools. Everything runs with VS Code open; there is no standalone mode.
- `fixtures/` is not touched; cases live outside it because it is read-only.
