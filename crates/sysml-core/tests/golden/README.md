# Goldens recorded from the TypeScript core

The files under `plan/`, `rename/`, `tools/` and the `.json` next to each `.sysml` input here were recorded from the
TypeScript core (parser, model index, edit planner and tool handlers). The TypeScript core and its dump scripts
(`scripts/dump-*.ts`, `scripts/plan-corpus`) were removed in v0.13.0 (#514, decision D7).

The goldens are frozen. There is no regeneration path: when an intended fix changes a result, edit the golden by hand in
the same commit and say which golden changed and why in the pull request. `tools/tools_allow.json` lists the
divergences that are accepted, with the reason for each.
