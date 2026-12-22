# LanguageServer <!-- qn: SysMLEditorRequirements::LanguageServer -->

1 **LS languageServerCapability** (requirement) <!-- qn: SysMLEditorRequirements::LanguageServer::languageServerCapability -->

The Rust language server of a workspace: language features over LSP from unsaved text, the custom model requests, the edit planner, stable element IDs, the performance budget, distribution of the binary and the discovery record that finds the server. (The delta spec has no Purpose; this text is written from the proposal of rewrite-language-server.)

1.1 **LS-01 languageServerProcess** (requirement) <!-- qn: SysMLEditorRequirements::LanguageServer::languageServerCapability::languageServerProcess -->

The extension SHALL start one language server per workspace over stdio, and SHALL restart it after a crash up to three times in 60 seconds before reporting an error and keeping plain text editing available.

- Satisfied by: serverSupervisor, lspRouter

1.1.1 **LS-01.1 startCase** (requirement) <!-- qn: SysMLEditorRequirements::LanguageServer::languageServerCapability::languageServerProcess::startCase -->

WHEN a workspace with `.sysml` files is opened THEN the server starts and reports diagnostics for the open files

1.1.2 **LS-01.2 crashRecovery** (requirement) <!-- qn: SysMLEditorRequirements::LanguageServer::languageServerCapability::languageServerProcess::crashRecovery -->

WHEN the server process exits unexpectedly THEN the client restarts it, re-sends open buffers and the views refresh

1.1.3 **LS-01.3 repeatedCrash** (requirement) <!-- qn: SysMLEditorRequirements::LanguageServer::languageServerCapability::languageServerProcess::repeatedCrash -->

WHEN the server crashes a fourth time within 60 seconds THEN the client stops restarting and shows an error with Open log and Restart actions

1.2 **LS-02 languageFeaturesOverLSP** (requirement) <!-- qn: SysMLEditorRequirements::LanguageServer::languageServerCapability::languageFeaturesOverLSP -->

The server SHALL answer diagnostics, definition, references, rename, document symbols, workspace symbols, hover and completion from the unsaved text of open documents.

- Satisfied by: lspRouter, editorAssist, modelNavigator

1.2.1 **LS-02.1 unsavedText** (requirement) <!-- qn: SysMLEditorRequirements::LanguageServer::languageServerCapability::languageFeaturesOverLSP::unsavedText -->

WHEN a document has unsaved edits that add an error THEN diagnostics for that error appear without saving

1.2.2 **LS-02.2 goToDefinition** (requirement) <!-- qn: SysMLEditorRequirements::LanguageServer::languageServerCapability::languageFeaturesOverLSP::goToDefinition -->

WHEN the user invokes go-to-definition on a type reference THEN the editor opens the declaration, including one in a standard library

1.2.3 **LS-02.3 rename** (requirement) <!-- qn: SysMLEditorRequirements::LanguageServer::languageServerCapability::languageFeaturesOverLSP::rename -->

WHEN the user renames an element THEN the server returns edits for every reference in the workspace and the diagram files update through stable IDs

1.3 **LS-03 customModelRequests** (requirement) <!-- qn: SysMLEditorRequirements::LanguageServer::languageServerCapability::customModelRequests -->

The server SHALL provide the requests `model/tree`, `model/element`, `model/diagram`, `model/validate`, `model/plan` and `sysml/tool`, and SHALL notify `model/changed` with the affected element IDs after each re-parse.

- Satisfied by: lspRouter, modelQueryApi, planService, toolDispatcher

1.3.1 **LS-03.1 tree** (requirement) <!-- qn: SysMLEditorRequirements::LanguageServer::languageServerCapability::customModelRequests::tree -->

WHEN the tree view requests `model/tree` for a root THEN it receives children with ID, kind, name and span

1.3.2 **LS-03.2 changeNotification** (requirement) <!-- qn: SysMLEditorRequirements::LanguageServer::languageServerCapability::customModelRequests::changeNotification -->

WHEN a file changes on disk THEN the server re-parses it and sends `model/changed` with the affected IDs

1.4 **LS-04 editPlannerReturnsTextEdits** (requirement) <!-- qn: SysMLEditorRequirements::LanguageServer::languageServerCapability::editPlannerReturnsTextEdits -->

