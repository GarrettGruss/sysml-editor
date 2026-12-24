/** Entry point of the diagram webview bundle (`dist/webview/diagram.js`). */
import { PageTurns } from "../../diagram/selection-turns.js";
import { exportBox, exportHighlight } from "./export-map.js";
import { Highlighter, bindHighlighter, domEnv } from "../shared/highlight.js";
import { announcer } from "../shared/announce.js";
import ELK from "elkjs/lib/elk.bundled.js";
import type { DiagramEdit, HostToWebview, InsideState, NodeBox, PngTheme, WebviewToHost } from "../../diagram/protocol.js";
import type { ViewModel } from "../../diagram/view-model.js";
import { FONT_FAMILY, FONT_SIZE, SMALL_SIZE, type Measure, type TextStyle } from "./geometry.js";
import { layoutDiagram, type ElkLike } from "./layout.js";
import { wholeLayout } from "./auto-layout.js";
import { placeGroups } from "./group-placement.js";
import { drawnSelectionEdges } from "./drawn-routes.js";
import { layoutSelection } from "./selection-layout.js";
import { showMenu } from "./menu.js";
import { fitPath, renderStrip } from "./path-strip.js";
import type { VisibilityCommand } from "../../ui-gestures.js";
import { SvgRenderer, type View } from "./renderer.js";
import { hopsEnabled, setHopsEnabled } from "./crossings.js";
import { exportBackground, mergeCandidates } from "./svg.js";
import { Panels, userView, type PanelSide, type PanelView } from "./panels.js";
import { showShortcuts } from "./shortcuts.js";
import { editWords, type EditWords } from "../../diagram/spoken.js";

interface VsCodeApi {
  postMessage(m: WebviewToHost): void;
  getState(): PanelState | undefined;
  setState(s: PanelState): void;
}
/** What the panel keeps with the open diagram view: the pan and zoom, the snap and helper-line toggles (D111) and the visibility and width of the palette and Properties (D199). */
interface PanelState extends PanelView { view?: View; snap?: boolean; helpers?: boolean; hops?: boolean; zoomDetail?: boolean; focus?: boolean }
declare function acquireVsCodeApi(): VsCodeApi;

const vscode = acquireVsCodeApi();
const post = (m: WebviewToHost) => vscode.postMessage(m);
// The one live region of the page (D195). The host keeps the last text for `sysml_ui_state`.
const live = announcer();
live.onSaid((text) => post({ type: "announced", text }));
const highlighter = new Highlighter(domEnv((t) => (t.node !== undefined ? document.querySelector(`g[data-node="${CSS.escape(t.node)}"]`) : t.selector !== undefined ? document.querySelector(t.selector) : null)), (text) => live.say(text, true));
bindHighlighter(highlighter, document.body);
const fail = (e: unknown) => post({ type: "error", message: e instanceof Error ? `${e.message}\n${e.stack ?? ""}` : String(e) });
window.addEventListener("error", (e) => fail(e.error ?? e.message));
window.addEventListener("unhandledrejection", (e) => fail(e.reason));
// `ready` goes out before anything else can fail: messages are delivered after this script has run, so
// the listener registered below still sees the first render, and an error in set-up is reported rather than silent.
post({ type: "ready" });
let generation: number | undefined;
/** The last `inside` message of the host (path, markers, Go Up, unsaved); the strip and the markers draw from it. */
let insideState: InsideState = { markers: [], path: [], canGoUp: false, unsaved: false };

/**
 * The strip above the canvas: path, Go Up, Open Inside and the unsaved notice. The canvas, toolbar and panels start below it (`--strip-h`).
 * It is there from the start, empty until the host has sent the state after the first drawing, so the drawing does not jump.
 */
const strip = document.createElement("div");
strip.className = "drill-strip";
document.body.append(strip);
let stripH = 0;
function measureStrip(): void {
  const h = strip.offsetHeight, dy = h - stripH;
  if (!dy) return;
  stripH = h;
  document.documentElement.style.setProperty("--strip-h", `${h}px`);
  renderer.canvasMoved(dy);
}
/**
 * What the host said Open Inside does for a node (#1033). Until it answers for the node now selected, the button stays as it was, so that it
 * neither flickers nor loses the focus in the moment between a new selection and the answer.
 */
let openable: { node: string; can: boolean; why?: string } | undefined;
let lastCan = true;
function refreshStrip(): void {
  const had = strip.contains(document.activeElement);
  const single = renderer.singleNode();
  const known = single !== undefined && openable?.node === single ? openable : undefined;
  const can = single !== undefined && (known ? known.can : lastCan);
  if (single !== undefined) lastCan = can;
  renderer.setOpenable(known ? { node: known.node, can: known.can } : undefined);
  renderStrip(strip, { state: insideState, canOpenInside: can, ...(known && !known.can && known.why ? { insideWhy: known.why } : {}) }, {
    openLevel: (index) => post({ type: "openLevel", index }),
    goUp: () => post({ type: "goUp" }),
    openInside: () => post({ type: "openInside" }),
    save: () => post({ type: "saveDiagram" }),
  });
  measureStrip();
  // The focused button went away (Save) or can no longer be used: the canvas takes the focus.
  const now = document.activeElement;
  if (had && (!strip.contains(now) || (now instanceof HTMLButtonElement && now.disabled))) renderer.svg.focus({ preventScroll: true });
}
window.addEventListener("resize", () => { fitPath(strip); measureStrip(); });

