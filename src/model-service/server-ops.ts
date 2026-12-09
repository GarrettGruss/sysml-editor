/** Element references and ends for the planner operations of the Rust server (`model/plan`). Pure data helpers; no planning. */
import { isSynthetic, type Element } from "../model/index.js";

/** An element by qualified name, or by where it starts when it has none: the server turns it into a stable ID. */
export const ref = (e: Element): { $el: string | { uri: string; offset: number } } => ({ $el: e.qualifiedName ?? { uri: e.uri, offset: e.range.start.offset } });

/** An end of a line: an element, or text written as is (a path through an inheriting usage, a start or done node). */
export const endOf = (x: Element | string): { id: ReturnType<typeof ref> } | { text: string } =>
  typeof x === "string" ? { text: x } : isSynthetic(x) && (x.kind === "start" || x.kind === "done") ? { text: x.kind } : { id: ref(x) };

/** The arguments of a redefinition that the planner takes besides the two features. */
export const redefineArgs = (spec: { type?: Element | string; multiplicity?: string; value?: string }): Record<string, unknown> => ({
  ...(spec.type !== undefined ? { type: endOf(spec.type) } : {}),
  ...(spec.multiplicity !== undefined ? { multiplicity: spec.multiplicity } : {}),
  ...(spec.value !== undefined ? { value: spec.value } : {}),
});

const quote = (n: string): string => (/^[A-Za-z_][A-Za-z0-9_]*$/.test(n) ? n : `'${n.replace(/\\/g, "\\\\").replace(/'/g, "\\'")}'`);

/** The declaration of a new member that has a body or a value, written as text for the planner's `decl`. */
export function serverDecl(spec: { name?: string; shortName?: string; type?: string; multiplicity?: string; direction?: string; documentation?: string; value?: unknown }, keyword: string): string {
  const value = spec.value === undefined ? "" : typeof spec.value === "object" && spec.value !== null && "raw" in spec.value ? ` = ${String((spec.value as { raw: string }).raw)}` : typeof spec.value === "string" ? ` = ${JSON.stringify(spec.value)}` : ` = ${String(spec.value)}`;
  const head = `${spec.direction ? `${spec.direction} ` : ""}${keyword}${spec.shortName ? ` <${quote(spec.shortName)}>` : ""}${spec.name ? ` ${quote(spec.name)}` : ""}${spec.type?.trim() ? ` : ${spec.type.trim()}` : ""}${spec.multiplicity ? ` ${spec.multiplicity}` : ""}${value}`;
  const doc = spec.documentation?.replace(/\r\n/g, "\n").trim().replace(/\*\//g, "* /");
  return doc ? `${head} {\n  doc /* ${doc} */\n}` : `${head};`;
}
