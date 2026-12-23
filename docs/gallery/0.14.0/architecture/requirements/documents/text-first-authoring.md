_Exported from package `ReqTextFirstAuthoring` on 2026-12-23T21:39:27Z. A snapshot: regenerate it to refresh._

# ReqTextFirstAuthoring <!-- qn: ReqTextFirstAuthoring -->

1 **TFA TextFirstAuthoringCapability** (requirement) <!-- qn: ReqTextFirstAuthoring::TextFirstAuthoringCapability -->

How agents write new model content as SysML text and verify it with `sysml check` and `sysml apply`, with the tools kept for refactors.

- Satisfied by: RustCore, Cli, ExtensionHost, McpServer

1.1 **TFA-01 TextFirstForNewContent** (requirement) <!-- qn: ReqTextFirstAuthoring::TextFirstAuthoringCapability::TextFirstForNewContent -->

The agent instructions and skills SHALL tell agents to write new content as SysML text and then run `sysml check`, and to use the tools for refactors.

- Satisfied by: SkillsInstall, ToolDispatch, AgentGuides

1.1.1 **TFA-01.1 NewPackage** (requirement) <!-- qn: ReqTextFirstAuthoring::TextFirstAuthoringCapability::TextFirstForNewContent::NewPackage -->

WHEN an agent adds a package with ten definitions THEN it writes one file and runs one `sysml check` call

1.2 **TFA-02 TransactionalApply** (requirement) <!-- qn: ReqTextFirstAuthoring::TextFirstAuthoringCapability::TransactionalApply -->

`sysml apply --ops` SHALL run all operations in one transaction and write nothing if any operation fails.

- Satisfied by: BatchApply, ModelVerbs

1.2.1 **TFA-02.1 FailureRollsBack** (requirement) <!-- qn: ReqTextFirstAuthoring::TextFirstAuthoringCapability::TransactionalApply::FailureRollsBack -->

WHEN the third of five operations fails THEN no file changes and the output names operation 3 and its error

1.3 **TFA-03 RenameInText** (requirement) <!-- qn: ReqTextFirstAuthoring::TextFirstAuthoringCapability::RenameInText -->

`sysml check` SHALL NOT move an element ID on its own after a rename done in text, and SHALL hint to use `sysml rename` when a probable rename is found.

- Satisfied by: CheckReport, ElementIds

1.3.1 **TFA-03.1 ProbableRename** (requirement) <!-- qn: ReqTextFirstAuthoring::TextFirstAuthoringCapability::RenameInText::ProbableRename -->

WHEN an element disappears and one with identical content appears in the same file THEN check reports a probable rename with the hint

1.4 **TFA-04 ReloadOnDiskChange** (requirement) <!-- qn: ReqTextFirstAuthoring::TextFirstAuthoringCapability::ReloadOnDiskChange -->

The editor SHALL reload a workspace file changed on disk. When the open document has unsaved edits, it SHALL keep them and show a notice that names the file and offers Compare, Keep Mine and Use the File on Disk. Keep Mine SHALL change neither the text nor the file; tools SHALL refuse to edit that file until the user saves it.

- Satisfied by: EditRequests, Activation

1.4.1 **TFA-04.1 AgentWritesAFile** (requirement) <!-- qn: ReqTextFirstAuthoring::TextFirstAuthoringCapability::ReloadOnDiskChange::AgentWritesAFile -->

WHEN a file changes on disk and is not open with unsaved edits THEN the tree and open diagrams update without a prompt

1.5 **TFA-05 DiskChangeNoticesDoNotDisturb** (requirement) <!-- qn: ReqTextFirstAuthoring::TextFirstAuthoringCapability::DiskChangeNoticesDoNotDisturb -->

A disk change notice SHALL not block and SHALL appear once per change; files changed together SHALL share one notice. None SHALL appear when both hold the same content, for a file that is saved automatically, or for a change that the editor or its server made. `sysml_ui_state` SHALL list the notices.

- Satisfied by: EditRequests, AgentTools

1.5.1 **TFA-05.1 ManyFilesChangeAtOnce** (requirement) <!-- qn: ReqTextFirstAuthoring::TextFirstAuthoringCapability::DiskChangeNoticesDoNotDisturb::ManyFilesChangeAtOnce -->

WHEN switching a branch changes 30 files with unsaved edits THEN one notice appears for all of them, which offers to review them one by one