const ctx = document.createElement("canvas").getContext("2d")!;
const measure: Measure = (text: string, style: TextStyle) => {
  const size = style === "small" ? SMALL_SIZE : FONT_SIZE;
  ctx.font = `${style === "italic" ? "italic " : ""}${style === "bold" ? "bold " : ""}${size}px ${FONT_FAMILY}`;
  return ctx.measureText(text).width;
};

const elk = new ELK() as unknown as ElkLike;
const saved = vscode.getState();
let lastCrossings: string | undefined;
/** The diagram edits sent and not yet answered, oldest first, in words: the host answers each one in turn. Named when sent, as a removed node is gone afterwards. */
const sentEdits: (EditWords | undefined)[] = [];
/** Send a diagram edit. `silent`: made for an agent, so its result is not said. */
function sendEdit(edit: DiagramEdit, gen = generation, silent = false): void {
  sentEdits.push(current && !silent ? editWords(current, edit, renderer.ia.selection) : undefined);
  post({ type: "edit", edit, ...(gen !== undefined ? { generation: gen } : {}) });
}
const turns = new PageTurns();
/** The host has the edit of an open field. */
let drafted = false;
const renderer = new SvgRenderer(document.body, measure, {
  onView: (view) => vscode.setState({ ...vscode.getState(), view }),
  onEdit: (edit: DiagramEdit) => sendEdit(edit),
  onSelection: (ids, part) => { post({ type: "selection", ids, ...part, ...turns.report() }); refreshStrip(); },
  onOpenInside: (id) => post({ type: "openInside", ...(id !== undefined ? { id } : {}) }),
  onGoUp: () => post({ type: "goUp" }),
  onRelation: (row) => {
    if (row.diagram !== undefined || row.table !== undefined) return post({ type: "openShown", qualifiedName: row.qualifiedName, ...(row.diagram !== undefined ? { diagram: row.diagram } : {}), ...(row.itemId !== undefined ? { itemId: row.itemId } : {}), ...(row.table !== undefined ? { table: row.table } : {}) });
    if (row.id === undefined) return post({ type: "openRelation", qualifiedName: row.qualifiedName, ...(row.within !== undefined ? { within: row.within } : {}) });
    // The other end is on this diagram: select it, in view, and tell the host as a click would. The panel is drawn again without this row, so the canvas takes the focus.
    const id = row.id;
    turns.notByUser(() => renderer.select([id], true, true));
    post({ type: "selection", ids: [id], ...turns.report() });
    refreshStrip();
  },
  onHover: (id) => hoverReport(id),
  onRelink: (id) => post({ type: "relink", id }),
  onNodeCommand: (command, id, ids, arg) => post({ type: "nodeCommand", command, ...(id !== undefined ? { id } : {}), ids, ...(arg !== undefined ? { arg } : {}) }),
  onDrop: (names, at) => post({ type: "dropElements", names, ...(at ? { x: at.x, y: at.y } : {}) }),
  onDropRows: (handles, at) => post({ type: "dropTreeRows", handles, x: at.x, y: at.y }),
  onModel: (intent) => post({ type: "model", intent, ...(generation !== undefined ? { generation } : {}) }),
  onDraft: (intent) => {
    if (intent === undefined && !drafted) return;
    drafted = intent !== undefined;
    post({ type: "draft", ...(intent ? { intent } : {}) });
  },
  suggest: (id, query) => new Promise((resolve) => {
    const requestId = ++suggestId;
    suggestions.set(requestId, resolve);
    post({ type: "typeSuggestions", requestId, id, query });
  }),
  checkName: (req) => new Promise((resolve) => {
    const requestId = ++suggestId;
    nameChecks.set(requestId, resolve);
    // No answer (the host is busy or the panel was reloaded): the input goes on without a verdict; the host checks again when it writes.
    setTimeout(() => { if (nameChecks.delete(requestId)) resolve({}); }, 2000);
    post({ type: "nameCheck", requestId, ...req });
  }),
});
refreshStrip();

// What the page says while it waits and when there is nothing to draw (D201). Both sit over the canvas and let the pointer through (a drop still lands).
const loading = document.createElement("div");
loading.className = "canvas-status loading";
loading.textContent = "Laying out\u2026";
loading.hidden = true;
const emptyNote = document.createElement("div");
emptyNote.className = "canvas-status empty";
emptyNote.hidden = true;
document.body.append(loading, emptyNote);
let drawn = false;
/** "Laying out\u2026" shows when nothing is drawn this long after the page loaded (TBR): the wait for the model counts as well as the layout. */
const LOADING_MS = 160;
setTimeout(() => {
  if (drawn) return;
  loading.hidden = false;
  live.say(loading.textContent ?? "");
}, LOADING_MS);
function emptyText(): string {
  return "This diagram is empty. Drag elements from the model tree or choose a tool in the palette. "
    + (panels.hidden("palette") ? "The palette is hidden: press the Palette button to show it. " : "")
    + "With the keyboard, choose a tool in the palette, then press Enter on the canvas to place it.";
}
function refreshEmpty(): void {
  const none = drawn && current !== undefined && current.nodes.length === 0;
  emptyNote.hidden = !none;
  if (none) emptyNote.textContent = emptyText();
}

