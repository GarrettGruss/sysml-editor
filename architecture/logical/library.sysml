package Arch {
    private import ScalarValues::*;
    doc /* The stereotypes of the architecture model: tags that say what a definition is, which code a leaf component owns, and how a requirement stands. They are the only own vocabulary; everything else is SysML v2 and the DoDAF library. */

    /* Decomposition level of a part definition. */
    metadata def Subsystem {
        doc /* A direct part of the system: one of the programs or pages that make up the product. */
    }
    metadata def Component {
        doc /* A part of a subsystem that has parts of its own. */
    }
    metadata def Leaf {
        doc /* The lowest level: it owns code and performs functions. */
    }

    metadata def Owns {
        doc /* One glob of repository paths whose code a leaf component owns. Every code file belongs to exactly one leaf. */
        attribute glob : String;
    }
    metadata def Code {
        doc /* Narrows the code that a function is allocated to, inside the code of its performer, to files (glob), to an entry point of a file (symbol) or to a place in a file (place). One line for each door of the function. */
        attribute glob : String;
        attribute symbol : String[0..1];
        attribute place : String[0..1];
    }
    metadata def Protocol {
        doc /* Marks an interface that is realised at run time (language server protocol, messages between a page and the host, HTTP, a spawned program, files) and not by a code dependency. */
    }
    metadata def UserFlow {
        doc /* Marks the action definition of a user flow. */
    }
    metadata def Via {
        doc /* Names the interface that a flow step crosses: the name of an interface usage of the structure. */
        attribute interfaceName : String;
    }
    metadata def Inventory {
        doc /* Marks a container of inventory items: the surface it lists (cli, mcp, vscode, lsp, webview, format). */
        attribute surface : String;
    }
    metadata def SpecRef {
        doc /* Where a requirement comes from: the spec file and the requirement title. */
        attribute spec : String;
        attribute title : String;
    }
    metadata def Status {
        doc /* How a requirement stands: implemented, proposed (with the change that will implement it) or out of scope (with the reason). */
        attribute value : String;
        attribute change : String[0..1];
        attribute reason : String[0..1];
    }
}
