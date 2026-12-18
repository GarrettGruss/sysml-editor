/* Architecture constraints of CLAUDE.md and one or more requirements per capability area of openspec/specs, with the components that satisfy them. Owner: B1. */
package SysMLEditorRequirements {
    private import SysMLEditorComponents::*;
    private import ScalarValues::*;

    doc /* Requirements of the SysML Editor: the architecture constraints of CLAUDE.md (ARCH), then the capability areas of openspec/specs in the order model-synchronization (SYNC), model-editing (EDIT), model-tree-view (TREE), diagram-files (DGF), diagram-editor (DGE), requirements-editor (REQ), agent-integration (AGT), the three dodaf specs (DOD), markdown-preview (MDP), and the command line (CLI) and language server (LS), which have no spec of their own. Each requirement has an ID as short name, its text, a rationale and a satisfy link at the end of the package. Numbers marked TBR are estimates. */

    requirement def ArchitectureRequirement {
        doc /* Base definition of the requirements: the text is the doc, the rationale says why. */
        attribute rationale : String;
    }
    requirement def CapabilityRequirement :> ArchitectureRequirement {
        doc /* A requirement taken from a capability area of openspec/specs, the command line schema or the language server. */
        attribute area : String;
        attribute spec : String;
    }

    /* ---- Architecture constraints (CLAUDE.md) ---- */
    requirement <'ARCH-01'> coreIndependence : ArchitectureRequirement {
        doc /* The core, which holds the parser, model index, edit planner, diagram serialization and tool handlers, shall not depend on VS Code or language server types, so it can be tested without them. */
        :>> rationale = "Unit tests and the CLI run without VS Code.";
    }
    requirement <'ARCH-02'> physicalOutsideCore : ArchitectureRequirement {
        doc /* The physical modeler shall be a separate crate that depends on the core, and the core shall not depend on it. */
        :>> rationale = "Source analysis stays optional and cannot change the core (D179).";
    }
    requirement <'ARCH-03'> singleRenderer : ArchitectureRequirement {
        doc /* Diagrams shall be laid out and drawn only in the webview; the extension host shall not contain a second renderer. */
        :>> rationale = "One renderer keeps the picture and the exports identical.";
    }
    requirement <'ARCH-04'> webviewMessagesOnly : ArchitectureRequirement {
        doc /* A webview shall communicate with the extension host only through postMessage, and the host shall forward its intents to the language server. */
        :>> rationale = "Webviews run in a browser sandbox.";
    }
    requirement <'ARCH-05'> saveEveryEdit : ArchitectureRequirement {
        doc /* Every edit that changes the model through the editor or a tool shall be saved at once: the server plans the edit and the client applies it. */
        :>> rationale = "Graphical editors and SysML text never disagree.";
    }
    requirement <'ARCH-06'> layoutStaysInMemory : ArchitectureRequirement {
        doc /* Diagram layout and style shall stay in memory until the user saves the diagram; a model edit shall not save them. */
        :>> rationale = "A model edit must not rewrite diagram files.";
    }
    requirement <'ARCH-07'> fullGrammar : ArchitectureRequirement {
        doc /* The parser shall accept the full official SysML v2 and KerML grammar and shall not be a subset grammar. */
        :>> rationale = "Official example models must load unchanged.";
    }
    requirement <'ARCH-08'> headlessTools : ArchitectureRequirement {
        doc /* The command line and the language server shall run without VS Code, and every feature shall still be reachable from the extension. */
        :>> rationale = "CI and agents need the model without a window.";
    }
    requirement <'ARCH-09'> checkLatency : ArchitectureRequirement {
        doc /* The command line check of a project of 5000 elements (TBR) shall finish within 2 s (TBR). */
        :>> rationale = "A check is run after every agent write.";
    }
    requirement <'ARCH-10'> physicalTraceability : ArchitectureRequirement {
        doc /* Every logical function shall be allocated to the physical model, and every significant physical element shall trace to the logical model or be marked infrastructure. */
        :>> rationale = "Drift between design and code is reported in CI.";
    }
    requirement <'ARCH-11'> inheritedFeaturesReadOnly : ArchitectureRequirement {
        doc /* The edit planner shall refuse to rename, delete or retype a feature that a usage inherits from its definition when asked from the usage, and shall leave the definition unchanged when a feature is added to the usage. */
        :>> rationale = "A change to an inherited feature would silently change every other usage of the definition.";
    }
    requirement <'ARCH-12'> agentsWriteTextThenCheck : ArchitectureRequirement {
        doc /* The tool handlers shall let an agent write new content as SysML text and check it with the check command afterwards, and shall offer structured tools only for refactors (rename, delete, move, redefine). */
        :>> rationale = "Text is the cheapest and most exact way for an agent to write a model; the check reports what is wrong.";
    }
    requirement <'ARCH-13'> fixturesReadOnly : ArchitectureRequirement {
        doc /* The test suites shall treat the folder fixtures, which holds the official SysML v2 release and example models, as read-only test data. */
        :>> rationale = "The fixtures are the reference for the parser gate and must not drift.";
    }
    requirement <'ARCH-14'> parserGateParity : ArchitectureRequirement {
        doc /* The parser gate shall compare the parser with the vendored ANTLR4 grammar and the official example models and shall fail the pull request checks when they differ. */
        :>> rationale = "The gate is the proof that the parser is not a subset grammar.";
    }
    requirement <'ARCH-15'> nodeAndRustToolchain : ArchitectureRequirement {
        doc /* The build shall use Node 22 LTS with npm and esbuild for the extension, the webviews and the tests, and the pinned stable Rust toolchain with cargo for the crates, and shall not use Bun. */
        :>> rationale = "One pinned toolchain per language keeps builds reproducible.";
    }
    requirement <'ARCH-16'> deployBranchOnly : ArchitectureRequirement {
        doc /* The pull request checks shall reject a pull request into main that does not come from the deploy branch of its version. */
        :>> rationale = "Only a human merges the deploy pull request into main.";
    }
    /* ---- model-synchronization ---- */
    requirement <'SYNC-1'> sourceOfTruth : CapabilityRequirement {
        doc /* The workspace engine shall read all semantic model state from the .sysml files, and no view shall keep a copy of semantic data that can diverge from the text. */
        :>> rationale = "Views are projections, so a restart shows exactly what the files declare.";
        :>> area = "model-synchronization";
        :>> spec = "model-synchronization";
    }
    requirement <'SYNC-2'> libraryResolution : CapabilityRequirement {
        doc /* The model index shall resolve references to the SysML v2 standard library, including library packages written in KerML, and the library shall be read-only. */
        :>> rationale = "Models use ScalarValues, ISQ and the other library packages without copying them.";
        :>> area = "model-synchronization";
        :>> spec = "model-synchronization";
    }
    requirement <'SYNC-3'> propagationLatency : CapabilityRequirement {
        doc /* The model host shall re-parse a changed .sysml document, including an unsaved editor buffer, and propagate the result to every open view within 1 s (TBR) for files up to 5000 lines (TBR). */
        :>> rationale = "Editing text and watching a diagram must feel immediate.";
        :>> area = "model-synchronization";
        :>> spec = "model-synchronization";
    }
    requirement <'SYNC-4'> minimalTextEdits : CapabilityRequirement {
        doc /* The edit planner shall express every model-changing operation as text edits that change only the spans needed, preserve the formatting, comments and order of unrelated text, produce valid SysML v2, refuse a file with syntax errors, and update all references and diagram files when an element is renamed. */
        :>> rationale = "Diffs stay small and a refactor never breaks the model.";
        :>> area = "model-synchronization";
        :>> spec = "model-synchronization";
    }
    requirement <'SYNC-5'> scaleBudgets : CapabilityRequirement {
        doc /* The system shall stay usable on a generated model of 10 MB (TBR) and 150000 elements (TBR), a diagram of 1000 elements (TBR) and a workspace of 2000 diagrams (TBR), with budgets checked by tests. */
        :>> rationale = "Real models are large; budgets that are not tested are not kept.";
        :>> area = "model-synchronization";
        :>> spec = "model-synchronization";
    }
    /* ---- model-editing ---- */
    requirement <'EDIT-1'> validRelationshipKinds : CapabilityRequirement {
        doc /* The edit planner shall return, for a source and a target element, only the relationship kinds valid for the pair with a reason for each refused kind, and shall reject an invalid pair with a message naming the kinds, the elements and the reason. */
        :>> rationale = "The user cannot write a relationship the language does not allow.";
        :>> area = "model-editing";
        :>> spec = "model-editing";
    }
    requirement <'EDIT-2'> redefineWithoutChangingInherited : CapabilityRequirement {
        doc /* The edit planner shall insert a redefinition into the body of a usage for a feature the usage inherits, shall not modify the inherited feature or its file, and the result shall parse and resolve to the inherited feature. */
        :>> rationale = "A usage specialises a feature locally without touching the definition.";
        :>> area = "model-editing";
        :>> spec = "model-editing";
    }
    requirement <'EDIT-3'> findReplaceAsOneEdit : CapabilityRequirement {
        doc /* The edit planner shall list every planned edit of a find and replace over names and documentation first, apply all edits as one edit saved at once and undone in one step, and refuse a replace that would create a name clash. */
        :>> rationale = "A bulk change can be reviewed and reverted as one step.";
        :>> area = "model-editing";
        :>> spec = "model-editing";
    }
    requirement <'EDIT-4'> packageExport : CapabilityRequirement {
        doc /* The edit planner shall move or copy a package to its own file with the references and imports valid, and shall create a file from a template. */
        :>> rationale = "Large models are split into files without breaking references.";
        :>> area = "model-editing";
        :>> spec = "model-editing";
    }
    requirement <'EDIT-5'> undoOneStep : CapabilityRequirement {
        doc /* The model host shall apply an edit plan as one workspace edit, so a model edit is undone as one step that restores the text and the diagram view state it created. */
        :>> rationale = "Undo must behave the same in the text and in the graphical editors.";
        :>> area = "model-editing";
        :>> spec = "model-editing";
    }
    /* ---- model-tree-view ---- */
    requirement <'TREE-1'> nativeModelTree : CapabilityRequirement {
        doc /* The model tree shall be a native VS Code tree view rooted at the workspace folders, showing folders, files and their elements, with Elements, Diagrams and Libraries filters that keep the folder structure. */
        :>> rationale = "A native tree gets keyboard, theme and accessibility behaviour from VS Code.";
        :>> area = "model-tree-view";
        :>> spec = "model-tree-view";
    }
    requirement <'TREE-2'> treeRefreshKeepsExpansion : CapabilityRequirement {
        doc /* The model tree shall refresh the affected nodes when a .sysml file changes by a text edit, a diagram edit or a file system change, without collapsing unaffected expanded nodes. */
        :>> rationale = "A refresh that collapses the tree loses the user's place.";
        :>> area = "model-tree-view";
        :>> spec = "model-tree-view";
    }
    requirement <'TREE-3'> treeActionsEditModel : CapabilityRequirement {
        doc /* The tree actions to add, rename, delete, move by drag and drop and create a relationship shall apply through the edit planner and be saved at once, and shall refuse invalid targets with a message. */
        :>> rationale = "Tree edits follow the same rules as every other editor.";
        :>> area = "model-tree-view";
        :>> spec = "model-tree-view";
    }
    requirement <'TREE-4'> treeSearch : CapabilityRequirement {
        doc /* The search view shall filter the active tree view to the nodes whose name matches, case-insensitively, together with the path to each match, and clearing the box shall restore the unfiltered tree. */
        :>> rationale = "Large models need a fast way to find an element.";
        :>> area = "model-tree-view";
        :>> spec = "model-tree-view";
    }
    requirement <'TREE-5'> diagramListFromFileEvents : CapabilityRequirement {
        doc /* The Diagrams view shall keep its list of .sysmld files current from file system events and shall not search the whole workspace periodically. */
        :>> rationale = "Polling a large workspace costs time and battery.";
        :>> area = "model-tree-view";
        :>> spec = "model-tree-view";
    }
    /* ---- diagram-files ---- */
    requirement <'DGF-1'> presentationOnlyDiagramFile : CapabilityRequirement {
        doc /* The diagram serializer shall store diagram state in .sysmld files that hold only presentation state (diagram kind, shown elements and relationships, positions, sizes, routing, collapsed state and style) and no SysML semantic content. */
        :>> rationale = "The SysML text stays the single source of truth.";
        :>> area = "diagram-files";
        :>> spec = "diagram-files";
    }
    requirement <'DGF-2'> deterministicDiagramJson : CapabilityRequirement {
        doc /* The diagram serializer shall write UTF-8 JSON with a declared format version, deterministic key order and stable element order, so an unchanged diagram produces no diff on save. */
        :>> rationale = "Diagram files are reviewed in pull requests.";
        :>> area = "diagram-files";
        :>> spec = "diagram-files";
    }
    requirement <'DGF-3'> unresolvedReferencesKept : CapabilityRequirement {
        doc /* The diagram host shall keep the stored view state of a diagram item whose element cannot be resolved, show it as an unresolved placeholder with remove and re-link actions, and never drop it silently. */
        :>> rationale = "An external text edit must not destroy a user's layout.";
        :>> area = "diagram-files";
        :>> spec = "diagram-files";
    }
    requirement <'DGF-4'> referenceMaintenance : CapabilityRequirement {
        doc /* The edit planner shall update the references of all diagram files when an element is renamed or moved through the extension. */
        :>> rationale = "Diagrams stay linked after a refactor.";
        :>> area = "diagram-files";
        :>> spec = "diagram-files";
    }
    requirement <'DGF-5'> newDiagramStaysUnsaved : CapabilityRequirement {
        doc /* The diagram host shall open a new diagram unsaved with its intended path shown, write the .sysmld file only when the user saves, and still write model edits made from it to the .sysml text at once. */
        :>> rationale = "Closing a diagram that was only looked at leaves no file.";
        :>> area = "diagram-files";
        :>> spec = "diagram-files";
    }
    /* ---- diagram-editor ---- */
    requirement <'DGE-1'> customEditorOpensDiagram : CapabilityRequirement {
        doc /* The diagram host shall open a .sysmld file in a graphical custom editor that renders its elements from the live model and takes part in the dirty state, save, revert, undo and redo of VS Code. */
        :>> rationale = "The diagram behaves like any other VS Code document.";
        :>> area = "diagram-editor";
        :>> spec = "diagram-editor";
    }
    requirement <'DGE-2'> diagramKinds : CapabilityRequirement {
        doc /* The diagram renderer shall draw the General, Interconnection and Requirements views, and the behaviour views Action Flow, State Transition and Sequence, in SysML v2 graphical notation. */
        :>> rationale = "Each view answers a different modeling question.";
        :>> area = "diagram-editor";
        :>> spec = "diagram-editor";
    }
    requirement <'DGE-3'> autoLayoutOfSelection : CapabilityRequirement {
        doc /* The layout engine shall arrange only the selected nodes and the lines between them when nodes are selected, keep the positions of unselected nodes, re-route lines that join a selected and an unselected node, and arrange the whole diagram when nothing is selected. */
        :>> rationale = "A user's manual layout survives a local clean-up.";
        :>> area = "diagram-editor";
        :>> spec = "diagram-editor";
    }
    requirement <'DGE-4'> deleteFromModelConfirmed : CapabilityRequirement {
        doc /* The diagram interaction shall offer Delete from Model as a command distinct from Remove from Diagram, preceded by a report of the direct and indirect effects and a confirmation when the element has owned members. */
        :>> rationale = "Deleting from the model changes the text and must be deliberate.";
        :>> area = "diagram-editor";
        :>> spec = "diagram-editor";
    }
    requirement <'DGE-5'> realPointerGestures : CapabilityRequirement {
        doc /* The diagram interaction shall respond to real pointer input, treat a double-click as two pointer-downs on the same node within 500 ms (TBR) and 4 px (TBR) without relying on the DOM dblclick event, and automated tests shall send real input events for these gestures. */
        :>> rationale = "Tests that send synthetic events hide bugs a user finds.";
        :>> area = "diagram-editor";
        :>> spec = "diagram-editor";
    }
    /* ---- requirements-editor ---- */
    requirement <'REQ-1'> requirementsTable : CapabilityRequirement {
        doc /* The requirements host shall list the requirement definitions and usages of a selected scope with short name, name, documentation, owner and the counts of satisfy and verify relationships. */
        :>> rationale = "A reviewer needs the list and the trace counts at once.";
        :>> area = "requirements-editor";
        :>> spec = "requirements-editor";
    }
    requirement <'REQ-2'> documentViewIsProjection : CapabilityRequirement {
        doc /* The requirements host shall render a package as a specification document (title block, table of contents, numbered sections, paragraphs, requirement items and appendices) that is a projection of SysML v2 text only, with no separate document file. */
        :>> rationale = "The text stays the single source of truth.";
        :>> area = "requirements-editor";
        :>> spec = "requirements-editor";
    }
    requirement <'REQ-3'> documentEditsValidSysml : CapabilityRequirement {
        doc /* The requirements view shall turn edits in the document view into intents that the edit planner applies as valid SysML v2 text edits, so a heading edit renames the package and a paragraph edit changes the doc or comment body. */
        :>> rationale = "Document editing must never produce a model the parser rejects.";
        :>> area = "requirements-editor";
        :>> spec = "requirements-editor";
    }
    requirement <'REQ-4'> verificationMatrix : CapabilityRequirement {
        doc /* The requirements host shall derive from the model a verification matrix with one numbered row per requirement and the columns id and name, satisfied by, verification method, verified by and status. */
        :>> rationale = "Coverage of verification is read from the model, not kept by hand.";
        :>> area = "requirements-editor";
        :>> spec = "requirements-editor";
    }
    requirement <'REQ-5'> matrixExport : CapabilityRequirement {
        doc /* The requirements host shall export the verification matrix as CSV and as Markdown with the same rows and columns. */
        :>> rationale = "The matrix goes into reviews and documents.";
        :>> area = "requirements-editor";
        :>> spec = "requirements-editor";
    }
    /* ---- agent-integration ---- */
    requirement <'AGT-1'> extensionHostedMcpServer : CapabilityRequirement {
        doc /* The MCP server shall expose the tools for reading and generating SysML v2 models and diagrams to any MCP-compliant agent on the same machine while VS Code is open on the workspace, and the bridge shall relay stdio calls to it. */
        :>> rationale = "Agents reach the live model, including unsaved buffers.";
        :>> area = "agent-integration";
        :>> spec = "agent-integration";
    }
    requirement <'AGT-2'> toolChannelParity : CapabilityRequirement {
        doc /* The agent channels shall register the same tool set as VS Code Language Model Tools, with the same name, input schema, result and behaviour as on MCP. */
        :>> rationale = "In-editor agents and external agents must get the same answers.";
        :>> area = "agent-integration";
        :>> spec = "agent-integration";
    }
    requirement <'AGT-3'> publishedToolContract : CapabilityRequirement {
        doc /* Every agent tool shall declare an input and an output schema, a successful call shall return structured content that matches the output schema together with the same result as text, and the schemas shall be published in schemas/mcp-tools.schema.json. */
        :>> rationale = "Agents and tests rely on a stable contract.";
        :>> area = "agent-integration";
        :>> spec = "agent-integration";
    }
    requirement <'AGT-4'> uiControlGate : CapabilityRequirement {
        doc /* The UI driver shall refuse each UI-control tool unless the setting sysml.agent.uiControl is on (user level, default off) and the workspace is trusted, shall name the missing condition in the refusal, and shall log every UI action to the SysML Agent UI output channel. */
        :>> rationale = "UI control lets an agent act as the user, so it is off unless the user turns it on.";
        :>> area = "agent-integration";
        :>> spec = "agent-integration";
    }
    requirement <'AGT-5'> calloutIsPlainText : CapabilityRequirement {
        doc /* The webview highlighter shall render tutor callout text as plain text, never as HTML, limited to 280 characters (TBR) and without links or images. */
        :>> rationale = "Callout text is controlled by an agent and is untrusted.";
        :>> area = "agent-integration";
        :>> spec = "agent-integration";
    }
    /* ---- dodaf-document, dodaf-library, dodaf-tables ---- */
    requirement <'DOD-1'> generateDodafDocument : CapabilityRequirement {
        doc /* The DoDAF generator shall take an architecture root package and an output folder and write one Markdown document with a section per view in DoDAF order, each with a title, the model number and an image or a table, and an images folder. */
        :>> rationale = "One command produces the architecture description.";
        :>> area = "dodaf-document";
        :>> spec = "dodaf-document";
    }
    requirement <'DOD-2'> dodafWritesNoModel : CapabilityRequirement {
        doc /* The DoDAF generator shall write only .sysmld files and the output folder, reuse an existing diagram without overwriting it, and write a section stating that no elements are tagged for a view with no matching elements. */
        :>> rationale = "Generating a document must not change the model or a user's layout.";
        :>> area = "dodaf-document";
        :>> spec = "dodaf-document";
    }
    requirement <'DOD-3'> shippedDodafLibrary : CapabilityRequirement {
        doc /* The extension shall ship the DoDAF metadata library as a package of metadata definitions (ArchitectureDescription, Vision, Capability, OperationalPerformer, OperationalActivity, OperationalExchange, System, SystemFunction, Service, Standard, DataElement) that a project adds as the dodaf dependency. */
        :>> rationale = "Models are tagged with one shared vocabulary.";
        :>> area = "dodaf-library";
        :>> spec = "dodaf-library";
    }
    requirement <'DOD-4'> selectByMetadataThenStructure : CapabilityRequirement {
        doc /* The DoDAF generator shall select the elements of each DoDAF model by their metadata annotation, fall back to structure only where the mapping table says so, and leave an element with no annotation out of every view. */
        :>> rationale = "Views must contain what the architect tagged, nothing guessed.";
        :>> area = "dodaf-library";
        :>> spec = "dodaf-library";
    }
    requirement <'DOD-5'> deterministicTableBuilders : CapabilityRequirement {
        doc /* The tool handlers shall build the rows of the AV-1, AV-2, CV-1, OV-4, OV-5a, SV-5a, StdV-1 and DIV-2 tables from the model index alone, deterministically, as JSON, Markdown or CSV, without importing vscode. */
        :>> rationale = "Tables must be identical on every machine and testable without VS Code.";
        :>> area = "dodaf-tables";
        :>> spec = "dodaf-tables";
    }
    requirement <'DOD-6'> dodafTraceMatrices : CapabilityRequirement {
        doc /* The tool handlers shall build OV-5a as an indented tree of operational activities by containment and SV-5a as a matrix of system functions against operational activities with one mark per allocate or satisfy relationship, and shall report rows and columns with no mark. */
        :>> rationale = "Gaps in traceability must be visible.";
        :>> area = "dodaf-tables";
        :>> spec = "dodaf-tables";
    }
    /* ---- markdown-preview ---- */
    requirement <'MDP-1'> linkedDiagramsReadOnly : CapabilityRequirement {
        doc /* The Markdown plugin shall find a diagram linked as a .sysmld link in a Markdown file, resolve it against the workspace model and send the resolved data to the preview webview, which shall draw it read-only with the saved layout or an unsaved auto-layout, while the host shall not render. */
        :>> rationale = "Documentation shows live diagrams without a second renderer in the host.";
        :>> area = "markdown-preview";
        :>> spec = "markdown-preview";
    }
    requirement <'MDP-2'> previewErrorsInline : CapabilityRequirement {
        doc /* The Markdown preview shall show a short inline message under the link for a missing file, parse failure or model error, and the rest of the preview shall still render. */
        :>> rationale = "One broken diagram must not blank the document.";
        :>> area = "markdown-preview";
        :>> spec = "markdown-preview";
    }
    /* ---- command line ---- */
    requirement <'CLI-1'> jsonEnvelope : CapabilityRequirement {
        doc /* The command line shall print exactly one JSON envelope (schemaVersion, cliVersion, command, ok, exitCode, data, diagnostics, error) on stdout with --format json and write logs to stderr. */
        :>> rationale = "CI and agents parse the output without scraping text.";
        :>> area = "command-line";
        :>> spec = "schemas/cli.schema.json";
    }
    requirement <'CLI-2'> exitCodes : CapabilityRequirement {
        doc /* The command line shall exit 0 on success, 1 on findings, 2 on a usage error, 3 on an I/O or internal error and 4 when the language server is unavailable. */
        :>> rationale = "Scripts branch on the exit code.";
        :>> area = "command-line";
        :>> spec = "schemas/cli.schema.json";
    }
    requirement <'CLI-3'> liveServerOrHeadless : CapabilityRequirement {
        doc /* The command line shall run a model command against the one live language server of the workspace when there is one, headless on the files on disk when there is none, and fail with exit 4 when several servers match and no pid or preference is given. */
        :>> rationale = "The CLI sees unsaved buffers and lands edits in the editor, and never guesses between servers.";
        :>> area = "command-line";
        :>> spec = "schemas/cli.schema.json";
    }
    requirement <'CLI-4'> helpWithExamples : CapabilityRequirement {
        doc /* The help of every command and subcommand shall end with two or three runnable examples, and a test shall parse each example against the documented flags. */
        :>> rationale = "Agents read the help instead of running the command.";
        :>> area = "command-line";
        :>> spec = "schemas/cli.schema.json";
    }
    /* ---- language server ---- */
    requirement <'LS-1'> serverPublishesEndpoint : CapabilityRequirement {
        doc /* The server transport shall listen on stdio and on a local socket and write a discovery record for each workspace root, and shall remove the records when the server exits. */
        :>> rationale = "The CLI and the agent bridge find the live server of a workspace.";
        :>> area = "language-server";
        :>> spec = "crates/sysml-ls";
    }
    requirement <'LS-2'> oneModelPerServer : CapabilityRequirement {
        doc /* The workspace hub shall hold one workspace model that all connections of a server process share. */
        :>> rationale = "The editor, the CLI and the agents see one model.";
        :>> area = "language-server";
        :>> spec = "crates/sysml-ls";
    }

    /* Which component satisfies which requirement. */
    satisfy coreIndependence by SysMLEditor::core;
    satisfy physicalOutsideCore by SysMLEditor::physicalModeler;
    satisfy singleRenderer by SysMLEditor::diagramWebview;
    satisfy webviewMessagesOnly by SysMLEditor::extensionHost::host;
    satisfy saveEveryEdit by SysMLEditor::core::editPlanner;
    satisfy layoutStaysInMemory by SysMLEditor::diagramWebview;
    satisfy fullGrammar by SysMLEditor::core::parser;
    satisfy headlessTools by SysMLEditor::cli;
    satisfy checkLatency by SysMLEditor::core::modelIndex;
    satisfy physicalTraceability by SysMLEditor::physicalModeler;
    satisfy inheritedFeaturesReadOnly by SysMLEditor::core::editPlanner;
    satisfy agentsWriteTextThenCheck by SysMLEditor::core::modelChecker;
    satisfy fixturesReadOnly by SysMLEditor::toolchain::tests;
    satisfy parserGateParity by SysMLEditor::toolchain::parserGate;
    satisfy nodeAndRustToolchain by SysMLEditor::toolchain::bundler;
    satisfy deployBranchOnly by SysMLEditor::toolchain::ci;
    satisfy sourceOfTruth by SysMLEditor::core::workspaceEngine;
    satisfy libraryResolution by SysMLEditor::core::modelIndex;
    satisfy propagationLatency by SysMLEditor::extensionHost::modelHost;
    satisfy minimalTextEdits by SysMLEditor::core::editPlanner;
    satisfy scaleBudgets by SysMLEditor::core::workspaceEngine;
    satisfy validRelationshipKinds by SysMLEditor::core::editPlanner;
    satisfy redefineWithoutChangingInherited by SysMLEditor::core::editPlanner;
    satisfy findReplaceAsOneEdit by SysMLEditor::core::editPlanner;
    satisfy packageExport by SysMLEditor::core::editPlanner;
    satisfy undoOneStep by SysMLEditor::extensionHost::modelHost;
    satisfy nativeModelTree by SysMLEditor::extensionHost::modelTree;
    satisfy treeRefreshKeepsExpansion by SysMLEditor::extensionHost::modelTree;
    satisfy treeActionsEditModel by SysMLEditor::extensionHost::modelTree;
    satisfy treeSearch by SysMLEditor::extensionHost::searchView;
    satisfy diagramListFromFileEvents by SysMLEditor::extensionHost::modelTree;
    satisfy presentationOnlyDiagramFile by SysMLEditor::core::diagramSerializer;
    satisfy deterministicDiagramJson by SysMLEditor::core::diagramSerializer;
    satisfy unresolvedReferencesKept by SysMLEditor::extensionHost::diagramHost;
    satisfy referenceMaintenance by SysMLEditor::core::editPlanner;
    satisfy newDiagramStaysUnsaved by SysMLEditor::extensionHost::diagramHost;
    satisfy customEditorOpensDiagram by SysMLEditor::extensionHost::diagramHost;
    satisfy diagramKinds by SysMLEditor::diagramWebview::renderer;
    satisfy autoLayoutOfSelection by SysMLEditor::diagramWebview::layout;
    satisfy deleteFromModelConfirmed by SysMLEditor::diagramWebview::interaction;
    satisfy realPointerGestures by SysMLEditor::diagramWebview::interaction;
    satisfy requirementsTable by SysMLEditor::requirementsWebview::requirementsHost;
    satisfy documentViewIsProjection by SysMLEditor::requirementsWebview::requirementsHost;
    satisfy documentEditsValidSysml by SysMLEditor::requirementsWebview::requirementsView;
    satisfy verificationMatrix by SysMLEditor::requirementsWebview::requirementsHost;
    satisfy matrixExport by SysMLEditor::requirementsWebview::requirementsHost;
    satisfy extensionHostedMcpServer by SysMLEditor::mcp::server;
    satisfy toolChannelParity by SysMLEditor::mcp::channels;
    satisfy publishedToolContract by SysMLEditor::core::toolHandlers;
    satisfy uiControlGate by SysMLEditor::extensionHost::uiDriver;
    satisfy calloutIsPlainText by SysMLEditor::extensionHost::webviewHighlighter;
    satisfy generateDodafDocument by SysMLEditor::extensionHost::dodafGenerator;
    satisfy dodafWritesNoModel by SysMLEditor::extensionHost::dodafGenerator;
    satisfy shippedDodafLibrary by SysMLEditor::extensionHost::dodafGenerator;
    satisfy selectByMetadataThenStructure by SysMLEditor::extensionHost::dodafGenerator;
    satisfy deterministicTableBuilders by SysMLEditor::core::toolHandlers;
    satisfy dodafTraceMatrices by SysMLEditor::core::toolHandlers;
    satisfy linkedDiagramsReadOnly by SysMLEditor::markdownPreview::plugin;
    satisfy previewErrorsInline by SysMLEditor::markdownPreview::webview;
    satisfy jsonEnvelope by SysMLEditor::cli::envelope;
    satisfy exitCodes by SysMLEditor::cli::frontEnd;
    satisfy liveServerOrHeadless by SysMLEditor::cli::backend;
    satisfy helpWithExamples by SysMLEditor::cli::frontEnd;
    satisfy serverPublishesEndpoint by SysMLEditor::languageServer::serverTransport;
    satisfy oneModelPerServer by SysMLEditor::languageServer::workspaceHub;
}
