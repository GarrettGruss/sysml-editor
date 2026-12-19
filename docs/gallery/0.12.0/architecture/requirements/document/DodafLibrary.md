# DodafLibrary <!-- qn: SysMLEditorRequirements::DodafLibrary -->

1 **DODL dodafLibraryCapability** (requirement) <!-- qn: SysMLEditorRequirements::DodafLibrary::dodafLibraryCapability -->

The library of SysML v2 definitions used to tag model elements for DoDAF views.

1.1 **DODL-01 shippedMetadataLibrary** (requirement) <!-- qn: SysMLEditorRequirements::DodafLibrary::dodafLibraryCapability::shippedMetadataLibrary -->

The extension SHALL ship `DoDAF.sysml`, a package of `metadata def`s: `ArchitectureDescription`, `Vision`, `Capability`, `OperationalPerformer`, `OperationalActivity`, `OperationalExchange`, `System`, `SystemFunction`, `Service`, `Standard`, `DataElement`. Each SHALL carry an optional `viewpoint` text and apply to the element kinds that fit it. A command and the generator SHALL copy it into the workspace on request without overwriting an existing file.

- Satisfied by: dodafLibrary, dodafToolHandlers

1.1.1 **DODL-01.1 libraryParses** (requirement) <!-- qn: SysMLEditorRequirements::DodafLibrary::dodafLibraryCapability::shippedMetadataLibrary::libraryParses -->

WHEN the library file is parsed THEN it has no syntax or unresolved-name errors and declares every metadata def above

1.2 **DODL-02 modelsAreFoundByMetadataThenByStructure** (requirement) <!-- qn: SysMLEditorRequirements::DodafLibrary::dodafLibraryCapability::modelsAreFoundByMetadataThenByStructure -->

For each DoDAF model the generator SHALL select elements by their DoDAF metadata annotation (`@OperationalPerformer`), and fall back to structure (an `action` owned by an annotated performer) where the mapping table says so. An element with no annotation SHALL not appear in any view.

- Satisfied by: dodafLibrary, dodafPlanner, dodafToolHandlers

1.2.1 **DODL-02.1 annotatedPerformer** (requirement) <!-- qn: SysMLEditorRequirements::DodafLibrary::dodafLibraryCapability::modelsAreFoundByMetadataThenByStructure::annotatedPerformer -->

WHEN a part usage is annotated `@OperationalPerformer` THEN it is listed in OV-2 and OV-4 and in the AV-2 dictionary as kind Operational Performer

1.3 **DODL-03 mappingTable** (requirement) <!-- qn: SysMLEditorRequirements::DodafLibrary::dodafLibraryCapability::mappingTable -->

The mapping from each core model to SysML v2 constructs and to a diagram kind or table SHALL be documented in `docs/dodaf.md` and returned by `sysml_dodaf_generate` with `plan: true`.

- Satisfied by: dodafPlanner, dodafToolHandlers

1.3.1 **DODL-03.1 planListsEveryView** (requirement) <!-- qn: SysMLEditorRequirements::DodafLibrary::dodafLibraryCapability::mappingTable::planListsEveryView -->

WHEN an agent calls `sysml_dodaf_generate` with `plan: true` THEN each of the 17 views is listed with its form (diagram kind or table), its root element and what is missing

Satisfaction: the components whose code implements each implemented requirement. Acceptance criteria are covered through their parent requirement.

DODL-01: the library resources/dodaf/DoDAF.sysml is copied without overwriting by src/dodaf/library.ts (addLibrary, command sysml.dodaf.addLibrary) and by crates/sysml-core/src/tools/dodaf.rs (call with addLibrary, create_only)

DODL-02: src/dodaf/library.ts (selectByMetadata, annotationNames, dodafTag) selects by metadata annotation, src/dodaf/mapping.ts (VIEWS) and structure.ts give the structural fallback; the Rust generator does the same in dodaf_gen.rs and dodaf_tables.rs (Dx::annotated)

DODL-03: the mapping from core models to constructs, diagram kind or table is data in src/dodaf/mapping.ts (VIEWS) and is returned with plan true by src/dodaf/plan.ts (planViews) and dodaf_gen.rs (plan_views); the document docs/dodaf.md is not a component

