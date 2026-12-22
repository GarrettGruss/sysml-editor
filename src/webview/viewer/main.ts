/**
 * The read-only diagram viewer of the published gallery (D251, D252): the diagram webview's layout and drawing code without the VS Code API.
 * Imports no `main.ts` or `renderer.ts` of the diagram webview; pan and zoom are the small controller of view.ts. Nothing here edits or saves.
 * Every request goes to the page's own origin (D259).
 */
import ELK from "elkjs/lib/elk.bundled.js";
import type { ViewModel } from "../../diagram/view-model.js";
import { absoluteBoxes, boundsOf, FONT_FAMILY, FONT_SIZE, SMALL_SIZE, type Box, type Measure, type TextStyle } from "../diagram/geometry.js";
import { centreOn, findKeyAction, findMatches, findStatus, stepMatch } from "../diagram/find.js";
import { layoutDiagram, type ElkLike } from "../diagram/layout.js";
import { applyNodeStyles, buildSvg, esc } from "../diagram/svg.js";
import { applyFocusClasses, focusKept } from "../diagram/focus.js";
import { isLowDetail, nameOverlays, titleSize, zoomBucket } from "../diagram/zoom-detail.js";
import type { Details, Manifest } from "./data.js";
import { markOutline, renderOutline } from "./outline.js";
import { renderDetails } from "./details.js";
import { loadDetails, loadDiagram, loadManifest, NotFoundError } from "./load.js";
import { documentTitle, formatHash, pushLevel, MISMATCH, parseHash, readTheme, resolveTarget, selectItem, unknownItemMessage, writeTheme } from "./router.js";
import { edgeName, isClick, isInView, itemBox, itemKeyAction } from "./select.js";
import { markerAt, markerSvg, type MarkerSpec } from "../diagram/marker.js";
import { fitPath, renderStrip } from "../diagram/path-strip.js";
import { entryOf, insideChoices, markedNodes, originAfter, originOf, parentsOf, pathOf, placeChooser, type Level, type Origin } from "./levels.js";
import { applyAction, keyAction, pinchView, viewBoxOf, wheelView, ZOOM_STEP, type View, type ViewAction } from "./view.js";

const ctx = document.createElement("canvas").getContext("2d");
const measure: Measure = (text: string, style: TextStyle) => {
  if (!ctx) return text.length * 7;
  ctx.font = `${style === "italic" ? "italic " : ""}${style === "bold" ? "bold " : ""}${style === "small" ? SMALL_SIZE : FONT_SIZE}px ${FONT_FAMILY}`;
  return ctx.measureText(text).width;
};
let elkInstance: ElkLike | undefined;
const elk = (): ElkLike => (elkInstance ??= new ELK() as unknown as ElkLike);

const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
const forced = (): boolean => typeof matchMedia === "function" && matchMedia("(forced-colors: active)").matches;

/** Everything the controller needs of the open diagram. */
interface Drawing {
  svg: SVGSVGElement;
  bounds: Box;
  id: string;
  vm: ViewModel;
  abs: Map<string, Box>;
  routes: ReadonlyMap<string, readonly { x: number; y: number }[]>;
  details: Record<string, Details>;
}

let view: View = { x: 0, y: 0, k: 1 };
let drawing: Drawing | undefined;
let manifest: Manifest | undefined;
let selected: string | undefined;
let matches: string[] = [];
let matchIndex = -1;

const canvasSize = (): { w: number; h: number } => {
  const r = $("stage").getBoundingClientRect();
  return { w: Math.max(1, r.width), h: Math.max(1, r.height) };
};

function show(): void {
  if (!drawing) return;
  const { w, h } = canvasSize();
  drawing.svg.setAttribute("viewBox", viewBoxOf(view, { w, h }));
  renderMarkers();
  updateDetail();
}

// ---- view options: less detail when zoomed out, and focus on the selected element (the same code as the editor's; view only) ----
let detailOn = true, detailLow = false, detailBucket = NaN, focusOn = false;

