_Exported from package `ReqPhysicalModel` on 2026-12-24T15:29:33Z. A snapshot: regenerate it to refresh._

# ReqPhysicalModel <!-- qn: ReqPhysicalModel -->

1 **PHM PhysicalModelCapability** (requirement) <!-- qn: ReqPhysicalModel::PhysicalModelCapability -->

The physical model generated from a codebase (modules, entry points and code references), with stable IDs and a drift check against the logical model.

- Satisfied by: SysmlPhysical, Cli

1.1 **PHM-01 GeneratedPhysicalModel** (requirement) <!-- qn: ReqPhysicalModel::PhysicalModelCapability::GeneratedPhysicalModel -->

The system SHALL generate a physical SysML model from a codebase, with a `part` or `action` per module and public entry point, each carrying `@CodeRef { path; symbol; language; }`. The generated file SHALL NOT be hand-edited.

- Satisfied by: SourceExtraction, PhysicalRun

1.1.1 **PHM-01.1 ExtractAModule** (requirement) <!-- qn: ReqPhysicalModel::PhysicalModelCapability::GeneratedPhysicalModel::ExtractAModule -->

WHEN `sysml physical extract src --lang rust` runs on a crate with a public function THEN the output holds an `action` whose `@CodeRef` names that path, symbol and language

1.1.2 **PHM-01.2 RegenerationIsStable** (requirement) <!-- qn: ReqPhysicalModel::PhysicalModelCapability::GeneratedPhysicalModel::RegenerationIsStable -->

WHEN extraction runs twice on unchanged code THEN the two outputs are identical

1.2 **PHM-02 StableIDsAcrossMovesAndRenames** (requirement) <!-- qn: ReqPhysicalModel::PhysicalModelCapability::StableIDsAcrossMovesAndRenames -->

The extractor SHALL reuse an element's `e_` ID when its symbol only moved or was renamed.

- Satisfied by: PhysicalIds

1.2.1 **PHM-02.1 RenamedFunction** (requirement) <!-- qn: ReqPhysicalModel::PhysicalModelCapability::StableIDsAcrossMovesAndRenames::RenamedFunction -->

WHEN a function is renamed without other change and extraction reruns THEN the element keeps its ID and its allocations

1.2.2 **PHM-02.2 RenameOrMoveWithAStaleHash** (requirement) <!-- qn: ReqPhysicalModel::PhysicalModelCapability::StableIDsAcrossMovesAndRenames::RenameOrMoveWithAStaleHash -->

WHEN a function body changed without regeneration and the function is then renamed or moved THEN the element keeps its ID only if exactly one new element fits by structure, and the output says that it was matched by structure and lists its allocations; otherwise it gets no ID from the old element, and the output lists the removed element, its candidates and the affected allocations

1.3 **PHM-03 StructuralDriftCheck** (requirement) <!-- qn: ReqPhysicalModel::PhysicalModelCapability::StructuralDriftCheck -->

`sysml physical extract --check` SHALL regenerate the model in memory, write nothing, and exit 1 only on structural differences (elements added, removed, renamed or moved, `@CodeRef` changes, call edges, IDs of existing elements), listing them. Differences in symbol hashes alone SHALL pass, with one summary line giving their count. CI SHALL use this command instead of a diff of the regenerated files.

- Satisfied by: PhysicalRun, PhysicalCommands

1.3.1 **PHM-03.1 BodyOnlyChange** (requirement) <!-- qn: ReqPhysicalModel::PhysicalModelCapability::StructuralDriftCheck::BodyOnlyChange -->

WHEN only a function body changed since the committed model THEN `--check` exits 0 and a full regeneration keeps every ID and allocation

1.3.2 **PHM-03.2 RenamedFunction** (requirement) <!-- qn: ReqPhysicalModel::PhysicalModelCapability::StructuralDriftCheck::RenamedFunction -->

WHEN a function was renamed THEN `--check` exits 1 and lists the rename

1.4 **PHM-04 AllocationLink** (requirement) <!-- qn: ReqPhysicalModel::PhysicalModelCapability::AllocationLink -->

Logical functions and components SHALL be linked to physical elements by SysML `allocate` in a separate reviewed file, referencing elements by ID.

- Satisfied by: AllocationRecords

1.4.1 **PHM-04.1 AllocationSurvivesAMove** (requirement) <!-- qn: ReqPhysicalModel::PhysicalModelCapability::AllocationLink::AllocationSurvivesAMove -->

WHEN an allocated symbol moves to another file THEN the allocation still resolves

1.5 **PHM-05 DriftChecks** (requirement) <!-- qn: ReqPhysicalModel::PhysicalModelCapability::DriftChecks -->

`sysml validate` and `sysml physical check` SHALL report logical functions with no allocation, significant physical elements that trace to no logical element and are not marked infrastructure, and allocations to removed symbols, naming the symbol.

- Satisfied by: DriftCheck, Dispatch, PhysicalConfig

1.5.1 **PHM-05.1 UnallocatedFunction** (requirement) <!-- qn: ReqPhysicalModel::PhysicalModelCapability::DriftChecks::UnallocatedFunction -->

WHEN a logical function has no allocation THEN validation reports an error naming it

1.5.2 **PHM-05.2 RemovedSymbol** (requirement) <!-- qn: ReqPhysicalModel::PhysicalModelCapability::DriftChecks::RemovedSymbol -->

WHEN an allocation targets a symbol no longer in the code THEN validation reports an error naming the symbol and path

1.5.3 **PHM-05.3 InfrastructureElement** (requirement) <!-- qn: ReqPhysicalModel::PhysicalModelCapability::DriftChecks::InfrastructureElement -->

WHEN a physical element is marked infrastructure THEN it is not reported as untraced

