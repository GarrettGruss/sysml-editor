# DodafDocument <!-- qn: SysMLEditorRequirements::DodafDocument -->

1 **DODD dodafDocumentCapability** (requirement) <!-- qn: SysMLEditorRequirements::DodafDocument::dodafDocumentCapability -->

Generation of the DoDAF 2.02 architecture description document from the model.

1.1 **DODD-01 generateADocument** (requirement) <!-- qn: SysMLEditorRequirements::DodafDocument::dodafDocumentCapability::generateADocument -->

The command `SysML: Generate DoDAF Document` and the tool `sysml_dodaf_generate` SHALL take an architecture root package and an output folder (default `docs/dodaf/`) and produce `<folder>/<Name>.md` plus `<folder>/images/`. The document has one section per view in the scope, in DoDAF order, each with a title, the model number and an SVG or PNG image or a Markdown table. The tool SHALL accept `views` to narrow the set, `format` (`svg` or `png`) and `plan` to report without writing.

- Satisfied by: dodafCommandFlow, dodafToolHandlers, dodafDocumentWriter

1.1.1 **DODD-01.1 fullDocument** (requirement) <!-- qn: SysMLEditorRequirements::DodafDocument::dodafDocumentCapability::generateADocument::fullDocument -->

WHEN the tool runs on the example architecture THEN the folder holds the Markdown file and one image per diagram view, and every image link in the file resolves

1.2 **DODD-02 diagramsAreCreatedOnDemand** (requirement) <!-- qn: SysMLEditorRequirements::DodafDocument::dodafDocumentCapability::diagramsAreCreatedOnDemand -->

For each diagram view whose `.sysmld` file is missing the generator SHALL create it through the diagram tools; an existing diagram SHALL be reused and never overwritten, so the user's layout is kept. New diagrams are auto-laid-out. Images come from the diagram view; with no diagram editor available the generator SHALL write the table views, list the diagram views as skipped and say why.

- Satisfied by: dodafToolHandlers, dodafDocumentWriter, dodafPlanner

1.2.1 **DODD-02.1 existingLayoutKept** (requirement) <!-- qn: SysMLEditorRequirements::DodafDocument::dodafDocumentCapability::diagramsAreCreatedOnDemand::existingLayoutKept -->

WHEN `OV-2.sysmld` already exists with positions THEN the generator exports it unchanged

1.3 **DODD-03 neverWritesTheModel** (requirement) <!-- qn: SysMLEditorRequirements::DodafDocument::dodafDocumentCapability::neverWritesTheModel -->

Generation SHALL write only `.sysmld` files and the output folder. A view with no matching elements SHALL be written as a section stating that no elements are tagged, not omitted.

- Satisfied by: dodafToolHandlers, dodafDocumentWriter

1.3.1 **DODD-03.1 emptyView** (requirement) <!-- qn: SysMLEditorRequirements::DodafDocument::dodafDocumentCapability::neverWritesTheModel::emptyView -->

WHEN no element is annotated `@Standard` THEN the StdV-1 section says so and the report lists it

1.4 **DODD-04 agentSkill** (requirement) <!-- qn: SysMLEditorRequirements::DodafDocument::dodafDocumentCapability::agentSkill -->

The extension SHALL ship the `sysml-dodaf` skill, installed like the other skills, describing the workflow: tag, plan, fix gaps, generate, review.

- Satisfied by: skills

1.4.1 **DODD-04.1 skillInstalled** (requirement) <!-- qn: SysMLEditorRequirements::DodafDocument::dodafDocumentCapability::agentSkill::skillInstalled -->

WHEN skills are installed THEN `sysml-dodaf/SKILL.md` exists and names `sysml_dodaf_generate`

Satisfaction: the components whose code implements each implemented requirement. Acceptance criteria are covered through their parent requirement.

DODD-01: the command sysml.dodaf.generate is registered by src/dodaf/commands.ts (registerDodafCommands) and picks root and folder in command-flow.ts (runGenerateCommand); the tool is generated in crates/sysml-core/src/tools/dodaf_gen.rs (generate, validate_folder) and, for the TypeScript core, src/dodaf/generate.ts (generateDocument, validateFolder) and document.ts (writeDocument)

DODD-02: dodaf_gen.rs plan_views and make_diagram create only the missing .sysmld and reuse existing ones; src/dodaf/generate.ts and diagram-builds.ts (makeDiagram, candidateBuilds) do the same for the TypeScript core

DODD-03: the generators write only the document, its images folder and .sysmld files: dodaf.rs returns a Plan of new files, and src/dodaf/generate.ts and workspace-files.ts (workspaceFiles) keep every path inside the workspace; the Rust generator returns a Plan of new files only

DODD-04: the sysml-dodaf skill text is bundled in src/skills/sysml-dodaf/SKILL.md (bundle.generated.ts) and installed by sysml skills and the extension

