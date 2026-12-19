import type { ModelIndex } from "../model/index.js";
import type { Element } from "../shared/model/types.js";
import { declStart, declarationTokens } from "./decl.js";
import { checkElement, describeElement } from "./guard.js";
import { fail, type PlanResult, type TextEdit } from "./types.js";
import { validatePlan } from "./validate.js";

const DIRECTED = new Set(["port", "item", "attribute"]);
const DIRECTIONS = new Set(["in", "out", "inout"]);

/** Whether a usage can have a direction: a port, item or attribute usage. */
export function canHaveDirection(el: Element, text?: string): boolean {
  if (!el.isUsage || !DIRECTED.has(el.kind.split(/\s+/).pop() ?? "")) return false;
  // An `end` feature (`end port e : Pw;`) takes no direction keyword.
  return text === undefined || !/\bend\s*(?:(?:in|out|inout|public|private|protected)\s+)*$/.test(text.slice(Math.max(0, el.range.start.offset - 60), el.range.start.offset));
}

/**
 * Set, change or remove (`undefined`) the direction of a port, item or attribute usage: the `in`, `out` or `inout` keyword in front of the
 * kind. Only that keyword is edited. A feature a usage inherits is never changed from the usage (the service refuses it).
 */
export function planSetDirection(index: ModelIndex, el: Element, direction: "in" | "out" | "inout" | undefined): PlanResult {
  const c = checkElement(index, el);
  if (!c.ok) return c;
  if (!canHaveDirection(el, c.state.text)) return fail(`${describeElement(el)} is a ${el.kind}${el.isUsage ? " (an end feature or not a port, item or attribute)" : ""}; only a port, item or attribute usage that is not an end feature has a direction.`);
  if (direction !== undefined && !DIRECTIONS.has(direction)) return fail("The direction must be in, out or inout.");
  if ((el.direction ?? undefined) === direction) return fail(direction === undefined ? `${describeElement(el)} has no direction.` : `${describeElement(el)} already has the direction ${direction}.`);
  const text = c.state.text;
  const toks = declarationTokens(text, el);
  const kindWord = el.kind.split(/\s+/).pop()!;
  const kindAt = toks.findIndex((t) => t.text === kindWord);
  if (kindAt < 0) return fail(`Could not find the declaration of ${describeElement(el)}.`);
  const dirAt = toks.slice(0, kindAt).findIndex((t) => DIRECTIONS.has(t.text));
  let edit: TextEdit;
  if (dirAt >= 0) {
    const d = toks[dirAt]!;
    const next = toks[dirAt + 1]!;
    edit = direction === undefined ? { uri: el.uri, range: { start: d.start, end: next.start }, newText: "" } : { uri: el.uri, range: { start: d.start, end: d.end }, newText: direction };
  } else {
    if (direction === undefined) return fail(`${describeElement(el)} has no direction.`);
    // After a visibility keyword, before everything else of the declaration.
    const start = declStart(text, el);
    const first = toks.find((t) => t.start >= start && !["public", "private", "protected"].includes(t.text)) ?? toks[0]!;
    edit = { uri: el.uri, range: { start: first.start, end: first.start }, newText: `${direction} ` };
  }
  return validatePlan(index, { ok: true, edits: [edit], description: direction === undefined ? `Remove the direction of ${describeElement(el)}` : `Make ${describeElement(el)} ${direction}` });
}
