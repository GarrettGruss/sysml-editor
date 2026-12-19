/** D96: the one table of relationship kinds, for a pair of elements: which are valid, and why the others are not. No `vscode`. */
import type { ModelReader } from "../model/reader.js";
import type { Element } from "../model/types.js";
import { isActionNode, isControlNode, isStateNode } from "../model/behavior.js";
import { describeElement } from "./guard.js";
import { specializationProblem, subsettingProblem } from "./specialize.js";
import { includeProblem } from "./use-case.js";

export type RelationshipKind = "specialization" | "satisfy" | "verify" | "derivation" | "allocate" | "dependency" | "connection" | "interface" | "binding" | "subsetting" | "flow" | "succession" | "transition" | "include";

export interface RelationshipKindEntry {
  kind: RelationshipKind;
  valid: boolean;
  /** Why the kind is refused, as "A <kind> cannot go from <A> to <B>: <reason>" (absent when valid). */
  reason?: string;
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
 * applied, which is cheap enough to filter a whole model. With `deep`, specialization also checks for a cycle and a duplicate; use that for one pair.
 */
export function relationshipKinds(reader: ModelReader, source: Element, target: Element, opts: { deep?: boolean } = {}): RelationshipKindEntry[] {
  const out: RelationshipKindEntry[] = [];
  const add = (kind: RelationshipKind, problem: string | undefined) =>
    out.push(problem === undefined ? { kind, valid: true } : { kind, valid: false, reason: refusalText(kind, source, target, problem) });
  const same = source === target ? "the two elements are the same" : undefined;
  const named = (e: Element) => (e.name === undefined ? `${describeElement(e)} has no name` : undefined);

  // Specialization: structural rules here; cycle and duplicate only when `deep`.
  const sp = same ?? (!source.isDefinition ? `${describeElement(source)} is a ${source.kind}; only definitions can be specialized` : !target.isDefinition || target.kind !== source.kind ? `${describeElement(source)} is a ${source.kind} and can only specialize another ${source.kind}` : undefined);
  if (sp !== undefined) add("specialization", sp);
  else {
    add("specialization", opts.deep ? specializationProblem(reader, source, target) : undefined);
  }

  const reqFirst = isReq(source);
  const reqSecond = isReq(target);
  add("satisfy", same ?? (reqFirst === reqSecond ? "one end must be a requirement and the other the element that satisfies it" : (reqFirst ? target : source).kind.includes("package") ? "a package cannot satisfy a requirement" : undefined));
  const [req, vc] = reqFirst ? [source, target] : [target, source];
  add("verify", same ?? (isReq(req) && isCase(vc) ? undefined : "one end must be a requirement and the other a verification case"));
  add("derivation", same ?? (!reqFirst || !reqSecond ? "both ends must be requirements" : source.kind === "requirement def" || target.kind === "requirement def" ? "a derivation connects requirement usages, not definitions" : undefined));
  add("allocate", same ?? named(source) ?? named(target));
  add("dependency", same ?? named(source) ?? named(target));
  const owner = sharedOwner(source, target);
  add("connection", same ?? (!CONNECTABLE.test(source.kind) || source.isDefinition || !CONNECTABLE.test(target.kind) || target.isDefinition ? "both ends must be part, port or item usages" : owner ? undefined : "the two elements have no common owner to hold the connection"));
  // D113, D114: an interface usage joins two ports, a binding two features; both are written in the common owner.
  const isPortUsage = (e: Element): boolean => e.isUsage && /(^|\s)port$/.test(e.kind);
  const isFeature = (e: Element): boolean => e.isUsage && /^(part|port|item|attribute|ref|reference)\b/.test(e.kind);
  add("interface", same ?? (!isPortUsage(source) || !isPortUsage(target) ? "both ends must be port usages" : owner ? undefined : "the two ports have no common owner to hold the interface"));
  add("binding", same ?? (!isFeature(source) || !isFeature(target) ? "both ends must be part, port, item or attribute usages" : owner ? undefined : "the two features have no common owner to hold the binding"));
  add("subsetting", subsettingProblem(reader, source, target));
  add("flow", same ?? (!FLOWABLE.test(source.kind) || !FLOWABLE.test(target.kind) || source.isDefinition || target.isDefinition ? "both ends must be action, part, port or item usages" : owner ? undefined : "the two elements have no common owner to hold the flow"));
  const behaviorNode = (e: Element) => isActionNode(e) || isControlNode(e);
  add("succession", same ?? (!behaviorNode(source) || !behaviorNode(target) ? "both ends must be actions or control nodes" : source.owner !== target.owner ? "both ends must be in the same action" : undefined));
  add("transition", same ?? (!isStateNode(source) || !isStateNode(target) ? "both ends must be states" : source.owner !== target.owner ? "both ends must be in the same state" : undefined));
  add("include", same ?? includeProblem(source, target));
  return out;
}
