/* Interface inventory: VS Code contributions. Every command of package.json by its id, every setting, view, custom editor, menu group, keybinding, walkthrough, language model tool and the MCP provider. */
package SysMLEditorVsCode {
    private import ScalarValues::*;
    private import SysMLEditorMetadata::*;
    private import SysMLEditorData::*;
    private import SysMLEditorFunctions::*;
    private import DoDAF::*;

    doc /* Everything package.json contributes: 90 commands (id and title), 24 settings (key, type, default), the SysML view container with the Model, Search and Properties views, the diagram custom editor, the requirements panel, menus by location and group, keybindings, walkthroughs, 53 language model tools, the MCP server provider and the Markdown preview contributions. The extension host registers the commands in src/extension.ts and the registerXxxCommands functions; the five command groups below perform them. See CONVENTIONS.md. */

    #System part def VsCodeTreeCommands {
        doc /* Commands of the Model view: sysml.tree.*, sysml.search.*, sysml.findReplace, sysml.goToDefinition and sysml.searchUnder. They browse, search and edit the model from the tree and plan every model edit with the language server. Level 3 component of ModelTree; code in src/tree and src/model-service. */
        perform action goToDefinition : 'sysml.goToDefinition';
        perform action treeOpenRelated : 'sysml.tree.openRelated';
        perform action treeChangeView : 'sysml.tree.changeView';
        perform action searchUnder : 'sysml.searchUnder';
        perform action searchNext : 'sysml.search.next';
        perform action searchPrevious : 'sysml.search.previous';
        perform action treeClearSearch : 'sysml.tree.clearSearch';
        perform action treeNewFile : 'sysml.tree.newFile';
        perform action treeNewFolder : 'sysml.tree.newFolder';
        perform action treeRefresh : 'sysml.tree.refresh';
        perform action treeAddChild : 'sysml.tree.addChild';
        perform action treeRename : 'sysml.tree.rename';
        perform action treeConvert : 'sysml.tree.convert';
        perform action treeRedefine : 'sysml.tree.redefine';
        perform action treeReplaceReference : 'sysml.tree.replaceReference';
        perform action treeSetType : 'sysml.tree.setType';
        perform action treeReverse : 'sysml.tree.reverse';
        perform action treeCreateRelationship : 'sysml.tree.createRelationship';
        perform action treeEditExpression : 'sysml.tree.editExpression';
        perform action treeDuplicate : 'sysml.tree.duplicate';
        perform action treeExportPackage : 'sysml.tree.exportPackage';
        perform action treeImportPackage : 'sysml.tree.importPackage';
        perform action treeNewFromTemplate : 'sysml.tree.newFromTemplate';
        perform action treeDelete : 'sysml.tree.delete';
        perform action treeDeleteFile : 'sysml.tree.deleteFile';
        perform action findReplace : 'sysml.findReplace';
    }

    #System part def VsCodeDiagramCommands {
        doc /* Commands of the diagram editor: sysml.diagram.*, sysml.newDiagram, sysml.showInDiagram, sysml.shownIn and sysml.addToActiveDiagram. They act on the active diagram editor or the tree selection; layout and style edits stay unsaved until the user saves the diagram. Level 3 component of DiagramHost; code in src/diagram. */
        perform action newDiagram : 'sysml.newDiagram';
        perform action showInDiagram : 'sysml.showInDiagram';
        perform action shownIn : 'sysml.shownIn';
        perform action addToActiveDiagram : 'sysml.addToActiveDiagram';
        perform action diagramAutoLayout : 'sysml.diagram.autoLayout';
        perform action diagramDuplicate : 'sysml.diagram.duplicate';
        perform action diagramDeleteImpact : 'sysml.diagram.deleteImpact';
        perform action diagramDeleteFromModel : 'sysml.diagram.deleteFromModel';
        perform action diagramSaveImage : 'sysml.diagram.saveImage';
        perform action diagramCopyImage : 'sysml.diagram.copyImage';
        perform action diagramBack : 'sysml.diagram.back';
        perform action diagramForward : 'sysml.diagram.forward';
        perform action diagramToggleSnap : 'sysml.diagram.toggleSnap';
        perform action diagramToggleHelperLines : 'sysml.diagram.toggleHelperLines';
        perform action diagramToggleLegend : 'sysml.diagram.toggleLegend';
        perform action diagramShowHideParts : 'sysml.diagram.showHideParts';
        perform action diagramDisplayRelated : 'sysml.diagram.displayRelated';
        perform action diagramStyleNodes : 'sysml.diagram.styleNodes';
        perform action diagramSetFrame : 'sysml.diagram.setFrame';
        perform action diagramSetBanner : 'sysml.diagram.setBanner';
        perform action diagramHideNodes : 'sysml.diagram.hideNodes';
        perform action diagramFadeNodes : 'sysml.diagram.fadeNodes';
        perform action diagramUnfadeNodes : 'sysml.diagram.unfadeNodes';
        perform action diagramPinNodes : 'sysml.diagram.pinNodes';
        perform action diagramUnpinNodes : 'sysml.diagram.unpinNodes';
        perform action diagramShowHiddenNodes : 'sysml.diagram.showHiddenNodes';
        perform action diagramHideContent : 'sysml.diagram.hideContent';
        perform action diagramShowValuedContent : 'sysml.diagram.showValuedContent';
        perform action diagramResetContent : 'sysml.diagram.resetContent';
        perform action diagramFilterNodes : 'sysml.diagram.filterNodes';
        perform action diagramExposePackage : 'sysml.diagram.exposePackage';
        perform action diagramDisplayPaths : 'sysml.diagram.displayPaths';
        perform action diagramToggleIcons : 'sysml.diagram.toggleIcons';
        perform action diagramToggleInherited : 'sysml.diagram.toggleInherited';
        perform action diagramSelectSameKind : 'sysml.diagram.selectSameKind';
        perform action diagramSelectSameOwner : 'sysml.diagram.selectSameOwner';
        perform action diagramCopyNodes : 'sysml.diagram.copyNodes';
        perform action diagramPasteNodes : 'sysml.diagram.pasteNodes';
        perform action diagramAlignLeft : 'sysml.diagram.alignLeft';
        perform action diagramAlignRight : 'sysml.diagram.alignRight';
        perform action diagramAlignTop : 'sysml.diagram.alignTop';
        perform action diagramAlignBottom : 'sysml.diagram.alignBottom';
        perform action diagramAlignCenter : 'sysml.diagram.alignCenter';
        perform action diagramAlignMiddle : 'sysml.diagram.alignMiddle';
        perform action diagramDistributeHorizontally : 'sysml.diagram.distributeHorizontally';
        perform action diagramDistributeVertically : 'sysml.diagram.distributeVertically';
        perform action diagramArrangeRow : 'sysml.diagram.arrangeRow';
        perform action diagramArrangeColumn : 'sysml.diagram.arrangeColumn';
        perform action diagramArrangeGrid : 'sysml.diagram.arrangeGrid';
        perform action diagramSameWidth : 'sysml.diagram.sameWidth';
        perform action diagramSameHeight : 'sysml.diagram.sameHeight';
        perform action diagramSameSize : 'sysml.diagram.sameSize';
        perform action diagramSaveAspect : 'sysml.diagram.saveAspect';
        perform action diagramApplyAspect : 'sysml.diagram.applyAspect';
        perform action diagramClearAspect : 'sysml.diagram.clearAspect';
        perform action diagramDeleteAspect : 'sysml.diagram.deleteAspect';
    }

    #System part def VsCodeRequirementsCommands {
        doc /* Commands sysml.openRequirementsEditor, sysml.openConfigurationsTable and sysml.copyDocumentAnnotations. Level 3 component of RequirementsHost; code in src/requirements/commands.ts. */
        perform action openRequirementsEditor : 'sysml.openRequirementsEditor';
        perform action openConfigurationsTable : 'sysml.openConfigurationsTable';
        perform action copyDocumentAnnotations : 'sysml.copyDocumentAnnotations';
    }

    #System part def VsCodeDodafCommands {
        doc /* Commands sysml.dodaf.generate, sysml.dodaf.addLibrary and sysml.nasaSe.addLibrary. Level 3 component of DodafGenerator; code in src/dodaf/commands.ts. */
        perform action dodafGenerate : 'sysml.dodaf.generate';
        perform action dodafAddLibrary : 'sysml.dodaf.addLibrary';
        perform action nasaSeAddLibrary : 'sysml.nasaSe.addLibrary';
    }

    #System part def VsCodeProjectCommands {
        doc /* Commands sysml.initProject and sysml.libraries.addFolder, the project commands no other group owns. Level 3 component of ExtensionHost; handlers in src/client/project-commands.ts (owned by ProjectSupport) and src/tree/library-commands.ts (owned by NewEntryFlow). */
        perform action initProject : 'sysml.initProject';
        perform action librariesAddFolder : 'sysml.libraries.addFolder';
    }

    /* ---- Commands (package.json contributes.commands) ---- */

    action def 'sysml.goToDefinition' {
        doc /* Open the source file at the declaration of the selected tree element and select it. The element comes from the tree item or the selection; with none it does nothing. Hidden from the command palette. Menus: view/item/context group navigation; hidden from the command palette. */
        @VsCodeCommand { commandId = "sysml.goToDefinition"; title = "Go to Definition"; }
        in element : String;
        out declaration : SysmlText;
        action implementedBy : BrowseModel;
    }

    action def 'sysml.tree.openRelated' {
        doc /* Go to Source: open the source of an entry of the Relations or Structure branches of the tree (a specialization, a usage, a reference). Runs the same code as Go to Definition. Hidden from the command palette. Menus: hidden from the command palette. */
        @VsCodeCommand { commandId = "sysml.tree.openRelated"; title = "Go to Source"; }
        in element : String;
        out declaration : SysmlText;
        action implementedBy : BrowseModel;
    }

    action def 'sysml.tree.changeView' {
        doc /* Choose what the Model view lists: elements, diagrams or all. The argument is elements, diagrams or all; with none a quick pick offers the three and marks the current one. The tree refreshes and the choice sets the context key sysml.treeFilter. Menus: view/title group navigation@101. The handler is a closure in `activate` (src/extension.ts); it picks a filter and calls `setFilter` of ModelTreeProvider (src/tree/tree-provider.ts). */
        @VsCodeCommand { commandId = "sysml.tree.changeView"; title = "Change View"; }
        in treeFilter : String;
        out tree : ModelSnapshot;
        action implementedBy : BrowseModel;
    }

    action def 'sysml.searchUnder' {
        doc /* Search Within: put the filter text under:QUALIFIED_NAME into the search box and the tree, so only matches under the selected element show. Refuses a name with a double quote. Menus: view/item/context group search@1; hidden from the command palette. The handler is a closure in `activate` (src/extension.ts); it builds an under: query and calls `setQuery` of ModelTreeProvider (src/tree/tree-provider.ts). */
        @VsCodeCommand { commandId = "sysml.searchUnder"; title = "Search Within"; }
        in element : String;
        out query : String;
        action implementedBy : SearchModel;
    }

    action def 'sysml.search.next' {
        doc /* Select the next match of the search filter in the Model view (and wrap). Shown in the view title while a search is active. Menus: view/title group navigation@104. The handler is a closure in `activate` (src/extension.ts); it calls `stepMatch` of ModelTreeProvider (src/tree/tree-provider.ts). */
        @VsCodeCommand { commandId = "sysml.search.next"; title = "Next Search Result"; }
        out match : ModelSnapshot;
        action implementedBy : SearchModel;
    }

    action def 'sysml.search.previous' {
        doc /* Select the previous match of the search filter in the Model view. Shown in the view title while a search is active. Menus: view/title group navigation@103. The handler is a closure in `activate` (src/extension.ts); it calls `stepMatch` of ModelTreeProvider (src/tree/tree-provider.ts). */
        @VsCodeCommand { commandId = "sysml.search.previous"; title = "Previous Search Result"; }
        out match : ModelSnapshot;
        action implementedBy : SearchModel;
    }

    action def 'sysml.tree.clearSearch' {
        doc /* Clear the search filter in the Model view and empty the search box. Menus: view/title group navigation@102. The handler is a closure in `activate` (src/extension.ts); it clears the query of ModelTreeProvider (src/tree/tree-provider.ts) and of the search box. */
        @VsCodeCommand { commandId = "sysml.tree.clearSearch"; title = "Clear Search"; }
        out query : String;
        action implementedBy : SearchModel;
    }

    action def 'sysml.tree.newFile' {
        doc /* Create a new file inline in the selected folder (or the first workspace folder): the tree shows an input for the name, the file is created empty and opened. Not shown while the tree lists only diagrams. Menus: view/item/context group edit@1; command palette only when sysml.treeFilter != diagrams; view/title group navigation@1. The handler is a closure in `activate` (src/extension.ts) that calls `start` of NewEntryFlow (src/tree/new-entry-flow.ts), where the command is traced. */
        @VsCodeCommand { commandId = "sysml.tree.newFile"; title = "New File"; }
        in folder : String;
        out file : SysmlText;
        action implementedBy : CreateFromTemplate;
    }

    action def 'sysml.tree.newFolder' {
        doc /* Create a new folder inline in the selected folder (or the first workspace folder). Not shown while the tree lists only diagrams. Menus: view/item/context group edit@2; command palette only when sysml.treeFilter != diagrams; view/title group navigation@2. The handler is a closure in `activate` (src/extension.ts) that calls `start` of NewEntryFlow (src/tree/new-entry-flow.ts), where the command is traced. */
        @VsCodeCommand { commandId = "sysml.tree.newFolder"; title = "New Folder"; }
        in folder : String;
        out folder : String;
        action implementedBy : CreateFromTemplate;
    }

    action def 'sysml.tree.refresh' {
        doc /* Rescan the workspace files, reload the server model and rebuild the tree. Menus: view/title group navigation@3. The handler is a closure in `activate` (src/extension.ts); it rescans the model, reloads the server index and calls `refreshAll` of ModelTreeProvider (src/tree/tree-provider.ts). */
        @VsCodeCommand { commandId = "sysml.tree.refresh"; title = "Refresh"; }
        out tree : ModelSnapshot;
        action implementedBy : ScanWorkspace;
    }

    action def 'sysml.tree.addChild' {
        doc /* Add Child: ask for the kind and name of a new member and insert it into the selected element as text. The server plans the edit, the client applies and saves it. Menus: view/item/context group edit@1; hidden from the command palette. The handler is a closure in `registerModelCommands` (src/model-service/commands.ts); the work is the method `addChild` of ModelActions (src/model-service/interactive.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.tree.addChild"; title = "Add Child…"; }
        in element : String;
        in kind : String;
        in name : String;
        out change : EditPlan;
        action implementedBy : PlanMemberChange;
        action alsoUsesApplyEdit : ApplyEdit;
    }

    action def 'sysml.tree.rename' {
        doc /* Rename the selected element and every reference to it in all files (one edit, saved at once). An input box asks for the new name. Menus: view/item/context group edit@2; hidden from the command palette. Keybinding f2 when focusedView == sysmlModel. The handler is a closure in `registerModelCommands` (src/model-service/commands.ts); the work is the method `rename` of ModelActions (src/model-service/interactive.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.tree.rename"; title = "Rename…"; }
        in element : String;
        in newName : String;
        out change : EditPlan;
        action implementedBy : PlanRename;
        action alsoUsesApplyEdit : ApplyEdit;
    }

    action def 'sysml.tree.convert' {
        doc /* Convert Kind: pick another kind the selected element can become (a definition stays a definition) and rewrite the declaration keyword. Menus: view/item/context group edit@2.1; hidden from the command palette. The handler is a closure in `registerModelCommands` (src/model-service/commands.ts); the work is the method `convert` of ModelActions (src/model-service/interactive.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.tree.convert"; title = "Convert Kind…"; }
        in element : String;
        in newKind : String;
        out change : EditPlan;
        action implementedBy : PlanRename;
        action alsoUsesApplyEdit : ApplyEdit;
    }

    action def 'sysml.tree.redefine' {
        doc /* Redefine Inherited Feature: add a redefinition of a feature the selected usage inherits from its definition. Offered only on a usage that has inherited features. Menus: view/item/context group edit@2.15; hidden from the command palette. The handler is a closure in `registerModelCommands` (src/model-service/commands.ts); the work is the method `redefine` of ModelActions (src/model-service/interactive.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.tree.redefine"; title = "Redefine Inherited Feature…"; }
        in element : String;
        in featureName : String;
        out change : EditPlan;
        action implementedBy : PlanEdit;
        action alsoUsesApplyEdit : ApplyEdit;
    }

    action def 'sysml.tree.replaceReference' {
        doc /* Replace Reference: pick which referenced element (a type, specialization, subsetting, redefinition, reference or connection end) to swap, then browse the model for a replacement of the same kind and rewrite the references. Menus: view/item/context group edit@2.2; hidden from the command palette. The handler is a closure in `registerModelCommands` (src/model-service/commands.ts); the work is the method `replaceReference` of ModelActions (src/model-service/interactive.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.tree.replaceReference"; title = "Replace Reference…"; }
        in element : String;
        in replacement : String;
        out change : EditPlan;
        action implementedBy : PlanRename;
        action alsoUsesApplyEdit : ApplyEdit;
    }

    action def 'sysml.tree.setType' {
        doc /* Set Type: browse the model for a definition of the right kind (libraries included) and set it as the type of the selected usage. Only a usage has a type. Menus: view/item/context group edit@2.3; hidden from the command palette. The handler is a closure in `registerModelCommands` (src/model-service/commands.ts); the work is the method `setType` of ModelActions (src/model-service/interactive.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.tree.setType"; title = "Set Type…"; }
        in element : String;
        in typeName : String;
        out change : EditPlan;
        action implementedBy : PlanPropertyChange;
        action alsoUsesApplyEdit : ApplyEdit;
    }

    action def 'sysml.tree.reverse' {
        doc /* Reverse Relationship: swap the two ends of the selected relationship (such as a connection or a binding) in the text. Menus: view/item/context group edit@2.3; hidden from the command palette. The handler is a closure in `registerModelCommands` (src/model-service/commands.ts); the work is the method `reverse` of ModelActions (src/model-service/interactive.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.tree.reverse"; title = "Reverse Relationship"; }
        in element : String;
        out change : EditPlan;
        action implementedBy : PlanRename;
        action alsoUsesApplyEdit : ApplyEdit;
    }

    action def 'sysml.tree.createRelationship' {
        doc /* Create Relationship: pick a target element and a valid relationship kind for the pair and write it as text next to the selected element. Menus: view/item/context group edit@2.4; hidden from the command palette. The handler is a closure in `registerModelCommands` (src/model-service/commands.ts); the work is the method `createRelationship` of ModelActions (src/model-service/interactive.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.tree.createRelationship"; title = "Create Relationship…"; }
        in element : String;
        in target : String;
        in relation : String;
        out change : EditPlan;
        action implementedBy : PlanConnection;
        action alsoUsesApplyEdit : ApplyEdit;
    }

    action def 'sysml.tree.editExpression' {
        doc /* Edit Expression: change the expression of an attribute value, constraint, guard or similar element. Takes the new expression text as an optional second argument; otherwise asks for it. Hidden from the command palette. Menus: view/item/context group edit@2.8; hidden from the command palette. The handler is a closure in `registerModelCommands` (src/model-service/commands.ts); the work is the method `editExpression` of ModelActions (src/model-service/interactive.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.tree.editExpression"; title = "Edit Expression…"; }
        in element : String;
        in text : String;
        out change : EditPlan;
        action implementedBy : PlanPropertyChange;
        action alsoUsesApplyEdit : ApplyEdit;
    }

    action def 'sysml.tree.duplicate' {
        doc /* Duplicate the selected tree elements next to the originals, each under a free name that the user can change. Menus: view/item/context group edit@2.9; hidden from the command palette. Keybinding ctrl+d (mac cmd+d) when focusedView == sysmlModel. The handler is a closure in `registerModelCommands` (src/model-service/commands.ts); the work is the method `duplicate` of ModelActions (src/model-service/interactive.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.tree.duplicate"; title = "Duplicate…"; }
        in elements : String [0..*];
        out change : EditPlan;
        action implementedBy : PlanMemberChange;
        action alsoUsesApplyEdit : ApplyEdit;
    }

    action def 'sysml.tree.exportPackage' {
        doc /* Export Package to File: ask for a .sysml file name and Move or Copy, then write the selected package into the new file next to its file and rewrite imports. Menus: view/item/context group edit@2.95. The handler is a closure in `registerModelCommands` (src/model-service/commands.ts); the work is the method `exportPackage` of ModelActions (src/model-service/interactive.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.tree.exportPackage"; title = "Export Package to File…"; }
        in element : String;
        in file : String;
        out change : EditPlan;
        action implementedBy : ExportPackage;
        action alsoUsesApplyEdit : ApplyEdit;
    }

    action def 'sysml.tree.importPackage' {
        doc /* Import Package: pick a package from another file and add a private import of it to the selected element. Menus: view/item/context group edit@2.96. The handler is a closure in `registerModelCommands` (src/model-service/commands.ts); the work is the method `importPackage` of ModelActions (src/model-service/interactive.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.tree.importPackage"; title = "Import Package…"; }
        in element : String;
        in packageName : String;
        out change : EditPlan;
        action implementedBy : ExportPackage;
        action alsoUsesApplyEdit : ApplyEdit;
    }

    action def 'sysml.tree.newFromTemplate' {
        doc /* New File from Template: pick a template, create the file in the selected folder (it fails when the name exists) and open it. Not shown while the tree lists only diagrams. Menus: view/item/context group edit@1.5. The handler is a closure in `registerModelCommands` (src/model-service/commands.ts); the work is the method `chooseTemplate` of ModelActions (src/model-service/interactive.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.tree.newFromTemplate"; title = "New File from Template…"; }
        in folder : String;
        in template : String;
        out file : SysmlText;
        action implementedBy : CreateFromTemplate;
    }

    action def 'sysml.tree.delete' {
        doc /* Delete the selected element after showing what depends on it. Always asks for confirmation; refuses in an untrusted workspace or a read-only file. Menus: view/item/context group edit@3; hidden from the command palette. The handler is a closure in `registerModelCommands` (src/model-service/commands.ts); the work is the method `delete` of ModelActions (src/model-service/interactive.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.tree.delete"; title = "Delete…"; }
        in element : String;
        out change : EditPlan;
        action implementedBy : PlanMemberChange;
        action alsoUsesAnalyzeImpact : AnalyzeImpact;
        action alsoUsesApplyEdit : ApplyEdit;
    }

    action def 'sysml.tree.deleteFile' {
        doc /* Delete File: after confirming, close the file's editors, discard unsaved changes and delete the file (to the trash when possible). The confirmation lists the elements that other files reference. Hidden from the command palette. Menus: view/item/context group edit@1; hidden from the command palette. The handler is a closure in `registerModelCommands` (src/model-service/commands.ts); it confirms and runs the file deletion inline (delete-file.ts holds the confirmation text). */
        @VsCodeCommand { commandId = "sysml.tree.deleteFile"; title = "Delete File"; }
        in file : String;
        out deleted : SysmlText;
        action implementedBy : RunModelEditCommand;
    }

    action def 'sysml.findReplace' {
        doc /* Find and Replace in Model: preview matches in element names and documentation and apply the replacement to all of them as one edit. Not available in an untrusted workspace. Menus: view/title group 1_edit@1. The handler is a closure in `registerModelCommands` (src/model-service/commands.ts); the work is the method `findReplace` of ModelActions (src/model-service/interactive.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.findReplace"; title = "Find and Replace in Model…"; }
        in find : String;
        in replace : String;
        in scope : String;
        out change : EditPlan;
        action implementedBy : FindReplace;
        action alsoUsesApplyEdit : ApplyEdit;
    }

    action def 'sysml.newDiagram' {
        doc /* New Diagram: choose the root element (or a file's top-level element), choose a diagram kind and open the new diagram unsaved; nothing is written until the user saves. The file goes next to the source file of the root. Shown on a tree element, on a tree file and on a .sysml file in the Explorer. Menus: view/item/context group diagram@1; view/item/context group diagram@1; explorer/context group navigation@8. */
        @VsCodeCommand { commandId = "sysml.newDiagram"; title = "New Diagram…"; }
        in root : String;
        in kind : String;
        out document : DiagramDocument;
        action implementedBy : AuthorDiagram;
    }

    action def 'sysml.showInDiagram' {
        doc /* Show in Diagram: list the diagram files that show the element, open the chosen one and select the node. Hidden from the command palette. Menus: view/item/context group diagram@2; hidden from the command palette. */
        @VsCodeCommand { commandId = "sysml.showInDiagram"; title = "Show in Diagram"; }
        in element : String;
        out document : DiagramDocument;
        action implementedBy : HostDiagram;
    }

    action def 'sysml.shownIn' {
        doc /* Shown In: list the diagrams and requirements tables that show the element; open one, or delete a diagram file (only the file, never the model). Hidden from the command palette. Menus: view/item/context group diagram@3; hidden from the command palette. */
        @VsCodeCommand { commandId = "sysml.shownIn"; title = "Shown In..."; }
        in element : String;
        out document : DiagramDocument;
        action implementedBy : IndexDiagrams;
    }

    action def 'sysml.addToActiveDiagram' {
        doc /* Add to Diagram: add the selected tree elements as nodes to the diagram in the active diagram editor (one undoable edit). Shown only while a diagram editor is active. Menus: view/item/context group diagram@3; hidden from the command palette. */
        @VsCodeCommand { commandId = "sysml.addToActiveDiagram"; title = "Add to Diagram"; }
        in elements : String [0..*];
        out document : DiagramDocument;
        action implementedBy : AuthorDiagram;
    }

    action def 'sysml.diagram.autoLayout' {
        doc /* Auto-layout Diagram: lay out the selected nodes, or the whole diagram when none is selected, in the webview and keep the result as an unsaved layout edit. Menus: command palette only when sysml.diagramActive. The handler is a closure in `registerDiagramCommands` (src/diagram/commands.ts); it calls `runCommand` of DiagramEditorProvider (src/diagram/diagram-editor.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.diagram.autoLayout"; title = "Auto-layout Diagram"; }
        out document : DiagramDocument;
        action implementedBy : LayOutDiagram;
    }

    action def 'sysml.diagram.duplicate' {
        doc /* Duplicate the elements of the selected diagram nodes in the model, with a node near each original (D108). The text is saved at once. Menus: command palette only when sysml.diagramActive. The handler is a closure in `registerModelCommands` (src/model-service/commands.ts); the work is the method `duplicateSelection` of DiagramEditorProvider (src/diagram/diagram-editor.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.diagram.duplicate"; title = "Duplicate"; }
        in nodes : String [0..*];
        out change : EditPlan;
        action implementedBy : PlanMemberChange;
        action alsoUsesApplyEdit : ApplyEdit;
    }

    action def 'sysml.diagram.deleteImpact' {
        doc /* Show Deletion Impact and Delete: show the report of what depends on the selected nodes' elements and delete them from the model after confirmation. Keybinding alt+delete in a diagram editor. Menus: command palette only when sysml.diagramActive. Keybinding alt+delete when sysml.diagramActive && activeCustomEditorId == sysml.diagram. The handler is a closure in `registerModelCommands` (src/model-service/commands.ts); the work is the method `deleteSelectionFromModel` of DiagramEditorProvider (src/diagram/diagram-editor.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.diagram.deleteImpact"; title = "Show Deletion Impact and Delete…"; }
        in nodes : String [0..*];
        out change : EditPlan;
        action implementedBy : AnalyzeImpact;
        action alsoUsesPlanMemberChange : PlanMemberChange;
        action alsoUsesApplyEdit : ApplyEdit;
    }

    action def 'sysml.diagram.deleteFromModel' {
        doc /* Delete from Model: delete the elements of the selected diagram nodes from the model (the diagram is also changed), confirming when other elements depend on them. Menus: command palette only when sysml.diagramActive. The handler is a closure in `registerModelCommands` (src/model-service/commands.ts); the work is the method `deleteSelectionFromModel` of DiagramEditorProvider (src/diagram/diagram-editor.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.diagram.deleteFromModel"; title = "Delete from Model…"; }
        in nodes : String [0..*];
        out change : EditPlan;
        action implementedBy : PlanMemberChange;
        action alsoUsesAnalyzeImpact : AnalyzeImpact;
        action alsoUsesApplyEdit : ApplyEdit;
    }

    action def 'sysml.diagram.saveImage' {
        doc /* Save Diagram as Image: ask the webview for a PNG or SVG of the whole diagram and save it to a file the user picks (theme from sysml.diagram.imageTheme). Menus: command palette only when sysml.diagramActive. The handler is a closure in `registerDiagramCommands` (src/diagram/commands.ts); it calls `saveImage` of DiagramEditorProvider (src/diagram/diagram-editor.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.diagram.saveImage"; title = "Save Diagram as Image…"; }
        out image : String;
        action implementedBy : ExportDiagramImage;
    }

    action def 'sysml.diagram.copyImage' {
        doc /* Copy Diagram as Image: ask the webview for a PNG and put it on the clipboard; offers to save it when the clipboard refuses. Menus: command palette only when sysml.diagramActive. The handler is a closure in `registerDiagramCommands` (src/diagram/commands.ts); it calls `copyImage` of DiagramEditorProvider (src/diagram/diagram-editor.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.diagram.copyImage"; title = "Copy Diagram as Image"; }
        out image : String;
        action implementedBy : ExportDiagramImage;
    }

    action def 'sysml.diagram.back' {
        doc /* Diagram: Go Back: step to the previous diagram or selection in the navigation history of the diagram editors. Editor title button. Menus: editor/title group navigation@1; command palette only when sysml.diagramActive. The handler is a closure in `registerDiagramCommands` (src/diagram/commands.ts); it calls `navigate` of DiagramEditorProvider (src/diagram/diagram-editor.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.diagram.back"; title = "Diagram: Go Back"; }
        out document : DiagramDocument;
        action implementedBy : HostDiagram;
    }

    action def 'sysml.diagram.forward' {
        doc /* Diagram: Go Forward: step forward in the navigation history of the diagram editors. Editor title button. Menus: editor/title group navigation@2; command palette only when sysml.diagramActive. The handler is a closure in `registerDiagramCommands` (src/diagram/commands.ts); it calls `navigate` of DiagramEditorProvider (src/diagram/diagram-editor.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.diagram.forward"; title = "Diagram: Go Forward"; }
        out document : DiagramDocument;
        action implementedBy : HostDiagram;
    }

    action def 'sysml.diagram.toggleSnap' {
        doc /* Toggle Snap to Grid in the active diagram (kept with the open view, not saved in the file). Menus: command palette only when sysml.diagramActive. The handler is a closure in `registerDiagramCommands` (src/diagram/commands.ts); it calls `runCommand` of DiagramEditorProvider (src/diagram/diagram-editor.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.diagram.toggleSnap"; title = "Toggle Snap to Grid"; }
        action implementedBy : HandleDiagramGesture;
    }

    action def 'sysml.diagram.toggleHelperLines' {
        doc /* Toggle the alignment helper lines in the active diagram (kept with the open view, not saved in the file). Menus: command palette only when sysml.diagramActive. The handler is a closure in `registerDiagramCommands` (src/diagram/commands.ts); it calls `runCommand` of DiagramEditorProvider (src/diagram/diagram-editor.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.diagram.toggleHelperLines"; title = "Toggle Helper Lines"; }
        action implementedBy : HandleDiagramGesture;
    }

    action def 'sysml.diagram.toggleLegend' {
        doc /* Toggle Legend: show or hide the legend of the node and line kinds drawn. A diagram style edit, kept unsaved until the diagram is saved. Menus: command palette only when sysml.diagramActive. The handler is a closure in `registerDiagramCommands` (src/diagram/commands.ts); it calls `toggleLegend` of DiagramEditorProvider (src/diagram/diagram-editor.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.diagram.toggleLegend"; title = "Toggle Legend"; }
        out document : DiagramDocument;
        action implementedBy : StyleDiagram;
    }

    action def 'sysml.diagram.showHideParts' {
        doc /* Show/Hide Parts and Ports: choose which members, parts and ports of the selected node are drawn. Layout edit of the diagram only; kept unsaved until the diagram is saved. Menus: command palette only when sysml.diagramActive. The handler is a closure in `registerDiagramCommands` (src/diagram/commands.ts); it calls `nodeCommand` of DiagramEditorProvider (src/diagram/diagram-editor.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.diagram.showHideParts"; title = "Show/Hide Parts and Ports…"; }
        in nodes : String [0..*];
        out document : DiagramDocument;
        action implementedBy : StyleDiagram;
    }

    action def 'sysml.diagram.displayRelated' {
        doc /* Display Related Elements: add the elements related to the selected nodes (by relationship kind chosen in a picker) as nodes with their lines. Layout edit of the diagram only; kept unsaved until the diagram is saved. Menus: command palette only when sysml.diagramActive. The handler is a closure in `registerDiagramCommands` (src/diagram/commands.ts); it calls `nodeCommand` of DiagramEditorProvider (src/diagram/diagram-editor.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.diagram.displayRelated"; title = "Display Related Elements…"; }
        in nodes : String [0..*];
        out document : DiagramDocument;
        action implementedBy : AuthorDiagram;
    }

    action def 'sysml.diagram.styleNodes' {
        doc /* Style Selected Nodes: set fill, line colour, font colour or bold, or reset the style, of the selected nodes. Layout edit of the diagram only; kept unsaved until the diagram is saved. Menus: command palette only when sysml.diagramActive. The handler is a closure in `registerDiagramCommands` (src/diagram/commands.ts); it calls `nodeCommand` of DiagramEditorProvider (src/diagram/diagram-editor.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.diagram.styleNodes"; title = "Style Selected Nodes…"; }
        in nodes : String [0..*];
        out document : DiagramDocument;
        action implementedBy : StyleDiagram;
    }

    action def 'sysml.diagram.setFrame' {
        doc /* Set Diagram Frame: set the title and kind (bdd, ibd, act, stm) of the frame drawn around the diagram; an empty title removes it. Layout edit of the diagram only; kept unsaved until the diagram is saved. Menus: command palette only when sysml.diagramActive. The handler is a closure in `registerDiagramCommands` (src/diagram/commands.ts); it calls `nodeCommand` of DiagramEditorProvider (src/diagram/diagram-editor.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.diagram.setFrame"; title = "Set Diagram Frame…"; }
        in title : String;
        in kind : String;
        out document : DiagramDocument;
        action implementedBy : StyleDiagram;
    }

    action def 'sysml.diagram.setBanner' {
        doc /* Set Diagram Banner: set the text drawn above and below the diagram, such as a classification marking; empty removes it. Layout edit of the diagram only; kept unsaved until the diagram is saved. Menus: command palette only when sysml.diagramActive. The handler is a closure in `registerDiagramCommands` (src/diagram/commands.ts); it calls `nodeCommand` of DiagramEditorProvider (src/diagram/diagram-editor.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.diagram.setBanner"; title = "Set Diagram Banner…"; }
        in text : String;
        out document : DiagramDocument;
        action implementedBy : StyleDiagram;
    }

    action def 'sysml.diagram.hideNodes' {
        doc /* Hide Nodes: hide the selected nodes. Layout edit of the diagram only; kept unsaved until the diagram is saved. Menus: command palette only when sysml.diagramActive. The handler is a closure in `registerDiagramCommands` (src/diagram/commands.ts); it calls `nodeCommand` of DiagramEditorProvider (src/diagram/diagram-editor.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.diagram.hideNodes"; title = "Hide Nodes"; }
        in nodes : String [0..*];
        out document : DiagramDocument;
        action implementedBy : StyleDiagram;
    }

    action def 'sysml.diagram.fadeNodes' {
        doc /* Fade Nodes: draw the selected nodes faded. Layout edit of the diagram only; kept unsaved until the diagram is saved. Menus: command palette only when sysml.diagramActive. The handler is a closure in `registerDiagramCommands` (src/diagram/commands.ts); it calls `nodeCommand` of DiagramEditorProvider (src/diagram/diagram-editor.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.diagram.fadeNodes"; title = "Fade Nodes"; }
        in nodes : String [0..*];
        out document : DiagramDocument;
        action implementedBy : StyleDiagram;
    }

    action def 'sysml.diagram.unfadeNodes' {
        doc /* Unfade Nodes: draw the selected faded nodes normally. Layout edit of the diagram only; kept unsaved until the diagram is saved. Menus: command palette only when sysml.diagramActive. The handler is a closure in `registerDiagramCommands` (src/diagram/commands.ts); it calls `nodeCommand` of DiagramEditorProvider (src/diagram/diagram-editor.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.diagram.unfadeNodes"; title = "Unfade Nodes"; }
        in nodes : String [0..*];
        out document : DiagramDocument;
        action implementedBy : StyleDiagram;
    }

    action def 'sysml.diagram.pinNodes' {
        doc /* Pin Nodes: pin the selected nodes so auto-layout keeps their position. Layout edit of the diagram only; kept unsaved until the diagram is saved. Menus: command palette only when sysml.diagramActive. The handler is a closure in `registerDiagramCommands` (src/diagram/commands.ts); it calls `nodeCommand` of DiagramEditorProvider (src/diagram/diagram-editor.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.diagram.pinNodes"; title = "Pin Nodes"; }
        in nodes : String [0..*];
        out document : DiagramDocument;
        action implementedBy : StyleDiagram;
    }

    action def 'sysml.diagram.unpinNodes' {
        doc /* Unpin Nodes: let auto-layout move the selected pinned nodes again. Layout edit of the diagram only; kept unsaved until the diagram is saved. Menus: command palette only when sysml.diagramActive. The handler is a closure in `registerDiagramCommands` (src/diagram/commands.ts); it calls `nodeCommand` of DiagramEditorProvider (src/diagram/diagram-editor.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.diagram.unpinNodes"; title = "Unpin Nodes"; }
        in nodes : String [0..*];
        out document : DiagramDocument;
        action implementedBy : StyleDiagram;
    }

    action def 'sysml.diagram.showHiddenNodes' {
        doc /* Show Hidden Nodes: show every hidden node again. Layout edit of the diagram only; kept unsaved until the diagram is saved. Menus: command palette only when sysml.diagramActive. The handler is a closure in `registerDiagramCommands` (src/diagram/commands.ts); it calls `nodeCommand` of DiagramEditorProvider (src/diagram/diagram-editor.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.diagram.showHiddenNodes"; title = "Show Hidden Nodes"; }
        out document : DiagramDocument;
        action implementedBy : StyleDiagram;
    }

    action def 'sysml.diagram.hideContent' {
        doc /* Hide All Content: hide all compartments of the selected nodes. Layout edit of the diagram only; kept unsaved until the diagram is saved. Menus: command palette only when sysml.diagramActive. The handler is a closure in `registerDiagramCommands` (src/diagram/commands.ts); it calls `nodeCommand` of DiagramEditorProvider (src/diagram/diagram-editor.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.diagram.hideContent"; title = "Hide All Content"; }
        in nodes : String [0..*];
        out document : DiagramDocument;
        action implementedBy : StyleDiagram;
    }

    action def 'sysml.diagram.showValuedContent' {
        doc /* Show Valued Content: show only the members that have a value in the selected nodes. Layout edit of the diagram only; kept unsaved until the diagram is saved. Menus: command palette only when sysml.diagramActive. The handler is a closure in `registerDiagramCommands` (src/diagram/commands.ts); it calls `nodeCommand` of DiagramEditorProvider (src/diagram/diagram-editor.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.diagram.showValuedContent"; title = "Show Valued Content"; }
        in nodes : String [0..*];
        out document : DiagramDocument;
        action implementedBy : StyleDiagram;
    }

    action def 'sysml.diagram.resetContent' {
        doc /* Reset Content: restore the default compartments of the selected nodes. Layout edit of the diagram only; kept unsaved until the diagram is saved. Menus: command palette only when sysml.diagramActive. The handler is a closure in `registerDiagramCommands` (src/diagram/commands.ts); it calls `nodeCommand` of DiagramEditorProvider (src/diagram/diagram-editor.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.diagram.resetContent"; title = "Reset Content"; }
        in nodes : String [0..*];
        out document : DiagramDocument;
        action implementedBy : StyleDiagram;
    }

    action def 'sysml.diagram.filterNodes' {
        doc /* Filter Nodes: pick a node kind or state, then select, hide, fade or pin all matching nodes. Layout edit of the diagram only; kept unsaved until the diagram is saved. Menus: command palette only when sysml.diagramActive. The handler is a closure in `registerDiagramCommands` (src/diagram/commands.ts); it calls `nodeCommand` of DiagramEditorProvider (src/diagram/diagram-editor.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.diagram.filterNodes"; title = "Filter Nodes…"; }
        in kind : String;
        out document : DiagramDocument;
        action implementedBy : StyleDiagram;
    }

    action def 'sysml.diagram.exposePackage' {
        doc /* Expose Package: show the members of a chosen package (directly or recursively) in the diagram, or stop exposing. Layout edit of the diagram only; kept unsaved until the diagram is saved. Menus: command palette only when sysml.diagramActive. The handler is a closure in `registerDiagramCommands` (src/diagram/commands.ts); it calls `nodeCommand` of DiagramEditorProvider (src/diagram/diagram-editor.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.diagram.exposePackage"; title = "Expose Package…"; }
        in packageName : String;
        in recursive : Boolean;
        out document : DiagramDocument;
        action implementedBy : StyleDiagram;
    }

    action def 'sysml.diagram.displayPaths' {
        doc /* Display Paths Between Selected Nodes: draw the relationships that connect two or more selected nodes and are not yet drawn. Layout edit of the diagram only; kept unsaved until the diagram is saved. Menus: command palette only when sysml.diagramActive. The handler is a closure in `registerDiagramCommands` (src/diagram/commands.ts); it calls `nodeCommand` of DiagramEditorProvider (src/diagram/diagram-editor.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.diagram.displayPaths"; title = "Display Paths Between Selected Nodes"; }
        in nodes : String [0..*];
        out document : DiagramDocument;
        action implementedBy : AuthorDiagram;
    }

    action def 'sysml.diagram.toggleIcons' {
        doc /* Toggle Node Icons: show or hide the SysML icons on the nodes. Layout edit of the diagram only; kept unsaved until the diagram is saved. Menus: command palette only when sysml.diagramActive. The handler is a closure in `registerDiagramCommands` (src/diagram/commands.ts); it calls `nodeCommand` of DiagramEditorProvider (src/diagram/diagram-editor.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.diagram.toggleIcons"; title = "Toggle Node Icons"; }
        out document : DiagramDocument;
        action implementedBy : StyleDiagram;
    }

    action def 'sysml.diagram.toggleInherited' {
        doc /* Toggle Inherited Members: show or hide the members that nodes inherit. Layout edit of the diagram only; kept unsaved until the diagram is saved. Menus: command palette only when sysml.diagramActive. The handler is a closure in `registerDiagramCommands` (src/diagram/commands.ts); it calls `nodeCommand` of DiagramEditorProvider (src/diagram/diagram-editor.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.diagram.toggleInherited"; title = "Toggle Inherited Members"; }
        out document : DiagramDocument;
        action implementedBy : StyleDiagram;
    }

    action def 'sysml.diagram.selectSameKind' {
        doc /* Select Nodes of the Same Kind: select every node of the same kind as the selected ones. Selection only. Layout edit of the diagram only; kept unsaved until the diagram is saved. Menus: command palette only when sysml.diagramActive. The handler is a closure in `registerDiagramCommands` (src/diagram/commands.ts); it calls `nodeCommand` of DiagramEditorProvider (src/diagram/diagram-editor.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.diagram.selectSameKind"; title = "Select Nodes of the Same Kind"; }
        in nodes : String [0..*];
        action implementedBy : HandleDiagramGesture;
    }

    action def 'sysml.diagram.selectSameOwner' {
        doc /* Select Nodes of the Same Owner: select every node whose element has the same model owner as the selected ones. Selection only. Layout edit of the diagram only; kept unsaved until the diagram is saved. Menus: command palette only when sysml.diagramActive. The handler is a closure in `registerDiagramCommands` (src/diagram/commands.ts); it calls `nodeCommand` of DiagramEditorProvider (src/diagram/diagram-editor.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.diagram.selectSameOwner"; title = "Select Nodes of the Same Owner"; }
        in nodes : String [0..*];
        action implementedBy : HandleDiagramGesture;
    }

    action def 'sysml.diagram.copyNodes' {
        doc /* Copy Nodes: copy the selected nodes and the lines between them to the diagram clipboard. Layout edit of the diagram only; kept unsaved until the diagram is saved. Menus: command palette only when sysml.diagramActive. The handler is a closure in `registerDiagramCommands` (src/diagram/commands.ts); it calls `nodeCommand` of DiagramEditorProvider (src/diagram/diagram-editor.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.diagram.copyNodes"; title = "Copy Nodes"; }
        in nodes : String [0..*];
        action implementedBy : AuthorDiagram;
    }

    action def 'sysml.diagram.pasteNodes' {
        doc /* Paste Nodes: paste the copied nodes into the active diagram as references to the same elements. Layout edit of the diagram only; kept unsaved until the diagram is saved. Menus: command palette only when sysml.diagramActive. The handler is a closure in `registerDiagramCommands` (src/diagram/commands.ts); it calls `nodeCommand` of DiagramEditorProvider (src/diagram/diagram-editor.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.diagram.pasteNodes"; title = "Paste Nodes"; }
        out document : DiagramDocument;
        action implementedBy : AuthorDiagram;
    }

    action def 'sysml.diagram.alignLeft' {
        doc /* Align Left: align the left edges of the selected nodes. Layout edit of the diagram only; kept unsaved until the diagram is saved. Menus: command palette only when sysml.diagramActive. The handler is a closure in `registerDiagramCommands` (src/diagram/commands.ts); it calls `runCommand` of DiagramEditorProvider (src/diagram/diagram-editor.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.diagram.alignLeft"; title = "Align Left"; }
        in nodes : String [0..*];
        out document : DiagramDocument;
        action implementedBy : HandleDiagramGesture;
    }

    action def 'sysml.diagram.alignRight' {
        doc /* Align Right: align the right edges of the selected nodes. Layout edit of the diagram only; kept unsaved until the diagram is saved. Menus: command palette only when sysml.diagramActive. The handler is a closure in `registerDiagramCommands` (src/diagram/commands.ts); it calls `runCommand` of DiagramEditorProvider (src/diagram/diagram-editor.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.diagram.alignRight"; title = "Align Right"; }
        in nodes : String [0..*];
        out document : DiagramDocument;
        action implementedBy : HandleDiagramGesture;
    }

    action def 'sysml.diagram.alignTop' {
        doc /* Align Top: align the top edges of the selected nodes. Layout edit of the diagram only; kept unsaved until the diagram is saved. Menus: command palette only when sysml.diagramActive. The handler is a closure in `registerDiagramCommands` (src/diagram/commands.ts); it calls `runCommand` of DiagramEditorProvider (src/diagram/diagram-editor.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.diagram.alignTop"; title = "Align Top"; }
        in nodes : String [0..*];
        out document : DiagramDocument;
        action implementedBy : HandleDiagramGesture;
    }

    action def 'sysml.diagram.alignBottom' {
        doc /* Align Bottom: align the bottom edges of the selected nodes. Layout edit of the diagram only; kept unsaved until the diagram is saved. Menus: command palette only when sysml.diagramActive. The handler is a closure in `registerDiagramCommands` (src/diagram/commands.ts); it calls `runCommand` of DiagramEditorProvider (src/diagram/diagram-editor.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.diagram.alignBottom"; title = "Align Bottom"; }
        in nodes : String [0..*];
        out document : DiagramDocument;
        action implementedBy : HandleDiagramGesture;
    }

    action def 'sysml.diagram.alignCenter' {
        doc /* Align Center: align the horizontal centres of the selected nodes. Layout edit of the diagram only; kept unsaved until the diagram is saved. Menus: command palette only when sysml.diagramActive. The handler is a closure in `registerDiagramCommands` (src/diagram/commands.ts); it calls `runCommand` of DiagramEditorProvider (src/diagram/diagram-editor.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.diagram.alignCenter"; title = "Align Center"; }
        in nodes : String [0..*];
        out document : DiagramDocument;
        action implementedBy : HandleDiagramGesture;
    }

    action def 'sysml.diagram.alignMiddle' {
        doc /* Align Middle: align the vertical centres of the selected nodes. Layout edit of the diagram only; kept unsaved until the diagram is saved. Menus: command palette only when sysml.diagramActive. The handler is a closure in `registerDiagramCommands` (src/diagram/commands.ts); it calls `runCommand` of DiagramEditorProvider (src/diagram/diagram-editor.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.diagram.alignMiddle"; title = "Align Middle"; }
        in nodes : String [0..*];
        out document : DiagramDocument;
        action implementedBy : HandleDiagramGesture;
    }

    action def 'sysml.diagram.distributeHorizontally' {
        doc /* Distribute Horizontally: space the selected nodes evenly from left to right. Layout edit of the diagram only; kept unsaved until the diagram is saved. Menus: command palette only when sysml.diagramActive. The handler is a closure in `registerDiagramCommands` (src/diagram/commands.ts); it calls `runCommand` of DiagramEditorProvider (src/diagram/diagram-editor.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.diagram.distributeHorizontally"; title = "Distribute Horizontally"; }
        in nodes : String [0..*];
        out document : DiagramDocument;
        action implementedBy : HandleDiagramGesture;
    }

    action def 'sysml.diagram.distributeVertically' {
        doc /* Distribute Vertically: space the selected nodes evenly from top to bottom. Layout edit of the diagram only; kept unsaved until the diagram is saved. Menus: command palette only when sysml.diagramActive. The handler is a closure in `registerDiagramCommands` (src/diagram/commands.ts); it calls `runCommand` of DiagramEditorProvider (src/diagram/diagram-editor.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.diagram.distributeVertically"; title = "Distribute Vertically"; }
        in nodes : String [0..*];
        out document : DiagramDocument;
        action implementedBy : HandleDiagramGesture;
    }

    action def 'sysml.diagram.arrangeRow' {
        doc /* Arrange in Row: line the selected nodes up in one row. Layout edit of the diagram only; kept unsaved until the diagram is saved. Menus: command palette only when sysml.diagramActive. The handler is a closure in `registerDiagramCommands` (src/diagram/commands.ts); it calls `runCommand` of DiagramEditorProvider (src/diagram/diagram-editor.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.diagram.arrangeRow"; title = "Arrange in Row"; }
        in nodes : String [0..*];
        out document : DiagramDocument;
        action implementedBy : HandleDiagramGesture;
    }

    action def 'sysml.diagram.arrangeColumn' {
        doc /* Arrange in Column: stack the selected nodes in one column. Layout edit of the diagram only; kept unsaved until the diagram is saved. Menus: command palette only when sysml.diagramActive. The handler is a closure in `registerDiagramCommands` (src/diagram/commands.ts); it calls `runCommand` of DiagramEditorProvider (src/diagram/diagram-editor.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.diagram.arrangeColumn"; title = "Arrange in Column"; }
        in nodes : String [0..*];
        out document : DiagramDocument;
        action implementedBy : HandleDiagramGesture;
    }

    action def 'sysml.diagram.arrangeGrid' {
        doc /* Arrange in Grid: arrange the selected nodes in a grid. Layout edit of the diagram only; kept unsaved until the diagram is saved. Menus: command palette only when sysml.diagramActive. The handler is a closure in `registerDiagramCommands` (src/diagram/commands.ts); it calls `runCommand` of DiagramEditorProvider (src/diagram/diagram-editor.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.diagram.arrangeGrid"; title = "Arrange in Grid"; }
        in nodes : String [0..*];
        out document : DiagramDocument;
        action implementedBy : HandleDiagramGesture;
    }

    action def 'sysml.diagram.sameWidth' {
        doc /* Same Width: give the selected nodes the width of the first one. Layout edit of the diagram only; kept unsaved until the diagram is saved. Menus: command palette only when sysml.diagramActive. The handler is a closure in `registerDiagramCommands` (src/diagram/commands.ts); it calls `runCommand` of DiagramEditorProvider (src/diagram/diagram-editor.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.diagram.sameWidth"; title = "Same Width"; }
        in nodes : String [0..*];
        out document : DiagramDocument;
        action implementedBy : HandleDiagramGesture;
    }

    action def 'sysml.diagram.sameHeight' {
        doc /* Same Height: give the selected nodes the height of the first one. Layout edit of the diagram only; kept unsaved until the diagram is saved. Menus: command palette only when sysml.diagramActive. The handler is a closure in `registerDiagramCommands` (src/diagram/commands.ts); it calls `runCommand` of DiagramEditorProvider (src/diagram/diagram-editor.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.diagram.sameHeight"; title = "Same Height"; }
        in nodes : String [0..*];
        out document : DiagramDocument;
        action implementedBy : HandleDiagramGesture;
    }

    action def 'sysml.diagram.sameSize' {
        doc /* Same Size: give the selected nodes the size of the first one. Layout edit of the diagram only; kept unsaved until the diagram is saved. Menus: command palette only when sysml.diagramActive. The handler is a closure in `registerDiagramCommands` (src/diagram/commands.ts); it calls `runCommand` of DiagramEditorProvider (src/diagram/diagram-editor.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.diagram.sameSize"; title = "Same Size"; }
        in nodes : String [0..*];
        out document : DiagramDocument;
        action implementedBy : HandleDiagramGesture;
    }

    action def 'sysml.diagram.saveAspect' {
        doc /* Save Aspect: ask for a name and store the nodes drawn now as a named aspect of the diagram (a name that exists is replaced). Menus: command palette only when sysml.diagramActive. The handler is a closure in `registerDiagramCommands` (src/diagram/commands.ts); it calls `aspectCommand` of DiagramEditorProvider (src/diagram/diagram-editor.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.diagram.saveAspect"; title = "Save Aspect…"; }
        in name : String;
        out document : DiagramDocument;
        action implementedBy : AuthorDiagram;
    }

    action def 'sysml.diagram.applyAspect' {
        doc /* Apply Aspect: pick a saved aspect and show only its nodes. Menus: command palette only when sysml.diagramActive. The handler is a closure in `registerDiagramCommands` (src/diagram/commands.ts); it calls `aspectCommand` of DiagramEditorProvider (src/diagram/diagram-editor.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.diagram.applyAspect"; title = "Apply Aspect…"; }
        in name : String;
        out document : DiagramDocument;
        action implementedBy : AuthorDiagram;
    }

    action def 'sysml.diagram.clearAspect' {
        doc /* Clear Aspect: remove the applied aspect and show all nodes again. Menus: command palette only when sysml.diagramActive. The handler is a closure in `registerDiagramCommands` (src/diagram/commands.ts); it calls `aspectCommand` of DiagramEditorProvider (src/diagram/diagram-editor.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.diagram.clearAspect"; title = "Clear Aspect"; }
        out document : DiagramDocument;
        action implementedBy : AuthorDiagram;
    }

    action def 'sysml.diagram.deleteAspect' {
        doc /* Delete Aspect: pick a saved aspect and delete it from the diagram. Menus: command palette only when sysml.diagramActive. The handler is a closure in `registerDiagramCommands` (src/diagram/commands.ts); it calls `aspectCommand` of DiagramEditorProvider (src/diagram/diagram-editor.ts), which the physical model does not list as an entry point. */
        @VsCodeCommand { commandId = "sysml.diagram.deleteAspect"; title = "Delete Aspect…"; }
        in name : String;
        out document : DiagramDocument;
        action implementedBy : AuthorDiagram;
    }

    action def 'sysml.openRequirementsEditor' {
        doc /* Open the requirements editor on a package or a .sysml file: a tree element, an Explorer file or a picked package. Opens the Document view, the verification matrix and the table in one webview panel (view type sysml.requirements). Menus: view/item/context group requirements@1; explorer/context group navigation@9. The handler is a closure in `registerRequirementsCommands` (src/requirements/commands.ts); it picks the scope and calls `open` of RequirementsEditor (src/requirements/editor.ts). */
        @VsCodeCommand { commandId = "sysml.openRequirementsEditor"; title = "Open Requirements Editor"; }
        in scope : String;
        out panelState : ModelSnapshot;
        action implementedBy : EditRequirements;
    }

    action def 'sysml.openConfigurationsTable' {
        doc /* Open Configurations Table: open the requirements panel on the table of feature paths and variants of the selected part, item or other usage or definition. Variants are chosen in the table. Menus: view/item/context group requirements@2. The handler is a closure in `registerRequirementsCommands` (src/requirements/commands.ts); it resolves the selected element and calls `open` of RequirementsEditor (src/requirements/editor.ts) with the configurations view. */
        @VsCodeCommand { commandId = "sysml.openConfigurationsTable"; title = "Open Configurations Table"; }
        in element : String;
        out panelState : ModelSnapshot;
        action implementedBy : BuildVerificationMatrix;
    }

    action def 'sysml.copyDocumentAnnotations' {
        doc /* Copy Document Annotations Library to Workspace: copy the bundled DocumentAnnotations.sysml (the @DocumentRoot and @Appendix metadata) into a workspace folder; never overwrites an existing file. The handler is a closure in `registerRequirementsCommands` (src/requirements/commands.ts); it asks for a folder and copies the DocumentAnnotations library into it inline. */
        @VsCodeCommand { commandId = "sysml.copyDocumentAnnotations"; title = "Copy Document Annotations Library to Workspace"; }
        in folder : String;
        out file : SysmlText;
        action implementedBy : CopyDocumentAnnotations;
    }

    action def 'sysml.dodaf.generate' {
        doc /* Generate DoDAF Document: pick the architecture root package and an output folder, then run the DoDAF generator, which writes the 17 core views of DoDAF 2.02. Offers to add the DoDAF library when it is missing. The handler is a closure in `registerDodafCommands` (src/dodaf/commands.ts) that calls `runGenerateCommand` (src/dodaf/command-flow.ts), where the command is traced. */
        @VsCodeCommand { commandId = "sysml.dodaf.generate"; title = "Generate DoDAF Document"; }
        in root : String;
        in folder : String;
        out document : DoDAFDocument;
        action implementedBy : GenerateDoDAF;
    }

    action def 'sysml.dodaf.addLibrary' {
        doc /* Add DoDAF Library: copy the bundled DoDAF library file into the workspace root; keeps an existing file. The handler is a closure in `registerDodafCommands` (src/dodaf/commands.ts) that picks the folder and calls `addLibrary` (src/dodaf/library.ts), where the command is traced. */
        @VsCodeCommand { commandId = "sysml.dodaf.addLibrary"; title = "Add DoDAF Library"; }
        out file : SysmlText;
        action implementedBy : CopyBundledLibrary;
    }

    action def 'sysml.nasaSe.addLibrary' {
        doc /* Add NASA SE Library: copy the bundled NASA systems engineering library (NasaRequirement, for the Table D-1 columns of the verification matrix) into the workspace root; keeps an existing file. The handler is a closure in `registerDodafCommands` (src/dodaf/commands.ts) that picks the folder and calls `addLibrary` (src/dodaf/library.ts), where the command is traced. */
        @VsCodeCommand { commandId = "sysml.nasaSe.addLibrary"; title = "Add NASA SE Library"; }
        out file : SysmlText;
        action implementedBy : CopyBundledLibrary;
    }

    action def 'sysml.initProject' {
        doc /* Initialise Project: ask for a folder, project name and scope (every file, or inferred globs), run the bundled sysml init and open the new sysml.toml. Needs sysml.core set to rust or compare. The handler is a closure in `registerProjectCommands` (src/client/project-commands.ts); it asks for the folder, name and scope and runs `sysml init` through the language server client. */
        @VsCodeCommand { commandId = "sysml.initProject"; title = "Initialise Project…"; }
        in folder : String;
        in name : String;
        in inferScope : Boolean;
        out manifest : ProjectManifest;
        action implementedBy : InitProject;
    }

    action def 'sysml.libraries.addFolder' {
        doc /* Add Library Folder: record a folder inside the workspace as a read-only user library in the setting sysml.libraries.folders (workspace scope). Menus: view/item/context group library@1; command palette only when workspaceFolderCount > 0. The handler is a closure in `registerLibraryCommands` (src/tree/library-commands.ts); it records the folder in the sysml.libraries.folders setting inline. */
        @VsCodeCommand { commandId = "sysml.libraries.addFolder"; title = "Add Library Folder…"; }
        in folder : String;
        out setting : String;
        action implementedBy : AddLibraryFolder;
    }

    /* ---- Settings (package.json contributes.configuration) ---- */

    part def SysMLSettings {
        doc /* The 24 settings of the SysML configuration section, read by the extension host (core selection, server path, exclusions, diagram, tree and agent settings). */
        attribute 'sysml.core' : String = "rust" {
            doc /* Which implementation answers language features. The default rust starts the Rust language server; typescript is the opt-in rollback. Changing it asks to reload the window. Allowed values: typescript, rust, compare. */
            @Setting { key = "sysml.core"; valueType = "enum"; defaultValue = "rust"; }
        }
        attribute 'sysml.server.path' : String = "" {
            doc /* Path to the sysml binary used when sysml.core is rust or compare. Empty uses the binary bundled with the platform build of this extension (bin/), or in a development host the cargo target folder. */
            @Setting { key = "sysml.server.path"; valueType = "string"; defaultValue = ""; }
        }
        attribute 'sysml.exclude' : String = "[\"**/node_modules/**\"]" {
            doc /* Glob patterns (relative to the workspace folder) of .sysml files that are not indexed. Hidden folders (any path segment starting with a dot, such as .git or .claude) are always skipped. Applied together with files.exclude and search.exclude, and together with the [scope] of a sysml.toml project manifest (a file must pass both). Changing it restarts the language server. */
            @Setting { key = "sysml.exclude"; valueType = "array"; defaultValue = "[\"**/node_modules/**\"]"; }
        }
        attribute 'sysml.libraryPaths' : String = "[]" {
            doc /* Folders that hold SysML library projects (each subfolder with a sysml.toml) that a project can list in [dependencies] by name and version. Relative paths are taken from the first workspace folder. Changing it restarts the language server. */
            @Setting { key = "sysml.libraryPaths"; valueType = "array"; defaultValue = "[]"; }
        }
        attribute 'sysml.project.ignoreManifest' : Boolean = false {
            doc /* Ignore sysml.toml project manifests: every .sysml file in the workspace folders is indexed, as in a folder without a manifest. Changing it restarts the language server. */
            @Setting { key = "sysml.project.ignoreManifest"; valueType = "boolean"; defaultValue = "false"; }
        }
        attribute 'sysml.diagram.imageTheme' : String = "light" {
            doc /* Theme of images saved or copied from a diagram: a fixed light theme, or the editor's current theme. Allowed values: light, editor. */
            @Setting { key = "sysml.diagram.imageTheme"; valueType = "enum"; defaultValue = "light"; }
        }
        attribute 'sysml.diagram.maxElements' : Real = 20 {
            doc /* A diagram that shows more elements than this gets a warning in the Problems panel and in sysml_validate. */
            @Setting { key = "sysml.diagram.maxElements"; valueType = "number"; defaultValue = "20"; }
        }
        attribute 'sysml.diagram.lint.crossings' : String = "warning" {
            doc /* Severity of the Problems entry for lines that cross in a diagram (one entry per diagram, measured while the diagram is open). Allowed values: off, info, warning. */
            @Setting { key = "sysml.diagram.lint.crossings"; valueType = "enum"; defaultValue = "warning"; }
        }
        attribute 'sysml.diagram.lint.crossingsMin' : Real = 1 {
            doc /* The least number of line crossings in a diagram that raises the crossings entry. */
            @Setting { key = "sysml.diagram.lint.crossingsMin"; valueType = "number"; defaultValue = "1"; }
        }
        attribute 'sysml.tree.sort' : String = "source" {
            doc /* Order of the members in the model tree. The tree refreshes at once. Allowed values: source, alphabetical. */
            @Setting { key = "sysml.tree.sort"; valueType = "enum"; defaultValue = "source"; }
        }
        attribute 'sysml.tree.qualifiedNames' : Boolean = false {
            doc /* Show qualified names (A::B::c) as the labels in the model tree. */
            @Setting { key = "sysml.tree.qualifiedNames"; valueType = "boolean"; defaultValue = "false"; }
        }
        attribute 'sysml.tree.relations' : Boolean = false {
            doc /* Add a Relations branch to each element that declares relationships (types, specializations, subsettings, redefinitions, references, connection ends). */
            @Setting { key = "sysml.tree.relations"; valueType = "boolean"; defaultValue = "false"; }
        }
        attribute 'sysml.tree.structure' : Boolean = false {
            doc /* Add structure branches to each element in the model tree: specializations and usages of a definition, the type chain and inherited features of a usage, and the elements that reference it or that it references. Selecting an entry opens its source. The branches refresh when files change. */
            @Setting { key = "sysml.tree.structure"; valueType = "boolean"; defaultValue = "false"; }
        }
        attribute 'sysml.tree.selectInDiagrams' : Boolean = true {
            doc /* Selecting an element in the model tree also selects its node in every open diagram that shows it. Selection only: no diagram is changed or saved. */
            @Setting { key = "sysml.tree.selectInDiagrams"; valueType = "boolean"; defaultValue = "true"; }
        }
        attribute 'sysml.tree.showMemberships' : Boolean = false {
            doc /* Show import and expose statements (memberships) as items in the model tree. */
            @Setting { key = "sysml.tree.showMemberships"; valueType = "boolean"; defaultValue = "false"; }
        }
        attribute 'sysml.tree.showStandardLibraries' : Boolean = false {
            doc /* List the standard library under a read-only Libraries category in the model tree. */
            @Setting { key = "sysml.tree.showStandardLibraries"; valueType = "boolean"; defaultValue = "false"; }
        }
        attribute 'sysml.tree.showUserLibraries' : Boolean = true {
            doc /* List the folders of sysml.libraries.folders under the Libraries category. When off, they are hidden from the tree. */
            @Setting { key = "sysml.tree.showUserLibraries"; valueType = "boolean"; defaultValue = "true"; }
        }
        attribute 'sysml.tree.showRootNamespaces' : Boolean = true {
            doc /* Show anonymous root namespaces of a file in the model tree. */
            @Setting { key = "sysml.tree.showRootNamespaces"; valueType = "boolean"; defaultValue = "true"; }
        }
        attribute 'sysml.libraries.folders' : String = "[]" {
            doc /* User library folders: a workspace folder name, or <workspace folder>/<sub folder>. Their files are listed under Libraries and are read-only for editor commands and agent tools; the files stay writable on disk. */
            @Setting { key = "sysml.libraries.folders"; valueType = "array"; defaultValue = "[]"; }
        }
        attribute 'sysml.tree.followCursor' : Boolean = true {
            doc /* Reveal and select the tree node for the declaration under the text cursor. */
            @Setting { key = "sysml.tree.followCursor"; valueType = "boolean"; defaultValue = "true"; }
        }
        attribute 'sysml.agent.channels' : String = "both" {
            doc /* How AI agents reach the SysML tools. Changes apply without reloading. Allowed values: both, mcp, lmTools. */
            @Setting { key = "sysml.agent.channels"; valueType = "enum"; defaultValue = "both"; }
        }
        attribute 'sysml.agent.tutor' : Boolean = false {
            doc /* Let an AI agent teach you the editor: it can point at things in diagrams and the requirements editor with a spotlight and a callout, and watch what you do (`sysml_ui_highlight`, `sysml_ui_wait_for_user`, `sysml_ui_state`, `sysml_ui_screenshot`). It cannot act for you. User-level only. Never available in an untrusted workspace. Every call is logged to the `SysML Agent UI` output channel. */
            @Setting { key = "sysml.agent.tutor"; valueType = "boolean"; defaultValue = "false"; }
        }
        attribute 'sysml.agent.uiControl' : Boolean = false {
            doc /* Let AI agents drive and observe the editor window through the `sysml_ui_*` tools (run allowlisted commands, answer prompts, act in diagrams). User-level only: a workspace cannot turn it on. Never available in an untrusted workspace. Every action is logged to the `SysML Agent UI` output channel. */
            @Setting { key = "sysml.agent.uiControl"; valueType = "boolean"; defaultValue = "false"; }
        }
        attribute 'sysml.tree.expressionInternals' : Boolean = false {
            doc /* Add the names an expression mentions (attribute value, constraint, guard) to the Relations branch of its element. Hidden by default; the expression text is always shown beside the element. */
            @Setting { key = "sysml.tree.expressionInternals"; valueType = "boolean"; defaultValue = "false"; }
        }
    }

    /* ---- Views, custom editors, menus, keybindings, walkthroughs, language model tools, MCP provider ---- */

    item def SysmlViewContainer {
        doc /* The SysML icon in the Activity Bar; holds the Search, Model and Properties views. */
        @Contribution { kind = ContributionKind::viewContainer; id = "sysml"; }
        attribute location : String = "activitybar";
        attribute icon : String = "media/sysml.svg";
    }
    item def SearchWebviewView {
        doc /* The search box above the model tree: a webview view with one input; typing filters the Model view (filter syntax such as under:Package). Served by SearchView over postMessage. */
        @Contribution { kind = ContributionKind::sidebarView; id = "sysmlSearch"; }
        attribute title : String = "Search";
        attribute viewType : String = "webview";
        attribute container : String = "sysml";
    }
    item def ModelView {
        doc /* The SysML Model tree view: files, packages and elements, with the view title buttons (new file, new folder, refresh, change view, search steps). Provided by ModelTree. Shows a welcome message with an Open Folder link when no folder is open. */
        @Contribution { kind = ContributionKind::sidebarView; id = "sysmlModel"; }
        attribute title : String = "SysML Model";
        attribute viewType : String = "tree";
        attribute container : String = "sysml";
    }
    item def PropertiesWebviewView {
        doc /* The Properties view: a webview that shows and edits the selected element (name, type, multiplicity, visibility, documentation, relationships, inherited features). Served by PropertiesView over postMessage. */
        @Contribution { kind = ContributionKind::sidebarView; id = "sysmlProperties"; }
        attribute title : String = "Properties";
        attribute viewType : String = "webview";
        attribute container : String = "sysml";
    }
    item def DiagramCustomEditor {
        doc /* The diagram editor: a custom editor for .sysmld files (default priority), a webview that lays out and draws the diagram. Opened by double-click, New Diagram and Show in Diagram. Provided by DiagramHost; activation event onCustomEditor:sysml.diagram. */
        @Contribution { kind = ContributionKind::customEditor; id = "sysml.diagram"; }
        attribute selector : String = "*.sysmld";
        attribute displayName : String = "SysML Diagram";
    }
    item def RequirementsWebviewPanel {
        doc /* The requirements editor: a webview panel of view type sysml.requirements, opened by sysml.openRequirementsEditor and sysml.openConfigurationsTable (not a package.json custom editor; activation event onWebviewPanel:sysml.requirements). Provided by RequirementsHost. */
        @Contribution { kind = ContributionKind::customEditor; id = "sysml.requirements"; }
        attribute tabs : String = "document, matrix, table, configurations";
    }
    item def EditorTitleNavigationGroup {
        doc /* Title bar of an editor, group navigation: sysml.diagram.back, sysml.diagram.forward. Registered under the menu location editor/title. */
        @Contribution { kind = ContributionKind::menuGroup; id = "editor/title:navigation"; }
        attribute commands : String = "sysml.diagram.back, sysml.diagram.forward";
        attribute whenClause : String = "activeCustomEditorId == sysml.diagram";
    }
    item def TreeItemContextNavigationGroup {
        doc /* Context menu of an item of the Model view, group navigation: sysml.goToDefinition. Registered under the menu location view/item/context. */
        @Contribution { kind = ContributionKind::menuGroup; id = "view/item/context:navigation"; }
        attribute commands : String = "sysml.goToDefinition";
        attribute whenClause : String = "view == sysmlModel && viewItem =~ /^sysmlElement/";
    }
    item def TreeItemContextDiagramGroup {
        doc /* Context menu of an item of the Model view, group diagram: sysml.newDiagram, sysml.newDiagram, sysml.showInDiagram, sysml.shownIn, sysml.addToActiveDiagram. Registered under the menu location view/item/context. */
        @Contribution { kind = ContributionKind::menuGroup; id = "view/item/context:diagram"; }
        attribute commands : String = "sysml.newDiagram, sysml.newDiagram, sysml.showInDiagram, sysml.shownIn, sysml.addToActiveDiagram";
        attribute whenClause : String = "view == sysmlModel && viewItem =~ /^sysml(Library)?File$/ | view == sysmlModel && viewItem =~ /^sysmlElement/ | view == sysmlModel && viewItem =~ /^sysmlElement/ && sysml.diagramActive";
    }
    item def TreeItemContextSearchGroup {
        doc /* Context menu of an item of the Model view, group search: sysml.searchUnder. Registered under the menu location view/item/context. */
        @Contribution { kind = ContributionKind::menuGroup; id = "view/item/context:search"; }
        attribute commands : String = "sysml.searchUnder";
        attribute whenClause : String = "view == sysmlModel && viewItem =~ /^sysmlElement/";
    }
    item def TreeItemContextEditGroup {
        doc /* Context menu of an item of the Model view, group edit: sysml.tree.addChild, sysml.tree.rename, sysml.tree.convert, sysml.tree.redefine, sysml.tree.replaceReference, sysml.tree.setType, sysml.tree.reverse, sysml.tree.createRelationship, sysml.tree.duplicate, sysml.tree.exportPackage, sysml.tree.importPackage, sysml.tree.newFromTemplate, sysml.tree.delete, sysml.tree.deleteFile, sysml.tree.newFile, sysml.tree.newFolder, sysml.tree.editExpression. Registered under the menu location view/item/context. */
        @Contribution { kind = ContributionKind::menuGroup; id = "view/item/context:edit"; }
        attribute commands : String = "sysml.tree.addChild, sysml.tree.rename, sysml.tree.convert, sysml.tree.redefine, sysml.tree.replaceReference, sysml.tree.setType, sysml.tree.reverse, sysml.tree.createRelationship, sysml.tree.duplicate, sysml.tree.exportPackage, sysml.tree.importPackage, sysml.tree.newFromTemplate, sysml.tree.delete, sysml.tree.deleteFile, sysml.tree.newFile, sysml.tree.newFolder, sysml.tree.editExpression";
        attribute whenClause : String = "view == sysmlModel && viewItem == sysmlElementRedefinable | view == sysmlModel && viewItem == sysmlFile | view == sysmlModel && viewItem =~ /^sysmlElement(Redefinable)?$/ | view == sysmlModel && viewItem =~ /^sysmlFolder/ && sysml.treeFilter != diagrams";
    }
    item def TreeItemContextLibraryGroup {
        doc /* Context menu of an item of the Model view, group library: sysml.libraries.addFolder. Registered under the menu location view/item/context. */
        @Contribution { kind = ContributionKind::menuGroup; id = "view/item/context:library"; }
        attribute commands : String = "sysml.libraries.addFolder";
        attribute whenClause : String = "view == sysmlModel && viewItem == sysmlFolder";
    }
    item def TreeItemContextRequirementsGroup {
        doc /* Context menu of an item of the Model view, group requirements: sysml.openRequirementsEditor, sysml.openConfigurationsTable. Registered under the menu location view/item/context. */
        @Contribution { kind = ContributionKind::menuGroup; id = "view/item/context:requirements"; }
        attribute commands : String = "sysml.openRequirementsEditor, sysml.openConfigurationsTable";
        attribute whenClause : String = "view == sysmlModel && viewItem =~ /^sysmlElement/";
    }
    item def CommandPaletteMenu {
        doc /* What the command palette offers. Commands that need a tree element or a diagram are hidden or limited with when clauses; every other command is always listed under the SysML category. */
        @Contribution { kind = ContributionKind::menuGroup; id = "commandPalette"; }
        attribute hiddenCommands : String = "sysml.tree.openRelated, sysml.goToDefinition, sysml.showInDiagram, sysml.shownIn, sysml.searchUnder, sysml.addToActiveDiagram, sysml.tree.addChild, sysml.tree.rename, sysml.tree.convert, sysml.tree.redefine, sysml.tree.replaceReference, sysml.tree.setType, sysml.tree.reverse, sysml.tree.createRelationship, sysml.tree.duplicate, sysml.tree.delete, sysml.tree.deleteFile, sysml.tree.editExpression";
        attribute onlyWithActiveDiagram : String = "sysml.diagram.autoLayout, sysml.diagram.showHideParts, sysml.diagram.displayRelated, sysml.diagram.styleNodes, sysml.diagram.setFrame, sysml.diagram.setBanner, sysml.diagram.hideNodes, sysml.diagram.fadeNodes, sysml.diagram.unfadeNodes, sysml.diagram.pinNodes, sysml.diagram.unpinNodes, sysml.diagram.showHiddenNodes, sysml.diagram.hideContent, sysml.diagram.showValuedContent, sysml.diagram.resetContent, sysml.diagram.filterNodes, sysml.diagram.exposePackage, sysml.diagram.displayPaths, sysml.diagram.toggleIcons, sysml.diagram.toggleInherited, sysml.diagram.selectSameKind, sysml.diagram.selectSameOwner, sysml.diagram.copyNodes, sysml.diagram.pasteNodes, sysml.diagram.duplicate, sysml.diagram.deleteImpact, sysml.diagram.deleteFromModel, sysml.diagram.alignLeft, sysml.diagram.alignRight, sysml.diagram.alignTop, sysml.diagram.alignBottom, sysml.diagram.alignCenter, sysml.diagram.alignMiddle, sysml.diagram.distributeHorizontally, sysml.diagram.distributeVertically, sysml.diagram.arrangeRow, sysml.diagram.arrangeColumn, sysml.diagram.arrangeGrid, sysml.diagram.sameWidth, sysml.diagram.sameHeight, sysml.diagram.sameSize, sysml.diagram.toggleSnap, sysml.diagram.toggleHelperLines, sysml.diagram.toggleLegend, sysml.diagram.saveImage, sysml.diagram.back, sysml.diagram.forward, sysml.diagram.copyImage, sysml.diagram.saveAspect, sysml.diagram.applyAspect, sysml.diagram.clearAspect, sysml.diagram.deleteAspect";
        attribute only_addFolder : String = "sysml.libraries.addFolder when workspaceFolderCount > 0";
        attribute only_newFile : String = "sysml.tree.newFile when sysml.treeFilter != diagrams";
        attribute only_newFolder : String = "sysml.tree.newFolder when sysml.treeFilter != diagrams";
    }
    item def ExplorerContextNavigationGroup {
        doc /* Context menu of a file in the Explorer, group navigation: sysml.newDiagram, sysml.openRequirementsEditor. Registered under the menu location explorer/context. */
        @Contribution { kind = ContributionKind::menuGroup; id = "explorer/context:navigation"; }
        attribute commands : String = "sysml.newDiagram, sysml.openRequirementsEditor";
        attribute whenClause : String = "resourceExtname == .sysml";
    }
    item def ViewTitle1EditGroup {
        doc /* Title bar of the Model view, group 1_edit: sysml.findReplace. Registered under the menu location view/title. */
        @Contribution { kind = ContributionKind::menuGroup; id = "view/title:1_edit"; }
        attribute commands : String = "sysml.findReplace";
        attribute whenClause : String = "view == sysmlModel && sysml.treeFilter != diagrams";
    }
    item def ViewTitleNavigationGroup {
        doc /* Title bar of the Model view, group navigation: sysml.tree.newFile, sysml.tree.newFolder, sysml.tree.refresh, sysml.tree.changeView, sysml.search.previous, sysml.search.next, sysml.tree.clearSearch. Registered under the menu location view/title. */
        @Contribution { kind = ContributionKind::menuGroup; id = "view/title:navigation"; }
        attribute commands : String = "sysml.tree.newFile, sysml.tree.newFolder, sysml.tree.refresh, sysml.tree.changeView, sysml.search.previous, sysml.search.next, sysml.tree.clearSearch";
        attribute whenClause : String = "view == sysmlModel | view == sysmlModel && sysml.searchActive | view == sysmlModel && sysml.treeFilter != diagrams";
    }
    item def KeybindingTreeRename {
        doc /* Keybinding f2 runs sysml.tree.rename when focusedView == sysmlModel. */
        @Contribution { kind = ContributionKind::keybinding; id = "sysml.tree.rename"; }
        attribute key : String = "f2";
        attribute whenClause : String = "focusedView == sysmlModel";
    }
    item def KeybindingTreeDuplicate {
        doc /* Keybinding ctrl+d (mac cmd+d) runs sysml.tree.duplicate when focusedView == sysmlModel. */
        @Contribution { kind = ContributionKind::keybinding; id = "sysml.tree.duplicate"; }
        attribute key : String = "ctrl+d";
        attribute whenClause : String = "focusedView == sysmlModel";
    }
    item def KeybindingDiagramDeleteImpact {
        doc /* Keybinding alt+delete runs sysml.diagram.deleteImpact when sysml.diagramActive && activeCustomEditorId == sysml.diagram. */
        @Contribution { kind = ContributionKind::keybinding; id = "sysml.diagram.deleteImpact"; }
        attribute key : String = "alt+delete";
        attribute whenClause : String = "sysml.diagramActive && activeCustomEditorId == sysml.diagram";
    }
    item def WalkthroughFirstSteps {
        doc /* Walkthrough SysML: First Steps: Find your way around the model tree, create a file and open the requirements editor. Steps: Browse the model tree; Create a file; Open the requirements editor. */
        @Contribution { kind = ContributionKind::walkthrough; id = "sysml.firstSteps"; }
        attribute title : String = "SysML: First Steps";
        attribute step_tree : String = "Browse the model tree (completes on onCommand:sysml.tree.refresh; media media/walkthroughs/model-tree.md)";
        attribute step_newFile : String = "Create a file (completes on onCommand:sysml.tree.newFile; media media/walkthroughs/new-file.md)";
        attribute step_requirements : String = "Open the requirements editor (completes on onCommand:sysml.openRequirementsEditor; media media/walkthroughs/requirements.md)";
    }
    item def WalkthroughDiagramBasics {
        doc /* Walkthrough SysML: Diagram Basics: Create a diagram, place and connect elements, and save it. Steps: Create a diagram; Place an element; Connect elements; Save the diagram. */
        @Contribution { kind = ContributionKind::walkthrough; id = "sysml.diagramBasics"; }
        attribute title : String = "SysML: Diagram Basics";
        attribute step_newDiagram : String = "Create a diagram (completes on onCommand:sysml.newDiagram; media media/walkthroughs/new-diagram.md)";
        attribute step_place : String = "Place an element (completes on none; media media/walkthroughs/palette.md)";
        attribute step_connect : String = "Connect elements (completes on none; media media/walkthroughs/connect.md)";
        attribute step_save : String = "Save the diagram (completes on onCommand:workbench.action.files.save; media media/walkthroughs/save-diagram.md)";
    }
    item def LmToolListFiles {
        doc /* Language model tool contribution for the MCP tool sysml_list_files; offered when sysml.agent.channels is both or lmTools. */
        @Contribution { kind = ContributionKind::languageModelTool; id = "sysml_list_files"; }
        dependency from LmToolListFiles to SysMLEditorMcp::sysml_list_files;
        attribute displayName : String = "SysML: List Files";
        attribute toolReferenceName : String = "sysmlListFiles";
        attribute whenClause : String = "config.sysml.agent.channels != 'mcp'";
        attribute tags : String = "sysml, read-only";
    }
    item def LmToolGetElementTree {
        doc /* Language model tool contribution for the MCP tool sysml_get_element_tree; offered when sysml.agent.channels is both or lmTools. */
        @Contribution { kind = ContributionKind::languageModelTool; id = "sysml_get_element_tree"; }
        dependency from LmToolGetElementTree to SysMLEditorMcp::sysml_get_element_tree;
        attribute displayName : String = "SysML: Get Element Tree";
        attribute toolReferenceName : String = "sysmlGetElementTree";
        attribute whenClause : String = "config.sysml.agent.channels != 'mcp'";
        attribute tags : String = "sysml, read-only";
    }
    item def LmToolGetElement {
        doc /* Language model tool contribution for the MCP tool sysml_get_element; offered when sysml.agent.channels is both or lmTools. */
        @Contribution { kind = ContributionKind::languageModelTool; id = "sysml_get_element"; }
        dependency from LmToolGetElement to SysMLEditorMcp::sysml_get_element;
        attribute displayName : String = "SysML: Get Element";
        attribute toolReferenceName : String = "sysmlGetElement";
        attribute whenClause : String = "config.sysml.agent.channels != 'mcp'";
        attribute tags : String = "sysml, read-only";
    }
    item def LmToolValidate {
        doc /* Language model tool contribution for the MCP tool sysml_validate; offered when sysml.agent.channels is both or lmTools. */
        @Contribution { kind = ContributionKind::languageModelTool; id = "sysml_validate"; }
        dependency from LmToolValidate to SysMLEditorMcp::sysml_validate;
        attribute displayName : String = "SysML: Validate";
        attribute toolReferenceName : String = "sysmlValidate";
        attribute whenClause : String = "config.sysml.agent.channels != 'mcp'";
        attribute tags : String = "sysml, read-only";
    }
    item def LmToolGuide {
        doc /* Language model tool contribution for the MCP tool sysml_guide; offered when sysml.agent.channels is both or lmTools. */
        @Contribution { kind = ContributionKind::languageModelTool; id = "sysml_guide"; }
        dependency from LmToolGuide to SysMLEditorMcp::sysml_guide;
        attribute displayName : String = "SysML: Guide";
        attribute toolReferenceName : String = "sysmlGuide";
        attribute whenClause : String = "config.sysml.agent.channels != 'mcp'";
        attribute tags : String = "sysml, read-only";
    }
    item def LmToolListDiagrams {
        doc /* Language model tool contribution for the MCP tool sysml_list_diagrams; offered when sysml.agent.channels is both or lmTools. */
        @Contribution { kind = ContributionKind::languageModelTool; id = "sysml_list_diagrams"; }
        dependency from LmToolListDiagrams to SysMLEditorMcp::sysml_list_diagrams;
        attribute displayName : String = "SysML: List Diagrams";
        attribute toolReferenceName : String = "sysmlListDiagrams";
        attribute whenClause : String = "config.sysml.agent.channels != 'mcp'";
        attribute tags : String = "sysml, read-only";
    }
    item def LmToolReadDiagram {
        doc /* Language model tool contribution for the MCP tool sysml_read_diagram; offered when sysml.agent.channels is both or lmTools. */
        @Contribution { kind = ContributionKind::languageModelTool; id = "sysml_read_diagram"; }
        dependency from LmToolReadDiagram to SysMLEditorMcp::sysml_read_diagram;
        attribute displayName : String = "SysML: Read Diagram";
        attribute toolReferenceName : String = "sysmlReadDiagram";
        attribute whenClause : String = "config.sysml.agent.channels != 'mcp'";
        attribute tags : String = "sysml, read-only";
    }
    item def LmToolCreateDiagram {
        doc /* Language model tool contribution for the MCP tool sysml_create_diagram; offered when sysml.agent.channels is both or lmTools. */
        @Contribution { kind = ContributionKind::languageModelTool; id = "sysml_create_diagram"; }
        dependency from LmToolCreateDiagram to SysMLEditorMcp::sysml_create_diagram;
        attribute displayName : String = "SysML: Create Diagram";
        attribute toolReferenceName : String = "sysmlCreateDiagram";
        attribute whenClause : String = "config.sysml.agent.channels != 'mcp'";
        attribute tags : String = "sysml, edits-diagram";
    }
    item def LmToolAddToDiagram {
        doc /* Language model tool contribution for the MCP tool sysml_add_to_diagram; offered when sysml.agent.channels is both or lmTools. */
        @Contribution { kind = ContributionKind::languageModelTool; id = "sysml_add_to_diagram"; }
        dependency from LmToolAddToDiagram to SysMLEditorMcp::sysml_add_to_diagram;
        attribute displayName : String = "SysML: Add To Diagram";
        attribute toolReferenceName : String = "sysmlAddToDiagram";
        attribute whenClause : String = "config.sysml.agent.channels != 'mcp'";
        attribute tags : String = "sysml, edits-diagram";
    }
    item def LmToolRemoveFromDiagram {
        doc /* Language model tool contribution for the MCP tool sysml_remove_from_diagram; offered when sysml.agent.channels is both or lmTools. */
        @Contribution { kind = ContributionKind::languageModelTool; id = "sysml_remove_from_diagram"; }
        dependency from LmToolRemoveFromDiagram to SysMLEditorMcp::sysml_remove_from_diagram;
        attribute displayName : String = "SysML: Remove From Diagram";
        attribute toolReferenceName : String = "sysmlRemoveFromDiagram";
        attribute whenClause : String = "config.sysml.agent.channels != 'mcp'";
        attribute tags : String = "sysml, edits-diagram";
    }
    item def LmToolLayoutDiagram {
        doc /* Language model tool contribution for the MCP tool sysml_layout_diagram; offered when sysml.agent.channels is both or lmTools. */
        @Contribution { kind = ContributionKind::languageModelTool; id = "sysml_layout_diagram"; }
        dependency from LmToolLayoutDiagram to SysMLEditorMcp::sysml_layout_diagram;
        attribute displayName : String = "SysML: Layout Diagram";
        attribute toolReferenceName : String = "sysmlLayoutDiagram";
        attribute whenClause : String = "config.sysml.agent.channels != 'mcp'";
        attribute tags : String = "sysml, edits-diagram";
    }
    item def LmToolApplyDiagramAspect {
        doc /* Language model tool contribution for the MCP tool sysml_apply_diagram_aspect; offered when sysml.agent.channels is both or lmTools. */
        @Contribution { kind = ContributionKind::languageModelTool; id = "sysml_apply_diagram_aspect"; }
        dependency from LmToolApplyDiagramAspect to SysMLEditorMcp::sysml_apply_diagram_aspect;
        attribute displayName : String = "SysML: Apply Diagram Aspect";
        attribute toolReferenceName : String = "sysmlApplyDiagramAspect";
        attribute whenClause : String = "config.sysml.agent.channels != 'mcp'";
        attribute tags : String = "sysml, edits-diagram";
    }
    item def LmToolShowHideDiagramMembers {
        doc /* Language model tool contribution for the MCP tool sysml_show_hide_diagram_members; offered when sysml.agent.channels is both or lmTools. */
        @Contribution { kind = ContributionKind::languageModelTool; id = "sysml_show_hide_diagram_members"; }
        dependency from LmToolShowHideDiagramMembers to SysMLEditorMcp::sysml_show_hide_diagram_members;
        attribute displayName : String = "SysML: Show Hide Diagram Members";
        attribute toolReferenceName : String = "sysmlShowHideDiagramMembers";
        attribute whenClause : String = "config.sysml.agent.channels != 'mcp'";
        attribute tags : String = "sysml, edits-diagram";
    }
    item def LmToolDiagramView {
        doc /* Language model tool contribution for the MCP tool sysml_diagram_view; offered when sysml.agent.channels is both or lmTools. */
        @Contribution { kind = ContributionKind::languageModelTool; id = "sysml_diagram_view"; }
        dependency from LmToolDiagramView to SysMLEditorMcp::sysml_diagram_view;
        attribute displayName : String = "SysML: Diagram View";
        attribute toolReferenceName : String = "sysmlDiagramView";
        attribute whenClause : String = "config.sysml.agent.channels != 'mcp'";
        attribute tags : String = "sysml, edits-diagram";
    }
    item def LmToolGetEditorContext {
        doc /* Language model tool contribution for the MCP tool sysml_get_editor_context; offered when sysml.agent.channels is both or lmTools. */
        @Contribution { kind = ContributionKind::languageModelTool; id = "sysml_get_editor_context"; }
        dependency from LmToolGetEditorContext to SysMLEditorMcp::sysml_get_editor_context;
        attribute displayName : String = "SysML: Get Editor Context";
        attribute toolReferenceName : String = "sysmlGetEditorContext";
        attribute whenClause : String = "config.sysml.agent.channels != 'mcp'";
        attribute tags : String = "sysml, read-only";
    }
    item def LmToolCreateElement {
        doc /* Language model tool contribution for the MCP tool sysml_create_element; offered when sysml.agent.channels is both or lmTools. */
        @Contribution { kind = ContributionKind::languageModelTool; id = "sysml_create_element"; }
        dependency from LmToolCreateElement to SysMLEditorMcp::sysml_create_element;
        attribute displayName : String = "SysML: Create Element";
        attribute toolReferenceName : String = "sysmlCreateElement";
        attribute whenClause : String = "config.sysml.agent.channels != 'mcp'";
        attribute tags : String = "sysml, edits-model";
    }
    item def LmToolDeleteElement {
        doc /* Language model tool contribution for the MCP tool sysml_delete_element; offered when sysml.agent.channels is both or lmTools. */
        @Contribution { kind = ContributionKind::languageModelTool; id = "sysml_delete_element"; }
        dependency from LmToolDeleteElement to SysMLEditorMcp::sysml_delete_element;
        attribute displayName : String = "SysML: Delete Element";
        attribute toolReferenceName : String = "sysmlDeleteElement";
        attribute whenClause : String = "config.sysml.agent.channels != 'mcp'";
        attribute tags : String = "sysml, edits-model";
    }
    item def LmToolRenameElement {
        doc /* Language model tool contribution for the MCP tool sysml_rename_element; offered when sysml.agent.channels is both or lmTools. */
        @Contribution { kind = ContributionKind::languageModelTool; id = "sysml_rename_element"; }
        dependency from LmToolRenameElement to SysMLEditorMcp::sysml_rename_element;
        attribute displayName : String = "SysML: Rename Element";
        attribute toolReferenceName : String = "sysmlRenameElement";
        attribute whenClause : String = "config.sysml.agent.channels != 'mcp'";
        attribute tags : String = "sysml, edits-model";
    }
    item def LmToolSetElementProperties {
        doc /* Language model tool contribution for the MCP tool sysml_set_element_properties; offered when sysml.agent.channels is both or lmTools. */
        @Contribution { kind = ContributionKind::languageModelTool; id = "sysml_set_element_properties"; }
        dependency from LmToolSetElementProperties to SysMLEditorMcp::sysml_set_element_properties;
        attribute displayName : String = "SysML: Set Element Properties";
        attribute toolReferenceName : String = "sysmlSetElementProperties";
        attribute whenClause : String = "config.sysml.agent.channels != 'mcp'";
        attribute tags : String = "sysml, edits-model";
    }
    item def LmToolCreateRelationship {
        doc /* Language model tool contribution for the MCP tool sysml_create_relationship; offered when sysml.agent.channels is both or lmTools. */
        @Contribution { kind = ContributionKind::languageModelTool; id = "sysml_create_relationship"; }
        dependency from LmToolCreateRelationship to SysMLEditorMcp::sysml_create_relationship;
        attribute displayName : String = "SysML: Create Relationship";
        attribute toolReferenceName : String = "sysmlCreateRelationship";
        attribute whenClause : String = "config.sysml.agent.channels != 'mcp'";
        attribute tags : String = "sysml, edits-model";
    }
    item def LmToolSetTransition {
        doc /* Language model tool contribution for the MCP tool sysml_set_transition; offered when sysml.agent.channels is both or lmTools. */
        @Contribution { kind = ContributionKind::languageModelTool; id = "sysml_set_transition"; }
        dependency from LmToolSetTransition to SysMLEditorMcp::sysml_set_transition;
        attribute displayName : String = "SysML: Set Transition";
        attribute toolReferenceName : String = "sysmlSetTransition";
        attribute whenClause : String = "config.sysml.agent.channels != 'mcp'";
        attribute tags : String = "sysml, edits-diagram";
    }
    item def LmToolRepairElement {
        doc /* Language model tool contribution for the MCP tool sysml_repair_element; offered when sysml.agent.channels is both or lmTools. */
        @Contribution { kind = ContributionKind::languageModelTool; id = "sysml_repair_element"; }
        dependency from LmToolRepairElement to SysMLEditorMcp::sysml_repair_element;
        attribute displayName : String = "SysML: Repair Element";
        attribute toolReferenceName : String = "sysmlRepairElement";
        attribute whenClause : String = "config.sysml.agent.channels != 'mcp'";
        attribute tags : String = "sysml, edits-diagram";
    }
    item def LmToolRedefineFeature {
        doc /* Language model tool contribution for the MCP tool sysml_redefine_feature; offered when sysml.agent.channels is both or lmTools. */
        @Contribution { kind = ContributionKind::languageModelTool; id = "sysml_redefine_feature"; }
        dependency from LmToolRedefineFeature to SysMLEditorMcp::sysml_redefine_feature;
        attribute displayName : String = "SysML: Redefine Feature";
        attribute toolReferenceName : String = "sysmlRedefineFeature";
        attribute whenClause : String = "config.sysml.agent.channels != 'mcp'";
        attribute tags : String = "sysml, edits-diagram";
    }
    item def LmToolFindReplace {
        doc /* Language model tool contribution for the MCP tool sysml_find_replace; offered when sysml.agent.channels is both or lmTools. */
        @Contribution { kind = ContributionKind::languageModelTool; id = "sysml_find_replace"; }
        dependency from LmToolFindReplace to SysMLEditorMcp::sysml_find_replace;
        attribute displayName : String = "SysML: Find Replace";
        attribute toolReferenceName : String = "sysmlFindReplace";
        attribute whenClause : String = "config.sysml.agent.channels != 'mcp'";
        attribute tags : String = "sysml, edits-diagram";
    }
    item def LmToolDuplicateElement {
        doc /* Language model tool contribution for the MCP tool sysml_duplicate_element; offered when sysml.agent.channels is both or lmTools. */
        @Contribution { kind = ContributionKind::languageModelTool; id = "sysml_duplicate_element"; }
        dependency from LmToolDuplicateElement to SysMLEditorMcp::sysml_duplicate_element;
        attribute displayName : String = "SysML: Duplicate Element";
        attribute toolReferenceName : String = "sysmlDuplicateElement";
        attribute whenClause : String = "config.sysml.agent.channels != 'mcp'";
        attribute tags : String = "sysml, edits-diagram";
    }
    item def LmToolExportPackage {
        doc /* Language model tool contribution for the MCP tool sysml_export_package; offered when sysml.agent.channels is both or lmTools. */
        @Contribution { kind = ContributionKind::languageModelTool; id = "sysml_export_package"; }
        dependency from LmToolExportPackage to SysMLEditorMcp::sysml_export_package;
        attribute displayName : String = "SysML: Export Package";
        attribute toolReferenceName : String = "sysmlExportPackage";
        attribute whenClause : String = "config.sysml.agent.channels != 'mcp'";
        attribute tags : String = "sysml, edits-diagram";
    }
    item def LmToolStateAction {
        doc /* Language model tool contribution for the MCP tool sysml_state_action; offered when sysml.agent.channels is both or lmTools. */
        @Contribution { kind = ContributionKind::languageModelTool; id = "sysml_state_action"; }
        dependency from LmToolStateAction to SysMLEditorMcp::sysml_state_action;
        attribute displayName : String = "SysML: State Action";
        attribute toolReferenceName : String = "sysmlStateAction";
        attribute whenClause : String = "config.sysml.agent.channels != 'mcp'";
        attribute tags : String = "sysml, edits-diagram";
    }
    item def LmToolAddCaseMember {
        doc /* Language model tool contribution for the MCP tool sysml_add_case_member; offered when sysml.agent.channels is both or lmTools. */
        @Contribution { kind = ContributionKind::languageModelTool; id = "sysml_add_case_member"; }
        dependency from LmToolAddCaseMember to SysMLEditorMcp::sysml_add_case_member;
        attribute displayName : String = "SysML: Add Case Member";
        attribute toolReferenceName : String = "sysmlAddCaseMember";
        attribute whenClause : String = "config.sysml.agent.channels != 'mcp'";
        attribute tags : String = "sysml, edits-diagram";
    }
    item def LmToolCreateVariation {
        doc /* Language model tool contribution for the MCP tool sysml_create_variation; offered when sysml.agent.channels is both or lmTools. */
        @Contribution { kind = ContributionKind::languageModelTool; id = "sysml_create_variation"; }
        dependency from LmToolCreateVariation to SysMLEditorMcp::sysml_create_variation;
        attribute displayName : String = "SysML: Create Variation";
        attribute toolReferenceName : String = "sysmlCreateVariation";
        attribute whenClause : String = "config.sysml.agent.channels != 'mcp'";
        attribute tags : String = "sysml, edits-diagram";
    }
    item def LmToolSetVariant {
        doc /* Language model tool contribution for the MCP tool sysml_set_variant; offered when sysml.agent.channels is both or lmTools. */
        @Contribution { kind = ContributionKind::languageModelTool; id = "sysml_set_variant"; }
        dependency from LmToolSetVariant to SysMLEditorMcp::sysml_set_variant;
        attribute displayName : String = "SysML: Set Variant";
        attribute toolReferenceName : String = "sysmlSetVariant";
        attribute whenClause : String = "config.sysml.agent.channels != 'mcp'";
        attribute tags : String = "sysml, edits-diagram";
    }
    item def LmToolRequirementPart {
        doc /* Language model tool contribution for the MCP tool sysml_requirement_part; offered when sysml.agent.channels is both or lmTools. */
        @Contribution { kind = ContributionKind::languageModelTool; id = "sysml_requirement_part"; }
        dependency from LmToolRequirementPart to SysMLEditorMcp::sysml_requirement_part;
        attribute displayName : String = "SysML: Requirement Part";
        attribute toolReferenceName : String = "sysmlRequirementPart";
        attribute whenClause : String = "config.sysml.agent.channels != 'mcp'";
        attribute tags : String = "sysml, edits-diagram";
    }
    item def LmToolDeleteImpact {
        doc /* Language model tool contribution for the MCP tool sysml_delete_impact; offered when sysml.agent.channels is both or lmTools. */
        @Contribution { kind = ContributionKind::languageModelTool; id = "sysml_delete_impact"; }
        dependency from LmToolDeleteImpact to SysMLEditorMcp::sysml_delete_impact;
        attribute displayName : String = "SysML: Delete Impact";
        attribute toolReferenceName : String = "sysmlDeleteImpact";
        attribute whenClause : String = "config.sysml.agent.channels != 'mcp'";
        attribute tags : String = "sysml, read-only";
    }
    item def LmToolSetVisibility {
        doc /* Language model tool contribution for the MCP tool sysml_set_visibility; offered when sysml.agent.channels is both or lmTools. */
        @Contribution { kind = ContributionKind::languageModelTool; id = "sysml_set_visibility"; }
        dependency from LmToolSetVisibility to SysMLEditorMcp::sysml_set_visibility;
        attribute displayName : String = "SysML: Set Visibility";
        attribute toolReferenceName : String = "sysmlSetVisibility";
        attribute whenClause : String = "config.sysml.agent.channels != 'mcp'";
        attribute tags : String = "sysml, edits-diagram";
    }
    item def LmToolRelatedElements {
        doc /* Language model tool contribution for the MCP tool sysml_related_elements; offered when sysml.agent.channels is both or lmTools. */
        @Contribution { kind = ContributionKind::languageModelTool; id = "sysml_related_elements"; }
        dependency from LmToolRelatedElements to SysMLEditorMcp::sysml_related_elements;
        attribute displayName : String = "SysML: Related Elements";
        attribute toolReferenceName : String = "sysmlRelatedElements";
        attribute whenClause : String = "config.sysml.agent.channels != 'mcp'";
        attribute tags : String = "sysml, read-only";
    }
    item def LmToolShownIn {
        doc /* Language model tool contribution for the MCP tool sysml_shown_in; offered when sysml.agent.channels is both or lmTools. */
        @Contribution { kind = ContributionKind::languageModelTool; id = "sysml_shown_in"; }
        dependency from LmToolShownIn to SysMLEditorMcp::sysml_shown_in;
        attribute displayName : String = "SysML: Shown In";
        attribute toolReferenceName : String = "sysmlShownIn";
        attribute whenClause : String = "config.sysml.agent.channels != 'mcp'";
        attribute tags : String = "sysml, read-only";
    }
    item def LmToolSetExpression {
        doc /* Language model tool contribution for the MCP tool sysml_set_expression; offered when sysml.agent.channels is both or lmTools. */
        @Contribution { kind = ContributionKind::languageModelTool; id = "sysml_set_expression"; }
        dependency from LmToolSetExpression to SysMLEditorMcp::sysml_set_expression;
        attribute displayName : String = "SysML: Set Expression";
        attribute toolReferenceName : String = "sysmlSetExpression";
        attribute whenClause : String = "config.sysml.agent.channels != 'mcp'";
        attribute tags : String = "sysml, edits-diagram";
    }
    item def LmToolReadRequirementsDocument {
        doc /* Language model tool contribution for the MCP tool sysml_read_requirements_document; offered when sysml.agent.channels is both or lmTools. */
        @Contribution { kind = ContributionKind::languageModelTool; id = "sysml_read_requirements_document"; }
        dependency from LmToolReadRequirementsDocument to SysMLEditorMcp::sysml_read_requirements_document;
        attribute displayName : String = "SysML: Read Requirements Document";
        attribute toolReferenceName : String = "sysmlReadRequirementsDocument";
        attribute whenClause : String = "config.sysml.agent.channels != 'mcp'";
        attribute tags : String = "sysml, read-only";
    }
    item def LmToolCreateRequirement {
        doc /* Language model tool contribution for the MCP tool sysml_create_requirement; offered when sysml.agent.channels is both or lmTools. */
        @Contribution { kind = ContributionKind::languageModelTool; id = "sysml_create_requirement"; }
        dependency from LmToolCreateRequirement to SysMLEditorMcp::sysml_create_requirement;
        attribute displayName : String = "SysML: Create Requirement";
        attribute toolReferenceName : String = "sysmlCreateRequirement";
        attribute whenClause : String = "config.sysml.agent.channels != 'mcp'";
        attribute tags : String = "sysml, edits-model";
    }
    item def LmToolReadVerificationMatrix {
        doc /* Language model tool contribution for the MCP tool sysml_read_verification_matrix; offered when sysml.agent.channels is both or lmTools. */
        @Contribution { kind = ContributionKind::languageModelTool; id = "sysml_read_verification_matrix"; }
        dependency from LmToolReadVerificationMatrix to SysMLEditorMcp::sysml_read_verification_matrix;
        attribute displayName : String = "SysML: Read Verification Matrix";
        attribute toolReferenceName : String = "sysmlReadVerificationMatrix";
        attribute whenClause : String = "config.sysml.agent.channels != 'mcp'";
        attribute tags : String = "sysml, read-only";
    }
    item def LmToolDodafGenerate {
        doc /* Language model tool contribution for the MCP tool sysml_dodaf_generate; offered when sysml.agent.channels is both or lmTools. */
        @Contribution { kind = ContributionKind::languageModelTool; id = "sysml_dodaf_generate"; }
        dependency from LmToolDodafGenerate to SysMLEditorMcp::sysml_dodaf_generate;
        attribute displayName : String = "SysML: Dodaf Generate";
        attribute toolReferenceName : String = "sysmlDodafGenerate";
        attribute whenClause : String = "config.sysml.agent.channels != 'mcp'";
        attribute tags : String = "sysml, edits-diagram";
    }
    item def LmToolPhysicalExtract {
        doc /* Language model tool contribution for the MCP tool sysml_physical_extract; offered when sysml.agent.channels is both or lmTools. */
        @Contribution { kind = ContributionKind::languageModelTool; id = "sysml_physical_extract"; }
        dependency from LmToolPhysicalExtract to SysMLEditorMcp::sysml_physical_extract;
        attribute displayName : String = "SysML: Physical Extract";
        attribute toolReferenceName : String = "sysmlPhysicalExtract";
        attribute whenClause : String = "config.sysml.agent.channels != 'mcp'";
        attribute tags : String = "sysml, edits-model";
    }
    item def LmToolPhysicalAllocate {
        doc /* Language model tool contribution for the MCP tool sysml_physical_allocate; offered when sysml.agent.channels is both or lmTools. */
        @Contribution { kind = ContributionKind::languageModelTool; id = "sysml_physical_allocate"; }
        dependency from LmToolPhysicalAllocate to SysMLEditorMcp::sysml_physical_allocate;
        attribute displayName : String = "SysML: Physical Allocate";
        attribute toolReferenceName : String = "sysmlPhysicalAllocate";
        attribute whenClause : String = "config.sysml.agent.channels != 'mcp'";
        attribute tags : String = "sysml, edits-diagram";
    }
    item def LmToolPhysicalCheck {
        doc /* Language model tool contribution for the MCP tool sysml_physical_check; offered when sysml.agent.channels is both or lmTools. */
        @Contribution { kind = ContributionKind::languageModelTool; id = "sysml_physical_check"; }
        dependency from LmToolPhysicalCheck to SysMLEditorMcp::sysml_physical_check;
        attribute displayName : String = "SysML: Physical Check";
        attribute toolReferenceName : String = "sysmlPhysicalCheck";
        attribute whenClause : String = "config.sysml.agent.channels != 'mcp'";
        attribute tags : String = "sysml, read-only";
    }
    item def LmToolRelationshipKinds {
        doc /* Language model tool contribution for the MCP tool sysml_relationship_kinds; offered when sysml.agent.channels is both or lmTools. */
        @Contribution { kind = ContributionKind::languageModelTool; id = "sysml_relationship_kinds"; }
        dependency from LmToolRelationshipKinds to SysMLEditorMcp::sysml_relationship_kinds;
        attribute displayName : String = "SysML: Relationship Kinds";
        attribute toolReferenceName : String = "sysmlRelationshipKinds";
        attribute whenClause : String = "config.sysml.agent.channels != 'mcp'";
        attribute tags : String = "sysml, read-only";
    }
    item def LmToolUiCommand {
        doc /* Language model tool contribution for the MCP tool sysml_ui_command; offered when sysml.agent.channels is both or lmTools. */
        @Contribution { kind = ContributionKind::languageModelTool; id = "sysml_ui_command"; }
        dependency from LmToolUiCommand to SysMLEditorMcp::sysml_ui_command;
        attribute displayName : String = "SysML: Ui Command";
        attribute toolReferenceName : String = "sysmlUiCommand";
        attribute whenClause : String = "config.sysml.agent.channels != 'mcp'";
        attribute tags : String = "sysml, ui-control, controls-ui";
    }
    item def LmToolUiAnswer {
        doc /* Language model tool contribution for the MCP tool sysml_ui_answer; offered when sysml.agent.channels is both or lmTools. */
        @Contribution { kind = ContributionKind::languageModelTool; id = "sysml_ui_answer"; }
        dependency from LmToolUiAnswer to SysMLEditorMcp::sysml_ui_answer;
        attribute displayName : String = "SysML: Ui Answer";
        attribute toolReferenceName : String = "sysmlUiAnswer";
        attribute whenClause : String = "config.sysml.agent.channels != 'mcp'";
        attribute tags : String = "sysml, ui-control, controls-ui";
    }
    item def LmToolUiState {
        doc /* Language model tool contribution for the MCP tool sysml_ui_state; offered when sysml.agent.channels is both or lmTools. */
        @Contribution { kind = ContributionKind::languageModelTool; id = "sysml_ui_state"; }
        dependency from LmToolUiState to SysMLEditorMcp::sysml_ui_state;
        attribute displayName : String = "SysML: Ui State";
        attribute toolReferenceName : String = "sysmlUiState";
        attribute whenClause : String = "config.sysml.agent.channels != 'mcp'";
        attribute tags : String = "sysml, ui-control, read-only";
    }
    item def LmToolUiDiagram {
        doc /* Language model tool contribution for the MCP tool sysml_ui_diagram; offered when sysml.agent.channels is both or lmTools. */
        @Contribution { kind = ContributionKind::languageModelTool; id = "sysml_ui_diagram"; }
        dependency from LmToolUiDiagram to SysMLEditorMcp::sysml_ui_diagram;
        attribute displayName : String = "SysML: Ui Diagram";
        attribute toolReferenceName : String = "sysmlUiDiagram";
        attribute whenClause : String = "config.sysml.agent.channels != 'mcp'";
        attribute tags : String = "sysml, ui-control, controls-ui";
    }
    item def LmToolUiRequirements {
        doc /* Language model tool contribution for the MCP tool sysml_ui_requirements; offered when sysml.agent.channels is both or lmTools. */
        @Contribution { kind = ContributionKind::languageModelTool; id = "sysml_ui_requirements"; }
        dependency from LmToolUiRequirements to SysMLEditorMcp::sysml_ui_requirements;
        attribute displayName : String = "SysML: Ui Requirements";
        attribute toolReferenceName : String = "sysmlUiRequirements";
        attribute whenClause : String = "config.sysml.agent.channels != 'mcp'";
        attribute tags : String = "sysml, ui-control, controls-ui";
    }
    item def LmToolUiTree {
        doc /* Language model tool contribution for the MCP tool sysml_ui_tree; offered when sysml.agent.channels is both or lmTools. */
        @Contribution { kind = ContributionKind::languageModelTool; id = "sysml_ui_tree"; }
        dependency from LmToolUiTree to SysMLEditorMcp::sysml_ui_tree;
        attribute displayName : String = "SysML: Ui Tree";
        attribute toolReferenceName : String = "sysmlUiTree";
        attribute whenClause : String = "config.sysml.agent.channels != 'mcp'";
        attribute tags : String = "sysml, ui-control, controls-ui";
    }
    item def LmToolUiScreenshot {
        doc /* Language model tool contribution for the MCP tool sysml_ui_screenshot; offered when sysml.agent.channels is both or lmTools. */
        @Contribution { kind = ContributionKind::languageModelTool; id = "sysml_ui_screenshot"; }
        dependency from LmToolUiScreenshot to SysMLEditorMcp::sysml_ui_screenshot;
        attribute displayName : String = "SysML: Ui Screenshot";
        attribute toolReferenceName : String = "sysmlUiScreenshot";
        attribute whenClause : String = "config.sysml.agent.channels != 'mcp'";
        attribute tags : String = "sysml, ui-control, read-only";
    }
    item def LmToolUiHighlight {
        doc /* Language model tool contribution for the MCP tool sysml_ui_highlight; offered when sysml.agent.channels is both or lmTools. */
        @Contribution { kind = ContributionKind::languageModelTool; id = "sysml_ui_highlight"; }
        dependency from LmToolUiHighlight to SysMLEditorMcp::sysml_ui_highlight;
        attribute displayName : String = "SysML: Ui Highlight";
        attribute toolReferenceName : String = "sysmlUiHighlight";
        attribute whenClause : String = "config.sysml.agent.channels != 'mcp'";
        attribute tags : String = "sysml, ui-control, read-only";
    }
    item def LmToolUiWaitForUser {
        doc /* Language model tool contribution for the MCP tool sysml_ui_wait_for_user; offered when sysml.agent.channels is both or lmTools. */
        @Contribution { kind = ContributionKind::languageModelTool; id = "sysml_ui_wait_for_user"; }
        dependency from LmToolUiWaitForUser to SysMLEditorMcp::sysml_ui_wait_for_user;
        attribute displayName : String = "SysML: Ui Wait For User";
        attribute toolReferenceName : String = "sysmlUiWaitForUser";
        attribute whenClause : String = "config.sysml.agent.channels != 'mcp'";
        attribute tags : String = "sysml, ui-control, read-only";
    }
    item def McpServerProvider {
        doc /* The MCP server definition provider: VS Code starts the SysML MCP bridge (dist/mcp-bridge.js) from it so chat agents in the editor get the sysml_* tools over stdio. Provided by McpServer. */
        @Contribution { kind = ContributionKind::mcpProvider; id = "sysml.mcpServer"; }
        attribute label : String = "SysML Editor";
    }
    item def MarkdownPreviewContribution {
        doc /* The Markdown preview contributions: a markdown-it plugin (markdown.markdownItPlugins, served by MarkdownPlugin) that turns links to .sysmld files into diagram placeholders, a preview script dist/webview/markdown-preview.js and a stylesheet dist/webview/markdown-preview.css (served by MarkdownWebview). Read-only; nothing is written. */
        attribute markdownItPlugins : Boolean = true;
        attribute previewScript : String = "./dist/webview/markdown-preview.js";
        attribute previewStyle : String = "./dist/webview/markdown-preview.css";
    }
    item def ModelViewWelcome {
        doc /* The welcome content of the Model view while no folder is open: the text No folder is open and an Open Folder link to workbench.action.files.openFolder. */
        attribute viewId : String = "sysmlModel";
        attribute whenClause : String = "workspaceFolderCount == 0";
    }

    port def VsCodeCommandPort {
        doc /* The command surface of the extension in VS Code: a command id with its arguments in, the changed state out. Carried by the command palette, menus, keybindings and the sysml_ui_command tool. */
        in item invoke : UserGesture;
        out item effect : VsCodeApiCall;
    }
    interface def VsCodeCommandLink {
        end user : VsCodeCommandPort;
        end extension : ~VsCodeCommandPort;
    }
}
