/** Helpers shared by the table builders. No `vscode` import. */
import type { Element } from "../../shared/model/types.js";
import type { ModelReader } from "../../shared/model/reader.js";
import { annotationNames, DODAF_PACKAGE, isRefUsage } from "../library.js";
import { UAF_TO_DODAF } from "../mapping.js";

/** `root` and everything it owns, depth first in source order. */
export function descendants(root: Element): Element[] {
  const out: Element[] = [];
  const seen = new Set<Element>();
  const visit = (e: Element): void => {
    if (seen.has(e)) return;
    seen.add(e);
    out.push(e);
    for (const m of e.members) visit(m);
  };
  visit(root);
  return out;
}

export function isElementLike(e: Element): boolean {
  return e.kind !== "metadata" && e.kind !== "doc" && e.kind !== "comment" && e.kind !== "import" && (e.isUsage || e.isDefinition || e.kind === "package");
}

function libraryName(index: ModelReader, name: string, from: Element): string | undefined {
  const r = index.resolve(name, from);
  return r && r.name && r.qualifiedName === `${DODAF_PACKAGE}::${r.name}` ? r.name : undefined;
}

/** The DoDAF library names (`Capability`, ...) `el` is annotated with, in written order, without duplicates. */
export function dodafNames(index: ModelReader, el: Element): string[] {
  const out: string[] = [];
  for (const n of annotationNames(index, el)) {
    const r = libraryName(index, n, el);
    if (r && !out.includes(r)) out.push(r);
  }
  return out;
}

export function cmp(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

export function label(e: Element): string {
  return e.qualifiedName ?? e.name ?? e.kind;
}

export function sortByName(els: Element[]): Element[] {
  return [...els].sort((a, b) => cmp(label(a), label(b)));
}

/** Elements under `root` (including it) annotated with the DoDAF definition `name`, sorted by qualified name. */
export function annotated(index: ModelReader, root: Element, name: string): Element[] {
  const els = descendants(root).filter((e) => isElementLike(e));
  const own = els.filter((e) => dodafNames(index, e).includes(name));
  // A usage typed by a tagged definition counts as tagged (#193).
  const defs = new Set(own.filter((e) => e.isDefinition));
  const typed = els.filter((e) => e.isUsage && !isRefUsage(index, e) && e.typeNames.some((t) => { const d = index.resolve(t, e); return d !== undefined && defs.has(d); }));
  // A definition with typed usages is replaced by them: the usages carry the allocations and flows.
  const replaced = new Set(typed.flatMap((e) => e.typeNames.map((t) => index.resolve(t, e))));
  return sortByName([...new Set([...own.filter((e) => !replaced.has(e)), ...typed])]);
}

/** The DoDAF 2.02 term for the first DoDAF annotation of `el`, or empty. */
export function dodafKind(index: ModelReader, el: Element): string {
  const n = dodafNames(index, el)[0];
  return n ? (UAF_TO_DODAF.find((u) => u.uaf === n)?.dodaf ?? n) : "";
}

export function textOf(index: ModelReader, e: Element): string {
  return index.getDocument(e.uri)?.text.slice(e.range.start.offset, e.range.end.offset) ?? "";
}

function unquote(v: string): string {
  const t = v.trim();
  return t.length >= 2 && (t[0] === '"' || t[0] === "'") && t[t.length - 1] === t[0] ? t.slice(1, -1) : t;
}

/**
 * The value of attribute `attr` written in `el`'s source (`attr = "v";` in a metadata body, or
 * `attribute attr = v;`). Values are not in the model, so this reads the text. Undefined when absent.
 */
export function attributeValue(index: ModelReader, el: Element, attr: string): string | undefined {
  const m = new RegExp(`(?:^|[\\s{;])${attr}\\s*(?::[^=;{}]*)?=\\s*("(?:[^"\\\\]|\\\\.)*"|'[^']*'|[^;}]+)`).exec(textOf(index, el));
  return m ? unquote(m[1]!) : undefined;
}

/** The owned `@Name { ... }` metadata members of `el` for DoDAF definition `name`. */
export function metadataMembers(index: ModelReader, el: Element, name: string): Element[] {
  return el.members.filter((m) => {
    if (m.kind !== "metadata" || m.uri !== el.uri) return false;
    const t = /^(?:@|metadata\b)\s*(?:[^\s;{}:]+\s*(?::|typed\s+by)\s*)?((?:[^\s;{}:]|::)+)/.exec(textOf(index, m));
    return t !== null && libraryName(index, t[1]!, el) === name;
  });
}

/** The first owned `@Name { ... }` metadata member of `el` for DoDAF definition `name`. */
export function metadataMember(index: ModelReader, el: Element, name: string): Element | undefined {
  return metadataMembers(index, el, name)[0];
}

export function doc(el: Element): string {
  return (el.documentation ?? "").trim();
}

/** `el`'s own documentation, or for a usage the documentation of the first definition it is typed by that has any (#587). */
export function docOrDefinition(index: ModelReader, el: Element): string {
  const own = doc(el);
  if (own || !el.isUsage) return own;
  for (const t of el.typeNames) {
    const d = index.resolve(t, el);
    if (d?.isDefinition && doc(d)) return doc(d);
  }
  return "";
}