function updateDetail(): void {
  if (!drawing) return;
  const low = detailOn && isLowDetail(view.k, detailLow);
  if (low !== detailLow) { detailLow = low; drawing.svg.classList.toggle("zd-low", low); detailBucket = NaN; if (!low) for (const g of drawing.svg.querySelectorAll(".zd-big")) g.remove(); }
  if (!low || zoomBucket(view.k) === detailBucket) return;
  detailBucket = zoomBucket(view.k);
  for (const g of drawing.svg.querySelectorAll(".zd-big")) g.remove();
  const overlays = nameOverlays(drawing.vm, drawing.abs, view.k, measure);
  for (const g of drawing.svg.querySelectorAll<SVGGElement>("g[data-node]")) {
    const o = overlays.get(g.getAttribute("data-node") ?? "");
    if (o) {
      g.setAttribute("data-zd-on", "true");
      // Parsed, not assigned as markup (the names are escaped by nameOverlay): as in renderMarkers.
      const doc = new DOMParser().parseFromString(`<svg>${o}</svg>`, "text/html");
      g.append(...[...(doc.querySelector("svg")?.childNodes ?? [])].map((n) => document.importNode(n, true)));
    } else g.removeAttribute("data-zd-on");
  }
  drawing.svg.style.setProperty("--zd-title", `${titleSize(view.k).toFixed(1)}px`);
}

function updateFocus(): void {
  if (!drawing) return;
  const kept = focusOn && selected !== undefined ? focusKept(drawing.vm, new Set([selected])) : undefined;
  drawing.svg.classList.toggle("focus-on", kept !== undefined);
  applyFocusClasses(drawing.svg, kept);
}

function toggleOption(id: "detail" | "focus"): void {
  const on = id === "detail" ? (detailOn = !detailOn) : (focusOn = !focusOn);
  $(id).setAttribute("aria-pressed", String(on));
  message(`${id === "detail" ? "Less detail when zoomed out" : "Focus on selected element"} ${on ? "on" : "off"}`);
  detailBucket = NaN;
  updateDetail();
  updateFocus();
}

// ---- levels (D255) ----------------------------------------------------------------------------

/** The way the reader came to the open diagram: from the history entry, so Back and Forward bring it back. */
let origin: Origin | undefined;
let markers: MarkerSpec[] = [];
let markerZoom = 0;
/** The element to select in a diagram that is being opened, by qualified name: a level of the path knows no node of it. */
let showing: string | undefined;

const nodeName = (id: string): string => drawing?.details[id]?.name ?? drawing?.vm.nodes.find((n) => n.id === id)?.label ?? id;

/** The markers are drawn by the editor's own code, in a layer over the drawing, and redrawn with the zoom because their size follows it. */
function renderMarkers(): void {
  if (!drawing) return;
  let layer = drawing.svg.querySelector<SVGGElement>("g.overlay");
  if (!layer) {
    layer = document.createElementNS("http://www.w3.org/2000/svg", "g");
    layer.setAttribute("class", "overlay");
    drawing.svg.append(layer);
    const entry = manifest && entryOf(manifest, drawing.id);
    markers = (entry ? markedNodes(entry) : []).flatMap((id) => { const box = drawing!.abs.get(id); return box ? [{ id, name: nodeName(id), box }] : []; });
  }
  if (layer.childElementCount > 0 && markerZoom === view.k) return;
  markerZoom = view.k;
  // Parsed, not assigned as markup; as HTML, because a control character in a name stops the XML parser. markerSvg escapes the names.
  const doc = new DOMParser().parseFromString(`<svg>${markerSvg(markers, view.k)}</svg>`, "text/html");
  layer.replaceChildren(...[...(doc.querySelector("svg")?.childNodes ?? [])].map((n) => document.importNode(n, true)));
}

function renderLevels(): void {
  const strip = $("strip");
  if (!manifest || !drawing) { strip.hidden = true; return; }
  strip.hidden = false;
  const id = drawing.id, m = manifest;
  const path = pathOf(m, id, origin);
  const parents = parentsOf(m, id, origin);
  const had = strip.contains(document.activeElement) ? document.activeElement as HTMLElement : undefined;
  renderStrip(strip, { state: { markers: [], path, canGoUp: parents.length > 0, unsaved: false }, canOpenInside: selected !== undefined && insideChoices(m, id, selected).length > 0 }, {
    openLevel: (i) => openLevel(path[i]!),
    goUp,
    openInside: () => { if (selected !== undefined) openInside(selected); },
    save: () => undefined,
  });
  // A button that went away or was switched off must not take the focus with it.
  if (had && (!had.isConnected || had.matches(":disabled"))) drawing.svg.focus();
}

