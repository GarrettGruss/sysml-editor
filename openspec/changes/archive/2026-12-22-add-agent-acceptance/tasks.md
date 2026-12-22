# Tasks

## A. Case format. Files: `.github/ISSUE_TEMPLATE/acceptance.yml`, `test/acceptance/cases/`, `docs/acceptance.md`

- [x] A.1 Issue template (D86); check the YAML parses
- [x] A.2 Seed cases `one-liner` and `one-page-writeup` (D93)
- [x] A.3 Document the protocol and the subscription constraint (D87, D94)

## B. Pure code. Files: `test/acceptance/grade.ts`, `test/acceptance/grade-cli.ts`, tests (no `vscode` import)

- [x] B.1 Case parser for issue body and `case.md`; test missing fields
- [x] B.2 Deterministic checks over a workspace and generated document (D91); test links, images, 17 views
- [x] B.3 Summary statistics (D91); test median, min, max

## C. Skill. Files: `.claude/skills/sysml-acceptance/SKILL.md` only; it is a maintainer skill like the `openspec-*` skills, not one of the skills shipped in `src/skills/`

- [x] C.1 Lead workflow: read issue, serialised builders, grader, publish (D87 to D92)
- [x] C.2 Builder and grader prompt templates; builder withholds must-contain (D88, D91)
- [x] C.3 Mention the maintainer skill in `docs/acceptance.md` (not `docs/agents.md`, which covers shipped skills)

## D. Dry run

- [x] D.1 Run the one-liner seed with N=1, one VS Code at a time; record the result in the issue and ask for human review (D92) (done: acceptance cases have run since, including the v0.12.0 and v0.14.0 architecture cases)
- [x] D.2 `openspec validate add-agent-acceptance --strict`
