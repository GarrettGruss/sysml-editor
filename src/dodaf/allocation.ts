/** Which system performs each system function (#199): the structure that owns it, else the system it is allocated to. No `vscode` import. */
import { isStructure } from "../diagram/create.js";
import type { Element } from "../shared/model/types.js";
import type { ModelReader } from "../shared/model/reader.js";
import { selectByMetadata } from "./library.js";

const within = (root: Element, el: Element): boolean => root.qualifiedName !== undefined && el.qualifiedName !== undefined && (el.qualifiedName === root.qualifiedName || el.qualifiedName.startsWith(`${root.qualifiedName}::`));

/** The system of each function in `fns`: its owner when that is a structure, else the tagged system named by an `allocate fn to sys` statement under `scope`. Functions with neither are left out. */
export function functionHomes(index: ModelReader, scope: Element, fns: readonly Element[]): Map<Element, Element> {
  const out = new Map<Element, Element>();
  const systems = new Set(selectByMetadata(index, "System").filter((s) => within(scope, s) && isStructure(s)));
  // A tagged definition is a performer too, even when usages typed by it exist (`allocate fn to SystemDef`).
  for (const s of selectByMetadata(index, "System", true)) if (within(scope, s) && isStructure(s)) systems.add(s);
  const isSystem = (e: Element): boolean => systems.has(e) || (e.isUsage && e.typeNames.some((t) => { const d = index.resolve(t, e); return d !== undefined && systems.has(d); }));
  const allocs: Element[] = [];
  const walk = (e: Element): void => {
    if (e.kind === "allocate" || e.kind === "allocation") allocs.push(e);
    for (const m of e.members) walk(m);
  };
  walk(scope);
  for (const f of fns) {
    if (f.owner && isStructure(f.owner) && f.owner.qualifiedName !== undefined) { out.set(f, f.owner); continue; }
    for (const a of allocs) {
      const ends = a.ends.map((n) => index.resolve(n, a));
      if (!ends.includes(f)) continue;
      const sys = ends.find((e): e is Element => e !== undefined && e !== f && isSystem(e));
      if (sys) { out.set(f, sys); break; }
    }
  }
  return out;
}