const chooser = (): HTMLDialogElement => $("chooser") as HTMLDialogElement;
/** The browser gives the focus back to where it was. */
const closeChooser = (): void => chooser().close();
let chooserAt = 0;

/**
 * Several diagrams: a list to choose from, the kind of each. A modal dialog over the page, so nothing moves, the focus stays inside and
 * Escape closes it; beside the part when it is about one, else under the strip. On a narrow page the style sheet puts it at the bottom.
 */
function choose(title: string, items: { diagram: string; node?: string; origin?: Origin; showing?: string }[], part?: string): void {
  if (!manifest) return;
  const m = manifest;
  $("chooser-title").textContent = title;
  const entries = items.flatMap((it) => { const entry = entryOf(m, it.diagram); return entry ? [{ it, entry }] : []; });
  const list = $("chooser-list");
  list.replaceChildren(...entries.map(({ it, entry }) => {
    const li = document.createElement("li");
    const b = document.createElement("button");
    b.type = "button";
    const t = document.createElement("span");
    // Two diagrams can have the same title: the file tells them apart.
    t.textContent = entries.some((o) => o.entry !== entry && o.entry.title === entry.title) ? `${entry.title} (${entry.id})` : entry.title;
    const k = document.createElement("small");
    k.textContent = entry.kindLabel;
    b.append(t, " ", k);
    b.addEventListener("click", () => { closeChooser(); go(it.diagram, it.node, it.origin, it.showing); });
    li.append(b);
    return li;
  }));
  const d = chooser();
  if (!d.open) d.showModal();
  chooserAt = performance.now();
  list.querySelector("button")?.focus();
  const stage = $("stage").getBoundingClientRect(), strip = $("strip").getBoundingClientRect();
  const box = part === undefined ? undefined : itemElement(part)?.getBoundingClientRect();
  const seen = box && box.right > stage.left && box.left < stage.right && box.bottom > stage.top && box.top < stage.bottom;
  const at = seen ? box : { left: stage.left, right: stage.left, top: strip.bottom, bottom: strip.bottom };
  const pos = placeChooser(at, { w: d.offsetWidth, h: d.offsetHeight }, { w: innerWidth, h: innerHeight });
  d.style.left = `${pos.left}px`;
  d.style.top = `${pos.top}px`;
}

/** Opens a diagram as a new step of the history; `to` is the state of that step (the origin it keeps). */
function go(diagram: string, node: string | undefined, to: Origin | undefined, show?: string): void {
  if (!manifest) return;
  showing = show;
  const target = { case: manifest.case, diagram, ...(node !== undefined ? { item: node } : {}) };
  if (!pushLevel(history, target, to ? { origin: to } : null)) location.hash = formatHash(target);
  else void open();
}

function openInside(node: string): void {
  if (!manifest || !drawing) return;
  const choices = insideChoices(manifest, drawing.id, node);
  const name = nodeName(node);
  if (choices.length === 0) {
    // Nothing is created in the viewer: the details of the element are shown.
    select(node, { record: true, scroll: true });
    message(`No diagram is inside ${name}. Its details are shown.`);
    return;
  }
  const from: Origin = { diagram: drawing.id, node, ...(origin ? { parent: origin } : {}) };
  if (choices.length === 1) go(choices[0]!.id, undefined, from);
  else choose(`Diagrams inside ${name}`, choices.map((c) => ({ diagram: c.id, origin: from })), node);
}

/** Opens one diagram above this one, or lets the reader choose; each gets back the origin it had. */
function goBackTo(title: string, items: { diagram: string; node?: string; showing?: string }[]): void {
  const all = items.map((it) => { const o = originAfter(origin, it.diagram); return { ...it, ...(o ? { origin: o } : {}) }; });
  if (all.length === 1) go(all[0]!.diagram, all[0]!.node, all[0]!.origin, all[0]!.showing);
  else choose(title, all);
}

function goUp(): void {
  if (!manifest || !drawing) return;
  const parents = parentsOf(manifest, drawing.id, origin);
  if (parents.length === 0) message("This is the top: no diagram is above this one.");
  else goBackTo("Diagrams above this one", parents);
}

