# DodafTables <!-- qn: SysMLEditorRequirements::DodafTables -->

1 **DODT dodafTablesCapability** (requirement) <!-- qn: SysMLEditorRequirements::DodafTables::dodafTablesCapability -->

The tabular DoDAF views derived from the tagged model.

1.1 **DODT-01 tableBuilders** (requirement) <!-- qn: SysMLEditorRequirements::DodafTables::dodafTablesCapability::tableBuilders -->

The tool layer SHALL build the rows of AV-1, AV-2, CV-1, OV-4, OV-5a, SV-5a, StdV-1 and DIV-2 from the model index alone, deterministically, and return them as JSON, Markdown or CSV. Builders SHALL NOT import `vscode`.

- Satisfied by: dodafTableBuilder, dodafToolHandlers

1.1.1 **DODT-01.1 sameInputSameOutput** (requirement) <!-- qn: SysMLEditorRequirements::DodafTables::dodafTablesCapability::tableBuilders::sameInputSameOutput -->

WHEN a builder runs twice on an unchanged model THEN the output is byte-identical (rows sorted by qualified name unless the view defines an order)

1.2 **DODT-02 dictionaryAndStandards** (requirement) <!-- qn: SysMLEditorRequirements::DodafTables::dodafTablesCapability::dictionaryAndStandards -->

AV-2 SHALL list every DoDAF-annotated element (name, DoDAF kind, definition from documentation). StdV-1 SHALL list each `@Standard` element with its identifier, title and the elements that cite it.

- Satisfied by: dodafTableBuilder, dodafToolHandlers

1.2.1 **DODT-02.1 missingDefinition** (requirement) <!-- qn: SysMLEditorRequirements::DodafTables::dodafTablesCapability::dictionaryAndStandards::missingDefinition -->

WHEN an annotated element has no documentation THEN its AV-2 row shows an empty definition and the generator's report names it

1.3 **DODT-03 decompositionAndAllocation** (requirement) <!-- qn: SysMLEditorRequirements::DodafTables::dodafTablesCapability::decompositionAndAllocation -->

OV-5a SHALL be an indented tree of operational activities by containment. SV-5a SHALL be a matrix of system functions against operational activities, one mark per `allocate` or `satisfy` relationship; rows or columns with no mark SHALL be reported.

- Satisfied by: dodafTableBuilder, dodafToolHandlers

1.3.1 **DODT-03.1 allocationCase** (requirement) <!-- qn: SysMLEditorRequirements::DodafTables::dodafTablesCapability::decompositionAndAllocation::allocationCase -->

WHEN system function `Track` is allocated to activity `Observe` THEN the SV-5a cell (Observe, Track) is marked and no other cell in that row is

Satisfaction: the components whose code implements each implemented requirement. Acceptance criteria are covered through their parent requirement.

DODT-01: the table builders (buildAv1, buildAv2, buildCv1, buildOv4, buildOv5a, buildSv5a, buildStdV1, buildDiv2) in src/dodaf/tables/*.ts with render.ts for JSON, Markdown and CSV, and build_av2, build_sv5a and the other build_* functions in crates/sysml-core/src/tools/dodaf_tables.rs, none importing vscode

DODT-02: buildAv2 (src/dodaf/tables/dictionary.ts) and buildStdV1 (catalog.ts), with build_av2 and build_std_v1 in dodaf_tables.rs

DODT-03: buildOv5a (src/dodaf/tables/trees.ts) and buildSv5a (matrix.ts), with build_sv5a in dodaf_tables.rs

