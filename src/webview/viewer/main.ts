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
import type { Details, Manifest } from "./data.js";
import { renderDetails } from "./details.js";
import { loadDetails, loadDiagram, loadManifest, NotFoundError } from "./load.js";
import { documentTitle, formatHash, pushLevel, MISMATCH, parseHash, readTheme, resolveTarget, selectItem, unknownItemMessage, writeTheme } from "./router.js";
import { edgeName, isClick, isInView, itemBox, itemKeyAction } from "./select.js";
import { markerAt, markerSvg, type MarkerSpec } from "../diagram/marker.js";
import { renderStrip } from "../diagram/path-strip.js";
import { entryOf, insideChoices, markedNodes, originFor, originOf, parentsOf, pathOf, type Level, type Origin } from "./levels.js";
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
}

// ---- levels (D255) ----------------------------------------------------------------------------

/** The way the reader came to the open diagram: from the history entry, so Back and Forward bring it back. */
let origin: Origin | undefined;
let markers: MarkerSpec[] = [];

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
  // Parsed, not assigned as markup: the names come from the model (markerSvg escapes them as well).
  const doc = new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg">${markerSvg(markers, view.k)}</svg>`, "image/svg+xml");
  layer.replaceChildren(...[...doc.documentElement.childNodes].map((n) => document.importNode(n, true)));
}

function renderLevels(): void {
  const strip = $("strip");
  if (!manifest || !drawing) { strip.hidden = true; return; }
  strip.hidden = false;
  const id = drawing.id, m = manifest;
  const path = pathOf(m, id, origin);
  const parents = parentsOf(m, id, origin);
  renderStrip(strip, { state: { markers: [], path, canGoUp: parents.length > 0, unsaved: false }, canOpenInside: selected !== undefined && insideChoices(m, id, selected).length > 0 }, {
    openLevel: (i) => openLevel(path[i]),
    goUp,
    openInside: () => { if (selected !== undefined) openInside(selected); },
    save: () => undefined,
  });
}

function closeChooser(focus = false): void {
  const c = $("chooser");
  if (c.hidden) return;
  keepFocus(() => { c.hidden = true; }, () => drawing?.svg ?? null);
  if (focus) drawing?.svg.focus();
}

/** Several diagrams: a list to choose from, the kind of each. Every choice is an address. */
function choose(title: string, items: { diagram: string; node?: string; origin?: Origin }[], note = ""): void {
  if (!manifest) return;
  const m = manifest;
  $("chooser-title").textContent = title;
  const list = $("chooser-list");
  list.replaceChildren(...items.flatMap((it) => {
    const entry = entryOf(m, it.diagram);
    if (!entry) return [];
    const li = document.createElement("li");
    const b = document.createElement("button");
    b.type = "button";
    const t = document.createElement("span");
    t.textContent = entry.title;
    const k = document.createElement("small");
    k.textContent = entry.kindLabel;
    b.append(t, k);
    b.addEventListener("click", () => { closeChooser(); go(it.diagram, it.node, it.origin); });
    li.append(b);
    return [li];
  }));
  if (note) message(note);
  $("chooser").hidden = false;
  list.querySelector("button")?.focus();
}

/** Opens a diagram as a new step of the history; `to` is the state of that step (the origin it keeps). */
function go(diagram: string, node: string | undefined, to: Origin | undefined): void {
  if (!manifest) return;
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
  const from = { diagram: drawing.id, node, name, viaDefinition: choices[0]!.viaDefinition, ...(origin ? { origin } : {}) };
  if (choices.length === 1) go(choices[0]!.entry.id, undefined, originFor(from));
  else choose(`Diagrams inside ${name}`, choices.map((c) => ({ diagram: c.entry.id, origin: originFor(from) })));
}

function goUp(): void {
  if (!manifest || !drawing) return;
  const parents = parentsOf(manifest, drawing.id, origin);
  if (parents.length === 0) { message("This is the top: no diagram is above this one."); return; }
  const up = origin && entryOf(manifest, origin.diagram) ? origin.parent : undefined;
  if (parents.length === 1) go(parents[0]!.diagram, parents[0]!.node, up);
  else choose("Diagrams above this one", parents.map((p) => ({ diagram: p.diagram, ...(p.node !== undefined ? { node: p.node } : {}) })));
}

