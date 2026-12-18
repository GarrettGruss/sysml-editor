/* Capabilities the SysML Editor gives its users, in plain language (DoDAF CV-2). Owner: B5. */
package SysMLEditorCapabilities {
    private import DoDAF::*;

    doc /* What users and agents can do with the editor, independent of how it is built. */

    #Capability part def ModelInText {
        doc /* Author and read SysML v2 and KerML in text with diagnostics, completion and navigation. */
    }
    #Capability part def ModelInDiagrams {
        doc /* View and edit the model in diagrams that never disagree with the text. */
    }
    #Capability part def ManageRequirements {
        doc /* Write, trace and verify requirements in a document and matrix. */
    }
    #Capability part def DriveByAgent {
        doc /* Let AI agents read, edit and check models through MCP and the command line. */
    }
    #Capability part def DescribeArchitecture {
        doc /* Generate DoDAF 2.02 architecture descriptions from annotated models. */
    }
    #Capability part def ManageProjects {
        doc /* Group models into projects with dependencies and a lock file. */
    }
    #Capability part def TraceCodeToModel {
        doc /* Keep a physical model of the source code and detect drift from the logical model. */
    }
}
