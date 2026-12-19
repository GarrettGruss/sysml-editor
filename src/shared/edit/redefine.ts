import type { ModelReader } from "../model/reader.js";
import { inheritedMembers } from "../model/inherited.js";
import { isLibraryUri } from "../model/library-uri.js";
import { splitQualified } from "../model/names.js";
import { type Element } from "../model/types.js";
import { describeElement } from "./guard.js";

/** Optional parts of the redefining member. */
export interface RedefineSpec {
  /** An element (written through the reference writer) or text written as is. */
  type?: Element | string;
  /** `[0..1]`, `0..1`, `*`. */
  multiplicity?: string;
  /** Value expression text, written after `=`. */
  value?: string;
}

/** Kinds written with `:>>` in a usage body; relationship-like usages are not redefined this way. */
const REDEFINABLE = new Set(["ref", "part", "port", "attribute", "item", "action", "state", "requirement", "verification", "constraint", "calc", "analysis", "use case", "view", "viewpoint", "rendering", "concern", "occurrence", "event", "individual"]);

/** Why `member` cannot be redefined in `usage`, or undefined when it can. Also the check behind "offer Redefine". */
export function redefineProblem(index: ModelReader, usage: Element, member: Element): string | undefined {
  if (!usage.isUsage) return `${describeElement(usage)} is a ${usage.kind}; a feature can only be redefined in a usage.`;
  if (isLibraryUri(member.uri) || index.isReadOnly(member.uri)) return `${describeElement(member)} is a library or read-only member and cannot be redefined.`;
  if (isLibraryUri(usage.uri) || index.isReadOnly(usage.uri)) return `${describeElement(usage)} is in a read-only file.`;
  if (member.name === undefined) return "An unnamed feature cannot be redefined.";
  const inherited = inheritedMembers(index, usage).some((i) => i.member === member);
  if (!inherited) {
    const redefined = usage.members.some((m) => m.redefines.some((r) => splitQualified(r).pop() === member.name));
    return redefined
      ? `${describeElement(usage)} already redefines '${member.name}'.`
      : `${describeElement(member)} is not inherited by ${describeElement(usage)}.`;
  }
  if (member.ends.length >= 2 || !REDEFINABLE.has(member.kind)) return `A ${member.kind} such as ${describeElement(member)} cannot be redefined.`;
  return undefined;
}

/**
 * The feature a nested path such as `engine.power` names for `usage`: the first segment among the features the usage inherits,
 * each next one among the features of the previous feature (its own members and what its type gives it). A string is the reason it does not resolve.
 */
export function resolveRedefinePath(index: ModelReader, usage: Element, path: string): Element | string {
  const segs = path.split(".").map((s) => s.trim().replace(/^'(.*)'$/, "$1"));
  if (!segs.length || segs.some((s) => s === "")) return `'${path}' is not a feature path such as engine.power.`;
  let cur: Element = usage;
  for (let i = 0; i < segs.length; i++) {
    const seg = segs[i]!;
    const pool: Element[] = i === 0 ? inheritedMembers(index, usage).map((x) => x.member) : [...cur.members, ...inheritedMembers(index, cur).map((x) => x.member)];
    const hit = pool.find((m) => m.name === seg || m.shortName === seg);
    if (!hit) return i === 0 ? `${describeElement(usage)} does not inherit a feature named '${seg}'.` : `${describeElement(cur)} has no feature named '${seg}'.`;
    cur = hit;
  }
  return cur;
}

/** Why the nested feature `member`, reached by `path`, cannot be redefined in `usage`, or undefined when it can. */
export function redefinePathProblem(index: ModelReader, usage: Element, member: Element, path: string): string | undefined {
  if (!usage.isUsage) return `${describeElement(usage)} is a ${usage.kind}; a feature can only be redefined in a usage.`;
  if (isLibraryUri(usage.uri) || index.isReadOnly(usage.uri)) return `${describeElement(usage)} is in a read-only file.`;
  if (isLibraryUri(member.uri) || index.isReadOnly(member.uri)) return `${describeElement(member)} is a library or read-only member and cannot be redefined.`;
  if (member.ends.length >= 2 || !REDEFINABLE.has(member.kind)) return `A ${member.kind} such as ${describeElement(member)} cannot be redefined.`;
  const flat = path.replace(/\s+/g, "");
  if (usage.members.some((m) => m.redefines.some((r) => r.replace(/\s+/g, "") === flat))) return `${describeElement(usage)} already redefines '${path}'.`;
  return undefined;
}

