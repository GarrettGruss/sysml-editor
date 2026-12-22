/** D97: Create Relationship from a tree element: pick the other end (only elements with a valid kind), then the kind. No `vscode`. */
import { projectOf, readerFor, type ModelReader } from "../shared/model/reader.js";
import { isLibraryUri } from "../shared/model/library-uri.js";
import { type Element } from "../shared/model/types.js";
import { relationshipKinds, type RelationshipKind, type RelationshipKindEntry } from "../shared/edit/relationship-kinds.js";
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
export function relationCandidates(index: ModelReader, from: Element): Element[] {
  const out: Element[] = [];
  const walk = (e: Element) => {
    if (e !== from && e.qualifiedName !== undefined && e.name !== undefined && relationshipKinds(index, from, e).some((k) => k.valid)) out.push(e);
    e.members.forEach(walk);
  };
  for (const uri of index.uris()) if (!isLibraryUri(uri) && !index.isReadOnly(uri)) index.getDocument(uri)?.model.roots.forEach(walk);
  return out;
}

/** Where the candidates and kinds come from: the TypeScript tables or (rust mode) the server. */
export interface KindsSource {
  candidates(from: Element): Promise<Element[]>;
  kinds(from: Element, to: Element): Promise<RelationshipKindEntry[]>;
}

/** The server's `model/preview` `relationshipKinds`: no TypeScript index is built. `reader` maps its answers to elements. */
export function serverKinds(reader: ModelReader, preview: (params: object) => Promise<unknown>): KindsSource {
  const ref = (e: Element) => ({ qualifiedName: e.qualifiedName, uri: e.uri });
  /** With several projects the one that can name both ends: the source's, or the target's when that one depends on the source's. */
  const inProject = (from: Element, to: Element = from) => {
    const at = readerFor(reader, from).getDocument(to.uri) ? from : to;
    const project = projectOf(reader, at);
    return project !== undefined ? { project } : {};
  };
  return {
    async candidates(from) {
      const r = (await preview({ kind: "relationshipKinds", source: ref(from), ...inProject(from) })) as { refused?: string; candidates?: { qualifiedName: string; uri: string }[] };
      if (r.refused !== undefined) return [];
      const out: Element[] = [];
      for (const c of r.candidates ?? []) {
        if (isLibraryUri(c.uri) || reader.isReadOnly(c.uri)) continue;
        const hits = reader.findByQualifiedName(c.qualifiedName);
        const e = hits.find((h) => h.uri === c.uri) ?? (projectOf(reader, c.uri) === undefined ? hits[0] : undefined);
        if (e) out.push(e);
      }
      return out;
    },
    async kinds(from, to) {
      const r = (await preview({ kind: "relationshipKinds", source: ref(from), target: ref(to), deep: true, ...inProject(from, to) })) as { refused?: string; kinds?: RelationshipKindEntry[] };
      if (r.refused !== undefined) throw new Error(r.refused);
      return r.kinds ?? [];
    },
  };
}

/** Create Relationship... on a tree element. Undefined when cancelled; a refusal is returned as a failed result. */
export async function createRelationshipFromTree(deps: { service: ModelService; pick: Pick } & ({ index: ModelReader; kinds?: undefined } | { kinds: KindsSource; index?: undefined }), from: Element): Promise<OpResult | undefined> {
  const source: KindsSource = deps.kinds ?? { candidates: async (f) => relationCandidates(deps.index!, f), kinds: async (f, t) => relationshipKinds(deps.index!, f, t, { deep: true }) };
  const candidates = await source.candidates(from);
  if (!candidates.length) return { ok: false, reason: `${name(from)} cannot be related to any other element: no relationship kind is valid for it.` };
  const other = await deps.pick(candidates.map((e) => ({ label: e.name ?? "", description: e.kind, detail: e.qualifiedName ?? "", element: e })), { title: `Create Relationship from ${name(from)}`, placeHolder: "Choose the other end", matchOnDescription: true, matchOnDetail: true });
  if (!other) return undefined;
  const chosen = await chooseKind(deps.pick, from, other.element, await source.kinds(from, other.element));
  if (!chosen) return undefined;
  if ("problem" in chosen) return { ok: false, reason: chosen.problem };
  return deps.service.relate(from, other.element, chosen.kind);
}
