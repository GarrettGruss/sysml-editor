# Tasks

## A. Case format. Files: `.github/ISSUE_TEMPLATE/acceptance.yml`, `test/acceptance/cases/`, `docs/acceptance.md`

- [ ] A.1 Issue template (D86); check the YAML parses
- [ ] A.2 Seed cases `one-liner` and `one-page-writeup` (D93)
- [ ] A.3 Document the protocol and the subscription constraint (D87, D94)

## B. Pure code. Files: `src/acceptance/*.ts`, tests (no `vscode` import)

- [ ] B.1 Case parser for issue body and `case.md`; test missing fields
- [ ] B.2 Deterministic checks over a workspace and generated document (D91); test links, images, 17 views
- [ ] B.3 Score and aggregation functions (D91); test threshold, hard failure, tiebreak band

## C. Skill. Files: `src/skills/sysml-acceptance/SKILL.md` and the `.claude/skills` copy as for other skills

- [ ] C.1 Lead workflow: read issue, serialised builders, grader, publish (D87 to D92)
- [ ] C.2 Builder and grader prompt templates; builder withholds must-contain (D88, D91)
- [ ] C.3 Skill installed like the others; mention in `docs/agents.md`

## D. Dry run

- [ ] D.1 Run the one-liner seed with N=1, one VS Code at a time; record the result in the issue
- [ ] D.2 `openspec validate add-agent-acceptance --strict`
