_Exported from package `ReqDodafTables` on 2026-12-22T23:40:38Z. A snapshot: regenerate it to refresh._

# ReqDodafTables <!-- qn: ReqDodafTables -->

1 **DTB DodafTablesCapability** (requirement) <!-- qn: ReqDodafTables::DodafTablesCapability -->

The tabular DoDAF views derived from the tagged model.

- Satisfied by: ExtensionHost, RustCore

1.1 **DTB-01 TableBuilders** (requirement) <!-- qn: ReqDodafTables::DodafTablesCapability::TableBuilders -->

The tool layer SHALL build the rows of AV-1, AV-2, CV-1, OV-4, OV-5a, SV-5a, StdV-1 and DIV-2 from the model index alone, deterministically, and return them as JSON, Markdown or CSV. Builders SHALL NOT import `vscode`.

- Satisfied by: DodafGenerate, DodafTools

1.1.1 **DTB-01.1 SameInputSameOutput** (requirement) <!-- qn: ReqDodafTables::DodafTablesCapability::TableBuilders::SameInputSameOutput -->

WHEN a builder runs twice on an unchanged model THEN the output is byte-identical (each view has a fixed row order)

1.2 **DTB-02 DictionaryAndStandards** (requirement) <!-- qn: ReqDodafTables::DodafTablesCapability::DictionaryAndStandards -->

AV-2 SHALL list every DoDAF-annotated element, and the untagged elements named in the `dodaf-library` capability, sorted by the name shown (name, kind, definition from documentation, attributes of a data item). StdV-1 SHALL list each `@Standard` element with its identifier, title and the elements that cite it.

- Satisfied by: DodafGenerate, DodafTools

1.2.1 **DTB-02.1 MissingDefinition** (requirement) <!-- qn: ReqDodafTables::DodafTablesCapability::DictionaryAndStandards::MissingDefinition -->

WHEN an annotated element has no documentation THEN its AV-2 row shows an empty definition and the generator's report names it

1.3 **DTB-03 DecompositionAndAllocation** (requirement) <!-- qn: ReqDodafTables::DodafTablesCapability::DecompositionAndAllocation -->

OV-5a SHALL be an indented tree of operational activities by containment. SV-5a SHALL be a matrix of system functions against operational activities, one mark per `allocate` or `satisfy` relationship; rows or columns with no mark SHALL be reported.

- Satisfied by: DodafGenerate, DodafTools

1.3.1 **DTB-03.1 Allocation** (requirement) <!-- qn: ReqDodafTables::DodafTablesCapability::DecompositionAndAllocation::Allocation -->

WHEN system function `Track` is allocated to activity `Observe` THEN the SV-5a cell (Observe, Track) is marked and no other cell in that row is
