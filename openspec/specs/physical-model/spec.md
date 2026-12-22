# physical-model Specification

## Purpose
The physical model generated from a codebase (modules, entry points and code references), with stable IDs and a drift check against the logical model.

## Requirements

### Requirement: Generated physical model
The system SHALL generate a physical SysML model from a codebase, with a `part` or `action` per module and public entry point, each carrying `@CodeRef { path; symbol; language; }`. The generated file SHALL NOT be hand-edited.

#### Scenario: Extract a module
- **WHEN** `sysml physical extract src --lang rust` runs on a crate with a public function
- **THEN** the output holds an `action` whose `@CodeRef` names that path, symbol and language

#### Scenario: Regeneration is stable
- **WHEN** extraction runs twice on unchanged code
- **THEN** the two outputs are identical

### Requirement: Stable IDs across moves and renames
The extractor SHALL reuse an element's `e_` ID when its symbol only moved or was renamed.

#### Scenario: Renamed function
- **WHEN** a function is renamed without other change and extraction reruns
- **THEN** the element keeps its ID and its allocations

#### Scenario: Rename or move with a stale hash
- **WHEN** a function body changed without regeneration and the function is then renamed or moved
- **THEN** the element keeps its ID only if exactly one new element fits by structure, and the output says that it was matched by structure and lists its allocations; otherwise it gets no ID from the old element, and the output lists the removed element, its candidates and the affected allocations

### Requirement: Structural drift check
`sysml physical extract --check` SHALL regenerate the model in memory, write nothing, and exit 1 only on structural differences (elements added, removed, renamed or moved, `@CodeRef` changes, call edges, IDs of existing elements), listing them. Differences in symbol hashes alone SHALL pass, with one summary line giving their count. CI SHALL use this command instead of a diff of the regenerated files.

#### Scenario: Body-only change
- **WHEN** only a function body changed since the committed model
- **THEN** `--check` exits 0 and a full regeneration keeps every ID and allocation

#### Scenario: Renamed function
- **WHEN** a function was renamed
- **THEN** `--check` exits 1 and lists the rename

### Requirement: Allocation link
Logical functions and components SHALL be linked to physical elements by SysML `allocate` in a separate reviewed file, referencing elements by ID.

#### Scenario: Allocation survives a move
- **WHEN** an allocated symbol moves to another file
- **THEN** the allocation still resolves

### Requirement: Drift checks
`sysml validate` and `sysml physical check` SHALL report logical functions with no allocation, significant physical elements that trace to no logical element and are not marked infrastructure, and allocations to removed symbols, naming the symbol.

#### Scenario: Unallocated function
- **WHEN** a logical function has no allocation
- **THEN** validation reports an error naming it

#### Scenario: Removed symbol
- **WHEN** an allocation targets a symbol no longer in the code
- **THEN** validation reports an error naming the symbol and path

#### Scenario: Infrastructure element
- **WHEN** a physical element is marked infrastructure
- **THEN** it is not reported as untraced

#### Scenario: Hierarchical architecture check
- **WHEN** `architecture-check = true` and an interface joins two subsystems
- **THEN** it covers the code dependencies between the components beneath them, an edge between two components inside one subsystem needs an interface below their common ancestor, an edge between a component and one of its own descendants is internal and not reported, and an interface is reported as unrealised only when no code dependency runs between the two subtrees, unless its definition carries `@Protocol`

### Requirement: Rust implementation only
The feature SHALL be implemented in a Rust crate extending the core library and exposed through the `sysml` CLI and agent tools.

#### Scenario: Agent tool
- **WHEN** an agent calls the check tool
- **THEN** it returns the same findings as `sysml physical check`
