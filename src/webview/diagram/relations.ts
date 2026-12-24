/**
 * The groups Inside, Connected to and Flows (D188), Typed by, Satisfies and Shown in (D198) of the Properties panel. DOM calls only
 * (no innerHTML), so names from the model cannot inject markup. Nothing outside the diagram is drawn: the rows are buttons that open a diagram showing the other end.
 */
import type { RelationRow, RelationsState } from "../../diagram/protocol.js";

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
};

/** The text of a row: the other end, the connector or flow, and where the other end is. */
export const rowText = (row: RelationRow): string => `${row.name}${row.via ? ` via ${row.via}` : ""}${row.outside && row.diagram === undefined && row.table === undefined ? " (outside this diagram)" : ""}`;

/** The sections for a host answer; undefined when it has nothing to say. */
export function renderRelations(state: RelationsState, onRow: (row: RelationRow) => void): HTMLElement | undefined {
  const box = el("div", "props-relations");
  if (state.inside !== undefined) box.append(el("h3", "props-section", "Inside"), el("p", "props-inside", state.inside));
  for (const g of state.groups) {
    const list = el("ul", "props-links");
    list.setAttribute("data-group", g.kind);
    list.setAttribute("aria-label", g.title);
    for (const row of g.rows) {
      const li = el("li");
      const b = el("button", "props-link", rowText(row));
      b.type = "button";
      b.title = row.diagram !== undefined ? `Open ${row.name}, with the element selected` : row.table !== undefined ? `Open the requirements table of ${row.table}, with the requirement selected` : row.qualifiedName;
      b.setAttribute("data-qualified-name", row.qualifiedName);
      b.addEventListener("click", () => onRow(row));
      li.append(b);
      list.append(li);
    }
    box.append(el("h3", "props-section", g.title), list);
  }
  return box.children.length ? box : undefined;
}
