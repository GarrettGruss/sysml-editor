/**
 * Inheritance, structure and related-elements branches of the model tree (design D118, #60).
 * Pure: no `vscode`. For an element it lists the specializations and usages of a definition, the type chain and
 * inherited features of a usage, and the elements that reference it or that it references.
 */
import { inheritedMembers, supertypesOf } from "../shared/model/inherited.js";
import { isLibraryUri } from "../shared/model/library-uri.js";
import { type Element } from "../shared/model/types.js";
import { homeElement, readerFor, type ModelReader } from "../shared/model/reader.js";

export type RelatedGroupKey = "specializations" | "usages" | "typeChain" | "inherited" | "related";

export interface RelatedItem {
  element: Element;
  /** How the element relates to the owner, shown as the description. */
  note?: string;
}

export interface RelatedGroup {
  key: RelatedGroupKey;
  label: string;
  items: RelatedItem[];
}

interface Edge {
  from: Element;
  to: Element;
}

interface Edges {
  revision: number;
  incoming: Map<Element, Edge[]>;
  outgoing: Map<Element, Edge[]>;
}

const caches = new WeakMap<ModelReader, Edges>();

function walk(e: Element, visit: (e: Element) => void): void {
  visit(e);
  for (const m of e.members) walk(m, visit);
}

function referenceTexts(e: Element): string[] {
  if (e.kind === "import" || e.kind === "expose") return [];
  return [...e.typeNames, ...e.specializes, ...e.subsets, ...e.redefines, ...e.references, ...e.ends];
}

/** What `text` names, as its own project holds it: a reference from a dependent finds the element of the dependency (D249). */
function resolved(index: ModelReader, text: string, from: Element): Element | undefined {
  const to = index.resolve(text, from);
  return to && homeElement(index, to);
}

/** All resolved references of the workspace documents, rebuilt when the model revision changes. */
function edgesOf(index: ModelReader): Edges {
  const old = caches.get(index);
  if (old && old.revision === index.revision) return old;
  const c: Edges = { revision: index.revision, incoming: new Map(), outgoing: new Map() };
  const push = (m: Map<Element, Edge[]>, k: Element, edge: Edge) => {
    const l = m.get(k);
    if (l) l.push(edge);
    else m.set(k, [edge]);
  };
  for (const uri of index.uris()) {
    if (isLibraryUri(uri)) continue;
    const doc = index.getDocument(uri);
    if (!doc) continue;
    for (const root of doc.model.roots) {
      walk(root, (e) => {
        const seen = new Set<Element>();
        for (const text of referenceTexts(e)) {
          const to = resolved(index, text, e);
          if (!to || to === e || seen.has(to)) continue;
          seen.add(to);
          const edge = { from: e, to };
          push(c.incoming, to, edge);
          push(c.outgoing, e, edge);
        }
      });
    }
  }
  caches.set(index, c);
  return c;
}

/** The supertypes and types of `el`, nearest first, transitively and without cycles. */
function typeChain(index: ModelReader, el: Element): Element[] {
  const out: Element[] = [];
  const seen = new Set<Element>([el]);
  let level = supertypesOf(index, el);
  for (let depth = 0; level.length && depth < 32; depth++) {
    const next: Element[] = [];
    for (const t of level) {
      if (seen.has(t)) continue;
      seen.add(t);
      out.push(t);
      if (!isLibraryUri(t.uri)) next.push(...supertypesOf(index, t));
    }
    level = next;
  }
  return out;
}

const where = (e: Element): string => e.owner?.qualifiedName ?? e.kind;

/** The branches below an element; empty groups are left out. */
export function relatedGroups(index: ModelReader, el: Element): RelatedGroup[] {
  if (el.kind === "import" || el.kind === "expose") return [];
  const groups: RelatedGroup[] = [];
  const edges = edgesOf(index);
  const incoming = edges.incoming.get(el) ?? [];
  if (el.isDefinition) {
    const specs = incoming.filter((x) => x.from.isDefinition && x.from.specializes.some((s) => resolved(index, s, x.from) === el));
    const uses = incoming.filter((x) => x.from.isUsage && x.from.typeNames.some((s) => resolved(index, s, x.from) === el));
    groups.push({ key: "specializations", label: "Specializations", items: specs.map((x) => ({ element: x.from, note: where(x.from) })) });
    groups.push({ key: "usages", label: "Usages", items: uses.map((x) => ({ element: x.from, note: where(x.from) })) });
  }
  if (el.isUsage || el.isDefinition) {
    groups.push({ key: "typeChain", label: "Type chain", items: typeChain(readerFor(index, el), el).map((t) => ({ element: t, note: t.kind })) });
  }
  if (el.isUsage) {
    groups.push({ key: "inherited", label: "Inherited features", items: inheritedMembers(readerFor(index, el), el).map((m) => ({ element: m.member, note: `from ${m.declaredIn.name ?? m.declaredIn.kind}` })) });
  }
  const related: RelatedItem[] = [];
  for (const x of edges.outgoing.get(el) ?? []) related.push({ element: x.to, note: "references" });
  for (const x of incoming) related.push({ element: x.from, note: "referenced by" });
  groups.push({ key: "related", label: "Related elements", items: related });
  return groups.filter((g) => g.items.length > 0);
}
