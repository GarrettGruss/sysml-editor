package SurfaceVscode {
    private import Arch::*;
    private import ScalarValues::*;
    doc /* What the extension adds to VS Code, as read from package.json: commands, settings, views, editors, menus, keyboard shortcuts, languages, walkthroughs and other contributions, each traced to the function that answers it. */
    item def VsCodeCommand {
        doc /* A command of the extension: its id, title and where VS Code offers it. */
        attribute title : String;
        attribute category : String;
        attribute enablement : String;
        attribute menus : String;
        attribute keybinding : String;
    }
    item def VsCodeSetting {
        doc /* A setting of the extension: its key, type and default. */
        attribute type : String;
        attribute defaultValue : String;
    }
    item def VsCodeView {
        doc /* A view, view container or empty-view text of the SysML activity bar. */
        attribute name : String;
        attribute type : String;
        attribute container : String;
        attribute initialSize : String;
        attribute condition : String;
    }
    item def VsCodeEditor {
        doc /* A custom editor of the extension. */
        attribute displayName : String;
        attribute selector : String;
        attribute priority : String;
    }
    item def VsCodeMenuGroup {
        doc /* A group of commands in a VS Code menu, with the conditions under which they show. */
        attribute location : String;
        attribute group : String;
        attribute count : String;
        attribute commands : String;
        attribute conditions : String;
    }
    item def VsCodeKeybinding {
        doc /* A keyboard shortcut and the command it runs. */
        attribute key : String;
        attribute mac : String;
        attribute command : String;
        attribute condition : String;
    }
    item def VsCodeLanguage {
        doc /* A language or syntax grammar the extension adds. */
        attribute id : String;
        attribute aliases : String;
        attribute extensions : String;
        attribute configuration : String;
    }
    item def VsCodeWalkthrough {
        doc /* A guided walkthrough with its steps. */
        attribute title : String;
        attribute steps : String;
        attribute stepCount : String;
    }
    item def VsCodeContribution {
        doc /* A contribution point that has no entry of its own: agent tools, MCP provider, Markdown preview, defaults, activation events. */
        attribute count : String;
        attribute names : String;
        attribute detail : String;
    }
    item def VsCodeModelEditCommands {
        doc /* Commands that change the model from the Model tree or the command palette. */
        @Inventory { surface = "vscode"; }
        item 'sysml.tree.addChild' : VsCodeCommand {
            doc /* Add Child…: command of the SysML category. */
            :>> title = "Add Child…";
            :>> category = "SysML";
            :>> enablement = "always";
            :>> menus = "view/item/context: edit@1 when view == sysmlModel && viewItem =~ /^sysmlElement(Redefinable)?$/; commandPalette: (no group) when false";
            :>> keybinding = "none";
        }
        item 'sysml.tree.rename' : VsCodeCommand {
            doc /* Rename…: command of the SysML category. */
            :>> title = "Rename…";
            :>> category = "SysML";
            :>> enablement = "always";
            :>> menus = "view/item/context: edit@2 when view == sysmlModel && viewItem =~ /^sysmlElement(Redefinable)?$/; commandPalette: (no group) when false";
            :>> keybinding = "f2 when focusedView == sysmlModel";
        }
        item 'sysml.findReplace' : VsCodeCommand {
            doc /* Find and Replace in Model…: command of the SysML category. */
            :>> title = "Find and Replace in Model…";
            :>> category = "SysML";
            :>> enablement = "always";
            :>> menus = "view/title: 1_edit@1 when view == sysmlModel && sysml.treeFilter != diagrams";
            :>> keybinding = "none";
        }
        item 'sysml.tree.convert' : VsCodeCommand {
            doc /* Convert Kind…: command of the SysML category. */
            :>> title = "Convert Kind…";
            :>> category = "SysML";
            :>> enablement = "always";
            :>> menus = "view/item/context: edit@2.1 when view == sysmlModel && viewItem =~ /^sysmlElement(Redefinable)?$/; commandPalette: (no group) when false";
            :>> keybinding = "none";
        }
        item 'sysml.tree.redefine' : VsCodeCommand {
            doc /* Redefine Inherited Feature…: command of the SysML category. */
            :>> title = "Redefine Inherited Feature…";
            :>> category = "SysML";
            :>> enablement = "always";
            :>> menus = "view/item/context: edit@2.15 when view == sysmlModel && viewItem == sysmlElementRedefinable; commandPalette: (no group) when false";
            :>> keybinding = "none";
        }
        item 'sysml.tree.replaceReference' : VsCodeCommand {
            doc /* Replace Reference…: command of the SysML category. */
            :>> title = "Replace Reference…";
            :>> category = "SysML";
            :>> enablement = "always";
            :>> menus = "view/item/context: edit@2.2 when view == sysmlModel && viewItem =~ /^sysmlElement(Redefinable)?$/; commandPalette: (no group) when false";
            :>> keybinding = "none";
        }
        item 'sysml.tree.setType' : VsCodeCommand {
            doc /* Set Type…: command of the SysML category. */
            :>> title = "Set Type…";
            :>> category = "SysML";
            :>> enablement = "always";
            :>> menus = "view/item/context: edit@2.3 when view == sysmlModel && viewItem =~ /^sysmlElement(Redefinable)?$/; commandPalette: (no group) when false";
            :>> keybinding = "none";
        }
        item 'sysml.tree.reverse' : VsCodeCommand {
            doc /* Reverse Relationship: command of the SysML category. */
            :>> title = "Reverse Relationship";
            :>> category = "SysML";
            :>> enablement = "always";
            :>> menus = "view/item/context: edit@2.3 when view == sysmlModel && viewItem =~ /^sysmlElement(Redefinable)?$/; commandPalette: (no group) when false";
            :>> keybinding = "none";
        }
        item 'sysml.tree.createRelationship' : VsCodeCommand {
            doc /* Create Relationship…: command of the SysML category. */
            :>> title = "Create Relationship…";
            :>> category = "SysML";
            :>> enablement = "always";
            :>> menus = "view/item/context: edit@2.4 when view == sysmlModel && viewItem =~ /^sysmlElement(Redefinable)?$/; commandPalette: (no group) when false";
            :>> keybinding = "none";
        }
        item 'sysml.tree.editExpression' : VsCodeCommand {
            doc /* Edit Expression…: command of the SysML category. */
            :>> title = "Edit Expression…";
            :>> category = "SysML";
            :>> enablement = "always";
            :>> menus = "view/item/context: edit@2.8 when view == sysmlModel && viewItem =~ /^sysmlElement(Redefinable)?$/; commandPalette: (no group) when false";
            :>> keybinding = "none";
        }
        item 'sysml.tree.duplicate' : VsCodeCommand {
            doc /* Duplicate…: command of the SysML category. */
            :>> title = "Duplicate…";
            :>> category = "SysML";
            :>> enablement = "always";
            :>> menus = "view/item/context: edit@2.9 when view == sysmlModel && viewItem =~ /^sysmlElement(Redefinable)?$/; commandPalette: (no group) when false";
            :>> keybinding = "ctrl+d (cmd+d on Mac) when focusedView == sysmlModel";
        }
        item 'sysml.tree.delete' : VsCodeCommand {
            doc /* Delete…: command of the SysML category. */
            :>> title = "Delete…";
            :>> category = "SysML";
            :>> enablement = "always";
            :>> menus = "view/item/context: edit@3 when view == sysmlModel && viewItem =~ /^sysmlElement(Redefinable)?$/; commandPalette: (no group) when false";
            :>> keybinding = "none";
        }
        item 'sysml.tree.exportPackage' : VsCodeCommand {
            doc /* Export Package to File…: command of the SysML category. */
            :>> title = "Export Package to File…";
            :>> category = "SysML";
            :>> enablement = "always";
            :>> menus = "view/item/context: edit@2.95 when view == sysmlModel && viewItem =~ /^sysmlElement(Redefinable)?$/";
            :>> keybinding = "none";
        }
        item 'sysml.tree.importPackage' : VsCodeCommand {
            doc /* Import Package…: command of the SysML category. */
            :>> title = "Import Package…";
            :>> category = "SysML";
            :>> enablement = "always";
            :>> menus = "view/item/context: edit@2.96 when view == sysmlModel && viewItem =~ /^sysmlElement(Redefinable)?$/";
            :>> keybinding = "none";
        }
        dependency from 'sysml.tree.addChild' to FnExtensionHost::Applying::AddChildCommand;
        dependency from 'sysml.tree.rename' to FnExtensionHost::Applying::RenameElementCommand;
        dependency from 'sysml.findReplace' to FnExtensionHost::Applying::FindReplaceCommand;
        dependency from 'sysml.tree.convert' to FnExtensionHost::Applying::ConvertKindCommand;
        dependency from 'sysml.tree.redefine' to FnExtensionHost::Applying::RedefineFeatureCommand;
        dependency from 'sysml.tree.replaceReference' to FnExtensionHost::Applying::ReplaceReferenceCommand;
        dependency from 'sysml.tree.setType' to FnExtensionHost::Applying::SetTypeCommand;
        dependency from 'sysml.tree.reverse' to FnExtensionHost::Applying::ReverseRelationshipCommand;
        dependency from 'sysml.tree.createRelationship' to FnExtensionHost::Applying::CreateRelationshipCommand;
        dependency from 'sysml.tree.editExpression' to FnExtensionHost::Applying::EditExpressionCommand;
        dependency from 'sysml.tree.duplicate' to FnExtensionHost::Applying::DuplicateElementsCommand;
        dependency from 'sysml.tree.delete' to FnExtensionHost::Applying::DeleteElementCommand;
        dependency from 'sysml.tree.exportPackage' to FnExtensionHost::Applying::ExportPackageCommand;
        dependency from 'sysml.tree.importPackage' to FnExtensionHost::Applying::ImportPackageCommand;
    }
    item def VsCodeTreeCommands {
        doc /* Commands of the Model tree and its search: files, folders, libraries, navigation and search. */
        @Inventory { surface = "vscode"; }
        item 'sysml.tree.newFile' : VsCodeCommand {
            doc /* New File: command of the SysML category. */
            :>> title = "New File";
            :>> category = "SysML";
            :>> enablement = "always";
            :>> menus = "view/item/context: edit@1 when view == sysmlModel && viewItem =~ /^sysmlFolder/ && sysml.treeFilter != diagrams; commandPalette: (no group) when sysml.treeFilter != diagrams; view/title: navigation@1 when view == sysmlModel && sysml.treeFilter != diagrams";
            :>> keybinding = "none";
        }
        item 'sysml.tree.newFolder' : VsCodeCommand {
            doc /* New Folder: command of the SysML category. */
            :>> title = "New Folder";
            :>> category = "SysML";
            :>> enablement = "always";
            :>> menus = "view/item/context: edit@2 when view == sysmlModel && viewItem =~ /^sysmlFolder/ && sysml.treeFilter != diagrams; commandPalette: (no group) when sysml.treeFilter != diagrams; view/title: navigation@2 when view == sysmlModel && sysml.treeFilter != diagrams";
            :>> keybinding = "none";
        }
        item 'sysml.tree.newFromTemplate' : VsCodeCommand {
            doc /* New File from Template…: command of the SysML category. */
            :>> title = "New File from Template…";
            :>> category = "SysML";
            :>> enablement = "always";
            :>> menus = "view/item/context: edit@1.5 when view == sysmlModel && viewItem =~ /^sysmlFolder/ && sysml.treeFilter != diagrams";
            :>> keybinding = "none";
        }
        item 'sysml.tree.deleteFile' : VsCodeCommand {
            doc /* Delete File: command of the SysML category. */
            :>> title = "Delete File";
            :>> category = "SysML";
            :>> enablement = "always";
            :>> menus = "view/item/context: edit@1 when view == sysmlModel && viewItem == sysmlFile; commandPalette: (no group) when false";
            :>> keybinding = "none";
        }
        item 'sysml.libraries.addFolder' : VsCodeCommand {
            doc /* Add Library Folder…: command of the SysML category. */
            :>> title = "Add Library Folder…";
            :>> category = "SysML";
            :>> enablement = "always";
            :>> menus = "view/item/context: library@1 when view == sysmlModel && viewItem == sysmlFolder; commandPalette: (no group) when workspaceFolderCount > 0";
            :>> keybinding = "none";
        }
        item 'sysml.tree.refresh' : VsCodeCommand {
            doc /* Refresh: command of the SysML category. */
            :>> title = "Refresh";
            :>> category = "SysML";
            :>> enablement = "always";
            :>> menus = "view/title: navigation@3 when view == sysmlModel";
            :>> keybinding = "none";
        }
        item 'sysml.tree.changeView' : VsCodeCommand {
            doc /* Change View: command of the SysML category. */
            :>> title = "Change View";
            :>> category = "SysML";
            :>> enablement = "always";
            :>> menus = "view/title: navigation@101 when view == sysmlModel";
            :>> keybinding = "none";
        }
        item 'sysml.goToDefinition' : VsCodeCommand {
            doc /* Go to Definition: command of the SysML category. */
            :>> title = "Go to Definition";
            :>> category = "SysML";
            :>> enablement = "always";
            :>> menus = "view/item/context: navigation when view == sysmlModel && viewItem =~ /^sysmlElement/; commandPalette: (no group) when false";
            :>> keybinding = "none";
        }
        item 'sysml.tree.openRelated' : VsCodeCommand {
            doc /* Go to Source: command of the SysML category. */
            :>> title = "Go to Source";
            :>> category = "SysML";
            :>> enablement = "always";
            :>> menus = "commandPalette: (no group) when false";
            :>> keybinding = "none";
        }
        item 'sysml.searchUnder' : VsCodeCommand {
            doc /* Search Within: command of the SysML category. */
            :>> title = "Search Within";
            :>> category = "SysML";
            :>> enablement = "always";
            :>> menus = "view/item/context: search@1 when view == sysmlModel && viewItem =~ /^sysmlElement/; commandPalette: (no group) when false";
            :>> keybinding = "none";
        }
        item 'sysml.search.next' : VsCodeCommand {
            doc /* Next Search Result: command of the SysML category. */
            :>> title = "Next Search Result";
            :>> category = "SysML";
            :>> enablement = "always";
            :>> menus = "view/title: navigation@104 when view == sysmlModel && sysml.searchActive";
            :>> keybinding = "none";
        }
        item 'sysml.search.previous' : VsCodeCommand {
            doc /* Previous Search Result: command of the SysML category. */
            :>> title = "Previous Search Result";
            :>> category = "SysML";
            :>> enablement = "always";
            :>> menus = "view/title: navigation@103 when view == sysmlModel && sysml.searchActive";
            :>> keybinding = "none";
        }
        item 'sysml.tree.clearSearch' : VsCodeCommand {
            doc /* Clear Search: command of the SysML category. */
            :>> title = "Clear Search";
            :>> category = "SysML";
            :>> enablement = "always";
            :>> menus = "view/title: navigation@102 when view == sysmlModel && sysml.searchActive";
            :>> keybinding = "none";
        }
        dependency from 'sysml.tree.newFile' to FnExtensionHost::ViewCommands::StartNewFileOrFolder;
        dependency from 'sysml.tree.newFile' to FnExtensionHost::Actions::CreateFileOrFolder;
        dependency from 'sysml.tree.newFolder' to FnExtensionHost::ViewCommands::StartNewFileOrFolder;
        dependency from 'sysml.tree.newFolder' to FnExtensionHost::Actions::CreateFileOrFolder;
        dependency from 'sysml.tree.newFromTemplate' to FnExtensionHost::Applying::NewFromTemplateCommand;
        dependency from 'sysml.tree.newFromTemplate' to FnExtensionHost::Actions::OfferFileTemplates;
        dependency from 'sysml.tree.deleteFile' to FnExtensionHost::Applying::DeleteFileCommand;
        dependency from 'sysml.libraries.addFolder' to FnExtensionHost::Actions::AddLibraryFolder;
        dependency from 'sysml.tree.refresh' to FnExtensionHost::ViewCommands::RefreshModel;
        dependency from 'sysml.tree.refresh' to FnExtensionHost::Tree::RefreshModelTree;
        dependency from 'sysml.tree.changeView' to FnExtensionHost::ViewCommands::ChangeModelViewFilter;
        dependency from 'sysml.goToDefinition' to FnExtensionHost::ViewCommands::OpenElementSource;
        dependency from 'sysml.tree.openRelated' to FnExtensionHost::ViewCommands::OpenElementSource;
        dependency from 'sysml.searchUnder' to FnExtensionHost::ViewCommands::SearchWithinElement;
        dependency from 'sysml.search.next' to FnExtensionHost::ViewCommands::StepSearchResults;
        dependency from 'sysml.search.previous' to FnExtensionHost::ViewCommands::StepSearchResults;
        dependency from 'sysml.tree.clearSearch' to FnExtensionHost::ViewCommands::ClearSearch;
    }
    item def VsCodeDiagramFileCommands {
        doc /* Commands that create, open, navigate, save and build diagrams, and that act on the model from the open diagram. */
        @Inventory { surface = "vscode"; }
        item 'sysml.newDiagram' : VsCodeCommand {
            doc /* New Diagram…: command of the SysML category. */
            :>> title = "New Diagram…";
            :>> category = "SysML";
            :>> enablement = "always";
            :>> menus = "view/item/context: diagram@1 when view == sysmlModel && viewItem =~ /^sysmlElement/; view/item/context: diagram@1 when view == sysmlModel && viewItem =~ /^sysml(Library)?File$/; explorer/context: navigation@8 when resourceExtname == .sysml";
            :>> keybinding = "none";
        }
        item 'sysml.showInDiagram' : VsCodeCommand {
            doc /* Show in Diagram: command of the SysML category. */
            :>> title = "Show in Diagram";
            :>> category = "SysML";
            :>> enablement = "always";
            :>> menus = "view/item/context: diagram@2 when view == sysmlModel && viewItem =~ /^sysmlElement/; commandPalette: (no group) when false";
            :>> keybinding = "none";
        }
        item 'sysml.shownIn' : VsCodeCommand {
            doc /* Shown In...: command of the SysML category. */
            :>> title = "Shown In...";
            :>> category = "SysML";
            :>> enablement = "always";
            :>> menus = "view/item/context: diagram@3 when view == sysmlModel && viewItem =~ /^sysmlElement/; commandPalette: (no group) when false";
            :>> keybinding = "none";
        }
        item 'sysml.addToActiveDiagram' : VsCodeCommand {
            doc /* Add to Diagram: command of the SysML category. */
            :>> title = "Add to Diagram";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive";
            :>> menus = "view/item/context: diagram@3 when view == sysmlModel && viewItem =~ /^sysmlElement/ && sysml.diagramActive; commandPalette: (no group) when false";
            :>> keybinding = "none";
        }
        item 'sysml.diagrams.build' : VsCodeCommand {
            doc /* Build Diagrams: command of the SysML category. */
            :>> title = "Build Diagrams";
            :>> category = "SysML";
            :>> enablement = "always";
            :>> menus = "none";
            :>> keybinding = "none";
        }
        item 'sysml.diagram.openInside' : VsCodeCommand {
            doc /* Open Inside: command of the SysML category. */
            :>> title = "Open Inside";
            :>> category = "SysML";
            :>> enablement = "always";
            :>> menus = "view/item/context: diagram@1 when view == sysmlModel && viewItem =~ /^sysmlElement/";
            :>> keybinding = "none";
        }
        item 'sysml.diagram.goUp' : VsCodeCommand {
            doc /* Go Up: command of the SysML category. */
            :>> title = "Go Up";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive";
            :>> menus = "commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        item 'sysml.diagram.back' : VsCodeCommand {
            doc /* Diagram: Go Back: command of the SysML category. */
            :>> title = "Diagram: Go Back";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive && sysml.diagramCanBack";
            :>> menus = "editor/title: navigation@1 when activeCustomEditorId == sysml.diagram; commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        item 'sysml.diagram.forward' : VsCodeCommand {
            doc /* Diagram: Go Forward: command of the SysML category. */
            :>> title = "Diagram: Go Forward";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive && sysml.diagramCanForward";
            :>> menus = "editor/title: navigation@2 when activeCustomEditorId == sysml.diagram; commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        item 'sysml.diagram.autoLayout' : VsCodeCommand {
            doc /* Auto-layout Diagram: command of the SysML category. */
            :>> title = "Auto-layout Diagram";
            :>> category = "SysML";
            :>> enablement = "always";
            :>> menus = "commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        item 'sysml.diagram.saveImage' : VsCodeCommand {
            doc /* Save Diagram as Image…: command of the SysML category. */
            :>> title = "Save Diagram as Image…";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive";
            :>> menus = "commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        item 'sysml.diagram.copyImage' : VsCodeCommand {
            doc /* Copy Diagram as Image: command of the SysML category. */
            :>> title = "Copy Diagram as Image";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive";
            :>> menus = "commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        item 'sysml.diagram.duplicate' : VsCodeCommand {
            doc /* Duplicate: command of the SysML category. */
            :>> title = "Duplicate";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive";
            :>> menus = "commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        item 'sysml.diagram.deleteImpact' : VsCodeCommand {
            doc /* Show Deletion Impact and Delete…: command of the SysML category. */
            :>> title = "Show Deletion Impact and Delete…";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive";
            :>> menus = "commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "alt+delete when sysml.diagramActive && activeCustomEditorId == sysml.diagram";
        }
        item 'sysml.diagram.deleteFromModel' : VsCodeCommand {
            doc /* Delete from Model…: command of the SysML category. */
            :>> title = "Delete from Model…";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive";
            :>> menus = "commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        dependency from 'sysml.newDiagram' to FnExtensionHostDiagram::DiagramEditing::CreateNewDiagram;
        dependency from 'sysml.showInDiagram' to FnExtensionHostDiagram::DiagramEditing::ShowInDiagram;
        dependency from 'sysml.shownIn' to FnExtensionHostDiagram::DiagramEditing::ShowInDiagram;
        dependency from 'sysml.shownIn' to FnExtensionHostDiagram::State::FindWhereElementIsShown;
        dependency from 'sysml.addToActiveDiagram' to FnExtensionHostDiagram::DiagramEditing::AddElementsToDiagram;
        dependency from 'sysml.diagrams.build' to FnExtensionHostDiagram::DiagramEditing::BuildDiagramsCommand;
        dependency from 'sysml.diagram.openInside' to FnExtensionHostDiagram::DiagramEditing::NavigateDrillDown;
        dependency from 'sysml.diagram.goUp' to FnExtensionHostDiagram::DiagramEditing::NavigateDrillDown;
        dependency from 'sysml.diagram.back' to FnExtensionHostDiagram::DiagramEditing::NavigateDrillDown;
        dependency from 'sysml.diagram.back' to FnExtensionHostDiagram::DiagramEditing::NavigateDiagramHistory;
        dependency from 'sysml.diagram.forward' to FnExtensionHostDiagram::DiagramEditing::NavigateDrillDown;
        dependency from 'sysml.diagram.forward' to FnExtensionHostDiagram::DiagramEditing::NavigateDiagramHistory;
        dependency from 'sysml.diagram.autoLayout' to FnExtensionHostDiagram::DiagramEditing::RunDiagramPageCommand;
        dependency from 'sysml.diagram.autoLayout' to FnDiagramWebview::Placement::LayoutDiagramNodes;
        dependency from 'sysml.diagram.saveImage' to FnExtensionHostDiagram::DiagramEditing::SaveDiagramAsImage;
        dependency from 'sysml.diagram.saveImage' to FnDiagramWebview::Drawing::ExportDiagramImage;
        dependency from 'sysml.diagram.copyImage' to FnExtensionHostDiagram::DiagramEditing::SaveDiagramAsImage;
        dependency from 'sysml.diagram.copyImage' to FnDiagramWebview::Drawing::ExportDiagramImage;
        dependency from 'sysml.diagram.duplicate' to FnExtensionHost::Applying::DuplicateDiagramSelectionCommand;
        dependency from 'sysml.diagram.duplicate' to FnExtensionHostDiagram::DiagramEditing::DuplicateDiagramSelection;
        dependency from 'sysml.diagram.deleteImpact' to FnExtensionHost::Applying::ShowDeleteImpactCommand;
        dependency from 'sysml.diagram.deleteImpact' to FnExtensionHostDiagram::DiagramEditing::DeleteDiagramSelectionFromModel;
        dependency from 'sysml.diagram.deleteFromModel' to FnExtensionHost::Applying::DeleteFromModelCommand;
        dependency from 'sysml.diagram.deleteFromModel' to FnExtensionHostDiagram::DiagramEditing::DeleteDiagramSelectionFromModel;
    }
    item def VsCodeDiagramViewCommands {
        doc /* Commands that switch parts of the diagram view on and off. */
        @Inventory { surface = "vscode"; }
        item 'sysml.diagram.toggleSnap' : VsCodeCommand {
            doc /* Toggle Snap to Grid: command of the SysML category. */
            :>> title = "Toggle Snap to Grid";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive";
            :>> menus = "commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        item 'sysml.diagram.toggleHelperLines' : VsCodeCommand {
            doc /* Toggle Helper Lines: command of the SysML category. */
            :>> title = "Toggle Helper Lines";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive";
            :>> menus = "commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        item 'sysml.diagram.toggleFocus' : VsCodeCommand {
            doc /* Diagram: Toggle Focus on Selected Element: command of the SysML category. */
            :>> title = "Diagram: Toggle Focus on Selected Element";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive";
            :>> menus = "commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        item 'sysml.diagram.toggleZoomDetail' : VsCodeCommand {
            doc /* Diagram: Toggle Less Detail When Zoomed Out: command of the SysML category. */
            :>> title = "Diagram: Toggle Less Detail When Zoomed Out";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive";
            :>> menus = "commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        item 'sysml.diagram.togglePalette' : VsCodeCommand {
            doc /* Diagram: Toggle Palette: command of the SysML category. */
            :>> title = "Diagram: Toggle Palette";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive";
            :>> menus = "commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        item 'sysml.diagram.toggleProperties' : VsCodeCommand {
            doc /* Diagram: Toggle Properties: command of the SysML category. */
            :>> title = "Diagram: Toggle Properties";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive";
            :>> menus = "commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        item 'sysml.diagram.showShortcuts' : VsCodeCommand {
            doc /* Diagram: Keyboard Shortcuts: command of the SysML category. */
            :>> title = "Diagram: Keyboard Shortcuts";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive";
            :>> menus = "commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        item 'sysml.diagram.toggleLegend' : VsCodeCommand {
            doc /* Toggle Legend: command of the SysML category. */
            :>> title = "Toggle Legend";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive";
            :>> menus = "commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        item 'sysml.diagram.toggleSwimlanes' : VsCodeCommand {
            doc /* Toggle Swimlanes: command of the SysML category. */
            :>> title = "Toggle Swimlanes";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive";
            :>> menus = "commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        dependency from 'sysml.diagram.toggleSnap' to FnExtensionHostDiagram::DiagramEditing::RunDiagramPageCommand;
        dependency from 'sysml.diagram.toggleSnap' to FnDiagramWebview::Page::HandleHostMessages;
        dependency from 'sysml.diagram.toggleHelperLines' to FnExtensionHostDiagram::DiagramEditing::RunDiagramPageCommand;
        dependency from 'sysml.diagram.toggleHelperLines' to FnDiagramWebview::Page::HandleHostMessages;
        dependency from 'sysml.diagram.toggleFocus' to FnExtensionHostDiagram::DiagramEditing::RunDiagramPageCommand;
        dependency from 'sysml.diagram.toggleFocus' to FnDiagramWebview::Drawing::FocusOnSelection;
        dependency from 'sysml.diagram.toggleZoomDetail' to FnExtensionHostDiagram::DiagramEditing::RunDiagramPageCommand;
        dependency from 'sysml.diagram.toggleZoomDetail' to FnDiagramWebview::Drawing::ReduceDetailWhenZoomedOut;
        dependency from 'sysml.diagram.togglePalette' to FnExtensionHostDiagram::DiagramEditing::RunDiagramPageCommand;
        dependency from 'sysml.diagram.togglePalette' to FnDiagramWebview::Page::HandleHostMessages;
        dependency from 'sysml.diagram.toggleProperties' to FnExtensionHostDiagram::DiagramEditing::RunDiagramPageCommand;
        dependency from 'sysml.diagram.toggleProperties' to FnDiagramWebview::Page::HandleHostMessages;
        dependency from 'sysml.diagram.showShortcuts' to FnExtensionHostDiagram::DiagramEditing::RunDiagramPageCommand;
        dependency from 'sysml.diagram.showShortcuts' to FnDiagramWebview::Page::HandleHostMessages;
        dependency from 'sysml.diagram.toggleLegend' to FnExtensionHostDiagram::DiagramEditing::ToggleLegendAndSwimlanes;
        dependency from 'sysml.diagram.toggleSwimlanes' to FnExtensionHostDiagram::DiagramEditing::ToggleLegendAndSwimlanes;
        dependency from 'sysml.diagram.toggleSwimlanes' to FnDiagramWebview::Drawing::DrawSwimlanes;
    }
    item def VsCodeDiagramVisibilityCommands {
        doc /* Commands that style nodes and decide which nodes and members the diagram shows. */
        @Inventory { surface = "vscode"; }
        item 'sysml.diagram.showHideParts' : VsCodeCommand {
            doc /* Show/Hide Parts and Ports…: command of the SysML category. */
            :>> title = "Show/Hide Parts and Ports…";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive || view == sysmlDiagramOutline";
            :>> menus = "view/item/context: 1_diagram@0 when view == sysmlDiagramOutline && viewItem == sysmlOutlineNode; commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        item 'sysml.diagram.displayRelated' : VsCodeCommand {
            doc /* Display Related Elements…: command of the SysML category. */
            :>> title = "Display Related Elements…";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive || view == sysmlDiagramOutline";
            :>> menus = "view/item/context: 1_diagram@1 when view == sysmlDiagramOutline && viewItem == sysmlOutlineNode; commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        item 'sysml.diagram.styleNodes' : VsCodeCommand {
            doc /* Style Selected Nodes…: command of the SysML category. */
            :>> title = "Style Selected Nodes…";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive";
            :>> menus = "commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        item 'sysml.diagram.setFrame' : VsCodeCommand {
            doc /* Set Diagram Frame…: command of the SysML category. */
            :>> title = "Set Diagram Frame…";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive";
            :>> menus = "commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        item 'sysml.diagram.setLegend' : VsCodeCommand {
            doc /* Set Diagram Legend…: command of the SysML category. */
            :>> title = "Set Diagram Legend…";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive";
            :>> menus = "commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        item 'sysml.diagram.setBanner' : VsCodeCommand {
            doc /* Set Diagram Banner…: command of the SysML category. */
            :>> title = "Set Diagram Banner…";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive";
            :>> menus = "commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        item 'sysml.diagram.hideNodes' : VsCodeCommand {
            doc /* Hide Nodes: command of the SysML category. */
            :>> title = "Hide Nodes";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive || view == sysmlDiagramOutline";
            :>> menus = "view/item/context: 1_diagram@2 when view == sysmlDiagramOutline && viewItem == sysmlOutlineNode; commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        item 'sysml.diagram.fadeNodes' : VsCodeCommand {
            doc /* Fade Nodes: command of the SysML category. */
            :>> title = "Fade Nodes";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive || view == sysmlDiagramOutline";
            :>> menus = "view/item/context: 1_diagram@3 when view == sysmlDiagramOutline && viewItem == sysmlOutlineNode; commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        item 'sysml.diagram.unfadeNodes' : VsCodeCommand {
            doc /* Unfade Nodes: command of the SysML category. */
            :>> title = "Unfade Nodes";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive || view == sysmlDiagramOutline";
            :>> menus = "view/item/context: 1_diagram@4 when view == sysmlDiagramOutline && viewItem == sysmlOutlineNode; commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        item 'sysml.diagram.pinNodes' : VsCodeCommand {
            doc /* Pin Nodes: command of the SysML category. */
            :>> title = "Pin Nodes";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive || view == sysmlDiagramOutline";
            :>> menus = "view/item/context: 1_diagram@5 when view == sysmlDiagramOutline && viewItem == sysmlOutlineNode; commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        item 'sysml.diagram.unpinNodes' : VsCodeCommand {
            doc /* Unpin Nodes: command of the SysML category. */
            :>> title = "Unpin Nodes";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive || view == sysmlDiagramOutline";
            :>> menus = "view/item/context: 1_diagram@6 when view == sysmlDiagramOutline && viewItem == sysmlOutlineNode; commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        item 'sysml.diagram.showHiddenNodes' : VsCodeCommand {
            doc /* Show Hidden Nodes: command of the SysML category. */
            :>> title = "Show Hidden Nodes";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive";
            :>> menus = "commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        item 'sysml.diagram.hideContent' : VsCodeCommand {
            doc /* Hide All Content: command of the SysML category. */
            :>> title = "Hide All Content";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive";
            :>> menus = "commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        item 'sysml.diagram.showValuedContent' : VsCodeCommand {
            doc /* Show Valued Content: command of the SysML category. */
            :>> title = "Show Valued Content";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive";
            :>> menus = "commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        item 'sysml.diagram.resetContent' : VsCodeCommand {
            doc /* Reset Content: command of the SysML category. */
            :>> title = "Reset Content";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive";
            :>> menus = "commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        item 'sysml.diagram.filterNodes' : VsCodeCommand {
            doc /* Filter Nodes…: command of the SysML category. */
            :>> title = "Filter Nodes…";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive";
            :>> menus = "commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        item 'sysml.diagram.exposePackage' : VsCodeCommand {
            doc /* Expose Package…: command of the SysML category. */
            :>> title = "Expose Package…";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive";
            :>> menus = "commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        item 'sysml.diagram.displayPaths' : VsCodeCommand {
            doc /* Display Paths Between Selected Nodes: command of the SysML category. */
            :>> title = "Display Paths Between Selected Nodes";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive";
            :>> menus = "commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        item 'sysml.diagram.toggleIcons' : VsCodeCommand {
            doc /* Toggle Node Icons: command of the SysML category. */
            :>> title = "Toggle Node Icons";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive";
            :>> menus = "commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        item 'sysml.diagram.toggleInherited' : VsCodeCommand {
            doc /* Toggle Inherited Members: command of the SysML category. */
            :>> title = "Toggle Inherited Members";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive";
            :>> menus = "commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        dependency from 'sysml.diagram.showHideParts' to FnExtensionHostDiagram::DiagramEditing::ApplyNodeCommand;
        dependency from 'sysml.diagram.displayRelated' to FnExtensionHostDiagram::DiagramEditing::ApplyNodeCommand;
        dependency from 'sysml.diagram.styleNodes' to FnExtensionHostDiagram::DiagramEditing::StyleDiagramNodes;
        dependency from 'sysml.diagram.setFrame' to FnExtensionHostDiagram::DiagramEditing::StyleDiagramNodes;
        dependency from 'sysml.diagram.setLegend' to FnExtensionHostDiagram::DiagramEditing::StyleDiagramNodes;
        dependency from 'sysml.diagram.setBanner' to FnExtensionHostDiagram::DiagramEditing::StyleDiagramNodes;
        dependency from 'sysml.diagram.hideNodes' to FnExtensionHostDiagram::DiagramEditing::ControlNodeVisibility;
        dependency from 'sysml.diagram.fadeNodes' to FnExtensionHostDiagram::DiagramEditing::ControlNodeVisibility;
        dependency from 'sysml.diagram.unfadeNodes' to FnExtensionHostDiagram::DiagramEditing::ControlNodeVisibility;
        dependency from 'sysml.diagram.pinNodes' to FnExtensionHostDiagram::DiagramEditing::ControlNodeVisibility;
        dependency from 'sysml.diagram.unpinNodes' to FnExtensionHostDiagram::DiagramEditing::ControlNodeVisibility;
        dependency from 'sysml.diagram.showHiddenNodes' to FnExtensionHostDiagram::DiagramEditing::ControlNodeVisibility;
        dependency from 'sysml.diagram.hideContent' to FnExtensionHostDiagram::DiagramEditing::ControlNodeVisibility;
        dependency from 'sysml.diagram.showValuedContent' to FnExtensionHostDiagram::DiagramEditing::ControlNodeVisibility;
        dependency from 'sysml.diagram.resetContent' to FnExtensionHostDiagram::DiagramEditing::ControlNodeVisibility;
        dependency from 'sysml.diagram.filterNodes' to FnExtensionHostDiagram::DiagramEditing::ControlNodeVisibility;
        dependency from 'sysml.diagram.exposePackage' to FnExtensionHostDiagram::DiagramEditing::ControlNodeVisibility;
        dependency from 'sysml.diagram.displayPaths' to FnExtensionHostDiagram::DiagramEditing::ControlNodeVisibility;
        dependency from 'sysml.diagram.toggleIcons' to FnExtensionHostDiagram::DiagramEditing::ControlNodeVisibility;
        dependency from 'sysml.diagram.toggleInherited' to FnExtensionHostDiagram::DiagramEditing::ControlNodeVisibility;
    }
    item def VsCodeDiagramGroupCommands {
        doc /* Commands that group nodes for layout, select alike nodes and copy and paste nodes. */
        @Inventory { surface = "vscode"; }
        item 'sysml.diagram.groupForLayout' : VsCodeCommand {
            doc /* Group for Layout: command of the SysML category. */
            :>> title = "Group for Layout";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive";
            :>> menus = "commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        item 'sysml.diagram.addToGroup' : VsCodeCommand {
            doc /* Add to Group: command of the SysML category. */
            :>> title = "Add to Group";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive";
            :>> menus = "commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        item 'sysml.diagram.removeFromGroup' : VsCodeCommand {
            doc /* Remove from Group: command of the SysML category. */
            :>> title = "Remove from Group";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive";
            :>> menus = "commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        item 'sysml.diagram.ungroup' : VsCodeCommand {
            doc /* Ungroup: command of the SysML category. */
            :>> title = "Ungroup";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive";
            :>> menus = "commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        item 'sysml.diagram.renameGroup' : VsCodeCommand {
            doc /* Rename Group: command of the SysML category. */
            :>> title = "Rename Group";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive";
            :>> menus = "commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        item 'sysml.diagram.setGroupLayout' : VsCodeCommand {
            doc /* Set Group Layout: command of the SysML category. */
            :>> title = "Set Group Layout";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive";
            :>> menus = "commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        item 'sysml.diagram.setLayoutStrategy' : VsCodeCommand {
            doc /* Set Layout Strategy: command of the SysML category. */
            :>> title = "Set Layout Strategy";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive";
            :>> menus = "commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        item 'sysml.diagram.selectSameKind' : VsCodeCommand {
            doc /* Select Nodes of the Same Kind: command of the SysML category. */
            :>> title = "Select Nodes of the Same Kind";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive || view == sysmlDiagramOutline";
            :>> menus = "view/item/context: 2_select@7 when view == sysmlDiagramOutline && viewItem == sysmlOutlineNode; commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        item 'sysml.diagram.selectSameOwner' : VsCodeCommand {
            doc /* Select Nodes of the Same Owner: command of the SysML category. */
            :>> title = "Select Nodes of the Same Owner";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive || view == sysmlDiagramOutline";
            :>> menus = "view/item/context: 2_select@8 when view == sysmlDiagramOutline && viewItem == sysmlOutlineNode; commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        item 'sysml.diagram.copyNodes' : VsCodeCommand {
            doc /* Copy Nodes: command of the SysML category. */
            :>> title = "Copy Nodes";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive || view == sysmlDiagramOutline";
            :>> menus = "view/item/context: 3_clipboard@9 when view == sysmlDiagramOutline && viewItem == sysmlOutlineNode; commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        item 'sysml.diagram.pasteNodes' : VsCodeCommand {
            doc /* Paste Nodes: command of the SysML category. */
            :>> title = "Paste Nodes";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive || view == sysmlDiagramOutline";
            :>> menus = "view/item/context: 3_clipboard@10 when view == sysmlDiagramOutline && viewItem == sysmlOutlineNode; commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        dependency from 'sysml.diagram.groupForLayout' to FnExtensionHostDiagram::DiagramEditing::ManageLayoutGroups;
        dependency from 'sysml.diagram.addToGroup' to FnExtensionHostDiagram::DiagramEditing::ManageLayoutGroups;
        dependency from 'sysml.diagram.removeFromGroup' to FnExtensionHostDiagram::DiagramEditing::ManageLayoutGroups;
        dependency from 'sysml.diagram.ungroup' to FnExtensionHostDiagram::DiagramEditing::ManageLayoutGroups;
        dependency from 'sysml.diagram.renameGroup' to FnExtensionHostDiagram::DiagramEditing::ManageLayoutGroups;
        dependency from 'sysml.diagram.setGroupLayout' to FnExtensionHostDiagram::DiagramEditing::ManageLayoutGroups;
        dependency from 'sysml.diagram.setLayoutStrategy' to FnExtensionHostDiagram::DiagramEditing::ManageLayoutGroups;
        dependency from 'sysml.diagram.selectSameKind' to FnExtensionHostDiagram::DiagramEditing::ControlNodeVisibility;
        dependency from 'sysml.diagram.selectSameOwner' to FnExtensionHostDiagram::DiagramEditing::ControlNodeVisibility;
        dependency from 'sysml.diagram.copyNodes' to FnExtensionHostDiagram::DiagramEditing::CopyPasteDiagramNodes;
        dependency from 'sysml.diagram.pasteNodes' to FnExtensionHostDiagram::DiagramEditing::CopyPasteDiagramNodes;
    }
    item def VsCodeDiagramAlignCommands {
        doc /* Commands that align, distribute, arrange and resize the selected nodes. */
        @Inventory { surface = "vscode"; }
        item 'sysml.diagram.alignLeft' : VsCodeCommand {
            doc /* Align Left: command of the SysML category. */
            :>> title = "Align Left";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive && sysml.diagramSelection >= 2";
            :>> menus = "commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        item 'sysml.diagram.alignRight' : VsCodeCommand {
            doc /* Align Right: command of the SysML category. */
            :>> title = "Align Right";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive && sysml.diagramSelection >= 2";
            :>> menus = "commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        item 'sysml.diagram.alignTop' : VsCodeCommand {
            doc /* Align Top: command of the SysML category. */
            :>> title = "Align Top";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive && sysml.diagramSelection >= 2";
            :>> menus = "commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        item 'sysml.diagram.alignBottom' : VsCodeCommand {
            doc /* Align Bottom: command of the SysML category. */
            :>> title = "Align Bottom";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive && sysml.diagramSelection >= 2";
            :>> menus = "commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        item 'sysml.diagram.alignCenter' : VsCodeCommand {
            doc /* Align Center: command of the SysML category. */
            :>> title = "Align Center";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive && sysml.diagramSelection >= 2";
            :>> menus = "commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        item 'sysml.diagram.alignMiddle' : VsCodeCommand {
            doc /* Align Middle: command of the SysML category. */
            :>> title = "Align Middle";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive && sysml.diagramSelection >= 2";
            :>> menus = "commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        item 'sysml.diagram.distributeHorizontally' : VsCodeCommand {
            doc /* Distribute Horizontally: command of the SysML category. */
            :>> title = "Distribute Horizontally";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive && sysml.diagramSelection >= 3";
            :>> menus = "commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        item 'sysml.diagram.distributeVertically' : VsCodeCommand {
            doc /* Distribute Vertically: command of the SysML category. */
            :>> title = "Distribute Vertically";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive && sysml.diagramSelection >= 3";
            :>> menus = "commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        item 'sysml.diagram.arrangeRow' : VsCodeCommand {
            doc /* Arrange in Row: command of the SysML category. */
            :>> title = "Arrange in Row";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive && sysml.diagramSelection >= 2";
            :>> menus = "commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        item 'sysml.diagram.arrangeColumn' : VsCodeCommand {
            doc /* Arrange in Column: command of the SysML category. */
            :>> title = "Arrange in Column";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive && sysml.diagramSelection >= 2";
            :>> menus = "commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        item 'sysml.diagram.arrangeGrid' : VsCodeCommand {
            doc /* Arrange in Grid: command of the SysML category. */
            :>> title = "Arrange in Grid";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive && sysml.diagramSelection >= 2";
            :>> menus = "commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        item 'sysml.diagram.sameWidth' : VsCodeCommand {
            doc /* Same Width: command of the SysML category. */
            :>> title = "Same Width";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive && sysml.diagramSelection >= 2";
            :>> menus = "commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        item 'sysml.diagram.sameHeight' : VsCodeCommand {
            doc /* Same Height: command of the SysML category. */
            :>> title = "Same Height";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive && sysml.diagramSelection >= 2";
            :>> menus = "commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        item 'sysml.diagram.sameSize' : VsCodeCommand {
            doc /* Same Size: command of the SysML category. */
            :>> title = "Same Size";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive && sysml.diagramSelection >= 2";
            :>> menus = "commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        dependency from 'sysml.diagram.alignLeft' to FnExtensionHostDiagram::DiagramEditing::RunDiagramPageCommand;
        dependency from 'sysml.diagram.alignLeft' to FnDiagramWebview::PointerGestures::AlignAndArrangeNodes;
        dependency from 'sysml.diagram.alignRight' to FnExtensionHostDiagram::DiagramEditing::RunDiagramPageCommand;
        dependency from 'sysml.diagram.alignRight' to FnDiagramWebview::PointerGestures::AlignAndArrangeNodes;
        dependency from 'sysml.diagram.alignTop' to FnExtensionHostDiagram::DiagramEditing::RunDiagramPageCommand;
        dependency from 'sysml.diagram.alignTop' to FnDiagramWebview::PointerGestures::AlignAndArrangeNodes;
        dependency from 'sysml.diagram.alignBottom' to FnExtensionHostDiagram::DiagramEditing::RunDiagramPageCommand;
        dependency from 'sysml.diagram.alignBottom' to FnDiagramWebview::PointerGestures::AlignAndArrangeNodes;
        dependency from 'sysml.diagram.alignCenter' to FnExtensionHostDiagram::DiagramEditing::RunDiagramPageCommand;
        dependency from 'sysml.diagram.alignCenter' to FnDiagramWebview::PointerGestures::AlignAndArrangeNodes;
        dependency from 'sysml.diagram.alignMiddle' to FnExtensionHostDiagram::DiagramEditing::RunDiagramPageCommand;
        dependency from 'sysml.diagram.alignMiddle' to FnDiagramWebview::PointerGestures::AlignAndArrangeNodes;
        dependency from 'sysml.diagram.distributeHorizontally' to FnExtensionHostDiagram::DiagramEditing::RunDiagramPageCommand;
        dependency from 'sysml.diagram.distributeHorizontally' to FnDiagramWebview::PointerGestures::AlignAndArrangeNodes;
        dependency from 'sysml.diagram.distributeVertically' to FnExtensionHostDiagram::DiagramEditing::RunDiagramPageCommand;
        dependency from 'sysml.diagram.distributeVertically' to FnDiagramWebview::PointerGestures::AlignAndArrangeNodes;
        dependency from 'sysml.diagram.arrangeRow' to FnExtensionHostDiagram::DiagramEditing::RunDiagramPageCommand;
        dependency from 'sysml.diagram.arrangeRow' to FnDiagramWebview::PointerGestures::AlignAndArrangeNodes;
        dependency from 'sysml.diagram.arrangeColumn' to FnExtensionHostDiagram::DiagramEditing::RunDiagramPageCommand;
        dependency from 'sysml.diagram.arrangeColumn' to FnDiagramWebview::PointerGestures::AlignAndArrangeNodes;
        dependency from 'sysml.diagram.arrangeGrid' to FnExtensionHostDiagram::DiagramEditing::RunDiagramPageCommand;
        dependency from 'sysml.diagram.arrangeGrid' to FnDiagramWebview::PointerGestures::AlignAndArrangeNodes;
        dependency from 'sysml.diagram.sameWidth' to FnExtensionHostDiagram::DiagramEditing::RunDiagramPageCommand;
        dependency from 'sysml.diagram.sameWidth' to FnDiagramWebview::PointerGestures::AlignAndArrangeNodes;
        dependency from 'sysml.diagram.sameHeight' to FnExtensionHostDiagram::DiagramEditing::RunDiagramPageCommand;
        dependency from 'sysml.diagram.sameHeight' to FnDiagramWebview::PointerGestures::AlignAndArrangeNodes;
        dependency from 'sysml.diagram.sameSize' to FnExtensionHostDiagram::DiagramEditing::RunDiagramPageCommand;
        dependency from 'sysml.diagram.sameSize' to FnDiagramWebview::PointerGestures::AlignAndArrangeNodes;
    }
    item def VsCodeDiagramAspectCommands {
        doc /* Commands that save, apply, clear and delete a named view of a diagram. */
        @Inventory { surface = "vscode"; }
        item 'sysml.diagram.saveAspect' : VsCodeCommand {
            doc /* Save Aspect…: command of the SysML category. */
            :>> title = "Save Aspect…";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive";
            :>> menus = "commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        item 'sysml.diagram.applyAspect' : VsCodeCommand {
            doc /* Apply Aspect…: command of the SysML category. */
            :>> title = "Apply Aspect…";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive";
            :>> menus = "commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        item 'sysml.diagram.clearAspect' : VsCodeCommand {
            doc /* Clear Aspect: command of the SysML category. */
            :>> title = "Clear Aspect";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive";
            :>> menus = "commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        item 'sysml.diagram.deleteAspect' : VsCodeCommand {
            doc /* Delete Aspect…: command of the SysML category. */
            :>> title = "Delete Aspect…";
            :>> category = "SysML";
            :>> enablement = "sysml.diagramActive";
            :>> menus = "commandPalette: (no group) when sysml.diagramActive";
            :>> keybinding = "none";
        }
        dependency from 'sysml.diagram.saveAspect' to FnExtensionHostDiagram::DiagramEditing::ManageDiagramAspects;
        dependency from 'sysml.diagram.applyAspect' to FnExtensionHostDiagram::DiagramEditing::ManageDiagramAspects;
        dependency from 'sysml.diagram.clearAspect' to FnExtensionHostDiagram::DiagramEditing::ManageDiagramAspects;
        dependency from 'sysml.diagram.deleteAspect' to FnExtensionHostDiagram::DiagramEditing::ManageDiagramAspects;
    }
    item def VsCodeProjectCommands {
        doc /* Commands that set up a project and format it. */
        @Inventory { surface = "vscode"; }
        item 'sysml.initProject' : VsCodeCommand {
            doc /* Initialise Project…: command of the SysML category. */
            :>> title = "Initialise Project…";
            :>> category = "SysML";
            :>> enablement = "always";
            :>> menus = "none";
            :>> keybinding = "none";
        }
        item 'sysml.formatProject' : VsCodeCommand {
            doc /* Format Project: command of the SysML category. */
            :>> title = "Format Project";
            :>> category = "SysML";
            :>> enablement = "always";
            :>> menus = "commandPalette: (no group) when sysml.hasModelFiles; view/title: 2_format@1 when view == sysmlModel && sysml.treeFilter != diagrams && sysml.hasModelFiles";
            :>> keybinding = "none";
        }
        item 'sysml.listUnformattedFiles' : VsCodeCommand {
            doc /* List Files to Format: command of the SysML category. */
            :>> title = "List Files to Format";
            :>> category = "SysML";
            :>> enablement = "always";
            :>> menus = "commandPalette: (no group) when sysml.hasModelFiles; view/title: 2_format@2 when view == sysmlModel && sysml.treeFilter != diagrams && sysml.hasModelFiles";
            :>> keybinding = "none";
        }
        dependency from 'sysml.initProject' to FnExtensionHost::Server::InitialiseProjectCommand;
        dependency from 'sysml.formatProject' to FnExtensionHost::Requests::FormatProjectCommand;
        dependency from 'sysml.listUnformattedFiles' to FnExtensionHost::Requests::ListUnformattedFiles;
    }
    item def VsCodeRequirementsAndDodafCommands {
        doc /* Commands that open the requirements editor and its tables and that add libraries and generate the DoDAF document. */
        @Inventory { surface = "vscode"; }
        item 'sysml.openRequirementsEditor' : VsCodeCommand {
            doc /* Open Requirements Editor: command of the SysML category. */
            :>> title = "Open Requirements Editor";
            :>> category = "SysML";
            :>> enablement = "always";
            :>> menus = "view/item/context: requirements@1 when view == sysmlModel && viewItem =~ /^sysmlElement/; explorer/context: navigation@9 when resourceExtname == .sysml";
            :>> keybinding = "none";
        }
        item 'sysml.openConfigurationsTable' : VsCodeCommand {
            doc /* Open Configurations Table: command of the SysML category. */
            :>> title = "Open Configurations Table";
            :>> category = "SysML";
            :>> enablement = "always";
            :>> menus = "view/item/context: requirements@2 when view == sysmlModel && viewItem =~ /^sysmlElement/";
            :>> keybinding = "none";
        }
        item 'sysml.copyDocumentAnnotations' : VsCodeCommand {
            doc /* Copy Document Annotations Library to Workspace: command of the SysML category. */
            :>> title = "Copy Document Annotations Library to Workspace";
            :>> category = "SysML";
            :>> enablement = "always";
            :>> menus = "none";
            :>> keybinding = "none";
        }
        item 'sysml.dodaf.generate' : VsCodeCommand {
            doc /* Generate DoDAF Document: command of the SysML category. */
            :>> title = "Generate DoDAF Document";
            :>> category = "SysML";
            :>> enablement = "always";
            :>> menus = "none";
            :>> keybinding = "none";
        }
        item 'sysml.dodaf.addLibrary' : VsCodeCommand {
            doc /* Add DoDAF Library: command of the SysML category. */
            :>> title = "Add DoDAF Library";
            :>> category = "SysML";
            :>> enablement = "always";
            :>> menus = "none";
            :>> keybinding = "none";
        }
        item 'sysml.nasaSe.addLibrary' : VsCodeCommand {
            doc /* Add NASA SE Library: command of the SysML category. */
            :>> title = "Add NASA SE Library";
            :>> category = "SysML";
            :>> enablement = "always";
            :>> menus = "none";
            :>> keybinding = "none";
        }
        dependency from 'sysml.openRequirementsEditor' to FnExtensionHost::Editor::OpenRequirementsEditor;
        dependency from 'sysml.openConfigurationsTable' to FnExtensionHost::Editor::OpenConfigurationsTable;
        dependency from 'sysml.copyDocumentAnnotations' to FnExtensionHost::Editor::CopyDocumentAnnotations;
        dependency from 'sysml.dodaf.generate' to FnExtensionHost::Generation::RunGenerateCommand;
        dependency from 'sysml.dodaf.addLibrary' to FnExtensionHost::Generation::AddDodafLibrary;
        dependency from 'sysml.nasaSe.addLibrary' to FnExtensionHost::Generation::AddNasaSeLibrary;
    }
    item def VsCodeProjectSettings {
        doc /* Settings of the server, the files of the model, libraries and the project manifest. */
        @Inventory { surface = "vscode"; }
        item 'sysml.server.path' : VsCodeSetting {
            doc /* Path to the sysml binary used by the extension. */
            :>> type = "string";
        }
        item 'sysml.exclude' : VsCodeSetting {
            doc /* Glob patterns (relative to the workspace folder) of .sysml files that are not indexed. */
            :>> type = "array of string";
            :>> defaultValue = "[\"**/node_modules/**\"]";
        }
        item 'sysml.libraryPaths' : VsCodeSetting {
            doc /* Folders that hold SysML library projects (each subfolder with a sysml.toml) that a project can list in [dependencies] by name and version. */
            :>> type = "array of string";
            :>> defaultValue = "[]";
        }
        item 'sysml.project.ignoreManifest' : VsCodeSetting {
            doc /* Ignore sysml.toml project manifests: every .sysml file in the workspace folders is indexed, as in a folder without a manifest. */
            :>> type = "boolean";
            :>> defaultValue = "false";
        }
        item 'sysml.project.separateModels' : VsCodeSetting {
            doc /* When two or more projects (folders with a sysml.toml) are open, keep a separate model for each: equal names do not clash, and a project sees another one only as a dependency in its sysml.toml. */
            :>> type = "boolean";
            :>> defaultValue = "true";
        }
        item 'sysml.libraries.folders' : VsCodeSetting {
            doc /* User library folders: a workspace folder name, or <workspace folder>/<sub folder>. */
            :>> type = "array of string";
            :>> defaultValue = "[]";
        }
        dependency from 'sysml.server.path' to FnExtensionHost::Server::LocateServerBinary;
        dependency from 'sysml.exclude' to FnExtensionHost::Requests::SelectModelFiles;
        dependency from 'sysml.libraryPaths' to FnExtensionHost::Server::PassServerOptions;
        dependency from 'sysml.project.ignoreManifest' to FnExtensionHost::Server::PassServerOptions;
        dependency from 'sysml.project.separateModels' to FnExtensionHost::Server::PassServerOptions;
        dependency from 'sysml.libraries.folders' to FnExtensionHost::Actions::AddLibraryFolder;
        dependency from 'sysml.libraries.folders' to FnExtensionHost::Tree::HideLibraryContent;
    }
    item def VsCodeLanguageSettings {
        doc /* Settings of the editor features of the language server: inlay hints. */
        @Inventory { surface = "vscode"; }
        item 'sysml.inlayHints.inheritedTypes' : VsCodeSetting {
            doc /* Show the type an untyped redefinition or subsetting inherits, for example `part :>> engine;` shows `: Engine`. */
            :>> type = "boolean";
            :>> defaultValue = "true";
        }
        item 'sysml.inlayHints.implicitSpecializations' : VsCodeSetting {
            doc /* Show the library definition a definition implicitly specializes, for example `part def X` shows `:> Parts::Part`. */
            :>> type = "boolean";
            :>> defaultValue = "true";
        }
        item 'sysml.inlayHints.defaultMultiplicities' : VsCodeSetting {
            doc /* Show the multiplicity a usage gets when none is written (`[1]`, or the one it inherits from the feature it redefines). */
            :>> type = "boolean";
            :>> defaultValue = "true";
        }
        item 'sysml.inlayHints.resolvedReferences' : VsCodeSetting {
            doc /* Show the qualified target of a `perform`, `exhibit`, `satisfy`, `allocate` or connection end written with a short name. */
            :>> type = "boolean";
            :>> defaultValue = "true";
        }
        dependency from 'sysml.inlayHints.inheritedTypes' to FnExtensionHost::Server::PassServerOptions;
        dependency from 'sysml.inlayHints.inheritedTypes' to FnLanguageServer::Serving::ShowInlayHints;
        dependency from 'sysml.inlayHints.implicitSpecializations' to FnExtensionHost::Server::PassServerOptions;
        dependency from 'sysml.inlayHints.implicitSpecializations' to FnLanguageServer::Serving::ShowInlayHints;
        dependency from 'sysml.inlayHints.defaultMultiplicities' to FnExtensionHost::Server::PassServerOptions;
        dependency from 'sysml.inlayHints.defaultMultiplicities' to FnLanguageServer::Serving::ShowInlayHints;
        dependency from 'sysml.inlayHints.resolvedReferences' to FnExtensionHost::Server::PassServerOptions;
        dependency from 'sysml.inlayHints.resolvedReferences' to FnLanguageServer::Serving::ShowInlayHints;
    }
    item def VsCodeDiagramSettings {
        doc /* Settings of the diagram editor and its lint. */
        @Inventory { surface = "vscode"; }
        item 'sysml.diagram.imageTheme' : VsCodeSetting {
            doc /* Theme of images saved or copied from a diagram: a fixed light theme, or the editor's current theme. */
            :>> type = "string one of [\"light\",\"editor\"]";
            :>> defaultValue = "light";
        }
        item 'sysml.diagram.quickHandles' : VsCodeSetting {
            doc /* Whether a new diagram shows the quick handles that start a line from an element, on the selected element only. */
            :>> type = "boolean";
            :>> defaultValue = "true";
        }
        item 'sysml.diagram.zoomDetail' : VsCodeSetting {
            doc /* Whether a diagram zoomed out so far that names would be smaller than about 7 px hides compartments, descriptions and labels and draws the names larger inside the same boxes. */
            :>> type = "boolean";
            :>> defaultValue = "true";
        }
        item 'sysml.diagram.focusSelected' : VsCodeSetting {
            doc /* Whether a diagram opens with Focus on Selected Element on: the selected elements, their lines and the other ends stay as drawn and the rest is dimmed (not in the high contrast themes). */
            :>> type = "boolean";
            :>> defaultValue = "false";
        }
        item 'sysml.diagram.maxElements' : VsCodeSetting {
            doc /* A diagram that shows more elements than this gets a warning in the Problems panel and in sysml_validate. */
            :>> type = "number";
            :>> defaultValue = "20";
        }
        item 'sysml.diagram.lint.crossings' : VsCodeSetting {
            doc /* Severity of the Problems entry for lines that cross in a diagram (one entry per diagram, measured while the diagram is open). */
            :>> type = "string one of [\"off\",\"info\",\"warning\"]";
            :>> defaultValue = "warning";
        }
        item 'sysml.diagram.lint.crossingsMin' : VsCodeSetting {
            doc /* The least number of line crossings in a diagram that raises the crossings entry. */
            :>> type = "number";
            :>> defaultValue = "1";
        }
        dependency from 'sysml.diagram.imageTheme' to FnExtensionHostDiagram::DiagramEditing::SaveDiagramAsImage;
        dependency from 'sysml.diagram.quickHandles' to FnExtensionHostDiagram::DiagramEditing::CreateNewDiagram;
        dependency from 'sysml.diagram.zoomDetail' to FnExtensionHostDiagram::DiagramEditing::OpenDiagramEditor;
        dependency from 'sysml.diagram.focusSelected' to FnExtensionHostDiagram::DiagramEditing::OpenDiagramEditor;
        dependency from 'sysml.diagram.maxElements' to FnExtensionHostDiagram::Lint::LintDiagram;
        dependency from 'sysml.diagram.lint.crossings' to FnExtensionHostDiagram::Lint::LintDiagram;
        dependency from 'sysml.diagram.lint.crossingsMin' to FnExtensionHostDiagram::Lint::LintDiagram;
    }
    item def VsCodeTreeSettings {
        doc /* Settings of the Model tree. */
        @Inventory { surface = "vscode"; }
        item 'sysml.tree.sort' : VsCodeSetting {
            doc /* Order of the members in the model tree. */
            :>> type = "string one of [\"source\",\"alphabetical\"]";
            :>> defaultValue = "source";
        }
        item 'sysml.tree.qualifiedNames' : VsCodeSetting {
            doc /* Show qualified names (A::B::c) as the labels in the model tree. */
            :>> type = "boolean";
            :>> defaultValue = "false";
        }
        item 'sysml.tree.relations' : VsCodeSetting {
            doc /* Add a Relations branch to each element that declares relationships (types, specializations, subsettings, redefinitions, references, connection ends). */
            :>> type = "boolean";
            :>> defaultValue = "false";
        }
        item 'sysml.tree.structure' : VsCodeSetting {
            doc /* Add structure branches to each element in the model tree: specializations and usages of a definition, the type chain and inherited features of a usage, and the elements that reference it or that it references. */
            :>> type = "boolean";
            :>> defaultValue = "false";
        }
        item 'sysml.tree.selectInDiagrams' : VsCodeSetting {
            doc /* Selecting an element in the model tree also selects its node in every open diagram that shows it. */
            :>> type = "boolean";
            :>> defaultValue = "true";
        }
        item 'sysml.tree.showMemberships' : VsCodeSetting {
            doc /* Show import and expose statements (memberships) as items in the model tree. */
            :>> type = "boolean";
            :>> defaultValue = "false";
        }
        item 'sysml.tree.showStandardLibraries' : VsCodeSetting {
            doc /* List the standard library under a read-only Libraries category in the model tree. */
            :>> type = "boolean";
            :>> defaultValue = "false";
        }
        item 'sysml.tree.showUserLibraries' : VsCodeSetting {
            doc /* List the folders of sysml.libraries.folders under the Libraries category. */
            :>> type = "boolean";
            :>> defaultValue = "true";
        }
        item 'sysml.tree.showRootNamespaces' : VsCodeSetting {
            doc /* Show anonymous root namespaces of a file in the model tree. */
            :>> type = "boolean";
            :>> defaultValue = "true";
        }
        item 'sysml.tree.followCursor' : VsCodeSetting {
            doc /* Reveal and select the tree node for the declaration under the text cursor. */
            :>> type = "boolean";
            :>> defaultValue = "true";
        }
        item 'sysml.tree.expressionInternals' : VsCodeSetting {
            doc /* Add the names an expression mentions (attribute value, constraint, guard) to the Relations branch of its element. */
            :>> type = "boolean";
            :>> defaultValue = "false";
        }
        dependency from 'sysml.tree.sort' to FnExtensionHost::Tree::BuildModelTree;
        dependency from 'sysml.tree.sort' to FnExtensionHost::Tree::FilterModelTree;
        dependency from 'sysml.tree.qualifiedNames' to FnExtensionHost::Tree::BuildModelTree;
        dependency from 'sysml.tree.qualifiedNames' to FnExtensionHost::Tree::FilterModelTree;
        dependency from 'sysml.tree.relations' to FnExtensionHost::Tree::BuildModelTree;
        dependency from 'sysml.tree.relations' to FnExtensionHost::Tree::FilterModelTree;
        dependency from 'sysml.tree.structure' to FnExtensionHost::Tree::BuildModelTree;
        dependency from 'sysml.tree.structure' to FnExtensionHost::Tree::FilterModelTree;
        dependency from 'sysml.tree.selectInDiagrams' to FnExtensionHost::Tree::BuildModelTree;
        dependency from 'sysml.tree.selectInDiagrams' to FnExtensionHost::Tree::FilterModelTree;
        dependency from 'sysml.tree.showMemberships' to FnExtensionHost::Tree::BuildModelTree;
        dependency from 'sysml.tree.showMemberships' to FnExtensionHost::Tree::FilterModelTree;
        dependency from 'sysml.tree.showStandardLibraries' to FnExtensionHost::Tree::BuildModelTree;
        dependency from 'sysml.tree.showStandardLibraries' to FnExtensionHost::Tree::FilterModelTree;
        dependency from 'sysml.tree.showUserLibraries' to FnExtensionHost::Tree::BuildModelTree;
        dependency from 'sysml.tree.showUserLibraries' to FnExtensionHost::Tree::FilterModelTree;
        dependency from 'sysml.tree.showRootNamespaces' to FnExtensionHost::Tree::BuildModelTree;
        dependency from 'sysml.tree.showRootNamespaces' to FnExtensionHost::Tree::FilterModelTree;
        dependency from 'sysml.tree.followCursor' to FnExtensionHost::Tree::FollowCursorInTree;
        dependency from 'sysml.tree.followCursor' to FnExtensionHostDiagram::DiagramEditing::FollowSelectionIntoTree;
        dependency from 'sysml.tree.expressionInternals' to FnExtensionHost::Tree::BuildModelTree;
        dependency from 'sysml.tree.expressionInternals' to FnExtensionHost::Tree::FilterModelTree;
    }
    item def VsCodeAgentSettings {
        doc /* Settings that let agents use and drive the editor. */
        @Inventory { surface = "vscode"; }
        item 'sysml.agent.channels' : VsCodeSetting {
            doc /* How AI agents reach the SysML tools. */
            :>> type = "string one of [\"both\",\"mcp\",\"lmTools\"]";
            :>> defaultValue = "both";
        }
        item 'sysml.agent.tutor' : VsCodeSetting {
            doc /* . */
            :>> type = "boolean";
            :>> defaultValue = "false";
        }
        item 'sysml.agent.uiControl' : VsCodeSetting {
            doc /* . */
            :>> type = "boolean";
            :>> defaultValue = "false";
        }
        dependency from 'sysml.agent.channels' to FnMcpServer::AgentHosting::RegisterAgentChannels;
        dependency from 'sysml.agent.tutor' to FnMcpServer::UiTools::GateUiControl;
        dependency from 'sysml.agent.uiControl' to FnMcpServer::AgentHosting::DriveEditorUi;
        dependency from 'sysml.agent.uiControl' to FnMcpServer::UiTools::GateUiControl;
    }
    item def VsCodeViews {
        doc /* The views of the SysML activity bar, the container that holds them and the text of an empty view. */
        @Inventory { surface = "vscode"; }
        item 'sysmlSearch' : VsCodeView {
            doc /* The Search view in the SysML activity bar. */
            :>> name = "Search";
            :>> type = "webview";
            :>> container = "sysml";
            :>> initialSize = "1";
            :>> condition = "always";
        }
        item 'sysmlModel' : VsCodeView {
            doc /* The SysML Model view in the SysML activity bar. */
            :>> name = "SysML Model";
            :>> type = "tree";
            :>> container = "sysml";
            :>> initialSize = "12";
            :>> condition = "always";
        }
        item 'sysmlDiagramOutline' : VsCodeView {
            doc /* The Diagram Outline view in the SysML activity bar. */
            :>> name = "Diagram Outline";
            :>> type = "tree";
            :>> container = "sysml";
            :>> initialSize = "8";
            :>> condition = "sysml.diagramVisible";
        }
        item 'sysmlProperties' : VsCodeView {
            doc /* The Properties view in the SysML activity bar. */
            :>> name = "Properties";
            :>> type = "webview";
            :>> container = "sysml";
            :>> initialSize = "8";
            :>> condition = "always";
        }
        item 'sysml' : VsCodeView {
            doc /* The SysML activity bar container that holds the views. */
            :>> name = "SysML";
            :>> type = "activity bar container";
            :>> container = "activity bar";
            :>> condition = "always";
        }
        item 'viewsWelcome sysmlModel' : VsCodeView {
            doc /* The text shown in the sysmlModel view when workspaceFolderCount == 0. */
            :>> name = "sysmlModel";
            :>> type = "welcome text";
            :>> container = "sysml";
            :>> condition = "workspaceFolderCount == 0";
        }
        dependency from 'sysmlSearch' to FnExtensionHost::Sidebar::SearchTree;
        dependency from 'sysmlModel' to FnExtensionHost::Tree::BuildModelTree;
        dependency from 'sysmlDiagramOutline' to FnExtensionHost::Sidebar::ShowDiagramOutline;
        dependency from 'sysmlProperties' to FnExtensionHost::Sidebar::ShowPropertiesPanel;
        dependency from 'sysml' to FnExtensionHost::Lifecycle::DeclareContributions;
        dependency from 'viewsWelcome sysmlModel' to FnExtensionHost::Lifecycle::DeclareContributions;
    }
    item def VsCodeEditors {
        doc /* The custom editors of the extension. */
        @Inventory { surface = "vscode"; }
        item 'sysml.diagram' : VsCodeEditor {
            doc /* The SysML Diagram editor opens *.sysmld files. */
            :>> displayName = "SysML Diagram";
            :>> selector = "*.sysmld";
            :>> priority = "default";
        }
        dependency from 'sysml.diagram' to FnExtensionHostDiagram::DiagramEditing::OpenDiagramEditor;
    }
    item def VsCodeMenuGroups {
        doc /* The menu groups the extension adds to VS Code menus, with their commands and conditions. */
        @Inventory { surface = "vscode"; }
        item 'editor/title navigation' : VsCodeMenuGroup {
            doc /* The navigation group of the editor/title menu, with 2 commands. */
            :>> location = "editor/title";
            :>> group = "navigation";
            :>> count = "2";
            :>> commands = "sysml.diagram.back when activeCustomEditorId == sysml.diagram [1]; sysml.diagram.forward when activeCustomEditorId == sysml.diagram [2]";
            :>> conditions = "activeCustomEditorId == sysml.diagram";
        }
        item 'view/item/context 1_diagram' : VsCodeMenuGroup {
            doc /* The 1_diagram group of the view/item/context menu, with 7 commands. */
            :>> location = "view/item/context";
            :>> group = "1_diagram";
            :>> count = "7";
            :>> commands = "sysml.diagram.showHideParts when view == sysmlDiagramOutline && viewItem == sysmlOutlineNode [0]; sysml.diagram.displayRelated when view == sysmlDiagramOutline && viewItem == sysmlOutlineNode [1]; sysml.diagram.hideNodes when view == sysmlDiagramOutline && viewItem == sysmlOutlineNode [2]; sysml.diagram.fadeNodes when view == sysmlDiagramOutline && viewItem == sysmlOutlineNode [3]; sysml.diagram.unfadeNodes when view == sysmlDiagramOutline && viewItem == sysmlOutlineNode [4]; sysml.diagram.pinNodes when view == sysmlDiagramOutline && viewItem == sysmlOutlineNode [5]; sysml.diagram.unpinNodes when view == sysmlDiagramOutline && viewItem == sysmlOutlineNode [6]";
            :>> conditions = "view == sysmlDiagramOutline && viewItem == sysmlOutlineNode";
        }
        item 'view/item/context 2_select' : VsCodeMenuGroup {
            doc /* The 2_select group of the view/item/context menu, with 2 commands. */
            :>> location = "view/item/context";
            :>> group = "2_select";
            :>> count = "2";
            :>> commands = "sysml.diagram.selectSameKind when view == sysmlDiagramOutline && viewItem == sysmlOutlineNode [7]; sysml.diagram.selectSameOwner when view == sysmlDiagramOutline && viewItem == sysmlOutlineNode [8]";
            :>> conditions = "view == sysmlDiagramOutline && viewItem == sysmlOutlineNode";
        }
        item 'view/item/context 3_clipboard' : VsCodeMenuGroup {
            doc /* The 3_clipboard group of the view/item/context menu, with 2 commands. */
            :>> location = "view/item/context";
            :>> group = "3_clipboard";
            :>> count = "2";
            :>> commands = "sysml.diagram.copyNodes when view == sysmlDiagramOutline && viewItem == sysmlOutlineNode [9]; sysml.diagram.pasteNodes when view == sysmlDiagramOutline && viewItem == sysmlOutlineNode [10]";
            :>> conditions = "view == sysmlDiagramOutline && viewItem == sysmlOutlineNode";
        }
        item 'view/item/context navigation' : VsCodeMenuGroup {
            doc /* The navigation group of the view/item/context menu, with 1 commands. */
            :>> location = "view/item/context";
            :>> group = "navigation";
            :>> count = "1";
            :>> commands = "sysml.goToDefinition when view == sysmlModel && viewItem =~ /^sysmlElement/";
            :>> conditions = "view == sysmlModel && viewItem =~ /^sysmlElement/";
        }
        item 'view/item/context diagram' : VsCodeMenuGroup {
            doc /* The diagram group of the view/item/context menu, with 6 commands. */
            :>> location = "view/item/context";
            :>> group = "diagram";
            :>> count = "6";
            :>> commands = "sysml.newDiagram when view == sysmlModel && viewItem =~ /^sysmlElement/ [1]; sysml.newDiagram when view == sysmlModel && viewItem =~ /^sysml(Library)?File$/ [1]; sysml.diagram.openInside when view == sysmlModel && viewItem =~ /^sysmlElement/ [1]; sysml.showInDiagram when view == sysmlModel && viewItem =~ /^sysmlElement/ [2]; sysml.shownIn when view == sysmlModel && viewItem =~ /^sysmlElement/ [3]; sysml.addToActiveDiagram when view == sysmlModel && viewItem =~ /^sysmlElement/ && sysml.diagramActive [3]";
            :>> conditions = "view == sysmlModel && viewItem =~ /^sysml(Library)?File$/ | view == sysmlModel && viewItem =~ /^sysmlElement/ | view == sysmlModel && viewItem =~ /^sysmlElement/ && sysml.diagramActive";
        }
        item 'view/item/context search' : VsCodeMenuGroup {
            doc /* The search group of the view/item/context menu, with 1 commands. */
            :>> location = "view/item/context";
            :>> group = "search";
            :>> count = "1";
            :>> commands = "sysml.searchUnder when view == sysmlModel && viewItem =~ /^sysmlElement/ [1]";
            :>> conditions = "view == sysmlModel && viewItem =~ /^sysmlElement/";
        }
        item 'view/item/context edit' : VsCodeMenuGroup {
            doc /* The edit group of the view/item/context menu, with 17 commands. */
            :>> location = "view/item/context";
            :>> group = "edit";
            :>> count = "17";
            :>> commands = "sysml.tree.addChild when view == sysmlModel && viewItem =~ /^sysmlElement(Redefinable)?$/ [1]; sysml.tree.rename when view == sysmlModel && viewItem =~ /^sysmlElement(Redefinable)?$/ [2]; sysml.tree.convert when view == sysmlModel && viewItem =~ /^sysmlElement(Redefinable)?$/ [2.1]; sysml.tree.redefine when view == sysmlModel && viewItem == sysmlElementRedefinable [2.15]; sysml.tree.replaceReference when view == sysmlModel && viewItem =~ /^sysmlElement(Redefinable)?$/ [2.2]; sysml.tree.setType when view == sysmlModel && viewItem =~ /^sysmlElement(Redefinable)?$/ [2.3]; sysml.tree.reverse when view == sysmlModel && viewItem =~ /^sysmlElement(Redefinable)?$/ [2.3]; sysml.tree.createRelationship when view == sysmlModel && viewItem =~ /^sysmlElement(Redefinable)?$/ [2.4]; sysml.tree.duplicate when view == sysmlModel && viewItem =~ /^sysmlElement(Redefinable)?$/ [2.9]; sysml.tree.exportPackage when view == sysmlModel && viewItem =~ /^sysmlElement(Redefinable)?$/ [2.95]; sysml.tree.importPackage when view == sysmlModel && viewItem =~ /^sysmlElement(Redefinable)?$/ [2.96]; sysml.tree.newFromTemplate when view == sysmlModel && viewItem =~ /^sysmlFolder/ && sysml.treeFilter != diagrams [1.5]; sysml.tree.delete when view == sysmlModel && viewItem =~ /^sysmlElement(Redefinable)?$/ [3]; sysml.tree.deleteFile when view == sysmlModel && viewItem == sysmlFile [1]; sysml.tree.newFile when view == sysmlModel && viewItem =~ /^sysmlFolder/ && sysml.treeFilter != diagrams [1]; sysml.tree.newFolder when view == sysmlModel && viewItem =~ /^sysmlFolder/ && sysml.treeFilter != diagrams [2]; sysml.tree.editExpression when view == sysmlModel && viewItem =~ /^sysmlElement(Redefinable)?$/ [2.8]";
            :>> conditions = "view == sysmlModel && viewItem == sysmlElementRedefinable | view == sysmlModel && viewItem == sysmlFile | view == sysmlModel && viewItem =~ /^sysmlElement(Redefinable)?$/ | view == sysmlModel && viewItem =~ /^sysmlFolder/ && sysml.treeFilter != diagrams";
        }
        item 'view/item/context library' : VsCodeMenuGroup {
            doc /* The library group of the view/item/context menu, with 1 commands. */
            :>> location = "view/item/context";
            :>> group = "library";
            :>> count = "1";
            :>> commands = "sysml.libraries.addFolder when view == sysmlModel && viewItem == sysmlFolder [1]";
            :>> conditions = "view == sysmlModel && viewItem == sysmlFolder";
        }
        item 'view/item/context requirements' : VsCodeMenuGroup {
            doc /* The requirements group of the view/item/context menu, with 2 commands. */
            :>> location = "view/item/context";
            :>> group = "requirements";
            :>> count = "2";
            :>> commands = "sysml.openRequirementsEditor when view == sysmlModel && viewItem =~ /^sysmlElement/ [1]; sysml.openConfigurationsTable when view == sysmlModel && viewItem =~ /^sysmlElement/ [2]";
            :>> conditions = "view == sysmlModel && viewItem =~ /^sysmlElement/";
        }
        item 'commandPalette (no group)' : VsCodeMenuGroup {
            doc /* The (no group) group of the commandPalette menu, with 90 commands. */
            :>> location = "commandPalette";
            :>> group = "(no group)";
            :>> count = "90";
            :>> commands = "sysml.formatProject when sysml.hasModelFiles; sysml.listUnformattedFiles when sysml.hasModelFiles; sysml.tree.openRelated when false; sysml.goToDefinition when false; sysml.showInDiagram when false; sysml.shownIn when false; sysml.searchUnder when false; sysml.addToActiveDiagram when false; sysml.diagram.autoLayout when sysml.diagramActive; sysml.diagram.showHideParts when sysml.diagramActive; sysml.diagram.displayRelated when sysml.diagramActive; sysml.diagram.styleNodes when sysml.diagramActive; sysml.diagram.setFrame when sysml.diagramActive; sysml.diagram.setLegend when sysml.diagramActive; sysml.diagram.setBanner when sysml.diagramActive; sysml.diagram.hideNodes when sysml.diagramActive; sysml.diagram.fadeNodes when sysml.diagramActive; sysml.diagram.unfadeNodes when sysml.diagramActive; sysml.diagram.groupForLayout when sysml.diagramActive; sysml.diagram.addToGroup when sysml.diagramActive; sysml.diagram.removeFromGroup when sysml.diagramActive; sysml.diagram.ungroup when sysml.diagramActive; sysml.diagram.renameGroup when sysml.diagramActive; sysml.diagram.setGroupLayout when sysml.diagramActive; sysml.diagram.setLayoutStrategy when sysml.diagramActive; sysml.diagram.pinNodes when sysml.diagramActive; sysml.diagram.unpinNodes when sysml.diagramActive; sysml.diagram.showHiddenNodes when sysml.diagramActive; sysml.diagram.hideContent when sysml.diagramActive; sysml.diagram.showValuedContent when sysml.diagramActive; sysml.diagram.resetContent when sysml.diagramActive; sysml.diagram.filterNodes when sysml.diagramActive; sysml.diagram.exposePackage when sysml.diagramActive; sysml.diagram.displayPaths when sysml.diagramActive; sysml.diagram.toggleIcons when sysml.diagramActive; sysml.diagram.toggleInherited when sysml.diagramActive; sysml.diagram.selectSameKind when sysml.diagramActive; sysml.diagram.selectSameOwner when sysml.diagramActive; sysml.diagram.copyNodes when sysml.diagramActive; sysml.diagram.pasteNodes when sysml.diagramActive; sysml.tree.addChild when false; sysml.tree.rename when false; sysml.tree.convert when false; sysml.tree.redefine when false; sysml.tree.replaceReference when false; sysml.tree.setType when false; sysml.tree.reverse when false; sysml.tree.createRelationship when false; sysml.tree.duplicate when false; sysml.libraries.addFolder when workspaceFolderCount > 0; sysml.tree.delete when false; sysml.tree.deleteFile when false; sysml.diagram.duplicate when sysml.diagramActive; sysml.diagram.deleteImpact when sysml.diagramActive; sysml.diagram.deleteFromModel when sysml.diagramActive; sysml.tree.newFile when sysml.treeFilter != diagrams; sysml.tree.newFolder when sysml.treeFilter != diagrams; sysml.diagram.alignLeft when sysml.diagramActive; sysml.diagram.alignRight when sysml.diagramActive; sysml.diagram.alignTop when sysml.diagramActive; sysml.diagram.alignBottom when sysml.diagramActive; sysml.diagram.alignCenter when sysml.diagramActive; sysml.diagram.alignMiddle when sysml.diagramActive; sysml.diagram.distributeHorizontally when sysml.diagramActive; sysml.diagram.distributeVertically when sysml.diagramActive; sysml.diagram.arrangeRow when sysml.diagramActive; sysml.diagram.arrangeColumn when sysml.diagramActive; sysml.diagram.arrangeGrid when sysml.diagramActive; sysml.diagram.sameWidth when sysml.diagramActive; sysml.diagram.sameHeight when sysml.diagramActive; sysml.diagram.sameSize when sysml.diagramActive; sysml.diagram.toggleSnap when sysml.diagramActive; sysml.diagram.toggleHelperLines when sysml.diagramActive; sysml.diagram.toggleFocus when sysml.diagramActive; sysml.diagram.toggleZoomDetail when sysml.diagramActive; sysml.diagram.togglePalette when sysml.diagramActive; sysml.diagram.toggleProperties when sysml.diagramActive; sysml.diagram.showShortcuts when sysml.diagramActive; sysml.diagram.toggleLegend when sysml.diagramActive; sysml.diagram.toggleSwimlanes when sysml.diagramActive; sysml.diagram.saveImage when sysml.diagramActive; sysml.diagram.goUp when sysml.diagramActive; sysml.diagram.back when sysml.diagramActive; sysml.diagram.forward when sysml.diagramActive; sysml.diagram.copyImage when sysml.diagramActive; sysml.diagram.saveAspect when sysml.diagramActive; sysml.diagram.applyAspect when sysml.diagramActive; sysml.diagram.clearAspect when sysml.diagramActive; sysml.diagram.deleteAspect when sysml.diagramActive; sysml.tree.editExpression when false";
            :>> conditions = "false | sysml.diagramActive | sysml.hasModelFiles | sysml.treeFilter != diagrams | workspaceFolderCount > 0";
        }
        item 'explorer/context navigation' : VsCodeMenuGroup {
            doc /* The navigation group of the explorer/context menu, with 2 commands. */
            :>> location = "explorer/context";
            :>> group = "navigation";
            :>> count = "2";
            :>> commands = "sysml.newDiagram when resourceExtname == .sysml [8]; sysml.openRequirementsEditor when resourceExtname == .sysml [9]";
            :>> conditions = "resourceExtname == .sysml";
        }
        item 'view/title 1_edit' : VsCodeMenuGroup {
            doc /* The 1_edit group of the view/title menu, with 1 commands. */
            :>> location = "view/title";
            :>> group = "1_edit";
            :>> count = "1";
            :>> commands = "sysml.findReplace when view == sysmlModel && sysml.treeFilter != diagrams [1]";
            :>> conditions = "view == sysmlModel && sysml.treeFilter != diagrams";
        }
        item 'view/title 2_format' : VsCodeMenuGroup {
            doc /* The 2_format group of the view/title menu, with 2 commands. */
            :>> location = "view/title";
            :>> group = "2_format";
            :>> count = "2";
            :>> commands = "sysml.formatProject when view == sysmlModel && sysml.treeFilter != diagrams && sysml.hasModelFiles [1]; sysml.listUnformattedFiles when view == sysmlModel && sysml.treeFilter != diagrams && sysml.hasModelFiles [2]";
            :>> conditions = "view == sysmlModel && sysml.treeFilter != diagrams && sysml.hasModelFiles";
        }
        item 'view/title navigation' : VsCodeMenuGroup {
            doc /* The navigation group of the view/title menu, with 7 commands. */
            :>> location = "view/title";
            :>> group = "navigation";
            :>> count = "7";
            :>> commands = "sysml.tree.newFile when view == sysmlModel && sysml.treeFilter != diagrams [1]; sysml.tree.newFolder when view == sysmlModel && sysml.treeFilter != diagrams [2]; sysml.tree.refresh when view == sysmlModel [3]; sysml.tree.changeView when view == sysmlModel [101]; sysml.search.previous when view == sysmlModel && sysml.searchActive [103]; sysml.search.next when view == sysmlModel && sysml.searchActive [104]; sysml.tree.clearSearch when view == sysmlModel && sysml.searchActive [102]";
            :>> conditions = "view == sysmlModel | view == sysmlModel && sysml.searchActive | view == sysmlModel && sysml.treeFilter != diagrams";
        }
        dependency from 'editor/title navigation' to FnExtensionHost::Lifecycle::DeclareContributions;
        dependency from 'view/item/context 1_diagram' to FnExtensionHost::Lifecycle::DeclareContributions;
        dependency from 'view/item/context 2_select' to FnExtensionHost::Lifecycle::DeclareContributions;
        dependency from 'view/item/context 3_clipboard' to FnExtensionHost::Lifecycle::DeclareContributions;
        dependency from 'view/item/context navigation' to FnExtensionHost::Lifecycle::DeclareContributions;
        dependency from 'view/item/context diagram' to FnExtensionHost::Lifecycle::DeclareContributions;
        dependency from 'view/item/context search' to FnExtensionHost::Lifecycle::DeclareContributions;
        dependency from 'view/item/context edit' to FnExtensionHost::Lifecycle::DeclareContributions;
        dependency from 'view/item/context library' to FnExtensionHost::Lifecycle::DeclareContributions;
        dependency from 'view/item/context requirements' to FnExtensionHost::Lifecycle::DeclareContributions;
        dependency from 'commandPalette (no group)' to FnExtensionHost::Lifecycle::DeclareContributions;
        dependency from 'explorer/context navigation' to FnExtensionHost::Lifecycle::DeclareContributions;
        dependency from 'view/title 1_edit' to FnExtensionHost::Lifecycle::DeclareContributions;
        dependency from 'view/title 2_format' to FnExtensionHost::Lifecycle::DeclareContributions;
        dependency from 'view/title navigation' to FnExtensionHost::Lifecycle::DeclareContributions;
    }
    item def VsCodeKeybindings {
        doc /* The keyboard shortcuts of the extension. */
        @Inventory { surface = "vscode"; }
        item 'f2 sysml.tree.rename' : VsCodeKeybinding {
            doc /* The key f2 runs sysml.tree.rename. */
            :>> key = "f2";
            :>> mac = "f2";
            :>> command = "sysml.tree.rename";
            :>> condition = "focusedView == sysmlModel";
        }
        item 'ctrl+d sysml.tree.duplicate' : VsCodeKeybinding {
            doc /* The key ctrl+d runs sysml.tree.duplicate. */
            :>> key = "ctrl+d";
            :>> mac = "cmd+d";
            :>> command = "sysml.tree.duplicate";
            :>> condition = "focusedView == sysmlModel";
        }
        item 'alt+delete sysml.diagram.deleteImpact' : VsCodeKeybinding {
            doc /* The key alt+delete runs sysml.diagram.deleteImpact. */
            :>> key = "alt+delete";
            :>> mac = "alt+delete";
            :>> command = "sysml.diagram.deleteImpact";
            :>> condition = "sysml.diagramActive && activeCustomEditorId == sysml.diagram";
        }
        dependency from 'f2 sysml.tree.rename' to FnExtensionHost::Applying::RenameElementCommand;
        dependency from 'ctrl+d sysml.tree.duplicate' to FnExtensionHost::Applying::DuplicateElementsCommand;
        dependency from 'alt+delete sysml.diagram.deleteImpact' to FnExtensionHost::Applying::ShowDeleteImpactCommand;
    }
    item def VsCodeLanguages {
        doc /* The languages and syntax grammars of the extension. */
        @Inventory { surface = "vscode"; }
        item 'language sysml' : VsCodeLanguage {
            doc /* The SysML v2 language for .sysml files. */
            :>> id = "sysml";
            :>> aliases = "SysML v2, SysML";
            :>> extensions = ".sysml";
            :>> configuration = "./language-configuration.json";
        }
        item 'language kerml' : VsCodeLanguage {
            doc /* The KerML language for .kerml files. */
            :>> id = "kerml";
            :>> aliases = "KerML";
            :>> extensions = ".kerml";
            :>> configuration = "./language-configuration.json";
        }
        item 'language sysmld' : VsCodeLanguage {
            doc /* The SysML Diagram language for .sysmld files. */
            :>> id = "sysmld";
            :>> aliases = "SysML Diagram";
            :>> extensions = ".sysmld";
            :>> configuration = "(none)";
        }
        item 'grammar source.sysml' : VsCodeLanguage {
            doc /* The TextMate grammar that colours sysml text. */
            :>> id = "sysml";
            :>> aliases = "source.sysml";
            :>> configuration = "./syntaxes/sysml.tmLanguage.json";
        }
        item 'grammar source.kerml' : VsCodeLanguage {
            doc /* The TextMate grammar that colours kerml text. */
            :>> id = "kerml";
            :>> aliases = "source.kerml";
            :>> configuration = "./syntaxes/kerml.tmLanguage.json";
        }
        item 'grammar source.sysmld' : VsCodeLanguage {
            doc /* The TextMate grammar that colours sysmld text. */
            :>> id = "sysmld";
            :>> aliases = "source.sysmld";
            :>> configuration = "./syntaxes/sysmld.tmLanguage.json";
        }
        dependency from 'language sysml' to FnExtensionHost::Lifecycle::HighlightSyntax;
        dependency from 'language sysml' to FnExtensionHost::Lifecycle::DeclareContributions;
        dependency from 'language kerml' to FnExtensionHost::Lifecycle::HighlightSyntax;
        dependency from 'language kerml' to FnExtensionHost::Lifecycle::DeclareContributions;
        dependency from 'language sysmld' to FnExtensionHost::Lifecycle::HighlightSyntax;
        dependency from 'language sysmld' to FnExtensionHost::Lifecycle::DeclareContributions;
        dependency from 'grammar source.sysml' to FnExtensionHost::Lifecycle::HighlightSyntax;
        dependency from 'grammar source.sysml' to FnExtensionHost::Lifecycle::DeclareContributions;
        dependency from 'grammar source.kerml' to FnExtensionHost::Lifecycle::HighlightSyntax;
        dependency from 'grammar source.kerml' to FnExtensionHost::Lifecycle::DeclareContributions;
        dependency from 'grammar source.sysmld' to FnExtensionHost::Lifecycle::HighlightSyntax;
        dependency from 'grammar source.sysmld' to FnExtensionHost::Lifecycle::DeclareContributions;
    }
    item def VsCodeWalkthroughs {
        doc /* The guided walkthroughs of the Get Started page. */
        @Inventory { surface = "vscode"; }
        item 'sysml.firstSteps' : VsCodeWalkthrough {
            doc /* Find your way around the model tree, create a file and open the requirements editor. */
            :>> title = "SysML: First Steps";
            :>> steps = "tree: Browse the model tree; newFile: Create a file; requirements: Open the requirements editor";
            :>> stepCount = "3";
        }
        item 'sysml.diagramBasics' : VsCodeWalkthrough {
            doc /* Create a diagram, place and connect elements, and save it. */
            :>> title = "SysML: Diagram Basics";
            :>> steps = "newDiagram: Create a diagram; place: Place an element; connect: Connect elements; save: Save the diagram";
            :>> stepCount = "4";
        }
        dependency from 'sysml.firstSteps' to FnExtensionHost::Lifecycle::OfferWalkthroughs;
        dependency from 'sysml.firstSteps' to FnExtensionHost::Lifecycle::DeclareContributions;
        dependency from 'sysml.diagramBasics' to FnExtensionHost::Lifecycle::OfferWalkthroughs;
        dependency from 'sysml.diagramBasics' to FnExtensionHost::Lifecycle::DeclareContributions;
    }
    item def VsCodeOtherContributions {
        doc /* The contribution points that are not commands, settings, views or menus. */
        @Inventory { surface = "vscode"; }
        item 'languageModelTools' : VsCodeContribution {
            doc /* The agent tools offered to VS Code language model chat; they are the tools of the MCP surface. */
            :>> count = "55";
            :>> names = "sysml_list_files, sysml_get_element_tree, sysml_get_element, sysml_validate, sysml_guide, sysml_list_diagrams, sysml_read_diagram, sysml_diagram_check, sysml_create_diagram, sysml_add_to_diagram, sysml_remove_from_diagram, sysml_layout_diagram, sysml_build_diagrams, sysml_apply_diagram_aspect, sysml_show_hide_diagram_members, sysml_diagram_view, sysml_get_editor_context, sysml_create_element, sysml_delete_element, sysml_rename_element, sysml_set_element_properties, sysml_create_relationship, sysml_set_transition, sysml_repair_element, sysml_redefine_feature, sysml_find_replace, sysml_duplicate_element, sysml_export_package, sysml_state_action, sysml_add_case_member, sysml_create_variation, sysml_set_variant, sysml_requirement_part, sysml_delete_impact, sysml_set_visibility, sysml_related_elements, sysml_shown_in, sysml_set_expression, sysml_read_requirements_document, sysml_create_requirement, sysml_read_verification_matrix, sysml_dodaf_generate, sysml_physical_extract, sysml_physical_allocate, sysml_physical_check, sysml_relationship_kinds, sysml_ui_command, sysml_ui_answer, sysml_ui_state, sysml_ui_diagram, sysml_ui_requirements, sysml_ui_tree, sysml_ui_screenshot, sysml_ui_highlight, sysml_ui_wait_for_user";
            :>> detail = "each has a name, a model description, an input schema and a condition on sysml.agent.channels";
        }
        item 'mcpServerDefinitionProviders sysml.mcpServer' : VsCodeContribution {
            doc /* Lets VS Code find the SysML Editor MCP server (SysML Editor). */
            :>> count = "1";
            :>> names = "sysml.mcpServer";
            :>> detail = "SysML Editor";
        }
        item 'markdown preview' : VsCodeContribution {
            doc /* Adds linked diagrams to the built-in Markdown preview. */
            :>> count = "3";
            :>> names = "markdown.markdownItPlugins; markdown.previewScripts; markdown.previewStyles";
            :>> detail = "{\"scripts\":[\"./dist/webview/markdown-preview.js\"],\"styles\":[\"./dist/webview/markdown-preview.css\"]}";
        }
        item 'configurationDefaults' : VsCodeContribution {
            doc /* Turns on semantic highlighting for SysML and KerML text. */
            :>> count = "2";
            :>> names = "[sysml], [kerml]";
            :>> detail = "{\"[sysml]\":{\"editor.semanticHighlighting.enabled\":true},\"[kerml]\":{\"editor.semanticHighlighting.enabled\":true}}";
        }
        item 'activationEvents' : VsCodeContribution {
            doc /* The events that start the extension. */
            :>> count = "4";
            :>> names = "workspaceContains:**/*.sysml; workspaceContains:**/*.kerml; onCustomEditor:sysml.diagram; onWebviewPanel:sysml.requirements";
        }
        dependency from 'languageModelTools' to FnMcpServer::AgentHosting::ServeLanguageModelTools;
        dependency from 'languageModelTools' to FnExtensionHost::Lifecycle::DeclareContributions;
        dependency from 'mcpServerDefinitionProviders sysml.mcpServer' to FnMcpServer::AgentHosting::RegisterHostedMcpServer;
        dependency from 'markdown preview' to FnMarkdownPreview::Plugin::MarkLinkedDiagrams;
        dependency from 'markdown preview' to FnExtensionHost::Lifecycle::DeclareContributions;
        dependency from 'configurationDefaults' to FnExtensionHost::Lifecycle::HighlightSyntax;
        dependency from 'configurationDefaults' to FnExtensionHost::Lifecycle::DeclareContributions;
        dependency from 'activationEvents' to FnExtensionHost::Lifecycle::DeclareContributions;
    }
}