// The palette and Properties: hide, show and resize; the choices are view state (D199).
const panelButtons = new Map<PanelSide, HTMLButtonElement>();
const panels = new Panels({ palette: renderer.tools.palette, props: renderer.tools.props }, document.body, {
  get: () => vscode.getState() ?? {},
  save: (view, fromUser) => {
    const { paletteHidden: _a, propsHidden: _b, paletteW: _c, propsW: _d, ...rest } = vscode.getState() ?? {};
    vscode.setState({ ...rest, ...view });
    if (!fromUser) post({ type: "panels", view: userView(view) });
  },
  changed: () => {
    for (const [side, b] of panelButtons) b.setAttribute("aria-pressed", String(!panels.hidden(side)));
    renderer.tools.dockNotice();
    refreshEmpty();
    renderer.panelsChanged();
  },
  focusCanvas: () => renderer.svg.focus({ preventScroll: true }),
});
let closeShortcuts: (() => void) | undefined;
function openShortcuts(): void {
  closeShortcuts?.();
  closeShortcuts = showShortcuts(document.body, (back) => { closeShortcuts = undefined; (back ?? renderer.svg).focus({ preventScroll: true }); });
}
renderer.onShortcuts = openShortcuts;
const nameChecks = new Map<number, (r: { problem?: string; suggested?: string }) => void>();
let suggestId = 0;
/** Hover reports are throttled (leading edge, then at most one per 100 ms); the last state always goes out. */
const HOVER_MS = 100;
let hoverSent = Date.now() - HOVER_MS;
let hoverTimer: ReturnType<typeof setTimeout> | undefined;
let hoverNow: string | undefined;
function hoverReport(id: string | undefined): void {
  hoverNow = id;
  if (hoverTimer !== undefined) return;
  const wait = Math.max(0, hoverSent + HOVER_MS - Date.now());
  hoverTimer = setTimeout(() => {
    hoverTimer = undefined;
    hoverSent = Date.now();
    post({ type: "hover", ...(hoverNow !== undefined ? { id: hoverNow } : {}) });
  }, wait);
}
const suggestions = new Map<number, (items: { name: string; qualifiedName: string; library: boolean }[]) => void>();
let first = true;
let queue: Promise<void> = Promise.resolve();
let current: ViewModel | undefined;
/** Where every node was last drawn (relative to its parent): a node the host has not stored a position for yet keeps it across re-renders. */
let lastBoxes = new Map<string, { x: number; y: number; w: number; h: number }>();

function withKnownPositions(vm: ViewModel): ViewModel {
  return {
    ...vm,
    nodes: vm.nodes.map((n) => {
      const k = lastBoxes.get(n.id);
      if (!k || n.geometry?.x !== undefined || n.geometry?.y !== undefined) return n;
      return { ...n, geometry: { ...n.geometry, x: k.x, y: k.y } };
    }),
  };
}

async function render(vm: ViewModel, gen: number): Promise<void> {
  renderer.ia.flushNudge();
  current = vm;
  const t0 = performance.now();
  const layout = await layoutDiagram(withKnownPositions(vm), elk, measure);
  const t1 = performance.now();
  turns.notByUser(() => renderer.render(vm, layout));
  drawn = true;
  loading.hidden = true;
  refreshEmpty();
  refreshStrip(); // the selected node may have gone
  generation = gen;
  {
    // Posted only when the crossings changed, so a render that moves nothing sends the host nothing.
    const pairs = renderer.crossingPairs(), intents = renderer.intentFailures();
    const bar = renderer.drawnBar();
    const key = (bar ? `${JSON.stringify(bar.problems)}@${bar.width}x${bar.height}` : "") + pairs.map((p) => `${p.aId}|${p.bId}|${p.x}|${p.y}`).join(";") + "#" + intents.map((f) => `${f.edge}:${f.failed.map((x) => `${x.intent}=${x.shortfall}`).join(",")}`).join(";");
    if (key !== lastCrossings) { lastCrossings = key; post({ type: "crossings", edgeCrossings: pairs.length, pairs, intents, ...(bar ? { bar } : {}) }); }
  }
  lastBoxes = new Map([...layout.boxes].map(([id, b]) => [id, { x: b.x, y: b.y, w: b.w, h: b.h }]));
  if (first) {
    first = false;
    if (saved?.view) renderer.setView(saved.view);
    else renderer.fitOnOpen();
    post({ type: "rendered", layoutMs: Math.round(t1 - t0), renderMs: Math.round(performance.now() - t1) });
  }
  if (layout.placed.size) {
    const nodes: NodeBox[] = [...layout.placed].map((id) => ({ id, ...layout.boxes.get(id)! }));
    // A flow drawn on its succession's line stores no route of its own, so it stays merged (issue 248).
    const merged = mergeCandidates(vm);
    // The routes as drawn, not the layout's own: the file and `sysml_read_diagram` must hold the line on the screen (issue 873).
    const edges = [...layout.routes].filter(([id]) => !merged.has(id) && vm.edges.some((e) => e.id === id)).map(([id, points]) => ({ id, points: (renderer.drawnRoute(id) ?? points).map((p) => ({ x: p.x, y: p.y })) }));
    post({ type: "layoutChanged", nodes, edges });
  }
}

