/* Capabilities the SysML Editor gives its users, in plain language (DoDAF CV-2). Owner: B5. */
package SysMLEditorCapabilities {
    private import DoDAF::*;

    doc /* What users and agents can do with the editor, independent of how it is built. Each user flow of architecture/logical/flows is a use case that realises one capability here; the realisation is the dependency listed with each group below, from the use case to the capability. */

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

    /* Capabilities added for the user flows that no capability above covers. */

    #Capability part def BrowseModel {
        doc /* Navigate the whole workspace as a tree, filter and search it, and jump to the source or to the properties of an element. */
    }
    #Capability part def ShowDiagramsInDocuments {
        doc /* Show diagrams inside Markdown documents, read-only and always drawn from the current model. */
    }
    #Capability part def CheckHeadless {
        doc /* Check models from a script or CI pipeline with the command line, with a JSON result and an exit code, without the editor. */
    }
    #Capability part def GuideUsers {
        doc /* Let an agent drive the editor's user interface and teach a user step by step with highlights, waiting for the user to act. */
    }
    #Capability part def StartAndConnect {
        doc /* Start with the workspace, choose the Rust or the TypeScript core, and make the model server reachable by the editor, the command line and agents. */
    }
    #Capability part def DeliverVersions {
        doc /* Deliver versions to users through reviewed deploy pull requests, tags, release builds and the acceptance gallery. */
    }

    /* Realisations: the use case of each user flow realises one capability. */

    dependency realisesEditText from FlowEditTextLive::EditText to ModelInText;
    dependency realisesBrowseModelTree from FlowOpenWorkspaceBrowseTree::BrowseModelTree to BrowseModel;
    dependency realisesCreateAndEditDiagram from FlowCreateEditDiagram::CreateAndEditDiagram to ModelInDiagrams;
    dependency realisesEditModelFromDiagram from FlowEditModelFromDiagram::EditModelFromDiagram to ModelInDiagrams;
    dependency realisesDrawBehavior from FlowBehaviorDiagrams::DrawBehavior to ModelInDiagrams;
    dependency realisesAuthorRequirements from FlowRequirementsAuthoring::AuthorRequirements to ManageRequirements;
    dependency realisesDescribeWithDodaf from FlowDodaf::DescribeWithDodaf to DescribeArchitecture;
    dependency realisesPreviewDiagramInMarkdown from FlowMarkdownPreview::PreviewDiagramInMarkdown to ShowDiagramsInDocuments;
    dependency realisesManageProject from FlowProjectManifest::ManageProject to ManageProjects;
    dependency realisesCheckInCi from FlowHeadlessCheckCi::CheckInCi to CheckHeadless;
    dependency realisesAgentSession from FlowAgentSessionMcp::AgentSession to DriveByAgent;
    dependency realisesDriveEditorUi from FlowAgentUiTutor::DriveEditorUi to GuideUsers;
    dependency realisesTraceCodeToLogicalModel from FlowLogicalPhysical::TraceCodeToLogicalModel to TraceCodeToModel;
    dependency realisesStartEditor from FlowActivationCoreSelection::StartEditor to StartAndConnect;
    dependency realisesReleaseVersion from FlowRelease::ReleaseVersion to DeliverVersions;
}
