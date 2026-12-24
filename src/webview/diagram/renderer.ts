/**
 * The seam between the diagram and whatever draws it (design D7): the SysML notation sits behind
 * this class so the drawing technology can be replaced. This implementation is hand-built SVG,
 * with the interaction logic in `interaction.ts` and the drawing in `svg.ts`.
 */
import { barProblems, type BarResult } from "./bar.js";
import type { GroupCommand, VisibilityCommand } from "../../ui-gestures.js";
import { ELEMENT_MIME, TREE_MIME, draggedOf, treeHandlesOf, type ConnectRelation, type DiagramEdit, type Dragged, type EdgePatch, type DiagramMetrics, type IntentFailureReport, type AlignCommand, type ModelIntent, type NodeCommand, type PngTheme, type RelationRow, type TestGesture } from "../../diagram/protocol.js";
import type { ViewModel, VmNode } from "../../diagram/view-model.js";
import { CULL_MIN_NODES, culledIds } from "./cull.js";
import { PAD, absoluteBoxes, boundsOf, countOutsideParent, countOverCompartments, countOverlaps, describeBox, descriptionBox, partRows, type Box, type Measure, type Pt } from "./geometry.js";
import { planAlign, planDistribute, type AlignMode, type DistributeMode } from "./align.js";
import { planArrange, planSameSize, type ArrangeMode, type SameSizeMode } from "./arrange.js";
import type { Guide } from "./guides.js";
import { legendEntries } from "./legend.js";
import { InlineInput } from "./inline-input.js";
import { DOC_SHAPES, UNNAMED_KINDS, defaultStem, nextFreeName } from "../../diagram/authoring.js";
import { addLoopPoint, lassoSelect, MIN_LASSO_POINTS } from "./lasso.js";
import { DRAG_THRESHOLD, GRID, applyPlan, describeMove, dropFeedbackAt, handleBoxes, Interaction, planResize, snap, stepTab, tabOrder, type DropFeedback, type InteractionHost, type LaneBounds, type PointerInput, type Scene } from "./interaction.js";
import { laneFrames, planLanes } from "./swimlanes.js";
import type { DragReport } from "../../ui-gestures.js";
import type { LayoutResult } from "./layout.js";
import { checkEdges, crossingPairs } from "./metrics.js";
import { snapPointsOf } from "./snap.js";
import type { EdgeSnaps } from "../../shared/diagram-format.js";
import { compartmentLabel, drillItems, relatePair, setMenuItemDisabled, showMenu, type MenuItem } from "./menu.js";
import { outlineAt } from "./group-hulls.js";
import { groupName, nodesOf } from "../../diagram/groups.js";
import { markerAt, markerRect, markerSvg, pinShift, type MarkerSpec } from "./marker.js";
import { labelHit, layoutAt, moveBox, resizeBox, toggleWrap, type LabelLayout } from "./labels.js";
import { addBend, adjustRoute, staleRoute, moveEndToSnap, dragBend, dragSegment, isHorizontal, routeHandleAt, keepSnapPoints, segmentAt, snapRouteEnds } from "./route-edit.js";
import { clean, pickEdge, routeFits, type Side } from "./routing.js";
import { afterIndexOf, landingIndex, lifelineHandle, messageRowYs, ordinalOf, defaultNodeSize, endProblem, ghostRoute, ghostSvg, handleBoxesOf, handleKey, handleKeyActs, handleRelation, handleSides, hasHandles, lineRelation, nearestLifeline, pickerKey, sideAt, successorPlacement } from "./connect.js";
import { handlePickerItems, quickBarItems, type PaletteItem } from "../../diagram/palette.js";
import { buildScene } from "./scene.js";
import { looksLikeShorthand, parseShorthand } from "../../shared/shorthand-parse.js";
import { arrowPan, wheelFactor } from "./view-input.js";
import { announcer } from "../shared/announce.js";
import { clearDetail, drawDetail, fullName, isLowDetail, zoomBucket } from "./zoom-detail.js";
import { applyFocusClasses, focusKept } from "./focus.js";
import { MODE_NAMES, describeOffset, edgeName, keySays, modeHint, nodeName, toggleAnnouncement, type ModeKind } from "../../diagram/spoken.js";
import { lastNames } from "../../shared/model/names.js";
import { itemAnnouncement, selectionAnnouncement, selectionChange } from "./names.js";
import { acrossStep, arrowStep, movedSegment, pickStep, placeSpot, toggled } from "./key-modes.js";
import { keyAction } from "./keymap.js";
import { fitIn, freeArea, panToReveal, type Rect } from "./reveal.js";
import { refusal, Tools, type FramePart, type Suggestion, type Tool } from "./tools.js";
import { DARK_PALETTE, LIGHT_PALETTE, applyNodeStyles, buildSvg, type SvgResult, edgeHandlesSvg, esc, contextHighlightSvg, highlightSvg, overlaySvg, wrapStandalone } from "./svg.js";

export type Metrics = DiagramMetrics;

export interface DiagramRenderer {
  render(viewModel: ViewModel, layout: LayoutResult): void;
  getMetrics(): Metrics;
  /** Standalone SVG in a fixed theme, without editor chrome (`light`), or the editor appearance with selection (`editor-dark`). */
  toSvgString(theme: PngTheme, o?: { markers?: boolean }): string;
}

import { centreOn, findKeyAction, findMatches, findCount, findStatus, stepMatch } from "./find.js";
import { diagramDescription, diagramName } from "./summary.js";
import { SEQ_CTX_HEAD, sequenceContext, type SeqContext } from "./sequence-layout.js";
const SVG_NS = "http://www.w3.org/2000/svg";

/** Pan and zoom state. */
export interface View { x: number; y: number; k: number }

export interface RendererCallbacks {
  onView(v: View): void;
  onEdit(edit: DiagramEdit): void;
  onSelection(ids: string[], part?: { row?: string; doc?: true }): void;
  /** The node or edge id under the pointer; undefined when it left the diagram. Called only on a change. */
  onHover(id: string | undefined): void;
  onRelink(id: string): void;
  onNodeCommand(command: NodeCommand, id: string | undefined, ids: string[], arg?: unknown): void;
  onDrop(names: Dragged[], at?: { x: number; y: number }): void;
  /** Rows of the Model tree were dropped (their handles). */
  onDropRows(handles: string[], at: { x: number; y: number }): void;
  onModel(intent: ModelIntent): void;
  /** The edit an open name or description field would make if it were left now; undefined when there is none. The host makes it when the tab is closed (#1059). */
  onDraft?(intent: ModelIntent | undefined): void;
  suggest(id: string, query: string): Promise<Suggestion[]>;
  /** Open the inside of node `id` (the marker, Enter, the menu); absent: the single selected node. */
  onOpenInside(id?: string): void;
  onGoUp(): void;
  /** A row of Connected to or Flows in Properties (D188). */
  onRelation(row: RelationRow): void;
  /** Whether a name is free for a new or renamed element, and the default name of the kind. */
  checkName(req: { name: string; kind?: string; ownerId?: string; siblingOf?: string; rename?: boolean }): Promise<{ problem?: string; suggested?: string }>;
}

/** A redraw this soon after the result of the user's own edit was said belongs to that edit. */
const OWN_EDIT_MS = 1500;
/** How long the reason of a return to a lane waits for the result of the move. */
const LANE_REASON_MS = 500;


export class SvgRenderer implements DiagramRenderer {
  private vm?: ViewModel;
  private rel = new Map<string, Box>();
  private mins = new Map<string, { w: number; h: number }>();
  private layoutRoutes = new Map<string, Pt[]>();
  private scene: Scene;
  private preview?: Map<string, Box>;
  private band?: Box;
  private drawn = { routes: new Map<string, Pt[]>(), labels: new Map<string, Box>(), labelLines: new Map<string, string[]>(), laidOut: new Set<string>(), hitRoutes: new Map<string, Pt[]>(), intentFailures: [] as { edge: string; failed: { intent: string; shortfall: number }[] }[], bounds: undefined as Box | undefined, hulls: [] as SvgResult["hulls"], frameBox: undefined as Box | undefined };
  /** A route or label gesture in progress, and what it draws instead of the stored layout. */
  private rg?: LineGesture;
  /** Alt is held: a dragged line end is not snapped to a snap point of a rectangle (D146). */
  private altDown = false;
  private overrides = new Map<string, { points?: Pt[]; label?: LabelLayout | null }>();
  private readonly world: SVGGElement;
  private readonly overlay: SVGGElement;
  private view: View = { x: 0, y: 0, k: 1 };
  private space = false;
  private panStart?: View;
  readonly svg: SVGSVGElement;
  readonly ia: Interaction;
  readonly tools: Tools;
  private tool?: Tool;
  /** A keyboard mode in place of a drag (D194), and moving without selecting (Shift+Space, D193). */
  private mode?: KeyMode;
  private browse?: { cur: string };
  private readonly hint: HTMLElement;
  private editor?: InlineInput;
  /** The node a rename or description input is on. */
  private editing?: string;
  /** The palette ghost (a dashed node with the default name that follows the pointer, then stays where it was placed), or the node a quick-bar choice will add. */
  private pg?: { kind: string; name: string; at?: Pt; placed: boolean; quick?: boolean };
  /** A connection being drawn: from a node (palette tool or quick-connect handle) or from a line's end being moved. */
  private cg?: ConnGesture;
  /** The quick bar over the end of a line released on empty canvas, and the line it belongs to. */
  private quick?: { el: HTMLElement; at: Pt; items: string[]; source: string; relation: "succession" | "transition"; side?: Side };
  /** The pointer height over the lifeline whose handle shows (issue 680): the handle sits on the dashed line at this height. */
  private handleY?: number;
  /** The lifeline `handleY` is for: on another one the handle stands at its own place. */
  private handleYOf?: string;
  /** A node a handle gesture asked the host to create: when it appears its name opens for rename (D151), until the deadline. */
  private pendingRename?: { until: number; rename: boolean };
  /** A line drawn from a handle: its route leaves from this side once the host has written it. */
  private pendingSide?: { source: string; target: string; side: Side };
  private readonly tip: HTMLElement;
  /** Ids of the nodes that have a diagram of their own and whether Go Up has a parent (the `inside` message, D187). */
  private markerIds = new Set<string>();
  private canGoUp = false;
  private markerK = 1;
  private lastPoint: Pt = { x: 0, y: 0 };
  /** An edge (succession, transition, message) selected by a click on it; edges are not part of the node selection. */
  private selectedEdge?: string;
  private lastFramePress?: { part: FramePart; t: number };
  /** Lines selected by a lasso, besides `selectedEdge` (a click selects one line; a loop can select several). */
  private lassoEdges = new Set<string>();
  /** The Lasso toolbar toggle: a drag on empty canvas draws a loop (Alt-drag does it with the toggle off). */
  private lassoMode = false;
  /** The toolbar follows the mode (it also changes through a test gesture). */
  onLassoModeChange?: (on: boolean) => void;
  private lasso?: { pts: Pt[]; add: boolean; baseNodes: string[]; baseEdges: string[] };
  /** The view is still the automatic fit of the first open: a resize fits again, the first pan or zoom by the user ends it. */
  private autoFit = false;
  /** Zooming out stops here: 10%, or the zoom at which a very large drawing fits. */
  private minZoom = 0.1;
  /** Routes released by the user and drawn until the host confirms; a drawing that differs from them counts as a stale draw (a test measure). */
  private readonly pendingRoutes = new Map<string, Pt[]>();
  private staleDraws = 0;
  /** The node a dragged node would nest into (or leave, without an id) when released. */
  private dropTarget?: { id?: string };
  private dropFrom?: string;
  /** While one node is dragged: the containers that could take it and those that cannot (D111). */
  private dropFb?: DropFeedback;
  /** Helper lines drawn while a drag lines up with neighbours (D111). */
  private guides?: Guide[];
  /** A pointer-down held by the `dragHold` test gesture, until `dragEnd`. */
  private held?: { at: Pt };

  constructor(host: HTMLElement, private readonly measure: Measure, private readonly cb: RendererCallbacks) {
    this.svg = document.createElementNS(SVG_NS, "svg");
    this.svg.setAttribute("class", "diagram");
    this.svg.setAttribute("tabindex", "0");
    this.svg.setAttribute("role", "application");
    this.svg.setAttribute("aria-label", "SysML diagram");
    this.svg.setAttribute("aria-description", "Tab and Shift+Tab move between elements and their lines, Home and End go to the first and last. Enter opens the inside of the selected element. Arrow keys move it, Delete removes it from the diagram. Shift+Space adds more elements to the selection. Shift+F10 opens the menu of the selection. Plus, minus, 0 and 1 zoom. ? shows all keys.");
    this.world = document.createElementNS(SVG_NS, "g");
    this.world.setAttribute("class", "world");
    this.overlay = document.createElementNS(SVG_NS, "g");
    this.overlay.setAttribute("class", "overlay");
    this.svg.append(this.world, this.overlay);
    host.append(this.svg);
    this.tip = document.createElement("div");
    this.tip.className = "ghost-tip";
    this.tip.hidden = true;
    this.tip.setAttribute("role", "tooltip");
    host.append(this.tip);
    this.hint = document.createElement("div");
    this.hint.className = "mode-hint";
    this.hint.hidden = true;
    host.append(this.hint);
    const ihost: InteractionHost = {
      onSelection: (ids) => { this.clearMarks(); this.repaint(); this.tools.setSelection(this.vm, ids); this.announceSelection(ids); cb.onSelection(ids); },
      onPreview: (boxes, band) => { this.preview = boxes; this.band = band; this.repaint(); },
      onEdit: (edit) => cb.onEdit(this.withRoutes(edit)),
      onPan: (dx, dy) => {
        this.closeQuick();
        this.panStart ??= { ...this.view };
        this.view = { ...this.view, x: this.view.x + dx, y: this.view.y + dy };
        this.applyView();
      },
      onPanEnd: () => { this.panStart = undefined; this.autoFit = false; cb.onView(this.getView()); },
      onMenu: (id) => this.openMenu(id),
      onDropTarget: (t, dragged) => { this.dropTarget = t; this.dropFrom = dragged; this.repaintOverlay(); },
      onDropFeedback: (f) => { this.dropFb = f; this.repaintOverlay(); },
      onGuides: (g) => { this.guides = g; this.repaintOverlay(); },
      // Said together with the result of the move, which would replace it otherwise.
      onLaneReturn: () => { const why = "The performer comes from the model, so the action stays in its lane."; this.tools.notice(why, true); announcer().settle(why, LANE_REASON_MS); },
      onNest: (id, targetId) => { this.preview = undefined; this.repaint(); cb.onModel({ kind: "nest", id, ...(targetId !== undefined ? { targetId } : {}) }); },
      zoom: () => this.view.k,
      setTimer: (fn, ms) => setTimeout(fn, ms),
      clearTimer: (t) => clearTimeout(t as ReturnType<typeof setTimeout>),
    };
    this.ia = new Interaction(ihost);
    this.scene = this.ia.scene;
    this.tools = new Tools(host, { onModel: (i) => cb.onModel(i), suggest: (id, q) => cb.suggest(id, q), chooseTool: (t) => { const was = this.tool; this.setTool(t); if (t) this.sayTool(); else if (was) this.say(keySays.toolOff(this.toolName(was))); }, toggleDescriptions: (show) => cb.onEdit({ kind: "style", descriptions: show }), toggleLegend: (show) => cb.onEdit({ kind: "style", legend: show }), toggleContainment: (show) => cb.onEdit({ kind: "style", containment: show }), toggleQuickHandles: (show) => cb.onEdit({ kind: "style", quickHandles: show }), toggleSequenceContext: (show) => cb.onEdit({ kind: "style", sequenceContext: show }), toggleSwimlanes: (show) => cb.onEdit({ kind: "style", swimlanes: show }), onFrameText: (part, text) => cb.onEdit({ kind: "frameText", part, text }), onStrategy: (strategy) => cb.onNodeCommand("setLayoutStrategy", undefined, [], { strategy }), onGroup: (command, ids, arg) => cb.onNodeCommand(command, ids[0], [...ids], arg), onRelation: (row) => cb.onRelation(row), onResetRoute: (id) => this.resetRoute(id) });
    this.wire();
  }

  // ---- drawing ---------------------------------------------------------------------------

  render(viewModel: ViewModel, layout: LayoutResult): void {
    const known = new Set(this.vm?.edges.map((e) => e.id));
    const knownNodes = new Set(this.vm?.nodes.map((n) => n.id));
    this.sayChange(viewModel);
    const before = this.vm;
    this.svg.setAttribute("aria-label", `SysML diagram ${viewModel.frame?.title || lastNames(viewModel.root)}`.trim());
    this.vm = viewModel;
    if (this.mode) this.endMode(keySays.changed);
    if (this.browse && !(this.scene.get(this.browse.cur) || viewModel.edges.some((e) => e.id === this.browse!.cur))) this.endBrowse();
    this.rel = new Map(layout.boxes);
    this.mins = new Map(layout.mins);
    this.layoutRoutes = new Map(layout.routes);
    this.overrides.clear();
    this.pendingRoutes.clear();
    this.preview = undefined;
    this.band = undefined;
    this.scene = buildScene(viewModel, this.rel, this.mins, this.measure);
    // What the redraw leaves of the selection is not a choice of the user: `sayChange` has said what matters.
    const quiet = this.hostSelecting;
    this.hostSelecting = true;
    // A selected group stays the selection while it exists, with the members it has now (undo, a member removed or added): what is highlighted is what Delete and a drag act on.
    const group = this.selectedGroup;
    try {
      this.ia.setScene(this.scene);
      if (group !== undefined) {
        const members = viewModel.groups?.some((g) => g.id === group) ? this.groupMembers(group) : [];
        if (members.length) {
          const was = this.ia.selection;
          this.ia.setSelection(members, false);
          this.selectedGroup = group;
          if (was.length !== members.length || members.some((m) => !was.includes(m))) this.cb.onSelection(members);
        } else { this.selectedGroup = undefined; this.closeFrameEditor(); }
      }
    } finally { this.hostSelecting = quiet; }
    this.ia.lanes = this.laneBounds(viewModel);
    // An open connection survives a re-render while its source (and, for a moved line end, the line) still exists.
    const g = this.cg;
    if (!(g && this.scene.get(g.source) && (g.kind !== "reconnect" || viewModel.edges.some((e) => e.id === g.edge)))) this.dropConnect();
    this.tools.setDiagram(viewModel);
    // An input for a new element belongs to the ghost, not to a node: a redraw (the host's layout answer, a file change) leaves it open.
    // One on a node stays while that node does.
    const ed = this.editor;
    if (ed && (ed.purpose === "add" || ed.purpose === "quick" ? false : !(this.editing !== undefined && viewModel.nodes.some((n) => n.id === this.editing)))) this.dropEditor();
    const edge = this.selectedEdge !== undefined ? viewModel.edges.find((e) => e.id === this.selectedEdge) : undefined;
    if (!edge) this.selectedEdge = undefined;
    if (!viewModel.context) this.selectedContext = false;
    for (const id of [...this.lassoEdges]) if (!viewModel.edges.some((e) => e.id === id)) this.lassoEdges.delete(id);
    if (this.selectedFrame !== undefined && !this.framePartExists(viewModel, this.selectedFrame)) { this.selectedFrame = undefined; this.closeFrameEditor(); }
    // Before the drawing, so that the outline and the quick handles are those of what is selected now. A row that is gone leaves its node selected, and the host is told.
    const selNode = this.selectedRow !== undefined ? viewModel.nodes.find((x) => x.id === this.selectedRow!.node) : undefined;
    let rowSel = this.selectedRow !== undefined && !this.selectedRow.doc ? rowOf(selNode, this.selectedRow.ref) : undefined;
    if (this.selectedRow !== undefined && !rowSel && !(this.selectedRow.doc && selNode?.doc)) {
      rowSel = this.selectedRow.doc ? undefined : renamedRow(before?.nodes.find((x) => x.id === selNode?.id), selNode, this.selectedRow.ref);
      this.selectedRow = rowSel && selNode ? { node: selNode.id, ref: rowSel.qualifiedName } : undefined;
      if (selNode) this.cb.onSelection([...this.ia.selection], rowSel ? { row: rowSel.qualifiedName } : undefined);
    }
    this.repaint();
    if (this.selectedFrame !== undefined) this.tools.setFrameSelection(viewModel, this.selectedFrame);
    else if (this.selectedGroup !== undefined) this.tools.setGroupSelection(viewModel, this.selectedGroup);
    else if (rowSel && this.selectedRow) this.tools.setRowSelection(this.selectedRow.node, rowSel);
    else if (this.selectedRow?.doc) { this.tools.setSelection(viewModel, [this.selectedRow.node]); this.tools.revealField("documentation"); }
    else if (edge) this.tools.setEdgeSelection(edge);
    else this.tools.setSelection(viewModel, this.selectedContext && viewModel.context ? [viewModel.context.id] : this.ia.selection);
    this.routeFromHandle(known);
    this.followNewNode(knownNodes);
    // A name field that stays open follows its node to where the new drawing puts it.
    if (this.editor && this.editor.purpose !== "add" && this.editor.purpose !== "quick") this.placeEditor();
  }

  /** The lane box of each node of an Action Flow view with swimlanes (D225); undefined without lanes. */
  private laneBounds(vm: ViewModel): LaneBounds | undefined {
    const plan = vm.swimlanes ? planLanes(vm) : undefined;
    if (!plan) return undefined;
    const of = new Map<string, Box>();
    for (const f of laneFrames(vm, absoluteBoxes(vm, this.rel), this.measure, plan)) for (const n of f.lane.nodes) of.set(n, f.box);
    return { of, down: plan.down };
  }

  /** A node a handle gesture created has arrived: select it and, after a click or Alt+Arrow, open its name for rename (D151, D152). */
  private followNewNode(known: ReadonlySet<string>): void {
    const pend = this.pendingRename;
    if (!pend || !this.vm) return;
    if (Date.now() > pend.until) { this.pendingRename = undefined; return; }
    const fresh = this.vm.nodes.find((n) => !known.has(n.id) && n.attachedTo === undefined);
    if (!fresh) return;
    this.pendingRename = undefined;
    this.clearMarks();
    this.ia.setSelection([fresh.id], false);
    this.tools.setSelection(this.vm, this.ia.selection);
    this.repaintOverlay();
    if (pend.rename && fresh.props?.name !== undefined) this.openEditor(fresh.id);
    else this.svg.focus({ preventScroll: true });
  }

  /** Boxes as drawn now: the stored layout with the gesture's preview on top. */
  private currentRel(): Map<string, Box> {
    if (!this.preview) return this.rel;
    const m = new Map(this.rel);
    for (const [id, b] of this.preview) m.set(id, b);
    return m;
  }

  private viewMetrics(): Pick<Metrics, "view" | "canvas" | "freeCanvas" | "highlights" | "culled" | "staleDraws" | "focusOutline" | "nodeFills"> {
    return {
      view: { ...this.view }, freeCanvas: { left: this.freeRect().left, right: this.freeRect().right }, canvas: this.canvasSize(), highlights: this.world.querySelectorAll("[data-highlight]").length, culled: this.hiddenNodes.size, staleDraws: this.staleDraws,
      focusOutline: document.activeElement === this.svg && getComputedStyle(this.svg).outlineStyle !== "none",
      nodeFills: this.nodeFills(),
    };
  }

  private nodeFills(): Record<string, string> {
    const out: Record<string, string> = {};
    for (const el of Array.from(this.world.querySelectorAll<SVGElement>("[data-node] [data-fill]"))) {
      const id = el.closest("[data-node]")?.getAttribute("data-node");
      if (id && !(id in out) && el.tagName !== "text") out[id] = getComputedStyle(el).fill;
    }
    return out;
  }

  /** What the drawing in the page was built from; absent while a preview or an override is drawn. */
  private built?: { vm: ViewModel; rel: ReadonlyMap<string, Box>; routes: ReadonlyMap<string, readonly Pt[]> };

  private countStale(routes: ReadonlyMap<string, readonly Pt[]>): void {
    for (const [id, pts] of this.pendingRoutes) {
      const now = routes.get(id);
      if (!now || now.length !== pts.length || now.some((q, i) => Math.abs(q.x - pts[i]!.x) > 0.5 || Math.abs(q.y - pts[i]!.y) > 0.5)) this.staleDraws++;
    }
  }

  /** Move the highlight of the selected lines in the drawing as it is, the same as `buildSvg` draws it. */
  private markSelectedLines(): void {
    const on = this.selectedSet();
    for (const g of this.world.querySelectorAll<SVGGElement>("g[data-edge]")) {
      const id = g.getAttribute("data-edge") ?? "", has = g.hasAttribute("data-selected");
      if (on.has(id) === has) continue;
      if (has) { g.removeAttribute("data-selected"); g.querySelector(":scope > [data-highlight]")?.remove(); continue; }
      g.setAttribute("data-selected", "true");
      g.insertAdjacentHTML("afterbegin", highlightSvg(this.drawn.hitRoutes.get(id) ?? [], {}));
    }
    // A Sequence View's context box is no line or node: its outline is part of the drawing too.
    const c = this.world.querySelector<SVGGElement>("g[data-context]");
    if (c && this.selectedContext !== c.hasAttribute("data-selected")) {
      const r = c.querySelector("rect");
      if (this.selectedContext && r) {
        const at = (n: string) => Number(r.getAttribute(n));
        c.setAttribute("data-selected", "true");
        c.insertAdjacentHTML("beforeend", contextHighlightSvg({ x: at("x"), y: at("y"), w: at("width"), h: at("height") }, {}));
      } else { c.removeAttribute("data-selected"); c.querySelector(":scope > [data-highlight]")?.remove(); }
    }
  }

  private repaint(): void {
    if (!this.vm) return;
    // Only the selection differs from what is drawn: routing every line again takes over a second on a large diagram, for each press of Tab.
    const plain = !this.preview && this.overrides.size === 0;
    const b = this.built;
    if (plain && b && b.vm === this.vm && b.rel === this.rel && b.routes === this.layoutRoutes) {
      this.countStale(this.drawn.routes);
      this.markSelectedLines();
      this.markFramePart();
      this.repaintOverlay();
      return;
    }
    this.built = plain ? { vm: this.vm, rel: this.rel, routes: this.layoutRoutes } : undefined;
    const rel = this.currentRel();
    const r = buildSvg(this.vm, rel, this.measure, { screen: true }, { routes: this.layoutRoutes, selected: this.selectedSet(), overrides: this.overrides, ...(this.preview ? { preview: true } : {}) });
    this.drawn = { routes: r.routes, labels: r.labels, labelLines: r.labelLines, laidOut: r.laidOut, hitRoutes: r.hitRoutes, intentFailures: r.intentFailures, bounds: r.bounds, hulls: r.hulls, frameBox: r.frameBox };
    this.countStale(r.routes);
    this.world.innerHTML = r.content;
    this.markFramePart();
    this.nameLines();
    applyNodeStyles(this.world, document.body.className.includes("vscode-high-contrast"));
    this.nodeEls = undefined;
    this.hiddenNodes = new Set();
    this.zdBucket = NaN;
    this.focusSig = undefined;
    this.applyView();
    this.repaintOverlay();
  }

  // ---- view only: less detail when zoomed out (#883) and focus on the selected element (#884) ----------------------------
  // Both are classes on the root and on the drawn elements: nothing is stored, laid out, saved or exported, and neither takes part in undo.

  private zdOn = true;
  private zdLow = false;
  private zdBucket = NaN;
  private zdTip?: HTMLDivElement;
  private focusOn = false;
  private focusSig: string | undefined;

  get zoomDetail(): boolean { return this.zdOn; }
  get focusSelected(): boolean { return this.focusOn; }
  /** Whether the diagram is drawn with less detail now (it is zoomed out far enough). */
  get lowDetail(): boolean { return this.zdLow; }

  setZoomDetail(on: boolean): void { this.zdOn = on; this.zdBucket = NaN; this.updateDetail(); }
  setFocusSelected(on: boolean): void { this.focusOn = on; this.focusSig = undefined; this.applyFocus(); }

  private updateDetail(): void {
    const low = this.zdOn && this.vm !== undefined && isLowDetail(this.view.k, this.zdLow);
    if (low !== this.zdLow) { this.zdLow = low; this.svg.classList.toggle("zd-low", low); this.zdBucket = NaN; if (!low) { clearDetail(this.world); this.repaintOverlay(); } }
    if (low && this.vm) {
      const b = zoomBucket(this.view.k);
      if (b !== this.zdBucket) {
        this.zdBucket = b;
        drawDetail(this.world, this.vm, absoluteBoxes(this.vm, this.currentRel()), this.view.k, this.measure, { marked: this.markerIds });
        applyNodeStyles(this.world, document.body.className.includes("vscode-high-contrast"));
      }
    }
    this.placeDetailTip();
  }

