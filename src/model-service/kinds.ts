/**
 * The declaration kinds that can be added to the model, and where. The single source for the tree's Add Child
 * list, the diagram palette, the agent tool's enum and the check in `ModelService.addElement`. No `vscode`
 * import, no DOM.
 */
import type { Element } from "../shared/model/types.js";
import { inheritedMembers } from "../shared/model/inherited.js";
import type { ModelReader } from "../shared/model/reader.js";

export const DEFINITION_KINDS = ["package", "part def", "port def", "attribute def", "item def", "action def", "state def", "requirement def", "verification def", "use case def"];
export const USAGE_KINDS = ["part", "port", "attribute", "item", "action", "state", "requirement", "verification", "use case"];
/** Control nodes of an action: they are only offered inside an action or an action definition (design D20). */
export const CONTROL_KINDS = ["fork", "join", "decide", "merge"];
/** Timeslices and snapshots (grammar `portionUsage`): members of an occurrence, item or part, or of another portion (D113, D116). */
export const PORTION_KINDS = ["timeslice", "snapshot"];
const PORTION_OWNERS = new Set(["occurrence", "occurrence def", "item", "item def", "part", "part def", ...PORTION_KINDS]);
/** The start and done nodes of an action: written as `first start;` and `then done;`, once each (design D113). */
export const PSEUDO_KINDS = ["start", "done"];
/** Constraints and framed concerns of a requirement (D117); a stakeholder needs a part usage and is added by `sysml_requirement_part` and the requirements editor. */
export const REQUIREMENT_PART_KINDS = ["require constraint", "assume constraint", "frame concern"];
const isRequirementOwner = (e: Element): boolean => e.kind === "requirement" || e.kind === "requirement def";
/** A state a part exhibits (`exhibit state s;`), only inside a part or a part definition (D113, D115). */
export const EXHIBIT_KIND = "exhibit state";
/** Actors and the subject of a use case (D121): members of a `use case` or `use case def`. */
export const CASE_MEMBER_KINDS = ["actor", "subject"];
const isUseCaseOwner = (e: Element): boolean => e.kind === "use case" || e.kind === "use case def";
/** Every kind that can be added somewhere. */
export const ALL_KINDS: readonly string[] = [...DEFINITION_KINDS, ...USAGE_KINDS, EXHIBIT_KIND];

/** Every kind an agent can create (the control nodes only inside actions). */
export const CREATABLE_KINDS: readonly string[] = [...ALL_KINDS, ...CONTROL_KINDS, ...PSEUDO_KINDS, ...CASE_MEMBER_KINDS, ...REQUIREMENT_PART_KINDS, ...PORTION_KINDS];

const isActionOwner = (e: Element): boolean => e.kind === "action" || e.kind === "action def";
const isStateOwner = (e: Element): boolean => e.kind === "state" || e.kind === "state def" || e.kind === "exhibit state";
const isPartOwner = (e: Element): boolean => e.kind === "part" || e.kind === "part def";

/** Declaration kinds that may be added under an element. */
export function allowedChildKinds(owner: Element): string[] {
  const isPackage = owner.kind === "package" || owner.kind.endsWith(" package");
  if (isPackage) return ALL_KINDS.filter((k) => k !== EXHIBIT_KIND);
  if (!(owner.isDefinition || owner.isUsage)) return [];
  const portions = PORTION_OWNERS.has(owner.kind) ? PORTION_KINDS : [];
  if (isActionOwner(owner)) return [...USAGE_KINDS, ...CONTROL_KINDS, ...PSEUDO_KINDS];
  if (isStateOwner(owner)) return [...USAGE_KINDS, ...PSEUDO_KINDS];
  if (isUseCaseOwner(owner)) return [...USAGE_KINDS, ...CASE_MEMBER_KINDS, ...portions];
  return [...USAGE_KINDS, ...(isPartOwner(owner) ? [EXHIBIT_KIND] : []), ...(isRequirementOwner(owner) ? [...REQUIREMENT_PART_KINDS, "subject"] : []), ...portions];
}

/** Whether `owner` has a subject: its own, or (a usage) one inherited from its definition. */
export function hasSubject(index: ModelReader | undefined, owner: Element): boolean {
  if (owner.members.some((m) => m.kind === "subject")) return true;
  return index !== undefined && inheritedMembers(index, owner).some((m) => m.member.kind === "subject");
}

/** Why `kind` cannot be added to `owner`, or undefined when it can. The only check of a kind that comes from outside. */
export function kindProblem(owner: Element, kind: unknown, index?: ModelReader): string | undefined {
  if (typeof kind !== "string" || kind.trim() === "") return "Choose what to add.";
  const allowed = allowedChildKinds(owner);
  if (allowed.includes(kind)) {
    if (kind !== "subject" || !hasSubject(index, owner)) return undefined;
    const name = `${owner.kind}${owner.name !== undefined ? ` '${owner.name}'` : ""}`;
    if (owner.members.some((m) => m.kind === "subject")) return `${name} already has a subject; ${isRequirementOwner(owner) ? "a requirement" : "a use case"} has one.`;
    return `${name} inherits a subject from its definition; change the definition.`;
  }
  const where = `${owner.kind}${owner.name !== undefined ? ` '${owner.name}'` : ""}`;
  return allowed.length ? `A ${kind.length > 40 ? "kind of element" : `'${kind}'`} cannot be added to ${where}. Allowed: ${allowed.join(", ")}.` : `A ${owner.kind} cannot have members.`;
}
