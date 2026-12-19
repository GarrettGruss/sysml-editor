import type { ModelReader } from "../model/reader.js";
import { inheritedMembers } from "../model/inherited.js";
import { quoteName } from "../model/names.js";
import { type Element } from "../model/types.js";
import { describeElement } from "./guard.js";

/**
 * Why a member named `names` cannot go into `owner` (or why `ignore`, already there, cannot take
 * them), or undefined: a sibling in any declaration of the owner (a package declared in several
 * files), the other top-level elements when there is no owner, or a feature the owner inherits.
 */
export function nameClash(index: ModelReader, owner: Element | undefined, names: readonly (string | undefined)[], ignore?: Element): string | undefined {
  const wanted = names.filter((n): n is string => n !== undefined);
  const taken = (m: Element) => m !== ignore && m.kind !== "import" && m.kind !== "expose";
  if (!owner) {
    if (!ignore) return undefined;
    const roots = [...(index.getDocument(ignore.uri)?.model.roots ?? []), ...wanted.flatMap((n) => index.findByQualifiedName(quoteName(n)).filter((x) => !x.owner))];
    const hit = wanted.find((n) => roots.some((m) => taken(m) && (m.name === n || m.shortName === n)));
    return hit !== undefined ? `There is already a top-level element named '${hit}'.` : undefined;
  }
  const owners = owner.qualifiedName !== undefined ? index.findByQualifiedName(owner.qualifiedName).filter((o) => o === owner || o.kind === owner.kind) : [owner];
  for (const o of owners.includes(owner) ? owners : [owner, ...owners]) {
    for (const n of wanted) if (o.members.some((m) => taken(m) && (m.name === n || m.shortName === n))) return `${describeElement(owner)} already has a member named '${n}'.`;
  }
  for (const i of inheritedMembers(index, owner)) {
    if (i.member === ignore) continue;
    const n = wanted.find((w) => i.member.name === w || i.member.shortName === w);
    if (n !== undefined) return `'${n}' is already inherited by ${describeElement(owner)} from ${describeElement(i.declaredIn)}; redefinition is not offered, so choose another name.`;
  }
  return undefined;
}

