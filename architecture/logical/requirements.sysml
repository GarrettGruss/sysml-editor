/* Architecture constraints of the SysML Editor as requirements, with the components that satisfy them. */
package SysMLEditorRequirements {
    private import SysMLEditorComponents::*;
    private import ScalarValues::*;

    doc /* Requirements taken from the architecture constraints of CLAUDE.md. Numbers marked TBR are estimates. */

    requirement def ArchitectureRequirement {
        doc /* Base definition of the architecture requirements. */
        attribute rationale : String;
    }

    requirement coreIndependence : ArchitectureRequirement {
        doc /* The core, which holds the parser, model index, edit planner, diagram serialization and tool handlers, shall not depend on VS Code or language server types, so it can be tested without them. */
        :>> rationale = "Unit tests and the CLI run without VS Code.";
    }
    requirement physicalOutsideCore : ArchitectureRequirement {
        doc /* The physical modeler shall be a separate crate that depends on the core, and the core shall not depend on it. */
        :>> rationale = "Source analysis stays optional and cannot change the core (D179).";
    }
    requirement singleRenderer : ArchitectureRequirement {
        doc /* Diagrams shall be laid out and drawn only in the webview; the extension host shall not contain a second renderer. */
        :>> rationale = "One renderer keeps the picture and the exports identical.";
    }
    requirement webviewMessagesOnly : ArchitectureRequirement {
        doc /* A webview shall communicate with the extension host only through postMessage, and the host shall forward its intents to the language server. */
        :>> rationale = "Webviews run in a browser sandbox.";
    }
    requirement saveEveryEdit : ArchitectureRequirement {
        doc /* Every edit that changes the model through the editor or a tool shall be saved at once: the server plans the edit and the client applies it. */
        :>> rationale = "Graphical editors and SysML text never disagree.";
    }
    requirement layoutStaysInMemory : ArchitectureRequirement {
        doc /* Diagram layout and style shall stay in memory until the user saves the diagram; a model edit shall not save them. */
        :>> rationale = "A model edit must not rewrite diagram files.";
    }
    requirement fullGrammar : ArchitectureRequirement {
        doc /* The parser shall accept the full official SysML v2 and KerML grammar and shall not be a subset grammar. */
        :>> rationale = "Official example models must load unchanged.";
    }
    requirement headlessTools : ArchitectureRequirement {
        doc /* The command line and the language server shall run without VS Code, and every feature shall still be reachable from the extension. */
        :>> rationale = "CI and agents need the model without a window.";
    }
    requirement checkLatency : ArchitectureRequirement {
        doc /* The command line check of a project of 5000 elements (TBR) shall finish within 2 s (TBR). */
        :>> rationale = "A check is run after every agent write.";
    }
    requirement physicalTraceability : ArchitectureRequirement {
        doc /* Every logical function shall be allocated to the physical model, and every significant physical element shall trace to the logical model or be marked infrastructure. */
        :>> rationale = "Drift between design and code is reported in CI.";
    }

    /* Which component satisfies which requirement. */
    satisfy coreIndependence by SysMLEditor::core;
    satisfy physicalOutsideCore by SysMLEditor::physicalModeler;
    satisfy singleRenderer by SysMLEditor::extension::diagramEditor;
    satisfy webviewMessagesOnly by SysMLEditor::extension::host;
    satisfy saveEveryEdit by SysMLEditor::core::editPlanner;
    satisfy layoutStaysInMemory by SysMLEditor::extension::diagramEditor;
    satisfy fullGrammar by SysMLEditor::core::parser;
    satisfy headlessTools by SysMLEditor::cli;
    satisfy checkLatency by SysMLEditor::core::modelIndex;
    satisfy physicalTraceability by SysMLEditor::physicalModeler;
}
