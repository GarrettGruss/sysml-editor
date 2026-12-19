import { type ModelIndex } from "../model/index.js";
import { inheritedMembers } from "../shared/model/inherited.js";
import { quoteName } from "../shared/model/names.js";
import { type Element } from "../shared/model/types.js";
import { type ModelReader } from "../shared/model/reader.js";
import { declarationTokens, findRuns } from "./decl.js";
import { checkElement, describeElement } from "./guard.js";
import { importEdits, referenceText } from "./refs.js";
import { fail, type PlanResult, type TextEdit } from "./types.js";
import { validatePlan } from "./validate.js";
import { planSetSubsetting } from "./shorthand.js";

/** Whether `start` already specializes `goal`, directly or through other definitions (a cycle check). */
function reaches(index: ModelReader, start: Element, goal: Element): boolean {
  const seen = new Set<Element>();
  const walk = (e: Element): boolean => {
    if (e === goal) return true;
    if (seen.has(e)) return false;
    seen.add(e);
    return e.specializes.some((s) => {
      const t = index.resolve(s, e);
      return t !== undefined && walk(t);
    });
  };
  return walk(start);
}

/** The reader-only part of the specialization checks (same, cycle, duplicate): what the relationship-kind table shows without a planner. */
export function specializationProblem(index: ModelReader, source: Element, target: Element): string | undefined {
  if (source === target) return `${describeElement(source)} cannot specialize itself.`;
  if (reaches(index, source, target)) return `${describeElement(source)} already specializes ${describeElement(target)}.`;
  if (reaches(index, target, source)) return `${describeElement(target)} already specializes ${describeElement(source)}; the reverse would be a cycle.`;
  return undefined;
}

/**
 * `:> Target` on the declaration of definition `source` (a comma-separated entry when it already specializes something).
 * Refused: a source that is not a definition, a target of another kind, itself, an existing specialization, a cycle.
 */
export function planSpecialize(index: ModelIndex, source: Element, target: Element): PlanResult {
  const c = checkElement(index, source);
  if (!c.ok) return c;
  if (!source.isDefinition) return fail(`${describeElement(source)} is a ${source.kind}; only definitions can be specialized with this tool.`);
  if (!target.isDefinition || target.kind !== source.kind) return fail(`${describeElement(source)} is a ${source.kind} and can only specialize another ${source.kind}, not ${describeElement(target)} (a ${target.kind}).`);
  if (source === target) return fail(`${describeElement(source)} cannot specialize itself.`);
  if (reaches(index, source, target)) return fail(`${describeElement(source)} already specializes ${describeElement(target)}.`);
  if (reaches(index, target, source)) return fail(`${describeElement(target)} already specializes ${describeElement(source)}; the reverse would be a cycle.`);
  const r = referenceText(index, target, source.owner ?? source);
  if (!r.ok) return r;
  const toks = declarationTokens(c.state.text, source);
  while (toks.length && (toks[toks.length - 1]!.text === ";" || toks[toks.length - 1]!.text === "{")) toks.pop();
  if (!toks.length) return fail(`Could not find the declaration of ${describeElement(source)}.`);
  let edit: TextEdit;
  if (source.specializes.length > 0) {
    const last = source.specializes[source.specializes.length - 1]!;
    const run = findRuns(toks, last).pop();
    if (!run) return fail(`Could not find the current specialization '${last}' in the declaration of ${describeElement(source)}.`);
    const at = run.toks[run.toks.length - 1]!.end;
    edit = { uri: source.uri, range: { start: at, end: at }, newText: `, ${r.text}` };
  } else {
    const at = toks[toks.length - 1]!.end;
    edit = { uri: source.uri, range: { start: at, end: at }, newText: ` :> ${r.text}` };
  }
  const imp = importEdits(index, r.need ? [r.need] : []);
  if (!imp.ok) return imp;
  return validatePlan(index, { ok: true, edits: [...imp.edits, edit], description: `${describeElement(source)} specializes ${describeElement(target)}` });
}