  /** The full name of the one selected or keyboard-current node, beside it, while its name is cut or still small (the pointer's tooltip is the node's own title). */
  private placeDetailTip(): void {
    const ids = this.zdLow ? this.focusIds() : undefined, id = ids?.size === 1 ? [...ids][0] : undefined;
    const n = id !== undefined ? this.vm?.nodes.find((x) => x.id === id) : undefined, b = n && this.screenBox(n.id);
    const { w, h } = b ? this.canvasSize() : { w: 0, h: 0 };
    const g = b && this.nodeElement(n!.id);
    // A name that is drawn whole and readable needs no second one; off the canvas there is nothing to stand beside.
    if (!n || !b || !g || (g.hasAttribute("data-zd-on") && !g.querySelector(":scope > .zd-name")) || b.right < 0 || b.bottom < 0 || b.left > w || b.top > h) { if (this.zdTip) this.zdTip.hidden = true; return; }
    if (!this.zdTip) {
      this.zdTip = document.createElement("div");
      this.zdTip.className = "zd-tip";
      this.zdTip.setAttribute("role", "tooltip");
      this.zdTip.setAttribute("aria-hidden", "true");
      document.body.append(this.zdTip);
    }
    const c = this.svg.getBoundingClientRect();
    this.zdTip.textContent = fullName(n);
    this.zdTip.hidden = false;
    this.zdTip.style.left = `${Math.max(4, c.left + b.left)}px`;
    this.zdTip.style.top = `${Math.min(window.innerHeight - 24, c.top + b.bottom + 4)}px`;
  }

  private nodeElement(id: string): Element | null { return this.world.querySelector(`g[data-node="${CSS.escape(id)}"]`); }

  /** The items the focus follows: the keyboard's current item while browsing with Tab, else the selected nodes and lines. */
  private focusIds(): Set<string> {
    return this.browse ? new Set([this.browse.cur]) : this.selectedSet();
  }

  private viewOptionMetrics(): NonNullable<Metrics["viewOptions"]> {
    const shown = (sel: string) => [...this.world.querySelectorAll(sel)].filter((e) => getComputedStyle(e).display !== "none").length;
    return {
      zoomDetail: this.zdOn, lowDetail: this.zdLow, bigNames: shown(".zd-big"), detailHidden: this.world.querySelectorAll('[data-zd="d"], [data-edge-label]').length - shown('[data-zd="d"], [data-edge-label]'),
      focus: this.focusOn, kept: this.world.querySelectorAll(".fc-keep").length, dimmed: this.world.querySelectorAll(".fc-dim").length,
    };
  }

  private applyFocus(): void {
    if (!this.vm) return;
    const ids = this.focusOn ? this.focusIds() : new Set<string>();
    const sig = this.focusOn ? [...ids].sort().join("\u0001") : "";
    if (sig === this.focusSig) return;
    this.focusSig = sig;
    const kept = this.focusOn ? focusKept(this.vm, ids) : undefined;
    this.svg.classList.toggle("focus-on", kept !== undefined);
    applyFocusClasses(this.world, kept);
  }

  // ---- the frame title, legend and banner (#790) ----------------------------------------------

  /** Whatever is selected besides nodes (a line, a frame part, a group, a row, the context box) no longer is: each kind of selection ends the others. */
  private clearMarks(): void {
    this.selectedContext = false;
    this.selectedEdge = undefined;
    this.selectedFrame = undefined;
    this.selectedGroup = undefined;
    this.selectedRow = undefined;
    this.lassoEdges.clear();
  }

  /** The nodes selected now stay selected and nothing else is: what a row, a group or lines stood for before is gone from the drawing, Properties and the host. */
  private keepNodesOnly(): void {
    this.clearMarks();
    this.repaint();
    this.tools.setSelection(this.vm, this.ia.selection);
    this.cb.onSelection([...this.ia.selection]);
  }

  private selectedFrame?: FramePart;
  /** A selected row of a parts compartment (issue 681): it stands for a part usage, and its node stays selected. */
  private selectedRow?: { node: string; ref: string; doc?: true };
  /** A Sequence View's context box is selected (issue 833): the root element, shown in Properties; never moved, removed or deleted. */
  private selectedContext = false;

  selectContext(): void {
    const id = this.vm?.context?.id;
    if (id === undefined) return;
    this.closeEditor();
    this.ia.setSelection([], false);
    this.lassoEdges.clear();
    this.selectedEdge = undefined;
    this.selectedFrame = undefined;
    this.selectedGroup = undefined;
    this.selectedRow = undefined;
    this.selectedContext = true;
    this.repaint();
    this.tools.setSelection(this.vm, [id]);
    this.announceSelection([id]);
    this.cb.onSelection([id]);
  }
  /** The context box is no longer selected, as a user's press or key did it: the host is told. */
  private leaveContext(): void {
    if (!this.selectedContext) return;
    this.selectedContext = false;
    this.repaint();
    this.tools.setSelection(this.vm, this.ia.selection);
    this.cb.onSelection([...this.ia.selection]);
  }

  private contextBox(): SeqContext | undefined {
    return this.vm?.kind === "sequence" ? sequenceContext(this.vm, absoluteBoxes(this.vm, this.currentRel()), this.measure) : undefined;
  }

  /** The header band of the context box selects the root: it holds no lifeline or message, and the rest of the box still pans. */
  private onContextHeader(p: Pt): boolean {
    const b = this.contextBox();
    return b !== undefined && p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + SEQ_CTX_HEAD;
  }

  /** The menu of the context box: the root is not edited from here, only shown. */
  private openContextMenu(cx: number, cy: number): void {
    const id = this.vm?.context?.id;
    if (id === undefined) return;
    this.selectContext();
    showMenu(document.body, cx, cy, [{ label: "Go to Definition", action: "goto" as MenuAction }], (a) => this.invoke(a, id), () => this.svg.focus({ preventScroll: true }));
  }
  /** A press on the one selected node while something else is selected with it (a row, its group, lines): a click selects just the node. */
  private nodeRelease?: { sx: number; sy: number; node: string };
  private rowPress?: { sx: number; sy: number; node: string; ref: string; doc?: true };

  /** The row of a compartment under a point that stands for an element, or the description of the node, if the node is the one picked there. */
  rowAt(p: Pt): { node: string; ref: string; doc?: true } | undefined {
    const id = hit(this.scene, p);
    const n = id !== undefined ? this.vm?.nodes.find((x) => x.id === id) : undefined;
    const box = id !== undefined ? this.scene.get(id)?.abs : undefined;
    if (!n || !box) return undefined;
    const inside = (b: Box) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
    if (n.compartments?.some((c) => c.rows)) {
      const r = partRows(n, box, this.measure).find((x) => inside(x.box));
      if (r) return { node: n.id, ref: r.ref };
    }
    const d = n.doc ? descriptionBox(n, box, this.measure) : undefined;
    return d && inside(d) ? { node: n.id, ref: "", doc: true } : undefined;
  }

  selectRow(node: string, ref: string, doc?: true): void {
    const n = this.vm?.nodes.find((x) => x.id === node);
    const row = doc ? undefined : rowOf(n, ref);
    if (!n || (doc ? !n.doc : !row)) return;
    this.clearMarks();
    this.ia.setSelection([node], false);
    this.selectedRow = doc ? { node, ref: "", doc: true } : { node, ref };
    this.repaint();
    if (row) this.tools.setRowSelection(node, row);
    else { this.tools.setSelection(this.vm, [node]); this.tools.revealField("documentation"); }
    this.say(row ? spokenRow(row, n) : `Description of ${n.props?.name ?? n.label}`);
    this.cb.onSelection([node], row ? { row: row.qualifiedName } : { doc: true });
  }

  private rowOverlay(): string {
    const sel = this.selectedRow;
    const n = sel ? this.vm?.nodes.find((x) => x.id === sel.node) : undefined;
    const box = sel ? this.scene.get(sel.node)?.abs : undefined;
    if (sel?.doc) {
      const d = n && box ? descriptionBox(n, box, this.measure) : undefined;
      return d ? `<rect data-row-sel="description" class="sel-line" x="${d.x + 1}" y="${d.y}" width="${d.w - 2}" height="${d.h}" pointer-events="none" stroke-dasharray="3 2"/>` : "";
    }
    const r = sel && n && box ? partRows(n, box, this.measure).find((x) => x.ref === sel.ref) : undefined;
    return r ? `<rect data-row-sel="${esc(r.ref)}" class="sel-line" x="${r.box.x + 1}" y="${r.box.y}" width="${r.box.w - 2}" height="${r.box.h}" pointer-events="none" stroke-dasharray="3 2"/>` : "";
  }
  private frameEditor?: InlineInput;

  private framePartExists(vm: ViewModel, part: FramePart): boolean {
    return part === "banner" ? vm.banner !== undefined : part === "legend" ? vm.frame?.legend !== undefined : vm.frame !== undefined;
  }

  /** Outline the selected part of the frame or banner. */
  private markFramePart(): void {
    // Also on a repaint that keeps the drawing: the mark of an earlier part goes first.
    for (const old of this.world.querySelectorAll("[data-frame-sel]")) old.remove();
    for (const g of this.world.querySelectorAll("[data-frame-part][data-selected]")) g.removeAttribute("data-selected");
    const part = this.selectedFrame;
    if (part === undefined) return;
    for (const g of this.world.querySelectorAll(`[data-frame-part="${part}"]`)) {
      g.setAttribute("data-selected", "true");
      const b = (g as SVGGraphicsElement).getBBox?.();
      if (!b) continue;
      const r = document.createElementNS(SVG_NS, "rect");
      r.setAttribute("class", "sel-line");
      r.setAttribute("data-frame-sel", "true");
      r.setAttribute("pointer-events", "none");
      r.setAttribute("stroke-dasharray", "4 2");
      for (const [k, v] of [["x", b.x - 2], ["y", b.y - 2], ["width", b.width + 4], ["height", b.height + 4]] as const) r.setAttribute(k, String(v));
      g.append(r);
    }
  }

  selectFramePart(part: FramePart): void {
    this.selectedContext = false;
    if (!this.vm || !this.framePartExists(this.vm, part)) return;
    this.closeEditor();
    this.ia.setSelection([], false);
    this.lassoEdges.clear();
    this.selectedEdge = undefined;
    this.selectedRow = undefined;
    this.selectedGroup = undefined;
    this.selectedFrame = part;
    this.repaint();
    this.tools.setFrameSelection(this.vm, part);
    this.cb.onSelection([]);
  }

  private framePartOf(t: EventTarget | null): FramePart | undefined {
    const g = t instanceof Element ? t.closest("[data-frame-part]") : null;
    const v = g?.getAttribute("data-frame-part");
    return v === "frame" || v === "legend" || v === "banner" ? v : undefined;
  }

  private frameText(part: FramePart): string {
    return part === "banner" ? this.vm?.banner ?? "" : part === "legend" ? this.vm?.frame?.legend ?? "" : this.vm?.frame?.title ?? "";
  }

  closeFrameEditor(): void {
    this.frameEditor?.cancel();
    this.frameEditor = undefined;
  }

  /** Edit the text of the part in place (double-click, F2 or the menu); empty text removes it. */
  openFrameEditor(part: FramePart): void {
    const g = this.world.querySelector(`[data-frame-part="${part}"]`);
    if (!this.vm || !g || !this.framePartExists(this.vm, part)) return;
    this.closeEditor();
    const r = g.getBoundingClientRect();
    const original = this.frameText(part);
    const multiline = part === "legend";
    this.frameEditor = new InlineInput({
      left: r.left, top: r.top, width: Math.max(multiline ? 280 : 200, r.width), height: multiline ? Math.max(80, r.height + 16) : undefined,
      value: original, multiline, purpose: "frame", label: part === "banner" ? "Banner text" : part === "legend" ? "Frame legend" : "Frame title",
      onCommit: (v) => { this.frameEditor = undefined; this.svg.focus({ preventScroll: true }); if (v !== original) this.cb.onEdit({ kind: "frameText", part: part === "frame" ? "title" : part, text: v }); },
      onCancel: () => { this.frameEditor = undefined; this.svg.focus({ preventScroll: true }); },
    });
  }

  private removeFramePart(part: FramePart): void {
    this.selectedFrame = undefined;
    this.cb.onEdit({ kind: "frameText", part, text: "" });
  }

  private openFrameMenu(part: FramePart, cx: number, cy: number): void {
    this.selectFramePart(part);
    const what = part === "banner" ? "Banner" : part === "legend" ? "Legend" : "Frame";
    showMenu<"edit" | "remove">(document.body, cx, cy, [{ label: `Edit ${what}`, action: "edit" }, { label: `Remove ${what}`, action: "remove" }], (a) => { if (a === "edit") this.openFrameEditor(part); else this.removeFramePart(part === "frame" ? "frame" : part); }, () => this.svg.focus({ preventScroll: true }));
  }

  // ---- the outline of a layout group and the border of the frame (#1029) ------------------------

  /** The layout group selected by its outline: its members are selected as well, and Properties shows its Layout group section. */
  private selectedGroup?: string;
  private lastGroupPress?: { id: string; t: number; sx: number; sy: number };

  private groupMembers(gid: string): string[] {
    return nodesOf(this.vm?.groups ?? [], gid).filter((id) => this.scene.get(id) !== undefined);
  }

  selectGroup(gid: string): void {
    const vm = this.vm;
    if (!vm || !vm.groups?.some((g) => g.id === gid)) return;
    this.closeEditor();
    const again = this.selectedGroup === gid;
    this.clearMarks();
    const members = this.groupMembers(gid);
    this.ia.setSelection(members, false);
    this.selectedGroup = gid;
    this.repaint();
    this.tools.setGroupSelection(vm, gid);
    if (!again) announcer().settle(`Layout group ${groupName(vm.groups.find((g) => g.id === gid)!)}, ${members.length === 1 ? "1 element" : `${members.length} elements`} selected`);
    this.cb.onSelection(members);
  }

  /**
   * What a press or right-click at `p` takes: a drawn outline within reach (5 px on screen at any zoom, as a line) or its title, else the border of
   * the frame. Anything on top wins: a node (a container only where no member lies), a port, a line, a label.
   */
  private outlinePick(p: Pt): { group: string; title: boolean } | { frame: true } | undefined {
    const vm = this.vm;
    if (!vm || (!this.drawn.hulls.length && !this.drawn.frameBox)) return undefined;
    const top = hit(this.scene, p);
    if (top !== undefined && !vm.nodes.some((n) => n.parent === top)) return undefined;
    if (this.edgeAt(p) !== undefined || this.labelAtPoint(p) !== undefined || this.ia.handleAt(p) !== undefined) return undefined;
    return outlineAt(p, this.drawn.hulls, this.drawn.frameBox, 5 / this.view.k + 1);
  }

  /** A left press on an outline or the frame border: select it, and a drag of a group's outline moves its members. */
  private pressOutline(o: { group: string; title: boolean } | { frame: true }, e: PointerEvent): void {
    const t = performance.now();
    e.preventDefault();
    // The outline takes the press: the box round it, which lies under the same point, is neither clicked nor double-clicked.
    this.lastDown = undefined;
    this.dbl = undefined;
    this.rowPress = undefined;
    this.nodeRelease = undefined;
    if ("frame" in o) {
      const again = this.lastFramePress && this.lastFramePress.part === "frame" && t - this.lastFramePress.t < 500;
      this.lastFramePress = again ? undefined : { part: "frame", t };
      this.selectFramePart("frame");
      this.svg.focus({ preventScroll: true });
      if (again) this.openFrameEditor("frame");
      return;
    }
    const again = this.lastGroupPress && this.lastGroupPress.id === o.group && t - this.lastGroupPress.t < 500;
    const at = this.toInput(e);
    this.lastGroupPress = again ? undefined : { id: o.group, t, sx: at.sx, sy: at.sy };
    this.selectGroup(o.group);
    this.svg.focus({ preventScroll: true });
    if (again && o.title) { this.openGroupEditor(o.group); return; }
    try { this.svg.setPointerCapture(e.pointerId); } catch { /* synthetic pointers have no capture */ }
    this.ia.pressOn(this.toInput(e), this.groupMembers(o.group));
  }

  /** Edit the title of the group in place (double-click on the title, the menu); empty removes the title. */
  private openGroupEditor(gid: string): void {
    const g = this.vm?.groups?.find((x) => x.id === gid), h = this.drawn.hulls.find((x) => x.id === gid);
    if (!g || !h) return;
    this.closeEditor();
    this.closeFrameEditor();
    const r = this.svg.getBoundingClientRect(), k = this.view.k, at = h.title ?? { x: h.box.x + 8, y: h.box.y + 4, w: 160, h: 16 };
    const members = this.groupMembers(gid), original = g.title ?? "";
    this.frameEditor = new InlineInput({
      left: r.left + this.view.x + at.x * k, top: r.top + this.view.y + at.y * k, width: Math.max(160, at.w * k),
      value: original, purpose: "frame", label: "Group title",
      onCommit: (v) => { this.frameEditor = undefined; this.svg.focus({ preventScroll: true }); if (v !== original) this.cb.onNodeCommand("renameGroup", members[0], members, { group: gid, title: v }); },
      onCancel: () => { this.frameEditor = undefined; this.svg.focus({ preventScroll: true }); },
    });
  }

  private openGroupMenu(gid: string, cx: number, cy: number): void {
    this.selectGroup(gid);
    const members = this.groupMembers(gid);
    showMenu<"rename" | "ungroup">(document.body, cx, cy, [{ label: "Rename Group\u2026", action: "rename" }, { label: "Ungroup", action: "ungroup" }], (a) => {
      if (a === "rename") this.openGroupEditor(gid); else this.cb.onNodeCommand("ungroup", members[0], members, { group: gid });
    }, () => this.svg.focus({ preventScroll: true }));
  }

  /** The highlight of the selected group's outline, in the overlay (so it follows every repaint). */
  private groupHighlight(): string {
    const h = this.selectedGroup !== undefined ? this.drawn.hulls.find((x) => x.id === this.selectedGroup) : undefined;
    if (!h) return "";
    const b = h.box;
    return `<rect data-group-sel="${esc(h.id)}" class="sel-line" x="${b.x - 2}" y="${b.y - 2}" width="${b.w + 4}" height="${b.h + 4}" rx="7" fill="none" stroke-width="${2 / this.view.k}" pointer-events="none"/>`;
  }

  private selectedSet(): Set<string> {
    return new Set([...this.ia.selection, ...this.lassoEdges, ...(this.selectedEdge !== undefined ? [this.selectedEdge] : []), ...(this.selectedContext && this.vm?.context ? [this.vm.context.id] : [])]);
  }

  /** Distance from `p` to the nearest edge route within reach, if any. */
  private edgeAt(p: Pt, cycle = false): string | undefined {
    if (!this.vm) return undefined;
    return pickEdge(this.drawn.hitRoutes, p, 5 / this.view.k + 1, cycle ? this.selectedEdge : undefined);
  }

  /** An edge under the point, unless a node that is not a container is there (nodes win at their borders). */
  private edgeHit(p: Pt, cycle = false): string | undefined {
    const edge = this.edgeAt(p, cycle);
    if (edge === undefined) return undefined;
    const node = hit(this.scene, p);
    return node === undefined || this.vm?.nodes.some((n) => n.parent === node) || this.vm?.nodes.find((n) => n.id === node)?.shape === "lifeline" ? edge : undefined;
  }

  selectEdge(id: string): void {
    this.selectedContext = false;
    this.selectedFrame = undefined;
    this.selectedGroup = undefined;
    this.selectedRow = undefined;
    this.ia.setSelection([], false);
    this.lassoEdges.clear();
    this.selectedEdge = id;
    this.repaint();
    this.tools.setEdgeSelection(this.vm?.edges.find((e) => e.id === id));
    this.announceSelection([id]);
    this.cb.onSelection([id]);
  }

  /** True while the host moves the selection (the model tree, the outline): the host already says it, so the diagram does not (D195). */
  private hostSelecting = false;

  /** Say what is selected, when the page has focus and the user made the change. Waits for a held key to end. */
  private announceSelection(ids: readonly string[]): void {
    if (!this.vm) return;
    const order = this.itemOrder();
    if (ids.length === 1) { const index = order.indexOf(ids[0]!); if (index >= 0) this.lastAt = { id: ids[0]!, index }; }
    if (this.hostSelecting || !document.hasFocus()) return;
    announcer().settle(selectionAnnouncement(this.vm, order, ids));
  }

  private ownEditAt = -Infinity;

  /** The result of an edit of this page was said: the redraw that belongs to it, before or after, is not said as a change made elsewhere. */
  editSaid(): void { this.ownEditAt = performance.now(); }

  /** A redraw changed what the user has selected (an agent, another view): say it. It waits, so that the result of the user's own edit replaces it. */
  private sayChange(next: ViewModel): void {
    if (!this.vm || performance.now() - this.ownEditAt < OWN_EDIT_MS) return;
    const text = selectionChange(this.vm, next, [...this.selectedSet()]);
    if (text) announcer().settle(text, OWN_EDIT_MS / 2, true);
  }

  /** The Tab order: nodes, each followed by its lines, of what is drawn. */
  private itemOrder(): string[] {
    return tabOrder(this.scene, (this.vm?.edges ?? []).filter((e) => this.drawn.routes.has(e.id)).map((e) => ({ id: e.id, source: e.source, target: e.target })));
  }

  /** Where the last selected item was in the Tab order: after it was removed, Tab goes on from there and not from the start. */
  private lastAt?: { id: string; index: number };

  private stepItem(order: readonly string[], dir: 1 | -1): string | undefined {
    const cur = this.currentItem(), last = this.lastAt;
    if (cur === undefined && last && !this.vm?.nodes.some((n) => n.id === last.id) && !this.vm?.edges.some((e) => e.id === last.id) && order.length) {
      const i = dir === 1 ? last.index : last.index - 1;
      return order[Math.min(Math.max(i, 0), order.length - 1)];
    }
    return stepTab(order, cur, dir);
  }

  /** The one selected item, a node or a line, or undefined with none or several. */
  private currentItem(): string | undefined {
    if (this.selectedEdge !== undefined && this.ia.selection.length === 0 && this.lassoEdges.size === 0) return this.selectedEdge;
    return this.ia.selection.length === 1 && this.selectedEdge === undefined && this.lassoEdges.size === 0 ? this.ia.selection[0] : undefined;
  }

  /** Select an item of the Tab order, bring it into view and say it. */
  private goToItem(id: string): void {
    this.ia.flushNudge(); // before the selection changes, so that its result names what was moved
    if (this.browse) {
      this.browse.cur = id;
      this.revealIds([id]);
      this.repaintOverlay();
      if (this.vm) announcer().settle(`${itemAnnouncement(this.vm, this.itemOrder(), id)}, ${this.selectedSet().has(id) ? "selected" : "not selected"}`);
      return;
    }
    if (this.vm?.edges.some((e) => e.id === id) && !this.vm.nodes.some((n) => n.id === id)) this.selectEdge(id);
    else {
      // The same node again, or one that is selected with lines, a frame part or a row: the interaction sees no change, but this one item is what the user asked for.
      if (this.ia.selection.length === 1 && this.ia.selection[0] === id) { this.selectNodes([id]); this.announceSelection([id]); this.cb.onSelection([id]); }
      else this.ia.setSelection([id]);
    }
    this.revealIds([id]);
  }

  /**
   * The keys of the map (keymap.ts) that act on the canvas: Tab, Home, End, the zoom keys and the menu key. They act only while the canvas itself has focus,
   * not in an inline editor, the find box, a menu or the quick bar, and a key that acts stops propagation (VS Code still gets keys after `preventDefault`).
   * A key that does not act (Tab past the last item) is left alone, so focus leaves the canvas.
   */
  /** Set by the page: show the list of keys (`?`). */
  onShortcuts?: () => void;

