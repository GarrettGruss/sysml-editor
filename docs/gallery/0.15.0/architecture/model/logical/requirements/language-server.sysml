package ReqLanguageServer {
    private import Arch::*;
    requirement <'LSP'> LanguageServerCapability {
        doc /* The Rust language server and core (`sysml server`): parsing, the model index, stable IDs, edit planning and diagnostics for the extension, the CLI and agents. */
        @SpecRef { spec = "openspec/specs/language-server/spec.md"; title = "Purpose"; }
        @Status { value = "implemented"; }
        requirement <'LSP-01'> LanguageServerProcess {
            doc /* The extension SHALL start one language server per workspace over stdio, and SHALL restart it after a crash up to three times in 60 seconds before reporting an error and keeping plain text editing available. */
            @SpecRef { spec = "openspec/specs/language-server/spec.md"; title = "Language server process"; }
            @Status { value = "implemented"; }
            requirement <'LSP-01.1'> Start {
                doc /* WHEN a workspace with `.sysml` files is opened THEN the server starts and reports diagnostics for the open files */
                @SpecRef { spec = "openspec/specs/language-server/spec.md"; title = "Language server process: Start"; }
            }
            requirement <'LSP-01.2'> CrashRecovery {
                doc /* WHEN the server process exits unexpectedly THEN the client restarts it, re-sends open buffers and the views refresh */
                @SpecRef { spec = "openspec/specs/language-server/spec.md"; title = "Language server process: Crash recovery"; }
            }
            requirement <'LSP-01.3'> RepeatedCrash {
                doc /* WHEN the server crashes a fourth time within 60 seconds THEN the client stops restarting and shows an error with Open log and Restart actions */
                @SpecRef { spec = "openspec/specs/language-server/spec.md"; title = "Language server process: Repeated crash"; }
            }
        }
        requirement <'LSP-02'> LanguageFeaturesOverLSP {
            doc /* The server SHALL answer diagnostics, definition, references, rename, document symbols, workspace symbols, hover, completion, inlay hints, semantic tokens and formatting from the unsaved text of open documents. */
            @SpecRef { spec = "openspec/specs/language-server/spec.md"; title = "Language features over LSP"; }
            @Status { value = "implemented"; }
            requirement <'LSP-02.1'> UnsavedText {
                doc /* WHEN a document has unsaved edits that add an error THEN diagnostics for that error appear without saving */
                @SpecRef { spec = "openspec/specs/language-server/spec.md"; title = "Language features over LSP: Unsaved text"; }
            }
            requirement <'LSP-02.2'> GoToDefinition {
                doc /* WHEN the user invokes go-to-definition on a type reference THEN the editor opens the declaration, including one in a standard library */
                @SpecRef { spec = "openspec/specs/language-server/spec.md"; title = "Language features over LSP: Go to definition"; }
            }
            requirement <'LSP-02.3'> Rename {
                doc /* WHEN the user renames an element THEN the server returns edits for every reference in the workspace and the diagram files that name the element are updated to its new qualified name */
                @SpecRef { spec = "openspec/specs/language-server/spec.md"; title = "Language features over LSP: Rename"; }
            }
        }
        requirement <'LSP-03'> CustomModelRequests {
            doc /* The server SHALL provide the requests `model/tree`, `model/element`, `model/diagram`, `model/validate`, `model/documents`, `model/plan`, `model/preview`, `sysml/tool`, `sysml/applyOps`, `sysml/projects` and `sysml/format`, and SHALL notify `model/changed` with the model revision, the changed documents and the affected documents after each re-parse. */
            @SpecRef { spec = "openspec/specs/language-server/spec.md"; title = "Custom model requests"; }
            @Status { value = "implemented"; }
            requirement <'LSP-03.1'> Tree {
                doc /* WHEN the tree view requests `model/tree` for a root THEN it receives children with ID, kind, name and span */
                @SpecRef { spec = "openspec/specs/language-server/spec.md"; title = "Custom model requests: Tree"; }
            }
            requirement <'LSP-03.2'> ChangeNotification {
                doc /* WHEN a file changes on disk THEN the server re-parses it and sends `model/changed` naming that file and the documents affected by it */
                @SpecRef { spec = "openspec/specs/language-server/spec.md"; title = "Custom model requests: Change notification"; }
            }
        }
        requirement <'LSP-04'> EditPlannerReturnsTextEdits {
            doc /* `model/plan` SHALL return a WorkspaceEdit for an intent, validated by re-parsing the edited text, or a refusal with a reason, and SHALL NOT change any file itself. */
            @SpecRef { spec = "openspec/specs/language-server/spec.md"; title = "Edit planner returns text edits"; }
            @Status { value = "implemented"; }
            requirement <'LSP-04.1'> ValidIntent {
                doc /* WHEN a diagram sends an add-part intent THEN the response holds minimal text edits and the client applies them as one undoable step */
                @SpecRef { spec = "openspec/specs/language-server/spec.md"; title = "Edit planner returns text edits: Valid intent"; }
            }
            requirement <'LSP-04.2'> StaleDocument {
                doc /* WHEN the document version changed since the intent was planned THEN the client rejects the edit and re-plans */
                @SpecRef { spec = "openspec/specs/language-server/spec.md"; title = "Edit planner returns text edits: Stale document"; }
            }
            requirement <'LSP-04.3'> InvalidResult {
                doc /* WHEN the planned text would not parse THEN the server returns a refusal and nothing changes */
                @SpecRef { spec = "openspec/specs/language-server/spec.md"; title = "Edit planner returns text edits: Invalid result"; }
            }
        }
        requirement <'LSP-05'> StableElementIDs {
            doc /* The server SHALL give every element a stable ID kept in `.sysml/ids.json`, and SHALL keep the ID across rename, move and edits made outside the editor when the match is unambiguous. `.sysml/ids.json` SHALL hold, for each element, the ID, file, kind, ordinal and path and nothing that depends on the element's text, so an edit of text alone does not change it. Its elements SHALL stand in the order of the files and of the text in each file, so branches that add elements in different places of the text merge without a conflict in it. The hashes of the element texts, used to keep an ID across a rename or move made while no server ran, SHALL be kept in the local file `.sysml/ids.local.json`, which git ignores. A hash SHALL be used only for the entry it was recorded for; a missing, old or damaged local file SHALL cause no error and only a new ID for an element renamed or moved while no server ran. A copy of an element SHALL get a new ID while the original is still in its place. */
            @SpecRef { spec = "openspec/specs/language-server/spec.md"; title = "Stable element IDs"; }
            @Status { value = "implemented"; }
            requirement <'LSP-05.1'> RenameKeepsID {
                doc /* WHEN an element is renamed THEN its ID is unchanged, and diagram nodes that name it follow by the new qualified name */
                @SpecRef { spec = "openspec/specs/language-server/spec.md"; title = "Stable element IDs: Rename keeps ID"; }
            }
            requirement <'LSP-05.2'> OutsideEdit {
                doc /* WHEN a file is changed by git or another tool THEN unchanged and renamed elements keep their IDs, and ambiguous ones get new IDs and are listed by `sysml index --check` */
                @SpecRef { spec = "openspec/specs/language-server/spec.md"; title = "Stable element IDs: Outside edit"; }
            }
            requirement <'LSP-05.3'> MissingSidecar {
                doc /* WHEN `.sysml/ids.json` is absent THEN IDs are minted again and diagram nodes still resolve, because diagram files refer to elements by qualified name */
                @SpecRef { spec = "openspec/specs/language-server/spec.md"; title = "Stable element IDs: Missing sidecar"; }
            }
            requirement <'LSP-05.4'> BranchesThatEditOnePackage {
                doc /* WHEN two branches edit different requirements of one package, or each adds one in a different place of it, and are merged THEN `.sysml/ids.json` merges without a conflict */
                @SpecRef { spec = "openspec/specs/language-server/spec.md"; title = "Stable element IDs: Branches that edit one package"; }
            }
            requirement <'LSP-05.5'> LocalHashFile {
                doc /* WHEN an element is renamed while no server runs, and `.sysml/ids.local.json` is present for the state of the ID file, or absent THEN the element keeps its ID in the first case and gets a new ID in the second, and nothing else changes */
                @SpecRef { spec = "openspec/specs/language-server/spec.md"; title = "Stable element IDs: Local hash file"; }
            }
        }
        requirement <'LSP-06'> ParserConformance {
            doc /* The Rust parser SHALL accept every file the reference ANTLR grammar accepts, reject every file in the negative corpus, and produce the same element tree, as measured by `npm run gate:parser:rust`. */
            @SpecRef { spec = "openspec/specs/language-server/spec.md"; title = "Parser conformance"; }
            @Status { value = "implemented"; }
            requirement <'LSP-06.1'> Gate {
                doc /* WHEN the gate runs over the release, library and community corpora THEN every file the reference accepts is accepted, and no element tree differs except for the entries listed with a reason in `tools/parser-reference/allow.json` */
                @SpecRef { spec = "openspec/specs/language-server/spec.md"; title = "Parser conformance: Gate"; }
            }
        }
        requirement <'LSP-07'> PerformanceBudget {
            doc /* The server SHALL index a 10 MB, 150,000-element workspace in under 3 seconds cold and 500 ms warm, and SHALL update diagnostics for a single-file edit within 100 ms. */
            @SpecRef { spec = "openspec/specs/language-server/spec.md"; title = "Performance budget"; }
            @Status { value = "implemented"; }
            requirement <'LSP-07.1'> WarmStart {
                doc /* WHEN the server starts with an unchanged cache THEN the workspace is indexed within 500 ms */
                @SpecRef { spec = "openspec/specs/language-server/spec.md"; title = "Performance budget: Warm start"; }
            }
            requirement <'LSP-07.2'> LibrarySnapshot {
                doc /* WHEN the server starts THEN the standard libraries load from the embedded snapshot without parsing library text */
                @SpecRef { spec = "openspec/specs/language-server/spec.md"; title = "Performance budget: Library snapshot"; }
            }
        }
        requirement <'LSP-08'> Distribution {
            doc /* The extension SHALL ship the server binary for linux-x64, linux-arm64, darwin-x64, darwin-arm64, win32-x64 and win32-arm64 in the matching platform vsix, and SHALL refuse to start a server whose version differs from its own. */
            @SpecRef { spec = "openspec/specs/language-server/spec.md"; title = "Distribution"; }
            @Status { value = "implemented"; }
            requirement <'LSP-08.1'> WSL {
                doc /* WHEN the extension runs in a WSL remote window THEN it uses the bundled Linux binary */
                @SpecRef { spec = "openspec/specs/language-server/spec.md"; title = "Distribution: WSL"; }
            }
            requirement <'LSP-08.2'> VersionMismatch {
                doc /* WHEN `sysml.server.path` points to a binary of another version THEN the extension reports the mismatch and does not start it */
                @SpecRef { spec = "openspec/specs/language-server/spec.md"; title = "Distribution: Version mismatch"; }
            }
        }
        requirement <'LSP-09'> DiscoveryRecord {
            doc /* Each server SHALL write a discovery record (`.sysml/server.json`, or `.sysml/server.PID.json` while another live server holds that file) holding pid, socket, extension version, server version, start time and an Extension Development Host flag, with user-only permissions. Clients SHALL ignore records whose process is dead and delete them. */
            @SpecRef { spec = "openspec/specs/language-server/spec.md"; title = "Discovery record"; }
            @Status { value = "implemented"; }
            requirement <'LSP-09.1'> RecordFields {
                doc /* WHEN a server starts under an Extension Development Host THEN its record has `devHost` true, its pid, versions and start time, and clients need no probe request to read them */
                @SpecRef { spec = "openspec/specs/language-server/spec.md"; title = "Discovery record: Record fields"; }
            }
            requirement <'LSP-09.2'> DeadProcess {
                doc /* WHEN a record names a pid that no longer runs THEN clients ignore it and remove the record */
                @SpecRef { spec = "openspec/specs/language-server/spec.md"; title = "Discovery record: Dead process"; }
            }
            requirement <'LSP-09.3'> TwoServers {
                doc /* WHEN two live records match one workspace THEN clients treat the match as ambiguous (see the cli spec) and never choose by order */
                @SpecRef { spec = "openspec/specs/language-server/spec.md"; title = "Discovery record: Two servers"; }
            }
        }
    }
    satisfy LanguageServerCapability::LanguageServerProcess by ExtensionHostStructure::ServerLink;
    satisfy LanguageServerCapability::LanguageServerProcess by CliStructure::ServerCommands;
    satisfy LanguageServerCapability::LanguageFeaturesOverLSP by LanguageServerStructure::ServerLoop;
    satisfy LanguageServerCapability::LanguageFeaturesOverLSP by RustCoreStructure::Assist;
    satisfy LanguageServerCapability::LanguageFeaturesOverLSP by RustCoreStructure::Navigation;
    satisfy LanguageServerCapability::LanguageFeaturesOverLSP by LanguageServerStructure::FormatService;
    satisfy LanguageServerCapability::CustomModelRequests by LanguageServerStructure::ServerLoop;
    satisfy LanguageServerCapability::CustomModelRequests by LanguageServerStructure::PlanService;
    satisfy LanguageServerCapability::CustomModelRequests by RustCoreEditStructure::ModelApi;
    satisfy LanguageServerCapability::EditPlannerReturnsTextEdits by LanguageServerStructure::PlanService;
    satisfy LanguageServerCapability::EditPlannerReturnsTextEdits by RustCoreEditStructure::PlanCore;
    satisfy LanguageServerCapability::StableElementIDs by RustCoreStructure::ElementIds;
    satisfy LanguageServerCapability::StableElementIDs by LanguageServerStructure::ProjectState;
    satisfy LanguageServerCapability::ParserConformance by RustCoreStructure::Parser;
    satisfy LanguageServerCapability::ParserConformance by BuildReleaseStructure::ParserGate;
    satisfy LanguageServerCapability::PerformanceBudget by RustCoreStructure::WorkspaceIndex;
    satisfy LanguageServerCapability::PerformanceBudget by RustCoreStructure::LibrarySnapshot;
    satisfy LanguageServerCapability::Distribution by BuildReleaseStructure::Bundling;
    satisfy LanguageServerCapability::Distribution by ExtensionHostStructure::ServerLink;
    satisfy LanguageServerCapability::DiscoveryRecord by CliStructure::HeadlessAccess;
    satisfy LanguageServerCapability::DiscoveryRecord by CliStructure::ServerCommands;
    // derived from 6 of 9 requirements (leaves of RustCore satisfy them); not a judgement of its own
    satisfy LanguageServerCapability by RustCoreStructure::RustCore;
    // derived from 4 of 9 requirements (leaves of LanguageServer satisfy them); not a judgement of its own
    satisfy LanguageServerCapability by LanguageServerStructure::LanguageServer;
    // derived from 2 of 9 requirements (leaves of BuildRelease satisfy them); not a judgement of its own
    satisfy LanguageServerCapability by BuildReleaseStructure::BuildRelease;
    // derived from 2 of 9 requirements (leaves of Cli satisfy them); not a judgement of its own
    satisfy LanguageServerCapability by CliStructure::Cli;
    // derived from 2 of 9 requirements (leaves of ExtensionHost satisfy them); not a judgement of its own
    satisfy LanguageServerCapability by ExtensionHostStructure::ExtensionHost;
}
