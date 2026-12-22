/**
 * The read-only diagram viewer of the published gallery (D251, D252): the diagram webview's layout and drawing code without the VS Code API.
 * Imports no `main.ts` or `renderer.ts` of the diagram webview; pan and zoom are the small controller of view.ts. Nothing here edits or saves.
 * Every request goes to the page's own origin (D259).
 */
import ELK from "elkjs/lib/elk.bundled.js";
import type { ViewModel } from "../../diagram/view-model.js";
import { FONT_FAMILY, FONT_SIZE, SMALL_SIZE, type Box, type Measure, type TextStyle } from "../diagram/geometry.js";
import { layoutDiagram, type ElkLike } from "../diagram/layout.js";
import { applyNodeStyles, buildSvg, esc } from "../diagram/svg.js";
import type { Manifest } from "./data.js";
import { loadDiagram, loadManifest, parseHash } from "./load.js";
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

/** Everything the controller needs of the drawing. */
interface Drawing { svg: SVGSVGElement; bounds: Box }

let view: View = { x: 0, y: 0, k: 1 };
let drawing: Drawing | undefined;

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

function message(text: string): void {
  const el = $("status");
  el.textContent = text;
  el.hidden = text === "";
}

async function draw(vm: ViewModel, current: () => boolean): Promise<void> {
  const layout = await layoutDiagram(vm, elk(), measure);
  if (!current()) return;
  const r = buildSvg(vm, layout.boxes, measure, {}, { routes: layout.routes, selected: new Set<string>() });
  const stage = $("stage");
  stage.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" class="diagram" tabindex="0" role="group" aria-label="Diagram ${esc(vm.root)}" font-family="${FONT_FAMILY.replace(/'/g, "&apos;")}" preserveAspectRatio="xMidYMid meet"><g stroke-width="1" fill="none">${r.content}</g></svg>`;
  const svg = stage.querySelector("svg")!;
  if (!forced()) applyNodeStyles(svg);
  drawing = { svg, bounds: r.bounds };
  run({ type: "fit" });
  document.body.dataset.state = "drawn";
  document.body.dataset.nodes = String(vm.nodes.length);
}

const pointers = new Map<number, { x: number; y: number }>();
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
  const up = (e: PointerEvent): void => { pointers.delete(e.pointerId); };
  stage.addEventListener("pointerup", up);
  stage.addEventListener("pointercancel", up);
  stage.addEventListener("keydown", (e) => {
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
    try { localStorage.setItem("sysml-viewer-theme", next); } catch { /* storage may be blocked: the choice is only forgotten */ }
  });
  try {
    const saved = localStorage.getItem("sysml-viewer-theme");
    if (saved === "light" || saved === "dark") document.documentElement.dataset["theme"] = saved;
  } catch { /* storage may be blocked */ }
}

function fail(text: string): void {
  // The drawing of the address before this one must not stay under the message.
  drawing = undefined;
  $("stage").replaceChildren();
  $("title").textContent = "SysML diagram viewer";
  document.body.dataset.state = "error";
  message(text);
}

let opened = 0;
async function open(): Promise<void> {
  // A slower answer for an earlier address must not replace the drawing of a later one.
  const turn = ++opened;
  const current = (): boolean => turn === opened;
  document.body.dataset.state = "loading";
  const target = parseHash(location.hash);
  if (!target.case) { fail("Open a case with #/<case>/<diagram> after the address."); return; }
  try {
    const manifest: Manifest = await loadManifest(fetch.bind(globalThis), target.case);
    if (!current()) return;
    const entry = manifest.diagrams.find((d) => d.id === target.diagram) ?? manifest.diagrams[0];
    if (!entry) { fail("This case has no diagrams."); return; }
    $("title").textContent = `${manifest.case}: ${entry.title}`;
    message("");
    const vm = await loadDiagram(fetch.bind(globalThis), manifest.case, entry.id);
    if (current()) await draw(vm, current);
  } catch (e) {
    if (current()) fail(e instanceof Error ? e.message : String(e));
  }
}

$("needs-http")?.remove();
wire();
window.addEventListener("hashchange", () => { void open(); });
void open();
