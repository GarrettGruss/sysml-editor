package ReqDodafTables {
    private import Arch::*;
    requirement <'DTB'> DodafTablesCapability {
        doc /* The tabular DoDAF views derived from the tagged model. */
        @SpecRef { spec = "openspec/specs/dodaf-tables/spec.md"; title = "Purpose"; }
        @Status { value = "implemented"; }
        requirement <'DTB-01'> TableBuilders {
            doc /* The tool layer SHALL build the rows of AV-1, AV-2, CV-1, OV-4, OV-5a, SV-5a, StdV-1 and DIV-2 from the model index alone, deterministically, and return them as JSON, Markdown or CSV. Builders SHALL NOT import `vscode`. */
            @SpecRef { spec = "openspec/specs/dodaf-tables/spec.md"; title = "Table builders"; }
            @Status { value = "implemented"; }
            requirement <'DTB-01.1'> SameInputSameOutput {
                doc /* WHEN a builder runs twice on an unchanged model THEN the output is byte-identical (each view has a fixed row order) */
                @SpecRef { spec = "openspec/specs/dodaf-tables/spec.md"; title = "Table builders: Same input, same output"; }
            }
        }
        requirement <'DTB-02'> DictionaryAndStandards {
            doc /* AV-2 SHALL list every DoDAF-annotated element, and the untagged elements named in the `dodaf-library` capability, sorted by the name shown (name, kind, definition from documentation, attributes of a data item). StdV-1 SHALL list each `@Standard` element with its identifier, title and the elements that cite it. */
            @SpecRef { spec = "openspec/specs/dodaf-tables/spec.md"; title = "Dictionary and standards"; }
            @Status { value = "implemented"; }
            requirement <'DTB-02.1'> MissingDefinition {
                doc /* WHEN an annotated element has no documentation THEN its AV-2 row shows an empty definition and the generator's report names it */
                @SpecRef { spec = "openspec/specs/dodaf-tables/spec.md"; title = "Dictionary and standards: Missing definition"; }
            }
        }
        requirement <'DTB-03'> DecompositionAndAllocation {
            doc /* OV-5a SHALL be an indented tree of operational activities by containment. SV-5a SHALL be a matrix of system functions against operational activities, one mark per `allocate` or `satisfy` relationship; rows or columns with no mark SHALL be reported. */
            @SpecRef { spec = "openspec/specs/dodaf-tables/spec.md"; title = "Decomposition and allocation"; }
            @Status { value = "implemented"; }
            requirement <'DTB-03.1'> Allocation {
                doc /* WHEN system function `Track` is allocated to activity `Observe` THEN the SV-5a cell (Observe, Track) is marked and no other cell in that row is */
                @SpecRef { spec = "openspec/specs/dodaf-tables/spec.md"; title = "Decomposition and allocation: Allocation"; }
            }
        }
    }
    satisfy DodafTablesCapability::TableBuilders by ExtensionHostStructure::DodafGenerate;
    satisfy DodafTablesCapability::TableBuilders by RustCoreEditStructure::DodafTools;
    satisfy DodafTablesCapability::DictionaryAndStandards by ExtensionHostStructure::DodafGenerate;
    satisfy DodafTablesCapability::DictionaryAndStandards by RustCoreEditStructure::DodafTools;
    satisfy DodafTablesCapability::DecompositionAndAllocation by ExtensionHostStructure::DodafGenerate;
    satisfy DodafTablesCapability::DecompositionAndAllocation by RustCoreEditStructure::DodafTools;
    // derived from 3 of 3 requirements (leaves of ExtensionHost satisfy them); not a judgement of its own
    satisfy DodafTablesCapability by ExtensionHostStructure::ExtensionHost;
    // derived from 3 of 3 requirements (leaves of RustCore satisfy them); not a judgement of its own
    satisfy DodafTablesCapability by RustCoreStructure::RustCore;
}