  /**
   * Keys while a row, the description, a group or a frame part is selected: they act on that, never on the node behind it. A row and a
   * description cannot be deleted or copied from the drawing, so those keys say what to do instead.
   */
  private markKey(e: KeyboardEvent): boolean {
    if (this.editor || this.frameEditor || this.mode || e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return false;
    const row = this.selectedRow, k = e.key.toLowerCase(), chord = (e.ctrlKey || e.metaKey) && !e.altKey;
    if (row) {
      if (e.key === "F2") {
        if (row.doc) this.openDocEditor(row.node);
        else if (!this.tools.focusName()) this.tools.notice(this.tools.props.hasAttribute("hidden") ? "Show Properties to rename the selected row." : "The selected row cannot be renamed here.");
        return true;
      }
      if (e.key === "Delete" || (!row.doc && chord && !e.shiftKey && (k === "c" || k === "d")) || (!row.doc && e.key === "Enter" && !chord && !e.altKey && !e.shiftKey)) {
        this.tools.notice(`${row.doc ? "The description" : "A row"} is selected, not the box: click the name in the box first.`);
        return true;
      }
      return false;
    }
    if (this.selectedGroup !== undefined) {
      if (e.key === "F2") { this.openGroupEditor(this.selectedGroup); return true; }
      if (chord && e.shiftKey && k === "g") { const m = this.groupMembers(this.selectedGroup); this.cb.onNodeCommand("ungroup", m[0], m, { group: this.selectedGroup }); return true; }
      return false;
    }
    if (this.selectedFrame !== undefined && e.key === "Escape" && !this.tool && !this.ia.busy) { this.keepNodesOnly(); announcer().settle("nothing selected"); return true; }
    return false;
  }

  private canvasKey(e: KeyboardEvent): boolean {
    const a = keyAction(e);
    if (!a || e.target !== this.svg || this.editor || this.frameEditor || this.quick || (this.cg && !(this.cg.sticky && this.tool)) || this.lasso || this.rg || document.querySelector(".ctx-menu")) return false;
    const say = (text: string) => announcer().settle(text);
    const pct = () => `${Math.round(this.view.k * 100)}%`;
    let acted = true;
    switch (a) {
      case "next": case "prev": case "first": case "last": {
        const order = this.itemOrder();
        const to = a === "first" ? order[0] : a === "last" ? order[order.length - 1] : this.browse ? stepTab(order, this.browse.cur, a === "next" ? 1 : -1) : this.stepItem(order, a === "next" ? 1 : -1);
        if (to === undefined) acted = false;
        else {
          this.goToItem(to);
          this.connectLook(to);
        }
        break;
      }
      case "toggle": if (!e.repeat) this.shiftSpace(); break;
      case "zoomIn": this.zoomBy(1.25); say(`Zoom ${pct()}`); break;
      case "zoomOut": this.zoomBy(0.8); say(`Zoom ${pct()}`); break;
      case "fit": this.fit(); say(`Diagram fitted, zoom ${pct()}`); break;
      case "actual": this.zoomBy(1 / this.view.k); say("Zoom 100%"); break;
      case "shortcuts": if (this.onShortcuts) this.onShortcuts(); else acted = false; break;
      case "menu": {
        if (this.browse) { this.openItemMenu(this.browse.cur); break; }
        const line = this.currentItem();
        if (this.lassoEdges.size > 0) { acted = false; break; }
        if (this.selectedEdge !== undefined && line === this.selectedEdge) {
          const pts = this.drawn.routes.get(line);
          const m = pts?.[Math.floor((pts.length - 1) / 2)];
          const r = this.svg.getBoundingClientRect();
          this.openEdgeMenu(line, m ? r.left + this.view.x + m.x * this.view.k : r.left + 20, m ? r.top + this.view.y + m.y * this.view.k : r.top + 20);
        } else if (this.selectedGroup !== undefined) {
          const h = this.drawn.hulls.find((x) => x.id === this.selectedGroup), c = h ? this.toClient({ x: (h.title ?? h.box).x, y: (h.title ?? h.box).y + 16 }) : { clientX: 20, clientY: 20 };
          this.openGroupMenu(this.selectedGroup, c.clientX, c.clientY);
        } else if (this.selectedEdge === undefined && this.ia.selection.length > 0) { if (this.selectedRow !== undefined) this.keepNodesOnly(); this.openMenu(this.ia.selection[0]!); }
        else acted = false;
        break;
      }
    }
    if (!acted) return false;
    e.preventDefault();
    e.stopPropagation();
    return true;
  }

  /** Handles of the selected line: its route (when adjustable) and its label. */
  private edgeHandles(o: { palette?: Parameters<typeof edgeHandlesSvg>[2]["palette"] }): string {
    const id = this.selectedEdge;
    if (id === undefined) return "";
    return edgeHandlesSvg(this.routeOf(id)?.pts, this.labelOf(id)?.box, o, this.view.k);
  }

  /** The route of a line the user may edit (stored or derived lines, not sequence messages or loops). */
  private routeOf(id: string): { pts: Pt[]; src: Box; tgt: Box } | undefined {
    const e = this.vm?.edges.find((x) => x.id === id);
    if (!e || e.fixed || e.source === e.target) return undefined;
    const pts = this.drawn.routes.get(id);
    const src = this.scene.get(e.source)?.abs, tgt = this.scene.get(e.target)?.abs;
    return pts && pts.length >= 2 && src && tgt ? { pts: clean(pts), src, tgt } : undefined;
  }

  /** The label of a line the user may adjust, as drawn. */
  private labelOf(id: string): { box: Box; pts: Pt[]; layout?: LabelLayout } | undefined {
    const e = this.vm?.edges.find((x) => x.id === id);
    if (!e || e.fixed || !e.label) return undefined;
    const box = this.drawn.labels.get(id), pts = this.drawn.routes.get(id);
    return box && pts ? { box, pts, ...(e.labelLayout ? { layout: e.labelLayout } : {}) } : undefined;
  }

  /** The line whose label is under the point (that of the selected line first). */
  private labelAtPoint(p: Pt): string | undefined {
    const ids = [...(this.selectedEdge !== undefined ? [this.selectedEdge] : []), ...this.drawn.labels.keys()];
    // A label over a node only takes the press when its line is selected, so it never steals clicks, drags or connections from the node.
    // Labels are drawn above nodes, so the label under the press wins; only the enlarged handle area needs its line selected.
    // Where a port or a node's resize handle is under the point, an unselected line's label does not take the press.
    const top = hit(this.scene, p);
    const portOrHandle = (top !== undefined && this.scene.get(top)?.owner !== undefined) || this.ia.handleAt(p) !== undefined;
    return ids.find((id) => { const l = this.labelOf(id); return l !== undefined && (id === this.selectedEdge || !portOrHandle) && labelHit(l.box, p, this.view.k, id === this.selectedEdge) !== undefined; });
  }

  /** A move or resize edit also carries the stored routes of the lines at the changed nodes, adjusted (or to be dropped), so the file holds what is drawn. */
  private withRoutes(edit: DiagramEdit): DiagramEdit {
    const vm = this.vm;
    if (edit.kind !== "layout" || !vm) return edit;
    const old = absoluteBoxes(vm, this.rel);
    const nrel = new Map(this.rel);
    for (const b of edit.boxes) {
      const cur = this.rel.get(b.id);
      if (cur) nrel.set(b.id, { x: b.x, y: b.y, w: b.w ?? cur.w, h: b.h ?? cur.h });
    }
    const now = absoluteBoxes(vm, nrel);
    const routes: { id: string; points: Pt[] }[] = [];
    const drop: string[] = [];
    const same = (a: Box | undefined, b: Box | undefined) => a !== undefined && b !== undefined && a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h;
    for (const e of vm.edges) {
      if (e.fixed || !e.points?.length) continue;
      const os = old.get(e.source), ot = old.get(e.target), ns = now.get(e.source), nt = now.get(e.target);
      if (!os || !ot || !ns || !nt || (same(os, ns) && same(ot, nt))) continue;
      const r = adjustRoute(e.points, os, ot, ns, nt);
      const sh = (id: string) => vm.nodes.find((n) => n.id === id)?.shape ?? "";
      const kept = r ? keepSnapPoints(e.points, r, { shape: sh(e.source), box: ns, was: os }, { shape: sh(e.target), box: nt, was: ot }) : undefined;
      // A route that no longer stays in the frame of its ends or runs through another node is stale: it is dropped and routed afresh (#770).
      if (!kept || staleRoute(vm, e, kept, now)) drop.push(e.id);
      else routes.push({ id: e.id, points: kept.map((q) => ({ x: Math.round(q.x * 100) / 100, y: Math.round(q.y * 100) / 100 })) });
    }
    return routes.length || drop.length ? { ...edit, ...(routes.length ? { routes } : {}), ...(drop.length ? { drop } : {}) } : edit;
  }

  /** Reset Route (#1073): the line is routed automatically again and loses its mark (Properties and the line menu). */
  private resetRoute(id: string): void {
    this.pendingRoutes.delete(id);
    this.overrides.delete(id);
    this.cb.onEdit({ kind: "edgeLayout", label: "Reset", edges: [{ id, points: null, label: null, snap: null, byHand: false }] });
  }

  private emitEdge(label: "Route" | "Label" | "Reset", patch: EdgePatch): void {
    // A route edit is a hand edit: the route is marked as the user's, so Auto Layout keeps it (#1073). A new line's first route is not.
    this.cb.onEdit({ kind: "edgeLayout", label, edges: [label === "Route" && patch.byHand === undefined ? { ...patch, byHand: true } : patch] });
  }

  /** Press on a line, its handles or its label: starts a route or label gesture. Returns whether the press was used. */
  private beginLineGesture(p: PointerInput): boolean {
    const zoom = this.view.k;
    const reach = 6 / zoom + 2;
    const begin = (id: string, area: ReturnType<typeof labelHit>): boolean => {
      const l = this.labelOf(id);
      if (l && area !== undefined) {
        this.rg = { kind: area === "resize" ? "lresize" : "lmove", id, start: p, box: l.box, pts: l.pts, sized: l.layout?.w !== undefined, ...(l.layout ? { cur: l.layout } : {}), moved: false };
        return true;
      }
      return false;
    };
    const sel = this.selectedEdge;
    if (sel !== undefined) {
      const end = this.reconnectEndAt(p);
      if (end) {
        this.startReconnect(sel, end, p);
        return true;
      }
      const l = this.labelOf(sel);
      if (l && begin(sel, labelHit(l.box, p, zoom))) return true;
      const r = this.routeOf(sel);
      const h = r ? routeHandleAt(r.pts, p, reach) : undefined;
      if (r && h) {
        this.rg = h.kind === "bend" ? { kind: "bend", id: sel, k: h.index, start: p, base: r.pts, src: r.src, tgt: r.tgt, moved: false } : { kind: "seg", id: sel, i: h.index, start: p, base: r.pts, src: r.src, tgt: r.tgt, moved: false };
        return true;
      }
    }
    const lab = this.labelAtPoint(p);
    if (lab !== undefined) {
      const wasSelected = lab === sel;
      this.selectEdge(lab);
      return begin(lab, labelHit(this.labelOf(lab)!.box, p, zoom, wasSelected));
    }
    // A second press on a line shared by two edges selects the other one (issue 248).
    const edge = this.edgeHit(p, true);
    if (edge === undefined) return false;
    this.selectEdge(edge);
    const r = this.routeOf(edge);
    const s = r ? segmentAt(r.pts, p, reach) : undefined;
    if (r && s) this.rg = { kind: "seg", id: edge, i: s.index, start: p, base: r.pts, src: r.src, tgt: r.tgt, moved: false };
    return true;
  }

  private moveLineGesture(p: PointerInput): void {
    const g = this.rg;
    if (!g) return;
    const dx = p.x - g.start.x, dy = p.y - g.start.y;
    if (!g.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
    g.moved = true;
    if (g.kind === "seg" || g.kind === "bend") {
      const cand = g.kind === "seg" ? dragSegment(g.base, g.i, isHorizontal(g.base[g.i]!, g.base[g.i + 1]!) ? dy : dx, g.src, g.tgt) : dragBend(g.base, g.k, dx, dy, g.src, g.tgt);
      // An end that comes to rest on its node's border snaps to the nearest snap point (D146); Alt keeps it free.
      const ed = this.vm?.edges.find((x) => x.id === g.id), sn = ed ? this.vm?.nodes.find((x) => x.id === ed.source) : undefined, tn = ed ? this.vm?.nodes.find((x) => x.id === ed.target) : undefined;
      const snapped = sn && tn ? snapRouteEnds(cand, { shape: sn.shape, box: g.src }, { shape: tn.shape, box: g.tgt }, this.altDown, g.base) : undefined;
      g.snap = snapped?.snap;
      g.out = routeFits(snapped?.pts ?? cand, g.src, g.tgt) ? snapped?.pts ?? cand : undefined;
      if (g.out) this.overrides.set(g.id, { points: g.out });
      else this.overrides.delete(g.id);
    } else {
      const box = g.kind === "lmove" ? moveBox(g.box, dx, dy) : resizeBox(g.box, dx, dy);
      g.out = layoutAt(box, g.pts, g.kind === "lresize" || g.sized, g.cur?.wrap);
      this.overrides.set(g.id, { label: g.out });
    }
    this.repaint();
    if (g.kind === "seg" || g.kind === "bend") this.repaintOverlay();
  }

  /** The snap points to store after a route drag: the snapped ends (over the stored ones), none when an end moved and stayed free. */
  private snapPatch(g: Extract<LineGesture, { kind: "seg" | "bend" }>): { snap?: EdgeSnaps | null } {
    if (g.snap && (g.snap.src || g.snap.tgt)) return { snap: { ...this.vm?.edges.find((x) => x.id === g.id)?.snap, ...g.snap } };
    const a = g.base[0], b = g.base[g.base.length - 1], o = g.out;
    const moved = o && a && b && (Math.hypot(o[0]!.x - a.x, o[0]!.y - a.y) > 0.01 || Math.hypot(o[o.length - 1]!.x - b.x, o[o.length - 1]!.y - b.y) > 0.01);
    return moved ? { snap: null } : {};
  }

  private endLineGesture(): void {
    const g = this.rg;
    this.rg = undefined;
    if (!g) return;
    if (!(g.moved && g.out)) this.overrides.clear();
    if (g.moved && !g.out && (g.kind === "seg" || g.kind === "bend")) this.tools.notice("That line cannot be drawn as a simple orthogonal route there; it keeps its computed route.");
    // With a result, the previewed route or label stays in `overrides` until the host confirms (render) or refuses (editRejected): D22.
    if (g.moved && g.out) {
      if (g.kind === "seg" || g.kind === "bend") {
        const points = g.out.map((q) => ({ x: Math.round(q.x * 100) / 100, y: Math.round(q.y * 100) / 100 }));
        // A drag that came back to where it began changed nothing: no edit, and no mark of a route drawn by hand (#1073).
        if (samePoints(points, g.base)) { this.overrides.clear(); this.repaint(); return; }
        this.pendingRoutes.set(g.id, points);
        this.emitEdge("Route", { id: g.id, points, ...this.snapPatch(g) });
      }
      else this.emitEdge("Label", { id: g.id, label: g.out });
    }
    this.repaint();
  }

  /** The host refused the last edit: draw the committed state again. */
  editRejected(): void {
    this.overrides.clear();
    this.pendingRoutes.clear();
    this.ia.rejected();
    this.repaint();
  }

  private cancelLineGesture(): boolean {
    if (!this.rg) return false;
    this.rg = undefined;
    this.overrides.clear();
    this.repaint();
    return true;
  }

  private bendAt(id: string, p: Pt): boolean {
    const r = this.routeOf(id);
    const next = r ? addBend(r.pts, p, r.src, r.tgt) : undefined;
    if (next) this.emitEdge("Route", { id, points: next.map((q) => ({ x: Math.round(q.x * 100) / 100, y: Math.round(q.y * 100) / 100 })) });
    return next !== undefined;
  }

  private openLabelMenu(id: string, cx: number, cy: number): void {
    const l = this.labelOf(id);
    if (!l) return;
    const items: MenuItem<"reset" | "wrap">[] = [
      { label: "Reset Position and Size", action: "reset" },
      { label: "Wrap Text", action: "wrap", checked: l.layout?.wrap !== false },
    ];
    showMenu(document.body, cx, cy, items, (a) => {
      if (a === "reset") { if (l.layout) this.emitEdge("Label", { id, label: null }); }
      else this.emitEdge("Label", { id, label: toggleWrap(l.layout, l.box, l.pts) });
    }, () => this.svg.focus({ preventScroll: true }));
  }

  private selectionBoxes(): { boxes: Box[]; handles?: Box } {
    if (!this.vm) return { boxes: [] };
    const abs = absoluteBoxes(this.vm, this.currentRel());
    const ids = this.ia.selection.filter((id) => abs.has(id));
    const only = ids.length === 1 ? this.vm.nodes.find((n) => n.id === ids[0]) : undefined;
    return { boxes: ids.map((id) => abs.get(id)!), ...(only && only.attachedTo === undefined ? { handles: abs.get(only.id)! } : {}) };
  }

  /** The Lasso toggle of the toolbar. */
  setLassoMode(on: boolean): void {
    this.lassoMode = on;
    this.onLassoModeChange?.(on);
    if (!on) this.cancelLasso();
  }

  get lassoOn(): boolean {
    return this.lassoMode;
  }

  /** A loop starts on empty canvas only: a node or line under the press keeps its own gestures. */
  private beginLasso(p: Pt, add: boolean): boolean {
    if (hit(this.scene, p) !== undefined || this.edgeHit(p) !== undefined || this.labelAtPoint(p) !== undefined) return false;
    this.lasso = { pts: [p], add, baseNodes: add ? [...this.ia.selection] : [], baseEdges: add ? [...this.lassoEdges, ...(this.selectedEdge !== undefined ? [this.selectedEdge] : [])] : [] };
    this.repaintOverlay();
    return true;
  }

  private moveLasso(p: Pt): void {
    if (this.lasso && addLoopPoint(this.lasso.pts, p, 2 / this.view.k)) this.repaintOverlay();
  }

  private cancelLasso(): void {
    if (!this.lasso) return;
    this.lasso = undefined;
    this.repaintOverlay();
  }

  /** The loop is closed: everything it touches becomes the selection (selection only; nothing is edited or saved). */
  private endLasso(): void {
    const l = this.lasso;
    this.lasso = undefined;
    if (!l || !this.vm) { this.repaintOverlay(); return; }
    if (l.pts.length < MIN_LASSO_POINTS) {
      // Not a loop (a click): the press on empty canvas clears the selection, as a plain click there does, unless it adds.
      if (!l.add) {
        this.ia.setSelection([]);
        if (this.selectedEdge !== undefined || this.lassoEdges.size > 0 || this.selectedFrame !== undefined) this.keepNodesOnly();
      }
      this.repaintOverlay();
      return;
    }
    const nodes = this.scene.items.map((i) => ({ id: i.id, box: i.abs, shape: this.shapeOf(i.id) }));
    const edges = [...this.drawn.hitRoutes].map(([id, points]) => ({ id, points }));
    const hitIds = lassoSelect(l.pts, nodes, edges);
    const nodeIds = [...new Set([...l.baseNodes, ...hitIds.nodes])];
    const edgeIds = [...new Set([...l.baseEdges, ...hitIds.edges])];
    this.ia.setSelection(nodeIds, false);
    this.clearMarks();
    this.lassoEdges = new Set(edgeIds);
    this.repaint();
    this.tools.setSelection(this.vm, this.ia.selection);
    this.announceSelection([...this.ia.selection, ...edgeIds]);
    this.cb.onSelection([...this.ia.selection, ...edgeIds]);
  }

  private shapeOf(id: string): "rect" | "ellipse" {
    const s = this.vm?.nodes.find((n) => n.id === id)?.shape;
    return s === "usecase" || s === "start" || s === "done" ? "ellipse" : "rect";
  }

  private lassoOverlay(): string {
    const l = this.lasso;
    if (!l || l.pts.length < 2) return "";
    const pts = l.pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
    return `<polygon data-testid="lasso" points="${pts}" class="band" fill-opacity="0.12" stroke-width="${(2 / this.view.k).toFixed(2)}" stroke-dasharray="${(6 / this.view.k).toFixed(1)} ${(3 / this.view.k).toFixed(1)}"/>`;
  }

  private repaintOverlay(): void {
    const { boxes, handles } = this.selectionBoxes();
    this.overlay.innerHTML = overlaySvg(boxes, handles, this.band, {}, this.view.k) + this.edgeHandles({}) + this.connectOverlay({}) + this.dropFeedbackSvg() + this.dropHighlight() + this.guidesSvg() + this.lassoOverlay() + this.snapPointsSvg() + this.rowOverlay() + this.groupHighlight() + this.ringSvg() + markerSvg(this.markerSpecs(), this.view.k);
    // The drawing's `selected` flags follow the selection.
    for (const g of this.world.querySelectorAll<SVGGElement>("g[data-node]")) {
      this.markNode(g);
      const on = this.ia.selection.includes(g.getAttribute("data-node") ?? "");
      if (on) { g.setAttribute("data-selected", "true"); g.setAttribute("aria-current", "true"); }
      else { g.removeAttribute("data-selected"); g.removeAttribute("aria-current"); }
    }
    this.markLines();
    this.applyFocus();
    this.placeDetailTip();
  }

  /** DOM only (exports are built from the view model): each line says what it is (D194). Done when the drawing is rebuilt. */
  private nameLines(): void {
    const vm = this.vm;
    if (!vm) return;
    const byId = new Map(vm.edges.map((e) => [e.id, e] as const));
    const nodes = new Map(vm.nodes.map((n) => [n.id, n] as const));
    for (const g of this.world.querySelectorAll<SVGGElement>("g[data-edge]")) {
      const e = byId.get(g.getAttribute("data-edge") ?? "");
      if (!e) continue;
      g.setAttribute("role", "img");
      g.setAttribute("aria-label", edgeName(e, nodes));
    }
  }

  /** The selected lines are the current ones, as the selected nodes are. */
  private markLines(): void {
    const on = this.selectedSet();
    for (const g of this.world.querySelectorAll<SVGGElement>("g[data-edge]")) {
      if (on.has(g.getAttribute("data-edge") ?? "")) g.setAttribute("aria-current", "true");
      else g.removeAttribute("aria-current");
    }
  }

  /**
   * Enter opens the inside of the one selected node, Shift+Enter goes up (D184). Not while an inline editor, a quick bar, a connection or a palette tool
   * is active; a held key moves one level only. The key is consumed (VS Code still gets keys after `preventDefault`) only when it acts or is a repeat of one that did.
   */
  private drillKey(e: KeyboardEvent): boolean {
    if (this.editor || this.frameEditor || this.quick || this.cg || this.tool || this.lasso || this.rg) return false;
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return false;
    if (document.querySelector(".ctx-menu")) return false;
    const act = e.shiftKey ? (this.canGoUp ? () => this.cb.onGoUp() : undefined) : (() => { const id = this.singleNode(); return id !== undefined ? () => this.cb.onOpenInside(id) : undefined; })();
    if (!act) return false;
    e.preventDefault();
    e.stopPropagation();
    if (!e.repeat) act();
    return true;
  }

  /** The nodes that show a marker, with their boxes. */
  private markerSpecs(): MarkerSpec[] {
    if (!this.vm || !this.markerIds.size) return [];
    const out: MarkerSpec[] = [];
    for (const n of this.vm.nodes) {
      const box = this.markerIds.has(n.id) && n.shape !== "port" ? this.scene.get(n.id)?.abs : undefined;
      if (box) out.push({ id: n.id, name: n.props?.name ?? n.label, box });
    }
    return out;
  }

  private lastMarker?: { id: string; t: number };

  /** The marker that a press at `p` opens; the resize handle of the selected node lies over its corner and wins. */
  private markerPress(p: PointerInput): string | undefined {
    return this.ia.handleAt(p) !== undefined ? undefined : markerAt(this.markerSpecs(), p, this.view.k, hit(this.scene, p));
  }

  /** DOM only (exports are built from the view model): the node says it has a diagram, and its pin mark leaves room for the marker. */
  private markNode(g: SVGGElement): void {
    const id = g.getAttribute("data-node") ?? "";
    const has = this.markerIds.has(id);
    const label = g.getAttribute("aria-label") ?? "";
    const suffix = ", has a diagram";
    if (has && !label.endsWith(suffix)) g.setAttribute("aria-label", label + suffix);
    else if (!has && label.endsWith(suffix)) g.setAttribute("aria-label", label.slice(0, -suffix.length));
    const pin = g.querySelector<SVGGElement>(":scope > g[data-pinned]");
    if (pin) { if (has) pin.setAttribute("transform", `translate(${-pinShift(this.view.k)} 0)`); else pin.removeAttribute("transform"); }
    this.makeRoom(g, id, has);
  }

  /** A first line as wide as the node («requirement def» over a short name) would run under the marker: it moves left into the node's padding. DOM only, once per drawing and marker size. */
  private makeRoom(g: SVGGElement, id: string, has: boolean): void {
    const box = this.scene.get(id)?.abs, key = has ? String(pinShift(this.view.k)) : null;
    if (!box || g.getAttribute("data-marker-room") === key) return;
    if (this.zdLow && key !== null) return; // these texts are not shown now; `updateDetail` comes back here when they are
    for (const t of g.querySelectorAll<SVGTextElement>(":scope > text[data-moved]")) { t.removeAttribute("transform"); t.removeAttribute("data-moved"); }
    if (key === null) { g.removeAttribute("data-marker-room"); return; }
    const m = markerRect({ x: 0, y: 0, w: box.w, h: box.h }, this.view.k), left = g.querySelector(":scope > g[data-icon]") ? 18 : 1;
    let measured = false;
    for (const t of g.querySelectorAll<SVGTextElement>(":scope > text")) {
      const b = t.getBBox();
      if (!b.width) continue; // not drawn now (culled)
      measured = true;
      const over = Math.min(b.x + b.width + 1 - m.x, b.x - left);
      if (b.y >= m.y + m.h || over <= 0 || t.hasAttribute("transform")) continue;
      t.setAttribute("transform", `translate(${-over} 0)`);
      t.setAttribute("data-moved", "true");
    }
    if (measured) g.setAttribute("data-marker-room", key);
  }

  /** The `inside` message: markers and whether Go Up has a parent. The drawing is not redone, only the overlay. */
  setInside(markers: readonly string[], canGoUp: boolean): void {
    this.markerIds = new Set(markers);
    this.markerK = this.view.k;
    this.canGoUp = canGoUp;
    this.repaintOverlay();
    // The large names keep clear of the markers.
    this.zdBucket = NaN;
    this.updateDetail();
  }

  /** What the host said Open Inside does for the selected node, for its menu item (#1033). */
  private openable?: { node: string; can: boolean };
  setOpenable(o: { node: string; can: boolean } | undefined): void {
    this.openable = o;
    // The answer for a node that a right-click just selected comes while its menu is open.
    if (o && this.menuFor === o.node) setMenuItemDisabled("Open Inside", !o.can);
  }
  private menuFor?: string;

  /** The single selected node (not a line, frame part, group or row; the description stands for its node), or undefined. */
  singleNode(): string | undefined {
    if (this.ia.selection.length !== 1 || this.selectedEdge !== undefined || this.lassoEdges.size || this.selectedFrame !== undefined || this.selectedGroup !== undefined || (this.selectedRow !== undefined && !this.selectedRow.doc)) return undefined;
    return this.ia.selection[0];
  }

  /** The snap points of the end nodes of a line whose route is being dragged (D146). */
  private snapPointsSvg(): string {
    const g = this.rg;
    if (!g || !g.moved || (g.kind !== "seg" && g.kind !== "bend")) return "";
    const e = this.vm?.edges.find((x) => x.id === g.id);
    if (!e) return "";
    const r = 3 / this.view.k;
    return [e.source, e.target].map((id) => {
      const n = this.vm?.nodes.find((x) => x.id === id), b = this.scene.get(id)?.abs;
      return n && b ? snapPointsOf(n.shape, b).map((p) => `<circle class="snap-point" data-snap-point="${id}:${p.side}${p.index}" cx="${p.at.x}" cy="${p.at.y}" r="${r}" pointer-events="none"/>`).join("") : "";
    }).join("");
  }

  /** While a node is dragged: valid containers get an outline, invalid ones are faded (D111). */
  private dropFeedbackSvg(): string {
    const f = this.dropFb;
    if (!f) return "";
    const rect = (id: string, cls: string, extra: string) => {
      const b = this.scene.get(id)?.abs;
      return b ? `<rect class="${cls}" ${extra} x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="4" pointer-events="none"/>` : "";
    };
    return f.valid.map((id) => rect(id, "drop-valid", `data-drop-valid="${esc(id)}"${f.hover === "valid" ? ' data-hover="true"' : ""}`)).join("")
      + f.invalid.map((id) => rect(id, "drop-fade", `data-drop-invalid="${esc(id)}"${f.hover === "invalid" ? ' data-hover="true"' : ""}`)).join("");
  }

  /** Alignment guides of the drag in progress (D111). */
  private guidesSvg(): string {
    const k = this.view.k;
    return (this.guides ?? []).map((g) => g.axis === "x"
      ? `<line class="helper-line" data-guide="x" x1="${g.at}" x2="${g.at}" y1="${g.from}" y2="${g.to}" stroke-width="${1 / k}" pointer-events="none"/>`
      : `<line class="helper-line" data-guide="y" y1="${g.at}" y2="${g.at}" x1="${g.from}" x2="${g.to}" stroke-width="${1 / k}" pointer-events="none"/>`).join("");
  }

  /** The highlight of the nesting target: a filled outline round the node it would go into, or a dashed one round the parent it would leave. */
  private dropHighlight(): string {
    const t = this.dropTarget;
    if (!t) return "";
    const id = t.id ?? (this.dropFrom !== undefined ? this.scene.get(this.dropFrom)?.parent : undefined);
    const b = id !== undefined ? this.scene.get(id)?.abs : undefined;
    if (!b) return "";
    return `<rect class="drop-target${t.id === undefined ? " drop-out" : ""}" data-drop-target="${id}" data-drop-kind="${t.id === undefined ? "out" : "into"}" x="${b.x - 2}" y="${b.y - 2}" width="${b.w + 4}" height="${b.h + 4}" rx="6" fill="none" class="drop-target-stroke" stroke-width="3" stroke-dasharray="${t.id === undefined ? "6 4" : "none"}" pointer-events="none"/>`;
  }

  getView(): View { return { ...this.view }; }

  /** The view moved under an open quick bar: it would no longer sit at the end of the line. */
  private closeQuick(): void {
    if (this.quick) this.cancelConnect();
  }

  setView(v: View): void {
    this.closeQuick();
    this.view = { ...v };
    this.applyView();
  }

  /** The canvas starts `dy` px lower (the strip above it grew): the drawing stays where it is on the screen. A drawing that is still fitted is fitted again instead. */
  canvasMoved(dy: number): void {
    if (!dy || this.autoFit || !this.vm) return;
    this.setView({ ...this.view, y: this.view.y - dy });
    this.cb.onView(this.getView());
  }

  /** Size of the canvas in px, from its box (the attribute-free outer svg can report 0 for `clientWidth`). */
  private canvasSize(): { w: number; h: number } {
    const r = this.svg.getBoundingClientRect();
    return { w: r.width || this.svg.clientWidth || 800, h: r.height || this.svg.clientHeight || 600 };
  }

  /** A node's box in diagram coordinates. */
  nodeBox(id: string): Box | undefined {
    return this.vm ? absoluteBoxes(this.vm, this.currentRel()).get(id) : undefined;
  }

  fit(): void {
    if (!this.vm) return;
    const boxes = absoluteBoxes(this.vm, this.rel);
    // The context box of a Sequence View is larger than its lifelines: its header, which selects it, must be in view (#833).
    const ctx = this.contextBox();
    const abs = [...boxes.values(), ...this.drawn.labels.values(), ...(ctx ? [ctx] : [])];
    if (!abs.length) return;
    // What is drawn round the nodes counts too: lane headers, the frame, the legend, and lines that go round.
    if (this.drawn.bounds) abs.push(this.drawn.bounds);
    for (const r of this.drawn.routes.values()) for (const p of r) abs.push({ ...p, w: 0, h: 0 });
    const v = fitIn(boundsOf(abs), this.fitRect());
    this.minZoom = Math.min(0.1, v.k);
    this.setView(v);
    this.cb.onView(this.getView());
  }

  /** Where a fitted drawing goes: the part of the canvas that no panel covers (D196), below the toolbar. */
  private fitRect(): Rect {
    const free = this.freeRect(), bar = document.querySelector(".toolbar")?.getBoundingClientRect(), top = bar ? bar.bottom - this.svg.getBoundingClientRect().top : 0;
    return top > 0 && top < (free.bottom - free.top) / 3 ? { ...free, top } : free;
  }

  /** A panel was shown, hidden or resized: a drawing that is still fitted is fitted again. */
  panelsChanged(): void { if (this.autoFit) this.fit(); }

  /** Fit the first time the diagram is opened, and again while the canvas is still getting its size, until the user pans or zooms. */
  fitOnOpen(): void {
    this.autoFit = true;
    this.fit();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => { if (this.autoFit) this.fit(); else ro.disconnect(); });
    ro.observe(this.svg);
  }

  zoomBy(factor: number): void {
    const w = this.svg.clientWidth || 800, h = this.svg.clientHeight || 600;
    this.zoomAt(w / 2, h / 2, factor);
  }

  private zoomAt(mx: number, my: number, factor: number): void {
    this.autoFit = false;
    const k = Math.min(4, Math.max(this.minZoom, this.view.k * factor));
    const s = k / this.view.k;
    this.view = { k, x: mx - (mx - this.view.x) * s, y: my - (my - this.view.y) * s };
    this.applyView();
    this.repaintOverlay();
    this.cb.onView(this.getView());
  }

  private applyView(): void {
    const { x, y, k } = this.view;
    const t = `translate(${x} ${y}) scale(${k})`;
    this.world.setAttribute("transform", t);
    this.overlay.setAttribute("transform", t);
    // From 100% zoom markers keep their screen size: draw them again when the zoom changed.
    if (this.markerIds.size && this.markerK !== k) { this.markerK = k; this.repaintOverlay(); }
    this.cull();
    this.updateDetail();
    this.placeEditor();
  }

  private nodeEls: Map<string, Element> | undefined;
  private hiddenNodes = new Set<string>();

  /** A diagram with many nodes draws only those near the visible area; pan and zoom update the set. Hit testing uses the scene, not the DOM. */
  private cull(): void {
    const vm = this.vm;
    if (!vm || vm.nodes.length < CULL_MIN_NODES) return;
    this.nodeEls ??= new Map([...this.world.querySelectorAll("[data-node]")].map((e) => [e.getAttribute("data-node")!, e] as const));
    const parents = new Set(vm.nodes.flatMap((n) => (n.parent !== undefined ? [n.parent] : [])));
    const boxes = new Map([...absoluteBoxes(vm, this.currentRel())].filter(([id]) => !parents.has(id)));
    const next = culledIds(boxes, this.view, this.canvasSize());
    for (const id of this.hiddenNodes) if (!next.has(id)) this.nodeEls.get(id)?.removeAttribute("display");
    for (const id of next) if (!this.hiddenNodes.has(id)) this.nodeEls.get(id)?.setAttribute("display", "none");
    this.hiddenNodes = next;
  }

  /** Put the inline input back on its anchor after a pan, a zoom or a redraw; close it when what it is on has gone. */
  private placeEditor(): void {
    const e = this.editor;
    if (!e) return;
    const a = e.currentAnchor();
    if (!a) { this.dropEditor(); return; }
    const r = this.svg.getBoundingClientRect();
    e.moveTo(r.left + this.view.x + a.x * this.view.k, r.top + this.view.y + a.y * this.view.k);
  }

  // ---- selection -------------------------------------------------------------------------

  /** `reveal`: bring the selection into view with the smallest pan, or fit the drawing when `ids` is empty; `focus`: give the canvas keyboard focus. */
  select(ids: string[], reveal = false, focus = false): void {
    this.hostSelecting = true;
    try { this.selectNodes(ids); } finally { this.hostSelecting = false; }
    if (reveal) this.revealIds(ids);
    if (!focus) return;
    // A field the user is typing in keeps the focus, with its text and cursor: a selection that arrives meanwhile would blur the
    // field and save or close it.
    if (!document.activeElement?.closest(".inline-wrap")) this.svg.focus({ preventScroll: true });
    // The user is taken here (Open Inside, Go Up, a row of Properties): say where. A selection that only follows another view is not said (D195).
    if (this.vm) announcer().settle(selectionAnnouncement(this.vm, this.itemOrder(), ids));
  }

  /** Screen box of an item (a node or a line), or undefined when it is not drawn. */
  private screenBox(id: string): Rect | undefined {
    const v = this.view;
    const b = this.nodeBox(id);
    if (b) return { left: b.x * v.k + v.x, top: b.y * v.k + v.y, right: (b.x + b.w) * v.k + v.x, bottom: (b.y + b.h) * v.k + v.y };
    const pts = this.drawn.routes.get(id);
    if (!pts?.length) return undefined;
    const xs = pts.map((p) => p.x * v.k + v.x), ys = pts.map((p) => p.y * v.k + v.y);
    return { left: Math.min(...xs), top: Math.min(...ys), right: Math.max(...xs), bottom: Math.max(...ys) };
  }

  /** The canvas without the floating palette and Properties panel, in canvas px (D196). */
  private freeRect(): Rect {
    const c = this.svg.getBoundingClientRect();
    const rel = (r: DOMRect | undefined): Rect | undefined => (r && r.width > 0 ? { left: r.left - c.left, top: r.top - c.top, right: r.right - c.left, bottom: r.bottom - c.top } : undefined);
    const shown = (e: HTMLElement) => (e.hidden ? undefined : e.getBoundingClientRect());
    const { w, h } = this.canvasSize();
    const hint = this.hint.hidden ? 0 : Math.max(0, c.bottom - this.hint.getBoundingClientRect().top);
    return freeArea({ left: 0, top: 0, right: w, bottom: hint < h / 2 ? h - hint : h }, [rel(shown(this.tools.palette)), rel(shown(this.tools.props))]);
  }

  /** Bring items into view with the smallest pan, clear of the panels, or fit the drawing when there are none (D196). It reports the view, never an edit. */
  private revealIds(ids: string[]): void {
    const boxes = ids.map((id) => this.screenBox(id)).filter((b): b is Rect => b !== undefined);
    if (!boxes.length) return void this.fit();
    const item = { left: Math.min(...boxes.map((b) => b.left)), top: Math.min(...boxes.map((b) => b.top)), right: Math.max(...boxes.map((b) => b.right)), bottom: Math.max(...boxes.map((b) => b.bottom)) };
    const free = this.freeRect();
    // A line longer than the free area: the corner of its box may be empty, so its start is shown.
    const start = ids.length === 1 && this.nodeBox(ids[0]!) === undefined ? this.drawn.routes.get(ids[0]!)?.[0] : undefined;
    if (start && (item.right - item.left > free.right - free.left || item.bottom - item.top > free.bottom - free.top)) {
      const x = start.x * this.view.k + this.view.x, y = start.y * this.view.k + this.view.y;
      Object.assign(item, { left: x, right: x, top: y, bottom: y });
    }
    const { dx, dy } = panToReveal(item, free, Math.max(4, GRID * this.view.k));
    if (!dx && !dy) return;
    this.autoFit = false;
    this.setView({ k: this.view.k, x: this.view.x + dx, y: this.view.y + dy });
    this.cb.onView(this.getView());
  }

  private selectNodes(ids: string[]): void {
    if (ids.length === 1 && this.vm?.edges.some((e) => e.id === ids[0]) && !this.vm.nodes.some((n) => n.id === ids[0])) {
      this.selectEdge(ids[0]!);
      return;
    }
    if (ids.length === 1 && this.vm?.context?.id === ids[0]) {
      this.selectContext();
      return;
    }
    this.selectedContext = false;
    // As after a click, but without telling the host, which asked for it: a line, frame part or row is no longer selected, and Properties shows the node.
    this.selectedEdge = undefined;
    this.selectedFrame = undefined;
    this.selectedGroup = undefined;
    this.selectedRow = undefined;
    // Several items may have lines among them (rows of the outline): they are shown selected as after a lasso.
    this.lassoEdges = new Set(ids.length > 1 ? ids.filter((i) => this.vm?.edges.some((e) => e.id === i)) : []);
    this.ia.setSelection(ids, false);
    this.repaint();
    this.tools.setSelection(this.vm, ids);
  }

  // ---- find ------------------------------------------------------------------------------

  private findBox?: { el: HTMLElement; input: HTMLInputElement; status: HTMLElement; matches: string[]; current: number };

  /** Opens the find box (Ctrl+F); it searches the labels of the nodes shown. Only the selection and the view change. */
  openFind(): void {
    if (this.findBox) { this.findBox.input.focus(); this.findBox.input.select(); return; }
    const el = document.createElement("div");
    el.className = "find-box";
    el.setAttribute("role", "search");
    const input = document.createElement("input");
    input.type = "text";
    input.placeholder = "Find in diagram";
    input.setAttribute("aria-label", "Find in diagram");
    const status = document.createElement("span");
    status.className = "find-status";
    const mk = (text: string, title: string, dir: 1 | -1) => {
      const b = document.createElement("button");
      b.textContent = text;
      b.title = title;
      b.addEventListener("click", () => this.findStep(dir));
      return b;
    };
    el.append(input, status, mk("\u2191", "Previous match (Shift+Enter)", -1), mk("\u2193", "Next match (Enter)", 1));
    const box = { el, input, status, matches: [] as string[], current: -1 };
    this.findBox = box;
    input.addEventListener("input", () => { box.matches = findMatches(this.findable(), input.value); box.current = -1; status.textContent = findStatus(box.matches.length, -1, input.value); announcer().settle(findCount(box.matches.length, input.value), 500); });
    input.addEventListener("keydown", (e) => {
      e.stopPropagation();
      const a = findKeyAction(e);
      if (!a) return;
      e.preventDefault();
      if (a === "close") this.closeFind();
      else this.findStep(a === "next" ? 1 : -1);
    });
    this.svg.parentElement?.append(el);
    input.focus();
  }

  /** The nodes find can reach: those with a box on the canvas (not hidden by a collapsed container). */
  private findable() {
    return (this.vm?.nodes ?? []).filter((n) => this.nodeBox(n.id) !== undefined);
  }

  closeFind(): void {
    this.findBox?.el.remove();
    this.findBox = undefined;
    this.svg.focus({ preventScroll: true });
  }

  /** Selects the next or previous match and centres the view on it. */
  findStep(dir: 1 | -1): void {
    const f = this.findBox;
    if (!f) return;
    f.matches = findMatches(this.findable(), f.input.value);
    f.current = stepMatch(f.matches.length, f.current, dir);
    f.status.textContent = findStatus(f.matches.length, f.current, f.input.value);
    const id = f.matches[f.current];
    if (id === undefined) return announcer().settle(f.status.textContent ?? "");
    this.select([id]);
    const found = this.vm?.nodes.find((n) => n.id === id);
    if (found) announcer().settle(`${nodeName(found)}, match ${f.current + 1} of ${f.matches.length}`);
    const box = this.nodeBox(id);
    if (!box) return;
    this.autoFit = false;
    this.setView(centreOn(box, this.canvasSize(), this.view.k));
    this.cb.onView(this.getView());
  }

  selectAll(): void {
    this.ia.keyDown({ key: "a", shift: false, mod: true });
  }

  // ---- input -----------------------------------------------------------------------------

  private toInput(e: PointerEvent | MouseEvent, button = (e as PointerEvent).button): PointerInput {
    const r = this.svg.getBoundingClientRect();
    const sx = e.clientX - r.left, sy = e.clientY - r.top;
    return { x: (sx - this.view.x) / this.view.k, y: (sy - this.view.y) / this.view.k, sx, sy, button, shift: e.shiftKey, mod: e.ctrlKey || e.metaKey, space: this.space };
  }

  /** What was last reported to the host, and what is under the pointer now. */
  private hovered?: string;
  private under?: string;
  private setHover(id: string | undefined): void {
    this.under = id;
    if (id === this.hovered) return;
    this.hovered = id;
    this.cb.onHover(id);
  }

  /** The host cleared its hover: the next report goes out even when unchanged. */
  resetHover(): void {
    this.hovered = undefined;
  }

  /** Report what is under the pointer again (after the window or tab became active or visible). */
  resendHover(): void {
    this.hovered = undefined;
    if (this.under !== undefined) this.setHover(this.under);
  }

  /** The line or node under the point (lines first, as a press picks them). */
  private hoverAt(p: Pt): string | undefined {
    return this.edgeHit(p) ?? hit(this.scene, p);
  }

  /** Two presses on the same node or line within 500 ms and 4 px make a double-click (D139); kept by id, since a selection re-render replaces the elements. */
  private lastDown?: { key: string; sx: number; sy: number; t: number };
  private dbl?: { at: Pt; sx: number; sy: number };
  private trackDoubleClick(p: PointerInput): void {
    // Only the left button counts: another button clears both the pending first click and a pending double-click.
    if (p.button !== 0) { this.lastDown = undefined; this.dbl = undefined; return; }
    const key = this.edgeHit(p) ?? hit(this.scene, p) ?? "";
    const now = performance.now(), last = this.lastDown;
    if (key !== "" && last && last.key === key && now - last.t <= 500 && Math.hypot(p.sx - last.sx, p.sy - last.sy) <= 4) {
      this.dbl = { at: p, sx: p.sx, sy: p.sy };
      this.lastDown = undefined;
    } else {
      this.dbl = undefined;
      this.lastDown = { key, sx: p.sx, sy: p.sy, t: now };
    }
  }

  /** The release of a press: a drag beyond 4 px cancels a double-click, and a first press that became a drag is not a first click. */
  private finishDoubleClick(up: PointerInput): void {
    const d = this.dbl, first = this.lastDown;
    this.dbl = undefined;
    if (up.button !== 0) { this.lastDown = undefined; return; }
    if (first && Math.hypot(up.sx - first.sx, up.sy - first.sy) > 4) this.lastDown = undefined;
    if (d && Math.hypot(up.sx - d.sx, up.sy - d.sy) <= 4) this.doubleClick(d.at);
  }

  private doubleClick(at: Pt): void {
    const line = this.edgeHit(at);
    const id = hit(this.scene, at);
    // A double-click on a line's label is not a rename of the node under it.
    const lab = this.labelAtPoint(at);
    if (lab !== undefined && lab !== this.selectedEdge) return;
    if (lab !== undefined && id !== undefined) return;
    // A node under the point is renamed; a line adds a bend where no node is, or inside a container only when the line is selected.
    if (line !== undefined && (id === undefined || line === this.selectedEdge)) { this.bendAt(line, at); return; }
    if (id !== undefined) { if (this.inDocArea(id, at)) this.openDocEditor(id); else this.openEditor(id); }
  }

  /** Shift, Ctrl or Cmd press (D140): toggles the line or node under it in the selection before any drag, handle or lasso starts. */
  private modifierPress(p: PointerInput): boolean {
    const line = this.edgeHit(p);
    const node = hit(this.scene, p);
    const lines = new Set([...this.lassoEdges, ...(this.selectedEdge !== undefined ? [this.selectedEdge] : [])]);
    if (line !== undefined) {
      if (lines.has(line)) lines.delete(line); else lines.add(line);
      this.applyMixed(lines);
      return true;
    }
    if (node !== undefined) {
      this.keepLines = lines.size > 0 ? lines : undefined; // toggling a node keeps the selected lines (restored on release)
      this.ia.pointerDown(p);
      return true;
    }
    return false;
  }

  private keepLines?: Set<string>;
  private applyMixed(lines: Set<string>): void {
    this.clearMarks();
    this.lassoEdges = new Set(lines);
    this.repaint();
    this.tools.setSelection(this.vm, this.ia.selection);
    this.announceSelection([...this.ia.selection, ...lines]);
    this.cb.onSelection([...this.ia.selection, ...lines]);
  }

  private wire(): void {
    const svg = this.svg;
    svg.addEventListener("pointerdown", (e) => {
      svg.setAttribute("data-pointer", "true");
      closeMenu();
      if (this.mode) this.endMode(keySays.left(MODE_NAMES[this.mode.kind]));
      if (this.browse) this.endBrowse();
      svg.focus({ preventScroll: true });
      // Gestures on the canvas must never select the SVG text labels.
      e.preventDefault();
      window.getSelection()?.removeAllRanges();
      if (this.quick) { this.cancelConnect(); return; }
      if (this.cg && e.button === 0) {
        // Click-click connecting: the second press picks the target.
        try { svg.setPointerCapture(e.pointerId); } catch { /* synthetic pointers have no capture */ }
        this.pressConnect(this.toInput(e));
        return;
      }
      if (this.tool && e.button === 0) {
        e.preventDefault();
        this.toolClick(this.toInput(e));
        return;
      }
      const mk = e.button === 0 && !(e.shiftKey || e.ctrlKey || e.metaKey || e.altKey) ? this.markerPress(this.toInput(e)) : undefined;
      if (mk !== undefined) {
        e.stopPropagation();
        // The second press of a double-click opens nothing more.
        const t = performance.now(), again = this.lastMarker && this.lastMarker.id === mk && t - this.lastMarker.t < 500;
        this.lastMarker = { id: mk, t };
        if (!again) this.cb.onOpenInside(mk);
        return;
      }
      // A handle of the selected node lies over the frame text when the node stands right below it: the handle has the press (it is not a target of its own).
      const fpart = e.button === 0 && this.quickHandleAt(this.toInput(e)) === undefined && this.ia.handleAt(this.toInput(e)) === undefined ? this.framePartOf(e.target) : undefined;
      if (fpart !== undefined) {
        const t = performance.now(), again = this.lastFramePress && this.lastFramePress.part === fpart && t - this.lastFramePress.t < 500;
        this.lastFramePress = again ? undefined : { part: fpart, t };
        e.preventDefault();
        this.selectFramePart(fpart);
        this.svg.focus({ preventScroll: true });
        if (again) this.openFrameEditor(fpart);
        return;
      }
      // Space and Alt (or the lasso tool) start a pan and a lasso from the header too.
      if (e.button === 0 && !(e.shiftKey || e.ctrlKey || e.metaKey || e.altKey) && !this.space && !this.lassoMode && this.onContextHeader(this.toInput(e))) {
        e.preventDefault();
        this.selectContext();
        return;
      }
      // Panning (middle button, Space) and the menu button leave it selected.
      if (e.button === 0 && !this.space) this.leaveContext();
      this.rowPress = undefined;
      this.nodeRelease = undefined;
      if (e.button === 0 && !(e.shiftKey || e.ctrlKey || e.metaKey)) {
        const pin = this.toInput(e), onHandle = this.ia.handleAt(pin) !== undefined || this.quickHandleAt(pin) !== undefined;
        const row = onHandle ? undefined : this.rowAt(pin), only = this.ia.selection.length === 1 ? this.ia.selection[0] : undefined;
        if (row) this.rowPress = { sx: pin.sx, sy: pin.sy, ...row };
        // A click on the node itself, outside the row that is selected, selects the node again (the selection does not change, so nothing else says it).
        else if (!onHandle && only !== undefined && (this.selectedRow !== undefined || this.selectedGroup !== undefined || this.lassoEdges.size > 0) && hit(this.scene, pin) === only) this.nodeRelease = { sx: pin.sx, sy: pin.sy, node: only };
      }
      this.trackDoubleClick(this.toInput(e));
      const mod = e.shiftKey || e.ctrlKey || e.metaKey;
      if (e.button === 0 && mod && this.modifierPress(this.toInput(e))) {
        try { svg.setPointerCapture(e.pointerId); } catch { /* synthetic pointers have no capture */ }
        return;
      }
      if (e.button === 0 && !mod && this.beginHandle(this.toInput(e))) {
        try { svg.setPointerCapture(e.pointerId); } catch { /* synthetic pointers have no capture */ }
        return;
      }
      if (e.button === 0 && !mod && this.beginLineGesture(this.toInput(e))) {
        if (this.rg || this.cg) { try { svg.setPointerCapture(e.pointerId); } catch { /* synthetic pointers have no capture */ } }
        return;
      }
      // The outline of a group and the border of the frame (#1029), where nothing else is under the press.
      if (e.button === 0 && !mod && !this.space && !this.lassoMode && !e.altKey) {
        const outline = this.outlinePick(this.toInput(e));
        if (outline) { this.pressOutline(outline, e); return; }
      }
      // A press on empty canvas confirms the dragged line and ends its selection, inside or outside an enclosing frame (D142).
      if (e.button === 0 && !mod && (this.selectedEdge !== undefined || this.lassoEdges.size > 0 || this.selectedFrame !== undefined) && hit(this.scene, this.toInput(e)) === undefined && this.edgeHit(this.toInput(e)) === undefined) {
        this.keepNodesOnly();
      }
      try { svg.setPointerCapture(e.pointerId); } catch { /* synthetic pointers have no capture */ }
      if (e.button === 0 && (this.lassoMode || e.altKey) && this.beginLasso(this.toInput(e), e.shiftKey)) return;
      this.ia.pointerDown(this.toInput(e));
    });
    svg.addEventListener("pointermove", (e) => {
      this.lastPoint = this.toInput(e);
      if (this.mode) return; // the keys steer the line or label of a mode, not a mouse that happens to move
      if (this.cg) { this.moveConnect(this.toInput(e)); return; }
      if (this.pg && !this.pg.placed) { this.pg.at = this.toInput(e); this.repaintOverlay(); }
      if (e.buttons === 0 && !this.tool && !this.rg) this.hoverHandles(this.toInput(e));
      if (this.rg) { this.altDown = e.altKey; this.moveLineGesture(this.toInput(e)); }
      else if (this.lasso) this.moveLasso(this.toInput(e));
      else this.ia.pointerMove(this.toInput(e));
      this.setHover(e.buttons === 0 ? this.hoverAt(this.toInput(e)) : undefined);
    });
    svg.addEventListener("pointerleave", () => { this.setHover(undefined); if (this.handleY !== undefined && !this.cg) { this.handleY = undefined; this.repaintOverlay(); } if (this.pg && !this.pg.placed) { delete this.pg.at; this.repaintOverlay(); } });
    document.addEventListener("visibilitychange", () => { if (document.hidden) this.setHover(undefined); else this.resendHover(); });
    document.addEventListener("pointerleave", () => this.setHover(undefined));
    document.addEventListener("mouseout", (e) => { if (e.relatedTarget === null) this.setHover(undefined); });
    window.addEventListener("blur", () => { this.setHover(undefined); if (this.cg && !this.quick) this.cancelConnect(); });
    window.addEventListener("resize", () => this.closeQuick());
    svg.addEventListener("lostpointercapture", () => { if (this.cg?.down && !this.quick) this.cancelConnect(); });
    window.addEventListener("focus", () => this.resendHover());
    const end = (e: PointerEvent) => {
      const up = this.toInput(e);
      if (this.cg) this.releaseConnect(up);
      else if (this.lasso) this.endLasso(); else if (this.rg) this.endLineGesture(); else this.ia.pointerUp(up);
      // A press that became a drag is not the first click of a double-click.
      const gp = this.lastGroupPress;
      if (gp && Math.hypot(up.sx - gp.sx, up.sy - gp.sy) > 4) this.lastGroupPress = undefined;
      const rp = this.rowPress;
      this.rowPress = undefined;
      const nr = this.nodeRelease;
      this.nodeRelease = undefined;
      if (nr && up.button === 0 && Math.hypot(up.sx - nr.sx, up.sy - nr.sy) <= 4 && this.ia.selection.length === 1 && this.ia.selection[0] === nr.node) this.keepNodesOnly();
      if (rp && up.button === 0 && Math.hypot(up.sx - rp.sx, up.sy - rp.sy) <= 4 && this.ia.selection.length === 1 && this.ia.selection[0] === rp.node) this.selectRow(rp.node, rp.ref, rp.doc);
      if (this.keepLines) { const l = this.keepLines; this.keepLines = undefined; this.applyMixed(l); }
      this.finishDoubleClick(up);
    };
    svg.addEventListener("pointerup", end);
    svg.addEventListener("pointercancel", () => { this.rowPress = undefined; this.nodeRelease = undefined; if (this.lasso) this.cancelLasso(); else if (this.cg) this.cancelConnect(); else if (!this.cancelLineGesture()) this.ia.cancel(); });
    svg.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      if (this.cg || this.quick) { this.cancelConnect(); return; }
      const fpart = this.framePartOf(e.target);
      if (fpart !== undefined) { this.openFrameMenu(fpart, e.clientX, e.clientY); return; }
      const p = this.toInput(e, 2);
      const lab = this.labelAtPoint(p);
      if (lab !== undefined) {
        this.selectEdge(lab);
        this.openLabelMenu(lab, e.clientX, e.clientY);
        return;
      }
      const edge = this.edgeHit(p);
      if (edge !== undefined) {
        this.selectEdge(edge);
        this.openEdgeMenu(edge, e.clientX, e.clientY);
        return;
      }
      const outline = this.outlinePick(p);
      if (outline) { if ("frame" in outline) this.openFrameMenu("frame", e.clientX, e.clientY); else this.openGroupMenu(outline.group, e.clientX, e.clientY); return; }
      const id = hit(this.scene, p);
      if (id === undefined) { if (this.onContextHeader(p)) this.openContextMenu(e.clientX, e.clientY); return; }
      if (!this.ia.selection.includes(id)) this.ia.setSelection([id]);
      // The menu is that of the node (or of the selected nodes), so that is what is shown selected.
      else if (this.selectedRow !== undefined || this.selectedGroup !== undefined) this.keepNodesOnly();
      this.openMenu(id, e.clientX, e.clientY);
    });
    svg.addEventListener("wheel", (e) => {
      e.preventDefault();
      this.closeQuick();
      if (e.ctrlKey || e.metaKey) {
        const r = svg.getBoundingClientRect();
        this.zoomAt(e.clientX - r.left, e.clientY - r.top, wheelFactor(e.deltaY));
      } else {
        this.autoFit = false;
        this.view = { ...this.view, x: this.view.x - e.deltaX, y: this.view.y - e.deltaY };
        this.applyView();
        this.cb.onView(this.getView());
      }
    }, { passive: false });
    // Ctrl+F reaches the find box wherever the focus is in the diagram page, except in a text field.
    document.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === "f" && !(e.target instanceof HTMLInputElement) && !(e.target instanceof HTMLTextAreaElement)) {
        this.openFind();
        e.preventDefault();
      }
    });
    svg.addEventListener("keydown", (e) => {
      // The first key after a pointer gesture: the selected node's quick-connect handles show (D152).
      if (svg.hasAttribute("data-pointer")) { svg.removeAttribute("data-pointer"); this.repaintOverlay(); }
      if (this.modeKey(e) || this.browseEscape(e)) return;
      // An inline input that lost focus after an error is still open: Escape cancels it (and so the ghost and the tool behind it).
      if (e.key === "Escape" && this.lasso) { this.cancelLasso(); e.preventDefault(); return; }
      if (e.key === "Escape" && this.editor) { this.editor.cancel(); e.preventDefault(); return; }
      if (e.key === "Escape" && (this.cg || this.quick)) { this.cancelConnect(); this.sayTool(keySays.lineOff); e.preventDefault(); return; }
      if (e.key === "Escape" && this.cancelLineGesture()) { e.preventDefault(); return; }
      if (e.key === "Escape" && !this.tool && this.lassoEdges.size > 0 && e.target === svg) { this.ia.setSelection([]); this.applyMixed(new Set()); announcer().settle("nothing selected"); e.preventDefault(); return; }
      if (e.key === "Escape" && !this.tool && this.selectedEdge !== undefined) { this.selectedEdge = undefined; this.repaint(); this.tools.setSelection(this.vm, this.ia.selection); this.cb.onSelection([...this.ia.selection]); if (!this.ia.selection.length) announcer().settle("nothing selected"); }
      if (e.key === "Escape" && !this.tool && this.selectedContext) { this.leaveContext(); announcer().settle("nothing selected"); e.preventDefault(); return; }
      if (e.key === "Escape" && this.tool) { const name = this.toolName(this.tool); this.setTool(undefined); this.say(keySays.toolOff(name)); e.preventDefault(); return; }
      if (e.key === "Enter" && !e.ctrlKey && !e.metaKey && !e.altKey && (this.toolEnter(e) || this.browseEnter(e) || this.drillKey(e))) return;
      if (this.canvasKey(e)) return;
      if (e.key === "Escape" && this.ia.selection.length > 0 && !this.ia.busy) announcer().settle("nothing selected");
      if (this.markKey(e)) { e.preventDefault(); return; }
      if (e.altKey && e.key === "Delete" && !this.editor && !(e.target instanceof HTMLInputElement) && !(e.target instanceof HTMLTextAreaElement)) {
        const ids = this.selectedEdge !== undefined ? [this.selectedEdge] : [...this.ia.selection];
        if (ids.length) this.cb.onModel({ kind: "deleteFromModel", ids, impact: true });
        e.preventDefault();
        return;
      }
      // Lines selected with the nodes, or several lines: what is said to be selected is what goes.
      if (this.lassoEdges.size > 0 && e.key === "Delete" && e.target === svg && !this.editor && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const ids = [...this.ia.selection, ...this.lassoEdges];
        this.ia.flushNudge();
        this.ia.setSelection([], false);
        this.applyMixed(new Set());
        this.cb.onEdit({ kind: "remove", ids });
        e.preventDefault();
        return;
      }
      if (this.selectedEdge !== undefined && (e.key === "Delete" || e.key === "Backspace")) {
        const id = this.selectedEdge;
        this.selectedEdge = undefined;
        this.cb.onEdit({ kind: "remove", ids: [id] });
        e.preventDefault();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !this.editor && !(e.target instanceof HTMLInputElement) && !(e.target instanceof HTMLTextAreaElement)) {
        const k = e.key.toLowerCase();
        if (k === "c" && this.ia.selection.length) { this.cb.onNodeCommand("copy", undefined, [...this.ia.selection]); e.preventDefault(); return; }
        if (k === "v") { this.cb.onNodeCommand("paste", undefined, []); e.preventDefault(); return; }
        if (k === "g") { this.cb.onNodeCommand(e.shiftKey ? "ungroup" : "groupLayout", undefined, [...this.ia.selection]); e.preventDefault(); e.stopPropagation(); return; }
        if (k === "d" && this.ia.selection.length) { this.cb.onModel({ kind: "duplicate", ids: [...this.ia.selection] }); e.preventDefault(); return; }
      }
      // With nothing selected the arrow keys pan the view; with a selection they nudge it (below). Not while a text field has focus.
      const pan = this.ia.selection.length === 0 && this.editor === undefined ? arrowPan(e.key, e.shiftKey) : undefined;
      if (pan && !e.ctrlKey && !e.metaKey && !e.altKey && !(e.target instanceof HTMLInputElement) && !(e.target instanceof HTMLTextAreaElement)) {
        this.autoFit = false;
        this.view = { ...this.view, x: this.view.x + pan.dx, y: this.view.y + pan.dy };
        this.applyView();
        this.cb.onView(this.getView());
        e.preventDefault();
        return;
      }
      if (e.key === "F2" && this.selectedFrame !== undefined && !this.editor) { this.openFrameEditor(this.selectedFrame); e.preventDefault(); return; }
      if (this.selectedFrame !== undefined && !this.frameEditor && (e.key === "Delete" || e.key === "Backspace")) { this.removeFramePart(this.selectedFrame); e.preventDefault(); return; }
      if (e.key === "F2" && this.ia.selection.length === 1) { this.openEditor(this.ia.selection[0]!); e.preventDefault(); return; }
      // Alt+Arrow creates the default successor on that side, Alt+Shift+Arrow opens the picker there (D152). A side the node has no handle on does nothing.
      const hk = handleKey({ key: e.key, alt: e.altKey, shift: e.shiftKey, ctrl: e.ctrlKey, meta: e.metaKey });
      if (hk && !this.editor && !this.tool && this.handleHost() !== undefined && !(e.target instanceof HTMLInputElement) && !(e.target instanceof HTMLTextAreaElement)) {
        const sel = this.ia.selection[0]!;
        // Only a key that acts is consumed; on a node without a handle there the workbench keeps it (Alt+Left and Alt+Right navigate).
        if (this.vm && handleKeyActs(this.vm, this.vm.nodes.find((x) => x.id === sel), this.scene.get(sel)?.abs, hk.side)) {
          this.createFromHandle(sel, hk.side, hk.action === "picker");
          e.preventDefault();
          return;
        }
      }
      if (e.altKey && e.key.startsWith("Arrow")) return; // not a nudge as well: VS Code navigates with it
      if (this.selectedContext && (e.key === "ContextMenu" || (e.key === "F10" && e.shiftKey))) {
        const c = this.toClient(this.pointOn(this.vm!.context!.id));
        this.openContextMenu(c.clientX, c.clientY);
        e.preventDefault();
        return;
      }
      if (e.key === " ") { this.space = true; e.preventDefault(); return; }
      if (this.ia.keyDown({ key: e.key, shift: e.shiftKey, mod: e.ctrlKey || e.metaKey })) { e.preventDefault(); this.repaintOverlay(); }
    });
    // VS Code runs its own keybindings for each key that reaches the window, also after `preventDefault` (Alt+Left would navigate back, Alt+Delete
    // would delete twice), so a key that acted stops here. Escape goes on: a tutor callout listens for it on the window.
    svg.addEventListener("keydown", (e) => { if (e.defaultPrevented && e.key !== "Escape") e.stopPropagation(); });
    svg.addEventListener("keyup", (e) => { if (e.key === " ") this.space = false; });
    svg.addEventListener("blur", (e) => {
      this.space = false;
      this.ia.flushNudge();
      // The keys of a mode work only here, so it ends when the focus goes elsewhere (another tab too); a menu of the current item is part of moving without selecting.
      if (this.mode) this.endMode(keySays.left(MODE_NAMES[this.mode.kind]));
      if (this.browse && e.relatedTarget instanceof Element && !e.relatedTarget.closest(".ctx-menu")) this.endBrowse();
    });
    svg.addEventListener("dragover", (e) => {
      if (e.dataTransfer && [...e.dataTransfer.types].some((t) => t === ELEMENT_MIME || t === TREE_MIME || t === "text/plain")) {
        e.preventDefault();
        e.dataTransfer.dropEffect = "copy";
      }
    });
    svg.addEventListener("drop", (e) => {
      const dt = e.dataTransfer;
      if (!dt) return;
      const raw = dt.getData(ELEMENT_MIME) || dt.getData("text/plain");
      // The data the extension puts on a drag from its tree is empty here (VS Code gives it to its own drop targets only): the rows say what was dragged.
      const rows = raw ? [] : treeHandlesOf(dt.getData(TREE_MIME));
      if (!raw && !rows.length) return;
      e.preventDefault();
      const p = this.toInput(e);
      if (rows.length) return this.cb.onDropRows(rows, { x: p.x, y: p.y });
      this.handleDrop(raw, { x: p.x, y: p.y });
    });
  }

  /** The payload of a drop: a JSON array of dragged elements, or a single qualified name as text. */
  private handleDrop(raw: string, at?: { x: number; y: number }): void {
    let names: Dragged[] = [];
    try {
      names = draggedOf(JSON.parse(raw));
    } catch {
      names = raw.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
    }
    if (names.length) this.cb.onDrop(names, at);
  }

  // ---- keyboard: moving without selecting, placing and connecting by Enter, modes (D193, D194) ----------------

  private say(text: string, force = true): void { announcer().say(text, force); }

  private showHint(text: string): void { this.hint.textContent = text; this.hint.hidden = false; }

  private toolName(t: Tool): string {
    const s = t.kind === "add" ? t.item.label : t.relation ?? "connection";
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  /** Which tool is active, what its keys do and how to leave it; shown on the canvas as well, unless the mouse chose it. */
  private sayTool(lead = ""): void {
    const t = this.tool;
    if (!t) { if (lead) this.say(lead); return; }
    const text = t.kind === "add" ? keySays.addTool(this.toolName(t)) : keySays.connectTool(this.toolName(t));
    if (!this.svg.hasAttribute("data-pointer")) this.showHint(text);
    this.say(lead ? `${lead} ${text}` : text);
  }

  private itemName(id: string): string {
    const n = this.vm?.nodes.find((x) => x.id === id);
    if (n) return nodeName(n);
    const e = this.vm?.edges.find((x) => x.id === id);
    return e && this.vm ? edgeName(e, this.vm.nodes) : id;
  }

  /** A point that is on the node itself, not on something nested in it (a header point, else the centre). */
  private pointOnNode(id: string): Pt {
    const b = this.scene.get(id)?.abs ?? { x: 0, y: 0, w: 0, h: 0 };
    const tries = [{ x: b.x + b.w / 2, y: b.y + 4 }, { x: b.x + 4, y: b.y + 4 }, { x: b.x + b.w / 2, y: b.y + b.h / 2 }];
    return tries.find((q) => hit(this.scene, q) === id) ?? tries[2]!;
  }

  /** The menu of an item by key: a node, or a line at the middle of its route. */
  private openItemMenu(id: string): void {
    if (this.vm?.nodes.some((n) => n.id === id)) { this.openMenu(id); return; }
    const pts = this.drawn.routes.get(id);
    const m = pts?.[Math.floor((pts.length - 1) / 2)];
    const r = this.svg.getBoundingClientRect();
    this.openEdgeMenu(id, m ? r.left + this.view.x + m.x * this.view.k : r.left + 20, m ? r.top + this.view.y + m.y * this.view.k : r.top + 20);
  }

  /** "Add to Selection" or "Remove from Selection" for the item a menu is on. */
  private selectionItems(id: string): { label: string; action: "addToSelection" | "removeFromSelection" }[] {
    const sel = this.selectedSet();
    if (sel.has(id)) return sel.size > 1 ? [{ label: "Remove from Selection", action: "removeFromSelection" }] : [];
    return sel.size > 0 || this.browse ? [{ label: "Add to Selection", action: "addToSelection" }] : [];
  }

  /** Shift+Space: with nothing selected select the first item; with a selection start moving without selecting; then add or remove the current item. */
  private shiftSpace(): void {
    if (!this.browse) {
      const sel = this.selectedSet();
      const order = this.itemOrder();
      const first = order.find((id) => sel.has(id));
      if (first === undefined) { if (order[0] !== undefined) this.goToItem(order[0]); return; }
      this.browse = { cur: this.currentItem() ?? first };
      this.showHint(modeHint("browse"));
      this.say(`${modeHint("browse")} ${this.vm ? itemAnnouncement(this.vm, order, this.browse.cur) : ""}`);
      this.repaintOverlay();
      return;
    }
    this.toggleSelect(this.browse.cur);
  }

  /** Add (`want` true), remove (false) or flip the item in the selection of nodes and lines. */
  private toggleSelect(id: string, want?: boolean): void {
    const vm = this.vm;
    if (!vm) return;
    const isLine = vm.edges.some((e) => e.id === id) && !vm.nodes.some((n) => n.id === id);
    const lines = new Set([...this.lassoEdges, ...(this.selectedEdge !== undefined ? [this.selectedEdge] : [])]);
    const nodes = this.ia.selection;
    const r = toggled(isLine ? [...lines] : nodes, id);
    if (want !== undefined && r.added !== want) return;
    const nextNodes = isLine ? nodes : r.list;
    const nextLines = new Set(isLine ? r.list : lines);
    this.hostSelecting = true;
    try {
      this.ia.setSelection(nextNodes);
      this.applyMixed(nextLines);
      // One line alone is the selected line, as a click makes it.
      if (nextNodes.length === 0 && nextLines.size === 1) this.selectEdge([...nextLines][0]!);
    } finally { this.hostSelecting = false; }
    this.say(toggleAnnouncement(this.itemName(id), r.added, this.selectedSet().size));
    this.repaintOverlay();
  }

  private endBrowse(): void {
    if (!this.browse) return;
    this.browse = undefined;
    if (!this.mode) this.hint.hidden = true;
    this.repaintOverlay();
  }

  /** The first Escape ends moving without selecting and keeps the selection. */
  private browseEscape(e: KeyboardEvent): boolean {
    if (!this.browse || e.key !== "Escape" || e.target !== this.svg || document.querySelector(".ctx-menu")) return false;
    this.endBrowse();
    this.say(keySays.browseEnded);
    e.preventDefault();
    e.stopPropagation();
    return true;
  }

  /** Enter opens the selected item, which is not the one the ring is on: it waits until moving without selecting has ended. */
  private browseEnter(e: KeyboardEvent): boolean {
    if (!this.browse || e.shiftKey || e.target !== this.svg) return false;
    this.say(keySays.browseEnter);
    e.preventDefault();
    e.stopPropagation();
    return true;
  }

  /** The focus ring of the current item while moving without selecting, and of the choice in a mode. Drawn in the overlay, so it is not in exports. */
  private ringSvg(): string {
    const k = this.view.k;
    // Solid and further out, so that it is not taken for the dashed box of a selected node or a possible container, also without colour.
    const gap = 6 / k;
    const attrs = `class="cur-ring" fill="none" stroke-width="${3 / k}" stroke-linejoin="round" pointer-events="none"`;
    const node = (id: string) => { const b = this.scene.get(id)?.abs; return b ? `<rect ${attrs} data-ring="${esc(id)}" x="${b.x - gap}" y="${b.y - gap}" width="${b.w + 2 * gap}" height="${b.h + 2 * gap}" rx="${8 / k}"/>` : ""; };
    const line = (pts: readonly Pt[] | undefined, id: string) => pts && pts.length > 1 ? `<polyline ${attrs} data-ring="${esc(id)}" points="${pts.map((q) => `${q.x},${q.y}`).join(" ")}"/>` : "";
    const m = this.mode;
    if (m) {
      if (m.kind === "bend") { const g = this.rg; return g?.kind === "seg" ? line(movedSegment(g.base, g.i, m.dx, m.dy, g.out), m.id).replace(`stroke-width="${3 / k}"`, `stroke-width="${7 / k}"`) : ""; } // as wide as the band of the selected line
      const c = m.list[m.i];
      return c === undefined ? "" : node(c !== "" ? c : this.scene.get(m.id)?.parent ?? "");
    }
    const cur = this.browse?.cur;
    if (cur === undefined) return "";
    return this.vm?.nodes.some((n) => n.id === cur) ? node(cur) : line(this.drawn.routes.get(cur), cur);
  }

  /** While a connection tool waits for its target, Tab shows the line to the chosen element and says whether it may end there. */
  private connectLook(id: string): void {
    const g = this.cg;
    if (!g || !g.sticky || !this.tool || !this.vm?.nodes.some((n) => n.id === id)) return;
    this.moveConnect(this.pointOnNode(id), true, id);
    if (g.invalid) this.say(g.invalid);
  }

  /** Enter with a tool active (D193): a palette tool places its element, the connection tool chooses the source and then the target. Same paths as a click. */
  private toolEnter(e: KeyboardEvent): boolean {
    const tool = this.tool;
    if (!tool || e.shiftKey || e.target !== this.svg || this.editor || this.frameEditor || this.quick || this.lasso || this.rg || document.querySelector(".ctx-menu")) return false;
    e.preventDefault();
    e.stopPropagation();
    if (e.repeat) return true;
    const sel = this.singleNode();
    if (tool.kind === "add") {
      if (this.pg?.placed) return true;
      if (sel !== undefined && this.scene.get(sel)?.owner !== undefined) { this.tools.notice(keySays.portHolds); return true; }
      const f = this.freeRect(), v = this.view;
      const seen = { x: (f.left - v.x) / v.k, y: (f.top - v.y) / v.k, w: (f.right - f.left) / v.k, h: (f.bottom - f.top) / v.k };
      const it = sel !== undefined ? this.scene.get(sel) : undefined;
      // On the diagram itself nothing is placed in the empty space above and left of the drawing.
      const x0 = Math.max(0, seen.x), y0 = Math.max(0, seen.y);
      const area = it ? { x: it.abs.x + PAD, y: it.abs.y + it.headerH + PAD, w: it.abs.w - 2 * PAD, h: it.abs.h - it.headerH - 2 * PAD } : { x: x0, y: y0, w: seen.x + seen.w - x0, h: seen.y + seen.h - y0 };
      const occupied = (it ? this.scene.children(it.id) : this.scene.items.filter((i) => i.owner === undefined)).map((i) => i.abs);
      const size = defaultNodeSize(tool.item.kind), at = placeSpot(occupied, area, seen, size);
      const { dx, dy } = panToReveal({ left: at.x * v.k + v.x, top: at.y * v.k + v.y, right: (at.x + size.w) * v.k + v.x, bottom: (at.y + size.h) * v.k + v.y }, f, GRID * v.k);
      if (dx || dy) { this.autoFit = false; this.setView({ k: v.k, x: v.x + dx, y: v.y + dy }); this.cb.onView(this.getView()); }
      this.toolClick({ x: at.x, y: at.y, sx: 0, sy: 0, button: 0, shift: false, mod: false, space: false }, sel ?? null);
      if (this.pg?.placed) {
        const text = keySays.naming(tool.item.label.toLowerCase(), sel !== undefined ? this.itemName(sel) : undefined);
        this.showHint(text);
        this.say(text);
      }
      return true;
    }
    if (this.cg) {
      if (sel === undefined || sel === this.cg.source) { this.say(keySays.chooseAnother); return true; }
      this.moveConnect(this.pointOnNode(sel), true, sel);
      // A target that is refused leaves the line waiting for another one, as the hint says.
      if (this.cg.invalid !== undefined) { this.tools.notice(this.cg.invalid); return true; }
      this.finishConnect(this.pointOnNode(sel), sel);
      return true;
    }
    if (sel === undefined) { this.say(keySays.chooseSource); return true; }
    this.toolClick(this.pointOnNode(sel) as PointerInput, sel);
    if (this.cg) {
      this.showHint(keySays.connectHint);
      this.say(keySays.connecting(this.itemName(sel)));
    }
    return true;
  }

  /** The containers Nest Into offers, as a drag marks them; undefined when there is nowhere to go, and in a Sequence View, whose lifelines are columns. */
  private nestChoices(id: string): DropFeedback | undefined {
    if (this.vm?.kind === "sequence") return undefined;
    const fb = dropFeedbackAt(this.scene, id, { x: -1e9, y: -1e9 });
    return fb && (fb.valid.length || this.scene.get(id)?.parent !== undefined) ? fb : undefined;
  }

  private startMode(kind: KeyMode["kind"], id: string): void {
    this.endMode();
    this.endBrowse();
    this.ia.flushNudge();
    this.altDown = false;
    const vm = this.vm, it = this.scene.get(id);
    if (!vm) return;
    const m: KeyMode = { kind, id, list: [], i: -1, dx: 0, dy: 0 };
    const order = this.itemOrder();
    const refuse = () => this.tools.notice(keySays.notAvailable(MODE_NAMES[kind]));
    if (kind === "reconnectSource" || kind === "reconnectTarget") {
      const e = vm.edges.find((x) => x.id === id), pts = this.drawn.routes.get(id);
      if (!e || !pts || !this.reconnectable(id)) return refuse();
      const end = kind === "reconnectSource" ? "source" : "target";
      const here = end === "source" ? e.source : e.target, other = end === "source" ? e.target : e.source;
      m.list = order.filter((x) => vm.nodes.some((n) => n.id === x) && x !== here && (x !== other || e.style === "transition"));
      const at = end === "source" ? pts[0]! : pts[pts.length - 1]!;
      this.cg = { kind: "reconnect", source: other, relation: lineRelation(e.style), edge: id, end, at, start: at, down: false, moved: true, sticky: false };
    } else if (kind === "nestInto") {
      const fb = this.nestChoices(id);
      if (!it || !fb) return refuse();
      const all = new Set([...fb.valid, ...fb.invalid]);
      m.list = [...order.filter((x) => all.has(x)), ...(it.parent !== undefined ? [""] : [])];
      this.dropFb = { valid: fb.valid, invalid: fb.invalid };
    } else if (kind === "resize") {
      if (!it || it.owner !== undefined) return refuse();
    } else if (kind === "bend") {
      const r = this.routeOf(id);
      if (!r || r.pts.length < 2) return refuse();
      m.list = r.pts.slice(1).map((_, i) => String(i));
      m.i = Math.floor((r.pts.length - 2) / 2);
    } else {
      const l = this.labelOf(id);
      if (!l) return refuse();
      this.rg = { kind: kind === "resizeLabel" ? "lresize" : "lmove", id, start: { x: 0, y: 0 }, box: l.box, pts: l.pts, sized: l.layout?.w !== undefined, ...(l.layout ? { cur: l.layout } : {}), moved: false };
    }
    this.mode = m;
    this.showHint(modeHint(kind));
    if (kind === "bend") this.bendSegment(m, m.i, modeHint(kind));
    else this.say(modeHint(kind));
    this.repaintOverlay();
  }

  /** Leave the mode without a change; `why` is said when given. `keepLine` leaves the route or label gesture for the caller to end. */
  private endMode(why?: string, keepLine = false): void {
    const m = this.mode;
    if (!m) return;
    this.mode = undefined;
    this.hint.hidden = true;
    if (!keepLine) this.cancelLineGesture();
    if (m.kind === "reconnectSource" || m.kind === "reconnectTarget") this.cancelConnect();
    this.dropFb = undefined;
    this.dropTarget = undefined;
    this.dropFrom = undefined;
    if (m.kind === "resize") { this.preview = undefined; this.repaint(); }
    this.repaintOverlay();
    if (why !== undefined) this.say(why);
  }

  /** Keys inside a mode belong to it: Tab, arrows, Enter and Escape act; other keys without Ctrl, Cmd or Alt do nothing. */
  private modeKey(e: KeyboardEvent): boolean {
    const m = this.mode;
    if (!m || e.target !== this.svg || document.querySelector(".ctx-menu")) return false;
    if (e.ctrlKey || e.metaKey || e.altKey) {
      // A chord that acts on the selection or the model ends the mode first; others (zoom of the window, the command palette) leave it alone.
      if (e.altKey ? e.key === "Delete" || e.key.startsWith("Arrow") : /^[avd]$/i.test(e.key)) this.endMode(keySays.left(MODE_NAMES[m.kind]));
      return false;
    }
    const step = arrowStep(e.key, e.shiftKey, GRID);
    const picks = m.kind === "reconnectSource" || m.kind === "reconnectTarget" || m.kind === "nestInto" || m.kind === "bend";
    e.preventDefault();
    e.stopPropagation();
    if (e.key === "Escape") this.endMode(keySays.left(MODE_NAMES[m.kind]));
    else if (e.repeat && e.key === "Enter") return true;
    else if (e.key === "Enter") this.applyMode(m);
    else if (e.key === "Tab" && picks) this.pickMode(m, e.shiftKey ? -1 : 1);
    else if (step && !picks) this.arrowMode(m, step);
    else if (step && m.kind === "bend") this.arrowMode(m, step);
    return true;
  }

  private pickMode(m: KeyMode, dir: 1 | -1): void {
    m.i = pickStep(m.list.length, m.i, dir);
    if (m.i < 0) { this.say(keySays.nothingToChoose); return; }
    if (m.kind === "bend") { this.bendSegment(m, m.i); return; }
    const c = m.list[m.i]!;
    if (c !== "") this.revealIds([c]);
    if (m.kind === "nestInto") {
      const problem = this.nestProblem(m, c);
      this.dropTarget = problem === undefined ? (c === "" ? {} : { id: c }) : undefined;
      this.dropFrom = m.id;
      this.repaintOverlay();
      this.say(c === "" ? keySays.outOf(this.itemName(this.scene.get(m.id)!.parent!)) : keySays.container(this.itemName(c), problem));
      return;
    }
    this.moveConnect(this.pointOnNode(c), true, c);
    const g = this.cg;
    this.repaintOverlay();
    this.say(keySays.reconnectTo(this.itemName(c), g?.invalid));
  }

  /** Why the chosen container cannot take the node, or undefined: the same rule as a drop (the lists of `dropFeedbackAt`). */
  private nestProblem(m: KeyMode, c: string): string | undefined {
    if (c === "") return undefined;
    const fb = dropFeedbackAt(this.scene, m.id, { x: -1e9, y: -1e9 });
    return fb?.invalid.includes(c) ? keySays.cannotContain(this.itemName(c), this.itemName(m.id)) : undefined;
  }

  private bendSegment(m: KeyMode, i: number, lead = ""): void {
    const r = this.routeOf(m.id);
    if (!r) return;
    this.cancelLineGesture();
    m.i = i;
    m.dx = m.dy = 0;
    m.horizontal = isHorizontal(r.pts[i]!, r.pts[i + 1]!);
    this.rg = { kind: "seg", id: m.id, i, start: { x: 0, y: 0 }, base: r.pts, src: r.src, tgt: r.tgt, moved: false };
    this.repaintOverlay();
    this.say(keySays.segment(i, r.pts.length - 1, m.horizontal, lead));
  }

  private arrowMode(m: KeyMode, step: Pt): void {
    const at = (x: number, y: number) => ({ x, y, sx: 0, sy: 0, button: 0, shift: false, mod: false, space: false });
    if (m.kind === "resize") {
      const it = this.scene.get(m.id);
      if (!it) return;
      if (step.y && this.vm?.nodes.find((n) => n.id === m.id)?.shape === "lifeline") { this.say(keySays.columnHeight); return; }
      const planOf = (dx: number, dy: number) => planResize(this.scene, m.id, "se", dx, dy, this.ia.snapping);
      const sizeOf = (p: ReturnType<typeof planOf>) => { const b = p.get(m.id); return { w: b?.w ?? it.rel.w, h: b?.h ?? it.rel.h }; };
      const was = sizeOf(planOf(m.dx, m.dy)), plan = planOf(m.dx + step.x, m.dy + step.y), now = sizeOf(plan);
      // At a limit (the content, the container) the key is not counted, so the first press back acts.
      if (was.w === now.w && was.h === now.h) { this.say(keySays.limit(keySays.size(now.w, now.h))); return; }
      m.dx += step.x;
      m.dy += step.y;
      this.preview = plan.size ? applyPlan(this.scene, plan) : undefined;
      this.repaint();
      this.say(keySays.size(now.w, now.h));
      return;
    }
    if (m.kind === "resizeLabel" && this.rg?.kind === "lresize") {
      const b = this.rg.box, was = resizeBox(b, m.dx, m.dy), now = resizeBox(b, m.dx + step.x, m.dy + step.y);
      if (was.w === now.w && was.h === now.h) { this.say(keySays.limit(keySays.size(now.w, now.h))); return; }
      m.dx += step.x;
      m.dy += step.y;
      this.moveLineGesture(at(m.dx, m.dy));
      this.say(keySays.size(now.w, now.h));
      return;
    }
    if (m.kind === "bend") {
      const d = acrossStep(m.horizontal === true, step);
      if (d === undefined) { this.say(keySays.segmentAxis(m.horizontal === true)); return; }
      if (m.horizontal) m.dy += d; else m.dx += d;
    } else { m.dx += step.x; m.dy += step.y; }
    this.moveLineGesture(at(m.dx, m.dy));
    const g = this.rg;
    if (g && g.moved && !g.out) this.say(m.kind === "bend" ? keySays.segmentStuck : keySays.noChange);
    else if (m.kind === "bend" && g?.kind === "seg") {
      // What is drawn: an end near a snap point stays on it, as in a drag.
      const p = g.base[g.i]!, q = movedSegment(g.base, g.i, m.dx, m.dy, g.out)[0] ?? p;
      const off = Math.round(m.horizontal ? q.y - p.y : q.x - p.x);
      this.say(Math.abs(off) < DRAG_THRESHOLD && (m.dx || m.dy) ? keySays.segmentHeld : keySays.moved("bend", m.horizontal ? describeOffset(0, off) : describeOffset(off, 0)));
    } else this.say(keySays.moved("moveLabel", describeOffset(m.dx, m.dy)));
  }

  private applyMode(m: KeyMode): void {
    const refuse = (t: string) => this.tools.notice(t);
    switch (m.kind) {
      case "reconnectSource": case "reconnectTarget": {
        const g = this.cg;
        if (!g || m.i < 0) return refuse(keySays.chooseElement);
        if (g.target === undefined) return refuse(g.invalid ?? keySays.badEnd);
        const [end, nodeId] = [g.end!, g.target];
        this.endMode();
        this.cb.onModel({ kind: "reconnect", id: m.id, end, nodeId });
        return;
      }
      case "nestInto": {
        if (m.i < 0) return refuse(keySays.chooseContainer);
        const t = m.list[m.i]!;
        const problem = this.nestProblem(m, t);
        if (problem) return refuse(problem);
        this.endMode();
        this.cb.onModel({ kind: "nest", id: m.id, ...(t !== "" ? { targetId: t } : {}) });
        return;
      }
      case "resize": {
        const { dx, dy } = m;
        if (!dx && !dy) return void this.endMode(keySays.left("Resize"));
        this.endMode();
        this.ia.arrange((s) => planResize(s, m.id, "se", dx, dy, this.ia.snapping), "Resize");
        return;
      }
      default: {
        const g = this.rg;
        if (!g || !g.moved || (!m.dx && !m.dy)) return void this.endMode(keySays.left(MODE_NAMES[m.kind]));
        if (!g.out) return refuse(m.kind === "bend" ? keySays.segmentRefused : keySays.labelRefused);
        this.mode = undefined;
        this.hint.hidden = true;
        this.endLineGesture();
        this.repaintOverlay();
      }
    }
  }

  // ---- context menu ----------------------------------------------------------------------

  /** The entry, do and exit action items of a state node's menu, and Add Transition (D115). */
  private stateMenuItems(n: VmNode): { label: string; action: MenuAction }[] {
    const out: { label: string; action: MenuAction }[] = [];
    for (const k of ["entry", "do", "exit"] as const) {
      const name = `${k[0]!.toUpperCase()}${k.slice(1)}`;
      if ((n.stateActions ?? []).includes(k)) out.push({ label: `Edit ${name} Action\u2026`, action: `stateAction:set:${k}` }, { label: `Remove ${name} Action`, action: `stateAction:remove:${k}` });
      else out.push({ label: `Add ${name} Action\u2026`, action: `stateAction:add:${k}` });
    }
    out.push({ label: "Add Transition\u2026", action: "addTransition" });
    return out;
  }

  /** The layout group items of a node menu (add-layout-groups D217): Group for Layout needs two nodes, the others need a group. */
  private groupItems(id: string, sel: readonly string[]): { label: string; action: MenuAction; key?: string }[] {
    const vm = this.vm;
    if (!vm || vm.kind === "sequence" || vm.swimlanes) return [];
    const ids = sel.includes(id) ? sel : [id];
    const groups = vm.groups ?? [];
    const ctrl = /Mac/.test(navigator.platform) ? "Cmd" : "Ctrl";
    const inGroup = ids.some((i) => groups.some((g) => g.members.includes(i)));
    return [
      ...(ids.length > 1 ? [{ label: "Group for Layout", action: "groupLayout" as const, key: `${ctrl}+G` }] : []),
      ...(groups.length ? [{ label: "Add to Group\u2026", action: "addToGroup" as const }] : []),
      ...(inGroup ? [{ label: "Remove from Group", action: "removeFromGroup" as const }, { label: "Ungroup", action: "ungroup" as const, key: `${ctrl}+Shift+G` }, { label: "Rename Group\u2026", action: "renameGroup" as const }, { label: "Set Group Layout\u2026", action: "setGroupLayout" as const }] : []),
    ];
  }

  private openMenu(id: string, cx?: number, cy?: number): void {
    const n = this.vm?.nodes.find((x) => x.id === id);
    if (!n) return;
    const abs = absoluteBoxes(this.vm!, this.rel).get(id);
    const r = this.svg.getBoundingClientRect();
    const x = cx ?? (abs ? r.left + this.view.x + (abs.x + abs.w / 2) * this.view.k : r.left + 20);
    const y = cy ?? (abs ? r.top + this.view.y + (abs.y + abs.h / 2) * this.view.k : r.top + 20);
    const editable = n.resolved && n.props !== undefined && n.props.locked === undefined;
    const sel = this.ia.selection;
    const several = sel.length > 1 && sel.includes(id);
    const items: MenuItem<MenuAction>[] = [
      ...drillItems(this.canGoUp, n.resolved, !(this.openable?.node === id && !this.openable.can)),
      ...(editable ? [{ label: "Rename", action: "rename" as const }] : []),
      ...(editable && DOC_SHAPES.has(n.shape) ? [{ label: n.props?.documentation ? "Edit Description" : "Add Description", action: "description" as const }] : []),
      ...this.selectionItems(id),
      ...(n.resolved ? [{ label: "Go to Definition", action: "goto" as const }] : []),
      ...(n.resolved && this.scene.get(id)?.owner === undefined ? [{ label: "Resize", action: "mode:resize" as const }] : []),
      ...(editable && this.nestChoices(id) ? [{ label: "Nest Into\u2026", action: "mode:nestInto" as const }] : []),
      ...(n.resolved && FREE_DIAGRAMS.has(this.vm!.kind) ? [{ label: "Show/Hide Parts and Ports\u2026", action: "showHideMembers" as const }, { label: "Display Related Elements\u2026", action: "displayRelated" as const }] : []),
      ...(n.resolved ? (n.compartmentTitles ?? []) : []).map((t) => ({ label: compartmentLabel(t, !(n.hiddenCompartments ?? []).includes(t)), action: `compartment:${t}` as const, checked: !(n.hiddenCompartments ?? []).includes(t) })),
      ...(relatePair(sel, id, (x) => this.vm?.nodes.find((v) => v.id === x)?.resolved === true) ? [{ label: "Create Relationship\u2026", action: "relate" as const }] : []),
      ...this.groupItems(id, sel),
      ...(several ? ALIGN_ITEMS.filter((a) => sel.length >= 3 || !a.action.startsWith("distribute")) : []),
      ...(n.resolved ? [{ label: "Copy", action: "copy" as const }] : []),
      ...(editable ? [{ label: "Duplicate", action: "duplicate" as const }] : []),
      ...(n.resolved && editable ? [{ label: "Redefine Inherited Feature\u2026", action: "redefine" as const }] : []),
      ...(editable && n.shape === "action" ? [{ label: "Add Item\u2026", action: "addItem" as const }] : []),
      ...(editable && n.props?.isUsage && /(^|\s)(port|item|attribute)$/.test(n.props.kind) ? [{ label: "Set Direction\u2026", action: "setDirection" as const }] : []),
      ...(editable && n.shape === "state" ? this.stateMenuItems(n) : []),
      ...(n.resolved ? [{ label: "Style\u2026", action: "nodeStyle" as const }] : []),
      ...(n.resolved ? [
      { label: n.faded ? "Unfade" : "Fade", action: n.faded ? "unfade" as const : "fade" as const },
      { label: "Hide", action: "hide" as const },
      { label: n.pinned ? "Unpin" : "Pin", action: n.pinned ? "unpin" as const : "pin" as const },
      ...((n.compartmentTitles?.length ?? 0) > 0 ? [{ label: "Hide All Content", action: "hideContent" as const }, { label: "Show Valued Content", action: "showValuedContent" as const }, { label: "Reset Content", action: "resetContent" as const }] : []),
      ...(several ? [{ label: "Display Paths", action: "displayPaths" as const }] : []),
      { label: "Select Same Kind", action: "selectSameKind" as const },
      { label: "Select Same Owner", action: "selectSameOwner" as const },
      ] : []),
      { label: "Remove from Diagram", action: "remove" as const },
      ...(n.resolved ? [{ label: "Delete from Model…", action: "deleteModel" as const }] : []),
      ...(n.shape === "unresolved" ? [{ label: "Re-link…", action: "relink" as const }] : []),
    ];
    showMenu(document.body, x, y, items, (a) => this.invoke(a, id), () => this.svg.focus({ preventScroll: true }));
    this.menuFor = id;
  }

  private openEdgeMenu(id: string, cx: number, cy: number): void {
    this.menuFor = undefined;
    const e = this.vm?.edges.find((x) => x.id === id);
    if (!e) return;
    const modelEditable = e.resolved && !e.derived && !e.implied && e.locked === undefined;
    const placed = !e.fixed && (!!e.points?.length || !!e.labelLayout || !!e.snap);
    const label = this.labelOf(id);
    const items: MenuItem<MenuAction>[] = [
      ...this.selectionItems(id),
      ...(this.reconnectable(id) ? [{ label: "Reconnect Source", action: "mode:reconnectSource" as const }, { label: "Reconnect Target", action: "mode:reconnectTarget" as const }] : []),
      ...(this.routeOf(id) ? [{ label: "Bend", action: "mode:bend" as const }, { label: "Add Bend", action: "addBend" as const }] : []),
      ...(label ? [{ label: "Move Label", action: "mode:moveLabel" as const }, { label: "Resize Label", action: "mode:resizeLabel" as const }, ...(label.layout ? [{ label: "Reset Label Position and Size", action: "labelReset" as const }] : []), { label: "Wrap Text", action: "labelWrap" as const, checked: label.layout?.wrap !== false }] : []),
      ...(placed ? [{ label: "Reset Route", action: "resetPosition" as const }] : []),
      ...(e.derived ? [] : [{ label: "Remove from Diagram", action: "remove" as const }]),
      ...(modelEditable ? [{ label: "Delete from Model\u2026", action: "deleteModel" as const }] : []),
    ];
    if (items.length) showMenu(document.body, cx, cy, items, (a) => this.invoke(a, id), () => this.svg.focus({ preventScroll: true }));
  }

  /** Align or distribute the selected nodes (D48): one layout edit; distribute needs three nodes. */
  align(cmd: AlignCommand): void {
    const mode = ALIGN_BY_COMMAND[cmd];
    if (mode.size) { this.ia.arrange((scene, ids) => planSameSize(scene, ids, mode.size!), "Resize"); return; }
    this.ia.arrange((scene, ids) => (mode.arrange ? planArrange(scene, ids, mode.arrange) : mode.align ? planAlign(scene, ids, mode.align) : planDistribute(scene, ids, mode.distribute!)));
  }

  /** The action a menu item performs (also what the test gesture "menu" calls). */
  invoke(action: MenuAction, id: string): void {
    if (action === "addToSelection" || action === "removeFromSelection") { this.toggleSelect(id, action === "addToSelection"); return; }
    if (action.startsWith("mode:")) { this.startMode(action.slice(5) as KeyMode["kind"], id); return; }
    if (this.vm?.edges.some((e) => e.id === id)) {
      if (action === "addBend") {
        // As a double-click on the line does, in the middle of its longest segment.
        const pts = this.routeOf(id)?.pts ?? [];
        let at: Pt | undefined, len = 0;
        for (let i = 1; i < pts.length; i++) { const a = pts[i - 1]!, b = pts[i]!, d = Math.hypot(b.x - a.x, b.y - a.y); if (d > len) { len = d; at = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; } }
        if (!at || !this.bendAt(id, at)) this.tools.notice(keySays.noBend);
      } else if (action === "labelReset" || action === "labelWrap") {
        const l = this.labelOf(id);
        if (l && action === "labelReset" && l.layout) this.emitEdge("Label", { id, label: null });
        else if (l && action === "labelWrap") this.emitEdge("Label", { id, label: toggleWrap(l.layout, l.box, l.pts) });
      } else if (action === "deleteModel") this.cb.onModel({ kind: "deleteFromModel", ids: [id] });
      else if (action === "resetPosition") this.resetRoute(id);
      else if (action === "remove") { this.selectedEdge = undefined; this.cb.onEdit({ kind: "remove", ids: [id] }); }
      return;
    }
    if (action.startsWith("compartment:")) {
      const title = action.slice("compartment:".length);
      const n = this.vm?.nodes.find((x) => x.id === id);
      if (!n) return;
      const hidden = new Set(n.hiddenCompartments ?? []);
      if (hidden.has(title)) hidden.delete(title);
      else hidden.add(title);
      this.cb.onEdit({ kind: "compartments", id, hidden: [...hidden] });
      return;
    }
    if (isAlign(action)) { this.align(action); return; }
    if (action === "relate") {
      const pair = relatePair(this.ia.selection, id, (x) => this.vm?.nodes.find((v) => v.id === x)?.resolved === true);
      if (pair) this.cb.onModel({ kind: "relate", ...pair });
      return;
    }
    if (action === "showHideMembers" || action === "displayRelated" || action === "copy" || action === "paste" || action === "nodeStyle" || VISIBILITY.has(action) || GROUPING.has(action)) {
      this.cb.onNodeCommand(action as NodeCommand, id, this.ia.selection.includes(id) ? [...this.ia.selection] : [id]);
      return;
    }
    if (action === "openInside") this.cb.onOpenInside(id);
    else if (action === "goUp") { if (this.canGoUp) this.cb.onGoUp(); }
    else if (action === "shownIn") this.cb.onModel({ kind: "shownIn", id });
    else if (action === "rename") this.openEditor(id);
    else if (action === "description") this.openDocEditor(id);
    else if (action === "goto") this.cb.onModel({ kind: "goToDefinition", id });
    else if (action === "redefine") this.cb.onModel({ kind: "redefine", id });
    else if (action === "addItem") this.cb.onModel({ kind: "addItem", id });
    else if (action === "setDirection") this.cb.onModel({ kind: "setDirection", id });
    else if (action === "addTransition") this.cb.onModel({ kind: "addTransition", id });
    else if (action.startsWith("stateAction:")) {
      const [, op, which] = action.split(":") as [string, "add" | "set" | "remove", "entry" | "do" | "exit"];
      this.cb.onModel({ kind: "stateAction", id, op, action: which });
    }
    else if (action === "duplicate") this.cb.onModel({ kind: "duplicate", ids: this.ia.selection.includes(id) ? [...this.ia.selection] : [id] });
    else if (action === "deleteModel") this.cb.onModel({ kind: "deleteFromModel", ids: this.ia.selection.includes(id) ? [...this.ia.selection] : [id] });
    else if (action === "remove") {
      const ids = this.ia.selection.includes(id) ? this.ia.selection : [id];
      this.ia.setSelection([]);
      this.cb.onEdit({ kind: "remove", ids });
    } else this.cb.onRelink(id);
  }

  // ---- tools: palette, connection, inline rename -------------------------------------------

  setTool(t: Tool | undefined): void {
    if (t) { this.endMode(); this.endBrowse(); }
    this.tool = t;
    this.cancelConnect();
    this.closeEditor();
    this.pg = t?.kind === "add" ? { kind: t.item.kind, name: this.guessName(t.item.kind), placed: false } : undefined;
    this.repaintOverlay();
    this.tools.setTool(t);
    this.svg.classList.toggle("tool-active", t !== undefined);
    this.svg.focus({ preventScroll: true });
  }

  /** A click with a palette item or the connection tool chosen: where it landed decides the intent. */
  private toolClick(p: PointerInput, on?: string | null): void {
    const tool = this.tool;
    if (!tool) return;
    // `on`: the element chosen by key (null: the diagram), whatever is drawn at the point.
    const id = on === undefined ? hit(this.scene, p) : on ?? undefined;
    if (tool.kind === "add") {
      const box = id !== undefined ? this.scene.get(id)?.abs : undefined;
      const owner = id !== undefined && this.scene.get(id)?.owner === undefined ? id : undefined;
      if (id !== undefined && owner === undefined) return; // a port cannot contain anything
      const target = owner !== undefined ? this.vm?.nodes.find((x) => x.id === owner) : undefined;
      const locked = target?.props?.locked;
      if (locked !== undefined) {
        // Up front, not after a round trip: inherited, library and read-only elements cannot receive new members.
        this.tools.notice(locked === "inherited" ? `'${target!.props?.name ?? "This element"}' is inherited from ${target!.inherited?.from ?? "its definition"}; add to the usage itself or change the definition.` : locked === "readonly" ? (target!.props?.lockedReason ?? "This element's file cannot be edited.") : "Standard library content is read-only.");
        return;
      }
      if (this.pg?.placed) return; // the name is being typed: a click elsewhere saves it (the input's blur), it does not place another
      const rel = { x: Math.round(p.x - (box?.x ?? 0)), y: Math.round(p.y - (box?.y ?? 0)) };
      if (UNNAMED_KINDS.has(tool.item.kind)) {
        this.setTool(undefined);
        this.cb.onModel({ kind: "add", paletteKind: tool.item.kind, ...(owner !== undefined ? { ownerId: owner } : {}), ...rel });
        return;
      }
      this.placeGhost(tool.item.kind, p, owner, rel);
      return;
    }
    if (id === undefined) return;
    const relation = this.tool?.kind === "connect" ? this.tool.relation : undefined;
    this.clearMarks();
    this.ia.setSelection([id], false);
    this.cg = { kind: "connect", source: id, relation, at: p, start: p, down: true, moved: false, sticky: true };
    this.moveConnect(p, false, on ?? undefined);
  }


  // ---- connecting: ghost line, quick-connect handles, quick bar, reconnect -----------------

  /** Size of a quick-connect or reconnect handle, in canvas units. */
  private handleSize(): number { return 10 / this.view.k; }

  /** Why the node cannot take part in an edit, or undefined: inherited ends stay read-only (D18). */
  private lockedProblem(id: string): string | undefined {
    const n = this.vm?.nodes.find((x) => x.id === id);
    const l = n?.props?.locked;
    if (l === "inherited") return `'${n!.props?.name ?? "This element"}' is inherited from ${n!.inherited?.from ?? "its definition"}; connect it in the definition.`;
    if (l === "library") return "Standard library content is read-only.";
    if (l === "readonly") return n!.props?.lockedReason ?? "This element's file cannot be edited.";
    return undefined;
  }

  private connectProblem(g: ConnGesture, id: string): string | undefined {
    const rel = g.relation;
    const role = g.kind === "reconnect" ? g.end! : "target";
    // Inherited ends of successions, transitions and messages stay read-only (D18). A plain connection may end at an inherited port: it is written in the owner.
    return endProblem(this.vm, rel, g.source, id, role) ?? (g.side !== undefined || g.kind === "reconnect" || g.relation === "succession" || g.relation === "transition" || g.relation === "message" ? this.lockedProblem(id) : undefined);
  }

  /** The pointer moved with a connection open: find the node under it, and say whether it may be the end. */
  private moveConnect(p: Pt, count = true, on?: string): void {
    const g = this.cg;
    if (!g) return;
    g.at = p;
    if (count && Math.hypot(p.x - g.start.x, p.y - g.start.y) >= DRAG_THRESHOLD) g.moved = true;
    const id = on ?? hit(this.scene, p);
    g.target = undefined;
    g.invalid = undefined;
    if (id !== undefined && !(g.kind === "reconnect" && id === g.source && g.relation !== "transition")) {
      const problem = this.connectProblem(g, id);
      if (problem) g.invalid = problem; else g.target = id;
    }
    this.svg.style.cursor = g.invalid !== undefined ? "not-allowed" : "";
    if (g.invalid !== undefined) {
      const c = this.toClient(p);
      this.tip.textContent = g.invalid;
      this.tip.style.left = `${c.clientX + 14}px`;
      this.tip.style.top = `${c.clientY + 14}px`;
      this.tip.hidden = false;
    } else this.tip.hidden = true;
    this.repaintOverlay();
  }

  /** The release of the button. A click with a tool keeps the line waiting for a second click; a drag ends the line here. */
  private releaseConnect(p: Pt): void {
    const g = this.cg;
    if (!g || this.quick || !g.down) return;
    if (!g.moved) {
      if (g.sticky) { g.down = false; this.repaintOverlay(); return; }
      // A click on a quick-connect handle (a press and release within the drag threshold, also after a drag that came back) creates the default successor (D151).
      const side = g.side, source = g.source;
      const after = g.ly !== undefined ? afterIndexOf(this.rowYs(), g.ly) : undefined;
      this.cancelConnect();
      if (side !== undefined && g.kind === "connect") this.createFromHandle(source, side, false, after);
      return;
    }
    this.finishConnect(p);
  }

  /** An end dropped on its own node moves to the snap point nearest the pointer and stores it. */
  private moveEndSnap(id: string, end: "source" | "target", p: Pt): void {
    const e = this.vm?.edges.find((x) => x.id === id), r = this.routeOf(id);
    const n = e && this.vm?.nodes.find((x) => x.id === (end === "source" ? e.source : e.target));
    if (!e || !r || !n) return;
    const atStart = end === "source";
    const here = atStart ? r.pts[0]! : r.pts[r.pts.length - 1]!;
    if (Math.hypot(p.x - here.x, p.y - here.y) < 6) return;
    const res = moveEndToSnap(r.pts, atStart, { shape: n.shape, box: atStart ? r.src : r.tgt }, atStart ? r.tgt : r.src, p);
    if (!res) { this.tools.notice("That line cannot be drawn as a simple orthogonal route there; it keeps its computed route."); return; }
    const points = res.pts.map((q) => ({ x: Math.round(q.x * 100) / 100, y: Math.round(q.y * 100) / 100 }));
    // The end was on that snap point already: it is held there, but the route is not the user's for that (#1073).
    const same = samePoints(points, r.pts);
    this.pendingRoutes.set(id, points);
    this.emitEdge("Route", { id, points, ...(same ? { byHand: e.byHand === true } : {}), snap: { ...e.snap, [atStart ? "src" : "tgt"]: res.snap } });
  }

  /** The press of a second click while a line waits for its target. */
  private pressConnect(p: Pt): void {
    this.moveConnect(p);
    this.finishConnect(p);
  }

  private finishConnect(p: Pt, on?: string): void {
    const g = this.cg;
    if (!g) return;
    this.moveConnect(p, true, on);
    if (g.target !== undefined) {
      const target = g.target;
      if (g.kind === "reconnect") {
        const e = this.vm?.edges.find((x) => x.id === g.edge);
        const same = e !== undefined && (g.end === "source" ? e.source : e.target) === target;
        this.cancelConnect();
        if (same && e) this.moveEndSnap(e.id, g.end!, p);
        if (!same) this.cb.onModel({ kind: "reconnect", id: g.edge!, end: g.end!, nodeId: target });
        return;
      }
      const relation = g.relation;
      const source = g.source;
      if (g.side !== undefined && g.ly === undefined) this.pendingSide = { source, target, side: g.side };
      const after = g.ly !== undefined ? afterIndexOf(this.rowYs(), g.ly) : undefined;
      this.cg = undefined;
      this.setTool(undefined);
      this.cancelConnect();
      this.cb.onModel({ kind: "connect", sourceId: source, targetId: target, ...(relation ? { relation } : {}), ...(after !== undefined ? { after } : {}) });
      return;
    }
    if (g.invalid !== undefined) {
      this.tools.notice(g.invalid);
      this.cancelConnect();
      return;
    }
    // Released on the handle it left from: a drag that came back cancels and writes nothing (journey 4).
    const home = g.kind === "connect" && g.side !== undefined && g.ly === undefined ? this.scene.get(g.source)?.abs : undefined;
    if (home && g.side !== undefined && sideAt(home, p, this.handleSize(), [g.side]) === g.side) {
      this.cancelConnect();
      return;
    }
    // Empty canvas: a reconnect snaps back; a new line offers the node kinds that can end it.
    const relation = g.relation;
    if (g.kind === "connect" && g.side !== undefined && this.vm?.kind === "sequence" && relation === "message") {
      // A message to a lifeline that is not shown yet: the host asks which part (D154).
      const source = g.source;
      const after = g.ly !== undefined ? afterIndexOf(this.rowYs(), g.ly) : undefined;
      this.cancelConnect();
      this.cb.onModel({ kind: "connectNewLifeline", sourceId: source, ...this.relativeTo(source, p), ...(after !== undefined ? { after } : {}) });
      return;
    }
    // A handle drag offers what usually follows the source on that side (D150); a line from a palette tool offers the plain list.
    const src = this.vm?.nodes.find((x) => x.id === g.source);
    const items: PaletteItem[] = g.kind === "connect" && this.vm && (relation === "succession" || relation === "transition")
      ? (g.side !== undefined && src ? handlePickerItems(this.vm.kind, { shape: src.shape, ...(src.variant !== undefined ? { variant: src.variant } : {}) }, g.side) : quickBarItems(this.vm.kind, relation))
      : [];
    if (g.kind === "connect" && items.length && (relation === "succession" || relation === "transition")) {
      this.openQuickBar(g, p, items, relation);
      return;
    }
    if (g.sticky && !g.moved) return;
    this.tools.notice(g.kind === "reconnect" ? "The line snapped back: drop its end on an element." : "A line needs an element at both ends; nothing was written.");
    this.cancelConnect();
  }

  /** The picker (D150): the node kinds that can end the line, most likely first, as a labelled listbox next to the drop point. */
  private openQuickBar(g: ConnGesture, p: Pt, entries: readonly PaletteItem[], relation: "succession" | "transition"): void {
    const kinds = entries.map((i) => i.kind);
    this.quick?.el.remove();
    const el = document.createElement("div");
    el.className = "quick-bar";
    el.setAttribute("role", "listbox");
    el.setAttribute("aria-label", "Add a node at the end of the line");
    const c = this.toClient(p);
    el.style.left = `${c.clientX + QUICK_GAP}px`;
    el.style.top = `${c.clientY}px`;
    const buttons: HTMLButtonElement[] = [];
    for (const it of entries) {
      const b = document.createElement("button");
      b.type = "button";
      b.setAttribute("role", "option");
      b.dataset.kind = it.kind;
      b.textContent = it.label;
      b.addEventListener("click", () => this.chooseQuick(it.kind));
      buttons.push(b);
      el.append(b);
    }
    // Up, Down and Tab move the highlight, Enter chooses (a button's own click), Escape cancels and returns the focus to the canvas (D152).
    el.addEventListener("keydown", (e) => {
      const at = Math.max(0, buttons.indexOf(document.activeElement as HTMLButtonElement));
      const act = pickerKey(e.key, e.shiftKey, at, buttons.length);
      if (act === "cancel") { this.cancelConnect(); this.svg.focus({ preventScroll: true }); e.preventDefault(); }
      else if (act === "choose") { buttons[at]?.click(); e.preventDefault(); }
      else if (act) { buttons[act.move]?.focus({ preventScroll: true }); e.preventDefault(); }
      e.stopPropagation();
    });
    g.down = false;
    this.svg.parentElement?.append(el);
    // Keep the bar on screen near the end of the line.
    const r = el.getBoundingClientRect();
    if (r.right > window.innerWidth - 8) el.style.left = `${Math.max(8, window.innerWidth - r.width - 8)}px`;
    if (r.bottom > window.innerHeight - 8) el.style.top = `${Math.max(8, c.clientY - r.height)}px`;
    this.quick = { el, at: p, items: kinds, source: g.source, relation, ...(g.side ? { side: g.side } : {}) };
    this.svg.style.cursor = "";
    this.tip.hidden = true;
    this.repaintOverlay();
    el.querySelector<HTMLButtonElement>("button")?.focus({ preventScroll: true });
  }

  private chooseQuick(kind: string): void {
    const q = this.quick;
    if (!q) return;
    const send = (name?: string) => {
      this.setTool(undefined);
      this.cancelConnect();
      this.sendNewNode(q.source, q.relation, kind, q.at, q.side !== undefined, false, name);
      this.svg.focus({ preventScroll: true });
    };
    if (UNNAMED_KINDS.has(kind)) return send();
    // A named node is written once its name is confirmed, like a palette element; the ghost line stays meanwhile.
    q.el.remove();
    this.pg = { kind, name: this.guessName(kind), at: q.at, placed: true, quick: true };
    this.repaintOverlay();
    this.openNameInput("quick", kind, q.at, { siblingOf: q.source }, send, () => { this.cancelConnect(); this.svg.focus({ preventScroll: true }); });
  }

  /** A position relative to the container of `source` (the host places nodes relative to it). */
  private relativeTo(source: string, at: Pt): Pt {
    const parent = this.scene.get(source)?.parent;
    const base = parent !== undefined ? this.scene.get(parent)?.abs : undefined;
    return { x: Math.round(at.x - (base?.x ?? 0)), y: Math.round(at.y - (base?.y ?? 0)) };
  }

  /**
   * Ask the host for a node of `kind` and the line from `source` to it (one edit). A final node is the diagram's one done node: the line goes to it, or
   * the host adds it with the line as one edit (in the owner of the source) when there is none yet. From a handle (`focus`) the new node ends up selected, and `rename` opens its name.
   */
  private sendNewNode(source: string, relation: "succession" | "transition", kind: string, at: Pt, focus: boolean, rename: boolean, name?: string): void {
    const rel = this.relativeTo(source, at);
    if (kind === "done") {
      const done = this.vm?.nodes.find((n) => n.shape === "done" && n.resolved);
      if (done) this.cb.onModel({ kind: "connect", sourceId: source, targetId: done.id, relation });
      else if (focus) this.pendingRename = { until: Date.now() + 5000, rename: false };
      if (!done) this.cb.onModel({ kind: "connectNew", sourceId: source, relation, paletteKind: "done", ...rel, ...(focus ? { focus: "node" as const } : {}) });
      return;
    }
    if (focus) this.pendingRename = { until: Date.now() + 5000, rename: rename && !UNNAMED_KINDS.has(kind) };
    this.cb.onModel({ kind: "connectNew", sourceId: source, relation, paletteKind: kind, ...rel, ...(name !== undefined ? { name } : {}), ...(focus ? { focus: "node" as const } : {}) });
  }

  /**
   * A quick-connect handle was clicked, or Alt+Arrow (`picker` false) or Alt+Shift+Arrow (`picker` true) was pressed (D151, D152): create the first
   * item of the picker one grid step away in that direction, or open the picker there. A Sequence View lifeline gets a message to the nearest
   * lifeline on that side (D154).
   */
  private createFromHandle(source: string, side: Side, picker: boolean, after?: number): void {
    const vm = this.vm;
    const n = vm?.nodes.find((x) => x.id === source);
    const box = this.scene.get(source)?.abs;
    if (!vm || !n || !box || !handleKeyActs(vm, n, box, side)) return;
    const locked = this.lockedProblem(source);
    if (locked) { this.tools.notice(locked); return; }
    const relation = handleRelation(vm.kind);
    if (relation === "message") {
      const lifelines = vm.nodes.filter((x) => x.shape === "lifeline" && x.resolved).flatMap((x) => { const b = this.scene.get(x.id)?.abs; return b ? [{ id: x.id, box: b }] : []; });
      const to = nearestLifeline({ id: source, box }, lifelines, side);
      if (to === undefined) { this.tools.notice("There is no other lifeline on that side; drag the handle to empty canvas to add one."); return; }
      this.cb.onModel({ kind: "connect", sourceId: source, targetId: to, relation: "message", ...(after !== undefined ? { after } : {}) });
      return;
    }
    if (relation !== "succession" && relation !== "transition") return;
    const items = handlePickerItems(vm.kind, { shape: n.shape, ...(n.variant !== undefined ? { variant: n.variant } : {}) }, side);
    const first = items[0];
    if (!first) return;
    const at = successorPlacement(box, side, defaultNodeSize(first.kind), GRID);
    if (picker) {
      this.cancelConnect();
      const g: ConnGesture = { kind: "connect", source, relation, side, at, start: at, down: false, moved: true, sticky: false };
      this.cg = g;
      this.openQuickBar(g, at, items, relation);
      return;
    }
    this.sendNewNode(source, relation, first.kind, at, true, true);
  }

  /** Remove the ghost line, the quick bar and the tip; nothing was written. */
  private cancelConnect(): void {
    const had = this.cg !== undefined || this.quick !== undefined;
    if (this.editor?.purpose === "quick") this.closeEditor();
    if (this.pg?.quick) this.pg = undefined;
    this.cg = undefined;
    this.quick?.el.remove();
    this.quick = undefined;
    this.tip.hidden = true;
    if (!this.mode && !this.browse) this.hint.hidden = true;
    this.svg.style.cursor = "";
    if (had) this.repaintOverlay();
  }

  /** The host answered: whatever was drawn for the edit is replaced by the committed model. */
  private dropConnect(): void {
    this.cg = undefined;
    this.quick?.el.remove();
    this.quick = undefined;
    this.tip.hidden = true;
    this.svg.style.cursor = "";
  }

  /** Select `id` alone, as a click on it does: its quick handles show only then (#1036). */
  private selectOnly(id: string): void {
    this.ia.setSelection([id], false);
    this.keepNodesOnly();
  }

  /** A line drawn from a quick-connect handle leaves from that side: write the route once the host has added the line. */
  private routeFromHandle(known: ReadonlySet<string>): void {
    const pend = this.pendingSide;
    if (!pend || !this.vm) return;
    const e = this.vm.edges.find((x) => !known.has(x.id) && x.source === pend.source && x.target === pend.target);
    if (!e) return;
    this.pendingSide = undefined;
    const src = this.scene.get(pend.source)?.abs, tgt = this.scene.get(pend.target)?.abs;
    if (!src || !tgt) return;
    const pts = ghostRoute(src, pend.side, { x: tgt.x + tgt.w / 2, y: tgt.y + tgt.h / 2 }, tgt);
    this.emitEdge("Route", { id: e.id, byHand: false, points: pts.map((q) => ({ x: Math.round(q.x * 100) / 100, y: Math.round(q.y * 100) / 100 })) });
  }

  /**
   * Quick-connect handles show only on the one selected node (#1036). On a selected lifeline the handle follows the pointer's height while
   * the pointer is over the lifeline or its handle (#680), and otherwise stands where the keyboard selection puts it.
   */
  private hoverHandles(p: Pt): void {
    const id = this.handleHost(), vm = this.vm;
    if (id === undefined || !vm || vm.kind !== "sequence" || vm.nodes.find((n) => n.id === id)?.shape !== "lifeline") {
      if (this.handleY !== undefined) { this.handleY = undefined; this.repaintOverlay(); }
      return;
    }
    const hb = this.handleBoxOf(id, "R"), m = this.handleSize() / 2;
    const onHandle = !!hb && p.x >= hb.x - m && p.x <= hb.x + hb.w + m && p.y >= hb.y - m && p.y <= hb.y + hb.h + m;
    const y = hit(this.scene, p) === id || onHandle ? (onHandle && hit(this.scene, p) !== id ? (this.handleYOf === id ? this.handleY : undefined) : p.y) : undefined;
    if (y !== this.handleY || this.handleYOf !== id) { this.handleY = y; this.handleYOf = id; this.repaintOverlay(); }
  }

  /** The height of a lifeline's part box, which carries no handle: the handle starts under it (issue 680). */
  private lifelineHeadH(id: string): number {
    const n = this.vm?.nodes.find((x) => x.id === id);
    return n ? describeBox(n, this.measure).headerH : 0;
  }

  /** The box of the quick handle of `side` on node `id`; a lifeline has one handle on its line at the pointer's height. */
  private handleBoxOf(id: string, side: Side): Box | undefined {
    const box = this.scene.get(id)?.abs;
    if (!box) return undefined;
    const n = this.vm?.nodes.find((x) => x.id === id);
    if (n?.shape === "lifeline" && this.vm?.kind === "sequence") return lifelineHandle(box, this.lifelineHeadH(id), this.handleYOf === id ? this.handleY : undefined, this.handleSize());
    return handleBoxesOf(box, this.handleSize())[side];
  }

  /** The message rows of the diagram, top to bottom. */
  private rowYs(): number[] { return this.vm ? messageRowYs(this.vm, this.drawn.routes) : []; }

  /** The node whose handles show: the one selected node, by mouse or keyboard (D152, #1036). */
  private handleHost(): string | undefined {
    const vm = this.vm;
    if (!vm || this.selectedEdge !== undefined || (this.selectedRow !== undefined && !this.selectedRow.doc) || this.selectedFrame !== undefined || this.selectedGroup !== undefined || this.selectedContext || this.lassoEdges.size > 0 || this.ia.selection.length !== 1 || this.tool) return undefined;
    const n = vm.nodes.find((x) => x.id === this.ia.selection[0]);
    return n && hasHandles(vm, n) ? n.id : undefined;
  }

  /** The quick-connect handle under a point: the node, its side, and on a lifeline the height of the message it starts (issue 680). */
  private quickHandleAt(p: Pt): { id: string; side: Side; ly?: number } | undefined {
    const vm = this.vm, id = this.handleHost();
    if (!vm || id === undefined) return undefined;
    const box = this.scene.get(id)?.abs, n = vm.nodes.find((x) => x.id === id);
    if (!box || !n) return undefined;
    if (n.shape === "lifeline" && vm.kind === "sequence") {
      const hb = this.handleBoxOf(id, "R"), m = this.handleSize() / 2;
      if (!hb || p.x < hb.x - m || p.x > hb.x + hb.w + m || p.y < hb.y - m || p.y > hb.y + hb.h + m) return undefined;
      return { id, side: "R", ly: hb.y + hb.h / 2 };
    }
    const side = sideAt(box, p, this.handleSize(), handleSides(n, box));
    return side ? { id, side } : undefined;
  }

  /** A press on a quick-connect handle starts a line that leaves from that side. */
  private beginHandle(p: Pt): boolean {
    const h = this.quickHandleAt(p), relation = this.vm ? handleRelation(this.vm.kind) : undefined;
    if (!h || !relation) return false;
    this.cg = { kind: "connect", source: h.id, relation, side: h.side, ...(h.ly !== undefined ? { ly: h.ly } : {}), at: p, start: p, down: true, moved: false, sticky: false };
    this.moveConnect(p, false);
    return true;
  }

  /** Whether the line has handles at its ends: successions, transitions and item flows of the model, not derived or implied ones. */
  private reconnectable(id: string): boolean {
    const e = this.vm?.edges.find((x) => x.id === id);
    return !!e && e.resolved && !e.derived && !e.fixed && !e.implied && !e.locked && (e.style === "succession" || e.style === "transition" || e.style === "flow" || e.style === "succession-flow") && (this.drawn.routes.get(id)?.length ?? 0) >= 2;
  }

  private reconnectEndAt(p: Pt): "source" | "target" | undefined {
    const id = this.selectedEdge;
    if (id === undefined || !this.reconnectable(id)) return undefined;
    const pts = this.drawn.routes.get(id)!;
    const reach = 7 / this.view.k;
    const near = (q: Pt) => Math.hypot(p.x - q.x, p.y - q.y) <= reach;
    return near(pts[pts.length - 1]!) ? "target" : near(pts[0]!) ? "source" : undefined;
  }

  private startReconnect(id: string, end: "source" | "target", p: Pt): void {
    const e = this.vm?.edges.find((x) => x.id === id);
    if (!e) return;
    this.cg = { kind: "reconnect", source: end === "source" ? e.target : e.source, relation: lineRelation(e.style), edge: id, end, at: p, start: p, down: true, moved: false, sticky: false };
    this.moveConnect(p, false);
  }

  /** The ghost line, the highlighted target, the quick-connect handles and the reconnect handles. */
  private connectOverlay(o: { palette?: Parameters<typeof edgeHandlesSvg>[2]["palette"] }): string {
    const vm = this.vm;
    if (!vm) return "";
    const k = this.view.k;
    const sel = o.palette ? o.palette.sel : undefined;
    const stroke = sel ? ` stroke="${sel}"` : ' class="sel-line"';
    const fill = sel ? ` fill="${sel}"` : ' class="sel-fill"';
    const bg = o.palette ? ` stroke="${o.palette.bg}"` : ' stroke="none"';
    const f = (n: number) => String(Math.round(n * 100) / 100);
    let out = "";
    const g = this.cg;
    const host = g ? undefined : this.handleHost();
    if (host !== undefined) {
      const box = this.scene.get(host)?.abs;
      const hn = vm.nodes.find((x) => x.id === host);
      if (box && hn && hn.shape === "lifeline" && vm.kind === "sequence") {
        const b = this.handleBoxOf(host, "R");
        if (b) out += `<rect data-connect-handle="lifeline" x="${f(b.x)}" y="${f(b.y)}" width="${f(b.w)}" height="${f(b.h)}" fill-opacity="0.85"${fill}${bg}/>`;
      } else if (box && hn) for (const [side, b] of Object.entries(handleBoxesOf(box, this.handleSize())).filter(([s]) => handleSides(hn, box).includes(s as Side))) out += `<rect data-connect-handle="${side}" x="${f(b.x)}" y="${f(b.y)}" width="${f(b.w)}" height="${f(b.h)}" fill-opacity="0.85"${fill}${bg}/>`;
    }
    if (!g && this.selectedEdge !== undefined && this.reconnectable(this.selectedEdge)) {
      const pts = this.drawn.routes.get(this.selectedEdge)!;
      for (const [end, q] of [["source", pts[0]!], ["target", pts[pts.length - 1]!]] as const) out += `<circle data-reconnect-handle="${end}" cx="${f(q.x)}" cy="${f(q.y)}" r="${f(5 / k)}"${fill}${bg}/>`;
    }
    if (g) {
      const src = this.scene.get(g.source)?.abs;
      if (src && (g.moved || g.sticky || this.quick)) {
        const target = g.target !== undefined ? this.scene.get(g.target)?.abs : undefined;
        const at = this.quick ? this.quick.at : g.at;
        let pts = g.ly !== undefined
          ? [{ x: src.x + src.w / 2, y: g.ly }, { x: target ? target.x + target.w / 2 : at.x, y: g.ly }]
          : ghostRoute(src, g.side, at, target);
        if (g.kind === "reconnect" && g.end === "source") pts = [...pts].reverse();
        out += ghostSvg(pts, { zoom: k, valid: target !== undefined, ...(sel ? { colour: sel } : {}) });
        if (g.ly !== undefined) out += `<text data-landing="true" x="${f(pts[1]!.x + 8 / k)}" y="${f(g.ly - 6 / k)}" font-size="${f(11 / k)}"${fill}>${esc(ordinalOf(landingIndex(this.rowYs(), g.ly)))}</text>`;
        const hl = target ?? (g.invalid !== undefined && g.kind !== undefined ? this.scene.get(hit(this.scene, g.at) ?? "")?.abs : undefined);
        if (hl) out += `<rect data-ghost-target="${g.target !== undefined ? "valid" : "invalid"}" x="${f(hl.x - 3)}" y="${f(hl.y - 3)}" width="${f(hl.w + 6)}" height="${f(hl.h + 6)}" fill="none" stroke-width="${f(2 / k)}"${g.target !== undefined ? stroke : o.palette ? ` stroke="${o.palette.warn}"` : ' class="ghost-bad"'}/>`;
      }
    }
    return out + this.ghostNodeSvg(o);
  }

  /** Something else takes the place of the open field: a changed name or description is saved, as by a click elsewhere. */
  private closeEditor(): void {
    const e = this.editor;
    this.editor = undefined;
    if (e?.purpose === "rename" || e?.purpose === "doc") e.leave();
    else e?.dispose();
    if (e?.purpose === "add" && this.pg?.placed) { this.pg = undefined; this.repaintOverlay(); }
  }

  /** What the field is on has gone: its text cannot be saved, and the user is told. */
  private dropEditor(): void {
    const e = this.editor;
    if (!e) return;
    const lost = e.changed && (e.purpose === "rename" || e.purpose === "doc") ? e.value : undefined;
    this.editor = undefined;
    e.dispose();
    if (lost !== undefined) this.tools.notice(`The element is no longer on the diagram, so what you typed was not saved: ${lost}`);
    this.canvasFocus();
  }

  /** A field has ended: the canvas takes the focus, unless the user has put it elsewhere (Properties, a button). */
  private canvasFocus(): void {
    if (document.activeElement === null || document.activeElement === document.body) this.svg.focus({ preventScroll: true });
  }

  /** The field `e` has been saved or cancelled; another one may be open by now. */
  private endEditor(e: InlineInput): void {
    if (this.editor === e) this.editor = undefined;
    this.canvasFocus();
  }

  /** A name for the ghost before the host has been asked: the next free one among the names on the diagram. */
  private guessName(kind: string): string {
    const taken = new Set((this.vm?.nodes ?? []).flatMap((n) => [n.props?.name, n.label]).filter((x): x is string => x !== undefined));
    return nextFreeName(defaultStem(kind), taken);
  }

  /** Whether the point is on the description area of the node (a double-click there edits the description, not the name). */
  private inDocArea(id: string, p: Pt): boolean {
    const n = this.vm?.nodes.find((x) => x.id === id);
    const box = this.scene.get(id)?.abs;
    if (!n || !n.doc || !box) return false;
    const a = describeBox(n, this.measure, box.w).docArea;
    return !!a && p.x >= box.x && p.x <= box.x + box.w && p.y >= box.y + a.y - 2 && p.y <= box.y + a.y + a.h + 2;
  }

  /** The palette ghost is placed: the element is only written once the name in the inline input is confirmed (D32). */
  private placeGhost(kind: string, at: Pt, owner: string | undefined, rel: Pt): void {
    this.pg = { kind, name: this.pg?.name ?? this.guessName(kind), at, placed: true };
    this.repaintOverlay();
    const done = (name?: string) => {
      this.setTool(undefined);
      if (name !== undefined) this.cb.onModel({ kind: "add", paletteKind: kind, ...(owner !== undefined ? { ownerId: owner } : {}), x: rel.x, y: rel.y, name });
      this.svg.focus({ preventScroll: true });
    };
    this.openNameInput("add", kind, at, owner !== undefined ? { ownerId: owner } : {}, (v) => done(v), () => { done(); this.say(keySays.notAdded); });
  }

  /** The inline input for the name of a new element, over the ghost at canvas point `at`. */
  private openNameInput(purpose: "add" | "quick", kind: string, at: Pt, where: { ownerId?: string; siblingOf?: string }, onName: (name: string) => void, onCancel: () => void): void {
    this.closeEditor();
    const g = ghostBox(kind, this.pg?.name ?? this.guessName(kind), this.measure);
    const c = this.toClient(at);
    const k = this.view.k;
    const input = new InlineInput({
      left: c.clientX + 4 * k, top: c.clientY + (g.keyword ? 18 : 3) * k, width: Math.max(110, (g.w - 8) * k), anchor: { x: at.x + 4, y: at.y + (g.keyword ? 18 : 3) }, anchorNow: () => ({ x: at.x + 4, y: at.y + (g.keyword ? 18 : 3) }),
      value: this.pg?.name ?? this.guessName(kind), purpose, label: `Name of the new ${kind}`,
      check: async (v) => (await this.cb.checkName({ name: v, kind, ...where })).problem,
      init: async (inp) => {
        const r = await this.cb.checkName({ name: inp.value, kind, ...where });
        // The host knows the owner's names: its default replaces the guess until the user types.
        if (r.suggested !== undefined && !inp.touched && r.suggested !== inp.value) { inp.setValue(r.suggested); if (this.pg) this.pg.name = r.suggested; this.repaintOverlay(); }
      },
      onCommit: (v) => { this.editor = undefined; onName(v); },
      onCancel: () => { this.editor = undefined; onCancel(); },
    });
    input.field.addEventListener("input", () => { if (this.pg) { this.pg.name = input.value || this.pg.name; this.repaintOverlay(); } });
    this.editor = input;
  }

  /** The palette ghost, drawn in the overlay: a dashed node with its default name. */
  private ghostNodeSvg(o: { palette?: Parameters<typeof edgeHandlesSvg>[2]["palette"] }): string {
    const pg = this.pg;
    if (!pg?.at) return "";
    const g = ghostBox(pg.kind, pg.name, this.measure);
    const f = (n: number) => String(Math.round(n * 100) / 100);
    const sel = o.palette?.sel;
    const stroke = sel ? ` stroke="${sel}"` : ' class="sel-line"';
    const text = o.palette ? ` fill="${o.palette.text}"` : ' class="f-text"';
    let out = `<g data-palette-ghost="${pg.kind}" opacity="0.8" pointer-events="none">`;
    out += `<rect x="${f(pg.at.x)}" y="${f(pg.at.y)}" width="${f(g.w)}" height="${f(g.h)}" rx="${g.rx}" fill="${o.palette ? o.palette.bg : "none"}" stroke-dasharray="5 3"${stroke}/>`;
    if (!g.control) {
      if (g.keyword) out += `<text x="${f(pg.at.x + g.w / 2)}" y="${f(pg.at.y + 14)}" font-size="12" font-style="italic" text-anchor="middle"${text}>${g.keyword}</text>`;
      // The name is the inline input's while it is open; it is drawn here only before the click.
      if (!this.editor) out += `<text x="${f(pg.at.x + g.w / 2)}" y="${f(pg.at.y + (g.keyword ? 32 : 17))}" font-size="12" font-weight="bold" text-anchor="middle"${text}>${esc(pg.name)}</text>`;
    }
    return out + "</g>";
  }

  /** The inline name editor: an input over the label. Enter or a click elsewhere saves (a rename that updates references), Escape cancels. */
  openEditor(id: string): void {
    const n = this.vm?.nodes.find((x) => x.id === id);
    const box = this.scene.get(id)?.abs;
    if (!n || !box) return;
    this.closeEditor();
    if (!n.resolved || !n.props || n.props.locked !== undefined || n.props.name === undefined) {
      this.tools.refuse(refusal(n, "renamed", "This element has no name to edit."));
      return;
    }
    const original = n.props.name;
    this.editing = id;
    const r = this.svg.getBoundingClientRect();
    const top = box.y + (n.keyword ? 18 : 3);
    const edit = (v: string): ModelIntent | undefined => (v.trim() !== "" && v !== original ? { kind: "rename", id, name: v } : undefined);
    const ed: InlineInput = new InlineInput({
      left: r.left + this.view.x + (box.x + 4) * this.view.k, top: r.top + this.view.y + top * this.view.k, width: Math.max(90, (box.w - 8) * this.view.k), anchor: { x: box.x + 4, y: top },
      anchorNow: () => { const b = this.scene.get(id)?.abs; const nn = this.vm?.nodes.find((x) => x.id === id); return b && nn ? { x: b.x + 4, y: b.y + (nn.keyword ? 18 : 3) } : undefined; },
      value: original, purpose: "rename", label: `Rename ${original}`,
      check: async (v) => {
        if (v === original) return undefined;
        if (looksLikeShorthand(v)) {
          // `name <short> :> sub : Type [0..*]` (D109): name the first offending token while typing.
          const p = parseShorthand(v);
          if (!p.ok) return `${p.reason}${p.token ? ` (at ${p.token})` : ""}`;
          return p.value.name !== undefined && p.value.name !== original ? (await this.cb.checkName({ name: p.value.name, siblingOf: id, rename: true })).problem : undefined;
        }
        return (await this.cb.checkName({ name: v, siblingOf: id, rename: true })).problem;
      },
      onDraft: (v) => this.cb.onDraft?.(v === undefined ? undefined : edit(v)),
      onRefused: (v, problem) => this.tools.notice(`${v} was not saved as the new name of ${original}: ${problem}`),
      onCommit: (v) => { this.endEditor(ed); const i = edit(v); if (i) this.cb.onModel(i); },
      onCancel: () => this.endEditor(ed),
    });
    this.editor = ed;
  }

  /** The inline description editor (multi-line): Enter or a click elsewhere saves, Shift+Enter adds a line, Escape cancels. An empty text removes the doc. */
  openDocEditor(id: string): void {
    const n = this.vm?.nodes.find((x) => x.id === id);
    const box = this.scene.get(id)?.abs;
    if (!n || !box) return;
    this.closeEditor();
    if (!n.resolved || !n.props || n.props.locked !== undefined || !DOC_SHAPES.has(n.shape)) {
      this.tools.refuse(refusal(n, "changed", "This element has no description."));
      return;
    }
    const original = n.props.documentation ?? "";
    this.editing = id;
    const c = describeBox(n, this.measure, box.w);
    const r = this.svg.getBoundingClientRect();
    const top = c.docArea ? box.y + c.docArea.y - 2 : box.y + c.headerH;
    const k = this.view.k;
    // Leading whitespace of the first line is kept; only blank lines at the start and trailing whitespace go.
    const clean = (t: string) => t.replace(/\r\n/g, "\n").replace(/^(?:[ \t]*\n)+/, "").trimEnd();
    const edit = (v: string): ModelIntent | undefined => {
      const text = clean(v);
      return text !== clean(original) ? { kind: "setProperties", id, changes: { documentation: text.trim() === "" ? null : text } } : undefined;
    };
    const ed: InlineInput = new InlineInput({
      left: r.left + this.view.x + (box.x + 4) * k, top: r.top + this.view.y + top * k, width: Math.max(180, (box.w - 8) * k), anchor: { x: box.x + 4, y: top },
      anchorNow: () => { const b = this.scene.get(id)?.abs; const nn = this.vm?.nodes.find((x) => x.id === id); if (!b || !nn) return undefined; const cc = describeBox(nn, this.measure, b.w); return { x: b.x + 4, y: cc.docArea ? b.y + cc.docArea.y - 2 : b.y + cc.headerH }; },
      height: Math.max(56, ((c.docArea?.h ?? 0) + 14) * k),
      value: original, multiline: true, purpose: "doc", label: `Description of ${n.props.name ?? n.label}`,
      onDraft: (v) => this.cb.onDraft?.(v === undefined ? undefined : edit(v)),
      onCommit: (v) => { this.endEditor(ed); const i = edit(v); if (i) this.cb.onModel(i); },
      onCancel: () => this.endEditor(ed),
    });
    this.editor = ed;
  }

  // ---- test gestures ---------------------------------------------------------------------

  /** Type `text` into the open inline input (replacing its value) as input events do. */
  private typeInto(ed: InlineInput, text: string): void {
    ed.field.value = text;
    ed.field.dispatchEvent(new Event("input", { bubbles: true }));
  }

  /** End the inline input the way a key or a click elsewhere does, and wait until it has been saved or cancelled. */
  private async endInline(ed: InlineInput, end: "enter" | "shiftEnter" | "escape" | "blur"): Promise<void> {
    // The page may not have the focus (an agent, a test): then `blur` moves the focus and fires no event.
    if (end === "blur") { ed.field.blur(); ed.field.dispatchEvent(new FocusEvent("blur")); }
    else ed.field.dispatchEvent(new KeyboardEvent("keydown", { key: end === "escape" ? "Escape" : "Enter", shiftKey: end === "shiftEnter", bubbles: true, cancelable: true }));
    await ed.settle();
  }

  private toClient(p: Pt): { clientX: number; clientY: number } {
    const r = this.svg.getBoundingClientRect();
    return { clientX: r.left + this.view.x + p.x * this.view.k, clientY: r.top + this.view.y + p.y * this.view.k };
  }

  /** A point of the node that hits the node itself (not a nested node or port on top of it); `whole`: nor one of its rows or its description, which a click selects instead. */
  private pointOn(id: string, whole = false): Pt {
    const ctx = this.vm?.context?.id === id ? this.contextBox() : undefined;
    if (ctx) return { x: ctx.x + ctx.w / 2, y: ctx.y + SEQ_CTX_HEAD / 2 };
    const b = this.scene.get(id)?.abs;
    if (!b) throw new Error(`no node ${id}`);
    const c = { x: b.x + b.w / 2, y: b.y + b.h / 2 };
    // A line that runs through a container would take the press instead of the container (edgeHit): keep off lines when a free point exists.
    const free = (p: Pt) => hit(this.scene, p) === id && this.edgeHit(p) === undefined && !(whole && this.rowAt(p) !== undefined);
    if (free(c)) return c;
    for (let y = b.y + 4; y < b.y + b.h; y += 6) for (let x = b.x + 4; x < b.x + b.w; x += 6) if (free({ x, y })) return { x, y };
    if (hit(this.scene, c) === id) return c;
    for (let y = b.y + 4; y < b.y + b.h; y += 6) for (let x = b.x + 4; x < b.x + b.w; x += 6) if (hit(this.scene, { x, y }) === id) return { x, y };
    return c;
  }

  /** A point of the edge's route that hits the edge itself. */
  private pointOnEdge(id: string): Pt {
    const pts = this.drawn.routes.get(id);
    if (!pts || pts.length < 2) throw new Error(`no edge ${id}`);
    let best = 0;
    for (let i = 1; i < pts.length; i++) if (Math.hypot(pts[i]!.x - pts[i - 1]!.x, pts[i]!.y - pts[i - 1]!.y) > Math.hypot(pts[best + 1]!.x - pts[best]!.x, pts[best + 1]!.y - pts[best]!.y)) best = i - 1;
    const a = pts[best]!, b = pts[best + 1]!;
    // The middle of the longest segment, moved along it when a node or another edge sits there.
    for (const t of [0.5, 0.35, 0.65, 0.2, 0.8]) {
      const p = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
      if (this.edgeHit(p) === id) return p;
    }
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  }

  private fire(type: "pointerdown" | "pointermove" | "pointerup", p: Pt, o: { shift?: boolean; alt?: boolean; buttons?: number } = {}): void {
    this.svg.dispatchEvent(new PointerEvent(type, { ...this.toClient(p), button: 0, buttons: o.buttons ?? (type === "pointerup" ? 0 : 1), pointerId: 7, bubbles: true, cancelable: true, shiftKey: !!o.shift, altKey: !!o.alt }));
  }

  private click(p: Pt, shift = false): void {
    this.fire("pointerdown", p, { shift });
    this.fire("pointerup", p, { shift });
  }

  private dragFrom(p: Pt, dx: number, dy: number, steps = 6, shift = false): void {
    this.fire("pointerdown", p, { shift });
    for (let i = 1; i <= steps; i++) this.fire("pointermove", { x: p.x + (dx * i) / steps, y: p.y + (dy * i) / steps }, { shift });
    this.fire("pointerup", { x: p.x + dx, y: p.y + dy }, { shift });
  }

  /** Press at `from`, move to `to` in steps, and release there unless `hold`. */
  private dragConnect(from: Pt, to: Pt, hold: boolean): void {
    this.fire("pointerdown", from);
    for (let i = 1; i <= 6; i++) this.fire("pointermove", { x: from.x + ((to.x - from.x) * i) / 6, y: from.y + ((to.y - from.y) * i) / 6 });
    if (!hold) this.fire("pointerup", to);
  }

  /** Replay a gesture as DOM events on the diagram, so it takes the paths real input takes. */
  async testGesture(g: TestGesture): Promise<{ move: DragReport } | void> {
    switch (g.kind) {
      case "select": this.click(this.pointOn(g.id, true), g.shift); break;
      case "drag": {
        const p = this.pointOn(g.id), steps = g.steps ?? 6;
        const move = describeMove(this.scene, this.ia.selection.includes(g.id) ? this.ia.selection : [g.id], g.id, g.dx, g.dy, this.ia.snapping);
        if (!g.hold) { this.dragFrom(p, g.dx, g.dy, g.steps); return move ? { move } : undefined; }
        this.fire("pointerdown", p, { shift: false });
        for (let i = 1; i <= steps; i++) this.fire("pointermove", { x: p.x + (g.dx * i) / steps, y: p.y + (g.dy * i) / steps }, { shift: false });
        return new Promise<{ move: DragReport } | undefined>((r) => setTimeout(() => { this.fire("pointerup", { x: p.x + g.dx, y: p.y + g.dy }, { shift: false }); r(move ? { move } : undefined); }, g.hold));
      }
      case "dragHold": {
        const p = this.pointOn(g.id), steps = g.steps ?? 6;
        this.fire("pointerdown", p, { shift: false });
        for (let i = 1; i <= steps; i++) this.fire("pointermove", { x: p.x + (g.dx * i) / steps, y: p.y + (g.dy * i) / steps }, { shift: false });
        this.held = { at: { x: p.x + g.dx, y: p.y + g.dy } };
        break;
      }
      case "dragEnd": {
        const h = this.held;
        this.held = undefined;
        if (!h) throw new Error("no drag is held (use dragHold first)");
        if (g.release === false) this.svg.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
        else this.fire("pointerup", h.at, { shift: false });
        break;
      }
      case "paletteSearch": this.tools.search(g.text); break;
      case "snap": case "helperLines": {
        const b = document.querySelector<HTMLButtonElement>(`.toolbar button[data-toggle="${g.kind === "snap" ? "snap" : "helpers"}"]`);
        if (!b) throw new Error("the toolbar has no such toggle");
        if ((b.getAttribute("aria-pressed") === "true") !== g.on) b.click();
        break;
      }
      case "resize": {
        if (!(this.ia.selection.length === 1 && this.ia.selection[0] === g.id)) this.click(this.pointOn(g.id, true));
        const b = this.scene.get(g.id)?.abs;
        const hb = b && (handleBoxes(b) as Record<string, Box | undefined>)[g.handle];
        if (!hb) throw new Error(`no handle ${g.handle} on ${g.id}`);
        this.dragFrom({ x: hb.x + hb.w / 2, y: hb.y + hb.h / 2 }, g.dx, g.dy);
        break;
      }
      case "labelClick": {
        const l = this.labelOf(g.id);
        if (!l) throw new Error(`no adjustable label on ${g.id}`);
        this.click({ x: l.box.x + l.box.w / 2, y: l.box.y + l.box.h / 2 });
        break;
      }
      case "wheel":
        this.svg.dispatchEvent(new WheelEvent("wheel", { deltaY: g.deltaY, ctrlKey: !!g.ctrl, clientX: this.svg.getBoundingClientRect().left + 100, clientY: this.svg.getBoundingClientRect().top + 100, bubbles: true, cancelable: true }));
        break;
      case "focusCanvas":
        if (g.mouse) this.svg.setAttribute("data-pointer", "true"); else this.svg.removeAttribute("data-pointer");
        this.svg.blur();
        this.svg.focus({ preventScroll: true });
        break;
      case "lassoMode": this.setLassoMode(g.on); break;
      case "lasso": {
        const pts: Pt[] = [];
        for (let i = 0; i + 1 < g.points.length; i += 2) pts.push({ x: g.points[i]!, y: g.points[i + 1]! });
        if (pts.length === 0) throw new Error("a lasso needs points");
        const o = { shift: !!g.shift, alt: !!g.alt };
        this.fire("pointerdown", pts[0]!, o);
        for (const p of pts.slice(1)) this.fire("pointermove", p, o);
        if (!g.hold) this.fire("pointerup", pts[pts.length - 1]!, o);
        break;
      }
      case "rubber": this.dragFrom({ x: g.x0, y: g.y0 }, g.x1 - g.x0, g.y1 - g.y0, 4, true); break;
      case "openInside":
        if (!this.scene.get(g.id)) throw new Error(`no node ${g.id}`);
        this.cb.onOpenInside(g.id);
        break;
      case "goUp":
        if (!this.canGoUp) throw new Error("there is no parent diagram to go up to");
        this.cb.onGoUp();
        break;
      case "marker": {
        const spec = this.markerSpecs().find((m) => m.id === g.id);
        if (!spec) throw new Error(`no marker on ${g.id}`);
        const h = markerRect(spec.box, this.view.k);
        this.click({ x: h.x + h.w / 2, y: h.y + h.h / 2 });
        break;
      }
      case "breadcrumb":
      case "relationRow":
        throw new Error(`${g.kind} is activated in the page, not in the canvas`);
      case "key":
        this.svg.dispatchEvent(new KeyboardEvent("keydown", { key: g.key, shiftKey: !!g.shift, ctrlKey: !!g.ctrl, metaKey: !!g.meta, altKey: !!g.alt, bubbles: true, cancelable: true }));
        break;
      case "menu": this.invoke(g.action, g.id); break;
      case "contextmenu": {
        const c = this.toClient(this.pointOn(g.id));
        this.svg.dispatchEvent(new MouseEvent("contextmenu", { ...c, button: 2, bubbles: true, cancelable: true }));
        break;
      }
      case "drop": {
        const dt = new DataTransfer();
        dt.setData(ELEMENT_MIME, JSON.stringify(g.names));
        const c = g.x !== undefined && g.y !== undefined ? this.toClient({ x: g.x, y: g.y }) : {};
        this.svg.dispatchEvent(new DragEvent("drop", { dataTransfer: dt, ...c, bubbles: true, cancelable: true }));
        break;
      }
      case "palette": {
        const item = this.tools.palette.querySelector<HTMLButtonElement>(`button[data-kind="${CSS.escape(g.item)}"]`);
        if (!item) throw new Error(`no palette item ${g.item}`);
        item.click();
        if (g.item === "connection") break;
        const target = g.id !== undefined ? this.scene.get(g.id)?.abs : undefined;
        if (g.id !== undefined && !target) throw new Error(`no node ${g.id}`);
        const p = { x: (target?.x ?? 0) + (g.x ?? 40), y: (target?.y ?? 0) + (g.y ?? 40) };
        // The ghost follows the pointer to the place, then the click places it.
        this.fire("pointermove", p, { buttons: 0 });
        this.fire("pointerdown", p);
        this.fire("pointerup", p);
        const ed = this.editor;
        if (ed) {
          await ed.ready;
          if (g.name !== undefined) this.typeInto(ed, g.name);
          if (g.hold !== true) await this.endInline(ed, "enter");
        }
        break;
      }
      case "ghostMove": this.fire("pointermove", { x: g.x, y: g.y }, { buttons: 0 }); break;
      case "inline": {
        const ed = this.editor;
        if (!ed) throw new Error("no inline input is open");
        await ed.ready;
        if (g.text !== undefined) this.typeInto(ed, g.text);
        if (g.end !== undefined) await this.endInline(ed, g.end);
        break;
      }
      case "dblclick": {
        const n = this.vm?.nodes.find((x) => x.id === g.id);
        const box = this.scene.get(g.id)?.abs;
        if (!n || !box) throw new Error(`no node ${g.id}`);
        const c = describeBox(n, this.measure, box.w);
        const label = c.rows.find((r) => r.kind === "label");
        const at: Pt = g.area === "doc"
          ? (c.docArea ? { x: box.x + box.w / 2, y: box.y + c.docArea.y + c.docArea.h / 2 } : (() => { throw new Error(`node ${g.id} shows no description`); })())
          : { x: box.x + box.w / 2, y: box.y + (label ? label.y - 5 : box.h / 2) };
        this.click(at);
        this.click(at);
        await this.editor?.ready;
        break;
      }
      case "descriptions": {
        const t = this.tools.descriptionToggle;
        if (t.checked !== g.show) t.click();
        break;
      }
      case "legend": {
        const t = this.tools.legendToggle;
        if (t.checked !== g.show) t.click();
        break;
      }
      case "toolbar": {
        const b = [...document.querySelectorAll<HTMLButtonElement>(".toolbar button")].find((x) => x.textContent === g.label);
        if (!b) throw new Error(`the toolbar has no "${g.label}" button`);
        b.click();
        break;
      }
      case "menuItem": {
        const items = [...document.querySelectorAll<HTMLButtonElement>(".ctx-menu button")];
        const item = items.find((b) => b.textContent === g.label);
        if (!item) throw new Error(`the open menu has no "${g.label}" (it shows: ${items.map((b) => b.textContent).join(", ") || "no menu"})`);
        item.click();
        break;
      }
      case "connect": {
        const btn = this.tools.palette.querySelector<HTMLButtonElement>(`button[data-kind="${g.relation ?? "connection"}"]`);
        if (!btn) throw new Error(`the palette has no ${g.relation ?? "connection"} tool`);
        btn.click();
        this.click(this.pointOn(g.source));
        this.click(this.pointOn(g.target));
        break;
      }
      case "hoverNode": this.fire("pointermove", this.pointOn(g.id), { buttons: 0 }); break;
      case "connectDrag": {
        if (g.relation && !g.side) {
          const btn = this.tools.palette.querySelector<HTMLButtonElement>(`button[data-kind="${g.relation}"]`);
          if (!btn) throw new Error(`the palette has no ${g.relation} tool`);
          btn.click();
        }
        let from = this.pointOn(g.source);
        if (g.side) {
          const box = this.scene.get(g.source)?.abs;
          if (!box) throw new Error(`no node ${g.source}`);
          this.selectOnly(g.source);
          this.fire("pointermove", from, { buttons: 0 });
          const hb = this.handleBoxOf(g.source, g.side);
          if (!hb) throw new Error(`node ${g.source} has no ${g.side} handle`);
          from = { x: hb.x + hb.w / 2, y: hb.y + hb.h / 2 };
          this.fire("pointermove", from, { buttons: 0 });
        }
        const to = g.target !== undefined ? this.pointOn(g.target) : { x: g.x ?? from.x, y: g.y ?? from.y };
        this.dragConnect(from, to, g.hold === true);
        break;
      }
      case "connectRelease": this.fire("pointerup", this.lastPoint); break;
      case "handleClick": {
        const box = this.scene.get(g.source)?.abs;
        if (!box) throw new Error(`no node ${g.source}`);
        this.selectOnly(g.source);
        this.fire("pointermove", this.pointOn(g.source), { buttons: 0 });
        const hb = this.handleBoxOf(g.source, g.side);
        if (!hb) throw new Error(`node ${g.source} has no ${g.side} handle`);
        const at = { x: hb.x + hb.w / 2, y: hb.y + hb.h / 2 };
        this.fire("pointermove", at, { buttons: 0 });
        this.fire("pointerdown", at);
        this.fire("pointerup", at);
        break;
      }
      case "quickBar": {
        if (g.item === undefined) {
          this.svg.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
          break;
        }
        const btn = this.quick?.el.querySelector<HTMLButtonElement>(`button[data-kind="${CSS.escape(g.item)}"]`);
        if (!btn) throw new Error(`the quick bar has no ${g.item} item (it shows: ${this.quick?.items.join(", ") ?? "nothing"})`);
        btn.click();
        break;
      }
      case "reconnectDrag": {
        if (this.selectedEdge !== g.id) this.click(this.pointOnEdge(g.id));
        const pts = this.drawn.routes.get(g.id);
        if (!pts || pts.length < 2) throw new Error(`no route for ${g.id}`);
        const from = g.end === "source" ? pts[0]! : pts[pts.length - 1]!;
        const to = g.target !== undefined ? this.pointOn(g.target) : { x: g.x ?? from.x, y: g.y ?? from.y };
        this.dragConnect(from, to, g.hold === true);
        break;
      }
      case "selectEdge": {
        const p = this.pointOnEdge(g.id);
        this.click(p);
        break;
      }
      case "dragEdge": {
        const p = this.pointOnEdge(g.id);
        this.dragFrom(p, 0, g.dy, 6);
        break;
      }
      case "dragSegment":
      case "dragBend": {
        if (this.selectedEdge !== g.id) this.click(this.pointOnEdge(g.id));
        const pts = this.routeOf(g.id)?.pts;
        if (!pts) throw new Error(`no adjustable route for ${g.id}`);
        if (g.kind === "dragBend") {
          const b = pts[g.index];
          if (!b) throw new Error(`no bend ${g.index} on ${g.id}`);
          this.dragFrom(b, g.dx, g.dy, 6);
          break;
        }
        const a = pts[g.index], b = pts[g.index + 1];
        if (!a || !b) throw new Error(`no segment ${g.index} on ${g.id}`);
        const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        if (isHorizontal(a, b)) this.dragFrom(mid, 0, g.d, 6);
        else this.dragFrom(mid, g.d, 0, 6);
        break;
      }
      case "dblclickEdge": {
        const p = this.pointOnEdge(g.id);
        this.click(p);
        this.click(p);
        break;
      }
      case "labelDrag":
      case "labelResize": {
        if (this.selectedEdge !== g.id) this.click(this.pointOnEdge(g.id));
        const l = this.labelOf(g.id);
        if (!l) throw new Error(`no adjustable label on ${g.id}`);
        if (g.kind === "labelDrag") this.dragFrom({ x: l.box.x, y: l.box.y }, g.dx, g.dy, 6);
        else this.dragFrom({ x: l.box.x + l.box.w, y: l.box.y + l.box.h }, g.dw, g.dh, 6);
        break;
      }
      case "edgeMenu": {
        if (this.selectedEdge !== g.id) this.click(this.pointOnEdge(g.id));
        this.svg.dispatchEvent(new MouseEvent("contextmenu", { ...this.toClient(this.pointOnEdge(g.id)), button: 2, bubbles: true, cancelable: true }));
        const items = [...document.querySelectorAll<HTMLButtonElement>(".ctx-menu button")];
        const item = items.find((b) => b.textContent === (g.label === "Reset Position" ? "Reset Route" : g.label)); // its name before v0.15.0
        if (!item) throw new Error(`the line menu has no "${g.label}" (it shows: ${items.map((b) => b.textContent).join(", ") || "no menu"}); Reset Route is offered only for a line with a stored route, label layout or snap points`);
        item.click();
        break;
      }
      case "labelMenu": {
        if (this.selectedEdge !== g.id) this.click(this.pointOnEdge(g.id));
        const l = this.labelOf(g.id);
        if (!l) throw new Error(`no adjustable label on ${g.id}`);
        this.svg.dispatchEvent(new MouseEvent("contextmenu", { ...this.toClient({ x: l.box.x, y: l.box.y }), button: 2, bubbles: true, cancelable: true }));
        const text = g.action === "reset" ? "Reset Position and Size" : "Wrap Text";
        const item = [...document.querySelectorAll<HTMLButtonElement>(".ctx-menu button")].find((b) => b.textContent === text);
        if (!item) throw new Error(`the label menu has no "${text}"`);
        item.click();
        break;
      }
      case "inlineRename": {
        const p = this.pointOn(g.id, true);
        this.click(p);
        this.click(p);
        const ed = this.editor;
        if (!ed) throw new Error(`the inline editor did not open for ${g.id}`);
        this.typeInto(ed, g.text);
        await this.endInline(ed, g.commit ? "enter" : "escape");
        break;
      }
      case "property": this.tools.setField(g.field, g.value); break;
      case "hover": {
        if (g.id === undefined) { this.svg.dispatchEvent(new PointerEvent("pointerleave", { pointerId: 7 })); break; }
        const p = this.drawn.routes.has(g.id) && !this.scene.get(g.id) ? this.pointOnEdge(g.id) : this.pointOn(g.id);
        this.svg.dispatchEvent(new PointerEvent("pointermove", { ...this.toClient(p), buttons: 0, pointerId: 7, bubbles: true }));
        break;
      }
      case "find": {
        this.openFind();
        const f = this.findBox!;
        if (f.input.value !== g.query) {
          f.input.value = g.query;
          f.input.dispatchEvent(new Event("input", { bubbles: true }));
        }
        for (let i = 0; i < (g.presses ?? 0); i++) f.input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
        break;
      }
      case "flush": this.ia.flushNudge(); break;
    }
  }

  // ---- metrics and export ----------------------------------------------------------------

  /** Draws the scene again (a view option such as line hops changed). */
  redraw(): void { this.built = undefined; this.repaint(); }

  /** The route of a line as it is on the screen, after every drawing pass (issue 873). */
  drawnRoute(id: string): readonly Pt[] | undefined { return this.drawn.routes.get(id); }

  /** The bar problems of the drawing as it is on the screen (D217): counted on the drawn routes, with no second draw. */
  drawnBar(): BarResult | undefined { return this.vm ? barProblems(this.vm, absoluteBoxes(this.vm, this.rel), this.drawn.routes, this.drawn.labels, { sequence: this.vm.kind === "sequence" }) : undefined; }

  /** The line crossings of the current drawing, for the lint (D148). */
  /** The routing intents the auto-routed lines fail, named by their labels (issue 682). */
  intentFailures(): IntentFailureReport[] {
    const byId = new Map((this.vm?.edges ?? []).map((e) => [e.id, e] as const));
    return this.drawn.intentFailures.map((f) => { const e = byId.get(f.edge); return { edge: f.edge, name: e?.label?.replace(/\s+/g, " ") ?? (e ? `\u00ab${e.style}\u00bb` : f.edge), failed: f.failed }; });
  }
  crossingPairs(): ReturnType<typeof crossingPairs> { return this.vm ? crossingPairs(this.vm, this.drawn.routes) : []; }

  getMetrics(): Metrics {
    const vm = this.vm;
    const empty: Metrics = {
      nodes: [], edges: [], overlaps: 0, overflows: 0, outsideParent: 0, nodesOverCompartments: 0, diagonalSegments: 0, edgesThroughEndNodes: 0, labelsOverEndNodes: 0, labelsOnOwnEdge: 0, labelsOverNodes: 0, labelsOverLabels: 0, edgeOverlaps: 0, edgeCrossings: 0, crossingPairs: [], userLabelsOverNodes: 0, userLabelsOffCanvas: 0,
      portsOffBorder: 0, descriptions: true, quickBar: [], connectHandles: 0, reconnectHandles: 0, selected: [], menu: [], selectedNamed: 0, handles: 0, routeHandles: 0, labelHandles: 0, inheritedNodes: 0, palette: [], paletteSearch: "", properties: { visible: false, fields: {} }, inlineEditor: false, snap: this.ia.snapping, helperLines: this.ia.helperLines, guides: 0, theme: themeOf(), focusable: this.svg.tabIndex >= 0, zoom: this.view.k, ...this.viewMetrics(),
    };
    if (!vm) return empty;
    const abs = absoluteBoxes(vm, this.currentRel());
    const nodes = vm.nodes.flatMap((n) => {
      const b = abs.get(n.id);
      if (!b) return [];
      const g = this.world.querySelector(`g[data-node="${CSS.escape(n.id)}"]`);
      const text = g ? [...g.querySelectorAll("text")].map((t) => t.textContent ?? "").join(" | ") : "";
      return [{ id: n.id, x: b.x, y: b.y, w: b.w, h: b.h, shape: n.shape, text, ...(n.inherited ? { inherited: true } : {}), ...(g?.querySelector(":scope > title") ? { tooltip: g.querySelector(":scope > title")!.textContent ?? "" } : {}), ...(n.parent !== undefined ? { parent: n.parent } : {}), ...(n.attachedTo !== undefined ? { attachedTo: n.attachedTo } : {}) }];
    });
    // Text wider than its node: measured on the real rendering.
    let overflows = 0;
    for (const g of this.world.querySelectorAll<SVGGElement>("g[data-node]")) {
      const box = abs.get(g.getAttribute("data-node") ?? "");
      if (!box || g.getAttribute("data-shape") === "port") continue;
      for (const t of g.querySelectorAll<SVGTextElement>("text")) if (t.getBBox().width > box.w + 0.5) overflows++;
    }
    const selected = [...this.ia.selection, ...this.lassoEdges, ...(this.selectedEdge !== undefined ? [this.selectedEdge] : [])];
    const named = selected.filter((id) => (this.world.querySelector(`g[data-node="${CSS.escape(id)}"]`)?.getAttribute("aria-label") ?? "").length > 0).length;
    const edges = vm.edges.map((e) => ({ id: e.id, source: e.source, target: e.target, style: e.style, ...(e.label !== undefined ? { label: e.label } : {}), ...(e.order !== undefined ? { order: e.order } : {}), ...(e.unordered ? { unordered: true } : {}), ...(this.drawn.labels.has(e.id) && e.label !== undefined ? { labelBox: { ...this.drawn.labels.get(e.id)! }, labelLines: this.drawn.labelLines.get(e.id) ?? [e.label], ...(this.drawn.laidOut.has(e.id) ? { labelLaidOut: true } : {}) } : {}), points: (this.drawn.routes.get(e.id) ?? []).map((p) => ({ x: p.x, y: p.y })) }));
    return {
      nodes, edges, overlaps: countOverlaps(vm, abs), overflows, outsideParent: countOutsideParent(vm, abs), nodesOverCompartments: countOverCompartments(vm, abs, this.measure),
      ...checkEdges(vm, abs, this.drawn.routes, this.drawn.labels, this.drawn.laidOut),
      selected, selectedLines: [...this.lassoEdges], menu: [...document.querySelectorAll(".ctx-menu button")].map((b) => b.textContent ?? ""), selectedNamed: named, handles: this.overlay.querySelectorAll("[data-handle]").length, routeHandles: this.overlay.querySelectorAll("[data-route-handle]").length, labelHandles: this.overlay.querySelectorAll("[data-label-handle]").length, inheritedNodes: this.world.querySelectorAll('g[data-inherited="true"]').length,
      focusable: this.svg.tabIndex >= 0, zoom: this.view.k, viewOptions: this.viewOptionMetrics(), ...this.viewMetrics(), ...this.tools.state(), ...this.connectMetrics(), inlineEditor: this.editor !== undefined, ...this.inlineMetrics(), snap: this.ia.snapping, helperLines: this.ia.helperLines, guides: this.overlay.querySelectorAll("[data-guide]").length, ...this.dropMetrics(), descriptions: this.vm?.descriptions !== false, ...(this.vm?.legend ? { legend: legendEntries(this.vm).nodes.map((n) => n.label).concat(legendEntries(this.vm).edges.map((e) => e.label)) } : {}), theme: themeOf(),
    };
  }

  private dropMetrics(): Pick<Metrics, "dropFeedback"> | Record<string, never> {
    const f = this.dropFb;
    if (!f) return {};
    return { dropFeedback: { valid: [...f.valid], invalid: [...f.invalid], ...(f.hover !== undefined ? { hover: f.hover } : {}) } };
  }

  /** The toolbar toggles (D111): kept by the host page with the view; the renderer applies them. */
  setSnap(on: boolean): void { this.ia.setSnap(on); }
  setHelperLines(on: boolean): void { this.ia.setHelperLines(on); if (!on) { this.guides = undefined; this.repaintOverlay(); } }

  private inlineMetrics(): Pick<Metrics, "inline" | "paletteGhost"> {
    const e = this.editor;
    return { ...(e ? { inline: { value: e.value, ...(e.error !== undefined ? { error: e.error } : {}), purpose: e.purpose } } : {}), ...(this.pg ? { paletteGhost: { kind: this.pg.kind, name: this.pg.name, placed: this.pg.placed } } : {}) };
  }

  /** Where the quick bar sits and where the ghost line ends, in canvas coordinates (a test measure: they match). */
  private quickAnchor(): Pick<Metrics, "quickAnchor"> | Record<string, never> {
    const q = this.quick;
    if (!q) return {};
    const sr = this.svg.getBoundingClientRect(), br = q.el.getBoundingClientRect();
    const cv = (cx: number, cy: number) => ({ x: (cx - sr.left - this.view.x) / this.view.k, y: (cy - sr.top - this.view.y) / this.view.k });
    return { quickAnchor: { bar: cv(br.left - QUICK_GAP, br.top), ghostEnd: { x: q.at.x, y: q.at.y } } };
  }

  private connectMetrics(): Pick<Metrics, "ghost" | "quickBar" | "connectHandles" | "reconnectHandles"> {
    const g = this.cg;
    const ghost = g && this.overlay.querySelector("[data-ghost]") ? { points: (this.overlay.querySelector("[data-ghost]")?.getAttribute("d") ?? "").split(/[ML]/).filter(Boolean).length, ...(g.target !== undefined ? { target: g.target } : {}), ...(g.invalid !== undefined ? { invalid: g.invalid } : {}) } : undefined;
    return { ...(ghost ? { ghost } : {}), quickBar: this.quick ? this.quick.items : [], ...this.quickAnchor(), connectHandles: this.overlay.querySelectorAll("[data-connect-handle]").length, reconnectHandles: this.overlay.querySelectorAll("[data-reconnect-handle]").length };
  }

  toSvgString(theme: PngTheme, o: { markers?: boolean } = {}): string {
    if (!this.vm) return "";
    const palette = theme === "editor-dark" ? DARK_PALETTE : LIGHT_PALETTE;
    const rel = this.currentRel();
    const r = buildSvg(this.vm, rel, this.measure, { palette }, { routes: this.layoutRoutes, selected: theme === "light" ? new Set<string>() : this.selectedSet() });
    if (theme !== "light") {
      const { boxes, handles } = this.selectionBoxes();
      r.content += overlaySvg(boxes, handles, undefined, { palette }) + this.edgeHandles({ palette }) + this.connectOverlay({ palette });
    }
    // The markers are part of what the editor shows, not of the diagram: only the editor screenshot asks for them.
    if (o.markers) r.content += markerSvg(this.markerSpecs(), 1, palette);
    return wrapStandalone(r, { palette }, { title: diagramName(this.vm), desc: diagramDescription(this.vm) }).svg;
  }

  /** Round a world coordinate onto the grid (for tests and tooling). */
  static snap(v: number): number { return snap(v); }
}

