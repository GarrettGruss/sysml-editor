# Architecture decision records

An ADR records what was decided in one change, why, and what was rejected. What is required now is in the model (`architecture/`); the plan, with need, scope and steps, is the GitHub issue.

## Form
File `docs/adr/<issue>-<name>.md`, for example `docs/adr/1042-sysml-planning.md`. The issue number in the name keeps two branches from choosing the same file. Notes such as measurements go in a folder beside it with the same name.
```
# Title (#issue)
Status: accepted 2026-12-23

## Context        the need in two or three sentences, and the facts and limits behind the decisions
## Decisions      ### D<n>: the choice, then the reason, then "*Rejected:*" with each alternative and why
## Consequences   what gets harder, risks, what follows later
```

## Status
- `proposed`: the maintainer has not confirmed it yet. An agent may merge a `proposed` ADR only in a change of one pull request. The deploy pull request lists those that are still `proposed`.
- `accepted <date>`, `dropped`, or `replaced by <file or number>`.

## Numbers
Decisions keep the shared sequence `D<n>`: the code and the model cite it. Take the next free number; a number is used once. A later change that replaces a decision writes its own ADR and names the old decision.

## When to write one
When there was a real choice and an alternative was rejected. An approval before the work alone needs none. A small change has none: its reason is the `Rationale` on the requirement and the issue.

## After the merge
It is a record, not a manual. Only the status line changes, and errors are corrected while the work of the same issue runs. Designs before #1042 are in `openspec/changes/archive`; search both folders for the intent of a change.
