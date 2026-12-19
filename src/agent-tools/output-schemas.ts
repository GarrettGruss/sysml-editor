/**
 * The `outputSchema` of every tool: the shape of `ToolResult.structured` on success (an error result has none).
 * Derived from what the handlers return (their JSON result; the text tools return `{ text }`). Required lists
 * hold only the fields every successful result has; nested objects are described to the depth an agent acts on.
 */
import type { JsonSchema } from "./types.js";

type Obj = JsonSchema & { type: "object" };

const str: JsonSchema = { type: "string" };
const int: JsonSchema = { type: "integer" };
const num: JsonSchema = { type: "number" };
const bool: JsonSchema = { type: "boolean" };
const strings: JsonSchema = { type: "array", items: str };
const anyObj: JsonSchema = { type: "object" };
const objs: JsonSchema = { type: "array", items: anyObj };
const obj = (properties: Record<string, JsonSchema>, required: string[] = []): Obj => ({ type: "object", properties, ...(required.length ? { required } : {}) });
const arr = (items: JsonSchema): JsonSchema => ({ type: "array", items });
const nullable = (s: JsonSchema): JsonSchema => ({ ...s, type: [s.type as "object", "null"] });
const d = (description: string, s: JsonSchema): JsonSchema => ({ ...s, description });

const element = obj({ kind: str, name: str, qualifiedName: str }, ["kind", "qualifiedName"]);

/** Result of an edit tool (`summary` in edit-tools.ts). */
const editFields = {
  description: d("What was done, one sentence.", str),
  filesChanged: d("Workspace-relative paths of the changed .sysml files.", strings),
  filesSaved: strings,
  filesNotSaved: strings,
  diagramFilesChanged: strings,
  diagramFilesNotUpdated: strings,
  note: str,
};
const edit = (extra: Record<string, JsonSchema> = {}): Obj => obj({ ...editFields, ...extra }, ["description", "filesChanged"]);

/** The diagram of a diagram write result: the full content, or a count summary when it is large. */
const diagramContent = obj(
  { kind: str, root: str, nodes: objs, edges: objs, sources: strings, unresolved: objs, messages: objs, nodeCount: int, edgeCount: int, summary: str },
  ["kind", "root"],
);
const diagramWrite = (extra: Record<string, JsonSchema> = {}): Obj =>
  obj({ path: str, applied: d("editor, file or none.", str), note: str, diagram: diagramContent, ...extra }, ["path", "applied", "diagram"]);

const uiPrompts = arr(obj({ id: int, kind: str, title: str }, ["id", "kind"]));
const text: Obj = obj({ text: d("The result text (markdown or CSV).", str) }, ["text"]);

