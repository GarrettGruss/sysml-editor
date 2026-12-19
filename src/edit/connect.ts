import { type ModelIndex } from "../model/index.js";
import { quoteName } from "../shared/model/names.js";
import { type Element } from "../shared/model/types.js";
import { checkElement, describeElement } from "./guard.js";
import { insertWithImports, nameClash } from "./insert.js";
import { detectIndentUnit } from "./text.js";
import { newCommentDecl, trimBlankLines } from "./comment.js";
import { escapeTerminator } from "../shared/terminator.js";
import { enclosingPackage, referenceText, widenToPackageImport, type ImportNeed } from "./refs.js";
import { fail, type PlanFailure, type PlanResult } from "./types.js";
import { validatePlan } from "./validate.js";

type EndText = { ok: true; text: string; need?: ImportNeed } | PlanFailure;

/**
 * An end written relative to `owner` as a feature chain (`a.x`) when the element is nested in
 * the owner and the chain resolves to it; otherwise through the reference writer.
 */
function endText(index: ModelIndex, owner: Element, end: Element | string): EndText {
  if (typeof end === "string") {
    const t = end.trim();
    return t === "" || /[;{}\n]/.test(t) ? fail("The connection end is not a valid reference.") : { ok: true, text: t };
  }
  const names: string[] = [];
  let e: Element | undefined = end;
  for (; e && e !== owner; e = e.owner) {
    if (e.name === undefined) {
      names.length = 0;
      e = undefined;
      break;
    }
    names.unshift(quoteName(e.name));
  }
  if (e === owner && names.length > 0) {
    const chain = names.join(".");
    if (index.resolve(chain, owner) === end) return { ok: true, text: chain };
  }
  return referenceText(index, end, owner);
}

/** `decl;` becomes `decl { doc ... }` (a doc comment in the statement's body). */
function withDocBody(index: ModelIndex, owner: Element, decl: string, documentation: string): string {
  const unit = detectIndentUnit(index.getDocument(owner.uri)?.text ?? "");
  const doc = newCommentDecl("doc", escapeTerminator(trimBlankLines(documentation.replace(/\r\n/g, "\n"))), "\n", "");
  return decl.replace(/;$/, ` {\n${unit}${doc.split("\n").join("\n" + unit)}\n}`);
}

function plan(index: ModelIndex, owner: Element, decl: string, needs: ImportNeed[], description: string): PlanResult {
  const r = insertWithImports(index, owner, [decl], needs, "end");
  if (!r.ok) return r;
  return validatePlan(index, { ok: true, edits: r.edits, description });
}

/** The written forms of a connector between two features (D113): `connect a to b;`, `interface a to b;` and `bind a = b;` (`connect a = b` is not valid). */
export type ConnectorForm = "connect" | "interface" | "bind";

/** `connect a.x to b.y;`, `interface a.x to b.y;` or `bind a.x = b.y;` in `owner`; ends are written as feature chains relative to the owner. */
export function planConnect(index: ModelIndex, owner: Element, endA: Element | string, endB: Element | string, form: ConnectorForm = "connect", documentation?: string): PlanResult {
  const c = checkElement(index, owner);
  if (!c.ok) return c;
  const a = endText(index, owner, endA);
  if (!a.ok) return a;
  const b = endText(index, owner, endB);
  if (!b.ok) return b;
  const needs = [a.need, b.need].filter((x): x is ImportNeed => !!x);
  let decl = form === "bind" ? `bind ${a.text} = ${b.text};` : `${form} ${a.text} to ${b.text};`;
  if (documentation !== undefined && documentation.trim() !== "") decl = withDocBody(index, owner, decl, documentation);
  const what = form === "bind" ? "Bind" : form === "interface" ? "Interface" : "Connect";
  return plan(index, owner, decl, needs, `${what} ${a.text} ${form === "bind" ? "=" : "to"} ${b.text} in ${describeElement(owner)}`);
}

