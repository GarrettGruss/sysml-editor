package ReqTextFirstAuthoring {
    private import Arch::*;
    requirement <'TFA'> TextFirstAuthoringCapability {
        doc /* How agents write new model content as SysML text and verify it with `sysml check` and `sysml apply`, with the tools kept for refactors. */
        @SpecRef { spec = "openspec/specs/text-first-authoring/spec.md"; title = "Purpose"; }
        @Status { value = "implemented"; }
        requirement <'TFA-01'> TextFirstForNewContent {
            doc /* The agent instructions and skills SHALL tell agents to write new content as SysML text and then run `sysml check`, and to use the tools for refactors. */
            @SpecRef { spec = "openspec/specs/text-first-authoring/spec.md"; title = "Text first for new content"; }
            @Status { value = "implemented"; }
            requirement <'TFA-01.1'> NewPackage {
                doc /* WHEN an agent adds a package with ten definitions THEN it writes one file and runs one `sysml check` call */
                @SpecRef { spec = "openspec/specs/text-first-authoring/spec.md"; title = "Text first for new content: New package"; }
            }
        }
        requirement <'TFA-02'> TransactionalApply {
            doc /* `sysml apply --ops` SHALL run all operations in one transaction and write nothing if any operation fails. */
            @SpecRef { spec = "openspec/specs/text-first-authoring/spec.md"; title = "Transactional apply"; }
            @Status { value = "implemented"; }
            requirement <'TFA-02.1'> FailureRollsBack {
                doc /* WHEN the third of five operations fails THEN no file changes and the output names operation 3 and its error */
                @SpecRef { spec = "openspec/specs/text-first-authoring/spec.md"; title = "Transactional apply: Failure rolls back"; }
            }
        }
        requirement <'TFA-03'> RenameInText {
            doc /* `sysml check` SHALL NOT move an element ID on its own after a rename done in text, and SHALL hint to use `sysml rename` when a probable rename is found. */
            @SpecRef { spec = "openspec/specs/text-first-authoring/spec.md"; title = "Rename in text"; }
            @Status { value = "implemented"; }
            requirement <'TFA-03.1'> ProbableRename {
                doc /* WHEN an element disappears and one with identical content appears in the same file THEN check reports a probable rename with the hint */
                @SpecRef { spec = "openspec/specs/text-first-authoring/spec.md"; title = "Rename in text: Probable rename"; }
            }
        }
        requirement <'TFA-04'> ReloadOnDiskChange {
            doc /* The editor SHALL reload a workspace file changed on disk. When the open document has unsaved edits, it SHALL keep them and show a notice that names the file and offers Compare, Keep Mine and Use the File on Disk. Keep Mine SHALL change neither the text nor the file; tools SHALL refuse to edit that file until the user saves it. */
            @SpecRef { spec = "openspec/specs/text-first-authoring/spec.md"; title = "Reload on disk change"; }
            @Status { value = "implemented"; }
            requirement <'TFA-04.1'> AgentWritesAFile {
                doc /* WHEN a file changes on disk and is not open with unsaved edits THEN the tree and open diagrams update without a prompt */
                @SpecRef { spec = "openspec/specs/text-first-authoring/spec.md"; title = "Reload on disk change: Agent writes a file"; }
            }
        }
        requirement <'TFA-05'> DiskChangeNoticesDoNotDisturb {
            doc /* A disk change notice SHALL not block and SHALL appear once per change; files changed together SHALL share one notice. None SHALL appear when both hold the same content, for a file that is saved automatically, or for a change that the editor or its server made. `sysml_ui_state` SHALL list the notices. */
            @SpecRef { spec = "openspec/specs/text-first-authoring/spec.md"; title = "Disk change notices do not disturb"; }
            @Status { value = "implemented"; }
            requirement <'TFA-05.1'> ManyFilesChangeAtOnce {
                doc /* WHEN switching a branch changes 30 files with unsaved edits THEN one notice appears for all of them, which offers to review them one by one */
                @SpecRef { spec = "openspec/specs/text-first-authoring/spec.md"; title = "Disk change notices do not disturb: Many files change at once"; }
            }
        }
    }
    satisfy TextFirstAuthoringCapability::TextFirstForNewContent by CliStructure::SkillsInstall;
    satisfy TextFirstAuthoringCapability::TextFirstForNewContent by RustCoreEditStructure::ToolDispatch;
    satisfy TextFirstAuthoringCapability::TextFirstForNewContent by McpServerStructure::AgentGuides;
    satisfy TextFirstAuthoringCapability::TransactionalApply by RustCoreEditStructure::BatchApply;
    satisfy TextFirstAuthoringCapability::TransactionalApply by CliStructure::ModelVerbs;
    satisfy TextFirstAuthoringCapability::RenameInText by RustCoreStructure::CheckReport;
    satisfy TextFirstAuthoringCapability::RenameInText by RustCoreStructure::ElementIds;
    satisfy TextFirstAuthoringCapability::ReloadOnDiskChange by ExtensionHostStructure::EditRequests;
    satisfy TextFirstAuthoringCapability::ReloadOnDiskChange by ExtensionHostStructure::Activation;
    satisfy TextFirstAuthoringCapability::DiskChangeNoticesDoNotDisturb by ExtensionHostStructure::EditRequests;
    satisfy TextFirstAuthoringCapability::DiskChangeNoticesDoNotDisturb by McpServerStructure::AgentTools;
    // derived from 3 of 5 requirements (leaves of RustCore satisfy them); not a judgement of its own
    satisfy TextFirstAuthoringCapability by RustCoreStructure::RustCore;
    // derived from 2 of 5 requirements (leaves of Cli satisfy them); not a judgement of its own
    satisfy TextFirstAuthoringCapability by CliStructure::Cli;
    // derived from 2 of 5 requirements (leaves of ExtensionHost satisfy them); not a judgement of its own
    satisfy TextFirstAuthoringCapability by ExtensionHostStructure::ExtensionHost;
    // derived from 2 of 5 requirements (leaves of McpServer satisfy them); not a judgement of its own
    satisfy TextFirstAuthoringCapability by McpServerStructure::McpServer;
}