/** A keyboard mode in place of a drag (D194): the item it acts on, the choices Tab steps through (a container id, "" for the diagram\u2019s top level), and the offset the arrows built up. */
interface KeyMode { kind: Exclude<ModeKind, "browse">; id: string; list: string[]; i: number; dx: number; dy: number; horizontal?: boolean }

interface ConnGesture {
  /** A new line from a node, or a line's end being moved. */
  kind: "connect" | "reconnect";
  /** The node the line leaves; for a reconnect, the node at the end that stays. */
  source: string;
  relation: ConnectRelation | "flow" | undefined;
  /** The side a quick-connect handle leaves from. */
  side?: Side;
  start: Pt;
  at: Pt;
  down: boolean;
  moved: boolean;
  /** Started by a click with a palette tool: a click without a drag keeps the line waiting for a second click. */
  sticky?: boolean;
  /** The node under the pointer when it may be the end, and why it may not when it cannot. */
  target?: string;
  invalid?: string;
  edge?: string;
  end?: "source" | "target";
  /** A Sequence View lifeline handle: the height on the lifeline the message starts at (issue 680). */
  ly?: number;
}

type LineGesture =
  | { kind: "seg"; id: string; i: number; start: Pt; base: Pt[]; src: Box; tgt: Box; moved: boolean; out?: Pt[]; snap?: EdgeSnaps | undefined }
  | { kind: "bend"; id: string; k: number; start: Pt; base: Pt[]; src: Box; tgt: Box; moved: boolean; out?: Pt[]; snap?: EdgeSnaps | undefined }
  | { kind: "lmove" | "lresize"; id: string; start: Pt; box: Box; pts: Pt[]; sized: boolean; cur?: LabelLayout; moved: boolean; out?: LabelLayout };

