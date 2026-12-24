// The address of a compartment row whose element has no name, so no qualified name (#1041): the entry, do and exit actions of a state and its
// transitions. It is the qualified name of the owner, the place among the owner's unnamed members of that kind and a fingerprint of the
// statement: `A::S::«entry0.1k2j3h»`. The place alone would lead to a neighbour once a member before it comes or goes; with the
// fingerprint the address of a statement that moved or changed leads to nothing, never to another statement.
import type { Element } from "../shared/model/types.js";
import type { ModelReader } from "../shared/model/reader.js";

const UNNAMED_ROW_KINDS = ["entry", "do", "exit", "transition"];
const PATTERN = /^(.*)::«(entry|do|exit|transition)(\d+)\.([0-9a-z]+)»$/s;

/** FNV-1a of the statement without its layout; undefined when the text is not at hand or older than the elements. */
function fingerprint(index: Pick<ModelReader, "getDocument">, m: Element): string | undefined {
  const d = index.getDocument(m.uri);
  if (d?.text === undefined || d.stale) return undefined;
  let h = 0x811c9dc5;
  for (const c of d.text.slice(m.range.start.offset, m.range.end.offset).replace(/\s+/g, " ").trim()) h = Math.imul(h ^ c.codePointAt(0)!, 0x01000193) >>> 0;
  return h.toString(36);
}

const twinsOf = (owner: Element, kind: string): Element[] => owner.members.filter((x) => x.kind === kind && x.name === undefined);

/** Whether a row address is one of an unnamed element, so not a qualified name. */
export const isUnnamedRow = (address: string): boolean => PATTERN.test(address);

/** The address of an element for a row: its qualified name, or the address of an unnamed state action or transition. */
export function rowAddress(index: Pick<ModelReader, "getDocument">, m: Element): string | undefined {
  if (m.name !== undefined) return m.qualifiedName;
  const owner = m.owner;
  if (owner?.qualifiedName === undefined || !UNNAMED_ROW_KINDS.includes(m.kind)) return undefined;
  const n = twinsOf(owner, m.kind).indexOf(m), print = fingerprint(index, m);
  return n < 0 || print === undefined ? undefined : `${owner.qualifiedName}::«${m.kind}${n}.${print}»`;
}

/** The element at an address from `rowAddress`, or undefined when it is not there any more. */
export function elementOfRowAddress(index: Pick<ModelReader, "findByQualifiedName" | "getDocument">, address: string): Element | undefined {
  const m = PATTERN.exec(address);
  if (!m) return index.findByQualifiedName(address)[0];
  for (const owner of index.findByQualifiedName(m[1]!)) {
    const hit = twinsOf(owner, m[2]!)[Number(m[3])];
    if (hit && fingerprint(index, hit) === m[4]) return hit;
  }
  return undefined;
}
