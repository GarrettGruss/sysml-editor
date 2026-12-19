/**
 * Duplicate (design D108): copy the declaration text of one or more elements into an owner (the same one by default) under a
 * unique name, with or without owned contents and the copy's own outgoing references. Several elements make one plan.
 * Connections to elements outside the copy are not duplicated. Nothing here imports `vscode`.
 */
import { type Element } from "../model/types.js";
import { describeElement } from "./guard.js";
import { nestFamily } from "../nest-family.js";

export interface DuplicateOptions {
  /** Where the copies go; each element's own owner when absent. */
  owner?: Element;
  /** Copy the owned members too (default true). Without them the copy is the declaration alone, ending in `;`. */
  withContents?: boolean;
  /** Keep the copy's own outgoing references: its types, specializations, subsettings, redefinitions and references (default true). Nested members keep theirs. */
  withReferences?: boolean;
  /** The name of the copy; only for a single element. Refused when it clashes. Default `<name>_copy`, `<name>_copy2`, ... */
  name?: string;
}

const isPackage = (e: Element) => e.kind === "package" || e.kind.endsWith(" package");
const inside = (e: Element, root: Element): boolean => {
  for (let x: Element | undefined = e; x; x = x.owner) if (x === root) return true;
  return false;
};

/** Why `owner` cannot own a copy of `el`, or undefined. */
export function duplicateOwnerProblem(el: Element, owner: Element): string | undefined {
  if (inside(owner, el)) return `${describeElement(el)} cannot be copied into itself.`;
  if (owner === el.owner || isPackage(owner)) return undefined;
  const fam = nestFamily(el.kind);
  if ((fam !== undefined && nestFamily(owner.kind) === fam) || (el.owner && owner.kind === el.owner.kind)) return undefined;
  return `A ${owner.kind} cannot own a ${el.kind}.`;
}