`model/plan` SHALL return a WorkspaceEdit for an intent, validated by re-parsing the edited text, or a refusal with a reason, and SHALL NOT change any file itself.

- Satisfied by: planService, planClient, planEngine

1.4.1 **LS-04.1 validIntent** (requirement) <!-- qn: SysMLEditorRequirements::LanguageServer::languageServerCapability::editPlannerReturnsTextEdits::validIntent -->

WHEN a diagram sends an add-part intent THEN the response holds minimal text edits and the client applies them as one undoable step

1.4.2 **LS-04.2 staleDocument** (requirement) <!-- qn: SysMLEditorRequirements::LanguageServer::languageServerCapability::editPlannerReturnsTextEdits::staleDocument -->

WHEN the document version changed since the intent was planned THEN the client rejects the edit and re-plans

1.4.3 **LS-04.3 invalidResult** (requirement) <!-- qn: SysMLEditorRequirements::LanguageServer::languageServerCapability::editPlannerReturnsTextEdits::invalidResult -->

WHEN the planned text would not parse THEN the server returns a refusal and nothing changes

1.5 **LS-05 stableElementIDs** (requirement) <!-- qn: SysMLEditorRequirements::LanguageServer::languageServerCapability::stableElementIDs -->

The server SHALL give every element a stable ID kept in `.sysml/ids.json`, and SHALL keep the ID across rename, move and edits made outside the editor when the match is unambiguous.

- Satisfied by: idSidecarStore, idReconciler, liveIdTable, inspectCommands

1.5.1 **LS-05.1 renameKeepsID** (requirement) <!-- qn: SysMLEditorRequirements::LanguageServer::languageServerCapability::stableElementIDs::renameKeepsID -->

WHEN an element is renamed THEN its ID is unchanged and a diagram node linked to it still resolves

1.5.2 **LS-05.2 outsideEdit** (requirement) <!-- qn: SysMLEditorRequirements::LanguageServer::languageServerCapability::stableElementIDs::outsideEdit -->

WHEN a file is changed by git or another tool THEN unchanged and renamed elements keep their IDs, and ambiguous ones get new IDs and are listed by `sysml index --check`

1.5.3 **LS-05.3 missingSidecar** (requirement) <!-- qn: SysMLEditorRequirements::LanguageServer::languageServerCapability::stableElementIDs::missingSidecar -->

WHEN `.sysml/ids.json` is absent THEN IDs are minted again and diagram nodes resolve through their qualified-name hint

1.6 **LS-06 parserConformance** (requirement) <!-- qn: SysMLEditorRequirements::LanguageServer::languageServerCapability::parserConformance -->

The Rust parser SHALL accept every file the reference ANTLR grammar accepts, reject every file in the negative corpus, and produce the same element tree, as measured by `npm run gate:parser:rust`.

- Satisfied by: rustParserGate, syntaxTreeParser

1.6.1 **LS-06.1 gate** (requirement) <!-- qn: SysMLEditorRequirements::LanguageServer::languageServerCapability::parserConformance::gate -->

WHEN the gate runs over the release, library and community corpora THEN each group's acceptance is at least the recorded baseline and no tree differs

1.7 **LS-07 performanceBudget** (requirement) <!-- qn: SysMLEditorRequirements::LanguageServer::languageServerCapability::performanceBudget -->

The server SHALL index a 10 MB, 150,000-element workspace in under 3 seconds cold and 500 ms warm, and SHALL update diagnostics for a single-file edit within 100 ms.

- Satisfied by: incrementalEngine, librarySnapshot, lspRouter

1.7.1 **LS-07.1 warmStart** (requirement) <!-- qn: SysMLEditorRequirements::LanguageServer::languageServerCapability::performanceBudget::warmStart -->

WHEN the server starts with an unchanged cache THEN the workspace is indexed within 500 ms

1.7.2 **LS-07.2 librarySnapshot** (requirement) <!-- qn: SysMLEditorRequirements::LanguageServer::languageServerCapability::performanceBudget::librarySnapshot -->

WHEN the server starts THEN the standard libraries load from the embedded snapshot without parsing library text

