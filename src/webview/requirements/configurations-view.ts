/** The configurations table of the requirements editor webview (D116): one row per feature path, a choice list per variation point. */
import type { ConfigurationsVM } from "../../requirements/configurations-shape.js";
import type { Intent } from "../../requirements/protocol.js";

type Child = Node | string | undefined | false;
export interface ConfigurationsContext {
  h: <K extends keyof HTMLElementTagNameMap>(tag: K, attrs?: Record<string, string | boolean | undefined>, ...children: Child[]) => HTMLElementTagNameMap[K];
  intent: (i: Intent) => void;
}

export const configurationsSummary = (c: ConfigurationsVM): string =>
  `${c.rows.length} feature path${c.rows.length === 1 ? "" : "s"}, ${c.variations} variation point${c.variations === 1 ? "" : "s"}${c.truncated ? " (the table stops at " + c.rows.length + " rows)" : ""}`;

export function configurationsView(c: ConfigurationsVM, ctx: ConfigurationsContext): HTMLElement {
  const { h } = ctx;
  const wrap = h("div", { class: "config-view", "data-testid": "config-view" });
  wrap.append(h("div", { class: "matrix-bar" }, h("span", { class: "matrix-summary", "data-testid": "config-summary" }, `${c.rootKind} ${c.rootName}: ${configurationsSummary(c)}`)));
  if (!c.isUsage && c.variations > 0) wrap.append(h("p", { class: "empty", "data-testid": "config-note" }, "This is a definition: it declares its variation points. Open the table on a usage to choose variants."));
  if (!c.rows.length) {
    wrap.append(h("p", { class: "empty", "data-testid": "config-none" }, "This element has no features."));
    return wrap;
  }
  const table = h("table", { class: "matrix", "data-testid": "config-table" });
  table.append(h("thead", {}, h("tr", {}, ...["Feature path", "Kind", "Type", "Value", "Variation", "Variant"].map((t) => h("th", { scope: "col" }, t)))));
  const body = h("tbody");
  for (const r of c.rows) {
    const tr = h("tr", { "data-testid": "config-row", "data-path": r.path, "data-variation": String(r.variation) });
    const path = h("td", { "data-cell": "path", style: `padding-left:${8 + r.depth * 16}px` }, r.path);
    const variation = h("td", { "data-cell": "variation" }, r.variation ? r.variants.join(", ") : "");
    const choice = h("td", { "data-cell": "choice" });
    if (r.variation) {
      const sel = h("select", { "data-testid": "config-choice", "aria-label": `Variant of ${r.path}`, disabled: !r.canChoose, title: r.reason });
      sel.append(h("option", { value: "" }, "(none)"));
      for (const v of r.variants) {
        const o = h("option", { value: v }, v);
        if (r.choice === v) o.selected = true;
        sel.append(o);
      }
      sel.addEventListener("change", () => ctx.intent({ type: "setVariant", rootQn: c.rootQn, point: r.path, ...(sel.value ? { variant: sel.value } : {}) }));
      choice.append(sel);
    }
    tr.append(path, h("td", { "data-cell": "kind" }, r.kind), h("td", { "data-cell": "type" }, r.type), h("td", { "data-cell": "value" }, r.value ?? ""), variation, choice);
    body.append(tr);
  }
  table.append(body);
  wrap.append(h("div", { class: "table-scroll" }, table));
  return wrap;
}