1.5.4 **PHM-05.4 HierarchicalArchitectureCheck** (requirement) <!-- qn: ReqPhysicalModel::PhysicalModelCapability::DriftChecks::HierarchicalArchitectureCheck -->

WHEN `architecture-check = true` and an interface joins two subsystems THEN it covers the code dependencies between the components beneath them, an edge between two components inside one subsystem needs an interface below their common ancestor, an edge between a component and one of its own descendants is internal and not reported, and an interface is reported as unrealised only when no code dependency runs between the two subtrees, unless its definition carries `@Protocol`

1.6 **PHM-06 RustImplementationOnly** (requirement) <!-- qn: ReqPhysicalModel::PhysicalModelCapability::RustImplementationOnly -->

The feature SHALL be implemented in a Rust crate extending the core library and exposed through the `sysml` CLI and agent tools.

- Satisfied by: PhysicalRun, PhysicalCommands

1.6.1 **PHM-06.1 AgentTool** (requirement) <!-- qn: ReqPhysicalModel::PhysicalModelCapability::RustImplementationOnly::AgentTool -->

WHEN an agent calls the check tool THEN it returns the same findings as `sysml physical check`

1.7 **PHM-07 PlannedFunctions** (requirement) <!-- qn: ReqPhysicalModel::PhysicalModelCapability::PlannedFunctions -->

A logical function whose `StatusInfo` says `open` SHALL NOT be reported as unallocated. When such a function is allocated to code, `sysml physical check` and `sysml validate` SHALL report a warning that the function is built and its status is out of date.

- Satisfied by: DriftCheck

1.7.1 **PHM-07.1 FunctionBeforeItsCode** (requirement) <!-- qn: ReqPhysicalModel::PhysicalModelCapability::PlannedFunctions::FunctionBeforeItsCode -->

WHEN an `action def` has the status `open` and no allocation THEN `sysml physical check` reports nothing for it

1.7.2 **PHM-07.2 ForgottenStatus** (requirement) <!-- qn: ReqPhysicalModel::PhysicalModelCapability::PlannedFunctions::ForgottenStatus -->

WHEN an `action def` has the status `open` and an allocation to an existing entry point THEN `sysml physical check` reports a warning that names the function

1.7.3 **PHM-07.3 NoStatus** (requirement) <!-- qn: ReqPhysicalModel::PhysicalModelCapability::PlannedFunctions::NoStatus -->

WHEN an `action def` without a status has no allocation THEN the error is the same as before

1.8 **PHM-08 PhysicalInit** (requirement) <!-- qn: ReqPhysicalModel::PhysicalModelCapability::PhysicalInit -->

`sysml physical init` SHALL write `[physical]` with the languages (Rust, TypeScript, Python) and the source folders found in the git repository of the project, and the library `physical/Physical.sysml`, so that `sysml physical extract` works without editing the table.

- Satisfied by: PhysicalRun, ManifestCommands

1.8.1 **PHM-08.1 ProjectInASubfolder** (requirement) <!-- qn: ReqPhysicalModel::PhysicalModelCapability::PhysicalInit::ProjectInASubfolder -->

WHEN `sysml physical init` runs in `architecture/` of a repository with Rust code in `crates/` THEN the table has `source = ".."` and `sysml physical extract` exits 0

1.8.2 **PHM-08.3 FoldersLeftOut** (requirement) <!-- qn: ReqPhysicalModel::PhysicalModelCapability::PhysicalInit::FoldersLeftOut -->

WHEN the repository has Rust code in `crates/` and also files that `.gitignore` ignores, tests, `node_modules`, `target`, hidden folders and virtual environments THEN the table names only the folders with source code, and none of those that are left out

1.8.3 **PHM-08.4 LibraryBeforeTheFirstExtract** (requirement) <!-- qn: ReqPhysicalModel::PhysicalModelCapability::PhysicalInit::LibraryBeforeTheFirstExtract -->

WHEN `sysml physical init` has run and `sysml physical extract` has not THEN `physical/Physical.sysml` exists, so that `CodeRef` can be used, also for languages that `extract` does not read

1.8.4 **PHM-08.2 NoCode** (requirement) <!-- qn: ReqPhysicalModel::PhysicalModelCapability::PhysicalInit::NoCode -->

WHEN the repository has no Rust, TypeScript or Python source THEN the exit code is 0, the answer says that no source code was found, and `physical/Physical.sysml` exists

1.9 **PHM-09 PhysicalTableToComplete** (requirement) <!-- qn: ReqPhysicalModel::PhysicalModelCapability::PhysicalTableToComplete -->

Where no source code is found, `sysml physical init` and `sysml init --with physical` SHALL write a valid `[physical]` table with `languages = []` and comments that say so, what the settings mean and how to fill them in later. The home folder, and a folder without git that has more than 50,000 entries (TBR), SHALL NOT be searched. With such a table `sysml check` SHALL give a hint, and `sysml physical extract` SHALL exit 2 and name `languages`.

- Satisfied by: PhysicalRun, PhysicalConfig

1.9.1 **PHM-09.1 EmptyFolder** (requirement) <!-- qn: ReqPhysicalModel::PhysicalModelCapability::PhysicalTableToComplete::EmptyFolder -->

WHEN `sysml init --with physical` runs in an empty folder THEN the exit code is 0, `sysml.toml` has the table, and `sysml check --strict` exits 0 with the hint `physical-no-language`

1.9.2 **PHM-09.2 CodeComesLater** (requirement) <!-- qn: ReqPhysicalModel::PhysicalModelCapability::PhysicalTableToComplete::CodeComesLater -->

WHEN Rust source is added, nobody edited the table, and `sysml physical init --force` runs THEN the table names `rust` and its folder, and `sysml physical extract` exits 0
