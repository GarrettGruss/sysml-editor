/**
 * The text version of a diagram (D197): its nodes in the order the view model lists them, nested as drawn, each with the lines that
 * end at it, in the words of `spoken.ts`. Pure: no `vscode` import and no positions, so the extension's Diagram Outline view and the
 * web viewer's HTML outline build the same list.
 */
import { edgeName, nodeName } from "./spoken.js";
import type { ViewModel, VmEdge, VmNode } from "./view-model.js";

export interface OutlineItem {
  /** Unique within the outline; a line that ends at two nodes is listed under both, with a different key. */
  key: string;
  /** The diagram id of the node or line, to select it. */
  id: string;
  kind: "node" | "line";
  /** What a screen reader says for the row. */
  label: string;
  /** False for a node or line the model cannot resolve. */
  resolved: boolean;
  /** A node's lines come first, then the nodes nested in it. */
  children: OutlineItem[];
}

function lineLabel(e: VmEdge, nodes: ReadonlyMap<string, VmNode>, near: VmNode | undefined, host: VmNode): string {
  const text = edgeName(e, nodes);
  return near && near.id !== host.id && near.attachedTo === host.id ? `${text} via port ${near.props?.name || near.label}` : text;
}

/** The outline of a diagram: top-level nodes, each with its lines and the nodes nested in it. */
export function buildOutline(vm: ViewModel | undefined): OutlineItem[] {
  if (!vm) return [];
  const nodes = new Map(vm.nodes.map((n) => [n.id, n]));
  const items = new Map<string, OutlineItem>();
  for (const n of vm.nodes) items.set(n.id, { key: n.id, id: n.id, kind: "node", label: nodeName(n), resolved: n.resolved, children: [] });
  // A port belongs to its owner, and a line to the node it ends at (to the owner when it ends at a port).
  const ownerOf = (n: VmNode): string | undefined => n.attachedTo ?? n.parent;
  for (const e of vm.edges) {
    const hosts = new Set<string>();
    for (const end of [e.source, e.target]) {
      const near = nodes.get(end);
      if (!near) continue;
      const host = near.attachedTo && nodes.has(near.attachedTo) ? nodes.get(near.attachedTo)! : near;
      if (hosts.has(host.id)) continue;
      hosts.add(host.id);
      items.get(host.id)!.children.push({ key: `${e.id}@${host.id}`, id: e.id, kind: "line", label: lineLabel(e, nodes, near, host), resolved: e.resolved, children: [] });
    }
  }
  const roots: OutlineItem[] = [];
  for (const n of vm.nodes) {
    const item = items.get(n.id)!, owner = ownerOf(n);
    const into = owner && owner !== n.id ? items.get(owner) : undefined;
    // Lines stay ahead of nested nodes whatever the order in which they were added.
    if (into) into.children.push(item); else roots.push(item);
  }
  for (const item of items.values()) item.children.sort((a, b) => Number(a.kind === "node") - Number(b.kind === "node"));
  return roots;
}

/** Number of rows, for a summary ("12 elements, 9 lines"). */
export function outlineCounts(items: readonly OutlineItem[]): { nodes: number; lines: number } {
  const seen = new Set<string>();
  let nodes = 0;
  const walk = (list: readonly OutlineItem[]): void => {
    for (const i of list) {
      if (i.kind === "node") nodes++; else seen.add(i.id);
      walk(i.children);
    }
  };
  walk(items);
  return { nodes, lines: seen.size };
}
