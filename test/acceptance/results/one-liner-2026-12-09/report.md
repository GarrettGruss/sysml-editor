# Acceptance: one-liner, 2026-12-09 (v0.9.0, task 5.2c)

Purpose: check the v0.9.0 skills (CLI first, MCP for UI and live-session tools). One run of the case's three.

- Extension and CLI commit: 37f3645 (origin/deploy/v0.9.0), `sysml.core` default (typescript)
- Skills: sysml-modeling and sysml-dodaf at 35accec
- Builder: sonnet, high. Grader: opus, low.

## Results

| Layer | Run 1 |
|---|---|
| grade-cli (parses, unresolved-zero, views-17, links-resolve, sv1-structure) | 5/5 pass |
| sysml_validate problems | 0 |
| DoDAF plan gaps | 0 (StdV-1 empty: no standard in the input) |
| Must-contain | 8 found, 1 partly (incident report goes caller → call taker → dispatcher), 1 missing (no timed dispatch requirement) |
| Traceability | 4/5 (no measurable requirement) |
| Decomposition | 4/5 (EmergencySystem vs EmergencySystems names; capabilities specialise instead of decompose) |
| Cross-view consistency | 4/5 (extra CallTaker hop) |

Builder: about 125 `sysml` CLI calls and 7 MCP calls (guide, reads, final document generation in the live editor). No hand-written .sysml.

## Deficiencies reported

Builder:
1. Skills say `sysml_create_relationship` kind `connect`; the tool accepts only `connection`.
2. Relationship parameter names differ by kind (from/to, source/target, requirement/by; message participants must be bare names) and the skills don't document them.
3. No way to set a specialisation in `sysml_create_element`; skills don't point to the `specialization` relationship kind.
4. No tool adds an `import`; the DoDAF skill says "import it in your architecture package" (the import is added automatically with the first tag).
5. `sysml mcp status` reports "No live servers; runs headless" while the editor is open (typescript core does not start the Rust server), so it is unclear whether CLI edits went through the editor or to disk.
6. SV-1-Structure layout: specialisation arrows share one vertical line and one crosses it.
7. The sysml-dodaf skill is long; much of it was irrelevant to this input.

Grader:
8. `sysml_get_element_tree` shows connect/satisfy/allocation/metadata only as a locator, not which metadata is applied.
9. The DoDAF plan cannot flag a missing measurable (timing/performance) requirement.
10. A missing Standard appears only under `missing`, not as a gap.

## Run 2

Deploy/v0.9.0 commit 4e2db33 (after #572). Builder sonnet high, grader opus low. Output in `run2/`.

- grade-cli 5/5, validate 0 diagnostics, plan gaps 0.
- Must-contain: 8 found, 1 partly (incident report via CallTaker), 1 missing (timed dispatch requirement).
- Scores: traceability 4, decomposition 4, cross-view 5.
- Builder: about 123 `sysml` CLI calls and 5 MCP calls (CLI-first confirmed, task 5.2c).

Comparison with run 1 (scores 4/4/4): same partly and missing items; cross-view consistency rose from 4 to 5.

### Deficiencies reported

1. Tools name the target element inconsistently (get_element_tree `root`, delete_element `element`, others `qualifiedName`).
2. `sysml tool NAME -h` prints generic help, not the tool's argument schema.
3. `sysml_create_relationship` kind `connection` has no `documentation` param, yet the DoDAF plan flags a tagged (#OperationalExchange) connection as undocumented; set_element_properties cannot target it.
4. SV-2 flows without a matching SV-4 function flow show only as a plan note, not a gap.
5. Requirement guidance: skills do not prompt for measurable (time) criteria; both runs omitted the timed dispatch requirement and modelled caller to dispatcher via an intermediary.
6. AV-2 lists data items without their attributes.
7. `sysml_get_element_tree` does not show supertypes; unnamed metadata usages show only empty-ends locators.

## Run 3

Deploy/v0.9.0 commit 3c9fa3e (after #580). Builder sonnet high, grader opus low. Output in `run3/`.

- grade-cli 5/5, validate 0 diagnostics, plan gaps 0.
- Must-contain: 8 found, 2 partly, 0 missing. Partly: incident report via CallTaker; the dispatch requirement has no stated time (the builder followed the skill's no-invented-numbers rule, since the input gives none).
- Scores: traceability 4, decomposition 4, cross-view 4.
- Builder: about 130 `sysml` CLI calls and 8 MCP calls.

### Deficiencies reported

1. With sysml.core=typescript the CLI cannot draw diagram images; generate writes dangling image links (#581).
2. Skills say prefer the CLI, but on typescript the CLI does not reach the live editor (#582, see #571).
3. The DoDAF plan gives no reason for an intentionally empty view (#583).
4. AV-2 omits untagged system-level flows (#584).
5. Sequence message labels expose the uniqueness suffix (#585).
6. SV-1 structure layout is cluttered; generate applies no layout pass (#586, #566).
7. Every usage needs its own documentation to avoid a plan gap (#587).
8. `sysml_get_element_tree` shows unnamed relationships only as locators (#568).

## Run 4

Deploy/v0.9.0 commit 8bba71a (after #589: TBR/TBD guidance, case rubric update). Builder sonnet high, grader opus low. Output in `run4/`.

- grade-cli 5/5, validate 0 diagnostics, plan gaps 0.
- Must-contain: 9 found, 1 partly, 0 missing. Partly: the dispatch requirement is timed from incident-report receipt, not from the call answer (chain REQ-1..3 covers it).
- Scores: traceability 4, decomposition 5, cross-view 4.
- Builder: about 125 `sysml` CLI calls and 7 MCP calls.
- Requirements: 6, all "shall" with (TBR) values and rationale; no TBDs, no unmarked numbers.

### Deficiencies reported (issues)

1. End-to-end timed requirement guidance for a stated timing between two events (#596).
2. Skill conflict on implied organizations vs empty OV-4 (#597).
3. Allocate OV-5b activities to operational performers (#598).
4. `sysml create` lacks --doc, --metadata, --value, --ref (#599).
5. CLI terse output mode (#600).
6. DoDAF document title option (#601).
7. DoDAF plan does not flag a weak SV-4 function chain (#602).

## Run 5

Deploy/v0.9.0 commit 0fc6ef3 (after #603 skill fixes, #604). Builder sonnet high, grader opus low. Output in `run5/`.

- grade-cli 5/5, validate 0 diagnostics, plan gaps 0.
- Must-contain: 8 found, 2 partly, 0 missing. Partly: capability names differ from the case wording, meaning matches.
- End-to-end requirement REQ-2 "within 60 s (TBR) after the call taker answers" found.
- Requirements: 5, all "shall", all (TBR) with rationale; no TBDs.
- Scores: traceability 5, decomposition 4, cross-view 5.
- Builder: about 125 `sysml` CLI calls and 5 MCP calls; no tool errors.

## Five-run summary

| Metric | Run 1 | Run 2 | Run 3 | Run 4 | Run 5 | Median |
|---|---|---|---|---|---|---|
| Traceability | 4 | 4 | 4 | 4 | 5 | 4 |
| Decomposition | 4 | 4 | 4 | 5 | 4 | 4 |
| Cross-view | 4 | 5 | 4 | 4 | 5 | 4 |

Commits: run 2 4e2db33, run 3 3c9fa3e, run 4 8bba71a, run 5 0fc6ef3.
