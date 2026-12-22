/** The server `instructions` sent in the MCP initialize result. Keep it short; the skills hold the detail (tool `sysml_guide`). */
export const SERVER_INSTRUCTIONS = [
  "SysML Editor: read and edit the SysML v2 model of the open VS Code workspace, its .sysmld diagrams and requirements documents.",
  "Core rules:",
  "- Start with sysml_list_files and sysml_get_element_tree; refer to elements by qualified name.",
  "- When several projects are open these two answer for each project; give `project` (its name or root folder, as listed there) with every other call, or it can be refused as project-ambiguous.",
  "- Write new content as SysML text (several elements per file write), then run `sysml check` and fix what it lists (`--strict` also fails on warnings, for CI). Use the sysml_* tools (or the `sysml` CLI: `sysml rename|delete|set|relate|tool`) for refactors: rename, delete with impact, move, redefine, diagrams.",
  "- With a shell, prefer the `sysml` CLI (`sysml <command> -h` shows examples; `sysml tool NAME --args JSON` reaches any model tool; `sysml apply --ops FILE|-` runs many tool operations as one transaction). MCP is for UI and live-session tools.",
  "- Run `sysml check` after writing. Tool and editor edits are saved at once; diagram layout and style stay in memory until the user saves the diagram.",
  "- A usage cannot change a feature it inherits from its definition; change the definition.",
  "- Nothing is changed in an untrusted workspace or in a file with syntax errors.",
  "Before DoDAF document generation, diagram work, requirements work or UI testing/teaching, call sysml_guide with the topic",
  "(sysml-modeling, sysml-dodaf, sysml-ui-testing, sysml-tutor); without a topic it lists them.",
].join("\n");
