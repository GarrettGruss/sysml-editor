import type { ModelReader } from "../model/reader.js";
import { type Element } from "../model/types.js";
import { describeElement } from "./guard.js";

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

