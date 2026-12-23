/**
 * One level per view in the gallery viewer (D255): what Open Inside, Go Up and the path do, from the level data of the manifest and the
 * origin kept in the history entry. Pure; the page draws the marker and the strip with the editor's code.
 */
import type { PathLevelState } from "../../diagram/protocol.js";
import type { InsideData, Manifest, ManifestDiagram, ParentData, PathData } from "./data.js";

/** The node the reader opened and where it was; kept in the history entry, not in the address. Its names are in the manifest. */
export interface Origin {
  diagram: string;
  node: string;
  parent?: Origin;
}

export const entryOf = (m: Manifest, id: string): ManifestDiagram | undefined => m.diagrams.find((d) => d.id === id);

/** The state a history entry holds, or none when it is not ours (a link opened directly, or an entry of another page). */
export function originOf(state: unknown): Origin | undefined {
  const read = (v: unknown, depth: number): Origin | undefined => {
    if (!v || typeof v !== "object" || depth > 50) return undefined;
    const o = v as Record<string, unknown>;
    if (typeof o["diagram"] !== "string" || typeof o["node"] !== "string") return undefined;
    const parent = read(o["parent"], depth + 1);
    return { diagram: o["diagram"], node: o["node"], ...(parent ? { parent } : {}) };
  };
  return read((state as { origin?: unknown } | null)?.origin, 0);
}

/** Ids of the nodes of a diagram that have a marker. */
export const markedNodes = (entry: ManifestDiagram): string[] => Object.keys(entry.levels?.inside ?? {});

/** The diagrams Open Inside offers for a node: one opens at once, several are a chooser, none shows the details. Ids the manifest lacks are dropped. */
export function insideChoices(m: Manifest, diagram: string, node: string): ManifestDiagram[] {
  const all = entryOf(m, diagram)?.levels?.inside;
  const inside = all && Object.hasOwn(all, node) ? all[node] : undefined;
  if (!inside) return [];
  return inside.to.flatMap((id) => { const entry = entryOf(m, id); return entry && id !== diagram ? [entry] : []; });
}

export interface Level extends PathLevelState {
  /** The level is the title of the diagram (#1032). */
  title?: true;
  /** The diagrams the level opens. */
  to: string[];
  /** What to select there: the node the reader opened, else the element of the next level. */
  node?: string;
  showing?: string;
}

/** What is inside the node the origin names, when the diagram `id` is there; else the origin says nothing about this diagram. */
const cameFrom = (m: Manifest, id: string, o: Origin | undefined): InsideData | undefined => {
  const inside = o && entryOf(m, o.diagram)?.levels?.inside;
  const at = inside && Object.hasOwn(inside, o.node) ? inside[o.node] : undefined;
  return at?.to.includes(id) ? at : undefined;
};

/**
 * The path above a diagram, as in the editor (D185): with an origin the origin's path, the nodes that contain the opened node, then its
 * element (`name : Definition` when the diagram is the definition's); without one the owners of the root. The last level is never a button.
 */
export function pathOf(m: Manifest, id: string, origin?: Origin): Level[] {
  const levels = levelsAbove(m, id, origin);
  return levels.map((l, i) => {
    const next = levels[i + 1];
    if (!next) return { label: l.label, button: false, to: [], ...(l.qualifiedName !== undefined ? { qualifiedName: l.qualifiedName } : {}) };
    return { ...l, button: l.to.length > 0, ...(l.node === undefined && next.qualifiedName !== undefined ? { showing: next.qualifiedName } : {}) };
  });
}

function levelsAbove(m: Manifest, id: string, origin?: Origin): Omit<Level, "button">[] {
  const plain = (path: readonly PathData[]) => path.map((l) => ({ label: l.label, ...(l.title ? { title: true as const } : {}), ...(l.qualifiedName !== undefined ? { qualifiedName: l.qualifiedName } : {}), to: (l.to ?? []).filter((d) => entryOf(m, d)) }));
  const at = cameFrom(m, id, origin);
  if (!origin || !at) {
    const path = plain(entryOf(m, id)?.levels?.path ?? []);
    return path.length ? path : [{ label: entryOf(m, id)?.title ?? id, to: [] }];
  }
  const prefix = levelsAbove(m, origin.diagram, origin.parent);
  // An origin level opens the origin diagram, whatever other diagrams its element is the root of.
  prefix.push({ ...prefix.pop()!, to: [origin.diagram], node: origin.node });
  // What is inside a node does not know which of its diagrams opens: when this one shares its element with others, the element lists them and the title of this one ends the path (#1032).
  const own = plain(entryOf(m, id)?.levels?.path ?? []), title = own.at(-1);
  const shared = title?.title && own.length >= 2 ? own.at(-2) : undefined;
  const way = plain(at.path);
  if (title?.title && shared && way.length) way.push({ ...way.pop()!, to: shared.to }, { label: title.label, title: true, to: [] });
  return [...prefix, ...way];
}

/** Where Go Up leads: the origin's diagram with the node opened, else the nearest owner's diagrams; empty when there is none. */
export function parentsOf(m: Manifest, id: string, origin?: Origin): ParentData[] {
  if (origin && cameFrom(m, id, origin)) return [{ diagram: origin.diagram, node: origin.node }];
  return (entryOf(m, id)?.levels?.parent ?? []).filter((p) => entryOf(m, p.diagram));
}

/** The origin a diagram above gets back: the one it had when the reader went in from it (`originAfterGoUp` of the editor). */
export function originAfter(origin: Origin | undefined, to: string): Origin | undefined {
  for (let o = origin; o; o = o.parent) if (o.diagram === to) return o.parent;
  return undefined;
}

export interface Rect { left: number; top: number; right: number; bottom: number }

/** Where the chooser goes: beside the part (right, else left), else below it, always inside the window. */
export function placeChooser(at: Rect, size: { w: number; h: number }, win: { w: number; h: number }, gap = 8): { left: number; top: number } {
  const clamp = (v: number, most: number): number => Math.max(gap, Math.min(v, most - gap));
  const top = clamp(at.top, win.h - size.h);
  if (at.right + gap + size.w + gap <= win.w) return { left: clamp(at.right + gap, win.w - size.w), top };
  if (at.left - gap - size.w >= gap) return { left: at.left - gap - size.w, top };
  return { left: clamp(at.left, win.w - size.w), top: clamp(at.bottom + gap, win.h - size.h) };
}
