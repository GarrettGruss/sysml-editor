/**
 * Parts of a requirement (D117): `require constraint` and `assume constraint`, `stakeholder` and `frame concern` members.
 * Removal is a plain delete of the member. No `vscode`.
 */
import type { ModelIndex } from "../model/index.js";
import type { Element } from "../shared/model/types.js";
import { isRequirement } from "../shared/requirement-kind.js";
import { checkElement, describeElement } from "./guard.js";
import { buildDeclaration, insertWithImports, nameClash } from "./insert.js";
import { referenceText } from "./refs.js";
import { fail, type PlanResult } from "./types.js";
import { validatePlan } from "./validate.js";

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

const isConcern = (e: Element): boolean => e.kind === "concern" || e.kind === "concern def" || e.kind === "frame concern";

/** The first of `base`, `base2`, ... that `owner` has no member (own or inherited) of. */
function freeName(index: ModelIndex, owner: Element, base: string): string {
  let name = base;
  for (let i = 2; nameClash(index, owner, [name]) !== undefined && i < 1000; i++) name = `${base}${i}`;
  return name;
}

function insert(index: ModelIndex, owner: Element, spec: Parameters<typeof buildDeclaration>[2], body: string | undefined, description: string): PlanResult {
  const b = buildDeclaration(index, owner, spec);
  if (!b.ok) return b;
  const text = body === undefined ? b.text : b.text.replace(/;$/, ` { ${body} }`.replace("{  }", "{ }"));
  const r = insertWithImports(index, owner, [text], b.needs, "end");
  if (!r.ok) return r;
  return validatePlan(index, { ok: true, edits: r.edits, description });
}

function requirementOwner(index: ModelIndex, owner: Element, what: string): PlanResult | undefined {
  const c = checkElement(index, owner);
  if (!c.ok) return c;
  if (!isRequirement(owner)) return fail(`${describeElement(owner)} is a ${owner.kind}; ${what} goes into a requirement or requirement definition.`);
  return undefined;
}

/** Why `expression` cannot go between the braces of a constraint, or undefined: it must be one line with balanced braces, so it cannot close the constraint and add members. */
export function constraintExpressionProblem(expression: string): string | undefined {
  if (/[\u0000-\u001f\u007f]/.test(expression)) return "The constraint expression must be a single line of text.";
  const code = expression.replace(/"(?:[^"\\]|\\.)*"/g, '""').replace(/'(?:[^'\\]|\\.)*'/g, "''");
  let depth = 0;
  for (const ch of code) {
    if (ch === "{") depth++;
    else if (ch === "}" && --depth < 0) return "The constraint expression has a closing brace without an opening one.";
  }
  if (depth !== 0) return "The constraint expression has unbalanced braces.";
  if (/\*\/|\/\*|\/\//.test(code)) return "The constraint expression cannot contain comments.";
  return undefined;
}

/** `require constraint name { expression }` or the `assume` form in a requirement; the expression may be empty (`{ }`). */
export function planAddRequirementConstraint(index: ModelIndex, requirement: Element, which: "require" | "assume", spec: { name?: string; expression?: string } = {}): PlanResult {
  const bad = requirementOwner(index, requirement, `a ${which} constraint`);
  if (bad) return bad;
  const expression = spec.expression?.trim() ?? "";
  const bad2 = constraintExpressionProblem(expression);
  if (bad2) return fail(bad2);
  const name = spec.name ?? freeName(index, requirement, which === "require" ? "required" : "assumed");
  const dup = nameClash(index, requirement, [name]);
  if (dup) return fail(dup);
  return insert(index, requirement, { kind: `${which} constraint`, name }, expression, `Add ${which} constraint ${name} to ${describeElement(requirement)}`);
}

/** Why `usage` cannot be a stakeholder, or undefined. */
export function stakeholderProblem(usage: Element): string | undefined {
  if (usage.kind !== "part" || !usage.isUsage) return `${describeElement(usage)} is a ${usage.kind}; a stakeholder refers to a part usage.`;
  if (usage.name === undefined) return `${describeElement(usage)} has no name, so it cannot be referred to.`;
  return undefined;
}

/** `stakeholder name ::> partUsage;` in a requirement or concern; the name defaults to the part usage's name followed by `Role`. */
export function planAddStakeholder(index: ModelIndex, owner: Element, partUsage: Element, name?: string): PlanResult {
  const c = checkElement(index, owner);
  if (!c.ok) return c;
  if (!isRequirement(owner) && !isConcern(owner)) return fail(`${describeElement(owner)} is a ${owner.kind}; a stakeholder goes into a requirement or a concern.`);
  const problem = stakeholderProblem(partUsage);
  if (problem) return fail(problem);
  const chosen = name ?? freeName(index, owner, `${partUsage.name}Role`);
  const dup = nameClash(index, owner, [chosen]);
  if (dup) return fail(dup);
  const b = buildDeclaration(index, owner, { kind: "stakeholder", name: chosen });
  if (!b.ok) return b;
  // `::>` (references) cannot be written by the declaration builder: refer to the part usage through the reference writer.
  const ref = referenceText(index, partUsage, owner);
  if (!ref.ok) return ref;
  const r = insertWithImports(index, owner, [b.text.replace(/;$/, ` ::> ${ref.text};`)], [...b.needs, ...(ref.need ? [ref.need] : [])], "end");
  if (!r.ok) return r;
  return validatePlan(index, { ok: true, edits: r.edits, description: `Add stakeholder ${chosen} (${describeElement(partUsage)}) to ${describeElement(owner)}` });
}

/** `frame concern name;` (optionally typed by a concern definition) in a requirement. */
export function planAddFramedConcern(index: ModelIndex, requirement: Element, spec: { name?: string; concern?: Element } = {}): PlanResult {
  const bad = requirementOwner(index, requirement, "a framed concern");
  if (bad) return bad;
  if (spec.concern && spec.concern.kind !== "concern def") return fail(`${describeElement(spec.concern)} is a ${spec.concern.kind}; a framed concern is typed by a concern definition.`);
  const name = spec.name ?? freeName(index, requirement, "framed");
  const dup = nameClash(index, requirement, [name]);
  if (dup) return fail(dup);
  return insert(index, requirement, { kind: "frame concern", name, ...(spec.concern ? { type: spec.concern } : {}) }, undefined, `Add framed concern ${name} to ${describeElement(requirement)}`);
}
