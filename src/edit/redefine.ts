import { inheritedMembers, isLibraryUri, quoteName, splitQualified, type Element, type ModelIndex } from "../model/index.js";
import { checkElement, describeElement } from "./guard.js";
import { insertWithImports, normalizeMultiplicity } from "./insert.js";
import { referenceText, type ImportNeed } from "./refs.js";
import { fail, type PlanResult } from "./types.js";
import { validatePlan } from "./validate.js";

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
export function redefineProblem(index: ModelIndex, usage: Element, member: Element): string | undefined {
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
 * `attribute :>> mass;` in the body of `usage` for the inherited feature `member` (kind keyword and direction
 * copied), creating the body when the usage ends with `;`. Never edits the file that declares the feature (design D100).
 */
export function planRedefine(index: ModelIndex, usage: Element, member: Element, spec: RedefineSpec = {}): PlanResult {
  const c = checkElement(index, usage);
  if (!c.ok) return c;
  const problem = redefineProblem(index, usage, member);
  if (problem !== undefined) return fail(problem);
  const needs: ImportNeed[] = [];
  let text = `${member.direction ? member.direction + " " : ""}${member.isReference && member.kind !== "ref" ? "ref " : ""}${member.kind} :>> ${quoteName(member.name!)}`;
  if (spec.type !== undefined) {
    let t: string;
    if (typeof spec.type === "string") t = spec.type.trim();
    else {
      const r = referenceText(index, spec.type, usage);
      if (!r.ok) return r;
      t = r.text;
      if (r.need) needs.push(r.need);
    }
    if (t === "" || /[;{}\n]/.test(t)) return fail("The type is not a valid reference.");
    text += ` : ${t}`;
  }
  if (spec.multiplicity !== undefined) {
    const m = normalizeMultiplicity(spec.multiplicity);
    if (!m) return fail(`'${spec.multiplicity}' is not a valid multiplicity.`);
    text += m;
  }
  if (spec.value !== undefined) {
    const v = spec.value.trim();
    if (v === "" || /[;{}\n]/.test(v)) return fail("The value is not a valid expression.");
    text += ` = ${v}`;
  }
  const r = insertWithImports(index, usage, [text + ";"], needs, "end");
  if (!r.ok) return r;
  return validatePlan(index, { ok: true, edits: r.edits, description: `Redefine ${member.name} in ${describeElement(usage)}` });
}
