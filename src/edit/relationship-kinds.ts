/** D96: the one table of relationship kinds, for a pair of elements: which are valid, and why the others are not. No `vscode`. */
import type { Element, ModelIndex } from "../model/index.js";
import { isActionNode, isControlNode, isStateNode } from "../model/behavior.js";
import { describeElement } from "./guard.js";
import { planAllocate, planDependency, planSatisfy } from "./connect.js";
import { planDerivation, planVerify } from "./requirements.js";
import { planSpecialize } from "./specialize.js";
import type { PlanResult } from "./types.js";

export type RelationshipKind = "specialization" | "satisfy" | "verify" | "derivation" | "allocate" | "dependency" | "connect" | "flow" | "succession" | "transition";

export interface RelationshipKindEntry {
  kind: RelationshipKind;
  valid: boolean;
  /** Why the kind is refused, as "A <kind> cannot go from <A> to <B>: <reason>" (absent when valid). */
  reason?: string;
  /** The planner, for the kinds that need nothing but the two elements. Absent for connect, flow, succession and transition (they need the owner context the diagram or the service supplies). */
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

/** The valid relationship kinds from `source` to `target`, and a reason for each refused kind. */
export function relationshipKinds(index: ModelIndex, source: Element, target: Element): RelationshipKindEntry[] {
  const out: RelationshipKindEntry[] = [];
  const add = (kind: RelationshipKind, problem: string | undefined, plan?: () => PlanResult) =>
    out.push(problem === undefined ? { kind, valid: true, ...(plan ? { plan } : {}) } : { kind, valid: false, reason: refusalText(kind, source, target, problem) });
  const same = source === target ? "the two elements are the same" : undefined;
  const named = (e: Element) => (e.name === undefined ? `${describeElement(e)} has no name` : undefined);

  // Specialization: the planner owns the rules (same kind, no cycle, not already specialized).
  const sp = same ?? (source.isDefinition ? undefined : `${describeElement(source)} is a ${source.kind}; only definitions can be specialized`);
  if (sp !== undefined) add("specialization", sp);
  else {
    const r = planSpecialize(index, source, target);
    add("specialization", r.ok ? undefined : r.reason, () => planSpecialize(index, source, target));
  }

  const reqFirst = isReq(source);
  const reqSecond = isReq(target);
  add("satisfy", same ?? (reqFirst === reqSecond ? "one end must be a requirement and the other the element that satisfies it" : undefined), () => (reqFirst ? planSatisfy(index, source, target) : planSatisfy(index, target, source)));
  const [req, vc] = reqFirst ? [source, target] : [target, source];
  add("verify", same ?? (isReq(req) && isCase(vc) ? undefined : "one end must be a requirement and the other a verification case"), () => planVerify(index, req, vc));
  add("derivation", same ?? (!reqFirst || !reqSecond ? "both ends must be requirements" : source.kind === "requirement def" || target.kind === "requirement def" ? "a derivation connects requirement usages, not definitions" : undefined), () => planDerivation(index, source, [target]));
  add("allocate", same ?? named(source) ?? named(target), () => planAllocate(index, source, target));
  add("dependency", same ?? named(source) ?? named(target), () => planDependency(index, source, target));
  const owner = sharedOwner(source, target);
  add("connect", same ?? (!CONNECTABLE.test(source.kind) || source.isDefinition || !CONNECTABLE.test(target.kind) || target.isDefinition ? "both ends must be part, port or item usages" : owner ? undefined : "the two elements have no common owner to hold the connection"));
  add("flow", same ?? (!FLOWABLE.test(source.kind) || !FLOWABLE.test(target.kind) || source.isDefinition || target.isDefinition ? "both ends must be action, part, port or item usages" : owner ? undefined : "the two elements have no common owner to hold the flow"));
  const behaviorNode = (e: Element) => isActionNode(e) || isControlNode(e);
  add("succession", same ?? (!behaviorNode(source) || !behaviorNode(target) ? "both ends must be actions or control nodes" : source.owner !== target.owner ? "both ends must be in the same action" : undefined));
  add("transition", same ?? (!isStateNode(source) || !isStateNode(target) ? "both ends must be states" : source.owner !== target.owner ? "both ends must be in the same state" : undefined));
  return out;
}
