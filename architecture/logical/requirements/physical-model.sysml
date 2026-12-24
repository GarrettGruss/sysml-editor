package ReqPhysicalModel {
    private import Arch::*;
    requirement <'PHM'> PhysicalModelCapability {
        doc /* The physical model generated from a codebase (modules, entry points and code references), with stable IDs and a drift check against the logical model. */
        @SpecRef { spec = "openspec/specs/physical-model/spec.md"; title = "Purpose"; }
        @Status { value = "implemented"; }
        requirement <'PHM-01'> GeneratedPhysicalModel {
            doc /* The system SHALL generate a physical SysML model from a codebase, with a `part` or `action` per module and public entry point, each carrying `@CodeRef { path; symbol; language; }`. The generated file SHALL NOT be hand-edited. */
            @SpecRef { spec = "openspec/specs/physical-model/spec.md"; title = "Generated physical model"; }
            @Status { value = "implemented"; }
            requirement <'PHM-01.1'> ExtractAModule {
                doc /* WHEN `sysml physical extract src --lang rust` runs on a crate with a public function THEN the output holds an `action` whose `@CodeRef` names that path, symbol and language */
                @SpecRef { spec = "openspec/specs/physical-model/spec.md"; title = "Generated physical model: Extract a module"; }
            }
            requirement <'PHM-01.2'> RegenerationIsStable {
                doc /* WHEN extraction runs twice on unchanged code THEN the two outputs are identical */
                @SpecRef { spec = "openspec/specs/physical-model/spec.md"; title = "Generated physical model: Regeneration is stable"; }
            }
        }
        requirement <'PHM-02'> StableIDsAcrossMovesAndRenames {
            doc /* The extractor SHALL reuse an element's `e_` ID when its symbol only moved or was renamed. */
            @SpecRef { spec = "openspec/specs/physical-model/spec.md"; title = "Stable IDs across moves and renames"; }
            @Status { value = "implemented"; }
            requirement <'PHM-02.1'> RenamedFunction {
                doc /* WHEN a function is renamed without other change and extraction reruns THEN the element keeps its ID and its allocations */
                @SpecRef { spec = "openspec/specs/physical-model/spec.md"; title = "Stable IDs across moves and renames: Renamed function"; }
            }
            requirement <'PHM-02.2'> RenameOrMoveWithAStaleHash {
                doc /* WHEN a function body changed without regeneration and the function is then renamed or moved THEN the element keeps its ID only if exactly one new element fits by structure, and the output says that it was matched by structure and lists its allocations; otherwise it gets no ID from the old element, and the output lists the removed element, its candidates and the affected allocations */
                @SpecRef { spec = "openspec/specs/physical-model/spec.md"; title = "Stable IDs across moves and renames: Rename or move with a stale hash"; }
            }
        }
        requirement <'PHM-03'> StructuralDriftCheck {
            doc /* `sysml physical extract --check` SHALL regenerate the model in memory, write nothing, and exit 1 only on structural differences (elements added, removed, renamed or moved, `@CodeRef` changes, call edges, IDs of existing elements), listing them. Differences in symbol hashes alone SHALL pass, with one summary line giving their count. CI SHALL use this command instead of a diff of the regenerated files. */
            @SpecRef { spec = "openspec/specs/physical-model/spec.md"; title = "Structural drift check"; }
            @Status { value = "implemented"; }
            requirement <'PHM-03.1'> BodyOnlyChange {
                doc /* WHEN only a function body changed since the committed model THEN `--check` exits 0 and a full regeneration keeps every ID and allocation */
                @SpecRef { spec = "openspec/specs/physical-model/spec.md"; title = "Structural drift check: Body-only change"; }
            }
            requirement <'PHM-03.2'> RenamedFunction {
                doc /* WHEN a function was renamed THEN `--check` exits 1 and lists the rename */
                @SpecRef { spec = "openspec/specs/physical-model/spec.md"; title = "Structural drift check: Renamed function"; }
            }
        }
        requirement <'PHM-04'> AllocationLink {
            doc /* Logical functions and components SHALL be linked to physical elements by SysML `allocate` in a separate reviewed file, referencing elements by ID. */
            @SpecRef { spec = "openspec/specs/physical-model/spec.md"; title = "Allocation link"; }
            @Status { value = "implemented"; }
            requirement <'PHM-04.1'> AllocationSurvivesAMove {
                doc /* WHEN an allocated symbol moves to another file THEN the allocation still resolves */
                @SpecRef { spec = "openspec/specs/physical-model/spec.md"; title = "Allocation link: Allocation survives a move"; }
            }
        }
        requirement <'PHM-05'> DriftChecks {
            doc /* `sysml validate` and `sysml physical check` SHALL report logical functions with no allocation, significant physical elements that trace to no logical element and are not marked infrastructure, and allocations to removed symbols, naming the symbol. */
            @SpecRef { spec = "openspec/specs/physical-model/spec.md"; title = "Drift checks"; }
            @Status { value = "implemented"; }
            requirement <'PHM-05.1'> UnallocatedFunction {
                doc /* WHEN a logical function has no allocation THEN validation reports an error naming it */
                @SpecRef { spec = "openspec/specs/physical-model/spec.md"; title = "Drift checks: Unallocated function"; }
            }
            requirement <'PHM-05.2'> RemovedSymbol {
                doc /* WHEN an allocation targets a symbol no longer in the code THEN validation reports an error naming the symbol and path */
                @SpecRef { spec = "openspec/specs/physical-model/spec.md"; title = "Drift checks: Removed symbol"; }
            }
            requirement <'PHM-05.3'> InfrastructureElement {
                doc /* WHEN a physical element is marked infrastructure THEN it is not reported as untraced */
                @SpecRef { spec = "openspec/specs/physical-model/spec.md"; title = "Drift checks: Infrastructure element"; }
            }
            requirement <'PHM-05.4'> HierarchicalArchitectureCheck {
                doc /* WHEN `architecture-check = true` and an interface joins two subsystems THEN it covers the code dependencies between the components beneath them, an edge between two components inside one subsystem needs an interface below their common ancestor, an edge between a component and one of its own descendants is internal and not reported, and an interface is reported as unrealised only when no code dependency runs between the two subtrees, unless its definition carries `@Protocol` */
                @SpecRef { spec = "openspec/specs/physical-model/spec.md"; title = "Drift checks: Hierarchical architecture check"; }
            }
        }
        requirement <'PHM-06'> RustImplementationOnly {
            doc /* The feature SHALL be implemented in a Rust crate extending the core library and exposed through the `sysml` CLI and agent tools. */
            @SpecRef { spec = "openspec/specs/physical-model/spec.md"; title = "Rust implementation only"; }
            @Status { value = "implemented"; }
            requirement <'PHM-06.1'> AgentTool {
                doc /* WHEN an agent calls the check tool THEN it returns the same findings as `sysml physical check` */
                @SpecRef { spec = "openspec/specs/physical-model/spec.md"; title = "Rust implementation only: Agent tool"; }
            }
        }
        requirement <'PHM-07'> PlannedFunctions {
            doc /* A logical function whose `StatusInfo` says `open` SHALL NOT be reported as unallocated. When such a function is allocated to code, `sysml physical check` and `sysml validate` SHALL report a warning that the function is built and its status is out of date. */
            @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/physical-model/spec.md"; title = "Planned functions"; }
            @Status { value = "implemented"; change = "add-sysml-planning"; }
            requirement <'PHM-07.1'> FunctionBeforeItsCode {
                doc /* WHEN an `action def` has the status `open` and no allocation THEN `sysml physical check` reports nothing for it */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/physical-model/spec.md"; title = "Planned functions: Function before its code"; }
            }
            requirement <'PHM-07.2'> ForgottenStatus {
                doc /* WHEN an `action def` has the status `open` and an allocation to an existing entry point THEN `sysml physical check` reports a warning that names the function */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/physical-model/spec.md"; title = "Planned functions: Forgotten status"; }
            }
            requirement <'PHM-07.3'> NoStatus {
                doc /* WHEN an `action def` without a status has no allocation THEN the error is the same as before */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/physical-model/spec.md"; title = "Planned functions: No status"; }
            }
        }
        requirement <'PHM-08'> PhysicalInit {
            doc /* `sysml physical init` SHALL write `[physical]` with the languages (Rust, TypeScript, Python) and the source folders found in the git repository of the project, and the library `physical/Physical.sysml`, so that `sysml physical extract` works without editing the table. */
            @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/physical-model/spec.md"; title = "Physical init"; }
            @Status { value = "implemented"; change = "add-sysml-planning"; }
            requirement <'PHM-08.1'> ProjectInASubfolder {
                doc /* WHEN `sysml physical init` runs in `architecture/` of a repository with Rust code in `crates/` THEN the table has `source = ".."` and `sysml physical extract` exits 0 */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/physical-model/spec.md"; title = "Physical init: Project in a subfolder"; }
            }
            requirement <'PHM-08.3'> FoldersLeftOut {
                doc /* WHEN the repository has Rust code in `crates/` and also files that `.gitignore` ignores, tests, `node_modules`, `target`, hidden folders and virtual environments THEN the table names only the folders with source code, and none of those that are left out */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/physical-model/spec.md"; title = "Physical init: Folders left out"; }
            }
            requirement <'PHM-08.4'> LibraryBeforeTheFirstExtract {
                doc /* WHEN `sysml physical init` has run and `sysml physical extract` has not THEN `physical/Physical.sysml` exists, so that `CodeRef` can be used, also for languages that `extract` does not read */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/physical-model/spec.md"; title = "Physical init: Library before the first extract"; }
            }
            requirement <'PHM-08.2'> NoCode {
                doc /* WHEN the repository has no Rust, TypeScript or Python source THEN the exit code is 0, the answer says that no source code was found, and `physical/Physical.sysml` exists */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/physical-model/spec.md"; title = "Physical init: No code"; }
            }
        }
        requirement <'PHM-09'> PhysicalTableToComplete {
            doc /* Where no source code is found, `sysml physical init` and `sysml init --with physical` SHALL write a valid `[physical]` table with `languages = []` and comments that say so, what the settings mean and how to fill them in later. The home folder, and a folder without git that has more than 50,000 entries (TBR), SHALL NOT be searched. With such a table `sysml check` SHALL give a hint, and `sysml physical extract` SHALL exit 2 and name `languages`. */
            @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/physical-model/spec.md"; title = "Physical table to complete"; }
            @Status { value = "implemented"; change = "add-sysml-planning"; }
            requirement <'PHM-09.1'> EmptyFolder {
                doc /* WHEN `sysml init --with physical` runs in an empty folder THEN the exit code is 0, `sysml.toml` has the table, and `sysml check --strict` exits 0 with the hint `physical-no-language` */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/physical-model/spec.md"; title = "Physical table to complete: Empty folder"; }
            }
            requirement <'PHM-09.2'> CodeComesLater {
                doc /* WHEN Rust source is added, nobody edited the table, and `sysml physical init --force` runs THEN the table names `rust` and its folder, and `sysml physical extract` exits 0 */
                @SpecRef { spec = "openspec/changes/add-sysml-planning/specs/physical-model/spec.md"; title = "Physical table to complete: Code comes later"; }
            }
        }
    }
    satisfy PhysicalModelCapability::GeneratedPhysicalModel by SysmlPhysicalStructure::SourceExtraction;
    satisfy PhysicalModelCapability::GeneratedPhysicalModel by SysmlPhysicalStructure::PhysicalRun;
    satisfy PhysicalModelCapability::StableIDsAcrossMovesAndRenames by SysmlPhysicalStructure::PhysicalIds;
    satisfy PhysicalModelCapability::StructuralDriftCheck by SysmlPhysicalStructure::PhysicalRun;
    satisfy PhysicalModelCapability::StructuralDriftCheck by CliStructure::PhysicalCommands;
    satisfy PhysicalModelCapability::AllocationLink by SysmlPhysicalStructure::AllocationRecords;
    satisfy PhysicalModelCapability::DriftChecks by SysmlPhysicalStructure::DriftCheck;
    satisfy PhysicalModelCapability::DriftChecks by CliStructure::Dispatch;
    satisfy PhysicalModelCapability::DriftChecks by SysmlPhysicalStructure::PhysicalConfig;
    satisfy PhysicalModelCapability::RustImplementationOnly by SysmlPhysicalStructure::PhysicalRun;
    satisfy PhysicalModelCapability::RustImplementationOnly by CliStructure::PhysicalCommands;
    satisfy PhysicalModelCapability::PlannedFunctions by SysmlPhysicalStructure::DriftCheck;
    satisfy PhysicalModelCapability::PhysicalInit by SysmlPhysicalStructure::PhysicalRun;
    satisfy PhysicalModelCapability::PhysicalInit by CliStructure::ManifestCommands;
    satisfy PhysicalModelCapability::PhysicalTableToComplete by SysmlPhysicalStructure::PhysicalRun;
    satisfy PhysicalModelCapability::PhysicalTableToComplete by SysmlPhysicalStructure::PhysicalConfig;
    // derived from 9 of 9 requirements (leaves of SysmlPhysical satisfy them); not a judgement of its own
    satisfy PhysicalModelCapability by SysmlPhysicalStructure::SysmlPhysical;
    // derived from 4 of 9 requirements (leaves of Cli satisfy them); not a judgement of its own
    satisfy PhysicalModelCapability by CliStructure::Cli;
}
