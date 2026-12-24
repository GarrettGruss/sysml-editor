/** The verification matrix of the requirements editor webview: rows, cells that link to declarations, summary, filters, export. */
import { filterRows, tableRows, usagesText, type MatrixFilter, type MatrixLink, type MatrixRow, type MatrixVM } from "../../requirements/matrix-shape.js";
import type { Intent } from "../../requirements/protocol.js";

type Child = Node | string | undefined | false;
export interface MatrixContext {
  h: <K extends keyof HTMLElementTagNameMap>(tag: K, attrs?: Record<string, string | boolean | undefined>, ...children: Child[]) => HTMLElementTagNameMap[K];
  button: (label: string, testid: string, onClick: () => void, opts?: { title?: string; disabled?: boolean; className?: string }) => HTMLButtonElement;
  intent: (i: Intent) => void;
  filter: MatrixFilter;
  setFilter: (f: MatrixFilter) => void;
  selected: string | undefined;
  select: (qn: string) => void;
  /** Table-only state (memory, never the model). */
  hidden: ReadonlySet<string>;
  hierarchy: boolean;
  setHierarchy: (on: boolean) => void;
  /** The attribute columns shown after the fixed ones, in order (a subset of `MatrixVM.attributeColumns`). */
  attributes: readonly string[];
  setAttributes: (a: string[]) => void;
  removeFromTable: (qn: string) => void;
  addBack: (qn: string | undefined) => void;
  /** Ask for a line of text next to `anchor`, then call `done`. */
  ask: (anchor: HTMLElement, label: string, testid: string, done: (text: string) => void) => void;
}

export const FILTERS: readonly { id: MatrixFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "gaps", label: "Gaps" },
  { id: "not satisfied", label: "Not satisfied" },
  { id: "partly satisfied", label: "Partly satisfied" },
  { id: "no verification", label: "No verification" },
  { id: "no method", label: "No method" },
  { id: "covered", label: "Covered" },
  { id: "open", label: "Open" },
];

export const summaryText = (m: MatrixVM): string => {
  const s = m.summary;
  return s.total === 0 ? "No requirements" : `${s.total} requirement${s.total === 1 ? "" : "s"}: ${s.covered} covered (${s.percentCovered}%), ${s.noVerification} with no verification, ${s.noMethod} with no method, ${s.partlySatisfied} partly satisfied, ${s.notSatisfied} not satisfied${s.open ? `, ${s.open} open (not counted)` : ""}`;
};

/** What is said when the filter changes (4.1.3): the filter and how many of the requirements it leaves. */
export function filterAnnouncement(m: MatrixVM, filter: MatrixFilter, opts: { hidden: ReadonlySet<string>; hierarchy: boolean }): string {
  const count = (f: MatrixFilter) => filterRows(tableRows(m.rows, opts), f).filter((r) => r.kind === "requirement").length;
  const shown = count(filter);
  const label = FILTERS.find((x) => x.id === filter)?.label ?? filter;
  return shown === 0 ? `${label}: no requirement matches this filter` : `${label}: ${shown} of ${count("all")} requirement${count("all") === 1 ? "" : "s"} shown`;
}

