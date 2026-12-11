/** D97: Create Relationship from a tree element: pick the other end (only elements with a valid kind), then the kind. No `vscode`. */
import { isLibraryUri, type Element, type ModelIndex } from "../model/index.js";
import { relationshipKinds, type RelationshipKind, type RelationshipKindEntry } from "../edit/index.js";
import type { ModelService, OpResult } from "../model-service/service.js";

export type Pick = <T extends { label: string }>(items: readonly T[], options: { title: string; placeHolder?: string; matchOnDescription?: boolean; matchOnDetail?: boolean }) => Promise<T | undefined>;

const LABELS: Record<RelationshipKind, string> = {
  specialization: "Specialization", satisfy: "Satisfy", verify: "Verify", derivation: "Derivation", allocate: "Allocate",
  dependency: "Dependency", connection: "Connection", interface: "Interface usage", binding: "Binding connector", subsetting: "Subsetting", flow: "Flow", succession: "Succession", transition: "Transition", include: "Include",
};

const name = (e: Element): string => e.qualifiedName ?? e.name ?? e.kind;

/** Why no kind is offered: the reasons of every refused kind, as one message. */
export function noKindMessage(entries: readonly RelationshipKindEntry[]): string {
  const reasons = entries.filter((e) => !e.valid && e.reason).map((e) => e.reason);
  return reasons.length ? reasons.join(" ") : "No relationship can be created between these elements.";
}

/** The kind to create: `wanted` when given (refused with its reason when invalid), else a pick among the valid kinds. */
export async function chooseKind(pick: Pick, source: Element, target: Element, entries: readonly RelationshipKindEntry[], wanted?: RelationshipKind): Promise<{ kind: RelationshipKind } | { problem: string } | undefined> {
  if (wanted !== undefined) {
    const e = entries.find((x) => x.kind === wanted);
    return e?.valid ? { kind: wanted } : { problem: e?.reason ?? `Unknown relationship kind ${String(wanted)}.` };
  }
  const valid = entries.filter((e) => e.valid);
  if (!valid.length) return { problem: noKindMessage(entries) };
  const p = await pick(valid.map((e) => ({ label: LABELS[e.kind], description: e.kind, kind: e.kind })), { title: `Create Relationship from ${name(source)} to ${name(target)}`, placeHolder: "Choose the kind of relationship" });
  return p ? { kind: p.kind } : undefined;
}

/** The elements that `from` can be related to (at least one valid kind), in tree order, library and read-only files left out. */
export function relationCandidates(index: ModelIndex, from: Element): Element[] {
  const out: Element[] = [];
  const walk = (e: Element) => {
    if (e !== from && e.qualifiedName !== undefined && e.name !== undefined && relationshipKinds(index, from, e).some((k) => k.valid)) out.push(e);
    e.members.forEach(walk);
  };
  for (const uri of index.uris()) if (!isLibraryUri(uri) && !index.isReadOnly(uri)) index.getDocument(uri)?.model.roots.forEach(walk);
  return out;
}

/** Create Relationship... on a tree element. Undefined when cancelled; a refusal is returned as a failed result. */
export async function createRelationshipFromTree(deps: { service: ModelService; index: ModelIndex; pick: Pick }, from: Element): Promise<OpResult | undefined> {
  const candidates = relationCandidates(deps.index, from);
  if (!candidates.length) return { ok: false, reason: `${name(from)} cannot be related to any other element: no relationship kind is valid for it.` };
  const other = await deps.pick(candidates.map((e) => ({ label: e.name ?? "", description: e.kind, detail: e.qualifiedName ?? "", element: e })), { title: `Create Relationship from ${name(from)}`, placeHolder: "Choose the other end", matchOnDescription: true, matchOnDetail: true });
  if (!other) return undefined;
  const chosen = await chooseKind(deps.pick, from, other.element, relationshipKinds(deps.index, from, other.element, { deep: true }));
  if (!chosen) return undefined;
  if ("problem" in chosen) return { ok: false, reason: chosen.problem };
  return deps.service.relate(from, other.element, chosen.kind);
}
