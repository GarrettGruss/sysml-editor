package ReqDodafLibrary {
    private import Arch::*;
    requirement <'DLB'> DodafLibraryCapability {
        doc /* The library of SysML v2 definitions used to tag model elements for DoDAF views. */
        @SpecRef { spec = "openspec/specs/dodaf-library/spec.md"; title = "Purpose"; }
        @Status { value = "implemented"; }
        requirement <'DLB-01'> ShippedMetadataLibrary {
            doc /* The extension SHALL ship `DoDAF.sysml`, a package of `metadata def`s: `ArchitectureDescription`, `Vision`, `Capability`, `OperationalPerformer`, `OperationalActivity`, `OperationalExchange`, `Organization`, `System`, `SystemFunction`, `Standard`, `OV1Graphic`. The command `SysML: Add DoDAF Library` and the generator SHALL copy it into the workspace on request without overwriting an existing file. */
            @SpecRef { spec = "openspec/specs/dodaf-library/spec.md"; title = "Shipped metadata library"; }
            @Status { value = "implemented"; }
            requirement <'DLB-01.1'> LibraryParses {
                doc /* WHEN the library file is parsed THEN it has no syntax or unresolved-name errors and declares every metadata def above */
                @SpecRef { spec = "openspec/specs/dodaf-library/spec.md"; title = "Shipped metadata library: Library parses"; }
            }
        }
        requirement <'DLB-02'> ModelsAreFoundByMetadataThenByStructure {
            doc /* For each DoDAF model the generator SHALL select elements by their DoDAF metadata annotation (`@OperationalPerformer`), and fall back to structure (an `action` owned by an annotated performer) where the mapping table says so. An element with no annotation that no such fallback selects SHALL NOT appear in a view, except in AV-2 and DIV-2. */
            @SpecRef { spec = "openspec/specs/dodaf-library/spec.md"; title = "Models are found by metadata, then by structure"; }
            @Status { value = "implemented"; }
            requirement <'DLB-02.1'> AnnotatedPerformer {
                doc /* WHEN a part usage is annotated `@OperationalPerformer` THEN it is listed in OV-2 and in the AV-2 dictionary as kind Operational Performer; OV-4 lists it only when it is annotated `@Organization` */
                @SpecRef { spec = "openspec/specs/dodaf-library/spec.md"; title = "Models are found by metadata, then by structure: Annotated performer"; }
            }
        }
        requirement <'DLB-03'> UntaggedElementsInAV2AndDIV2 {
            doc /* AV-2 SHALL also list the untagged part, item and requirement definitions, requirements and system-level flows that a reader meets in the other views, and DIV-2 SHALL list item and attribute definitions with or without an annotation. */
            @SpecRef { spec = "openspec/specs/dodaf-library/spec.md"; title = "Untagged elements in AV-2 and DIV-2"; }
            @Status { value = "implemented"; }
            requirement <'DLB-03.1'> UntaggedDataItem {
                doc /* WHEN an `item def` with an attribute has no annotation THEN it is listed in AV-2 and its attribute is a row of DIV-2 */
                @SpecRef { spec = "openspec/specs/dodaf-library/spec.md"; title = "Untagged elements in AV-2 and DIV-2: Untagged data item"; }
            }
        }
        requirement <'DLB-04'> MappingTable {
            doc /* The mapping from each core model to SysML v2 constructs and to a diagram kind or table SHALL be documented in `docs/dodaf.md` and returned by `sysml_dodaf_generate` with `plan: true`. */
            @SpecRef { spec = "openspec/specs/dodaf-library/spec.md"; title = "Mapping table"; }
            @Status { value = "implemented"; }
            requirement <'DLB-04.1'> PlanListsEveryView {
                doc /* WHEN an agent calls `sysml_dodaf_generate` with `plan: true` THEN each of the 17 views is listed with its form (diagram kind or table), its root element and what is missing */
                @SpecRef { spec = "openspec/specs/dodaf-library/spec.md"; title = "Mapping table: Plan lists every view"; }
            }
        }
    }
    satisfy DodafLibraryCapability::ShippedMetadataLibrary by ExtensionHostStructure::DodafGenerate;
    satisfy DodafLibraryCapability::ShippedMetadataLibrary by RustCoreEditStructure::DodafTools;
    satisfy DodafLibraryCapability::ModelsAreFoundByMetadataThenByStructure by ExtensionHostStructure::DodafPlan;
    satisfy DodafLibraryCapability::ModelsAreFoundByMetadataThenByStructure by RustCoreEditStructure::DodafTools;
    satisfy DodafLibraryCapability::UntaggedElementsInAV2AndDIV2 by ExtensionHostStructure::DodafGenerate;
    satisfy DodafLibraryCapability::UntaggedElementsInAV2AndDIV2 by RustCoreEditStructure::DodafTools;
    satisfy DodafLibraryCapability::MappingTable by ExtensionHostStructure::DodafPlan;
    satisfy DodafLibraryCapability::MappingTable by RustCoreEditStructure::DodafTools;
    // derived from 4 of 4 requirements (leaves of ExtensionHost satisfy them); not a judgement of its own
    satisfy DodafLibraryCapability by ExtensionHostStructure::ExtensionHost;
    // derived from 4 of 4 requirements (leaves of RustCore satisfy them); not a judgement of its own
    satisfy DodafLibraryCapability by RustCoreStructure::RustCore;
}
