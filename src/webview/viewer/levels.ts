/**
 * One level per view in the gallery viewer (D255): what Open Inside, Go Up and the path do, from the level data of the manifest and the
 * origin kept in the history entry. Pure; the page draws the marker and the strip with the editor's code.
 */
import type { PathLevelState } from "../../diagram/protocol.js";
import type { Manifest, ManifestDiagram, ParentData } from "./data.js";

/** The node the reader opened and where it was; kept in the history entry, not in the address. Holds names, no model objects. */
export interface Origin {
  diagram: string;
  node: string;
  /** The node's name, for the last level of the path. */
  name: string;
  /** The inside is the definition's diagram. */
  viaDefinition?: boolean;
  parent?: Origin;
}

export const entryOf = (m: Manifest, id: string): ManifestDiagram | undefined => m.diagrams.find((d) => d.id === id);

/** The state a history entry holds, or none when it is not ours (a link opened directly, or an entry of another page). */
export function originOf(state: unknown): Origin | undefined {
  const read = (v: unknown, depth: number): Origin | undefined => {
    if (!v || typeof v !== "object" || depth > 50) return undefined;
    const o = v as Record<string, unknown>;
    if (typeof o["diagram"] !== "string" || typeof o["node"] !== "string" || typeof o["name"] !== "string") return undefined;
    const parent = read(o["parent"], depth + 1);
    return { diagram: o["diagram"], node: o["node"], name: o["name"], ...(o["viaDefinition"] === true ? { viaDefinition: true } : {}), ...(parent ? { parent } : {}) };
  };
  return read((state as { origin?: unknown } | null)?.origin, 0);
}

/** Ids of the nodes of a diagram that have a marker. */
export const markedNodes = (entry: ManifestDiagram): string[] => Object.keys(entry.levels?.inside ?? {});

export interface InsideChoice { entry: ManifestDiagram; viaDefinition: boolean }

/** The diagrams Open Inside offers for a node: one opens at once, several are a chooser, none shows the details. Ids the manifest lacks are dropped. */
export function insideChoices(m: Manifest, diagram: string, node: string): InsideChoice[] {
  const inside = entryOf(m, diagram)?.levels?.inside[node];
  if (!inside) return [];
  return inside.to.flatMap((id) => { const entry = entryOf(m, id); return entry && id !== diagram ? [{ entry, viaDefinition: inside.viaDefinition === true }] : []; });
}

export interface Level extends PathLevelState {
  /** The diagrams the level opens, and the node to select there. */
  to: string[];
  node?: string;
  /** The origin the opened diagram keeps: the one the reader had on the level's own diagram. */
  origin?: Origin;
}

/**
 * The path above a diagram (D185 as far as the viewer has it): with an origin the origin's path, then the opened node (`name : Definition`
 * when the diagram is the definition's); without one the owners of the root. Every level that has a diagram is a button except the last.
 */
export function pathOf(m: Manifest, id: string, origin?: Origin): Level[] {
  const own = (d: string): Level[] => (entryOf(m, d)?.levels?.path ?? []).map((l) => ({ label: l.label, button: (l.to?.length ?? 0) > 0, ...(l.qualifiedName !== undefined ? { qualifiedName: l.qualifiedName } : {}), to: l.to ?? [] }));
  const from = origin && entryOf(m, origin.diagram);
  if (!origin || !from) {
    const path = own(id);
    return path.length ? path : [{ label: entryOf(m, id)?.title ?? id, button: false, to: [] }];
  }
  const prefix = pathOf(m, origin.diagram, origin.parent);
  const last = prefix.pop();
  if (last) prefix.push({ ...last, button: true, to: [origin.diagram], node: origin.node, ...(origin.parent ? { origin: origin.parent } : {}) });
  const mine = own(id).pop();
  const label = origin.viaDefinition && mine ? `${origin.name} : ${mine.label}` : origin.name;
  return [...prefix, { label, button: false, to: [], ...(mine?.qualifiedName !== undefined ? { qualifiedName: mine.qualifiedName } : {}) }];
}

/** Where Go Up leads: the origin's diagram with the node opened, else the nearest owner's diagrams; empty when there is none. */
export function parentsOf(m: Manifest, id: string, origin?: Origin): ParentData[] {
  if (origin && entryOf(m, origin.diagram)) return [{ diagram: origin.diagram, node: origin.node }];
  return (entryOf(m, id)?.levels?.parent ?? []).filter((p) => entryOf(m, p.diagram));
}

/** The origin the opened diagram remembers. */
export const originFor = (from: { diagram: string; node: string; name: string; viaDefinition: boolean; origin?: Origin }): Origin => ({
  diagram: from.diagram, node: from.node, name: from.name, ...(from.viaDefinition ? { viaDefinition: true } : {}), ...(from.origin ? { parent: from.origin } : {}),
});