/** Whether the node or a node that holds it is one of `ids`. */
function inSelection(vm: ViewModel, id: string, ids: readonly string[]): boolean {
  for (let cur: string | undefined = id, i = 0; cur !== undefined && i < 100; i++) {
    if (ids.includes(cur)) return true;
    const n = vm.nodes.find((x) => x.id === cur);
    cur = n?.attachedTo ?? n?.parent;
  }
  return false;
}

/** Auto-layout: the selected nodes, or everything when none is selected, are laid out again and sent as one edit. `turn`: a stored direction may change when nothing meets the bar in it (an agent's layout; the user's own choice stays). */
async function autoLayout(whole = false, keepPlaced = false, turn = false): Promise<void> {
  const vm = current;
  if (!vm) return;
  const gen = generation;
  // A pinned node keeps its place (D111): it is not laid out as part of a selection, and the whole layout puts it back.
  // An agent layout also keeps the nodes placed by hand, unless asked to replace them (D217); the toolbar button replaces them.
  const pinned = new Set(vm.nodes.filter((n) => n.pinned || (keepPlaced && n.placed)).map((n) => n.id));
  const picked = renderer.ia.selection.filter((id) => !pinned.has(id));
  const part = whole || (renderer.ia.selection.length > 0 && picked.length === 0) ? undefined : await layoutSelection(vm, picked, lastBoxes, elk, measure);
  if (part) {
    sendEdit({ kind: "autoLayout", boxes: part.boxes, edges: drawnSelectionEdges(vm, lastBoxes, part, measure).filter((x) => !mergeCandidates(vm).has(x.id)), keptRoutes: part.keptRoutes, redrawnRoutes: part.redrawnRoutes, replaced: vm.nodes.filter((n) => n.placed && inSelection(vm, n.id, picked)).map((n) => n.id) }, gen, whole);
    return;
  }
  const keep = new Set([...pinned].filter((id) => lastBoxes.has(id)));
  const { boxes, edges, bar, strategy, direction, candidates, hand } = await wholeLayout(vm, lastBoxes, keep, elk, measure, { turn });
  sendEdit({ kind: "autoLayout", boxes, edges, ...(hand ? { keptRoutes: hand.kept } : {}), bar: { ...bar, strategy, candidates, ...(hand ? { routesKept: hand.kept.length, routesRedrawn: hand.redrawn, routesCrossings: hand.crossings, routesProblems: hand.problems } : {}) }, ...(direction ? { direction } : {}), replaced: vm.nodes.filter((n) => n.placed && !keep.has(n.id)).map((n) => n.id) }, gen, whole);
}

/** A change of the layout groups (D217): only the changed groups are laid out, where they stand (`group-placement.ts`), sent with the groups as one edit. */
async function layoutGroups(m: Extract<HostToWebview, { type: "layoutGroups" }>): Promise<void> {
  const vm = current;
  if (!vm) return;
  const gen = generation;
  const { groups: _old, ...rest } = vm;
  const next: ViewModel = { ...rest, ...(m.groups?.length ? { groups: m.groups } : {}) };
  // The arrangement of the whole diagram was chosen: everything but pinned nodes is laid out, as the toolbar's Auto-layout does.
  if (m.label === "Set Layout Strategy") {
    const { layoutStrategy: _s, ...plain } = next;
    const keep = new Set(vm.nodes.filter((n) => n.pinned && lastBoxes.has(n.id)).map((n) => n.id));
    const { boxes, edges, direction, hand } = await wholeLayout({ ...plain, ...(m.strategy ? { layoutStrategy: m.strategy } : {}) }, lastBoxes, keep, elk, measure);
    sendEdit({ kind: "groups", label: m.label, groups: m.groups, strategy: m.strategy ?? null, boxes, edges, ...(hand ? { keptRoutes: hand.kept, redrawnRoutes: hand.redrawn } : {}), ...(direction ? { direction } : {}), replaced: vm.nodes.filter((n) => n.placed && !keep.has(n.id)).map((n) => n.id) }, gen);
    return;
  }
  const { boxes, edges, replaced, keptRoutes, redrawnRoutes } = await placeGroups(vm.groups, next, lastBoxes, elk, measure);
  sendEdit({ kind: "groups", label: m.label, groups: m.groups, ...(m.strategy !== undefined ? { strategy: m.strategy } : {}), boxes, edges, replaced, keptRoutes, redrawnRoutes }, gen);
}

