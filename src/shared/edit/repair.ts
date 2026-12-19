import { type Element } from "../model/types.js";

/** Keywords that SysML v2 lets one element switch between without changing its structure. */
const CONVERT_GROUPS: readonly (readonly string[])[] = [["part", "item"], ["action", "state"]];

const baseKind = (el: Element) => (el.isDefinition ? el.kind.replace(/ def$/, "") : el.kind);

/** The kinds `el` may be converted to (the other members of its keyword group), or an empty list. */
export function convertTargets(el: Element): string[] {
  const base = baseKind(el);
  const group = CONVERT_GROUPS.find((g) => g.includes(base));
  return group && (el.isDefinition || el.isUsage) ? group.filter((k) => k !== base) : [];
}

