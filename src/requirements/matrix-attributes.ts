/**
 * Attribute columns of the verification matrix: the attributes declared on the definitions of the requirements, and
 * the value of each for a requirement (its own redefinition, else the nearest definition default). No `vscode`, no DOM.
 */
import type { Element } from "../shared/model/types.js";
import type { ModelReader } from "../shared/model/reader.js";
import { isLibraryUri } from "../shared/model/library-uri.js";
import { isRequirement } from "../shared/requirement-kind.js";

/** The index of the quote that closes the string starting at `i` (the end of the text when it never closes). */
function skipQuoted(s: string, i: number): number {
  const q = s[i]!;
  for (let j = i + 1; j < s.length; j++) {
    if (s[j] === "\\") j++;
    else if (s[j] === q) return j;
  }
  return s.length;
}

/** The index of the last character of the comment starting at `i`, or -1 when none starts there. */
function skipComment(s: string, i: number): number {
  if (s[i] !== "/") return -1;
  if (s[i + 1] === "/") {
    const nl = s.indexOf("\n", i);
    return nl < 0 ? s.length : nl;
  }
  if (s[i + 1] === "*") {
    const end = s.indexOf("*/", i + 2);
    return end < 0 ? s.length : end + 1;
  }
  return -1;
}

/**
 * The text of a feature's value (`attribute x : T = 5;`, `attribute :>> x = "a";`): comments dropped, white space outside
 * strings collapsed, a single string literal unquoted. Undefined when the declaration has no value.
 */
export const featureValueText = (decl: string): string | undefined => featureValue(decl)?.text;

/** `featureValueText`, and whether the value is a single string literal. */
export function featureValue(decl: string): { text: string; quoted: boolean } | undefined {
  let depth = 0;
  let at = -1;
  for (let i = 0; i < decl.length && at < 0; i++) {
    const c = decl[i]!;
    const cm = skipComment(decl, i);
    if (cm >= 0) i = cm;
    else if (c === '"' || c === "'") i = skipQuoted(decl, i);
    else if (c === "(" || c === "[") depth++;
    else if (c === ")" || c === "]") depth--;
    else if ((c === "{" || c === ";") && depth === 0) return undefined;
    else if (depth === 0 && c === "d" && decl.startsWith("default", i) && !/\w/.test(decl[i - 1] ?? " ") && !/\w/.test(decl[i + 7] ?? " ")) {
      // `default 3` and `default = 3`: the value starts after the keyword and an optional `=`.
      let j = i + 7;
      while (j < decl.length && /\s/.test(decl[j]!)) j++;
      at = decl[j] === "=" && decl[j + 1] !== "=" && decl[j + 1] !== ">" ? j : i + 6;
    } else if (c === "=" && depth === 0 && !"=!<>".includes(decl[i - 1] ?? " ") && decl[i + 1] !== "=" && decl[i + 1] !== ">") at = i;
  }
  if (at < 0) return undefined;
  let out = "";
  let space = false;
  depth = 0;
  for (let i = at + 1; i < decl.length; i++) {
    const c = decl[i]!;
    const cm = skipComment(decl, i);
    if (cm >= 0) {
      i = cm;
      space = true;
    } else if (c === '"' || c === "'") {
      const end = skipQuoted(decl, i);
      if (space && out) out += " ";
      space = false;
      out += decl.slice(i, end + 1);
      i = end;
    } else if ((c === ";" || c === "{") && depth === 0) break;
    else if (/\s/.test(c)) space = true;
    else {
      if (c === "(" || c === "[") depth++;
      else if (c === ")" || c === "]") depth--;
      if (space && out) out += " ";
      space = false;
      out += c;
    }
  }
  const lit = /^"((?:[^"\\]|\\.)*)"$/s.exec(out);
  return lit ? { text: lit[1]!.replace(/\\(.)/gs, (_m, ch: string) => (ch === "n" ? "\n" : ch)), quoted: true } : { text: out, quoted: false };
}

const isAttribute = (m: Element) => m.kind === "attribute" && m.name !== undefined;

/** An attribute, or the unkeyworded redefinition of one (`:>> status = x;` is a `ref` that redefines it). */
const isValueFeature = (m: Element) => isAttribute(m) || (m.kind === "ref" && m.name !== undefined && m.redefines.length > 0);

/** The requirement definitions `e` is typed by or specializes, nearest first (each once). Standard library definitions are not walked. */
export function requirementDefinitionChain(index: ModelReader, e: Element): Element[] {
  const out: Element[] = [];
  const seen = new Set<Element>([e]);
  let level = [e];
  for (let depth = 0; level.length && depth < 20; depth++) {
    const next: Element[] = [];
    for (const x of level) {
      for (const n of [...x.typeNames, ...x.specializes]) {
        const def = index.resolve(n, x.owner ?? x);
        if (!def || seen.has(def) || !isRequirement(def) || isLibraryUri(def.uri)) continue;
        seen.add(def);
        out.push(def);
        next.push(def);
      }
    }
    level = next;
  }
  return out;
}

/** The attribute names a requirement contributes as columns: declared (not redefined) on its definitions, most general first, then its own when it is a definition. */
export function declaredAttributes(chain: readonly Element[], e: Element): string[] {
  const names: string[] = [];
  for (const d of [...[...chain].reverse(), ...(e.isDefinition ? [e] : [])]) {
    for (const m of d.members) if (isAttribute(m) && m.redefines.length === 0 && !names.includes(m.name!)) names.push(m.name!);
  }
  return names;
}

/** The value of attribute `name` for requirement `e`: its own, else the nearest definition's. Undefined when none has one. */
export function attributeValue(index: ModelReader, e: Element, chain: readonly Element[], name: string): string | undefined {
  for (const d of [e, ...chain]) {
    for (const m of d.members) {
      if (!isValueFeature(m) || m.name !== name) continue;
      const text = index.getDocument(m.uri)?.text.slice(m.range.start.offset, m.range.end.offset);
      const v = text === undefined ? undefined : featureValueText(text);
      if (v !== undefined && v !== "") return v;
    }
  }
  return undefined;
}

/**
 * The columns to show: all of `available` when `requested` is omitted, else exactly `requested`, in that order.
 * Throws a message naming the attributes that exist when one is unknown.
 */
export function selectAttributes(available: readonly string[], requested?: readonly string[]): string[] {
  if (requested === undefined) return [...available];
  const unknown = requested.filter((a) => !available.includes(a));
  if (unknown.length) throw new Error(`Unknown attribute column${unknown.length === 1 ? "" : "s"}: ${unknown.join(", ")}. ${available.length ? `Available: ${available.join(", ")}.` : "The requirements declare no attributes."}`);
  return [...new Set(requested)];
}
