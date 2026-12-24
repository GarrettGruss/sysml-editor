_Exported from package `ReqDodafLibrary` on 2026-12-24T15:25:32Z. A snapshot: regenerate it to refresh._

# ReqDodafLibrary <!-- qn: ReqDodafLibrary -->

1 **DLB DodafLibraryCapability** (requirement) <!-- qn: ReqDodafLibrary::DodafLibraryCapability -->

The library of SysML v2 definitions used to tag model elements for DoDAF views.

- Satisfied by: ExtensionHost, RustCore

1.1 **DLB-01 ShippedMetadataLibrary** (requirement) <!-- qn: ReqDodafLibrary::DodafLibraryCapability::ShippedMetadataLibrary -->

The extension SHALL ship `DoDAF.sysml`, a package of `metadata def`s: `ArchitectureDescription`, `Vision`, `Capability`, `OperationalPerformer`, `OperationalActivity`, `OperationalExchange`, `Organization`, `System`, `SystemFunction`, `Standard`, `OV1Graphic`. The command `SysML: Add DoDAF Library` and the generator SHALL copy it into the workspace on request without overwriting an existing file.

- Satisfied by: DodafGenerate, DodafTools

1.1.1 **DLB-01.1 LibraryParses** (requirement) <!-- qn: ReqDodafLibrary::DodafLibraryCapability::ShippedMetadataLibrary::LibraryParses -->

WHEN the library file is parsed THEN it has no syntax or unresolved-name errors and declares every metadata def above

1.2 **DLB-02 ModelsAreFoundByMetadataThenByStructure** (requirement) <!-- qn: ReqDodafLibrary::DodafLibraryCapability::ModelsAreFoundByMetadataThenByStructure -->

For each DoDAF model the generator SHALL select elements by their DoDAF metadata annotation (`@OperationalPerformer`), and fall back to structure (an `action` owned by an annotated performer) where the mapping table says so. An element with no annotation that no such fallback selects SHALL NOT appear in a view, except in AV-2 and DIV-2.

- Satisfied by: DodafPlan, DodafTools

1.2.1 **DLB-02.1 AnnotatedPerformer** (requirement) <!-- qn: ReqDodafLibrary::DodafLibraryCapability::ModelsAreFoundByMetadataThenByStructure::AnnotatedPerformer -->

WHEN a part usage is annotated `@OperationalPerformer` THEN it is listed in OV-2 and in the AV-2 dictionary as kind Operational Performer; OV-4 lists it only when it is annotated `@Organization`

1.3 **DLB-03 UntaggedElementsInAV2AndDIV2** (requirement) <!-- qn: ReqDodafLibrary::DodafLibraryCapability::UntaggedElementsInAV2AndDIV2 -->

AV-2 SHALL also list the untagged part, item and requirement definitions, requirements and system-level flows that a reader meets in the other views, and DIV-2 SHALL list item and attribute definitions with or without an annotation.

- Satisfied by: DodafGenerate, DodafTools

1.3.1 **DLB-03.1 UntaggedDataItem** (requirement) <!-- qn: ReqDodafLibrary::DodafLibraryCapability::UntaggedElementsInAV2AndDIV2::UntaggedDataItem -->

WHEN an `item def` with an attribute has no annotation THEN it is listed in AV-2 and its attribute is a row of DIV-2

1.4 **DLB-04 MappingTable** (requirement) <!-- qn: ReqDodafLibrary::DodafLibraryCapability::MappingTable -->

The mapping from each core model to SysML v2 constructs and to a diagram kind or table SHALL be documented in `docs/dodaf.md` and returned by `sysml_dodaf_generate` with `plan: true`.

- Satisfied by: DodafPlan, DodafTools

1.4.1 **DLB-04.1 PlanListsEveryView** (requirement) <!-- qn: ReqDodafLibrary::DodafLibraryCapability::MappingTable::PlanListsEveryView -->

WHEN an agent calls `sysml_dodaf_generate` with `plan: true` THEN each of the 17 views is listed with its form (diagram kind or table), its root element and what is missing
