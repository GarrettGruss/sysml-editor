/** Preview script of the Markdown preview (D120, #402): draws each linked diagram read-only, with the diagram webview's own layout and drawing code. */
import ELK from "elkjs/lib/elk.bundled.js";
import { buildOutline, type OutlineItem } from "../../diagram/outline.js";
import type { ViewModel } from "../../diagram/view-model.js";
import { FONT_FAMILY, FONT_SIZE, SMALL_SIZE, type Measure, type TextStyle } from "../diagram/geometry.js";
import { layoutDiagram, type ElkLike } from "../diagram/layout.js";
import { LIGHT_PALETTE, buildSvg, wrapStandalone } from "../diagram/svg.js";
import { diagramName, elementCount, lineCount } from "../diagram/summary.js";
import { serialTrigger } from "./serial.js";

const ctx = document.createElement("canvas").getContext("2d")!;
const measure: Measure = (text: string, style: TextStyle) => {
  ctx.font = `${style === "italic" ? "italic " : ""}${style === "bold" ? "bold " : ""}${style === "small" ? SMALL_SIZE : FONT_SIZE}px ${FONT_FAMILY}`;
  return ctx.measureText(text).width;
};
let elkInstance: ElkLike | undefined;
const elk = (): ElkLike => (elkInstance ??= new ELK() as unknown as ElkLike);

/** How many rows of the outline are listed; a line has a row under both of its ends. */
const LISTED = 200;
const countRows = (items: readonly OutlineItem[]): number => items.reduce((n, i) => n + 1 + countRows(i.children), 0);

/** The text of the diagram under it: a closed `<details>` with the content of the Diagram Outline (D197, D202), each node with its lines and what is in it. */
function summaryOf(vm: ViewModel): HTMLElement {
  const box = document.createElement("details");
  box.className = "sysml-diagram-summary";
  const head = document.createElement("summary");
  head.textContent = `Text summary of ${diagramName(vm)}`;
  box.append(head);
  if (!vm.nodes.length) { box.append("The diagram is empty."); return box; }
  let left = LISTED;
  const tree = (items: readonly OutlineItem[]): HTMLUListElement => {
    const ul = document.createElement("ul");
    for (const i of items) {
      if (left <= 0) break;
      left--;
      const li = document.createElement("li");
      li.textContent = i.resolved ? i.label : `${i.label}, unresolved`;
      if (i.children.length && left > 0) li.append(tree(i.children));
      ul.append(li);
    }
    return ul;
  };
  const p = document.createElement("p");
  p.textContent = `${elementCount(vm)}, ${lineCount(vm)}`;
  const outline = buildOutline(vm), rows = countRows(outline);
  box.append(p, tree(outline));
  if (rows > LISTED) box.append(`and ${rows - LISTED} more rows`);
  return box;
}

async function drawOne(el: HTMLElement): Promise<void> {
  const raw = el.dataset.sysmlVm;
  if (raw === undefined || el.dataset.drawn === raw) return;
  el.dataset.drawn = raw;
  const vm = JSON.parse(raw) as ViewModel;
  const layout = await layoutDiagram(vm, elk(), measure);
  const r = buildSvg(vm, layout.boxes, measure, { palette: LIGHT_PALETTE }, { routes: layout.routes, selected: new Set<string>() });
  const { svg, width, height } = wrapStandalone(r, { palette: LIGHT_PALETTE });
  el.innerHTML = svg;
  const s = el.querySelector("svg");
  if (s) {
    s.setAttribute("viewBox", `0 0 ${width} ${height}`);
    s.style.maxWidth = "100%";
    s.style.height = "auto";
    s.setAttribute("role", "img");
    s.setAttribute("aria-label", `Diagram ${diagramName(vm)}`);
  }
  el.append(summaryOf(vm));
  el.dataset.nodes = String(vm.nodes.length);
  report(el, `drawn-n${vm.nodes.length}-l${s?.querySelectorAll("text").length ?? 0}`);
}

/**
 * Test hook (only when the host marked the placeholder for reporting): the preview has no channel to the extension, so a
 * state is reported as a click on a link to a scratch file next to the Markdown file; the host opens it. Never changes anything.
 */
function report(el: HTMLElement, state: string): void {
  if (el.dataset.sysmlReport !== "1") return;
  const a = document.createElement("a");
  a.href = a.dataset.href = `tmp-prev-${state}.txt`;
  a.style.display = "none";
  document.body.append(a);
  a.click();
  a.remove();
}

async function drawAll(): Promise<void> {
  for (const el of Array.from(document.querySelectorAll<HTMLElement>(".sysml-diagram"))) {
    try { await drawOne(el); } catch (e) {
      el.textContent = `Diagram not shown: ${e instanceof Error ? e.message : String(e)}`;
      el.className = "sysml-diagram-error";
    }
  }
  for (const el of Array.from(document.querySelectorAll<HTMLElement>(".sysml-diagram-error"))) {
    if (el.dataset.reported !== "1") { el.dataset.reported = "1"; report(el, "error"); }
  }
}

// The preview replaces its content when the document or the model changes: draw again whenever the body changes.
// Nothing is set up until the first placeholder appears, so a Markdown file without diagram links costs nothing.
// One pass at a time: a pass started beside one still laying out (the window's load event, a body change) skipped that diagram
// as drawn and reported the messages first; a report opens a file over the preview, which reloads its script, so the diagram
// never got drawn (#835). A trigger during a pass now runs one more pass after it.
const schedule = serialTrigger(drawAll);
let observing = false;
function check(): void {
  if (!observing) {
    if (!document.querySelector(".sysml-diagram, .sysml-diagram-error")) return;
    observing = true;
    new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-sysml-vm"] });
  }
  schedule();
}
// Until a placeholder shows up, only a cheap watcher of the body's children runs.
new MutationObserver(() => { if (!observing) check(); }).observe(document.body, { childList: true, subtree: true });
window.addEventListener("load", check);
check();
