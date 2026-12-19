# PhysicalModel <!-- qn: SysMLEditorRequirements::PhysicalModel -->

1 **PHYS physicalModelCapability** (requirement) <!-- qn: SysMLEditorRequirements::PhysicalModel::physicalModelCapability -->

The generated physical model of a codebase, the reviewed allocation link from the logical model to it and the drift checks that fail when they disagree. (The delta spec has no Purpose; this text is written from the proposal of add-logical-physical-model.)

1.1 **PHYS-01 generatedPhysicalModel** (requirement) <!-- qn: SysMLEditorRequirements::PhysicalModel::physicalModelCapability::generatedPhysicalModel -->

The system SHALL generate a physical SysML model from a codebase, with a `part` or `action` per module and public entry point, each carrying `@CodeRef { path; symbol; language; }`. The generated file SHALL NOT be hand-edited.

- Satisfied by: extractorFramework, rustExtractor, typeScriptExtractor, physicalModelBuilder

1.1.1 **PHYS-01.1 extractAModule** (requirement) <!-- qn: SysMLEditorRequirements::PhysicalModel::physicalModelCapability::generatedPhysicalModel::extractAModule -->

WHEN `sysml physical extract src --lang rust` runs on a crate with a public function THEN the output holds an `action` whose `@CodeRef` names that path, symbol and language

1.1.2 **PHYS-01.2 regenerationIsStable** (requirement) <!-- qn: SysMLEditorRequirements::PhysicalModel::physicalModelCapability::generatedPhysicalModel::regenerationIsStable -->

WHEN extraction runs twice on unchanged code THEN the two outputs are identical

1.2 **PHYS-02 stableIDsAcrossMovesAndRenames** (requirement) <!-- qn: SysMLEditorRequirements::PhysicalModel::physicalModelCapability::stableIDsAcrossMovesAndRenames -->

The extractor SHALL reuse an element's `e_` ID when its symbol only moved or was renamed.

- Satisfied by: physicalIdAssigner

1.2.1 **PHYS-02.1 renamedFunction** (requirement) <!-- qn: SysMLEditorRequirements::PhysicalModel::physicalModelCapability::stableIDsAcrossMovesAndRenames::renamedFunction -->

WHEN a function is renamed without other change and extraction reruns THEN the element keeps its ID and its allocations

1.3 **PHYS-03 allocationLink** (requirement) <!-- qn: SysMLEditorRequirements::PhysicalModel::physicalModelCapability::allocationLink -->

Logical functions and components SHALL be linked to physical elements by SysML `allocate` in a separate reviewed file, referencing elements by ID.

- Satisfied by: allocationFileCodec, allocationEditor

1.3.1 **PHYS-03.1 allocationSurvivesAMove** (requirement) <!-- qn: SysMLEditorRequirements::PhysicalModel::physicalModelCapability::allocationLink::allocationSurvivesAMove -->

WHEN an allocated symbol moves to another file THEN the allocation still resolves

1.4 **PHYS-04 driftChecks** (requirement) <!-- qn: SysMLEditorRequirements::PhysicalModel::physicalModelCapability::driftChecks -->

`sysml validate` and `sysml physical check` SHALL report logical functions with no allocation, significant physical elements that trace to no logical element and are not marked infrastructure, and allocations to removed symbols, naming the symbol.

- Satisfied by: driftChecker, physicalVerbRunner

1.4.1 **PHYS-04.1 unallocatedFunction** (requirement) <!-- qn: SysMLEditorRequirements::PhysicalModel::physicalModelCapability::driftChecks::unallocatedFunction -->

WHEN a logical function has no allocation THEN validation reports an error naming it

1.4.2 **PHYS-04.2 removedSymbol** (requirement) <!-- qn: SysMLEditorRequirements::PhysicalModel::physicalModelCapability::driftChecks::removedSymbol -->

WHEN an allocation targets a symbol no longer in the code THEN validation reports an error naming the symbol and path

1.4.3 **PHYS-04.3 infrastructureElement** (requirement) <!-- qn: SysMLEditorRequirements::PhysicalModel::physicalModelCapability::driftChecks::infrastructureElement -->

WHEN a physical element is marked infrastructure THEN it is not reported as untraced

1.4.4 **PHYS-04.4 hierarchicalArchitectureCheck** (requirement) <!-- qn: SysMLEditorRequirements::PhysicalModel::physicalModelCapability::driftChecks::hierarchicalArchitectureCheck -->

WHEN `architecture-check = true` and an interface joins two subsystems THEN it covers the code dependencies between the components beneath them, an edge between two components inside one subsystem needs an interface below their common ancestor, an edge between a component and one of its own descendants is internal and not reported, and an interface is reported as unrealised only when no code dependency runs between the two subtrees, unless its definition carries `@Protocol`

1.5 **PHYS-05 rustImplementationOnly** (requirement) <!-- qn: SysMLEditorRequirements::PhysicalModel::physicalModelCapability::rustImplementationOnly -->

The feature SHALL be implemented in a Rust crate extending the core library and exposed through the `sysml` CLI and agent tools.

- Satisfied by: physicalModeler, physicalCommands, physicalToolHandlers

1.5.1 **PHYS-05.1 agentTool** (requirement) <!-- qn: SysMLEditorRequirements::PhysicalModel::physicalModelCapability::rustImplementationOnly::agentTool -->

WHEN an agent calls the check tool THEN it returns the same findings as `sysml physical check`

Satisfaction: the components whose code implements each requirement (one comment per requirement names the code).

crates/sysml-physical/src/extract/mod.rs (framework), rust.rs and typescript.rs (python.rs too) find modules and entry points; model.rs builds the generated part and action tree with @CodeRef; main implementers only

crates/sysml-physical/src/ids.rs reuses the e_ ID when a symbol moved or was renamed

crates/sysml-physical/src/alloc.rs reads and writes the allocations file; allocate.rs adds and removes allocations by ID

crates/sysml-physical/src/check.rs reports unallocated functions, untraced physical elements and allocations to removed symbols; crates/sysml-physical/src/run.rs check_dir runs `sysml physical check`

Cross-cutting: the whole crates/sysml-physical crate (no TypeScript implementation) is exposed through crates/sysml-cli/src/physical_cmd.rs and crates/sysml-physical/src/tools.rs

