// The address of a compartment row whose element has no name, so no qualified name (#1041): the entry, do and exit actions of a state and its
// transitions. It is the qualified name of the owner and the place among the owner's unnamed members of that kind: `A::S::«entry0»`.
import type { Element } from "../shared/model/types.js";
import type { ModelReader } from "../shared/model/reader.js";

const UNNAMED_ROW_KINDS = ["entry", "do", "exit", "transition"];
const PATTERN = /^(.*)::«(entry|do|exit|transition)(\d+)»$/;

/** The address of an element for a row: its qualified name, or the address of an unnamed state action or transition. */
export function rowAddress(m: Element): string | undefined {
  if (m.qualifiedName !== undefined) return m.qualifiedName;
  const owner = m.owner;
  if (m.name !== undefined || owner?.qualifiedName === undefined || !UNNAMED_ROW_KINDS.includes(m.kind)) return undefined;
  const n = owner.members.filter((x) => x.kind === m.kind && x.name === undefined).indexOf(m);
  return n < 0 ? undefined : `${owner.qualifiedName}::«${m.kind}${n}»`;
}

/** The element at an address from `rowAddress`, or undefined. */
export function elementOfRowAddress(index: Pick<ModelReader, "findByQualifiedName">, address: string): Element | undefined {
  const m = PATTERN.exec(address);
  if (!m) return index.findByQualifiedName(address)[0];
  for (const owner of index.findByQualifiedName(m[1]!)) {
    const hit = owner.members.filter((x) => x.kind === m[2] && x.name === undefined)[Number(m[3])];
    if (hit) return hit;
  }
  return undefined;
}
