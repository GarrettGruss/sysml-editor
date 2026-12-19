/** Use case planners (D121): `include use case i : U;` in a use case. No `vscode`. */
import type { Element } from "../model/types.js";
import { describeElement } from "./guard.js";

export const isUseCase = (e: Element): boolean => e.kind === "use case" || e.kind === "use case def";

/** Why `source` cannot include `target`, or undefined. */
export function includeProblem(source: Element, target: Element): string | undefined {
  if (source === target) return "the two elements are the same";
  if (!isUseCase(source)) return `${describeElement(source)} is a ${source.kind}; only a use case can include another`;
  if (target.kind !== "use case def") return `${describeElement(target)} is a ${target.kind}; the included element must be a use case definition`;
  return undefined;
}