function openLevel(level: Level): void {
  if (!drawing || level.to.length === 0) return;
  goBackTo(`Diagrams of ${level.label}`, level.to.map((diagram) => ({ diagram, ...(level.node !== undefined ? { node: level.node } : {}), ...(level.showing !== undefined ? { showing: level.showing } : {}) })));
}

function run(a: ViewAction): void {
  if (!drawing) return;
  view = applyAction(view, a, canvasSize(), drawing.bounds);
  show();
}

/** Text only; `link` is an optional way out (the gallery index for a case that does not exist). */
function message(text: string, link?: { href: string; text: string }): void {
  const el = $("status");
  el.textContent = text;
  if (link) {
    const a = document.createElement("a");
    a.href = link.href;
    a.textContent = link.text;
    el.append(" ", a);
  }
}

const GALLERY = { href: "../../index.html", text: "Back to the gallery" };

function setTitle(m?: Manifest, title?: string): void {
  $("title").textContent = m ? (title === undefined ? m.case : `${m.case}: ${title}`) : "SysML diagram viewer";
  document.title = documentTitle(m?.case, title);
}

/** Replacing or hiding the focused element drops the focus to the page's start: puts it on `to` instead. */
function keepFocus(change: () => void, to: () => Element | null): void {
  const had = document.activeElement;
  change();
  if (!had || had === document.body) return;
  if (had.isConnected && had.checkVisibility()) return;
  (to() as HTMLElement | null)?.focus();
}
const narrow = matchMedia("(max-width: 50rem)");

/** What can be selected: nodes, lines, and the box of the element that owns a Sequence View's lifelines. */
const ITEMS = "[data-node],[data-edge],[data-context]";
const idOf = (e: Element): string | undefined => e.getAttribute("data-node") ?? e.getAttribute("data-edge") ?? e.getAttribute("data-context") ?? undefined;
const itemElement = (key: string): Element | null => (drawing ? [...drawing.svg.querySelectorAll(ITEMS)].find((e) => idOf(e) === key) ?? null : null);
const keyOf = (t: EventTarget | null): string | undefined => {
  const g = t instanceof Element ? t.closest(ITEMS) : null;
  return g ? idOf(g) : undefined;
};

/** A line drawn on another one has nothing of its own to mark: while it is selected its route is drawn. */
function markMerged(el: Element | null, key: string | undefined): void {
  drawing?.svg.querySelector("[data-merged-mark]")?.remove();
  const pts = el && el.childElementCount === 0 && key !== undefined ? drawing?.routes.get(key) : undefined;
  if (!el || !pts) return;
  const line = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
  line.setAttribute("data-merged-mark", "true");
  line.setAttribute("points", pts.map((p) => `${p.x},${p.y}`).join(" "));
  el.append(line);
}

function bringIntoView(key: string): void {
  if (!drawing) return;
  // The context box spans the drawing: showing all of it is what brings it into view.
  if (key === drawing.vm.context?.id) { run({ type: "fit" }); return; }
  const box = itemBox(drawing.vm, drawing.abs, drawing.routes, key);
  // An item that can be seen already stays where it is, so a link to one does not push the rest of the drawing out.
  if (!box || isInView(box, view, canvasSize())) return;
  view = centreOn(box, canvasSize(), view.k);
  show();
}

/** Selects an item (or none): marks it in the drawing, shows its details, and replaces the current history step (D254). */
function select(key: string | undefined, o: { record?: boolean; scroll?: boolean } = {}): void {
  if (!drawing) return;
  if (key !== undefined && !Object.hasOwn(drawing.details, key)) key = undefined;
  if (selected !== undefined) {
    const old = itemElement(selected);
    old?.removeAttribute("data-selected");
    old?.removeAttribute("aria-current");
  }
  selected = key;
  const el = key === undefined ? null : itemElement(key);
  el?.setAttribute("data-selected", "true");
  el?.setAttribute("aria-current", "true");
  markMerged(el, key);
  const d = key === undefined ? undefined : drawing.details[key];
  const panel = $("details");
  const h = document.createElement("h2");
  h.textContent = d?.name ?? "Details";
  renderDetails(panel, d);
  if (d) panel.prepend(h);
  document.body.dataset.selected = key ?? "";
  updateFocus();
  const row = markOutline($("outline-list"), key), outline = $("outline");
  // The marked row is brought into view inside the outline only: the page itself must not move. Not while a row has the focus: the list would jump.
  if (row && !outline.contains(document.activeElement)) {
    const r = row.getBoundingClientRect(), p = outline.getBoundingClientRect();
    if (r.top < p.top || r.bottom > p.bottom) outline.scrollTop += r.top - p.top - (p.height - r.height) / 2;
  }
  if (o.scroll && key !== undefined) bringIntoView(key);
  renderLevels();
  if (o.record && manifest) {
    // What was said about the item before.
    message("");
    selectItem(history, { case: manifest.case, diagram: drawing.id, ...(key !== undefined ? { item: key } : {}) });
    openedHash = location.hash;
  }
}