function toolbar(): void {
  const bar = document.createElement("div");
  bar.className = "toolbar";
  bar.setAttribute("role", "toolbar");
  bar.setAttribute("aria-label", "Diagram");
  const add = (label: string, title: string, fn: () => void) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = label;
    b.title = title;
    b.setAttribute("aria-label", title);
    b.addEventListener("click", () => { fn(); if (label !== "Find" && label !== "View") renderer.svg.focus({ preventScroll: true }); });
    bar.append(b);
  };
  const panelToggle = (side: PanelSide, label: string, title: string) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = label;
    b.title = title;
    b.setAttribute("aria-label", title);
    b.dataset.panel = side;
    b.setAttribute("aria-pressed", String(!panels.hidden(side)));
    b.addEventListener("click", () => panels.toggle(side));
    panelButtons.set(side, b);
    bar.append(b);
  };
  panelToggle("palette", "Palette", "Palette: show or hide it (the command Diagram: Toggle Palette can have a key)");
  panelToggle("props", "Properties", "Properties: show or hide the panel (the command Diagram: Toggle Properties can have a key)");
  add("Fit", "Fit diagram to window", () => renderer.fit());
  add("Find", "Find a node by its label (Ctrl+F)", () => renderer.openFind());
  add("+", "Zoom in", () => renderer.zoomBy(1.25));
  add("\u2212", "Zoom out", () => renderer.zoomBy(0.8));
  const lasso = document.createElement("button");
  lasso.type = "button";
  lasso.textContent = "Lasso";
  lasso.title = "Lasso select: drag a loop on empty canvas to select every node and line it touches (Alt-drag does the same; Shift adds, Esc cancels)";
  lasso.setAttribute("aria-label", lasso.title);
  lasso.setAttribute("aria-pressed", "false");
  lasso.setAttribute("data-testid", "tb-lasso");
  lasso.addEventListener("click", () => { renderer.setLassoMode(!renderer.lassoOn); renderer.svg.focus({ preventScroll: true }); });
  renderer.onLassoModeChange = (on) => { lasso.setAttribute("aria-pressed", String(on)); lasso.classList.toggle("active", on); };
  bar.append(lasso);
  add("Auto-layout", "Auto-layout: arrange the selected elements again (all of them when none is selected)", () => void autoLayout().catch(fail));
  add("Direction", "Cycle the layout direction (down, right, up, left); use Auto-layout to apply it", () => {
    const k = current?.kind;
    const cur = current?.layoutDirection ?? (k === "actionFlow" || k === "stateTransition" ? "down" : "right");
    sendEdit({ kind: "style", layoutDirection: cur === "down" ? "right" : cur === "right" ? "up" : cur === "up" ? "left" : "down" });
  });
  add("View", "View options: icons, inherited members, filter, expose a package, show hidden nodes", () => viewMenu(bar));
  const keys = document.createElement("button");
  keys.type = "button";
  keys.textContent = "Keys";
  keys.title = "Keyboard shortcuts of the diagram editor (?)";
  keys.setAttribute("aria-label", "Keys: keyboard shortcuts (?)");
  keys.addEventListener("click", openShortcuts);
  const toggle = (label: string, title: string, key: "snap" | "helpers", on: boolean, set: (on: boolean) => void) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = label;
    b.title = title;
    b.setAttribute("aria-label", title);
    b.dataset.toggle = key;
    const show = (v: boolean) => b.setAttribute("aria-pressed", String(v));
    show(on);
    b.addEventListener("click", () => {
      const next = b.getAttribute("aria-pressed") !== "true";
      show(next);
      set(next);
      vscode.setState({ ...vscode.getState(), [key]: next });
      renderer.svg.focus({ preventScroll: true });
    });
    bar.append(b);
  };
  toggle("Snap", "Snap to grid while moving and resizing (on by default; kept with this diagram view)", "snap", saved?.snap !== false, (v) => renderer.setSnap(v));
  toggle("Guides", "Guides: show helper lines that align the dragged element with its neighbours (kept with this diagram view)", "helpers", saved?.helpers === true, (v) => renderer.setHelperLines(v));
  bar.append(keys);
  document.body.append(bar);
  panels.clearOf(bar);
}

