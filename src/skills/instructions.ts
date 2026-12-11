/** The server `instructions` sent in the MCP initialize result. Keep it short; the skills hold the detail (tool `sysml_guide`). */
export const SERVER_INSTRUCTIONS = [
  "SysML Editor: read and edit the SysML v2 model of the open VS Code workspace, its .sysmld diagrams and requirements documents.",
  "Core rules:",
  "- Start with sysml_list_files and sysml_get_element_tree; refer to elements by qualified name.",
  "- Edit the model only through the sysml_* tools (or the `sysml` CLI: `sysml create|rename|delete|set|relate|tool`), not by writing .sysml text, and validate afterwards.",
  "- With a shell, prefer the `sysml` CLI for model work (`sysml <command> -h` shows examples; `sysml tool NAME --args JSON` reaches any model tool). MCP is for UI and live-session tools.",
  "- Every model edit is saved at once. Diagram layout and style stay in memory until the user saves the diagram.",
  "- A usage cannot change a feature it inherits from its definition; change the definition.",
  "- Nothing is changed in an untrusted workspace or in a file with syntax errors.",
  "Before DoDAF document generation, diagram work, requirements work or UI testing/teaching, call sysml_guide with the topic",
  "(sysml-modeling, sysml-dodaf, sysml-ui-testing, sysml-tutor); without a topic it lists them.",
].join("\n");
