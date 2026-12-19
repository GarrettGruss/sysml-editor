/** Related elements (D118): what an element refers to and what refers to it. `vscode`-free. */
import type { ModelIndex } from "../model/index.js";
import type { Element } from "../shared/model/types.js";
import { walkReferences } from "./refscan.js";

export interface RelatedElement {
  qualifiedName: string;
  kind: string;
  /** How the two are related: `type`, `payload`, `specializes`, `subsets`, `redefines`, `references`, `end`, `alias` or `import`. */
  via: string;
}

export interface Related {
  /** Elements this one's declaration refers to. */
  references: RelatedElement[];
  /** Elements whose declaration refers to this one. */
  referencedBy: RelatedElement[];
}

function viaOf(e: Element, text: string): string {
  if (e.typeNames.includes(text)) return "type";
  if (e.payloadTypes?.includes(text)) return "payload";
  if (e.specializes.includes(text)) return "specializes";
  if (e.subsets.includes(text)) return "subsets";
  if (e.redefines.includes(text)) return "redefines";
  if (e.references.includes(text)) return "references";
  if (e.ends.includes(text)) return "end";
  if (e.aliasFor === text) return "alias";
  return "import";
}

const keyOf = (r: RelatedElement) => `${r.via}|${r.qualifiedName}`;

export function relatedElements(index: ModelIndex, el: Element): Related {
  const references: RelatedElement[] = [];
  const seen = new Set<string>();
  const texts = [...el.typeNames, ...(el.payloadTypes ?? []), ...el.specializes, ...el.subsets, ...el.redefines, ...el.references, ...el.ends, ...(el.aliasFor ? [el.aliasFor] : []), ...(el.importInfo ? [el.importInfo.target] : [])];
  for (const t of new Set(texts)) {
    const target = index.resolve(t, el.owner ?? el);
    if (!target?.qualifiedName || target === el) continue;
    const r = { qualifiedName: target.qualifiedName, kind: target.kind, via: viaOf(el, t) };
    if (!seen.has(keyOf(r))) (seen.add(keyOf(r)), references.push(r));
  }
  const referencedBy: RelatedElement[] = [];
  const by = new Set<string>();
  walkReferences(
    index,
    (v) => {
      if (v.resolved[v.resolved.length - 1] !== el || v.holder === el) return;
      const holder = v.holder.qualifiedName ? v.holder : v.holder.owner;
      if (!holder?.qualifiedName) return;
      const r = { qualifiedName: holder.qualifiedName, kind: holder.kind, via: viaOf(v.holder, v.refText) };
      if (!by.has(keyOf(r))) (by.add(keyOf(r)), referencedBy.push(r));
    },
    { targets: new Set([el]) },
  );
  return { references, referencedBy };
}