export function matrixView(m: MatrixVM, c: MatrixContext): HTMLElement {
  const { h } = c;
  const wrap = h("div", { class: "matrix-view", "data-testid": "matrix-view" });
  const bar = h("div", { class: "matrix-bar" }, h("span", { class: "matrix-summary", "data-testid": "matrix-summary" }, summaryText(m)));
  const filters = h("div", { class: "matrix-filters", role: "group", "aria-label": "Show" });
  for (const f of FILTERS) {
    const b = h("button", { type: "button", "data-testid": "filter-" + f.id.replace(/ /g, "-"), "aria-pressed": String(c.filter === f.id), class: c.filter === f.id ? "active" : "" }, f.label);
    b.addEventListener("click", () => c.setFilter(f.id));
    filters.append(b);
  }
  bar.append(filters, h("span", { class: "matrix-export" }, c.button("Export CSV", "export-csv", () => c.intent({ type: "exportMatrix", format: "csv", attributes: [...c.attributes] })), c.button("Export Markdown", "export-markdown", () => c.intent({ type: "exportMatrix", format: "markdown", attributes: [...c.attributes] }))));
  if (m.attributeColumns?.length) bar.append(columnPicker(m.attributeColumns, c));
  const hier = h("label", { class: "matrix-hierarchy" }, h("input", { type: "checkbox", "data-testid": "toggle-hierarchy", ...(c.hierarchy ? { checked: true } : {}) }), " Hierarchy");
  hier.querySelector("input")!.addEventListener("change", (ev) => c.setHierarchy((ev.target as HTMLInputElement).checked));
  bar.append(hier);
  wrap.append(bar);
  const removed = m.rows.filter((r) => r.kind === "requirement" && c.hidden.has(r.qn));
  if (removed.length) {
    const box = h("div", { class: "matrix-removed", "data-testid": "removed-rows" }, h("span", {}, `${removed.length} removed from the table: `));
    for (const r of removed) box.append(c.button("Add back " + ([r.id, r.name].filter(Boolean).join(" ") || r.qn), "add-back", () => c.addBack(r.qn), { className: "icon" }));
    box.append(c.button("Add all back", "add-back-all", () => c.addBack(undefined)));
    wrap.append(box);
  }
  const rows = filterRows(tableRows(m.rows, { hidden: c.hidden, hierarchy: c.hierarchy }), c.filter);
  if (!m.rows.length) wrap.append(h("p", { class: "empty" }, "No requirements in this scope yet."));
  else if (!rows.length) wrap.append(h("p", { class: "empty", "data-testid": "matrix-none" }, "No requirement matches this filter."));
  const table = h("table", { class: c.attributes.length ? "matrix with-attrs" : "matrix", "data-testid": "matrix" });
  const fixed = ["Requirement", "Satisfied by", "Verification method", "Verified by", "Status"];
  // An attribute named like a fixed column (`status`) is headed "status (attribute)", as in the tool's export.
  const attrHead = (a: string) => (fixed.some((f) => f.toLowerCase() === a.toLowerCase()) ? `${a} (attribute)` : a);
  table.append(h("thead", {}, h("tr", {}, ...fixed.map((t) => h("th", { scope: "col" }, t)), ...c.attributes.map((a) => h("th", { scope: "col", "data-attr": a, "data-testid": "mx-attr-head" }, attrHead(a))))));
  const body = h("tbody");
  for (const r of rows) body.append(r.kind === "section" ? sectionRow(r, c) : requirementRow(r, c));
  table.append(body);
  wrap.append(h("div", { class: "table-scroll" }, table));
  return wrap;
}

/** The column picker: which attribute columns show and in what order. Table-only state, never the model. */
function columnPicker(all: readonly string[], c: MatrixContext): HTMLElement {
  const { h } = c;
  const shown = c.attributes;
  const box = h("details", { class: "matrix-columns", "data-testid": "matrix-columns" }, h("summary", {}, `Columns (${shown.length} of ${all.length})`));
  const items = [...shown, ...all.filter((a) => !shown.includes(a))];
  for (const a of items) {
    const on = shown.includes(a);
    const i = shown.indexOf(a);
    const check = h("input", { type: "checkbox", "data-testid": "column-toggle", "data-attr": a, ...(on ? { checked: true } : {}) });
    check.addEventListener("change", () => c.setAttributes(check.checked ? [...shown, a] : shown.filter((x) => x !== a)));
    const swap = (to: number) => () => {
      const next = [...shown];
      [next[i], next[to]] = [next[to]!, next[i]!];
      c.setAttributes(next);
    };
    box.append(h("div", { class: "column-item" }, h("label", {}, check, " " + a), on ? c.button("Move up", "column-up", swap(i - 1), { title: `Move up ${a}`, disabled: i === 0, className: "icon" }) : undefined, on ? c.button("Move down", "column-down", swap(i + 1), { title: `Move down ${a}`, disabled: i === shown.length - 1, className: "icon" }) : undefined));
  }
  return box;
}

function link(l: MatrixLink, c: MatrixContext, remove?: () => void): HTMLElement {
  const { h } = c;
  const name = l.qn ? h("a", { href: "#", class: "mx-link", "data-qn": l.qn, title: `Go to ${l.qn}` }, l.label) : h("span", {}, l.label);
  if (l.qn) name.addEventListener("click", (ev) => {
    ev.preventDefault();
    c.intent({ type: "navigate", qn: l.qn!, to: "text" });
  });
  return h("li", { class: l.via ? "via" : "", "data-testid": "mx-item" }, name, l.via ? h("span", { class: "via-note", title: `Counted from ${l.via}` }, ` via ${l.via}`) : undefined, remove && !l.via ? c.button("x", "mx-remove", remove, { title: `Remove ${l.label}`, className: "icon" }) : undefined);
}

/** Indent by depth through the CSSOM (a style attribute would be blocked by the page's content security policy). */
function indent(cell: HTMLElement, depth: number): void {
  cell.style.paddingLeft = `${6 + depth * 12}px`;
}