function openLevel(level: Level | undefined): void {
  if (!level || level.to.length === 0 || !manifest) return;
  if (level.to.length === 1) go(level.to[0]!, level.node, level.origin);
  else choose(`Diagrams of ${level.label}`, level.to.map((d) => ({ diagram: d })));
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

const itemElement = (key: string): Element | null => (drawing ? [...drawing.svg.querySelectorAll("[data-node],[data-edge]")].find((e) => (e.getAttribute("data-node") ?? e.getAttribute("data-edge")) === key) ?? null : null);
const keyOf = (t: EventTarget | null): string | undefined => {
  const g = t instanceof Element ? t.closest("[data-node],[data-edge]") : null;
  return g ? (g.getAttribute("data-node") ?? g.getAttribute("data-edge") ?? undefined) : undefined;
};

function bringIntoView(key: string): void {
  if (!drawing) return;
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
  const d = key === undefined ? undefined : drawing.details[key];
  const panel = $("details");
  const h = document.createElement("h2");
  h.textContent = d?.name ?? "Details";
  renderDetails(panel, d);
  if (d) panel.prepend(h);
  document.body.dataset.selected = key ?? "";
  if (o.scroll && key !== undefined) bringIntoView(key);
  renderLevels();
  if (o.record && manifest) {
    selectItem(history, { case: manifest.case, diagram: drawing.id, ...(key !== undefined ? { item: key } : {}) });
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
  const r = buildSvg(vm, layout.boxes, measure, {}, { routes: layout.routes, selected: new Set<string>() });
  const stage = $("stage");
  const inStage = stage.contains(document.activeElement);
  stage.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" class="diagram" tabindex="0" role="group" aria-label="Diagram ${esc(vm.root)}" font-family="${FONT_FAMILY.replace(/'/g, "&apos;")}" preserveAspectRatio="xMidYMid meet"><g stroke-width="1" fill="none">${r.content}</g></svg>`;
  const svg = stage.querySelector("svg")!;
  if (!forced()) applyNodeStyles(svg);
  // A line merged into another draws nothing: it must not be an invisible tab stop.
  const edges = new Map(vm.edges.map((e) => [e.id, e]));
  svg.querySelectorAll("[data-node],[data-edge]").forEach((g) => {
    if (g.childElementCount === 0) return;
    g.setAttribute("tabindex", "0");
    g.setAttribute("role", "button");
    const e = edges.get(g.getAttribute("data-edge") ?? "");
    if (e) g.setAttribute("aria-label", edgeName(vm, e));
  });
  if (inStage) svg.focus();
  selected = undefined;
  matches = [];
  matchIndex = -1;
  markers = [];
  drawing = { svg, bounds: r.bounds, id, vm, abs: absoluteBoxes(vm, layout.boxes), routes: layout.routes, details };
  run({ type: "fit" });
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
    if (ik === "up") { e.preventDefault(); goUp(); return; }
    if (ik === "open") {
      const node = key !== undefined && drawing?.vm.nodes.some((n) => n.id === key) ? key : selected;
      if (node === undefined) return;
      e.preventDefault();
      if (key !== undefined && key !== selected) select(key, { record: true });
      openInside(node);
      return;
    }
    if (ik && key !== undefined) {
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
  // The stage also changes size when a panel does, not only with the window.
  new ResizeObserver(show).observe(stage);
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
  $("chooser-close").addEventListener("click", () => closeChooser(true));
  $("chooser").addEventListener("keydown", (e) => { if (e.key === "Escape") { e.preventDefault(); closeChooser(true); } });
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
    if (e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey && !(e.target instanceof HTMLInputElement)) { e.preventDefault(); input.focus(); }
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
    $("details").replaceChildren();
  }, () => $("status"));
}

let opened = 0;
async function open(): Promise<void> {
  // A slower answer for an earlier address must not replace the drawing of a later one.
  const turn = ++opened;
  const current = (): boolean => turn === opened;
  const target = parseHash(location.hash);
  origin = originOf(history.state);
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
    select(res.item);
    // Again, now that the details panel has its size: on a narrow page it takes height from the drawing.
    run({ type: "fit" });
    if (selected !== undefined) bringIntoView(selected);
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
void open();
