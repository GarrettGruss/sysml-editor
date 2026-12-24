# Design

## Context

Why and what: see `proposal.md`. Decision numbers continue the shared sequence with D260. Two inputs: the gap analysis of 2026-12-23 (a real change carried through the model), and a trial of the design on a copy of `architecture/`.

## Decisions

The decisions D260 to D275, with their reasons, the alternatives that were rejected, the trial, the risks and the answers to the open questions, are in the architecture decision record [`docs/adr/1042-sysml-planning.md`](../../../docs/adr/1042-sysml-planning.md) (status: accepted 2026-12-23). It is the one place for them; this file does not repeat them.

- D260: `StatusInfo` on the element says how the work stands
- D261: `done` needs evidence that a check can find
- D262: A proposal edits the SysML itself, and git holds the rest
- D263: The proposal is the pull request
- D264: Nothing has to be closed, moved or archived
- D265: One ADR for each change that decided something
- D266: The plan is the issue, and an open requirement names it
- D267: Planned elements are shown and marked, never hidden, never counted
- D268: One script first: `architecture/tools/plan.py`
- D269: Planning runs on a released `sysml`, on a copy
- D270: One skill
- D271: What becomes product, and which commands
- D272: Moving a capability
- D273: Files that are not SysML are elements of the type `Artifact`
- D274: A scenario is a verification case inside its requirement
- D275: Extensions register an `init` with the core, and `sysml init` runs them
