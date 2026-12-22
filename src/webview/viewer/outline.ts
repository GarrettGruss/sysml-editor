/** The outline beside the drawing (D256): the text version of the diagram, an HTML list of buttons. Words come from `src/diagram/outline.ts`; text goes in as text. */
import { buildOutline, outlineCounts, type OutlineItem } from "../../diagram/outline.js";
import type { ViewModel } from "../../diagram/view-model.js";

/** Replaces the content of `list` and returns the summary line ("12 elements, 9 lines"). `choose` gets the diagram id of the row. */
export function renderOutline(list: HTMLElement, vm: ViewModel | undefined, choose: (id: string) => void): string {
  const items = buildOutline(vm);
  const doc = list.ownerDocument;
  const build = (rows: readonly OutlineItem[]): HTMLUListElement => {
    const ul = doc.createElement("ul");
    for (const r of rows) {
      const li = doc.createElement("li");
      const b = doc.createElement("button");
      b.type = "button";
      b.dataset["id"] = r.id;
      b.dataset["kind"] = r.kind;
      b.textContent = r.label;
      if (!r.resolved) b.dataset["unresolved"] = "true";
      b.addEventListener("click", () => choose(r.id));
      li.append(b);
      if (r.children.length) li.append(build(r.children));
      ul.append(li);
    }
    return ul;
  };
  list.replaceChildren(build(items));
  return outlineSummary(items);
}

export function outlineSummary(items: readonly OutlineItem[]): string {
  const c = outlineCounts(items);
  return items.length === 0 ? "Nothing in this diagram." : `${c.nodes} ${c.nodes === 1 ? "element" : "elements"}, ${c.lines} ${c.lines === 1 ? "line" : "lines"}`;
}

/** Marks the rows of the selected item (a line can be listed under both its ends) and returns the first. */
export function markOutline(list: HTMLElement, id: string | undefined): HTMLElement | undefined {
  let first: HTMLElement | undefined;
  for (const b of list.querySelectorAll<HTMLElement>("button[data-id]")) {
    if (id !== undefined && b.dataset["id"] === id) { b.setAttribute("aria-current", "true"); first ??= b; }
    else b.removeAttribute("aria-current");
  }
  return first;
}
