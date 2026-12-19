/**
 * Variability planners (D116): `variation` and `variant` declarations, marking an element a variation, and choosing a variant of
 * a variation point in a usage (`part :>> engine = engine::'4cylEngine';`). No `vscode`.
 */
import { type ModelIndex } from "../model/index.js";
import { isVariant, isVariation, leadingWords, variantName, variantsOf } from "../shared/model/variability.js";
import { quoteName, splitQualified } from "../shared/model/names.js";
import { type Element } from "../shared/model/types.js";
import { type ModelReader } from "../shared/model/reader.js";
import { planDeleteElement } from "./delete.js";
import { checkElement, describeElement } from "./guard.js";
import { buildDeclaration, insertWithImports, nameClash, type MemberSpec } from "./insert.js";
import { planRedefine } from "./redefine.js";
import { fail, type PlanResult, type TextEdit } from "./types.js";
import { validatePlan } from "./validate.js";
import { detectIndentUnit } from "./text.js";
import type { ImportNeed } from "./refs.js";

/** A variant to add: a name and, optionally, the definition it is typed by. */
export interface VariantSpec {
  name: string;
  type?: Element | string;
}

/** Usage kinds a variation can be of (`variation part def`, `variation attribute x`, ...). */
const VARIATION_KINDS = new Set(["part", "item", "attribute", "port", "action", "state", "requirement", "verification", "occurrence", "connection", "interface", "allocation", "constraint", "calc", "view", "use case", "analysis", "concern"]);

/** The usage keyword of a declaration kind: `part def` gives `part`. */
const usageKind = (kind: string): string => kind.replace(/\s+def$/, "");

/** Where the declaration's kind keyword starts: after a visibility keyword, before the other modifiers' kind. */
function kindStart(index: ModelIndex, el: Element): number {
  const text = index.getDocument(el.uri)?.text ?? "";
  const s = el.range.start.offset;
  const m = /^(?:(?:public|private|protected|abstract|variation|variant)\s+)*/.exec(text.slice(s, s + 200));
  return s + (m ? m[0].length : 0);
}

function variantDecl(index: ModelIndex, owner: Element, kind: string, v: VariantSpec): { ok: true; text: string; needs: ImportNeed[] } | { ok: false; reason: string } {
  const spec: MemberSpec = { kind: `variant ${kind}`, name: v.name, ...(v.type !== undefined ? { type: v.type } : {}) };
  return buildDeclaration(index, owner, spec);
}

/** Why `el` cannot be a variation, or undefined. */
function variationProblem(el: Element): string | undefined {
  if (!(el.isDefinition || el.isUsage)) return `${describeElement(el)} is a ${el.kind} and cannot be a variation.`;
  if (el.kind === "ref" || el.kind === "connection" || el.kind === "interface" || el.kind === "allocation") return `A ${el.kind} cannot be a variation.`;
  if (!VARIATION_KINDS.has(usageKind(el.kind))) return `A ${el.kind} cannot be a variation.`;
  return undefined;
}

/**
 * Add a `variant <kind> name [: Type];` to a variation. The kind keyword is the variation's own (`part` for `variation part def`).
 */