const baseKind = (e: Element): string => e.kind.split(/\s+/).pop() ?? e.kind;

/** Every definition `e` is typed by, with what those specialize (the types its features conform to). */
function typesOf(index: ModelReader, e: Element): Set<Element> {
  const out = new Set<Element>();
  const walk = (d: Element | undefined, depth: number): void => {
    if (!d || out.has(d) || depth > 20) return;
    out.add(d);
    for (const s of d.specializes) walk(index.resolve(s, d), depth + 1);
  };
  for (const t of e.typeNames) walk(index.resolve(t, e), 0);
  return out;
}

/** Whether usage `start` already subsets `goal`, directly or through other usages (a cycle check). */
function subsetsReach(index: ModelReader, start: Element, goal: Element): boolean {
  const seen = new Set<Element>();
  const walk = (e: Element): boolean => {
    if (e === goal) return true;
    if (seen.has(e)) return false;
    seen.add(e);
    return e.subsets.some((s) => {
      const t = index.resolve(s, e);
      return t !== undefined && walk(t);
    });
  };
  return walk(start);
}

/** Why usage `source` cannot subset `target`, or undefined (also the check behind the relationship-kind table). */
export function subsettingProblem(index: ModelReader, source: Element, target: Element): string | undefined {
  if (source === target) return "the two elements are the same";
  if (!source.isUsage || !target.isUsage) return "subsetting relates two usages";
  // A usage can subset any usage its type conforms to (SysML): the same kind of usage, or one whose types the source's types specialize.
  if (baseKind(source) !== baseKind(target)) {
    const mine = typesOf(index, source);
    const theirs = [...typesOf(index, target)];
    if (!(theirs.length > 0 && theirs.some((t) => mine.has(t)))) return `${describeElement(source)} is a ${source.kind} and ${describeElement(target)} a ${target.kind}, and their types are not compatible`;
  }
  if (target.name === undefined) return `${describeElement(target)} has no name`;
  if (subsetsReach(index, source, target)) return `${describeElement(source)} already subsets ${describeElement(target)}`;
  if (subsetsReach(index, target, source)) return `${describeElement(target)} already subsets ${describeElement(source)}; the reverse would be a cycle`;
  return undefined;
}

/** `:> target` on the declaration of usage `source` (added to the subsetting it already has). Refused: other kinds, itself, an existing subsetting, a cycle. */
export function planSubset(index: ModelIndex, source: Element, target: Element): PlanResult {
  const c = checkElement(index, source);
  if (!c.ok) return c;
  const problem = subsettingProblem(index, source, target);
  if (problem !== undefined) return fail(`A subsetting cannot go from ${describeElement(source)} to ${describeElement(target)}: ${problem}.`);
  // A name the usage already sees (its own scope, or the features its owner inherits) is written as it is: no import.
  const simple = quoteName(target.name!);
  const seen = index.resolveAll(simple, source);
  let visible = seen.length === 1 && seen[0] === target;
  // Names resolve through inheritance: a feature of a supertype of an enclosing element is in scope too.
  for (let o = source.owner; !visible && o; o = o.owner) {
    if (o.members.some((m) => m !== source && (m.name === target.name))) break;
    visible = inheritedMembers(index, o).filter((i) => i.member.name === target.name).every((i) => i.member === target) && inheritedMembers(index, o).some((i) => i.member === target);
  }
  const r = visible ? ({ ok: true, text: simple } as const) : referenceText(index, target, source.owner ?? source);
  if (!r.ok) return r;
  const imp = importEdits(index, "need" in r && r.need ? [r.need] : []);
  if (!imp.ok) return imp;
  const p = planSetSubsetting(index, source, [...source.subsets, r.text]);
  if (!p.ok) return p;
  return validatePlan(index, { ok: true, edits: [...imp.edits, ...p.edits], description: `${describeElement(source)} subsets ${describeElement(target)}` });
}