const ALIGN_BY_COMMAND: Record<AlignCommand, { align?: AlignMode; distribute?: DistributeMode; arrange?: ArrangeMode; size?: SameSizeMode }> = {
  alignLeft: { align: "left" }, alignRight: { align: "right" }, alignTop: { align: "top" }, alignBottom: { align: "bottom" },
  alignCenter: { align: "center" }, alignMiddle: { align: "middle" },
  distributeHorizontal: { distribute: "horizontal" }, distributeVertical: { distribute: "vertical" },
  arrangeRow: { arrange: "row" }, arrangeColumn: { arrange: "column" }, arrangeGrid: { arrange: "grid" },
  sameWidth: { size: "width" }, sameHeight: { size: "height" }, sameSize: { size: "both" },
};
const GROUPING: ReadonlySet<string> = new Set<GroupCommand>(["groupLayout", "addToGroup", "removeFromGroup", "ungroup", "renameGroup", "setGroupLayout", "setLayoutStrategy"]);
const VISIBILITY: ReadonlySet<string> = new Set<VisibilityCommand>(["hide", "fade", "unfade", "pin", "unpin", "showHidden", "hideContent", "showValuedContent", "resetContent", "filter", "expose", "displayPaths", "toggleIcons", "toggleInherited", "selectSameKind", "selectSameOwner"]);