/** `satisfy <requirement> by <element>;` in `owner` (default: the package owning the satisfying element). */
export function planSatisfy(index: ModelIndex, requirement: Element, by: Element, owner?: Element): PlanResult {
  const target = owner ?? enclosingPackage(by.owner ?? by);
  if (!target) return fail(`${describeElement(by)} is not inside a package; choose where the satisfy statement goes.`);
  const c = checkElement(index, target);
  if (!c.ok) return c;
  if (!requirement.kind.includes("requirement")) return fail(`${describeElement(requirement)} is a ${requirement.kind}, not a requirement.`);
  const r = referenceText(index, requirement, target);
  if (!r.ok) return r;
  const b = endText(index, target, by);
  if (!b.ok) return b;
  // One wildcard import of the requirement's package, so later satisfy calls add no import of their own.
  const needs = [r.need ? widenToPackageImport(index, requirement, r.need) : undefined, b.need].filter((x): x is ImportNeed => !!x);
  return plan(index, target, `satisfy ${r.text} by ${b.text};`, needs, `${describeElement(by)} satisfies ${describeElement(requirement)}`);
}

export interface FlowSpec {
  name?: string;
  /** The item type: an element (written through the reference writer) or text. */
  itemType?: Element | string;
  documentation?: string;
}

/**
 * `flow [name] [of T] from a.x to b.y [{ doc /* ... *\/ }];` in `owner`; the ends are paths to features, written as given
 * (`detectThreat.scanReport`).
 */
export function planFlow(index: ModelIndex, owner: Element, from: string, to: string, spec: FlowSpec = {}): PlanResult {
  const c = checkElement(index, owner);
  if (!c.ok) return c;
  for (const t of [from, to]) if (t.trim() === "" || /[;{}\n]/.test(t)) return fail("A flow end must be a feature path or an element name or qualified name, such as answer.out or Pkg::RecordIncident.");
  const needs: ImportNeed[] = [];
  let head = "flow";
  if (spec.name !== undefined) {
    if (spec.name === "" || /[\u0000-\u001f\u007f]/.test(spec.name)) return fail("The name must be a single line of text.");
    const clash = nameClash(index, owner, [spec.name]);
    if (clash) return fail(clash);
    head += " " + quoteName(spec.name);
  }
  if (spec.itemType !== undefined) {
    let t: string;
    if (typeof spec.itemType === "string") t = spec.itemType.trim();
    else {
      const r = referenceText(index, spec.itemType, owner);
      if (!r.ok) return r;
      t = r.text;
      if (r.need) needs.push(r.need);
    }
    if (t === "" || /[;{}\n\s]/.test(t)) return fail("The item type is not a valid reference.");
    head += ` of ${t}`;
  }
  let decl = `${head} from ${from.trim()} to ${to.trim()};`;
  if (spec.documentation !== undefined && spec.documentation.trim() !== "") decl = withDocBody(index, owner, decl, spec.documentation);
  const r = insertWithImports(index, owner, [decl], needs, "end");
  if (!r.ok) return r;
  return validatePlan(index, { ok: true, edits: r.edits, description: `Flow from ${from.trim()} to ${to.trim()} in ${describeElement(owner)}` });
}

/** `allocate <source> to <target>;` in `owner` (default: the package owning the source); the ends are written so they resolve from there. */
export function planAllocate(index: ModelIndex, source: Element, target: Element, owner?: Element): PlanResult {
  if (source === target) return fail("An allocation needs two different elements.");
  const where = owner ?? enclosingPackage(source.owner ?? source);
  if (!where) return fail(`${describeElement(source)} is not inside a package; choose where the allocation goes.`);
  const c = checkElement(index, where);
  if (!c.ok) return c;
  const a = endText(index, where, source);
  if (!a.ok) return a;
  const b = endText(index, where, target);
  if (!b.ok) return b;
  const needs = [a.need, b.need].filter((x): x is ImportNeed => !!x);
  return plan(index, where, `allocate ${a.text} to ${b.text};`, needs, `Allocate ${describeElement(source)} to ${describeElement(target)}`);
}

/** `dependency from <client> to <supplier>;` in `owner` (default: the package owning the client). */
export function planDependency(index: ModelIndex, client: Element, supplier: Element, owner?: Element): PlanResult {
  if (client === supplier) return fail("A dependency needs two different elements.");
  const target = owner ?? enclosingPackage(client.owner ?? client);
  if (!target) return fail(`${describeElement(client)} is not inside a package; choose where the dependency goes.`);
  const c = checkElement(index, target);
  if (!c.ok) return c;
  const a = referenceText(index, client, target);
  if (!a.ok) return a;
  const b = referenceText(index, supplier, target);
  if (!b.ok) return b;
  const needs = [a.need, b.need].filter((x): x is ImportNeed => !!x);
  return plan(index, target, `dependency from ${a.text} to ${b.text};`, needs, `${describeElement(client)} depends on ${describeElement(supplier)}`);
}
