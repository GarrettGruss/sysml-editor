/** D96: the one table of relationship kinds, for a pair of elements: which are valid, and why the others are not. No `vscode`. */
import type { ModelIndex } from "../model/index.js";
import type { Element } from "../shared/model/types.js";
import type { ModelReader } from "../shared/model/reader.js";
import { isActionNode, isControlNode, isStateNode } from "../shared/model/behavior.js";
import { describeElement } from "./guard.js";
import { planAllocate, planDependency, planSatisfy } from "./connect.js";
import { planDerivation, planVerify } from "./requirements.js";
import { planSpecialize, planSubset, specializationProblem, subsettingProblem } from "./specialize.js";
import { includeProblem, planInclude } from "./use-case.js";
import type { PlanResult } from "./types.js";

export type RelationshipKind = "specialization" | "satisfy" | "verify" | "derivation" | "allocate" | "dependency" | "connection" | "interface" | "binding" | "subsetting" | "flow" | "succession" | "transition" | "include";

export interface RelationshipKindEntry {
  kind: RelationshipKind;
  valid: boolean;
  /** Why the kind is refused, as "A <kind> cannot go from <A> to <B>: <reason>" (absent when valid). */
  reason?: string;
  /** The planner, for the kinds that need nothing but the two elements. Absent for connection, flow, succession and transition (they need the owner context the diagram or the service supplies). */
  plan?: () => PlanResult;
}

const isReq = (e: Element): boolean => e.kind === "requirement" || e.kind === "requirement def";
const isCase = (e: Element): boolean => e.kind === "verification" || e.kind === "verification def";
const CONNECTABLE = /^(part|port|item|interface|ref|reference)\b/;
const FLOWABLE = /^(action|part|port|item|perform)\b/;

function sharedOwner(a: Element, b: Element): Element | undefined {
  const chain = new Set<Element>();
  for (let o = a.owner; o; o = o.owner) chain.add(o);
  for (let o = b.owner; o; o = o.owner) if (chain.has(o)) return o;
  return undefined;
}

/** The refusal text of D96. */
export function refusalText(kind: RelationshipKind, a: Element, b: Element, reason: string): string {
  return `A ${kind} cannot go from ${describeElement(a)} to ${describeElement(b)}: ${reason}`;
}

/**
 * The valid relationship kinds from `source` to `target`, and a reason for each refused kind. By default only structural rules are
 * applied (no planner runs, nothing is parsed), which is cheap enough to filter a whole model. With `deep`, specialization also runs
 * its planner (same kind, no cycle, not already specialized); use that for one pair.
 */
export function relationshipKinds(reader: ModelReader, source: Element, target: Element, opts: { deep?: boolean } = {}): RelationshipKindEntry[] {
  // Only a full ModelIndex can run the planners (they read document texts); a reader (the server's model) gets the checks and no `plan`.
  const index = "withTexts" in reader ? (reader as ModelIndex) : undefined;
  const out: RelationshipKindEntry[] = [];
  const planned = (f: (i: ModelIndex) => PlanResult): (() => PlanResult) | undefined => (index ? () => f(index) : undefined);
  const add = (kind: RelationshipKind, problem: string | undefined, plan?: () => PlanResult) =>
    out.push(problem === undefined ? { kind, valid: true, ...(plan ? { plan } : {}) } : { kind, valid: false, reason: refusalText(kind, source, target, problem) });
  const same = source === target ? "the two elements are the same" : undefined;
  const named = (e: Element) => (e.name === undefined ? `${describeElement(e)} has no name` : undefined);

  // Specialization: structural rules here; the planner (cycle, duplicate) only when `deep`.
  const sp = same ?? (!source.isDefinition ? `${describeElement(source)} is a ${source.kind}; only definitions can be specialized` : !target.isDefinition || target.kind !== source.kind ? `${describeElement(source)} is a ${source.kind} and can only specialize another ${source.kind}` : undefined);
  if (sp !== undefined) add("specialization", sp);
  else {
    const r = opts.deep ? (index ? planSpecialize(index, source, target) : (() => { const p = specializationProblem(reader, source, target); return p === undefined ? undefined : { ok: false as const, reason: p }; })()) : undefined;
    add("specialization", r && !r.ok ? r.reason : undefined, index ? () => planSpecialize(index, source, target) : undefined);
  }

  const reqFirst = isReq(source);
  const reqSecond = isReq(target);
  add("satisfy", same ?? (reqFirst === reqSecond ? "one end must be a requirement and the other the element that satisfies it" : (reqFirst ? target : source).kind.includes("package") ? "a package cannot satisfy a requirement" : undefined), planned((index) => (reqFirst ? planSatisfy(index, source, target) : planSatisfy(index, target, source))));
  const [req, vc] = reqFirst ? [source, target] : [target, source];
  add("verify", same ?? (isReq(req) && isCase(vc) ? undefined : "one end must be a requirement and the other a verification case"), planned((index) => planVerify(index, req, vc)));
  add("derivation", same ?? (!reqFirst || !reqSecond ? "both ends must be requirements" : source.kind === "requirement def" || target.kind === "requirement def" ? "a derivation connects requirement usages, not definitions" : undefined), planned((index) => planDerivation(index, source, [target])));
  add("allocate", same ?? named(source) ?? named(target), planned((index) => planAllocate(index, source, target)));
  add("dependency", same ?? named(source) ?? named(target), planned((index) => planDependency(index, source, target)));
  const owner = sharedOwner(source, target);
  add("connection", same ?? (!CONNECTABLE.test(source.kind) || source.isDefinition || !CONNECTABLE.test(target.kind) || target.isDefinition ? "both ends must be part, port or item usages" : owner ? undefined : "the two elements have no common owner to hold the connection"));
  // D113, D114: an interface usage joins two ports, a binding two features; both are written in the common owner.
  const isPortUsage = (e: Element): boolean => e.isUsage && /(^|\s)port$/.test(e.kind);
  const isFeature = (e: Element): boolean => e.isUsage && /^(part|port|item|attribute|ref|reference)\b/.test(e.kind);
  add("interface", same ?? (!isPortUsage(source) || !isPortUsage(target) ? "both ends must be port usages" : owner ? undefined : "the two ports have no common owner to hold the interface"));
  add("binding", same ?? (!isFeature(source) || !isFeature(target) ? "both ends must be part, port, item or attribute usages" : owner ? undefined : "the two features have no common owner to hold the binding"));
  add("subsetting", subsettingProblem(reader, source, target), planned((index) => planSubset(index, source, target)));
  add("flow", same ?? (!FLOWABLE.test(source.kind) || !FLOWABLE.test(target.kind) || source.isDefinition || target.isDefinition ? "both ends must be action, part, port or item usages" : owner ? undefined : "the two elements have no common owner to hold the flow"));
  const behaviorNode = (e: Element) => isActionNode(e) || isControlNode(e);
  add("succession", same ?? (!behaviorNode(source) || !behaviorNode(target) ? "both ends must be actions or control nodes" : source.owner !== target.owner ? "both ends must be in the same action" : undefined));
  add("transition", same ?? (!isStateNode(source) || !isStateNode(target) ? "both ends must be states" : source.owner !== target.owner ? "both ends must be in the same state" : undefined));
  add("include", same ?? includeProblem(source, target), planned((index) => planInclude(index, source, target)));
  return out;
}
