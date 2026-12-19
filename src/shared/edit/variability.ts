/**
 * Variability planners (D116): `variation` and `variant` declarations, marking an element a variation, and choosing a variant of
 * a variation point in a usage (`part :>> engine = engine::'4cylEngine';`). No `vscode`.
 */
import type { ModelReader } from "../model/reader.js";
import { variantName, variantsOf } from "../model/variability.js";
import { splitQualified } from "../model/names.js";
import { type Element } from "../model/types.js";

/** A variant to add: a name and, optionally, the definition it is typed by. */
export interface VariantSpec {
  name: string;
  type?: Element | string;
}

export interface VariationSpec {
  /** Usage keyword: `part`, `item`, `attribute`, `action`, ... */
  kind: string;
  /** Declare a `variation <kind> def` instead of a usage. */
  definition?: boolean;
  name: string;
  /** The type of a variation usage (a definition of the matching kind). */
  type?: Element | string;
  variants?: readonly VariantSpec[];
}

const sameName = (r: string, name: string): boolean => splitQualified(r).pop()?.replace(/^'(.*)'$/, "$1") === name;

/** The member of `usage` that redefines the variation point called `name`, when it has one. */
export function choiceMember(usage: Element, name: string): Element | undefined {
  return usage.members.find((m) => m.redefines.some((r) => sameName(r, name)));
}

/** Where the `= value` of a declaration header is (offsets in `head`): from the blank before `=`, the value, and the end of the value. */
export function valueSpan(head: string): { from: number; valueFrom: number; to: number } | undefined {
  const m = /(?:^|[^=!<>:\s])(\s*)=(?!=)(\s*)([^;{]*)/.exec(head);
  if (!m) return undefined;
  const pre = m[0].length - m[1]!.length - 1 - m[2]!.length - m[3]!.length;
  const from = m.index + pre;
  const valueFrom = from + m[1]!.length + 1 + m[2]!.length;
  return { from, valueFrom, to: valueFrom + m[3]!.trimEnd().length };
}

export const headOf = (index: ModelReader, el: Element): string => {
  const text = index.getDocument(el.uri)?.text ?? "";
  const end = el.bodyRange?.start.offset ?? Math.max(el.range.start.offset, el.range.end.offset - 1);
  return text.slice(el.range.start.offset, end);
};

/** The variant `member` (a redefinition in a usage) chooses, by the last name of its `= point::variant` value. */
export function chosenVariant(index: ModelReader, member: Element | undefined, point: Element): Element | undefined {
  if (!member) return undefined;
  const head = headOf(index, member);
  const v = valueSpan(head);
  if (!v) return undefined;
  const last = splitQualified(head.slice(v.valueFrom, v.to)).pop()?.replace(/^'(.*)'$/, "$1");
  return variantsOf(index, point).find((x) => variantName(x) === last);
}

