# language-server Specification

## Purpose
The Rust language server and core (`sysml server`): parsing, the model index, stable IDs, edit planning and diagnostics for the extension, the CLI and agents.

## Requirements

### Requirement: Language server process
The extension SHALL start one language server per workspace over stdio, and SHALL restart it after a crash up to three times in 60 seconds before reporting an error and keeping plain text editing available.

#### Scenario: Start
- **WHEN** a workspace with `.sysml` files is opened
- **THEN** the server starts and reports diagnostics for the open files

#### Scenario: Crash recovery
- **WHEN** the server process exits unexpectedly
- **THEN** the client restarts it, re-sends open buffers and the views refresh

#### Scenario: Repeated crash
- **WHEN** the server crashes a fourth time within 60 seconds
- **THEN** the client stops restarting and shows an error with Open log and Restart actions

### Requirement: Language features over LSP
The server SHALL answer diagnostics, definition, references, rename, document symbols, workspace symbols, hover, completion, inlay hints, semantic tokens and formatting from the unsaved text of open documents.

#### Scenario: Unsaved text
- **WHEN** a document has unsaved edits that add an error
- **THEN** diagnostics for that error appear without saving

#### Scenario: Go to definition
- **WHEN** the user invokes go-to-definition on a type reference
- **THEN** the editor opens the declaration, including one in a standard library

#### Scenario: Rename
- **WHEN** the user renames an element
- **THEN** the server returns edits for every reference in the workspace and the diagram files that name the element are updated to its new qualified name

### Requirement: Custom model requests
The server SHALL provide the requests `model/tree`, `model/element`, `model/diagram`, `model/validate`, `model/documents`, `model/plan`, `model/preview`, `sysml/tool`, `sysml/applyOps`, `sysml/projects` and `sysml/format`, and SHALL notify `model/changed` with the model revision, the changed documents and the affected documents after each re-parse.

#### Scenario: Tree
- **WHEN** the tree view requests `model/tree` for a root
- **THEN** it receives children with ID, kind, name and span

#### Scenario: Change notification
- **WHEN** a file changes on disk
- **THEN** the server re-parses it and sends `model/changed` naming that file and the documents affected by it

### Requirement: Edit planner returns text edits
`model/plan` SHALL return a WorkspaceEdit for an intent, validated by re-parsing the edited text, or a refusal with a reason, and SHALL NOT change any file itself.

#### Scenario: Valid intent
- **WHEN** a diagram sends an add-part intent
- **THEN** the response holds minimal text edits and the client applies them as one undoable step

#### Scenario: Stale document
- **WHEN** the document version changed since the intent was planned
- **THEN** the client rejects the edit and re-plans

#### Scenario: Invalid result
- **WHEN** the planned text would not parse
- **THEN** the server returns a refusal and nothing changes

### Requirement: Stable element IDs
The server SHALL give every element a stable ID kept in `.sysml/ids.json`, and SHALL keep the ID across rename, move and edits made outside the editor when the match is unambiguous. `.sysml/ids.json` SHALL hold, for each element, the ID, file, kind, ordinal and path and nothing that depends on the element's text, so an edit of text alone does not change it. Its elements SHALL stand in the order of the files and of the text in each file, so branches that add elements in different places of the text merge without a conflict in it. The hashes of the element texts, used to keep an ID across a rename or move made while no server ran, SHALL be kept in the local file `.sysml/ids.local.json`, which git ignores. A hash SHALL be used only for the entry it was recorded for; a missing, old or damaged local file SHALL cause no error and only a new ID for an element renamed or moved while no server ran. A copy of an element SHALL get a new ID while the original is still in its place.

#### Scenario: Rename keeps ID
- **WHEN** an element is renamed
- **THEN** its ID is unchanged, and diagram nodes that name it follow by the new qualified name

#### Scenario: Outside edit
- **WHEN** a file is changed by git or another tool
- **THEN** unchanged and renamed elements keep their IDs, and ambiguous ones get new IDs and are listed by `sysml index --check`

#### Scenario: Missing sidecar
- **WHEN** `.sysml/ids.json` is absent
- **THEN** IDs are minted again and diagram nodes still resolve, because diagram files refer to elements by qualified name

#### Scenario: Branches that edit one package
- **WHEN** two branches edit different requirements of one package, or each adds one in a different place of it, and are merged
- **THEN** `.sysml/ids.json` merges without a conflict

#### Scenario: Local hash file
- **WHEN** an element is renamed while no server runs, and `.sysml/ids.local.json` is present for the state of the ID file, or absent
- **THEN** the element keeps its ID in the first case and gets a new ID in the second, and nothing else changes

### Requirement: Parser conformance
The Rust parser SHALL accept every file the reference ANTLR grammar accepts, reject every file in the negative corpus, and produce the same element tree, as measured by `npm run gate:parser:rust`.

#### Scenario: Gate
- **WHEN** the gate runs over the release, library and community corpora
- **THEN** every file the reference accepts is accepted, and no element tree differs except for the entries listed with a reason in `tools/parser-reference/allow.json`

### Requirement: Performance budget
The server SHALL index a 10 MB, 150,000-element workspace in under 3 seconds cold and 500 ms warm, and SHALL update diagnostics for a single-file edit within 100 ms.

#### Scenario: Warm start
- **WHEN** the server starts with an unchanged cache
- **THEN** the workspace is indexed within 500 ms

#### Scenario: Library snapshot
- **WHEN** the server starts
- **THEN** the standard libraries load from the embedded snapshot without parsing library text

### Requirement: Distribution
The extension SHALL ship the server binary for linux-x64, linux-arm64, darwin-x64, darwin-arm64, win32-x64 and win32-arm64 in the matching platform vsix, and SHALL refuse to start a server whose version differs from its own.

#### Scenario: WSL
- **WHEN** the extension runs in a WSL remote window
- **THEN** it uses the bundled Linux binary

#### Scenario: Version mismatch
- **WHEN** `sysml.server.path` points to a binary of another version
- **THEN** the extension reports the mismatch and does not start it

### Requirement: Discovery record
Each server SHALL write a discovery record (`.sysml/server.json`, or `.sysml/server.PID.json` while another live server holds that file) holding pid, socket, extension version, server version, start time and an Extension Development Host flag, with user-only permissions. Clients SHALL ignore records whose process is dead and delete them.

#### Scenario: Record fields
- **WHEN** a server starts under an Extension Development Host
- **THEN** its record has `devHost` true, its pid, versions and start time, and clients need no probe request to read them

#### Scenario: Dead process
- **WHEN** a record names a pid that no longer runs
- **THEN** clients ignore it and remove the record

#### Scenario: Two servers
- **WHEN** two live records match one workspace
- **THEN** clients treat the match as ambiguous (see the cli spec) and never choose by order