const ALIGN_ITEMS: { label: string; action: AlignCommand }[] = [
  { label: "Align Left", action: "alignLeft" }, { label: "Align Right", action: "alignRight" }, { label: "Align Top", action: "alignTop" },
  { label: "Align Bottom", action: "alignBottom" }, { label: "Align Center", action: "alignCenter" }, { label: "Align Middle", action: "alignMiddle" },
  { label: "Distribute Horizontally", action: "distributeHorizontal" }, { label: "Distribute Vertically", action: "distributeVertical" },
  { label: "Arrange in Row", action: "arrangeRow" }, { label: "Arrange in Column", action: "arrangeColumn" }, { label: "Arrange in Grid", action: "arrangeGrid" },
  { label: "Same Width", action: "sameWidth" }, { label: "Same Height", action: "sameHeight" }, { label: "Same Size", action: "sameSize" },
];
const isAlign = (a: string): a is AlignCommand => a in ALIGN_BY_COMMAND;
const FREE_DIAGRAMS = new Set(["general", "interconnection", "requirements"]);
/** Whether two routes are the same line, to a rounding. */
const samePoints = (a: readonly Pt[], b: readonly Pt[]): boolean => a.length === b.length && a.every((p, i) => Math.abs(p.x - b[i]!.x) < 0.02 && Math.abs(p.y - b[i]!.y) < 0.02);
type MenuAction = "resetPosition" | "duplicate" | "redefine" | "addItem" | "setDirection" | "addTransition" | `stateAction:${string}` | "relate" | "remove" | "relink" | "deleteModel" | "rename" | "goto" | "openInside" | "goUp" | "shownIn" | "description" | "addToSelection" | "removeFromSelection" | "addBend" | "labelReset" | "labelWrap" | `mode:${KeyMode["kind"]}` | NodeCommand | `compartment:${string}` | AlignCommand;

