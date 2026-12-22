# Design

## Context

`sysml-ui-testing` already lets an agent drive the editor and record results. This change adds a model-building acceptance test on top: agents start from prose, build a DoDAF 2.02 model with the `sysml_*` tools, call `sysml_dodaf_generate`, and are graded. The MCP bridge finds the editor's server by workspace folder, so one VS Code window per workspace folder is needed. WSL has 7 GB RAM, so only one VS Code runs at a time. Decision numbers continue after D85.

## Decisions

### D86: A GitHub issue is the test case
An issue template `acceptance.yml` (label `acceptance`) has fields: starting input (one-line prompt, pasted writeup or CONOPS, or a path under `test/acceptance/cases/`), must-contain list (capabilities, performers, key exchanges, requirements, one per line with a kind prefix), runs N (default 3), builder model and effort, and grader model. There is no pass threshold; the maintainer's review is the gate (D92). A malformed case is reported on the issue, not guessed.

### D87: Lead agent runs in the user's own session through a skill
The skill `sysml-acceptance` lives only in `.claude/skills/` because it drives this repo's issues and branches; it is a maintainer skill, not shipped in `src/skills/`. It is started by the user in an interactive Claude Code session. The lead reads the issue with `gh`, plans, dispatches and publishes. It does not build or grade. Subscription terms forbid automated or non-human access except via an API key, so no GitHub Action or scheduled job is used.

### D88: Builders are isolated subagents, serialised
For run i the lead creates a fresh workspace folder, opens it in its own VS Code dev host, and dispatches one builder subagent at the case's model and effort. The builder gets only the starting input and the `sysml-modeling` and `sysml-dodaf` skills, not the must-contain list or rubric. It builds the model, tags it for DoDAF, fixes gaps from `sysml_dodaf_generate` with `plan: true`, then generates. Runs are serialised: close the dev host before the next run (one VS Code at a time, WSL memory). Each builder has a step and time budget; exceeding it fails the run.

### D89: Builder output is the workspace
A run's result is its workspace folder (`.sysml`, `.sysmld`, `docs/dodaf/`) plus a short summary (tool call count, errors, time). The builder's self-report is never graded.

### D90: Alpha deficiencies are recorded, not worked around
Builders list editor deficiencies in their summary and do not file issues; the lead files them (D92).

### D91: Three scoring layers, separate grader agent, information only
A grader subagent with a different model and prompt than the builder receives the workspace, the must-contain list and the rubric, with VS Code open on that workspace. Scores are computed and reported as information for the human reviewer; no threshold, weight or tiebreak decides a result.
1. Deterministic (a pure Node script in `test/acceptance/` plus tool calls): files parse; zero unresolved references; `sysml_validate` clean (grader tool call); all 17 views present; gap count from the generate plan; every document link and image resolves and is non-empty. Each check is reported pass or fail or as a count.
2. Coverage: each must-contain item is looked up through `sysml_get_element_tree`, `sysml_get_element` and `sysml_read_requirements_document`, recorded as found, partly found or missing with the element path as evidence. Reported as counts and a fraction.
3. Rubric LLM judge: traceability to source, decomposition sanity, cross-view consistency, each 0 to 5 with a reason. Reported only.
Per-run summaries and the median, minimum and maximum across runs are computed by pure code.

### D92: Publication, human review and traceability
At this stage the pass/fail gate is human review of the built model. The lead posts one issue comment: score table per run and layer, medians, gaps and deficiencies, extension commit SHA, versions of the `sysml-*` skills, model ids and efforts. Artifacts are committed to branch `acceptance/<issue>-<date>`, never merged. The lead then asks the maintainer to review the models. The maintainer records the verdict (comment or label); only then is the issue closed or are bug issues filed (each distinct deficiency, after a duplicate search, linked from the issue). The lead never pushes to `main` or a deploy branch.

### D93: Seed cases live in `test/acceptance/cases/`
`fixtures/` is read-only, so cases go in `test/acceptance/cases/<name>/` with `case.md` (same fields as the template) and optional source files. Seeds: `one-liner` and `one-page-writeup`; a CONOPS seed follows once these are stable. An issue may reference a case folder instead of pasting.

### D94: No CI in this change
A label-restricted GitHub Action using an API key or Vertex/Bedrock workload identity federation could run the skill unattended later. It is out of scope and needs a cost decision from the product owner.

### D95: No standalone mode
Every run needs VS Code and the extension. Only the pure aggregation and deterministic parsing code run without it, and they exist for unit tests.

## Risks

- LLM variance: mitigated by N runs and reported medians.
- Leaked grading hints: the must-contain list is withheld from builders.
- Cost: bounded by N, step budget and model choice per case.
