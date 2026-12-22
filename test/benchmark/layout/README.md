# Layout benchmark

Goal of #775: 80% less agent effort on diagram layout. This folder is the measuring set. Change: `openspec/changes/add-layout-groups` (D221).

| File | What |
|---|---|
| `diagrams.json` | 30 diagrams of `architecture/diagrams/` (kind, root, elements), pinned to `modelCommit` |
| `edits.json` | the six fixed model edits of the refresh task |
| `readability-bar.md` | the bar every diagram must meet |
| `prompt-build.md`, `prompt-refresh.md` | the exact prompts |
| `record.schema.json` | what to record |

The 30 are, by folder and kind: structure interconnection 7, allocation general 5, satisfaction requirements 4, flows action flow 4, requirements 3, flows sequence 2, states 2, interfaces general 2, context interconnection 1. For each, the smallest, the largest and evenly spaced sizes between (nodes 2 to 30).

## Run (same steps on v0.13.0 for the baseline and on v0.14.0)
1. Install the build under test in VS Code (the `.vsix` of the release; one VS Code instance at a time). Check out the repository at `modelCommit` in a scratch worktree (do not use the working tree under test): `git worktree add /tmp/bench-layout fd6f6777`. Link `fixtures/` as for any worktree.
2. Check that `diagrams.json` covers `edits.json` (`affects` paths are all listed) and that every edit's names exist at the commit: `sysml check --strict --project architecture` before editing.
3. Task 1, full build: delete the 30 diagram files listed in `diagrams.json`; open the folder in VS Code; start a fresh agent session (Sonnet, high effort, SysML MCP tools only; no other repo knowledge); send `prompt-build.md`; record. Then restore the committed files from git for the next run.
4. Task 2, refresh: restore the 30 diagrams from git (the committed layouts), apply `edits.json` in order (`sysml apply`, or by hand for the text edits), run `sysml check --strict --project architecture`, regenerate `elements` for the edited model into a scratch copy of `diagrams.json`; start a fresh agent session; send `prompt-refresh.md`; record.
5. Repeat each task 3 times; write the median into `baseline.json` (v0.13.0) or `result.json` (v0.14.0), shaped by `record.schema.json`.
6. After each run grade it yourself, not by the agent's answer: open each of the 30 files with `sysml_read_diagram` (or `sysml diagrams check` on v0.14.0) and count how many meet `readability-bar.md`.

## What to record
Tool calls (tool-use blocks in the transcript), tokens (input plus output, from the transcript's usage), wall time (prompt to final answer), diagrams meeting the bar, diagrams over 20 nodes, retries. Target: median tool calls and median tokens each at most 20% of the baseline for both tasks, with at least 29 of 30 meeting the bar.

## Rules
- The same model and effort for baseline and result.
- Do not edit the prompts, the list or the bar between the baseline and the result; a change to the benchmark means a new baseline.
- The v0.13.0 baseline uses only the v0.13.0 tools; the agent is not told about features that do not exist there.
- One VS Code test run at a time; a 30-diagram run takes about an hour.