/** Marks the open diagram in the list. The links are made once per case, so a focused link keeps its focus. */
function renderList(m: Manifest | undefined, active?: string): void {
  const nav = $("diagrams"), ul = $("diagram-links");
  nav.hidden = m === undefined;
  if (!m || ul.dataset["case"] !== m.case) ul.replaceChildren();
  if (!m) { delete ul.dataset["case"]; return; }
  if (ul.childElementCount === 0) {
    ul.dataset["case"] = m.case;
    ($("case-page") as HTMLAnchorElement).href = `../${encodeURIComponent(m.case)}/index.html`;
    for (const d of m.diagrams) {
      const li = document.createElement("li");
      const a = document.createElement("a");
      a.href = formatHash({ case: m.case, diagram: d.id });
      a.dataset["id"] = d.id;
      const t = document.createElement("span");
      t.textContent = d.title;
      const k = document.createElement("small");
      k.textContent = d.kindLabel;
      a.append(t, " ", k);
      li.append(a);
      ul.append(li);
    }
  }
  for (const a of ul.querySelectorAll("a")) {
    if (a.dataset["id"] !== active) a.removeAttribute("aria-current");
    else if (!a.hasAttribute("aria-current")) { a.setAttribute("aria-current", "page"); a.scrollIntoView({ block: "nearest" }); }
  }
}

