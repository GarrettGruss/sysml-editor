/**
 * Parts of a requirement (D117): `require constraint` and `assume constraint`, `stakeholder` and `frame concern` members.
 * Removal is a plain delete of the member. No `vscode`.
 */
import type { Element } from "../model/types.js";

export type RequirementPartKind = "require" | "assume" | "stakeholder" | "frame";

/** The part a member of a requirement is, or undefined for any other member. */
export function requirementPartKind(el: Element): RequirementPartKind | undefined {
  switch (el.kind) {
    case "require constraint": return "require";
    case "assume constraint": return "assume";
    case "stakeholder": return "stakeholder";
    case "frame concern": return "frame";
    default: return undefined;
  }
}