/** The View menu of the toolbar (D111): the diagram-wide visibility controls. Each item is a host command. */
function viewMenu(bar: HTMLElement): void {
  const r = bar.querySelector<HTMLElement>('button[aria-label^="View options"]')?.getBoundingClientRect();
  const vm = current;
  const items: { label: string; action: VisibilityCommand | "setLayoutStrategy" | "toggleHops" | "toggleSwimlanes" | "toggleZoomDetail" | "toggleFocus" | "togglePalette" | "toggleProperties"; checked?: boolean }[] = [
    { label: "Palette", action: "togglePalette", checked: !panels.hidden("palette") },
    { label: "Properties", action: "toggleProperties", checked: !panels.hidden("props") },
    { label: "Icons", action: "toggleIcons", checked: vm?.icons === true },
    ...(vm?.kind === "actionFlow" ? [{ label: "Swimlanes", action: "toggleSwimlanes" as const, checked: vm.swimlanes === true }] : []),
    { label: "Line hops", action: "toggleHops", checked: hopsEnabled() },
    { label: "Less detail when zoomed out", action: "toggleZoomDetail", checked: renderer.zoomDetail },
    { label: "Focus on Selected Element", action: "toggleFocus", checked: renderer.focusSelected },
    { label: "Inherited Members", action: "toggleInherited", checked: vm?.hideInherited !== true },
    ...(vm?.kind !== "sequence" ? [{ label: "Set Layout Strategy\u2026", action: "setLayoutStrategy" as const }] : []),
    { label: "Filter\u2026", action: "filter" },
    { label: "Expose Package\u2026", action: "expose" },
    { label: vm?.hiddenCount ? `Show Hidden Nodes (${vm.hiddenCount})` : "Show Hidden Nodes", action: "showHidden" },
  ];
  showMenu(document.body, r?.left ?? 0, (r?.bottom ?? 0) + 2, items, (a) => {
    // View state of this webview, kept with the view and never with the model or the diagram file (D147).
    if (a === "togglePalette" || a === "toggleProperties") { panels.toggle(a === "togglePalette" ? "palette" : "props"); renderer.svg.focus({ preventScroll: true }); return; }
    if (a === "toggleZoomDetail") { setZoomDetail(!renderer.zoomDetail); return; }
    if (a === "toggleFocus") { setFocus(!renderer.focusSelected); return; }
    if (a === "toggleHops") { setHopsEnabled(!hopsEnabled()); vscode.setState({ ...vscode.getState(), hops: hopsEnabled() }); renderer.redraw(); return; }
    if (a === "toggleSwimlanes") { sendEdit({ kind: "style", swimlanes: vm?.swimlanes !== true }); return; }
    post({ type: "nodeCommand", command: a, ids: [...renderer.ia.selection] });
  }, () => renderer.svg.focus({ preventScroll: true }));
}
/** The defaults of the settings `sysml.diagram.zoomDetail` and `sysml.diagram.focusSelected`; the choice made in this view (kept with it) wins. */
const viewDefaults = { zoomDetail: true, focus: false };
function setZoomDetail(on: boolean): void {
  renderer.setZoomDetail(on);
  vscode.setState({ ...vscode.getState(), zoomDetail: on });
  live.say(on ? "Less detail when zoomed out on" : "Less detail when zoomed out off");
  renderer.svg.focus({ preventScroll: true });
}
function setFocus(on: boolean): void {
  renderer.setFocusSelected(on);
  vscode.setState({ ...vscode.getState(), focus: on });
  live.say(on ? "Focus on selected element on" : "Focus on selected element off");
  renderer.svg.focus({ preventScroll: true });
}
renderer.setZoomDetail(saved?.zoomDetail ?? viewDefaults.zoomDetail);
renderer.setFocusSelected(saved?.focus ?? viewDefaults.focus);
setHopsEnabled(saved?.hops !== false);
renderer.setSnap(saved?.snap !== false);
renderer.setHelperLines(saved?.helpers === true);
toolbar();

/** The command (or palette) form of a toolbar toggle: the same click the user makes. */
function toggleButton(key: "snap" | "helpers"): void {
  document.querySelector<HTMLButtonElement>(`.toolbar button[data-toggle="${key}"]`)?.click();
}

const MAX_SIDE = 16_000;
const MAX_PIXELS = 16_000_000;

/** A copy of a DOM subtree with its computed styles inlined, so it draws the same inside an SVG image. */
function styledCopy(src: Element): Element {
  const dst = src.cloneNode(false) as Element;
  const cs = getComputedStyle(src);
  let css = "";
  for (let i = 0; i < cs.length; i++) css += `${cs[i]!}:${cs.getPropertyValue(cs[i]!)};`;
  dst.setAttribute("style", css);
  if (src instanceof HTMLInputElement) {
    dst.setAttribute("value", src.value);
    if (src.checked) dst.setAttribute("checked", "");
  }
  if (src instanceof HTMLTextAreaElement) dst.textContent = src.value;
  else for (const c of Array.from(src.childNodes)) dst.append(c.nodeType === 1 ? styledCopy(c as Element) : c.cloneNode(true));
  const before = pseudoCopy(src, "::before"), after = pseudoCopy(src, "::after");
  if (before) dst.prepend(before);
  if (after) dst.append(after);
  return dst;
}

/** The text that the CSS adds before or after an element (path separators, keys, check marks) as an element: a copy does not carry it. */
function pseudoCopy(src: Element, which: "::before" | "::after"): Element | undefined {
  const cs = getComputedStyle(src, which);
  const attr = /^attr\(([\w-]+)\)/.exec(cs.content)?.[1];
  const text = attr !== undefined ? src.getAttribute(attr) : /^"((?:[^"\\]|\\.)*)"/.exec(cs.content)?.[1];
  if (!text || cs.display === "none") return undefined;
  const e = document.createElement("span");
  e.textContent = text;
  let css = "";
  for (let i = 0; i < cs.length; i++) if (cs[i] !== "content") css += `${cs[i]!}:${cs.getPropertyValue(cs[i]!)};`;
  e.setAttribute("style", css);
  return e;
}