export const OUTPUT_SCHEMAS: Record<string, Obj> = {
  sysml_list_files: obj({ files: arr(obj({ path: str, rootPackages: strings, hasSyntaxErrors: bool, loading: bool }, ["path"])), note: str }, ["files"]),
  sysml_get_element_tree: obj({ nodes: objs, note: str }, ["nodes"]),
  sysml_get_element: obj(
    {
      elements: arr(
        obj(
          {
            kind: str, name: str, qualifiedName: str, owner: str, file: str, startLine: int, endLine: int, readOnly: bool, ref: bool, documentation: str, multiplicity: str, expression: str,
            types: strings, metadata: strings, specializes: strings, subsets: strings, redefines: strings, ownedMembers: objs, ownedMembersTotal: int, inheritedFeatures: objs, relationships: objs, note: str,
          },
          ["kind", "qualifiedName"],
        ),
      ),
      note: str,
    },
    ["elements"],
  ),
  sysml_validate: obj(
    {
      problems: arr(obj({ file: str, line: int, column: int, severity: str, message: str, rule: str, element: str }, ["file", "severity", "message"])),
      note: str,
    },
    ["problems"],
  ),
  sysml_guide: text,

  sysml_list_diagrams: obj(
    { diagrams: arr(obj({ path: str, open: bool, parses: bool, kind: str, root: str, nodeCount: int, unresolved: int, problems: strings }, ["path", "parses"])), note: str },
    ["diagrams"],
  ),
  sysml_read_diagram: obj(
    {
      path: str, open: bool, unsaved: bool, kind: str, root: str, sources: strings, nodes: objs, edges: objs, unresolved: objs, crossings: anyObj,
      image: d("Present when an image was asked for: the SVG, or why none is available. A PNG is a separate image content item.", anyObj),
    },
    ["path", "kind", "root", "nodes", "edges"],
  ),
  sysml_create_diagram: diagramWrite({ created: bool, notFound: strings }),
  sysml_add_to_diagram: diagramWrite({ added: int, notFound: strings, alreadyShownOrNotPlaceable: bool }),
  sysml_remove_from_diagram: diagramWrite({ removed: int, unknownIds: strings }),
  sysml_layout_diagram: diagramWrite({ layout: anyObj }),
  sysml_diagram_view: diagramWrite({ added: num, edit: str, layoutNote: str }),
  sysml_apply_diagram_aspect: diagramWrite({ activeAspect: nullable(str), aspects: strings, edit: str, layoutNote: str }),
  sysml_show_hide_diagram_members: diagramWrite({ added: int, removed: int, members: arr(obj({ name: str, kind: str, drawn: bool })), edit: str, layoutNote: str }),
  sysml_get_editor_context: obj(
    {
      activeDiagram: nullable(obj({ path: str, kind: str, root: str, focused: bool }, ["path"])),
      hovered: nullable(anyObj),
      selected: objs,
      openDiagrams: strings,
      tree: objs,
      requirements: objs,
      text: nullable(obj({ file: str, cursor: nullable(anyObj), selection: objs }, ["file", "selection"])),
      lastSurface: nullable(str),
    },
    ["activeDiagram", "hovered", "selected", "openDiagrams"],
  ),

  sysml_create_element: edit({ warning: str, created: obj({ kind: str, name: str, qualifiedName: str }, ["kind"]), diagram: obj({ path: str, placed: bool }) }),
  sysml_delete_element: edit({ deleted: str, alsoDeleted: str, warning: str, remainingReferences: int, remainingReferenceLocations: strings }),
  sysml_rename_element: edit({ warning: str, oldQualifiedName: str, qualifiedName: str, referencesUpdated: int, couldNotJudge: int }),
  sysml_set_expression: edit({ expression: str }),
  sysml_delete_impact: obj({
    target: str,
    direct: obj({ ownedMembers: strings, danglingReferences: int, locations: objs, unjudged: int }, ["ownedMembers", "danglingReferences", "locations", "unjudged"]),
    indirect: obj({ diagramNodes: objs, relationships: strings, satisfied: strings }, ["diagramNodes", "relationships", "satisfied"]),
    text: str,
  }, ["target", "direct", "indirect", "text"]),
  sysml_related_elements: obj({ element: str, references: objs, referencedBy: objs }, ["element", "references", "referencedBy"]),
  sysml_shown_in: obj({ element: str, diagrams: objs, tables: objs }, ["element", "diagrams", "tables"]),
  sysml_set_visibility: edit({ qualifiedName: str }),
  sysml_state_action: edit({ state: str, kind: str, op: str, action: str }),
  sysml_duplicate_element: edit({ duplicated: strings, created: strings }),
  sysml_requirement_part: edit({ created: obj({ qualifiedName: str, part: str, name: str }, ["part"]), removed: str }),
  sysml_create_variation: edit({ qualifiedName: str, created: obj({ qualifiedName: str, kind: str, name: str, variants: strings }, ["qualifiedName", "kind", "name"]), added: strings, variation: bool, variant: bool }),
  sysml_set_variant: edit({ qualifiedName: str, point: str, variant: str, cleared: bool }),
  sysml_export_package: edit({ exported: str, mode: str, file: str }),
  sysml_add_case_member: edit({ created: obj({ qualifiedName: str, kind: str, name: str }, ["kind", "name"]) }),
  sysml_find_replace: obj({ ...editFields, applied: bool, replaced: int, count: int, items: objs, truncated: bool, skippedReadOnly: int }, []),
  sysml_set_element_properties: edit({ qualifiedName: str }),
  sysml_repair_element: edit({ op: str }),
  sysml_create_relationship: edit({ created: obj({ kind: str }, ["kind"]), diagram: anyObj }),
  sysml_redefine_feature: edit({ redefined: obj({ usage: str, feature: str }, ["usage", "feature"]) }),
  sysml_set_transition: edit({ changed: obj({ guard: str, trigger: str }) }),
  sysml_create_requirement: edit({ created: obj({ kind: str, name: str, qualifiedName: str, id: str, shortName: str }, ["kind", "qualifiedName"]) }),

  sysml_relationship_kinds: obj({ source: str, target: str, valid: strings, kinds: arr(obj({ kind: str, valid: bool, reason: str }, ["kind", "valid"])) }, ["source", "target", "valid", "kinds"]),

  sysml_read_requirements_document: text,
  sysml_read_verification_matrix: {
    ...obj({
      text: d("Formats markdown and csv: the whole result.", str),
      package: str,
      columns: strings,
      attributeColumns: d("Attributes the requirements' definitions declare, in declaration order; only when there are some.", strings),
      truncated: bool,
      summary: obj({ total: int, covered: int, partlySatisfied: int, notSatisfied: int, noVerification: int, percentCovered: num }),
      rows: arr(obj({ id: str, qn: str, name: str, kind: str, depth: int, editable: bool, number: str, status: str, methods: strings, satisfiedBy: objs, verifiedBy: objs, attributes: anyObj }, ["id", "qn"])),
    }),
    description: "Format json: package, columns, summary and rows. Formats markdown and csv: only text.",
  },

  sysml_dodaf_generate: {
    ...obj({
      library: d("Library-only mode: exists or copied.", str),
      path: str,
      document: str,
      planOnly: bool,
      viewCount: num,
      views: arr(obj({ id: str, form: str, status: str, note: str, image: str, diagram: str, diagramCreated: bool, reloaded: bool, kept: bool, partOf: str }, ["id", "status"])),
      gaps: arr(obj({ view: str, message: str, element: str }, ["view", "message"])),
      missing: d("View id to what is missing for it.", anyObj),
      overwriteRefused: strings,
      gapsTruncated: int,
    }),
    description: "Library-only mode: library and path. Otherwise the generation report.",
  },

  sysml_physical_extract: obj(
    {
      out: str,
      library: str,
      elements: int,
      changed: bool,
      written: strings,
      reused: d("Symbols that moved or were renamed and kept their ID.", objs),
      removed: d("Symbols that disappeared: { id, path, symbol }.", objs),
      diagnostics: objs,
    },
    ["out", "elements", "changed", "written", "reused", "removed"],
  ),
  sysml_physical_allocate: obj(
    {
      file: str,
      changed: bool,
      added: objs,
      removed: objs,
      unchanged: objs,
      total: int,
      written: strings,
    },
    ["file", "changed", "added", "removed", "unchanged", "total"],
  ),
  sysml_physical_check: obj(
    { files: int, summary: obj({ errors: int, warnings: int }, ["errors", "warnings"]), diagnostics: objs },
    ["files", "summary", "diagnostics"],
  ),
  sysml_diagram_check: obj(
    { files: int, summary: obj({ errors: int, warnings: int }, ["errors", "warnings"]), ok: bool, diagnostics: objs },
    ["files", "summary", "ok", "diagnostics"],
  ),

  sysml_ui_command: obj({ command: str, completed: bool, result: {}, prompts: uiPrompts, note: str }, ["command", "completed", "prompts"]),
  sysml_ui_answer: obj({ answered: bool, prompts: arr(anyObj) }, ["answered", "prompts"]),
  sysml_ui_state: obj(
    { enabled: bool, reason: str, clipboard: str, menus: arr({}), messages: objs, navigation: arr({}), prompts: arr(anyObj), selection: arr({}), undo: arr({}) },
    ["enabled"],
  ),
  sysml_ui_diagram: obj(
    { path: str, zoom: num, descriptions: bool, inlineEditor: bool, clipboard: str, edgeCount: int, drag: anyObj, nodes: arr({}), selected: arr({}), menu: arr({}), quickBar: arr({}) },
    ["path"],
  ),
  sysml_ui_requirements: obj({ view: str, scopeName: str, errors: arr({}), items: arr({}), matrixRows: arr({}), outline: arr({}), pendingEdits: arr({}) }, ["view"]),
  sysml_ui_tree: obj({
    nodes: arr(obj({ id: str, label: str, depth: int, hasChildren: bool, selected: bool, contextValue: str }, ["id", "label"])),
    selected: bool,
    collapsed: bool,
    command: str,
    completed: bool,
    result: {},
    prompts: uiPrompts,
  }),
  sysml_ui_screenshot: obj({ screenshot: bool, bytes: int }, ["screenshot"]),
  sysml_ui_highlight: obj({ highlighted: bool, description: str }, ["highlighted"]),
  sysml_ui_wait_for_user: obj({ event: nullable(obj({ id: str, kind: str })), timedOut: bool }, ["event"]),
};
