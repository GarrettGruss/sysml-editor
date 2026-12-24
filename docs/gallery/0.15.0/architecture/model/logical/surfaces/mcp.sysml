package SurfaceMcp {
    private import Arch::*;
    private import ScalarValues::*;
    doc /* The agent tools served over MCP and as language model tools: every tool of the published contract, each traced to the function that answers it. */
    item def McpTool {
        doc /* One tool of the agent interface: what it needs, what it returns and whether it leaves the model unchanged. */
        attribute category : String;
        attribute inputs : String;
        attribute outputs : String;
        attribute readOnly : String;
        attribute runsWhen : String;
    }
    item def McpReadTools {
        doc /* Tools that read the model: files, elements, trees, relations, validation and guides. */
        @Inventory { surface = "mcp"; }
        item 'sysml_list_files' : McpTool {
            doc /* List the SysML v2 (.sysml) files of the workspace with their root package names and whether each has syntax errors. */
            :>> category = "read";
            :>> inputs = "project";
            :>> outputs = "files; note; projects";
            :>> readOnly = "true";
        }
        item 'sysml_get_element_tree' : McpTool {
            doc /* Browse the ownership hierarchy of the SysML v2 model. */
            :>> category = "read";
            :>> inputs = "root; depth; project";
            :>> outputs = "nodes; note; projects";
            :>> readOnly = "true";
        }
        item 'sysml_get_element' : McpTool {
            doc /* Get the details of one SysML v2 element by qualified name (for example VehicleModel::Vehicle): kind, name, short name, types, specializes/subsets/redefines, multiplicity, direction (in, out, inout), `ref: true` for a reference usage (`ref item x : T`), documentation, `expression` (the text of an att */
            :>> category = "read";
            :>> inputs = "qualifiedName*; project";
            :>> outputs = "elements*; note";
            :>> readOnly = "true";
        }
        item 'sysml_validate' : McpTool {
            doc /* Check SysML v2 files for problems and return them as a list; an empty list means clean. */
            :>> category = "read";
            :>> inputs = "file; project";
            :>> outputs = "problems; note; projects";
            :>> readOnly = "true";
        }
        item 'sysml_relationship_kinds' : McpTool {
            doc /* List which relationship kinds can go from `source` to `target` (qualified names): specialization, satisfy, verify, derivation, allocate, dependency, connection, flow, succession, transition, include. */
            :>> category = "read";
            :>> inputs = "source*; target*; project";
            :>> outputs = "source*; target*; valid*; kinds*";
            :>> readOnly = "true";
        }
        item 'sysml_related_elements' : McpTool {
            doc /* List the elements related to an element, the same lists as the tree's Related elements: `references` (what its declaration refers to: type, supertypes, subsetted, redefined and referenced features, connector ends, alias and import targets) and `referencedBy` (the elements whose declarations refer to */
            :>> category = "read";
            :>> inputs = "element*; project";
            :>> outputs = "element*; references*; referencedBy*";
            :>> readOnly = "true";
        }
        item 'sysml_delete_impact' : McpTool {
            doc /* Preview what deleting an element would change, without changing anything: the direct effects (the elements it owns that go with it, the references elsewhere that would no longer resolve) and the indirect ones (diagram nodes of saved diagram files that show it or what it owns, counted as the nodes th */
            :>> category = "read";
            :>> inputs = "element*; project";
            :>> outputs = "target*; direct*; indirect*; text*";
            :>> readOnly = "true";
        }
        item 'sysml_shown_in' : McpTool {
            doc /* List the diagrams and tables that show an element, the same list as the tree's Shown In...: `diagrams` (workspace-relative .sysmld path and the node id that shows it; the content of a diagram open in the editor is used) and `tables` (for a requirement, the requirements table of its package: `scope`  */
            :>> category = "read";
            :>> inputs = "element*; project";
            :>> outputs = "element*; diagrams*; tables*";
            :>> readOnly = "true";
        }
        item 'sysml_guide' : McpTool {
            doc /* Return the usage guide (a skill) for a kind of SysML Editor work. */
            :>> category = "read";
            :>> inputs = "topic";
            :>> outputs = "text*";
            :>> readOnly = "true";
        }
        dependency from 'sysml_list_files' to FnRustCoreEdit::Dispatch::ListModelFiles;
        dependency from 'sysml_get_element_tree' to FnRustCoreEdit::Dispatch::ReadElementTree;
        dependency from 'sysml_get_element' to FnRustCoreEdit::Dispatch::ReadElement;
        dependency from 'sysml_validate' to FnRustCoreEdit::Dispatch::ValidateModelTool;
        dependency from 'sysml_relationship_kinds' to FnRustCoreEdit::Dispatch::ReadRelationshipKindsTool;
        dependency from 'sysml_related_elements' to FnRustCoreEdit::Dispatch::ReadRelatedElements;
        dependency from 'sysml_delete_impact' to FnRustCoreEdit::Dispatch::ReadDeleteImpactTool;
        dependency from 'sysml_shown_in' to FnRustCoreEdit::DiagramToolCalls::ReadShownIn;
        dependency from 'sysml_guide' to FnRustCoreEdit::Dispatch::ReadUsageGuide;
    }
    item def McpEditTools {
        doc /* Tools that change the model: create, rename, delete, set, relate, repair and refactor. */
        @Inventory { surface = "mcp"; }
        item 'sysml_create_element' : McpTool {
            doc /* Create a new element in the model by inserting its declaration into the owner's .sysml source, exactly as the diagram palette and the tree's Add Child do (minimal text edit, indentation copied, a body created when the owner ends in `;`). */
            :>> category = "edit";
            :>> inputs = "owner*; kind*; name; type; multiplicity; direction; target; shortName; documentation; ref; metadata; value; diagram; project";
            :>> outputs = "description*; filesChanged*; filesSaved; filesNotSaved; diagramFilesChanged; diagramFilesNotUpdated; note; warning; created; diagram";
            :>> readOnly = "false";
        }
        item 'sysml_set_element_properties' : McpTool {
            doc /* Change properties of an element in its .sysml source: `name`, `shortName`, `type` (of a usage: qualified name or name of a definition or a usage; an import is added when needed), `multiplicity`, `documentation`, the `value` of an attribute (`attribute id = "x";`; a string value is quoted by the tool */
            :>> category = "edit";
            :>> inputs = "element*; name; shortName; type; multiplicity; direction; documentation; value; addMetadata; removeMetadata; project";
            :>> outputs = "description*; filesChanged*; filesSaved; filesNotSaved; diagramFilesChanged; diagramFilesNotUpdated; note; qualifiedName";
            :>> readOnly = "false";
        }
        item 'sysml_create_relationship' : McpTool {
            doc /* Create a relationship statement in the model. */
            :>> category = "edit";
            :>> inputs = "kind*; owner; source; target; requirement; by; verificationCase; newVerificationCase; original; derived; guard; trigger; effect; from; to; name; itemType; documentation; metadata; diagram; project";
            :>> outputs = "description*; filesChanged*; filesSaved; filesNotSaved; diagramFilesChanged; diagramFilesNotUpdated; note; created; diagram";
            :>> readOnly = "false";
        }
        item 'sysml_rename_element' : McpTool {
            doc /* Rename an element: its declaration and every reference to it that resolves in the workspace (qualified references change only the matching segment; names are quoted when needed), and every diagram file that refers to it. */
            :>> category = "edit";
            :>> inputs = "element*; newName; name; project";
            :>> outputs = "description*; filesChanged*; filesSaved; filesNotSaved; diagramFilesChanged; diagramFilesNotUpdated; note; warning; oldQualifiedName; qualifiedName; referencesUpdated; couldNotJudge";
            :>> readOnly = "false";
        }
        item 'sysml_delete_element' : McpTool {
            doc /* Delete an element from the MODEL: its whole declaration (and the imports that point at it; with its body, owned members and attached documentation) is removed from the .sysml source and saved, and the nodes and lines for it and for what it owns are removed from every diagram file, open or closed, in */
            :>> category = "edit";
            :>> inputs = "element; statement; project";
            :>> outputs = "description*; filesChanged*; filesSaved; filesNotSaved; diagramFilesChanged; diagramFilesNotUpdated; note; deleted; alsoDeleted; warning; remainingReferences; remainingReferenceLocations";
            :>> readOnly = "false";
        }
        item 'sysml_duplicate_element' : McpTool {
            doc /* Duplicate one or more model elements: the declaration text is copied under a unique name (`<name>_copy`, `<name>_copy2`, ...) into the same owner, or into `owner`. */
            :>> category = "edit";
            :>> inputs = "elements; element; owner; withContents; withReferences; name; project";
            :>> outputs = "description*; filesChanged*; filesSaved; filesNotSaved; diagramFilesChanged; diagramFilesNotUpdated; note; duplicated; created";
            :>> readOnly = "false";
        }
        item 'sysml_redefine_feature' : McpTool {
            doc /* Redefine a feature a usage inherits from its definition: inserts `attribute :>> mass;` (the kind keyword and direction are copied from the inherited feature) into the usage's body, creating the body when the usage ends with `;`. */
            :>> category = "edit";
            :>> inputs = "usage*; feature*; type; multiplicity; value; project";
            :>> outputs = "description*; filesChanged*; filesSaved; filesNotSaved; diagramFilesChanged; diagramFilesNotUpdated; note; redefined";
            :>> readOnly = "false";
        }
        item 'sysml_repair_element' : McpTool {
            doc /* Repair an element or relationship in place, as one text edit. */
            :>> category = "edit";
            :>> inputs = "op*; element; statement; kind; from; with; project";
            :>> outputs = "description*; filesChanged*; filesSaved; filesNotSaved; diagramFilesChanged; diagramFilesNotUpdated; note; op";
            :>> readOnly = "false";
        }
        item 'sysml_set_visibility' : McpTool {
            doc /* Set the visibility of a member: `public`, `private` or `protected` is written in front of its declaration (`private part engine : Engine;`); `none` removes the keyword. */
            :>> category = "edit";
            :>> inputs = "element*; visibility*; project";
            :>> outputs = "description*; filesChanged*; filesSaved; filesNotSaved; diagramFilesChanged; diagramFilesNotUpdated; note; qualifiedName";
            :>> readOnly = "false";
        }
        item 'sysml_find_replace' : McpTool {
            doc /* Find and replace text in the model. */
            :>> category = "edit";
            :>> inputs = "find*; replace*; scope; matchCase; wholeWord; apply; project";
            :>> outputs = "description; filesChanged; filesSaved; filesNotSaved; diagramFilesChanged; diagramFilesNotUpdated; note; applied; replaced; count; items; truncated; skippedReadOnly";
            :>> readOnly = "false";
        }
        item 'sysml_export_package' : McpTool {
            doc /* Export a package to its own new .sysml file. */
            :>> category = "edit";
            :>> inputs = "package*; file*; mode; project";
            :>> outputs = "description*; filesChanged*; filesSaved; filesNotSaved; diagramFilesChanged; diagramFilesNotUpdated; note; exported; mode; file";
            :>> readOnly = "false";
        }
        item 'sysml_set_expression' : McpTool {
            doc /* Set (or create) the expression text of an element: the value of an attribute (`attribute mass = 1000;`), the body of a constraint (`constraint c { speed < 100 }`), the guard of a succession (`first a if g then b;`) or of a transition. */
            :>> category = "edit";
            :>> inputs = "element; statement; text*; project";
            :>> outputs = "description*; filesChanged*; filesSaved; filesNotSaved; diagramFilesChanged; diagramFilesNotUpdated; note; expression";
            :>> readOnly = "false";
        }
        dependency from 'sysml_create_element' to FnRustCoreEdit::EditTools::CreateElementTool;
        dependency from 'sysml_set_element_properties' to FnRustCoreEdit::EditTools::SetPropertiesTool;
        dependency from 'sysml_create_relationship' to FnRustCoreEdit::EditTools::CreateRelationshipTool;
        dependency from 'sysml_rename_element' to FnRustCoreEdit::Dispatch::RenameElementTool;
        dependency from 'sysml_delete_element' to FnRustCoreEdit::Dispatch::DeleteElementTool;
        dependency from 'sysml_duplicate_element' to FnRustCoreEdit::EditTools::DuplicateElementTool;
        dependency from 'sysml_redefine_feature' to FnRustCoreEdit::EditTools::RedefineFeatureTool;
        dependency from 'sysml_repair_element' to FnRustCoreEdit::EditTools::RepairElementTool;
        dependency from 'sysml_set_visibility' to FnRustCoreEdit::Dispatch::SetVisibilityTool;
        dependency from 'sysml_find_replace' to FnRustCoreEdit::EditTools::FindReplaceTool;
        dependency from 'sysml_export_package' to FnRustCoreEdit::EditTools::ExportPackageTool;
        dependency from 'sysml_set_expression' to FnRustCoreEdit::EditTools::SetExpressionTool;
    }
    item def McpBehaviourTools {
        doc /* Tools that edit states, transitions, cases and variations. */
        @Inventory { surface = "mcp"; }
        item 'sysml_set_transition' : McpTool {
            doc /* Change the trigger, guard and effect of an existing transition. */
            :>> category = "behaviour";
            :>> inputs = "element; statement; trigger; guard; effect; project";
            :>> outputs = "description*; filesChanged*; filesSaved; filesNotSaved; diagramFilesChanged; diagramFilesNotUpdated; note; changed";
            :>> readOnly = "false";
        }
        item 'sysml_state_action' : McpTool {
            doc /* Add, change or remove the entry, do or exit action of a state, state definition or `exhibit state`, as the state node's menu in a State Transition View does. */
            :>> category = "behaviour";
            :>> inputs = "state*; kind*; op*; action; project";
            :>> outputs = "description*; filesChanged*; filesSaved; filesNotSaved; diagramFilesChanged; diagramFilesNotUpdated; note; state; kind; op; action";
            :>> readOnly = "false";
        }
        item 'sysml_add_case_member' : McpTool {
            doc /* Add an actor or the subject to a use case: `use case def U { subject s : S; actor a : A; }`. */
            :>> category = "behaviour";
            :>> inputs = "owner*; kind*; name*; type; project";
            :>> outputs = "description*; filesChanged*; filesSaved; filesNotSaved; diagramFilesChanged; diagramFilesNotUpdated; note; created";
            :>> readOnly = "false";
        }
        item 'sysml_create_variation' : McpTool {
            doc /* Variability: create a variation, add variants to one, or change what is a variation. */
            :>> category = "behaviour";
            :>> inputs = "owner; name; kind; definition; type; variants; variation; element; asVariation; asVariant; project";
            :>> outputs = "description*; filesChanged*; filesSaved; filesNotSaved; diagramFilesChanged; diagramFilesNotUpdated; note; qualifiedName; created; added; variation; variant";
            :>> readOnly = "false";
        }
        item 'sysml_set_variant' : McpTool {
            doc /* Choose the variant of a variation point in a usage (a configuration): `part :>> engine = engine::four;` is written in `usage`, or the value of the redefinition already there is replaced. */
            :>> category = "behaviour";
            :>> inputs = "usage*; point*; variant; project";
            :>> outputs = "description*; filesChanged*; filesSaved; filesNotSaved; diagramFilesChanged; diagramFilesNotUpdated; note; qualifiedName; point; variant; cleared";
            :>> readOnly = "false";
        }
        dependency from 'sysml_set_transition' to FnRustCoreEdit::EditTools::SetTransitionTool;
        dependency from 'sysml_state_action' to FnRustCoreEdit::EditTools::StateActionTool;
        dependency from 'sysml_add_case_member' to FnRustCoreEdit::EditTools::AddCaseMemberTool;
        dependency from 'sysml_create_variation' to FnRustCoreEdit::EditTools::CreateVariationTool;
        dependency from 'sysml_set_variant' to FnRustCoreEdit::EditTools::SetVariantTool;
    }
    item def McpRequirementsTools {
        doc /* Tools that read and write requirements and their documents. */
        @Inventory { surface = "mcp"; }
        item 'sysml_create_requirement' : McpTool {
            doc /* Create a requirement in a package: `requirement <'ID'> name;` (or `requirement def` with `definition: true`), with optional documentation as a doc comment, exactly as the requirements editor's Add Requirement does. */
            :>> category = "requirements";
            :>> inputs = "owner*; name*; id; documentation; definition; project";
            :>> outputs = "description*; filesChanged*; filesSaved; filesNotSaved; diagramFilesChanged; diagramFilesNotUpdated; note; created";
            :>> readOnly = "false";
        }
        item 'sysml_requirement_part' : McpTool {
            doc /* Add or remove a part of a requirement: a `require constraint` or `assume constraint` (`require constraint required { x > 1 }`), a `stakeholder` that refers to an existing part usage (`stakeholder ownerRole ::> owner;`) or a framed concern (`frame concern framed;`). */
            :>> category = "requirements";
            :>> inputs = "op*; requirement; part; name; expression; partUsage; concernDefinition; element; project";
            :>> outputs = "description*; filesChanged*; filesSaved; filesNotSaved; diagramFilesChanged; diagramFilesNotUpdated; note; created; removed";
            :>> readOnly = "false";
        }
        item 'sysml_read_requirements_document' : McpTool {
            doc /* Read a package as a specification document, the same projection the requirements editor's Document view shows, as Markdown: the title (from a @DocumentRoot annotation, else the package name), a table of contents, numbered sections (1, 1.1, ...; nested packages), their paragraphs (doc and comment tex */
            :>> category = "requirements";
            :>> inputs = "package*; export; project";
            :>> outputs = "text*";
            :>> readOnly = "true";
        }
        item 'sysml_read_verification_matrix' : McpTool {
            doc /* Read the requirements verification matrix of a package, the same rows, columns and status as the requirements editor's Matrix view: one row per requirement, nested and numbered by ownership (1, 1.1, ...; packages are section rows), with satisfied by, verification method, verified by and status. */
            :>> category = "requirements";
            :>> inputs = "package*; format; attributes; project";
            :>> outputs = "text; package; columns; attributeColumns; truncated; summary; rows";
            :>> readOnly = "true";
        }
        dependency from 'sysml_create_requirement' to FnRustCoreEdit::RequirementToolCalls::CreateRequirementTool;
        dependency from 'sysml_requirement_part' to FnRustCoreEdit::EditTools::RequirementPartTool;
        dependency from 'sysml_read_requirements_document' to FnRustCoreEdit::RequirementToolCalls::ReadRequirementsDocument;
        dependency from 'sysml_read_verification_matrix' to FnRustCoreEdit::RequirementToolCalls::ReadVerificationMatrix;
    }
    item def McpDiagramTools {
        doc /* Tools that read, build, lay out and style diagrams. */
        @Inventory { surface = "mcp"; }
        item 'sysml_list_diagrams' : McpTool {
            doc /* List the diagram files (.sysmld) of the workspace. */
            :>> category = "diagram";
            :>> inputs = "project";
            :>> outputs = "diagrams; note; projects";
            :>> readOnly = "true";
            :>> runsWhen = "always the core function; the extension marks which diagrams are open in the answer (RouteToolCall)";
        }
        item 'sysml_read_diagram' : McpTool {
            doc /* Read one diagram: its kind, root element, and every node and edge with the element it shows (name, qualified name, kind, types, relationship ends), containment (`parent`), stored positions (x, y, w, h, relative to the parent node, when known), edge routes (`points`; `routeStale: true` when the route */
            :>> category = "diagram";
            :>> inputs = "path*; includeImage; format; project";
            :>> outputs = "path*; open; unsaved; kind*; root*; sources; nodes*; edges*; unresolved; crossings; image";
            :>> readOnly = "true";
            :>> runsWhen = "the core function answers for a diagram that is not open and without an image; the editor function answers when the diagram is open in an editor, or an image is asked";
        }
        item 'sysml_create_diagram' : McpTool {
            doc /* Create a new diagram file for a model element and return its path and description. */
            :>> category = "diagram";
            :>> inputs = "full; root*; kind*; elements; path; project";
            :>> outputs = "path*; applied*; note; diagram*; created; notFound; notPlaced; linesNotDrawn";
            :>> readOnly = "false";
            :>> runsWhen = "called through VS Code (hosted MCP server, bridge, language model tools) the editor function runs, on an open or a closed diagram; called through the command line (sysml tool, sysml apply) the core function runs on the files";
        }
        item 'sysml_add_to_diagram' : McpTool {
            doc /* Add model elements to an existing diagram as nodes (relationship statements such as satisfy or connect become edges when both ends are on the diagram). */
            :>> category = "diagram";
            :>> inputs = "full; path*; elements*; lines; project; group";
            :>> outputs = "path*; applied*; note; diagram*; added; notFound; alreadyShownOrNotPlaceable; notPlaced; linesNotDrawn";
            :>> readOnly = "false";
            :>> runsWhen = "called through VS Code (hosted MCP server, bridge, language model tools) the editor function runs, on an open or a closed diagram; called through the command line (sysml tool, sysml apply) the core function runs on the files";
        }
        item 'sysml_remove_from_diagram' : McpTool {
            doc /* Remove nodes or edges from a diagram by their ids (from sysml_read_diagram) or by the qualified names of the elements they show (like sysml_add_to_diagram). */
            :>> category = "diagram";
            :>> inputs = "full; path*; ids*; keepMembers; project";
            :>> outputs = "path*; applied*; note; diagram*; removed; unknownIds";
            :>> readOnly = "false";
            :>> runsWhen = "called through VS Code (hosted MCP server, bridge, language model tools) the editor function runs, on an open or a closed diagram; called through the command line (sysml tool, sysml apply) the core function runs on the files";
        }
        item 'sysml_layout_diagram' : McpTool {
            doc /* Arrange the nodes and edges of a diagram again (automatic layout). */
            :>> category = "diagram";
            :>> inputs = "full; path*; direction; force; replacePlaced; swimlanes; project; strategy; groups";
            :>> outputs = "path*; applied*; note; diagram*; layout";
            :>> readOnly = "false";
            :>> runsWhen = "the editor function lays the diagram out (VS Code, the bridge, language model tools); the core function only checks the request and refuses, because only an open editor computes a layout";
        }
        item 'sysml_diagram_view' : McpTool {
            doc /* Change what a diagram shows and how prominently, without touching the model: hide or show nodes, fade or unfade them, pin or unpin them (a pinned node keeps its place on auto layout), turn the node icons and the inherited members on or off, set a frame, a banner and node style (fill, line, font colo */
            :>> category = "diagram";
            :>> inputs = "full; path*; hide; show; fade; unfade; pin; unpin; showAllHidden; icons; inheritedMembers; expose; recursive; stopExposing; frame; banner; style; swimlanes; project";
            :>> outputs = "path*; applied*; note; diagram*; added; edit; layoutNote";
            :>> readOnly = "false";
            :>> runsWhen = "called through VS Code (hosted MCP server, bridge, language model tools) the editor function runs, on an open or a closed diagram; called through the command line (sysml tool, sysml apply) the core function runs on the files";
        }
        item 'sysml_show_hide_diagram_members' : McpTool {
            doc /* Show or hide the direct parts and ports of one node of a general, interconnection or requirements diagram. */
            :>> category = "diagram";
            :>> inputs = "full; path*; node*; show; hide; project";
            :>> outputs = "path*; applied*; note; diagram*; added; removed; members; edit; layoutNote";
            :>> readOnly = "false";
            :>> runsWhen = "called through VS Code (hosted MCP server, bridge, language model tools) the editor function runs, on an open or a closed diagram; called through the command line (sysml tool, sysml apply) the core function runs on the files";
        }
        item 'sysml_apply_diagram_aspect' : McpTool {
            doc /* Apply a saved aspect of a diagram (a named subset of its nodes: only those nodes and the lines among them are drawn), or clear the applied aspect so every node is drawn again. */
            :>> category = "diagram";
            :>> inputs = "full; path*; action*; name; project";
            :>> outputs = "path*; applied*; note; diagram*; activeAspect; aspects; edit; layoutNote";
            :>> readOnly = "false";
            :>> runsWhen = "called through VS Code (hosted MCP server, bridge, language model tools) the editor function runs, on an open or a closed diagram; called through the command line (sysml tool, sysml apply) the core function runs on the files";
        }
        item 'sysml_diagram_check' : McpTool {
            doc /* Check diagram files (.sysmld) against the model, as `sysml diagram check` does. */
            :>> category = "diagram";
            :>> inputs = "paths; strict; project";
            :>> outputs = "files; summary; ok; diagnostics; crossings; projects";
            :>> readOnly = "true";
        }
        item 'sysml_build_diagrams' : McpTool {
            doc /* Create, update, lay out, check and save many diagrams in one call. */
            :>> category = "diagram";
            :>> inputs = "paths; force; replacePlaced; removeSurplus; all; unsaved; project";
            :>> outputs = "ok*; summary*; lines*; needsLayout";
            :>> readOnly = "false";
            :>> runsWhen = "with an editor attached (VS Code, or the command line while VS Code is open) the editor function builds, lays out and saves; without one the core function writes the files and names the diagrams that still need a layout";
        }
        dependency from 'sysml_list_diagrams' to FnRustCoreEdit::DiagramToolCalls::ListDiagrams;
        dependency from 'sysml_read_diagram' to FnRustCoreEdit::DiagramToolCalls::ReadDiagram;
        dependency from 'sysml_read_diagram' to FnExtensionHostDiagram::Agent::ReadDiagramForAgent;
        dependency from 'sysml_create_diagram' to FnRustCoreEdit::DiagramToolCalls::CreateDiagram;
        dependency from 'sysml_create_diagram' to FnExtensionHostDiagram::Agent::CreateDiagramForAgent;
        dependency from 'sysml_add_to_diagram' to FnRustCoreEdit::DiagramToolCalls::AddToDiagram;
        dependency from 'sysml_add_to_diagram' to FnExtensionHostDiagram::Agent::ChangeDiagramContentForAgent;
        dependency from 'sysml_remove_from_diagram' to FnRustCoreEdit::DiagramToolCalls::RemoveFromDiagram;
        dependency from 'sysml_remove_from_diagram' to FnExtensionHostDiagram::Agent::ChangeDiagramContentForAgent;
        dependency from 'sysml_layout_diagram' to FnRustCoreEdit::DiagramToolCalls::LayoutDiagram;
        dependency from 'sysml_layout_diagram' to FnExtensionHostDiagram::Agent::LayoutDiagramForAgent;
        dependency from 'sysml_diagram_view' to FnRustCoreEdit::DiagramToolCalls::SetDiagramView;
        dependency from 'sysml_diagram_view' to FnExtensionHostDiagram::Agent::ApplyDiagramViewForAgent;
        dependency from 'sysml_show_hide_diagram_members' to FnRustCoreEdit::DiagramToolCalls::ShowHideDiagramMembersTool;
        dependency from 'sysml_show_hide_diagram_members' to FnExtensionHostDiagram::Agent::ApplyDiagramViewForAgent;
        dependency from 'sysml_apply_diagram_aspect' to FnRustCoreEdit::DiagramToolCalls::ApplyDiagramAspect;
        dependency from 'sysml_apply_diagram_aspect' to FnExtensionHostDiagram::Agent::ApplyDiagramViewForAgent;
        dependency from 'sysml_diagram_check' to FnRustCoreEdit::DiagramToolCalls::CheckDiagramTool;
        dependency from 'sysml_build_diagrams' to FnRustCoreEdit::DiagramToolCalls::BuildDiagramListTool;
        dependency from 'sysml_build_diagrams' to FnExtensionHostDiagram::Agent::BuildDiagramsForAgent;
    }
    item def McpDodafAndPhysicalTools {
        doc /* Tools that generate DoDAF documents and extract, allocate and check the physical model. */
        @Inventory { surface = "mcp"; }
        item 'sysml_dodaf_generate' : McpTool {
            doc /* Generate a DoDAF 2.02 architecture description document from the model under `root` (a package or element, by qualified name). */
            :>> category = "dodafandphysical";
            :>> inputs = "root; folder; views; format; overwrite; refresh; addLibrary; title; diagramLinks; plan; project";
            :>> outputs = "library; path; document; planOnly; viewCount; views; gaps; missing; overwriteRefused; gapsTruncated";
            :>> readOnly = "false";
            :>> runsWhen = "called through VS Code (hosted server, bridge, language model tools) every call stays in the extension, plan and addLibrary too: ServeDodafGenerateTool does them; called over the local socket (sysml tool) the core answers plan and addLibrary (PlanDodafViewsTool, AddDodafLibraryTool), and generating, which draws images in the editor, is handed to ServeDodafGenerateTool when an editor is attached and done by GenerateDodafTool when none is";
        }
        item 'sysml_physical_extract' : McpTool {
            doc /* Generate the physical SysML model from source code (Python, TypeScript, Rust): a `part` per module and an `action` per public entry point, each with @CodeRef { path; symbol; language; }, plus import and best-effort call dependencies. */
            :>> category = "dodafandphysical";
            :>> inputs = "project; source; languages; out; package; check";
            :>> outputs = "out*; library; elements*; changed*; written*; reused*; removed*; diagnostics";
            :>> readOnly = "false";
        }
        item 'sysml_physical_allocate' : McpTool {
            doc /* Allocate a logical function or component to physical elements, or remove the allocation (same as `sysml physical allocate`). */
            :>> category = "dodafandphysical";
            :>> inputs = "project; logical; physical; globs; batch; remove; file";
            :>> outputs = "file*; changed*; added*; removed*; unchanged*; total*; written";
            :>> readOnly = "false";
        }
        item 'sysml_physical_check' : McpTool {
            doc /* Report drift between the hand-written logical model, the allocation file and the generated physical model (same findings as `sysml physical check` and `sysml validate`). */
            :>> category = "dodafandphysical";
            :>> inputs = "project";
            :>> outputs = "files*; summary*; diagnostics*";
            :>> readOnly = "true";
        }
        dependency from 'sysml_dodaf_generate' to FnRustCoreEdit::DodafToolCalls::GenerateDodafTool;
        dependency from 'sysml_dodaf_generate' to FnRustCoreEdit::DodafToolCalls::PlanDodafViewsTool;
        dependency from 'sysml_dodaf_generate' to FnRustCoreEdit::DodafToolCalls::AddDodafLibraryTool;
        dependency from 'sysml_dodaf_generate' to FnExtensionHost::Generation::ServeDodafGenerateTool;
        dependency from 'sysml_physical_extract' to FnSysmlPhysical::Running::AnswerPhysicalTool;
        dependency from 'sysml_physical_allocate' to FnSysmlPhysical::Running::AnswerPhysicalTool;
        dependency from 'sysml_physical_check' to FnSysmlPhysical::Running::AnswerPhysicalTool;
    }
    item def McpEditorTools {
        doc /* Tools that drive and read the open editor: state, screenshots, commands, prompts and highlights. */
        @Inventory { surface = "mcp"; }
        item 'sysml_get_editor_context' : McpTool {
            doc /* Read what the user is looking at in the diagram editor right now: the active diagram, the node or line under the pointer, the selected elements and the other open diagrams. */
            :>> category = "editor";
            :>> inputs = "none";
            :>> outputs = "activeDiagram*; hovered*; selected*; openDiagrams*; tree; requirements; text; lastSurface";
            :>> readOnly = "true";
            :>> runsWhen = "always in the extension: the server does not serve it and hands it over to the editor";
        }
        item 'sysml_ui_state' : McpTool {
            doc /* Observe the editor window: whether UI control is enabled, the active editor and its dirty flag, the selection in open diagrams, open context menus and their items, the undo and redo labels of each diagram, the messages shown to the user (information, warning, error) since the last read (each is repo */
            :>> category = "editor";
            :>> inputs = "none";
            :>> outputs = "enabled*; reason; clipboard; menus; messages; navigation; prompts; selection; undo";
            :>> readOnly = "true";
            :>> runsWhen = "always in the extension: the server does not serve it and hands it over to the editor";
        }
        item 'sysml_ui_diagram' : McpTool {
            doc /* Act in an open diagram as a user does, and observe what it shows once the gesture has settled (the diagram is opened when it is not open). */
            :>> category = "editor";
            :>> inputs = "path*; gesture*";
            :>> outputs = "path*; zoom; descriptions; inlineEditor; clipboard; edgeCount; drag; nodes; selected; menu; quickBar";
            :>> readOnly = "false";
            :>> runsWhen = "always in the extension: the server does not serve it and hands it over to the editor";
        }
        item 'sysml_ui_requirements' : McpTool {
            doc /* Act in the requirements editor of a package (`package`: qualified name) or a .sysml file (`file`), opening it when needed, and observe it. */
            :>> category = "editor";
            :>> inputs = "package; project; file; action*; view; selector; value; event; key; alt; fromQn; ontoQn; position; type; at; dy; format; path";
            :>> outputs = "view*; scopeName; errors; items; matrixRows; outline; pendingEdits";
            :>> readOnly = "false";
            :>> runsWhen = "always in the extension: the server does not serve it and hands it over to the editor";
        }
        item 'sysml_ui_tree' : McpTool {
            doc /* Use the SysML Model tree. */
            :>> category = "editor";
            :>> inputs = "op*; parent; depth; limit; nodes; node; command";
            :>> outputs = "nodes; selected; collapsed; command; completed; result; prompts";
            :>> readOnly = "false";
            :>> runsWhen = "always in the extension: the server does not serve it and hands it over to the editor";
        }
        item 'sysml_ui_screenshot' : McpTool {
            doc /* A PNG of what a webview shows right now, as the user sees it, in the active theme: the selection, open context menu, legend, compartments, palette and properties panel of a diagram (`path`), or the requirements editor of a `package` or `file` (open it first with sysml_ui_requirements). */
            :>> category = "editor";
            :>> inputs = "path; package; file";
            :>> outputs = "screenshot*; bytes";
            :>> readOnly = "true";
            :>> runsWhen = "always in the extension: the server does not serve it and hands it over to the editor";
        }
        item 'sysml_ui_command' : McpTool {
            doc /* Run an editor command as the user would from the command palette or a menu: any `sysml.*` command, or core undo, redo, save, save all, back, forward, close editor and close all editors (ids: undo, redo, workbench.action.files.save, workbench.action.files.saveAll, workbench.action.navigateBack, workb */
            :>> category = "editor";
            :>> inputs = "command*; args";
            :>> outputs = "command*; completed*; result; prompts*; note";
            :>> readOnly = "false";
            :>> runsWhen = "always in the extension: the server does not serve it and hands it over to the editor";
        }
        item 'sysml_ui_answer' : McpTool {
            doc /* Answer an open prompt (a quick pick, multi-pick, input box, confirmation, choice dialog or save dialog), as listed by sysml_ui_command or sysml_ui_state. */
            :>> category = "editor";
            :>> inputs = "prompt; pick; picks; text; confirm; path; cancel";
            :>> outputs = "answered*; prompts*";
            :>> readOnly = "false";
            :>> runsWhen = "always in the extension: the server does not serve it and hands it over to the editor";
        }
        item 'sysml_ui_highlight' : McpTool {
            doc /* Point at something in the UI to teach the user: a spotlight and a callout (plain text, at most 280 characters) in a diagram (`path`, with `node` = a node id, or `selector` = a data-testid/data-qn CSS selector) or in a requirements editor (`package` or `file`, with `selector`), which is brought to th */
            :>> category = "editor";
            :>> inputs = "text*; path; node; package; file; selector; chrome; command";
            :>> outputs = "highlighted*; description";
            :>> readOnly = "true";
            :>> runsWhen = "always in the extension: the server does not serve it and hands it over to the editor";
        }
        item 'sysml_ui_wait_for_user' : McpTool {
            doc /* Wait until the user does something in the editor (a gesture in a diagram or requirements editor, a sysml.* command, a selection or editor change), then report what it was as {event: {kind, id?}} (kinds and ids only, never text). */
            :>> category = "editor";
            :>> inputs = "timeoutSeconds";
            :>> outputs = "event*; timedOut";
            :>> readOnly = "true";
            :>> runsWhen = "always in the extension: the server does not serve it and hands it over to the editor";
        }
        dependency from 'sysml_get_editor_context' to FnExtensionHostDiagram::Agent::ReadEditorContextTool;
        dependency from 'sysml_ui_state' to FnMcpServer::UiTools::ReadUiState;
        dependency from 'sysml_ui_diagram' to FnMcpServer::UiTools::ReadUiState;
        dependency from 'sysml_ui_requirements' to FnMcpServer::UiTools::ReadUiState;
        dependency from 'sysml_ui_tree' to FnMcpServer::UiTools::ReadUiState;
        dependency from 'sysml_ui_screenshot' to FnMcpServer::UiTools::TakeScreenshot;
        dependency from 'sysml_ui_command' to FnMcpServer::UiTools::RunEditorCommand;
        dependency from 'sysml_ui_answer' to FnMcpServer::UiTools::AnswerEditorPrompt;
        dependency from 'sysml_ui_highlight' to FnMcpServer::UiTools::GuideUser;
        dependency from 'sysml_ui_wait_for_user' to FnMcpServer::UiTools::GuideUser;
    }
}
