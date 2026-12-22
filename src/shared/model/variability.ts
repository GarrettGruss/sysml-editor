/**
 * Variability read from the source (D116): the model drops the `variation` and `variant` modifiers, so they are read from
 * the declaration's leading words. No `vscode`, no DOM.
 */
import type { Element } from "./types.js";
import type { ModelReader } from "./reader.js";
import { inheritedMembers, supertypesOf } from "./inherited.js";

const PREFIX = /^(?:(?:public|private|protected|abstract|variation|variant|ref|readonly|derived|end|individual|timeslice|snapshot|in|out|inout)\s+)*/;

/** The modifier words written before the declaration's kind (`variation`, `variant`, `abstract`, ...). */
export function leadingWords(index: ModelReader, el: Element): string[] {
  const text = index.getDocument(el.uri)?.text;
  if (text === undefined) return [];
  const s = el.range.start.offset;
  // `variant` (and `abstract`) may be written before the element's own range starts.
  const before = /(?:\b(?:variant|variation|abstract|individual|timeslice|snapshot)\s+)+$/.exec(text.slice(Math.max(0, s - 60), s));
  const m = PREFIX.exec(text.slice(s, s + 200));
  return [before?.[0], m?.[0]].flatMap((x) => (x && x.trim() !== "" ? x.trim().split(/\s+/) : []));
}

/** A `variation part def V { ... }` or `variation part x { ... }`: its variants are the choices. */
export const isVariation = (index: ModelReader, el: Element): boolean => leadingWords(index, el).includes("variation");

/** The name of a variant: a `variant part a;` is named `a`, a `variant a;` (a reference to an existing usage) by what it refers to. */
export const variantName = (el: Element): string | undefined => el.name ?? (el.kind === "variant" ? el.ends[0]?.replace(/^'(.*)'$/, "$1") : undefined);

/** A `variant part a;` or `variant a;` member of a variation. */
export const isVariant = (index: ModelReader, el: Element): boolean => el.kind === "variant" || leadingWords(index, el).includes("variant");

/** `timeslice` or `snapshot` for a portion of an occurrence: `timeslice t;` has that kind, `timeslice part t;` has the kind `part`. */
export const portionOf = (index: ModelReader, el: Element): "timeslice" | "snapshot" | undefined => {
  if (el.kind === "timeslice" || el.kind === "snapshot") return el.kind;
  if (!el.isUsage) return undefined;
  const words = leadingWords(index, el);
  return words.includes("timeslice") ? "timeslice" : words.includes("snapshot") ? "snapshot" : undefined;
};

/** The variants a variation point offers: its own `variant` members, or those of the variation definition that types it. */
export function variantsOf(index: ModelReader, variation: Element, seen = new Set<Element>()): Element[] {
  if (seen.has(variation)) return [];
  seen.add(variation);
  const own = variation.members.filter((m) => isVariant(index, m));
  if (own.length) return own;
  for (const n of [...variation.typeNames, ...variation.specializes]) {
    const def = index.resolve(n, variation.owner ?? variation);
    if (def && isVariation(index, def)) {
      const r = variantsOf(index, def, seen);
      if (r.length) return r;
    }
  }
  return [];
}

/**
 * The variation point called `name` that `usage` can choose in: a feature it inherits, or one a supertype declares that the usage
 * already redefines (its own redefinition hides the inherited one). Nearest declaration first.
 */
export function findVariationPoint(index: ModelReader, usage: Element, name: string): Element | undefined {
  const hit = (m: Element) => m.name === name && variantsOf(index, m).length > 0;
  const inherited = inheritedMembers(index, usage).map((i) => i.member).find(hit);
  if (inherited) return inherited;
  const seen = new Set<Element>([usage]);
  let level = supertypesOf(index, usage);
  for (let depth = 0; level.length && depth < 32; depth++) {
    const next: Element[] = [];
    for (const s of level) {
      if (seen.has(s)) continue;
      seen.add(s);
      const m = s.members.find(hit);
      if (m) return m;
      next.push(...supertypesOf(index, s));
    }
    level = next;
  }
  return undefined;
}
