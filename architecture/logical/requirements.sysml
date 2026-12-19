/* Architecture constraints of CLAUDE.md as requirements with the components that satisfy them. The requirements of the OpenSpec capabilities (one capability requirement, one requirement per spec requirement, one acceptance criterion per scenario) are in the folder requirements/, one file per capability. */
package SysMLEditorRequirements {
    private import SysMLEditorComponents::*;
    private import ScalarValues::*;

    doc /* Requirements of the SysML Editor. The architecture constraints of CLAUDE.md (ARCH) are in this file with their satisfy links. The capabilities of openspec/specs and of the changes not yet archived are in requirements/<capability>.sysml, each in its own package of this one, with a capability requirement (short name = the code of the capability, listed in CONVENTIONS.md), a requirement per spec requirement (CODE-NN) and an acceptance criterion per scenario (CODE-NN.k). The status of a spec requirement says whether its change is implemented. Numbers marked TBR are estimates. */

    requirement def ArchitectureRequirement {
        doc /* Base definition of the requirements: the text is the doc, the rationale says why. */
        attribute rationale : String;
    }
    requirement def CapabilityRequirement :> ArchitectureRequirement {
        doc /* The requirement of one capability (a folder of openspec/specs, or a capability that a change not yet archived adds): its text is the Purpose of the spec. Its nested requirements are the SpecRequirements of the capability. */
        attribute area : String;
        attribute spec : String;
    }
    enum def SpecStatus {
        doc /* Whether the change that holds a requirement is implemented: implemented (shipped, or archived), proposed (open tasks or no code yet), or outOfScope (a test, acceptance or process requirement: tests and test tooling are outside this model by maintainer decision). Only implemented requirements need a satisfy link. */
        implemented; proposed; outOfScope;
    }
    requirement def SpecRequirement :> ArchitectureRequirement {
        doc /* One "### Requirement:" of a spec: its text is the statement of the requirement, SHALL kept. Nested in it are its AcceptanceCriterion requirements. The source is the OpenSpecSource metadata. */
        attribute status : SpecStatus;
    }
    requirement def AcceptanceCriterion :> ArchitectureRequirement {
        doc /* One "#### Scenario:" of a requirement: its text is the WHEN, THEN and AND lines. It has the status of its requirement and is satisfied through it. */
        attribute status : SpecStatus;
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
        doc /* The parser gate shall treat the folder fixtures, which holds the official SysML v2 release and example models, as read-only test data. */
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
    satisfy fixturesReadOnly by SysMLEditor::toolchain::parserGate;
    satisfy parserGateParity by SysMLEditor::toolchain::parserGate;
    satisfy nodeAndRustToolchain by SysMLEditor::toolchain::bundler;
    satisfy deployBranchOnly by SysMLEditor::toolchain::ci;
}