1.8 **LS-08 distribution** (requirement) <!-- qn: SysMLEditorRequirements::LanguageServer::languageServerCapability::distribution -->

The extension SHALL ship the server binary for linux-x64, linux-arm64, darwin-x64, darwin-arm64, win32-x64 and win32-arm64 in the matching platform vsix, and SHALL refuse to start a server whose version differs from its own.

- Satisfied by: targetPackager, releaseBuild, serverSupervisor

1.8.1 **LS-08.1 wsl** (requirement) <!-- qn: SysMLEditorRequirements::LanguageServer::languageServerCapability::distribution::wsl -->

WHEN the extension runs in a WSL remote window THEN it uses the bundled Linux binary

1.8.2 **LS-08.2 versionMismatch** (requirement) <!-- qn: SysMLEditorRequirements::LanguageServer::languageServerCapability::distribution::versionMismatch -->

WHEN `sysml.server.path` points to a binary of another version THEN the extension reports the mismatch and does not start it

1.9 **LS-09 discoveryRecord** (requirement) <!-- qn: SysMLEditorRequirements::LanguageServer::languageServerCapability::discoveryRecord -->

Each server SHALL write a discovery record (`.sysml/server.json`, or a per-user entry) holding pid, socket, extension version, server version, start time and an Extension Development Host flag, with user-only permissions. Clients SHALL ignore records whose process is dead and delete them.

- Satisfied by: serverDiscovery, socketListener

1.9.1 **LS-09.1 recordFields** (requirement) <!-- qn: SysMLEditorRequirements::LanguageServer::languageServerCapability::discoveryRecord::recordFields -->

WHEN a server starts under an Extension Development Host THEN its record has `devHost` true, its pid, versions and start time, and clients need no probe request to read them

1.9.2 **LS-09.2 deadProcess** (requirement) <!-- qn: SysMLEditorRequirements::LanguageServer::languageServerCapability::discoveryRecord::deadProcess -->

WHEN a record names a pid that no longer runs THEN clients ignore it and remove the record

1.9.3 **LS-09.3 twoServers** (requirement) <!-- qn: SysMLEditorRequirements::LanguageServer::languageServerCapability::discoveryRecord::twoServers -->

WHEN two live records match one workspace THEN clients treat the match as ambiguous (see the cli spec) and never choose by order

Satisfaction: the components whose code implements each requirement (one comment per requirement names the code).

src/client/supervisor.ts starts the server over stdio and restarts it; src/client/restart-policy.ts allows 3 restarts in 60 s; crates/sysml-ls/src/lib.rs serves the stdio connection

crates/sysml-ls/src/lib.rs answers the standard methods from open documents; crates/sysml-core/src/assist.rs (hover, completion, symbols) and nav.rs (definition, references)

crates/sysml-ls/src/lib.rs routes model/tree, element, validate and notifies model/changed; crates/sysml-core/src/model_api.rs builds them; plan.rs serves model/plan and model/diagram; tools/service.rs serves sysml/tool

crates/sysml-ls/src/plan.rs returns the plan or the refusal without writing a file; src/client/plan-requests.ts ServerPlanner asks for it; crates/sysml-core/src/edit/mod.rs validates by re-parsing

crates/sysml-core/src/ids/sidecar.rs keeps .sysml/ids.json; ids/reconcile.rs keeps the IDs across rename, move and outside edits; ids/live.rs hands them out; crates/sysml-cli/src/index_cmd.rs index --check

scripts/parser-gate-rust.ts (npm run gate:parser:rust) compares the Rust parser in crates/sysml-core/src/parser with the ANTLR grammar

crates/sysml-core/benches/pipeline.rs and crates/sysml-core/src/engine.rs (incremental pipeline), crates/sysml-core/src/snapshot.rs (library snapshot), crates/sysml-ls/benches/diagram.rs; main implementers only

scripts/package-targets.ts builds the platform vsix; .github/workflows/release.yml builds the six targets; src/client/restart-policy.ts versionMatches refuses a different version

crates/sysml-cli/src/discovery.rs Record, is_live and the record path handle the discovery record; crates/sysml-ls/src/socket.rs gives the socket entered in it