async function draw(vm: ViewModel, id: string, details: Record<string, Details>, current: () => boolean): Promise<void> {
  const layout = await layoutDiagram(vm, elk(), measure);
  if (!current()) return;
  const r = buildSvg(vm, layout.boxes, measure, { screen: true }, { routes: layout.routes, selected: new Set<string>() });
  const stage = $("stage");
  const inStage = stage.contains(document.activeElement);
  stage.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" class="diagram" tabindex="0" role="group" aria-label="Diagram ${esc(vm.root)}" font-family="${FONT_FAMILY.replace(/'/g, "&apos;")}" preserveAspectRatio="xMidYMid meet"><g stroke-width="1" fill="none">${r.content}</g></svg>`;
  const svg = stage.querySelector("svg")!;
  if (!forced()) applyNodeStyles(svg);
  // A line merged into another draws nothing: it must not be an invisible tab stop.
  const edges = new Map(vm.edges.map((e) => [e.id, e]));
  const entry = manifest && entryOf(manifest, id);
  const marked = new Set(entry ? markedNodes(entry) : []);
  svg.querySelectorAll(ITEMS).forEach((g) => {
    if (g.childElementCount === 0) return;
    g.setAttribute("tabindex", "0");
    g.setAttribute("role", "button");
    const e = edges.get(g.getAttribute("data-edge") ?? "");
    if (e) g.setAttribute("aria-label", edgeName(vm, e));
    else if (marked.has(g.getAttribute("data-node") ?? "")) g.setAttribute("aria-description", "Has a diagram inside: Enter opens it, Space selects");
  });
  if (inStage) svg.focus();
  selected = undefined;
  detailLow = false;
  detailBucket = NaN;
  matches = [];
  matchIndex = -1;
  markers = [];
  drawing = { svg, bounds: r.bounds, id, vm, abs: absoluteBoxes(vm, layout.boxes), routes: layout.routes, details };
  run({ type: "fit" });
  $("outline-summary").textContent = renderOutline($("outline-list"), vm, (k) => {
    // The focus stays on the row: a reader who uses only the list goes on from there.
    select(k, { record: true, scroll: true });
  });
  select(undefined);
  document.body.dataset.state = "drawn";
  document.body.dataset.nodes = String(vm.nodes.length);
}

const pointers = new Map<number, { x: number; y: number }>();
let downAt: { x: number; y: number; key: string | undefined } | undefined;
function wire(): void {
  const stage = $("stage");
  stage.addEventListener("wheel", (e) => {
    e.preventDefault();
    const r = stage.getBoundingClientRect();
    view = wheelView(view, e.deltaY, e.clientX - r.left, e.clientY - r.top);
    show();
  }, { passive: false });
  stage.addEventListener("pointerdown", (e) => {
    // The right button opens the browser's menu, which swallows the release: the drawing would stick to the pointer.
    if (e.button !== 0) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    downAt = pointers.size === 1 ? { x: e.clientX, y: e.clientY, key: keyOf(e.target) } : undefined;
    stage.setPointerCapture?.(e.pointerId);
  });
  stage.addEventListener("pointermove", (e) => {
    const was = pointers.get(e.pointerId);
    if (!was) return;
    const now = { x: e.clientX, y: e.clientY };
    if (pointers.size === 1) view = { ...view, x: view.x + now.x - was.x, y: view.y + now.y - was.y };
    else if (pointers.size === 2) {
      const [a, b] = [...pointers.entries()].map(([id, p]) => (id === e.pointerId ? now : p));
      const [oa, ob] = [...pointers.entries()].map(([, p]) => p);
      const r = stage.getBoundingClientRect();
      const rel = (p: { x: number; y: number }) => ({ x: p.x - r.left, y: p.y - r.top });
      const before = { x1: rel(oa!).x, y1: rel(oa!).y, x2: rel(ob!).x, y2: rel(ob!).y };
      const after = { x1: rel(a!).x, y1: rel(a!).y, x2: rel(b!).x, y2: rel(b!).y };
      view = pinchView(view, before, after);
    }
    pointers.set(e.pointerId, now);
    show();
  });
  const up = (e: PointerEvent): void => {
    pointers.delete(e.pointerId);
    const d = downAt;
    downAt = undefined;
    // A press that did not move is a click: it selects the item under it, or clears the selection on empty canvas.
    if (e.type === "pointerup" && d && isClick(d, { x: e.clientX, y: e.clientY })) {
      const r = stage.getBoundingClientRect();
      const hit = markerAt(markers, { x: (e.clientX - r.left - view.x) / view.k, y: (e.clientY - r.top - view.y) / view.k }, view.k, d.key);
      if (hit !== undefined) { select(hit, { record: true }); openInside(hit); } else select(d.key, { record: true });
    }
  };
  stage.addEventListener("pointerup", up);
  stage.addEventListener("pointercancel", up);
  stage.addEventListener("keydown", (e) => {
    const key = keyOf(e.target);
    const ik = itemKeyAction(e);
    if (ik === "up" || ik === "open") {
      e.preventDefault();
      // A key that is held down must not run through the levels.
      if (e.repeat) return;
      if (ik === "up") { goUp(); return; }
      const item = key ?? selected;
      if (item === undefined) return;
      if (item !== selected) select(item, { record: true });
      // A line has no inside: it is only selected.
      if (drawing?.vm.nodes.some((n) => n.id === item)) openInside(item);
      return;
    }
    if (ik && (key !== undefined || (ik === "clear" && selected !== undefined))) {
      e.preventDefault();
      select(ik === "select" ? key : undefined, { record: true });
      return;
    }
    const a = keyAction(e);
    if (!a) return;
    e.preventDefault();
    run(a);
  });
  $("zoom-in").addEventListener("click", () => run({ type: "zoom", factor: ZOOM_STEP }));
  $("zoom-out").addEventListener("click", () => run({ type: "zoom", factor: 1 / ZOOM_STEP }));
  $("fit").addEventListener("click", () => run({ type: "fit" }));
  $("detail").addEventListener("click", () => toggleOption("detail"));
  $("focus").addEventListener("click", () => toggleOption("focus"));
  // The stage also changes size when a panel does, not only with the window.
  new ResizeObserver(show).observe(stage);
  new ResizeObserver(() => fitPath($("strip"))).observe($("strip"));
  // Tab reaches items outside the visible part of the drawing: bring them into view, so the focus can be seen.
  stage.addEventListener("focusin", (e) => {
    const key = keyOf(e.target);
    if (key !== undefined && (e.target as Element).matches(":focus-visible")) bringIntoView(key);
  });
  const toDrawing = (): Element | null => stage.querySelector("svg");
  $("skip").addEventListener("click", () => (stage.querySelector("svg") ?? $("status")).focus());
  // On a narrow page the list is closed until asked for, and closes again on a choice.
  const list = $("list") as HTMLDetailsElement;
  const fold = (): void => keepFocus(() => { list.open = !narrow.matches; }, () => list.querySelector("summary"));
  fold();
  narrow.addEventListener("change", fold);
  $("diagram-links").addEventListener("click", (e) => {
    if (!narrow.matches || e.ctrlKey || e.metaKey || e.shiftKey || !(e.target as Element).closest("a")) return;
    // After the browser has followed the link: a hidden link is not followed everywhere.
    setTimeout(() => keepFocus(() => { list.open = false; }, () => toDrawing() ?? list.querySelector("summary")));
  });
  // The outline can be hidden; on a narrow page it is folded until asked for.
  const outline = $("outline") as HTMLDetailsElement, toggle = $("outline-toggle");
  const foldOutline = (): void => keepFocus(() => { outline.open = !narrow.matches; }, () => outline.querySelector("summary"));
  foldOutline();
  narrow.addEventListener("change", foldOutline);
  toggle.addEventListener("click", () => {
    outline.hidden = !outline.hidden;
    toggle.setAttribute("aria-pressed", String(!outline.hidden));
    if (!outline.hidden && narrow.matches) outline.open = true;
  });
  $("theme").addEventListener("click", () => {
    const root = document.documentElement;
    const dark = root.dataset["theme"] ? root.dataset["theme"] === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    const next = dark ? "light" : "dark";
    root.dataset["theme"] = next;
    writeTheme(() => localStorage, next);
  });
  const saved = readTheme(() => localStorage);
  if (saved) document.documentElement.dataset["theme"] = saved;
  wireFind();
  $("chooser-close").addEventListener("click", closeChooser);
  // The tap or held Enter that opened the chooser must not choose as well: a touch sends its click after the dialog is there.
  chooser().addEventListener("click", (e) => { if (e.detail > 0 && performance.now() - chooserAt < 350) { e.preventDefault(); e.stopPropagation(); } }, true);
  chooser().addEventListener("keydown", (e) => {
    if (e.repeat && e.key === "Enter") e.preventDefault();
    // Tab goes round: a modal dialog alone lets the focus out to the browser's own controls.
    if (e.key !== "Tab") return;
    const all = [...chooser().querySelectorAll("button")], end = e.shiftKey ? all[0] : all.at(-1);
    if (document.activeElement === end) { e.preventDefault(); (e.shiftKey ? all.at(-1) : all[0])?.focus(); }
  });
  // A click beside it closes it.
  chooser().addEventListener("click", (e) => { if (e.target === chooser()) closeChooser(); });
}

function findNext(dir: 1 | -1): void {
  if (!drawing) return;
  const query = ($("find") as HTMLInputElement).value;
  matches = findMatches(drawing.vm.nodes.filter((n) => drawing!.abs.has(n.id)), query);
  matchIndex = stepMatch(matches.length, matchIndex, dir);
  $("find-status").textContent = findStatus(matches.length, matchIndex, query);
  const id = matches[matchIndex];
  if (id !== undefined) select(id, { record: true, scroll: true });
}

function wireFind(): void {
  const input = $("find") as HTMLInputElement;
  $("find-form").addEventListener("submit", (e) => e.preventDefault());
  input.addEventListener("input", () => { matches = []; matchIndex = -1; $("find-status").textContent = ""; });
  input.addEventListener("keydown", (e) => {
    const a = findKeyAction(e);
    if (a === "next" || a === "previous") { e.preventDefault(); findNext(a === "next" ? 1 : -1); }
    else if (a === "close") { input.value = ""; matches = []; matchIndex = -1; $("find-status").textContent = ""; drawing?.svg.focus(); }
  });
  $("find-next").addEventListener("click", () => findNext(1));
  $("find-prev").addEventListener("click", () => findNext(-1));
  document.addEventListener("keydown", (e) => {
    if (e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey && !(e.target instanceof HTMLInputElement) && !chooser().open) { e.preventDefault(); input.focus(); }
  });
}

function fail(text: string, link?: { href: string; text: string }): void {
  // The drawing of the address before this one must not stay under the message.
  drawing = undefined;
  selected = undefined;
  document.body.dataset.state = "error";
  $("strip").hidden = true;
  document.body.dataset.selected = "";
  message(text, link);
  setTitle(manifest);
  keepFocus(() => {
    renderList(manifest);
    if (manifest && narrow.matches) ($("list") as HTMLDetailsElement).open = true;
    $("stage").replaceChildren();
    $("outline-list").replaceChildren();
    $("outline-summary").textContent = "";
    $("details").replaceChildren();
  }, () => $("status"));
}

let opened = 0;
let openedHash = "";
/** The node of the open diagram that shows the element of a path level. */
const nodeShowing = (qualifiedName: string | undefined): string | undefined => (qualifiedName === undefined ? undefined : drawing?.vm.nodes.find((n) => drawing!.details[n.id]?.qualifiedName === qualifiedName)?.id);
async function open(): Promise<void> {
  // A slower answer for an earlier address must not replace the drawing of a later one.
  const turn = ++opened;
  const current = (): boolean => turn === opened;
  const target = parseHash(location.hash);
  openedHash = location.hash;
  origin = originOf(history.state);
  const show = showing;
  showing = undefined;
  closeChooser();
  if (!target.case) { manifest = undefined; fail(location.hash.length > 2 ? MISMATCH : "Choose a case in the gallery.", GALLERY); return; }
  try {
    if (manifest?.case !== target.case) {
      document.body.dataset.state = "loading";
      // Another case can have a diagram with the same id.
      drawing = undefined;
      manifest = undefined;
      const m = await loadManifest(fetch.bind(globalThis), target.case);
      if (!current()) return;
      manifest = m;
    }
    const m = manifest;
    const res = resolveTarget(m, target);
    if (res.kind !== "diagram") {
      $("find-status").textContent = "";
      fail(res.kind === "choose" ? "Choose a diagram from the list." : res.reason);
      if (res.kind === "choose") document.body.dataset.state = "list";
      return;
    }
    renderList(m, res.entry.id);
    if (drawing?.id === res.entry.id) {
      // Same diagram (a selection, Back inside it): no new drawing.
      message(res.item !== undefined && !Object.hasOwn(drawing.details, res.item) ? unknownItemMessage(res.item) : "");
      select(res.item, { scroll: true });
      return;
    }
    document.body.dataset.state = "loading";
    // Until the new drawing is there, the old one takes no selection: it would be written to the new address.
    drawing = undefined;
    setTitle(m, res.entry.title);
    message("");
    const f = fetch.bind(globalThis);
    const [vm, details] = await Promise.all([loadDiagram(f, m.case, res.entry.id), loadDetails(f, m.case, res.entry.id).catch((): Record<string, Details> => ({}))]);
    if (!current()) return;
    await draw(vm, res.entry.id, details, current);
    if (!current()) return;
    if (res.item !== undefined && !Object.hasOwn(details, res.item)) message(unknownItemMessage(res.item));
    const wanted = res.item === undefined ? nodeShowing(show) : undefined;
    select(res.item ?? wanted, { record: wanted !== undefined });
    // The keyboard goes on from the node the reader came from.
    if (selected !== undefined && document.activeElement === $("stage").querySelector("svg")) (itemElement(selected) as SVGElement | null)?.focus({ preventScroll: true });
    // Again, now that the details panel has its size: on a narrow page it takes height from the drawing.
    run({ type: "fit" });
    if (selected !== undefined) bringIntoView(selected);
    // The strip and the message have their size now, so the list has too.
    $("diagram-links").querySelector("[aria-current]")?.scrollIntoView({ block: "nearest" });
    if (Object.keys(details).length === 0 && vm.nodes.length > 0) message("The details of this diagram could not be loaded.");
  } catch (e) {
    if (!current()) return;
    manifest = undefined;
    fail(e instanceof NotFoundError ? MISMATCH : e instanceof Error ? e.message : String(e), GALLERY);
  }
}

$("needs-http")?.remove();
wire();
window.addEventListener("hashchange", () => { void open(); });
// Two steps can have the same address and another way to it (several steps back at once): then only this event comes.
window.addEventListener("popstate", () => { if (location.hash === openedHash) void open(); });
void open();
