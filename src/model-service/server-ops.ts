/** Element references and ends for the planner operations of the Rust server (`model/plan`). Pure data helpers; no planning. */
import { isSynthetic } from "../shared/model/behavior.js";
import { type Element } from "../shared/model/types.js";

/** An element by qualified name, or by where it starts when it has none: the server turns it into a stable ID. */
export const ref = (e: Element): { $el: string | { uri: string; offset: number } } => {
  const r = { $el: e.qualifiedName ?? { uri: e.uri, offset: e.range.start.offset } };
  meant.set(r, e);
  return r;
};

/** The element each reference was made from: a qualified name alone does not say of which project it is. */
const meant = new WeakMap<object, Element>();

/** The elements the references of an operation were made from. */
export function referencedElements(op: unknown): Element[] {
  if (typeof op !== "object" || op === null) return [];
  const e = meant.get(op);
  return e ? [e] : Object.values(op).flatMap(referencedElements);
}

/** An end of a line: an element, or text written as is (a path through an inheriting usage, a start or done node). */
export const endOf = (x: Element | string): { id: ReturnType<typeof ref> } | { text: string } =>
  typeof x === "string" ? { text: x } : isSynthetic(x) && (x.kind === "start" || x.kind === "done") ? { text: x.kind } : { id: ref(x) };

/** The arguments of a redefinition that the planner takes besides the two features. */
export const redefineArgs = (spec: { type?: Element | string; multiplicity?: string; value?: string }): Record<string, unknown> => ({
  ...(spec.type !== undefined ? { type: endOf(spec.type) } : {}),
  ...(spec.multiplicity !== undefined ? { multiplicity: spec.multiplicity } : {}),
  ...(spec.value !== undefined ? { value: spec.value } : {}),
});

/** A value as the expression text written after `=`. */
export const valueExpr = (v: unknown): string => (typeof v === "object" && v !== null && "raw" in v ? String((v as { raw: string }).raw) : typeof v === "string" ? JSON.stringify(v) : String(v));