/** `light`, `dark` or `hc`, from the classes VS Code puts on the webview body. */
function themeOf(): string {
  const c = document.body.classList;
  return c.contains("vscode-high-contrast") || c.contains("vscode-high-contrast-light") ? "hc" : c.contains("vscode-light") ? "light" : "dark";
}

/** Gap between the end of the ghost line and the quick bar, in px. */
const QUICK_GAP = 6;

const closeMenu = (): void => document.querySelector(".ctx-menu")?.remove();

/** The row of a node that stands for the element `ref`. */
function rowOf(n: VmNode | undefined, ref: string): NonNullable<NonNullable<VmNode["compartments"]>[number]["rows"]>[number] | undefined {
  return n?.compartments?.flatMap((c) => Object.values(c.rows ?? {})).find((x) => x.qualifiedName === ref);
}

/** The row that `ref` became: the element was renamed when the compartment has as many lines as before and only this line has another name. */
function renamedRow(before: VmNode | undefined, now: VmNode | undefined, ref: string): ReturnType<typeof rowOf> {
  const c = before?.compartments?.find((x) => Object.values(x.rows ?? {}).some((r) => r.qualifiedName === ref));
  const next = c && now?.compartments?.find((x) => x.title === c.title);
  if (!c?.rows || !next?.rows || next.lines.length !== c.lines.length) return undefined;
  const at = Object.keys(c.rows).map(Number).find((i) => c.rows![i]!.qualifiedName === ref)!, row = next.rows[at];
  // A row is told by the name of its element; a state action or transition without a name by its text (#1041), or an edit of the list would pass for a change of this row.
  const same = (i: number): boolean => {
    const a = c.rows![i], b = next.rows![i];
    return a?.props.name === b?.props.name && (!a || a.props.name !== undefined || c.lines[i] === next.lines[i]);
  };
  return row && row.props.kind === c.rows[at]!.props.kind && c.lines.every((_, i) => i === at || same(i)) ? row : undefined;
}

