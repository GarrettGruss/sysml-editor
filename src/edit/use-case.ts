/** Use case planners (D121): `include use case i : U;` in a use case. No `vscode`. */
import type { ModelIndex } from "../model/index.js";
import type { Element } from "../shared/model/types.js";
import { checkElement, describeElement } from "./guard.js";
import { buildDeclaration, insertWithImports, nameClash } from "./insert.js";
import { fail, type PlanResult } from "./types.js";
import { validatePlan } from "./validate.js";

export const isUseCase = (e: Element): boolean => e.kind === "use case" || e.kind === "use case def";

/** Why `source` cannot include `target`, or undefined. */
export function includeProblem(source: Element, target: Element): string | undefined {
  if (source === target) return "the two elements are the same";
  if (!isUseCase(source)) return `${describeElement(source)} is a ${source.kind}; only a use case can include another`;
  if (target.kind !== "use case def") return `${describeElement(target)} is a ${target.kind}; the included element must be a use case definition`;
  return undefined;
}

/** The first of `base`, `base2`, ... that `owner` has no member of. */
function freeName(index: ModelIndex, owner: Element, base: string): string {
  let name = base;
  for (let i = 2; nameClash(index, owner, [name]) !== undefined && i < 1000; i++) name = `${base}${i}`;
  return name;
}

/** `include use case <name> : <target>;` in the body of the use case `source`. The name defaults to the target's name in lower camel case. */
export function planInclude(index: ModelIndex, source: Element, target: Element, name?: string): PlanResult {
  const c = checkElement(index, source);
  if (!c.ok) return c;
  const problem = includeProblem(source, target);
  if (problem) return fail(`An include cannot go from ${describeElement(source)} to ${describeElement(target)}: ${problem}.`);
  if (target.name === undefined) return fail(`${describeElement(target)} has no name.`);
  const base = name ?? target.name.charAt(0).toLowerCase() + target.name.slice(1);
  const chosen = name ?? freeName(index, source, base);
  const dup = nameClash(index, source, [chosen]);
  if (dup) return fail(dup);
  const b = buildDeclaration(index, source, { kind: "include use case", name: chosen, type: target });
  if (!b.ok) return b;
  const r = insertWithImports(index, source, [b.text], b.needs, "end");
  if (!r.ok) return r;
  return validatePlan(index, { ok: true, edits: r.edits, description: `${describeElement(source)} includes ${describeElement(target)}` });
}
