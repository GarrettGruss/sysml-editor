package ReqDodafDocument {
    private import Arch::*;
    requirement <'DDC'> DodafDocumentCapability {
        doc /* Generation of the DoDAF 2.02 architecture description document from the model. */
        @SpecRef { spec = "openspec/specs/dodaf-document/spec.md"; title = "Purpose"; }
        @Status { value = "implemented"; }
        requirement <'DDC-01'> GenerateADocument {
            doc /* The command `SysML: Generate DoDAF Document` and the tool `sysml_dodaf_generate` SHALL take an architecture root package and an output folder (default `docs/dodaf/`) and produce `<folder>/<Name>.md` plus `<folder>/images/`. The document has one section per view in the scope, in DoDAF order, each with a title, the model number and an SVG or PNG image or a Markdown table. The tool SHALL accept `views` to narrow the set, `format` (`svg` or `png`) and `plan` to report without writing. */
            @SpecRef { spec = "openspec/specs/dodaf-document/spec.md"; title = "Generate a document"; }
            @Status { value = "implemented"; }
            requirement <'DDC-01.1'> FullDocument {
                doc /* WHEN the tool runs on the example architecture THEN the folder holds the Markdown file and one image per diagram view, and every image link in the file resolves */
                @SpecRef { spec = "openspec/specs/dodaf-document/spec.md"; title = "Generate a document: Full document"; }
            }
        }
        requirement <'DDC-02'> DiagramsAreCreatedOnDemand {
            doc /* For each diagram view whose `.sysmld` file is missing the generator SHALL create it through the diagram tools; an existing diagram SHALL be reused and not overwritten, so the user's layout is kept, unless `refresh` is given. New diagrams are auto-laid-out. Images come from the diagram view; with no diagram editor available the generator SHALL write the table views, list the diagram views as skipped and say why. */
            @SpecRef { spec = "openspec/specs/dodaf-document/spec.md"; title = "Diagrams are created on demand"; }
            @Status { value = "implemented"; }
            requirement <'DDC-02.1'> ExistingLayoutKept {
                doc /* WHEN the diagram file of OV-2 already exists with positions and `refresh` is not given THEN the generator exports it unchanged */
                @SpecRef { spec = "openspec/specs/dodaf-document/spec.md"; title = "Diagrams are created on demand: Existing layout kept"; }
            }
        }
        requirement <'DDC-03'> RefreshOfExistingDiagrams {
            doc /* With `refresh`, the generator SHALL make the planned diagram files again from the current model. It SHALL keep a diagram that is open with unsaved changes and report it as a gap. */
            @SpecRef { spec = "openspec/specs/dodaf-document/spec.md"; title = "Refresh of existing diagrams"; }
            @Status { value = "implemented"; }
            requirement <'DDC-03.1'> ModelChanged {
                doc /* WHEN a performer was added to the model and the generator runs with `refresh` THEN the OV-2 diagram file is made again and shows the new performer */
                @SpecRef { spec = "openspec/specs/dodaf-document/spec.md"; title = "Refresh of existing diagrams: Model changed"; }
            }
        }
        requirement <'DDC-04'> NeverWritesTheModel {
            doc /* Generation SHALL write only `.sysmld` files and the output folder. With `addLibrary` the tool SHALL only copy `DoDAF.sysml` into the workspace. A view with no matching elements SHALL be written as a section stating that no elements are tagged, not omitted. */
            @SpecRef { spec = "openspec/specs/dodaf-document/spec.md"; title = "Never writes the model"; }
            @Status { value = "implemented"; }
            requirement <'DDC-04.1'> EmptyView {
                doc /* WHEN no element is annotated `@Standard` THEN the StdV-1 section says so and the report lists it */
                @SpecRef { spec = "openspec/specs/dodaf-document/spec.md"; title = "Never writes the model: Empty view"; }
            }
        }
        requirement <'DDC-05'> AgentSkill {
            doc /* The extension SHALL ship the `sysml-dodaf` skill, installed like the other skills, describing the workflow: tag, plan, fix gaps, generate, review. */
            @SpecRef { spec = "openspec/specs/dodaf-document/spec.md"; title = "Agent skill"; }
            @Status { value = "implemented"; }
            requirement <'DDC-05.1'> SkillInstalled {
                doc /* WHEN skills are installed THEN `sysml-dodaf/SKILL.md` exists and names `sysml_dodaf_generate` */
                @SpecRef { spec = "openspec/specs/dodaf-document/spec.md"; title = "Agent skill: Skill installed"; }
            }
        }
    }
    satisfy DodafDocumentCapability::GenerateADocument by ExtensionHostStructure::DodafGenerate;
    satisfy DodafDocumentCapability::GenerateADocument by RustCoreEditStructure::DodafTools;
    satisfy DodafDocumentCapability::DiagramsAreCreatedOnDemand by RustCoreEditStructure::DodafTools;
    satisfy DodafDocumentCapability::DiagramsAreCreatedOnDemand by ExtensionHostStructure::DodafGenerate;
    satisfy DodafDocumentCapability::RefreshOfExistingDiagrams by ExtensionHostStructure::DodafGenerate;
    satisfy DodafDocumentCapability::RefreshOfExistingDiagrams by RustCoreEditStructure::DodafTools;
    satisfy DodafDocumentCapability::NeverWritesTheModel by ExtensionHostStructure::DodafGenerate;
    satisfy DodafDocumentCapability::NeverWritesTheModel by RustCoreEditStructure::DodafTools;
    satisfy DodafDocumentCapability::AgentSkill by CliStructure::SkillsInstall;
    satisfy DodafDocumentCapability::AgentSkill by McpServerStructure::AgentGuides;
    // derived from 4 of 5 requirements (leaves of ExtensionHost satisfy them); not a judgement of its own
    satisfy DodafDocumentCapability by ExtensionHostStructure::ExtensionHost;
    // derived from 4 of 5 requirements (leaves of RustCore satisfy them); not a judgement of its own
    satisfy DodafDocumentCapability by RustCoreStructure::RustCore;
    // derived from 1 of 5 requirements (leaves of Cli satisfy them); not a judgement of its own
    satisfy DodafDocumentCapability by CliStructure::Cli;
    // derived from 1 of 5 requirements (leaves of McpServer satisfy them); not a judgement of its own
    satisfy DodafDocumentCapability by McpServerStructure::McpServer;
}
