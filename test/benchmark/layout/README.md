# Layout benchmark

Goal of #775: 80% less agent effort on diagram layout. This folder is the measuring set (change `openspec/changes/archive/2026-12-22-add-layout-groups`, D221). It uses only what v0.13.0 has, so the same files measure v0.13.0 (baseline) and v0.14.0.

| File | What |
|---|---|
| `diagrams.json` | 30 diagrams of `architecture/diagrams/` at `modelCommit`: kind, root, elements, lines |
| `edits.patch`, `edits.json` | the eight model edits of the refresh task, and what each one does |
| `diagrams-after-edits.json` | the same 30, with elements and lines after the edits |
| `readability-bar.md` | the bar every diagram must meet |
| `prompt-build.md`, `prompt-refresh.md` | the exact prompts |
| `grade.mjs` | grades the saved files against the bar |
| `record.mjs`, `record.schema.json` | turns a transcript and a grade into a record |

The 30, by folder and kind: structure 7, allocation 5, satisfaction 4, action flow 4, requirements 3, sequence 2, states 2, interfaces 2, context 1. Sizes run from the smallest to the largest of each kind (2 to 30 nodes).

At `modelCommit`, 27 of the 30 meet the bar. The three that miss it (`AllocationCoreTools`, `AllocationTsRequirements`, `SysMLEditorSystemContext`) are part of the refresh task on both builds.

## Set up once per build

- `TREE`: a source checkout of the build under test, with `npm ci` done and the `sysml` binary built. The grader draws with its code.
- Install that build's `.vsix` in VS Code and put its `sysml` first on `PATH`.
- User settings: `"sysml.agent.uiControl": true` (the agent needs it to open and save diagrams). Trust the workspace. Leave every other `sysml.*` setting at its default.
- One VS Code instance at a time.

## Each run

Run the commands from the root of this repository. `RUN` is a new folder for each run, outside the repository.

1. `git worktree add --detach RUN/repo fd6f6777`. Do not copy `architecture/` instead: element IDs in `.sysml/` belong to the checkout, and the allocation lines need them.
2. Copy the bar and the list of the task to `RUN/input/`: `readability-bar.md`, and `diagrams.json` or, for the refresh task, `diagrams-after-edits.json` under the name `diagrams.json`. The agent sees nothing else of this folder.
3. Task 1, full build: delete the 30 files at `path` from `RUN/repo/architecture/`.
4. Task 2, refresh: `git -C RUN/repo apply "$PWD/test/benchmark/layout/edits.patch"`, then `sysml check --strict --project RUN/repo/architecture` (0 errors, 0 warnings).
5. Move `RUN/repo/.git` to `RUN/git-pointer`, so that the old diagrams cannot be read from history.
6. Open `RUN/repo/architecture` as the only folder in VS Code. Start a fresh agent session (Sonnet, high effort) in that folder with the SysML MCP server, a shell and the skills that this build ships, and no other tools, skills, memory or instructions. Send the prompt.
7. When it answers, close VS Code without saving: only what the agent saved counts.
8. `node test/benchmark/layout/grade.mjs --build TREE --project RUN/repo/architecture --list RUN/input/diagrams.json --out RUN/grade.json`
9. `node test/benchmark/layout/record.mjs --transcript SESSION.jsonl --grade RUN/grade.json > RUN/record.json`. Look at `suspect`: a run that reached the old diagrams is void and is repeated.
10. Move the pointer back and `git worktree remove --force RUN/repo`.

Do each task three times (at least twice, see Result). Write the runs and their medians to `baseline.json` (v0.13.0) or `result.json` (v0.14.0), shaped by `record.schema.json`.

## Target

For each task: median tool calls and median tokens at most 20% of the baseline, with at least 29 of 30 diagrams meeting the bar in the median run. Size is reported (`overCap`), not graded.

## Result (v0.14.0, 2026-12-22)

Two runs for each task on each build, not three: the runs of v0.13.0 took up to 52 minutes each, and the distance between the builds is far larger than the spread within one.

| Median | v0.13.0 | v0.14.0 | Of the baseline |
|---|---:|---:|---:|
| Full build: tool calls | 187.5 | 10.5 | 6 % |
| Full build: tokens | 351,497 | 64,540 | 18 % |
| Full build: time | 33 min | 1 min | 3 % |
| Refresh: tool calls | 124 | 9 | 7 % |
| Refresh: tokens | 315,314 | 56,264 | 18 % |
| Refresh: time | 14 min | 51 s | 6 % |
| Diagrams that meet the bar | 29 and 29.5 of 30 | 30 of 30 | |

Both tasks meet the target. About 34,000 of the tokens of a run are the start of an agent session (system prompt, tool and skill descriptions) and do not depend on the build. Against the better one of the two baseline runs alone, the tokens are down by 75 % and 77 %, the calls by 94 % and 91 %. In all runs the agent reads the list, writes `diagrams.toml` with `sysml diagrams init --from` and calls `sysml_build_diagrams` once.

## Rules

- The same model and effort for baseline and result.
- The prompts, lists, patch, bar and scripts do not change between baseline and result; a change means a new baseline. If v0.14.0 moves a source file, only the import paths in `grade.mjs` may follow.
- Nothing the agent sees names a feature of one build.
- The skills and tool descriptions of a build are part of what is measured.
