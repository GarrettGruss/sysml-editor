# TextFirstAuthoring <!-- qn: SysMLEditorRequirements::TextFirstAuthoring -->

1 **TFA textFirstAuthoringCapability** (requirement) <!-- qn: SysMLEditorRequirements::TextFirstAuthoring::textFirstAuthoringCapability -->

Writing new model content as SysML text and checking it once, with transactional apply for tool operations and reload of files changed on disk. (The delta spec has no Purpose; this text is written from the proposal of add-text-first-authoring.)

1.1 **TFA-01 textFirstForNewContent** (requirement) <!-- qn: SysMLEditorRequirements::TextFirstAuthoring::textFirstAuthoringCapability::textFirstForNewContent -->

The agent instructions and skills SHALL tell agents to write new content as SysML text and then run `sysml check`, and to use the tools for refactors.

- Satisfied by: skills, mcpHttpServer, toolDispatcher

1.1.1 **TFA-01.1 newPackage** (requirement) <!-- qn: SysMLEditorRequirements::TextFirstAuthoring::textFirstAuthoringCapability::textFirstForNewContent::newPackage -->

WHEN an agent adds a package with ten definitions THEN it writes one file and runs one `sysml check` call

1.2 **TFA-02 transactionalApply** (requirement) <!-- qn: SysMLEditorRequirements::TextFirstAuthoring::textFirstAuthoringCapability::transactionalApply -->

`sysml apply --ops` SHALL run all operations in one transaction and write nothing if any operation fails.

- Satisfied by: editCommands, operationBatch

1.2.1 **TFA-02.1 failureRollsBack** (requirement) <!-- qn: SysMLEditorRequirements::TextFirstAuthoring::textFirstAuthoringCapability::transactionalApply::failureRollsBack -->

WHEN the third of five operations fails THEN no file changes and the output names operation 3 and its error

1.3 **TFA-03 renameInText** (requirement) <!-- qn: SysMLEditorRequirements::TextFirstAuthoring::textFirstAuthoringCapability::renameInText -->

`sysml check` SHALL NOT move an element ID on its own after a rename done in text, and SHALL hint to use `sysml rename` when a probable rename is found.

- Satisfied by: modelChecker

1.3.1 **TFA-03.1 probableRename** (requirement) <!-- qn: SysMLEditorRequirements::TextFirstAuthoring::textFirstAuthoringCapability::renameInText::probableRename -->

WHEN an element disappears and one with identical content appears in the same file THEN check reports a probable rename with the hint

1.4 **TFA-04 reloadOnDiskChange** (requirement) <!-- qn: SysMLEditorRequirements::TextFirstAuthoring::textFirstAuthoringCapability::reloadOnDiskChange -->

The editor SHALL reload a workspace file changed on disk, and SHALL keep the buffer and show a notice if the open document has unsaved edits.

1.4.1 **TFA-04.1 agentWritesAFile** (requirement) <!-- qn: SysMLEditorRequirements::TextFirstAuthoring::textFirstAuthoringCapability::reloadOnDiskChange::agentWritesAFile -->

WHEN a file changes on disk and is not open with unsaved edits THEN the tree and open diagrams update without a prompt

Satisfaction: the components whose code implements each implemented requirement. Acceptance criteria are covered through their parent requirement.

TFA-01: the server instructions (SERVER_INSTRUCTIONS in src/skills/instructions.ts, sent by src/mcp/server.ts) and the bundled skills (src/skills/sysml-modeling/SKILL.md) tell agents to write text and run sysml check; the sysml_guide tool (crates/sysml-core/src/tools/guide_tool.rs) serves the same text

TFA-02: crates/sysml-cli/src/apply_cmd.rs (run) writes the files only when every operation succeeded; crates/sysml-core/src/apply.rs (parse_ops, apply) plans each operation on the result of the previous ones in one all-or-nothing transaction

TFA-03: crates/sysml-core/src/check.rs (id_report, rename_problems) only reports probable renames with the hint to use sysml rename and never moves an ID

