/** Which element and content each DoDAF diagram view is drawn from when the architecture root is a package (#137, #138). No `vscode` import. */
import { createDiagram, addElements, isStructure, rootProblem } from "../diagram/create.js";
import type { DiagramDocument, DiagramKind } from "../diagram/format.js";
import { resolveDiagram, type SourceMapper } from "../diagram/resolve.js";
import { isActionLike, ownsMessages, type Element, type ModelIndex } from "../model/index.js";
import { selectByMetadata } from "./library.js";
import type { ViewId } from "./mapping.js";
import { VIEWS } from "./mapping.js";

export interface DiagramBuild {
  root: Element;
  kind: DiagramKind;
  /** Elements added to the diagram besides what the root shows. */
  extra: Element[];
  /** Edges of these statement kinds are dropped (SV-1 shows interfaces, SV-2 resource flows). */
  dropEdges?: readonly string[];
}

const FLOW_KINDS = ["message", "flow", "succession flow", "flow def"];


const isUnder = (anc: Element, e: Element): boolean => {
  for (let o = e.owner; o; o = o.owner) if (o === anc) return true;
  return false;
};

/** The elements of `selected` that are not nested in another element of `selected`. */
const outermost = (selected: Element[]): Element[] => selected.filter((e) => !selected.some((o) => o !== e && isUnder(o, e)));

/** Structures under `root` that are, or contain, an element of `tagged`; the richest first. */
function structuresHolding(root: Element, tagged: Element[]): Element[] {
  const score = (s: Element) => tagged.filter((t) => t === s || isUnder(s, t)).length;
  const set = new Set<Element>();
  for (const t of tagged) {
    if (t !== root && isStructure(t) && t.members.length > 0 && t.qualifiedName) set.add(t);
    for (let o = t.owner; o && o !== root; o = o.owner) if (isStructure(o) && o.qualifiedName) set.add(o);
  }
  return [...set].sort((a, b) => score(b) - score(a));
}

/** The diagrams to try for view `id`, best first. `p.root` is the architecture root; the last candidate is the plain root. */
export function candidateBuilds(index: ModelIndex, id: ViewId, kind: DiagramKind, root: Element): DiagramBuild[] {
  const under = (e: Element) => e.qualifiedName !== undefined && e.qualifiedName.startsWith(`${root.qualifiedName}::`);
  const tagged = (defs: readonly string[]) => defs.flatMap((d) => selectByMetadata(index, d).filter(under));
  const selects = VIEWS.find((v) => v.id === id)?.selects ?? [];
  const picks = tagged(selects);
  const plain: DiagramBuild[] = [root, ...picks].slice(0, 20).map((r) => ({ root: r, kind, extra: [] }));
  const withMessages = (defs: readonly string[]): DiagramBuild[] => {
    const holders = structuresHolding(root, tagged(defs)).filter(ownsMessages);
    if (ownsMessages(root)) holders.push(root);
    return holders.map((r) => ({ root: r, kind, extra: [] }));
  };
  switch (id) {
    case "OV-6c": return withMessages(["OperationalPerformer"]);
    case "SV-10c": return withMessages(["System"]);
    // OV-2 shows needlines and resource flows between performers (messages belong to OV-6c); OV-1 is the high-level concept: performers and their connections, no flows.
    case "OV-2": return [...structuresHolding(root, tagged(["OperationalPerformer", "OperationalExchange"])).map((r) => ({ root: r, kind, extra: [], dropEdges: ["message"] })), ...plain];
    case "OV-1": return [...structuresHolding(root, tagged(["OperationalPerformer"])).map((r) => ({ root: r, kind, extra: [], dropEdges: FLOW_KINDS })), ...plain];
    case "SV-1": case "SV-2": {
      const systems = structuresHolding(root, tagged(["System"])).filter((s) => s.members.some((m) => m.kind === "connect" || m.kind === "message" || m.kind.includes("interface") || m.kind.includes("flow")));
      const dropEdges = id === "SV-1" ? FLOW_KINDS : ["connect", "connection", "bind", "interface"];
      return [...systems.map((r) => ({ root: r, kind, extra: [], dropEdges })), ...plain];
    }
    case "SV-4": {
      const fns = outermost(tagged(["SystemFunction"]).filter(isActionLike));
      return fns.length ? [{ root: fns[0]!, kind, extra: fns.slice(1) }, ...plain] : plain;
    }
    case "CV-2": {
      const caps = outermost(tagged(["Capability"]));
      if (caps.length === 0) return plain;
      let owner = caps[0]!.owner;
      while (owner && !caps.every((c) => c.owner === owner || isUnder(owner!, c))) owner = owner.owner;
      const top = owner && owner.qualifiedName ? owner : root;
      return [{ root: top, kind, extra: caps.filter((c) => c.owner !== top) }, ...plain];
    }
    default: return plain;
  }
}

/** Why no candidate can head this view, for the gap the plan reports. */
export function missingRootAdvice(id: ViewId): string | undefined {
  if (id === "OV-6c") return "no tagged operational context owns a `message`: add messages between @OperationalPerformer parts in a part (e.g. `message m of Item from a to b;`)";
  if (id === "SV-10c") return "no @System owns a `message`: add messages between the parts of a @System part definition";
  return undefined;
}

/** Whether the candidate can head a diagram of its kind. */
export const buildable = (b: DiagramBuild): boolean => rootProblem(b.kind, b.root) === undefined;

export function makeDiagram(index: ModelIndex, b: DiagramBuild, sourceOf: SourceMapper): DiagramDocument {
  let doc = createDiagram(index, b.root.qualifiedName!, b.kind, { sourceOf });
  if (b.extra.length) doc = addElements(doc, index, b.extra, { sourceOf }).doc;
  if (b.dropEdges) {
    const res = resolveDiagram(doc, index, { sourceOf });
    const drop = new Set(doc.edges.filter((e) => b.dropEdges!.includes(res.get(e.id)?.kind ?? "")).map((e) => e.id));
    if (drop.size) doc = { ...doc, edges: doc.edges.filter((e) => !drop.has(e.id)) };
  }
  return doc;
}
