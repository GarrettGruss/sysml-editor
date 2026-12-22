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
import { formatHash, MISMATCH, parseHash, readTheme, resolveTarget, selectItem, unknownItemMessage, writeTheme } from "./router.js";
import { isClick, itemBox, itemKeyAction, itemOrder, stepItem } from "./select.js";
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
  order: string[];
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
    el.append(a);
  }
  el.hidden = text === "";
}

const itemElement = (key: string): Element | null => (drawing ? [...drawing.svg.querySelectorAll("[data-node],[data-edge]")].find((e) => (e.getAttribute("data-node") ?? e.getAttribute("data-edge")) === key) ?? null : null);
const keyOf = (t: EventTarget | null): string | undefined => {
  const g = t instanceof Element ? t.closest("[data-node],[data-edge]") : null;
  return g ? (g.getAttribute("data-node") ?? g.getAttribute("data-edge") ?? undefined) : undefined;
};

function bringIntoView(key: string): void {
  if (!drawing) return;
  const box = itemBox(drawing.vm, drawing.abs, drawing.routes, key);
  if (!box) return;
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
  if (o.record && manifest) {
    selectItem(history, { case: manifest.case, diagram: drawing.id, ...(key !== undefined ? { item: key } : {}) });
  }
}

function renderList(m: Manifest, active: string | undefined): void {
  const nav = $("diagrams");
  nav.replaceChildren();
  const h = document.createElement("h2");
  h.textContent = "Diagrams";
  const ul = document.createElement("ul");
  for (const d of m.diagrams) {
    const li = document.createElement("li");
    const a = document.createElement("a");
    a.href = formatHash({ case: m.case, diagram: d.id });
    const t = document.createElement("span");
    t.textContent = d.title;
    const k = document.createElement("small");
    k.textContent = d.kind;
    a.append(t, k);
    if (d.id === active) a.setAttribute("aria-current", "page");
    li.append(a);
    ul.append(li);
  }
  nav.append(h, ul);
}

async function draw(vm: ViewModel, id: string, details: Record<string, Details>, current: () => boolean): Promise<void> {
  const layout = await layoutDiagram(vm, elk(), measure);
  if (!current()) return;
  const r = buildSvg(vm, layout.boxes, measure, {}, { routes: layout.routes, selected: new Set<string>() });
  const stage = $("stage");
  stage.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" class="diagram" tabindex="0" role="group" aria-label="Diagram ${esc(vm.root)}" font-family="${FONT_FAMILY.replace(/'/g, "&apos;")}" preserveAspectRatio="xMidYMid meet"><g stroke-width="1" fill="none">${r.content}</g></svg>`;
  const svg = stage.querySelector("svg")!;
  if (!forced()) applyNodeStyles(svg);
  svg.querySelectorAll("[data-node],[data-edge]").forEach((g) => g.setAttribute("tabindex", "0"));
  selected = undefined;
  matches = [];
  matchIndex = -1;
  drawing = { svg, bounds: r.bounds, id, vm, abs: absoluteBoxes(vm, layout.boxes), routes: layout.routes, details, order: itemOrder(vm) };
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
    if (e.type === "pointerup" && d && isClick(d, { x: e.clientX, y: e.clientY })) select(d.key, { record: true });
  };
  stage.addEventListener("pointerup", up);
  stage.addEventListener("pointercancel", up);
  stage.addEventListener("keydown", (e) => {
    const key = keyOf(e.target);
    const ik = key === undefined ? undefined : itemKeyAction(e);
    if (ik) {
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
  window.addEventListener("resize", show);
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
  $("stage").replaceChildren();
  $("details").replaceChildren();
  $("title").textContent = "SysML diagram viewer";
  document.body.dataset.state = "error";
  message(text, link);
}

let opened = 0;
async function open(): Promise<void> {
  // A slower answer for an earlier address must not replace the drawing of a later one.
  const turn = ++opened;
  const current = (): boolean => turn === opened;
  const target = parseHash(location.hash);
  if (!target.case) { manifest = undefined; $("diagrams").replaceChildren(); fail("Open a case with #/<case>/<diagram> after the address."); return; }
  try {
    if (manifest?.case !== target.case) {
      document.body.dataset.state = "loading";
      manifest = undefined;
      const m = await loadManifest(fetch.bind(globalThis), target.case);
      if (!current()) return;
      manifest = m;
    }
    const m = manifest;
    const res = resolveTarget(m, target);
    if (res.kind !== "diagram") {
      renderList(m, undefined);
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
    $("title").textContent = `${m.case}: ${res.entry.title}`;
    message("");
    const f = fetch.bind(globalThis);
    const [vm, details] = await Promise.all([loadDiagram(f, m.case, res.entry.id), loadDetails(f, m.case, res.entry.id).catch((): Record<string, Details> => ({}))]);
    if (!current()) return;
    await draw(vm, res.entry.id, details, current);
    if (!current()) return;
    if (res.item !== undefined && !Object.hasOwn(details, res.item)) message(unknownItemMessage(res.item));
    select(res.item, { scroll: true });
    if (Object.keys(details).length === 0 && vm.nodes.length > 0) message("The details of this diagram could not be loaded.");
  } catch (e) {
    if (!current()) return;
    manifest = undefined;
    $("diagrams").replaceChildren();
    if (e instanceof NotFoundError) fail(MISMATCH, { href: "../../index.html", text: "Back to the gallery" });
    else fail(e instanceof Error ? e.message : String(e));
  }
}

$("needs-http")?.remove();
wire();
window.addEventListener("hashchange", () => { void open(); });
void open();
