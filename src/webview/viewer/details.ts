/** The details panel (D252, D257). Everything from the model goes in as text, never as markup. */
import type { Details } from "./data.js";

export interface Row { label: string; value: string }

/** The rows of the panel, only for what the item has, in a fixed order. Relationships are listed apart. */
export function detailRows(d: Details): Row[] {
  const rows: Row[] = [];
  const add = (label: string, value: string | undefined): void => { if (value) rows.push({ label, value }); };
  add("Name", d.name);
  add("Kind", d.kind);
  add("Qualified name", d.qualifiedName);
  add("Type", d.type);
  add("Multiplicity", d.multiplicity);
  add("Owner", d.owner);
  add("Documentation", d.documentation);
  return rows;
}

export const relationshipText = (r: NonNullable<Details["relationships"]>[number]): string => (r.direction === "out" ? `${r.kind} \u2192 ${r.other}` : `${r.kind} \u2190 ${r.other}`);

export const EMPTY_DETAILS = "Select a node or a line to see its details. A small square in a node's corner means there is a diagram inside: click it, or press Enter on the node. Shift+Enter goes up, Space selects.";

/** Replaces the content of `root`. Uses `textContent` only. */
export function renderDetails(root: HTMLElement, d: Details | undefined): void {
  root.replaceChildren();
  const doc = root.ownerDocument;
  const el = (tag: string, text: string): HTMLElement => { const e = doc.createElement(tag); e.textContent = text; return e; };
  if (!d) { root.append(el("p", EMPTY_DETAILS)); return; }
  const dl = doc.createElement("dl");
  for (const r of detailRows(d)) {
    const dd = el("dd", r.value);
    if (r.label === "Documentation") dd.className = "doc";
    dl.append(el("dt", r.label), dd);
  }
  root.append(dl);
  if (d.relationships?.length) {
    root.append(el("h3", "Relationships"));
    const ul = doc.createElement("ul");
    for (const r of d.relationships) ul.append(el("li", relationshipText(r)));
    root.append(ul);
  }
}
