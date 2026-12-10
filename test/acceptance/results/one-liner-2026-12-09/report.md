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