/** The editor window as an SVG: the drawing and, as foreignObjects, the toolbar, palette and properties panel. */
function windowSvg(theme: PngTheme): { svg: string; width: number; height: number } {
  const W = window.innerWidth;
  const H = window.innerHeight;
  const inner = renderer.toSvgString(theme, { markers: true });
  const m = /width="(\d+)" height="(\d+)"/.exec(inner);
  const dw = Number(m?.[1] ?? 800);
  const dh = Number(m?.[2] ?? 600);
  const left = 150;
  const right = 270;
  const top = 64 + stripH;
  const k = Math.min(1, (W - left - right - 20) / dw, (H - top - 10) / dh);
  const nested = inner.replace(/width="\d+" height="\d+"/, `x="${left + 10}" y="${top}" width="${Math.round(dw * k)}" height="${Math.round(dh * k)}"`);
  let panels = "";
  for (const sel of [".drill-strip", ".toolbar", ".palette", ".props", ".quick-bar", ".inline-wrap", ".ctx-menu", "[data-testid=tutor-spotlight]", "[data-testid=tutor-callout]"]) {
    const e = document.querySelector(sel);
    if (!e) continue;
    const r = e.getBoundingClientRect();
    let px = r.left, py = r.top;
    // An inline input sits at a canvas point: it goes where that point is in the exported drawing.
    const vb = /viewBox="(-?[\d.]+) (-?[\d.]+) /.exec(inner);
    if (e instanceof HTMLElement && e.dataset.ax !== undefined && vb) {
      px = left + 10 + (Number(e.dataset.ax) - Number(vb[1])) * k;
      py = top + (Number(e.dataset.ay) - Number(vb[2])) * k;
    }
    let w = Math.ceil(r.width), h = Math.ceil(r.height);
    const tid = e instanceof HTMLElement ? e.dataset.testid : undefined;
    const nb = highlighter.target?.node !== undefined ? renderer.nodeBox(highlighter.target.node) : undefined;
    if (nb && vb && (tid === "tutor-spotlight" || tid === "tutor-callout")) {
      const hl = exportHighlight(exportBox(nb, { x: Number(vb[1]), y: Number(vb[2]) }, left + 10, top, k), { width: W, height: H });
      if (tid === "tutor-spotlight") { px = hl.frame.x; py = hl.frame.y; w = Math.ceil(hl.frame.w); h = Math.ceil(hl.frame.h); }
      else { px = hl.callout.left; py = hl.callout.top; }
    }
    const copy = styledCopy(e);
    copy.setAttribute("xmlns", "http://www.w3.org/1999/xhtml");
    copy.setAttribute("style", (copy.getAttribute("style") ?? "") + ";position:static;margin:0;top:auto;left:auto;right:auto;");
    panels += `<foreignObject x="${px}" y="${py}" width="${w}" height="${h}">${new XMLSerializer().serializeToString(copy)}</foreignObject>`;
  }
  const bg = exportBackground(theme);
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="${bg}"/>${nested}${panels}</svg>`, width: W, height: H };
}

async function exportPng(theme: PngTheme, maxWidth = 1600, panels = false): Promise<string> {
  const svg = panels ? windowSvg(theme).svg : renderer.toSvgString(theme);
  const m = /width="(\d+)" height="(\d+)"/.exec(svg);
  const w = Number(m?.[1] ?? 800);
  const h = Number(m?.[2] ?? 600);
  // Cap by width, height and total pixels so the canvas is never too large to encode.
  const scale = Math.min(2, maxWidth / w, MAX_SIDE / w, MAX_SIDE / h, Math.sqrt(MAX_PIXELS / (w * h)));
  const cw = Math.max(1, Math.floor(w * scale));
  const ch = Math.max(1, Math.floor(h * scale));
  const img = new Image();
  img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  await img.decode();
  const canvas = document.createElement("canvas");
  canvas.width = cw;
  canvas.height = ch;
  const c = canvas.getContext("2d");
  if (!c) throw new Error("PNG export failed: no canvas context");
  // The exported SVG paints its own background; this only fills any rounding gap.
  c.fillStyle = exportBackground(theme);
  c.fillRect(0, 0, cw, ch);
  c.drawImage(img, 0, 0, cw, ch);
  const b64 = canvas.toDataURL("image/png").split(",")[1] ?? "";
  if (!b64) throw new Error(`PNG export failed: the ${cw}x${ch} canvas produced no image`);
  return b64;
}

/** Put a PNG on the system clipboard; false with the reason when the webview may not (no focus, no permission). */
async function copyPng(b64: string): Promise<string | undefined> {
  try {
    const bytes = Uint8Array.from(atob(b64), (ch) => ch.charCodeAt(0));
    await navigator.clipboard.write([new ClipboardItem({ "image/png": new Blob([bytes], { type: "image/png" }) })]);
    return undefined;
  } catch (e) {
    return e instanceof Error ? e.message : String(e);
  }
}

window.addEventListener("message", (ev: MessageEvent<HostToWebview>) => {
  const m = ev.data;
  switch (m.type) {
    case "render":
      queue = queue.then(() => render(m.viewModel, m.generation)).catch(fail);
      break;
    case "viewSettings":
      viewDefaults.zoomDetail = m.zoomDetail;
      viewDefaults.focus = m.focusSelected;
      if (vscode.getState()?.zoomDetail === undefined) renderer.setZoomDetail(m.zoomDetail);
      if (vscode.getState()?.focus === undefined) renderer.setFocusSelected(m.focusSelected);
      break;
    case "panels":
      panels.adopt(m.view);
      break;
    case "getMetrics":
      queue = queue.then(() => post({ type: "metricsResult", requestId: m.requestId, ...renderer.getMetrics(), ...(highlighter.shownText !== undefined ? { highlight: highlighter.shownText } : {}), ...(live.last ? { announcement: live.last } : {}) })).catch(fail);
      break;
    case "copyImage":
      queue = queue
        .then(async () => {
          const base64 = await exportPng(m.theme);
          const error = await copyPng(base64);
          post({ type: "copyResult", requestId: m.requestId, base64, copied: error === undefined, ...(error !== undefined ? { error } : {}) });
        })
        .catch((e) => post({ type: "copyResult", requestId: m.requestId, base64: "", copied: false, error: e instanceof Error ? e.message : String(e) }));
      break;
    case "exportPng":
      queue = queue
        .then(async () => post(m.svg === true ? { type: "pngResult", requestId: m.requestId, base64: "", svg: renderer.toSvgString(m.theme) } : { type: "pngResult", requestId: m.requestId, base64: await exportPng(m.theme, m.maxWidth, m.panels === true) }))
        .catch((e) => post({ type: "pngResult", requestId: m.requestId, base64: "", error: e instanceof Error ? e.message : String(e) }));
      break;
    case "layoutGroups":
      queue = queue.then(() => layoutGroups(m)).catch(fail);
      break;
    case "resetHover":
      renderer.resetHover();
      break;
    case "command":
      queue = queue.then(async () => {
        if (m.name === "autoLayout") await autoLayout(m.whole === true, m.keepPlaced === true, m.turn === true);
        else if (m.name === "fit") renderer.fit();
        else if (m.name === "zoomIn") renderer.zoomBy(1.25);
        else if (m.name === "zoomOut") renderer.zoomBy(0.8);
        else if (m.name === "selectAll") renderer.selectAll();
        else if (m.name === "togglePalette") panels.toggle("palette");
        else if (m.name === "toggleProperties") panels.toggle("props");
        else if (m.name === "showShortcuts") openShortcuts();
        else if (m.name === "toggleFocus") setFocus(!renderer.focusSelected);
        else if (m.name === "toggleZoomDetail") setZoomDetail(!renderer.zoomDetail);
        else if (m.name === "toggleSnap") toggleButton("snap");
        else if (m.name === "toggleHelperLines") toggleButton("helpers");
        else renderer.align(m.name);
      }).catch(fail);
      break;
    case "select":
      queue = queue.then(() => {
        // The user selected something else since the extension sent this: that stays (#1075).
        if (!turns.accept(m)) return;
        turns.notByUser(() => renderer.select(m.ids, m.reveal === true, m.focus === true));
        refreshStrip();
      }).catch(fail);
      break;
    case "relations":
      renderer.tools.setRelations(m);
      if (m.node !== undefined && m.canOpenInside !== undefined) { openable = { node: m.node, can: m.canOpenInside, ...(m.openInsideWhy !== undefined ? { why: m.openInsideWhy } : {}) }; refreshStrip(); }
      break;
    case "inside":
      insideState = m;
      renderer.setInside(m.markers, m.canGoUp);
      refreshStrip();
      break;
    case "typeSuggestionsResult":
      suggestions.get(m.requestId)?.(m.items);
      suggestions.delete(m.requestId);
      break;
    case "nameCheckResult":
      nameChecks.get(m.requestId)?.({ ...(m.problem !== undefined ? { problem: m.problem } : {}), ...(m.suggested !== undefined ? { suggested: m.suggested } : {}) });
      nameChecks.delete(m.requestId);
      break;
    case "editApplied":
    case "editRejected": {
      // The result is said; a refusal waits a moment so that the reason the host sends as a notice is the one spoken (D195).
      const sent = sentEdits.shift();
      if (sent) {
        renderer.editSaid();
        if (m.type === "editApplied") live.say(sent.done);
        else live.settle(sent.refused, 400, true);
      }
      // After any render the edit caused (the queue keeps the order): the preview is dropped and the committed state drawn.
      queue = queue.then(() => renderer.editRejected()).catch(fail);
      break;
    }
    case "editDone":
      renderer.editSaid();
      live.say(m.text);
      break;
    case "notice":
      renderer.tools.notice(m.message, m.quiet === true);
      break;
    case "highlight": {
      const err = highlighter.show({ ...(m.node !== undefined ? { node: m.node } : {}), ...(m.selector !== undefined ? { selector: m.selector } : {}) }, m.text);
      post({ type: "gestureResult", requestId: m.requestId, ...(err ? { error: err } : {}) });
      break;
    }
    case "clearHighlights":
      highlighter.clear();
      break;
    case "testGesture":
      queue = queue
        .then(async () => {
          if (m.gesture.kind === "relationRow") {
            const text = m.gesture.text;
            const row = [...document.querySelectorAll<HTMLButtonElement>(".props-link")].find((x) => x.textContent === text);
            if (!row) throw new Error(`no row "${text}" in Properties`);
            row.click();
            post({ type: "gestureResult", requestId: m.requestId });
            return;
          }
          if (m.gesture.kind === "breadcrumb") {
            const label = m.gesture.label;
            const b = [...strip.querySelectorAll<HTMLButtonElement>(".drill-level")].find((x) => x.textContent === label);
            if (!b) throw new Error(`no path level "${label}" that is a button; levels: ${[...strip.querySelectorAll(".drill-level")].map((x) => x.textContent).join(", ") || "none"}`);
            b.click();
            post({ type: "gestureResult", requestId: m.requestId });
            return;
          }
          const report = await renderer.testGesture(m.gesture);
          post({ type: "gestureResult", requestId: m.requestId, ...(report ? { move: report.move } : {}) }); })
        .catch((e) => post({ type: "gestureResult", requestId: m.requestId, error: e instanceof Error ? e.message : String(e) }));
      break;
  }
});
