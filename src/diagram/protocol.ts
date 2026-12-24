/** Messages between the extension host and the diagram webview. No `vscode` import, no DOM. */
import type { EdgeSnaps, LabelLayout } from "../shared/diagram-format.js";
import type { ViewModel } from "./view-model.js";
import type { DiagramGroup } from "../shared/diagram-groups.js";

/** `light`: the fixed export theme. `editor-dark`: the editor appearance (selection handles included) in a fixed dark palette, for test artifacts. */
export type PngTheme = "light" | "editor-dark" | "editor-light";

export interface NodeBox {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

/** A change to a stored box, relative to the parent node (ports: to their owner). Size is written only when given. */
export interface BoxPatch {
  id: string;
  x: number;
  y: number;
  w?: number;
  h?: number;
}

export interface MetricsNode extends NodeBox {
  parent?: string;
  attachedTo?: string;
  /** `data-shape` of the drawn node: definition, usage, package, requirement, port, unresolved, action, state, start, done, fork, decision, usecase or lifeline. */
  shape?: string;
  /** All text drawn in the node, joined with " | ". */
  text?: string;
  /** Drawn as an inherited feature (dashed border, muted fill). */
  inherited?: boolean;
  /** The hover tooltip of the node (an inherited element's reason, the full description). */
  tooltip?: string;
}

/** What the user changed on a line: its whole route, and/or its label layout (`null`: back to the default placement). */
export interface EdgePatch {
  id: string;
  /** `null`: back to the automatic route (Reset Route). */
  points?: { x: number; y: number }[] | null;
  label?: LabelLayout | null;
  /** The snap points the ends are on (D145); `null`: back to automatic. */
  snap?: EdgeSnaps | null;
  /** `true`: the route is the user's (a hand edit); `false` or `points: null`: automatic again (#1073). */
  byHand?: boolean;
}

export interface EdgePoints {
  id: string;
  points: { x: number; y: number }[];
}

/** User edits from the webview. Each one is a single undoable edit of the diagram file only. */
export type DiagramEdit =
  /** `routes` and `drop`: the stored routes of lines at the moved or resized nodes, adjusted by the webview (or to be removed), in the same edit. */
  | { kind: "layout"; label: "Move" | "Resize" | "Nudge" | "Align"; boxes: BoxPatch[]; routes?: EdgePoints[]; drop?: string[]; /** Nodes pinned in the same edit (a Ctrl drag, D144). */ pin?: string[]; /** Of `boxes`, the nodes the user placed (D217); the others only followed (a container that grew). */ placed?: string[] }
  | { kind: "autoLayout"; boxes: NodeBox[]; edges: EdgePoints[]; /** The bar of the layout as drawn (D217). */ bar?: BarSummary; /** The direction the layout runs in, when it is not the one the diagram had: stored with it (D216). */ direction?: "down" | "right" | "left" | "up"; /** Nodes placed by hand that this layout placed anew: they lose their mark (D217). */ replaced?: string[]; /** Lines the user routed by hand whose route this layout kept (#1073): they keep their mark; the other marked lines lose it. */ keptRoutes?: string[]; /** For the layout of a part (no `bar`): how many of them had to be drawn again. */ redrawnRoutes?: number }
  /** The per-diagram style (D35): show or hide the descriptions (first `doc`) on the nodes. Layout only; the `.sysml` text is untouched. */
  | { kind: "style"; descriptions?: boolean; /** The legend of the kinds drawn (D49). */ legend?: boolean; containment?: boolean; /** Layout direction (D71). */ layoutDirection?: "down" | "right" | "left" | "up"; /** Quick handles on or off (#680). */ quickHandles?: boolean; /** Draw the owner of a Sequence View as its context (#788). */ sequenceContext?: boolean; /** Draw an Action Flow view with one lane per performer (D226); the host lays the diagram out. */ swimlanes?: boolean }
  /** Show or hide compartments of one node (D49); `hidden` lists the titles that are hidden. Diagram style only. */
  | { kind: "compartments"; id: string; hidden: string[] }
  /** A hand-edited route or label layout of lines. */
  | { kind: "edgeLayout"; label: "Route" | "Label" | "Reset"; edges: EdgePatch[] }
  | { kind: "remove"; ids: string[] }
  /** The frame title, kind or legend, or the banner, edited on the canvas or in Properties (#790); empty text removes the part (`frame`: the whole frame). Layout only. */
  | { kind: "frameText"; part: "frame" | "title" | "kind" | "legend" | "banner"; text: string }
  /** A change of the layout groups (add-layout-groups D217) with the layout it caused, as one undo step. No `boxes`: nothing moved (a title, a group dissolved). `groups` null: none left; `strategy` null: automatic; absent: unchanged. Layout only. */
  | { kind: "groups"; label: "Group for Layout" | "Add to Group" | "Remove from Group" | "Ungroup" | "Rename Group" | "Set Group Layout" | "Set Layout Strategy"; groups: DiagramGroup[] | null; strategy?: string | null; boxes: NodeBox[]; edges: EdgePoints[]; replaced?: string[]; keptRoutes?: string[]; redrawnRoutes?: number; /** As in `autoLayout`. */ direction?: "down" | "right" | "left" | "up" };

/** What the properties panel edits; `null` removes a value. */
export interface PropertyChanges {
  name?: string;
  shortName?: string | null;
  type?: string | null;
  multiplicity?: string | null;
  visibility?: "public" | "private" | "protected" | null;
  documentation?: string | null;
}

/** Model edits requested from the webview. The host asks for names, runs the operation and answers with a new render. */
export type ModelIntent =
  /** Create an element of `kind` in the element of node `ownerId` (the diagram's root when absent), placed at (x, y) relative to that node. */
  | { kind: "add"; paletteKind: string; ownerId?: string; x: number; y: number; /** The name confirmed in the inline input (the next free one when absent). */ name?: string }
  /** `relation`: a relationship tool of the palette (satisfy, verify, derivation, succession, transition, message); absent: a connection. */
  | { kind: "connect"; sourceId: string; targetId: string; relation?: ConnectRelation; /** A message from a lifeline handle: the index in time order of the message it follows, -1 before the first (#680); absent: after the last one. */ after?: number }
  /** Create Relationship... on two selected nodes (D97): the host asks the relationship-kind table, picks a valid kind (or uses `relation`) and writes it as one model edit. */
  | { kind: "relate"; sourceId: string; targetId: string; relation?: RelationshipKind }
  /** A node of `paletteKind` and the `relation` line from `sourceId` to it, as one edit; the node at (x, y) relative to the source's container. */
  | { kind: "connectNew"; sourceId: string; relation: "succession" | "transition"; paletteKind: string; x: number; y: number; /** The name confirmed in the inline input (the next free one when absent). */ name?: string; /** `node`: select the new node afterwards (a quick handle gesture) instead of the line. */ focus?: "node" }
  /** A message from lifeline `sourceId` to a lifeline the host adds (D154): it asks which part to show, shows it near (x, y) and writes the message after the previous one, as one model edit. */
  | { kind: "connectNewLifeline"; sourceId: string; x: number; y: number; /** The message goes after the message with this index in time order, -1 before the first (#680). */ after?: number }
  /** Rewrite one end of the line `id` to end at `nodeId`. */
  | { kind: "reconnect"; id: string; end: "source" | "target"; nodeId: string }
  /** Trigger, guard and effect of the transition edge `id`, as text (a missing field is left as it is). */
  | { kind: "setTransition"; id: string; changes: { trigger?: string; guard?: string; effect?: string } }
  /** `impact`: Alt+Delete, always show the deletion impact report before deleting (D109). */
  | { kind: "deleteFromModel"; ids: string[]; impact?: boolean }
  /** Duplicate the elements of the nodes (D108): copies next to the originals, each with a node near its original. */
  | { kind: "duplicate"; ids: string[] }
  /** Redefine an inherited feature of the usage of node `id`, also a nested one such as `engine.power` (D109). */
  | { kind: "redefine"; id: string }
  /** Add an item usage (`in item parcel : Parcel;`) to the action of node `id`, from its items compartment (D113). The host asks for the name, direction and type. */
  | { kind: "addItem"; id: string }
  /** The entry, do or exit action of the state of node `id` (D115): `add` or `set` ask for the action, `remove` deletes it. */
  | { kind: "stateAction"; id: string; op: "add" | "set" | "remove"; action: "entry" | "do" | "exit" }
  /** Add a transition between the states of node `id` (D115): the host asks for the source, the target and the trigger. */
  | { kind: "addTransition"; id: string }
  /** Change the direction (in, out, inout or none) of the port, item or attribute usage of node `id` (D113). The host asks which. */
  | { kind: "setDirection"; id: string }
  | { kind: "rename"; id: string; name: string }
  | { kind: "setProperties"; id: string; changes: PropertyChanges }
  | { kind: "goToDefinition"; id: string }
  /** "Shown In…" for node `id`: the same list as in the model tree (D184). */
  | { kind: "shownIn"; id: string }
  /** Nest by dropping (D33): move the declaration of node `id` into the element of node `targetId` (the diagram's root when absent). */
  | { kind: "nest"; id: string; targetId?: string };

import type { RelationshipKind } from "../shared/edit/relationship-kinds.js";
import type { ConnectRelation, NodeCommand, DiagramGesture, DragReport } from "../ui-gestures.js";
export type { ConnectRelation, NodeCommand };


export type AlignCommand = "alignLeft" | "alignRight" | "alignTop" | "alignBottom" | "alignCenter" | "alignMiddle" | "distributeHorizontal" | "distributeVertical" | "arrangeRow" | "arrangeColumn" | "arrangeGrid" | "sameWidth" | "sameHeight" | "sameSize";
/** The bar problems of a drawn diagram (webview `bar.ts`), and the area it covers. */
/** One layout the automatic layout tried (D217). */
export interface LayoutCandidateReport { strategy: string; crossings: number; problems: number; width: number; height: number }
export interface BarSummary { meetsBar: boolean; crossings: number; /** The turns of all lines as drawn (issue 1037). */ turns?: number; /** The first 10 crossings, also when there are few enough. */ crossingItems?: string[]; problems: { code: string; /** How many there are; `items` names the first 10. */ count: number; items: string[]; message: string }[]; width: number; height: number; /** Lines routed by hand that the layout kept, and those it had to draw again (#1073). Not stored. */ routesKept?: number; routesRedrawn?: number; /** The crossings and other problems that the kept ones bring: more than the layout has without them. */ routesCrossings?: number; routesProblems?: number; /** The strategy of the layout that was drawn (`layered` is the layout without one) and every layout that was tried (D216, D217). Not stored. */ strategy?: string; candidates?: LayoutCandidateReport[] }

export type DiagramCommand = "autoLayout" | "fit" | "zoomIn" | "zoomOut" | "selectAll" | "toggleSnap" | "toggleHelperLines" | "togglePalette" | "toggleProperties" | "toggleFocus" | "toggleZoomDetail" | "showShortcuts" | AlignCommand;

/** `relationRow`: click the row of Connected to or Flows in Properties with this text (integration tests only). */
export type TestGesture = DiagramGesture | { kind: "relationRow"; text: string };

/** The choices about the palette and the Properties panel (D199). A panel hidden for lack of room is not a choice. */
export interface PanelView { paletteHidden?: boolean; propsHidden?: boolean; paletteW?: number; propsW?: number }

/** How many selections each side had made when a message was sent, so that crossing messages have an order (`selection-turns.ts`). */
export interface Turns {
  /** Selections the user made in the page. */
  chosen: number;
  /** Selections the extension asked the page for. */
  asked: number;
}

export type HostToWebview =
  /** The defaults of the view settings `sysml.diagram.zoomDetail` and `sysml.diagram.focusSelected`: sent on `ready` and when a setting changes. A choice made in the view wins. */
  | { type: "viewSettings"; zoomDetail: boolean; focusSelected: boolean }
  /** The user's panel choices: sent on `ready`, and when they change in another diagram. */
  | { type: "panels"; view: PanelView }
  /** `generation` is the document generation (bumped by every load); the webview echoes it in its edits so stale ones can be dropped. */
  | { type: "render"; viewModel: ViewModel; generation: number }
  /** Copy the whole diagram to the clipboard as a PNG; the webview answers with `copyResult`. */
  | { type: "copyImage"; requestId: number; theme: PngTheme }
  | { type: "exportPng"; requestId: number; theme: PngTheme; /** The SVG text of the whole diagram instead of a PNG (`pngResult.svg`). */ svg?: boolean; /** Cap on the image width in px (default 1600). */ maxWidth?: number; /** Test artifact: the editor window with the palette and properties panel drawn from the live DOM, in the editor's own theme. */ panels?: boolean }
  | { type: "getMetrics"; requestId: number }
  /** `whole`: Auto-layout lays out the whole diagram even when nodes are selected (the agent tool). */
  | { type: "command"; name: DiagramCommand; whole?: boolean; /** With `whole`: nodes placed by hand keep their box (D217). */ keepPlaced?: boolean; /** The layout may run in another direction than the stored one when nothing meets the bar in it (D216). */ turn?: boolean }
  /** The host cleared its hover state: the webview reports its next hover even when it is unchanged. */
  /** Lay out the groups that differ from the stored ones, leaving the rest of the diagram where it is, and answer with one `groups` edit (add-layout-groups D217). */
  | { type: "layoutGroups"; label: Extract<DiagramEdit, { kind: "groups" }>["label"]; groups: DiagramGroup[] | null; strategy?: string | null }
  | { type: "resetHover" }
  /**
   * Select nodes. `reveal`: scroll them into view with the smallest pan (no edit, nothing becomes dirty); with no `ids` the whole drawing is
   * fitted instead (Go Up when the node is no longer shown, D186). `focus`: the canvas gets keyboard focus afterwards.
   * The numbers say what the extension had seen: a page where the user selected something since keeps that (#1075).
   */
  | ({ type: "select"; ids: string[]; reveal?: boolean; focus?: boolean } & Partial<Turns>)
  /**
   * Drill-down state of this panel (D185, D187), sent after the first drawing and whenever diagram files, open diagrams or the model change.
   * Not part of `render`: finding it reads every diagram file once and the drawing must not wait for that.
   */
  | ({ type: "inside" } & InsideState)
  /** What Properties lists for the selection `node` (absent: nothing selected, the diagram itself); the groups are left out when empty (D188). */
  | ({ type: "relations" } & RelationsState)
  | { type: "testGesture"; requestId: number; gesture: TestGesture }
  /** The tutor: spotlight a node (id) or a selector with a callout; answered with a `gestureResult` (error when the target is missing). `text` is plain text. */
  | { type: "highlight"; requestId: number; node?: string; selector?: string; text: string }
  | { type: "clearHighlights" }
  | { type: "typeSuggestionsResult"; requestId: number; items: { name: string; qualifiedName: string; library: boolean }[] }
  /** The answer to `nameCheck`: why the name cannot be used (absent: fine), and the default name of the kind. */
  | { type: "nameCheckResult"; requestId: number; problem?: string; suggested?: string }
  /** A model edit was refused or failed; shown in the properties panel as well as in a notification. */
  | { type: "notice"; message: string; /** Shown but not spoken: another view of this diagram speaks it. */ quiet?: boolean }
  /**
   * What the user just did from this page (a model edit, a command, Undo or Redo) is done: `text` says it for a screen reader (D195). Sent only to the
   * view the user acted in, never for an edit made elsewhere.
   */
  | { type: "editDone"; text: string }
  /** The host did not apply the last diagram edit (stale or refused): the webview draws the committed state again. */
  | { type: "editRejected" }
  /** The host applied the last diagram edit; sent after any render it caused, so a preview is dropped even when the drawing did not change. */
  | { type: "editApplied" };

/** Edges, in the metrics: absolute canvas coordinates. */
export interface MetricsEdge {
  id: string;
  source: string;
  target: string;
  /** The polyline as drawn. */
  points: { x: number; y: number }[];
  /** Notation style (`satisfy`, `derivation`, ...) and the drawn label. */
  style?: string;
  label?: string;
  /** Messages: position in time order, and the marker for an order the model leaves open. */
  order?: number;
  unordered?: boolean;
  /** The drawn label box, its lines of text, and whether it has a stored layout. */
  labelBox?: { x: number; y: number; w: number; h: number };
  labelLines?: string[];
  labelLaidOut?: boolean;
}

/** Two lines that cross, as the webview measured them: edge ids, drawn names, and the point (canvas coordinates). */
/** The routing intents one automatically routed line fails (#682): `shortfall` is px for the end setback, else a count. */
export interface IntentFailureReport { edge: string; name: string; failed: { intent: string; shortfall: number }[] }

export interface CrossingPair { a: string; b: string; aId: string; bId: string; x: number; y: number }

export interface DiagramMetrics {
  /** Absolute canvas coordinates. */
  nodes: MetricsNode[];
  edges: MetricsEdge[];
  overlaps: number;
  /** Text elements wider than their box. */
  overflows: number;
  /** Child nodes whose box is not inside their parent's box. */
  outsideParent: number;
  /** Child nodes that intersect their parent's header or compartment area (they belong below it). */
  nodesOverCompartments: number;
  /** Edge segments that are neither horizontal nor vertical. */
  diagonalSegments: number;
  /** Edges with a segment through the interior of one of their own end nodes (an end that contains the other is skipped). */
  edgesThroughEndNodes: number;
  /** Edge labels whose box overlaps one of the edge's end nodes. */
  labelsOverEndNodes: number;
  /** Edge labels crossed by their own edge's line. */
  labelsOnOwnEdge: number;
  /** Ports whose centre is more than 2 px from their owner's border. */
  portsOffBorder: number;
  /** Edge labels intersecting any node box grown by 2 px (containers that hold the label excepted). */
  labelsOverNodes: number;
  /** Pairs of intersecting edge labels. */
  labelsOverLabels: number;
  /** Pairs of segments of different edges that are collinear and overlap by more than 4 px. */
  edgeOverlaps: number;
  /** Places where two lines cross at an angle (a hop is drawn at each), and which lines they are. */
  edgeCrossings: number;
  crossingPairs: CrossingPair[];
  /** Labels the user placed: touching a node, or outside the canvas. */
  userLabelsOverNodes: number;
  userLabelsOffCanvas: number;
  /** Ids of the selected nodes and lines, however they were selected. */
  selected: string[];
  /** The tutor callout text while a highlight is shown. */
  highlight?: string;
  /** The last text the live region said (D195). */
  announcement?: string;
  /** Labels of the open context menu's items (empty when none is open). */
  menu: string[];
  /** Selected nodes that carry an accessible name (aria-label). */
  selectedNamed: number;
  /** Resize handles drawn. */
  handles: number;
  /** Bend and segment handles of the selected line, and its label's handles. */
  routeHandles: number;
  labelHandles: number;
  /** Nodes drawn as inherited features. */
  inheritedNodes: number;
  /** Labels of the palette items, the active tool, and what the properties panel shows. */
  palette: string[];
  /** The text in the palette search field (the palette lists only the tools that match it). */
  paletteSearch: string;
  tool?: string;
  properties: { visible: boolean; id?: string; kind?: string; qualifiedName?: string; fields: Record<string, { value: string; disabled: boolean }>; note?: string; /** Inside, Connected to and Flows as listed now: the group title and the text of each row (D188). */ relations?: { title: string; rows: string[] }[] };
  /** The lines among `selected` that were selected with a modifier click, a lasso or Shift+Space (not the one a plain click selects). */
  selectedLines?: string[];
  /** An inline name editor is open. */
  inlineEditor: boolean;
  /** With an inline input open: its text, the error shown under it, and what it edits (`rename`, `add`, `quick` or `doc`). */
  inline?: { value: string; error?: string; purpose: string };
  /** The palette ghost: the kind, the name it shows, and whether it is placed (waiting for the name). */
  paletteGhost?: { kind: string; name: string; placed: boolean };
  /** The per-diagram description toggle. */
  descriptions: boolean;
  /** The toolbar toggles: snap to grid and helper lines (kept with the open diagram view), and the helper lines drawn now. */
  snap: boolean;
  helperLines: boolean;
  guides: number;
  /** While a node is dragged: the containers that could take it, the ones that cannot (faded), and what lies under the pointer. */
  dropFeedback?: { valid: string[]; invalid: string[]; hover?: "valid" | "invalid" };
  /** The legend is on: its entries (node and line kinds drawn). */
  legend?: string[];
  /** `light`, `dark` or `hc`, from the editor theme. */
  theme: string;
  focusable: boolean;
  /** Zoom factor. */
  zoom: number;
  /** The view options #883 and #884 (view only): whether each is on, whether the low-detail drawing applies now, and what it marks. */
  viewOptions?: { zoomDetail: boolean; lowDetail: boolean; bigNames: number; detailHidden: number; focus: boolean; kept: number; dimmed: number };
  /** The pan and zoom, and the size of the canvas in px. */
  view: { x: number; y: number; k: number };
  canvas: { w: number; h: number };
  /** The part of the canvas that the palette and Properties leave free (canvas px): where a drawing is fitted. */
  freeCanvas: { left: number; right: number };
  /** Selected-line highlight strokes drawn. */
  highlights: number;
  /** Nodes not drawn because they are outside the visible area (diagrams of 300 nodes or more). */
  culled: number;
  /** Times a line was drawn with its old route between the release of a drag and the host's answer (D22): 0. */
  staleDraws: number;
  /** A ghost line is on screen (its target when it snaps to one, and why it cannot connect to the node under it), the quick bar's items, the quick-connect and reconnect handles drawn. */
  ghost?: { target?: string; invalid?: string; points: number };
  quickBar: string[];
  /** With the quick bar open: where it sits and where the ghost line ends (canvas coordinates). */
  quickAnchor?: { bar: { x: number; y: number }; ghostEnd: { x: number; y: number } };
  connectHandles: number;
  reconnectHandles: number;
  /** Whether the canvas shows a focus outline now (the computed outline style is not "none"). */
  focusOutline: boolean;
  /** The computed fill of the first user-coloured shape of each node with a fill style (D112), as the webview paints it. */
  nodeFills: Record<string, string>;
}

/** What the strip, the markers and the node menu need to know (D185, D187). Sent per panel, as the origin belongs to the editor group. */
export interface InsideState {
  /** Ids of the nodes whose element has a diagram of its own or its definition's (Open Inside opens one): they get a marker. */
  markers: string[];
  /** The path above the canvas, outermost first; the last level is the open diagram (never a button). */
  path: PathLevelState[];
  /** Whether Go Up has a parent diagram. */
  canGoUp: boolean;
  /** The diagram has never been saved (D183): show the notice with Save. */
  unsaved: boolean;
}

/** One row of Connected to or Flows: the other end, the connector or flow, and where the other end is. */
export interface RelationRow {
  name: string;
  qualifiedName: string;
  /** The connector or flow, by name. */
  via?: string;
  /** The other end is not on the diagram. */
  outside: boolean;
  /** The node of the other end when it is on the diagram. */
  id?: string;
  /** Not on the diagram and nested (`hq.desk`): the outer part, which a diagram may show instead. */
  within?: string;
  /** Shown in: the diagram file that shows the element, with the node that does, or the package of the requirements table. */
  diagram?: string;
  itemId?: string;
  table?: string;
}

export interface RelationGroup { kind: "connection" | "flow" | "typed" | "satisfy" | "shown"; title: string; rows: RelationRow[] }

/** What Properties lists under Inside, Connected to and Flows (D188). */
export interface RelationsState {
  /** The selected node; absent for the diagram itself. */
  node?: string;
  /** What Open Inside would do, for a selected node. */
  inside?: string;
  /** For a selected node: whether Open Inside has anything to open from here (#1033). Absent: not answered. */
  canOpenInside?: boolean;
  /** Why it has not, for the tooltip of the disabled button and the menu item. */
  openInsideWhy?: string;
  groups: RelationGroup[];
}

/** One level of the path. `button`: activating it sends `openLevel` with its index in `path`. */
export interface PathLevelState {
  label: string;
  button: boolean;
  /** Qualified name of the level's element, when it has one. */
  qualifiedName?: string;
}

export type WebviewToHost =
  | { type: "ready" }
  /** The user hid, showed or resized a panel: kept for all diagrams, never in a file (D199). */
  | { type: "panels"; view: PanelView }
  /**
   * Open Inside for the node `id` (absent: the single selected node), as Enter, the node menu, the strip button and the marker do (D184).
   * Go Up does what Shift+Enter does. `openLevel` activates level `index` of the last `inside.path`. The host does the same as the commands
   * `sysml.diagram.openInside` and `sysml.diagram.goUp`; the webview applies the guards of D184 (focus, selection, repeat) before sending.
   */
  | { type: "openInside"; id?: string }
  | { type: "goUp" }
  /** The Save button of the unsaved notice: the normal save of this diagram (D183). */
  | { type: "saveDiagram" }
  | { type: "openLevel"; index: number }
  /** A row of Connected to or Flows whose other end is not on the diagram: open a diagram that shows it, selected (D188). */
  | { type: "openRelation"; qualifiedName: string; within?: string }
  /** A row of Shown in: open the diagram with its node `itemId` selected, or the requirements table with `qualifiedName` selected (D198). */
  | { type: "openShown"; qualifiedName: string; diagram?: string; itemId?: string; table?: string }
  /** The first drawing is done: layout and render times in ms (webview clock). */
  | { type: "rendered"; layoutMs: number; renderMs: number }
  /** Positions the webview computed for nodes that had none (relative to the parent node), and routes for edges. */
  | { type: "layoutChanged"; nodes: NodeBox[]; edges: EdgePoints[] }
  /** The line crossings of the drawing after a layout or render (D148): the lint reads them; the host routes nothing. */
  | { type: "crossings"; edgeCrossings: number; pairs: CrossingPair[]; intents?: IntentFailureReport[]; /** The bar of the drawing (D217). */ bar?: BarSummary }
  /** `generation` is that of the last render the edit was made on. */
  | { type: "edit"; edit: DiagramEdit; generation?: number }
  | ({ type: "selection"; ids: string[]; /** A selected row of a compartment (the qualified name of its element), or the description of the node (#1034). */ row?: string; doc?: true } & Partial<Turns>)
  /** The live region said this (D195); the host keeps the last one for `sysml_ui_state`. */
  | { type: "announced"; text: string }
  /** The node or edge id under the pointer; `id` absent when the pointer left the diagram. Throttled by the webview. */
  | { type: "hover"; id?: string }
  | { type: "relink"; id: string }
  /** `id`: the node the command was chosen on (absent: the selection). */
  | { type: "nodeCommand"; command: NodeCommand; id?: string; /** The ids selected, for copy. */ ids?: string[]; /** A value from the Properties view (a change of a group's arrangement or title). */ arg?: unknown }
  | { type: "model"; intent: ModelIntent; generation?: number }
  /** What an open name or description field would save if it were left now; without `intent`: nothing. The host saves it when the tab is closed (#1059). */
  | { type: "draft"; intent?: ModelIntent }
  /**
   * Is `name` free? For a new element of `kind` in the element of node `ownerId` (the diagram's root when absent), or, with `siblingOf`,
   * in the owner of that node's element (`rename`: that element itself is renamed). The answer also carries the default name of `kind`.
   */
  | { type: "nameCheck"; requestId: number; name: string; kind?: string; ownerId?: string; siblingOf?: string; rename?: boolean }
  /** Completion for the type field of the properties panel. */
  | { type: "typeSuggestions"; requestId: number; id: string; query: string }
  /** Qualified names dropped from the tree onto the diagram. */
  | { type: "dropElements"; names: Dragged[]; x?: number; y?: number }
  /** A drop from the Model tree: VS Code hands a webview the handles of the dragged rows only, never what the extension put on the drag. */
  | { type: "dropTreeRows"; handles: string[]; x?: number; y?: number }
  | { type: "pngResult"; requestId: number; base64: string; svg?: string; error?: string }
  /** `base64` is the PNG that was produced; `copied` says whether the clipboard took it (`error` when not). */
  | { type: "copyResult"; requestId: number; base64: string; copied: boolean; error?: string }
  | ({ type: "metricsResult"; requestId: number } & DiagramMetrics)
  | { type: "gestureResult"; requestId: number; error?: string; move?: DragReport }
  | { type: "openAsText" }
  | { type: "error"; message: string };

/** A dragged element: its qualified name; with several projects also its file, because their names repeat. */
export type Dragged = string | { name: string; uri: string };

/** The dragged elements in a payload or message, which can come from outside the extension. */
export function draggedOf(v: unknown): Dragged[] {
  if (!Array.isArray(v)) return [];
  return v.flatMap((x: unknown): Dragged[] => {
    if (typeof x === "string") return [x];
    const o = x as { name?: unknown; uri?: unknown } | null;
    return o && typeof o === "object" && typeof o.name === "string" && typeof o.uri === "string" ? [{ name: o.name, uri: o.uri }] : [];
  });
}

/** MIME type the tree puts its dragged element references under. The payload is a JSON array of `Dragged`. */
export const ELEMENT_MIME = "application/vnd.sysml-editor.elements";

/** MIME type VS Code itself puts the dragged rows of the Model tree under: `{"id": "sysmlModel", "itemHandles": [...]}`. */
export const TREE_MIME = "application/vnd.code.tree.sysmlmodel";

/** The row handles in a payload of `TREE_MIME`; empty when it is something else. */
export function treeHandlesOf(raw: string): string[] {
  try {
    const h = (JSON.parse(raw) as { itemHandles?: unknown } | null)?.itemHandles;
    return Array.isArray(h) ? h.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}
