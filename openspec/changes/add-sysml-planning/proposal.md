# Proposal

## Why

Every requirement of this project exists twice: in `openspec/specs` and, word for word, in the SysML model of `architecture/`. The model says more (which part satisfies a requirement), OpenSpec says what is planned and why. CI compares the two since v0.14.0, so every change of a requirement is written in one and generated into the other. The maintainer decided on 2026-12-23 (#1042) that the model becomes the only place, with an extension of our own; OpenSpec is not changed or forked.

The model cannot take over today. It has no agreed way to say that a requirement is planned or why it exists, and a planned function fails CI.

## What Changes

- Conventions for planned work in the model: a proposal is a pull request that edits the SysML itself; what is not true yet has the standard status `open` and names its issue.
- One home for each thing: the plan (need, scope, discussion, steps) in the GitHub issue; the design (decisions and what was rejected) in an ADR (`docs/adr/`); requirements in the model; versions in git.
- Git holds the earlier texts, shows the differences and undoes a proposal. The model has no second text, there is no delta, no sync and no archive.
- A WHEN/THEN scenario is a SysML verification case inside its requirement. It names its test, so the scenario is the evidence that the requirement is built.
- A small library `Planning` with the one word that SysML v2 lacks: `Artifact`.
- A place and rules for files that are not SysML, such as JSON schemas, HTML mockups and analysis: each has an element with its path, role and status, and stands beside the SysML that points to it.
- A script that lists what is open and checks the conventions. It runs the last released `sysml`.
- One skill in place of the six OpenSpec skills for work that is planned in the model.
- A pilot on the capability `cli` (12 requirements). Its file in `openspec/specs` goes, and the generator leaves it alone.
- The product shows status and reason in documents, matrix and tool answers, and `sysml physical check` accepts a planned function. This is useful to every project, with or without planning.

### Decided later, after the pilot

These are in the task list, but have no requirement in this change, because the pilot decides their content:

- the crate `sysml-planning`, its commands and tools, and the library and the skill as part of the product. Their requirements are written in the model, as the first large change of the pilot;
- the move of the other 22 capabilities, and the end of `openspec/specs`, the generator and the OpenSpec skills. `openspec/changes/archive` stays, frozen.

The ID file without hashes (#1039) is its own issue. It has to be released before the other capabilities move.

## Capabilities

### New Capabilities
- `planning`: how a change is proposed, decided, built and checked, and where each part of it is written.

### Modified Capabilities
- `requirements-editor`: status and reason in the document; open requirements in the matrix.
- `physical-model`: planned functions.
- `agent-integration`: values of metadata and attributes in the element details.

## Impact

- `docs/adr/` (new). `architecture/`: new folder `planning/`, `logical/requirements/cli.sysml` written by hand, the generator and `h_verify.py` leave out `cli`, conventions and README.
- `crates/sysml-core` (document, matrix, element details), `crates/sysml-physical` (one rule), `src/requirements` and `src/webview/requirements`. The core reads standard metadata and declared attributes; it does not know the planning library.
- `CLAUDE.md`, `CONTRIBUTING.md`, one CI step, one skill.
- Nothing changes for users who do not use the library: a requirement without status looks as it does now.
- Needs v0.14.0 to be released, since planning runs on a released `sysml`.