/** What a screen reader says for a selected row: kind and name, or the text of the line for an element without a name. */
function spokenRow(row: NonNullable<ReturnType<typeof rowOf>>, n: VmNode): string {
  if (row.props.name !== undefined) return `${row.props.kind} ${row.props.name}`;
  const c = n.compartments?.find((x) => Object.values(x.rows ?? {}).includes(row));
  const at = Object.keys(c?.rows ?? {}).find((i) => c!.rows![Number(i)] === row);
  const line = at !== undefined ? c!.lines[Number(at)]! : "";
  return row.props.kind === "transition" ? `transition ${line.replace(" \u2192 ", " to ")}` : line.replace(" / ", " ") || row.props.kind;
}

function hit(scene: Scene, p: Pt): string | undefined {
  for (let i = scene.items.length - 1; i >= 0; i--) {
    const it = scene.items[i]!;
    const s = it.owner !== undefined ? 3 : 0;
    if (p.x >= it.abs.x - s && p.x <= it.abs.x + it.abs.w + s && p.y >= it.abs.y - s && p.y <= it.abs.y + it.abs.h + s) return it.id;
  }
  return undefined;
}

/** The size and look of the palette ghost of a kind: a control node is its fixed small shape, others a box sized for the keyword and the name. */
function ghostBox(kind: string, name: string, measure: Measure): { w: number; h: number; rx: number; keyword?: string; control?: boolean } {
  if (UNNAMED_KINDS.has(kind)) {
    const shape = kind === "start" || kind === "done" ? kind : kind === "fork" || kind === "join" ? "fork" : "decision";
    const c = describeBox({ id: "ghost", shape, label: "", resolved: true }, measure);
    return { w: c.w, h: c.h, rx: 0, control: true };
  }
  const shape = kind === "action" ? "action" : kind === "state" ? "state" : kind.endsWith(" def") ? "definition" : "usage";
  const keyword = `\u00ab${kind}\u00bb`;
  const c = describeBox({ id: "ghost", shape, keyword, label: name, resolved: true }, measure);
  return { w: c.w, h: c.h, rx: shape === "definition" ? 0 : shape === "state" ? 16 : 10, keyword };
}