function sectionRow(r: MatrixRow, c: MatrixContext): HTMLElement {
  const { h } = c;
  const tr = h("tr", { class: "mx-section", "data-testid": "mx-row", "data-qn": r.qn, "data-kind": "section" }, h("th", { colspan: String(5 + c.attributes.length), scope: "rowgroup", "data-depth": String(r.depth) }, h("span", { class: "num" }, r.number + " "), r.name));
  indent(tr.firstElementChild as HTMLElement, r.depth);
  return tr;
}

function requirementRow(r: MatrixRow, c: MatrixContext): HTMLElement {
  const { h } = c;
  const tr = h("tr", { "data-testid": "mx-row", "data-qn": r.qn, "data-kind": "requirement", "data-status": r.status, class: r.qn === c.selected ? "selected" : "", ...(r.qn === c.selected ? { "aria-current": "true" } : {}) });
  const name = h("a", { href: "#", class: "mx-link", title: `Go to ${r.qn}`, "data-text": r.text ?? "" }, [r.id, r.name].filter(Boolean).join(" ") || r.qn);
  name.addEventListener("click", (ev) => {
    ev.preventDefault();
    c.intent({ type: "navigate", qn: r.qn, to: "text" });
  });
  const first = h("td", { "data-cell": "requirement", "data-depth": String(r.depth) }, h("span", { class: "num" }, r.number + " "), name);
  indent(first, r.depth);
  tr.append(first);
  const list = (links: MatrixLink[], testid: string, remove: (l: MatrixLink) => Intent, note?: string) =>
    h("td", { "data-cell": testid }, h("div", { class: "mx-box" },
      h("ul", { class: "mx-list", "data-testid": testid }, ...links.map((l) => link(l, c, l.statementKey && r.editable ? () => c.intent(remove(l)) : undefined)), note ? h("li", { class: "usages", "data-testid": "mx-usages" }, note) : undefined)));
  tr.append(
    list(r.satisfiedBy, "mx-satisfy", (l) => ({ type: "removeSatisfy", key: l.statementKey! }), r.usages ? usagesText(r.usages, r.satisfiedBy) : undefined),
    h("td", { "data-cell": "mx-method" }, r.methods.join(", ")),
    list(r.verifiedBy, "mx-verify", (l) => ({ type: "removeVerify", key: l.statementKey! })),
    h("td", { "data-cell": "mx-status" }, h("span", { class: "status status-" + (r.status ?? "").replace(/ /g, "-") }, r.status ?? "")),
  );
  for (const a of c.attributes) tr.append(h("td", { "data-cell": "mx-attr", "data-attr": a }, r.attributes?.[a] ?? ""));
  tr.addEventListener("click", () => c.select(r.qn));
  return tr;
}

/** What the metrics report: read from the drawn rows, so tests see what the user sees. */
export function matrixMetrics(filter: MatrixFilter, selected: string | undefined) {
  const t = (e: Element | null | undefined) => (e?.textContent ?? "").replace(/\s+/g, " ").trim();
  const items = (tr: Element, id: string) => [...tr.querySelectorAll(`[data-testid=${id}] > li:not(.usages)`)].map((li) => [t(li.querySelector("a, span")), t(li.querySelector(".via-note"))].filter(Boolean).join(" "));
  const rows = [...document.querySelectorAll<HTMLElement>("tr[data-testid=mx-row]")].map((tr) => {
    const kind = tr.dataset.kind === "section" ? ("section" as const) : ("requirement" as const);
    const num = t(tr.querySelector(".num"));
    return {
      qn: tr.dataset.qn ?? "",
      kind,
      number: num,
      depth: Number((tr.querySelector("td, th") as HTMLElement | null)?.dataset.depth ?? "0"),
      id: kind === "section" ? "" : t(tr.querySelector("[data-cell=requirement] a")),
      text: kind === "section" ? "" : (tr.querySelector("[data-cell=requirement] a")?.getAttribute("data-text") ?? ""),
      satisfiedBy: items(tr, "mx-satisfy"),
      usages: t(tr.querySelector(".usages")),
      method: t(tr.querySelector("[data-cell=mx-method]")),
      verifiedBy: items(tr, "mx-verify"),
      status: tr.dataset.status ?? "",
      links: [...tr.querySelectorAll("a.mx-link")].map((a) => a.getAttribute("data-qn") ?? "").filter(Boolean),
      selected: tr.classList.contains("selected") && tr.getAttribute("aria-current") === "true" && tr.dataset.qn === selected,
    };
  });
  return { rows, filter, hierarchy: !!document.querySelector("[data-testid=toggle-hierarchy]:checked"), removed: [...document.querySelectorAll("[data-testid=removed-rows] [data-testid=add-back]")].map((b) => t(b).replace(/^Add back /, "")), summary: t(document.querySelector("[data-testid=matrix-summary]")), columns: [...document.querySelectorAll("table.matrix th[scope=col]")].map((x) => t(x)) };
}