export function planAddVariant(index: ModelIndex, variation: Element, spec: VariantSpec): PlanResult {
  const c = checkElement(index, variation);
  if (!c.ok) return c;
  if (!isVariation(index, variation)) return fail(`${describeElement(variation)} is not a variation; make it one first (sysml_create_variation) or choose a variation.`);
  if (spec.name.trim() === "") return fail("Give the variant a name.");
  const dup = nameClash(index, variation, [spec.name]);
  if (dup) return fail(dup);
  const d = variantDecl(index, variation, usageKind(variation.kind), spec);
  if (!d.ok) return d;
  const r = insertWithImports(index, variation, [d.text], d.needs, "end");
  if (!r.ok) return r;
  return validatePlan(index, { ok: true, edits: r.edits, description: `Add variant ${spec.name} to ${describeElement(variation)}` });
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

/** `variation part def V { variant part a; variant part b; }` (or a usage) as a new member of `owner`. */
export function planCreateVariation(index: ModelIndex, owner: Element, spec: VariationSpec): PlanResult {
  const c = checkElement(index, owner);
  if (!c.ok) return c;
  if (!VARIATION_KINDS.has(spec.kind)) return fail(`'${spec.kind}' cannot be a variation; use part, item, attribute, port, action, state or another usage kind.`);
  if (spec.definition && spec.type !== undefined) return fail("A variation definition has no type; its variants are its members.");
  const dup = nameClash(index, owner, [spec.name, ...(spec.variants ?? []).map((v) => v.name)]);
  if (dup) return fail(dup);
  const names = (spec.variants ?? []).map((v) => v.name);
  if (new Set(names).size !== names.length) return fail("Two variants have the same name.");
  const head = buildDeclaration(index, owner, { kind: `variation ${spec.kind}${spec.definition ? " def" : ""}`, name: spec.name, ...(spec.type !== undefined ? { type: spec.type } : {}) });
  if (!head.ok) return head;
  const needs = [...head.needs];
  const unit = detectIndentUnit(c.state.text);
  const lines: string[] = [];
  for (const v of spec.variants ?? []) {
    const d = variantDecl(index, owner, spec.kind, v);
    if (!d.ok) return d;
    lines.push(unit + d.text);
    needs.push(...d.needs);
  }
  const decl = lines.length ? head.text.replace(/;$/, ` {\n${lines.join("\n")}\n}`) : head.text;
  const r = insertWithImports(index, owner, [decl], needs, "end");
  if (!r.ok) return r;
  return validatePlan(index, { ok: true, edits: r.edits, description: `Add variation ${spec.name} to ${describeElement(owner)}` });
}

/** Turn a definition or usage into a variation (`on`), or back into an ordinary element (`off`, only when it has no variants). */
export function planSetVariation(index: ModelIndex, el: Element, on: boolean): PlanResult {
  const c = checkElement(index, el);
  if (!c.ok) return c;
  const isVar = isVariation(index, el);
  if (on) {
    const p = variationProblem(el);
    if (p) return fail(p);
    if (isVar) return fail(`${describeElement(el)} is already a variation.`);
    if (isVariant(index, el)) return fail(`${describeElement(el)} is a variant; a variant is not also a variation here.`);
    if (leadingWords(index, el).includes("abstract")) return fail(`${describeElement(el)} is abstract; remove abstract first, a variation is written without it here.`);
    const at = kindStart(index, el);
    return validatePlan(index, { ok: true, edits: [{ uri: el.uri, range: { start: at, end: at }, newText: "variation " }], description: `Make ${describeElement(el)} a variation` });
  }
  if (!isVar) return fail(`${describeElement(el)} is not a variation.`);
  if (el.members.some((m) => isVariant(index, m))) return fail(`${describeElement(el)} still has variants; delete them first.`);
  // Only the element's own header: the keyword right before the range, or among the modifiers at its start (never an earlier element's).
  const text = c.state.text;
  const s0 = el.range.start.offset;
  const back = /variation\s+$/.exec(text.slice(Math.max(0, s0 - 40), s0));
  const fwd = /^(?:(?:public|private|protected|abstract)\s+)*?(variation\s+)/.exec(text.slice(s0, s0 + 200));
  let at: number, len: number;
  if (back) { at = s0 - back[0].length; len = back[0].length; }
  else if (fwd) { at = s0 + fwd[0].length - fwd[1]!.length; len = fwd[1]!.length; }
  else return fail("The variation keyword was not found.");
  return validatePlan(index, { ok: true, edits: [{ uri: el.uri, range: { start: at, end: at + len }, newText: "" }], description: `Make ${describeElement(el)} an ordinary ${el.kind}` });
}

/** Mark an existing member of a variation as a variant (`variant part a;`). */
export function planMarkVariant(index: ModelIndex, el: Element): PlanResult {
  const c = checkElement(index, el);
  if (!c.ok) return c;
  if (!el.owner || !isVariation(index, el.owner)) return fail(`${describeElement(el)} is not a member of a variation; only members of a variation are variants.`);
  if (isVariant(index, el)) return fail(`${describeElement(el)} is already a variant.`);
  if (!el.isUsage) return fail(`${describeElement(el)} is a ${el.kind}; a variant is a usage.`);
  if (leadingWords(index, el).includes("abstract")) return fail(`${describeElement(el)} is abstract; remove abstract first, a variant is written without it here.`);
  const at = kindStart(index, el);
  return validatePlan(index, { ok: true, edits: [{ uri: el.uri, range: { start: at, end: at }, newText: "variant " }], description: `Make ${describeElement(el)} a variant` });
}

const sameName = (r: string, name: string): boolean => splitQualified(r).pop()?.replace(/^'(.*)'$/, "$1") === name;

/** The member of `usage` that redefines the variation point called `name`, when it has one. */
export function choiceMember(usage: Element, name: string): Element | undefined {
  return usage.members.find((m) => m.redefines.some((r) => sameName(r, name)));
}

/** The text of a choice: `engine::'4cylEngine'`. */
export const choiceText = (point: Element, variant: Element): string => `${quoteName(point.name!)}::${quoteName(variantName(variant)!)}`;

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

/**
 * Choose the variant of the variation point `point` (a feature `usage` inherits) in `usage`: `part :>> engine = engine::'4cylEngine';`
 * is added, or the value of the redefinition already there is replaced. Without a `variant` the choice is cleared. Never edits the declaration of the point.
 */
export function planSetVariant(index: ModelIndex, usage: Element, point: Element, variant: Element | undefined): PlanResult {
  const c = checkElement(index, usage);
  if (!c.ok) return c;
  if (!usage.isUsage) return fail(`${describeElement(usage)} is a ${usage.kind}; a variant is chosen in a usage that inherits the variation point.`);
  if (point.name === undefined) return fail("The variation point has no name.");
  if (variantsOf(index, point).length === 0) return fail(`${describeElement(point)} is not a variation point.`);
  if (variant && !variantsOf(index, point).includes(variant)) return fail(`${(variantName(variant) ?? "variant")} is not a variant of ${describeElement(point)}.`);
  const own = choiceMember(usage, point.name);
  if (!own) {
    if (!variant) return fail(`${describeElement(usage)} has not chosen a variant of ${describeElement(point)}.`);
    return planRedefine(index, usage, point, { value: choiceText(point, variant) });
  }
  const head = headOf(index, own);
  const v = valueSpan(head);
  const s = own.range.start.offset;
  let edit: TextEdit;
  if (!variant) {
    if (!v) return fail(`${describeElement(usage)} has not chosen a variant of ${describeElement(point)}.`);
    if (!own.bodyRange && own.types.length === 0 && own.multiplicity === undefined) return planDeleteElement(index, own);
    edit = { uri: own.uri, range: { start: s + v.from, end: s + v.to }, newText: "" };
  } else if (v) edit = { uri: own.uri, range: { start: s + v.valueFrom, end: s + v.to }, newText: choiceText(point, variant) };
  else {
    const at = s + head.trimEnd().length;
    edit = { uri: own.uri, range: { start: at, end: at }, newText: ` = ${choiceText(point, variant)}` };
  }
  return validatePlan(index, { ok: true, edits: [edit], description: `${variant ? `Choose ${(variantName(variant) ?? "variant")} for` : "Clear the choice of"} ${describeElement(point)} in ${describeElement(usage)}` });
}
