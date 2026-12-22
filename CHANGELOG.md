# Changelog

## 0.14.0

### Several projects in one window (add-project-servers, #701)

- Each folder with a `sysml.toml` has its own model when two or more are open: equal names in two projects no longer clash, element IDs and `.sysml/ids.json` are kept per project (see the README for how an existing shared `ids.json` is divided and what v0.13.0 does with it), and the Model view has one node per project. Agent tools take `project`; a call that does not say which project it means is refused as `project-ambiguous`.
- Setting `sysml.project.separateModels` (default on) switches it off for one release; it replaces the environment variable `SYSML_PROJECTS`.
- Changes of behaviour:
  - A project and a folder without a `sysml.toml` no longer see each other's names, in either direction (D243). Give the folder a `sysml.toml` and a `path` dependency to share names.
  - Elements cannot be moved, duplicated or exported between projects.
  - A move inside a project reports, but does not rewrite, references that no longer resolve in other projects. A rename or delete follows into the open projects that depend on it.
