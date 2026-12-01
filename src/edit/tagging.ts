import { type Element, type ModelIndex } from "../model/index.js";
import { deleteEdit } from "./delete.js";
import { declarationTokens } from "./decl.js";
import { checkElement, describeElement } from "./guard.js";
import { insertWithImports } from "./insert.js";
import { importEdits, referenceText, type ImportNeed } from "./refs.js";
import { isName, isCode, tokenize } from "./text.js";
import { fail, type PlanFailure, type PlanResult, type TextEdit } from "./types.js";
import { validatePlan } from "./validate.js";

/** An attribute value: a string (written quoted), a number, a boolean, or `{ raw }` source text (an enum literal, a reference, an expression). */
export type MetadataValue = string | number | boolean | { raw: string };

/** A metadata usage to add: `@Name { a = v; }` (annotation) or `#Name` (written in front of the declaration keyword, no values). */
export interface MetadataSpec {
  /** Name or qualified name of a metadata definition. */
  name: string;
  /** Write `#Name` in the declaration prefix instead of an `@Name` annotation in the body. */
  hash?: boolean;
  values?: Record<string, MetadataValue>;
}

const IDENT = /^[A-Za-z_]\w*$/;

function valueText(v: MetadataValue): string | undefined {
  if (typeof v === "string") {
    const esc: Record<string, string> = { "\\": "\\\\", '"': '\\"', "\n": "\\n", "\r": "\\r", "\t": "\\t", "\b": "\\b", "\f": "\\f" };
    return `"${v.replace(/[\\"\u0000-\u001f]/g, (c) => esc[c] ?? " ")}"`;
  }
  if (typeof v === "number") return Number.isFinite(v) ? String(v) : undefined;
  if (typeof v === "boolean") return String(v);
  const raw = typeof v?.raw === "string" ? v.raw.trim() : "";
  return raw === "" || /[;\n]/.test(raw) ? undefined : raw;
}

function metadataDef(index: ModelIndex, owner: Element, name: string): Element | PlanFailure {
  const t = name.trim();
  const def = (t.includes("::") ? index.findByQualifiedName(t)[0] : undefined) ?? index.resolve(t, owner) ?? index.findByQualifiedName(t)[0];
  if (!def) return fail(`No metadata definition '${t}' is visible from ${describeElement(owner)}. Use a name or qualified name of a metadata def (import its package first when it is in a library).`);
  if (def.kind !== "metadata def") return fail(`'${t}' is a ${def.kind}, not a metadata definition.`);
  return def;
}

export interface MetadataParts {
  ok: true;
  /** `#A #B ` to put in front of the declaration keyword (empty when there is none). */
  prefix: string;
  /** Annotation declarations for the body. */
  body: string[];
  needs: ImportNeed[];
}

/** The text of the metadata usages `specs`, resolved from `owner`; refused with the reason when one cannot be written. */
export function metadataParts(index: ModelIndex, owner: Element, specs: readonly MetadataSpec[]): MetadataParts | PlanFailure {
  const out: MetadataParts = { ok: true, prefix: "", body: [], needs: [] };
  const seen = new Set<Element>();
  for (const s of specs) {
    const def = metadataDef(index, owner, s.name);
    if (!("kind" in def)) return def;
    if (seen.has(def)) return fail(`'${s.name}' is given twice.`);
    seen.add(def);
    const r = referenceText(index, def, owner);
    if (!r.ok) return r;
    if (r.need) out.needs.push(r.need);
    const values = Object.entries(s.values ?? {});
    if (s.hash) {
      if (values.length) return fail(`#${s.name} cannot carry attribute values; use an @${s.name} annotation (hash: false).`);
      out.prefix += `#${r.text} `;
      continue;
    }
    const parts: string[] = [];
    for (const [k, v] of values) {
      if (!IDENT.test(k) && !/^'[^'\r\n]+'$/.test(k)) return fail(`'${k}' is not a valid attribute name.`);
      const t = valueText(v);
      if (t === undefined) return fail(`The value of '${k}' is not valid (give a string, number, boolean or { raw: "source text" } without a semicolon).`);
      parts.push(`${k} = ${t};`);
    }
    out.body.push(parts.length ? `@${r.text} { ${parts.join(" ")} }` : `@${r.text};`);
  }
  return out;
}

interface Existing {
  kind: "hash" | "annotation";
  /** Name as written. */
  text: string;
  /** For `#X`: the range of `#X ` to delete; for annotations: the member. */
  range?: { start: number; end: number };
  member?: Element;
}

/** The leading keyword of a declaration, and the metadata usages already written on it. */
function existingMetadata(index: ModelIndex, el: Element): { keyword?: { start: number }; list: Existing[] } {
  const text = index.getDocument(el.uri)?.text ?? "";
  const toks = declarationTokens(text, el);
  const allToks = tokenize(text);
  const list: Existing[] = [];
  const word = el.kind.split(" ")[0]!;
  const ki = toks.findIndex((t) => t.text === word);
  for (let i = 0; i < (ki < 0 ? toks.length : ki); i++) {
    if (toks[i]!.text !== "#") continue;
    let j = i + 1;
    let s = "";
    while (j < toks.length && (isName(toks[j]!) || (toks[j]!.text === "::" && j > i + 1))) s += toks[j++]!.text;
    if (s !== "") list.push({ kind: "hash", text: s, range: { start: toks[i]!.start, end: toks[j]?.start ?? toks[j - 1]!.end } });
  }
  const bodyStart = el.bodyRange?.start.offset ?? Infinity;
  for (const m of el.members) {
    if (m.kind !== "metadata" || m.range.start.offset < bodyStart) continue;
    const mt = allToks.filter((t) => isCode(t) && t.start >= m.range.start.offset && t.end <= m.range.end.offset);
    let j = mt.findIndex((t) => t.text === ":");
    if (j < 0) j = mt.findIndex((t) => t.text === "@" || t.text === "metadata");
    let s = "";
    for (j++; j < mt.length && (isName(mt[j]!) || mt[j]!.text === "::"); j++) s += mt[j]!.text;
    if (s !== "") list.push({ kind: "annotation", text: s, member: m });
  }
  return { ...(ki >= 0 ? { keyword: { start: toks[ki]!.start } } : {}), list };
}

function sameDef(index: ModelIndex, el: Element, written: string, wanted: Element): boolean {
  const r = index.resolve(written, el);
  return r !== undefined ? r === wanted : written === wanted.qualifiedName;
}

/** Add metadata usages (`#Tag` prefixes and `@Annotation { attr = value; }` members) to an element, as one plan. */
export function planAddMetadata(index: ModelIndex, element: Element, specs: readonly MetadataSpec[]): PlanResult {
  const c = checkElement(index, element);
  if (!c.ok) return c;
  if (specs.length === 0) return fail("Give at least one metadata usage to add.");
  const parts = metadataParts(index, element, specs);
  if (!parts.ok) return parts;
  const ex = existingMetadata(index, element);
  for (const s of specs) {
    const def = metadataDef(index, element, s.name) as Element;
    const dup = ex.list.find((e) => sameDef(index, element, e.text, def));
    if (dup) return fail(`${describeElement(element)} already has ${dup.kind === "hash" ? "#" : "@"}${dup.text}; remove it first to change its values.`);
  }
  const edits: TextEdit[] = [];
  if (parts.prefix !== "") {
    if (!ex.keyword) return fail(`The declaration of ${describeElement(element)} has no keyword to put a #Tag in front of; use an @annotation (hash: false).`);
    edits.push({ uri: element.uri, range: { start: ex.keyword.start, end: ex.keyword.start }, newText: parts.prefix });
  }
  if (parts.body.length) {
    const r = insertWithImports(index, element, parts.body, parts.needs, "start");
    if (!r.ok) return r;
    edits.push(...r.edits);
  } else {
    const imp = importEdits(index, parts.needs);
    if (!imp.ok) return imp;
    edits.push(...imp.edits);
  }
  return validatePlan(index, { ok: true, edits, description: `Add ${specs.map((s) => (s.hash ? "#" : "@") + s.name).join(", ")} to ${describeElement(element)}` });
}

/** Remove the metadata usages `names` (written as `#Name` or `@Name`) from an element. */
export function planRemoveMetadata(index: ModelIndex, element: Element, names: readonly string[]): PlanResult {
  const c = checkElement(index, element);
  if (!c.ok) return c;
  if (names.length === 0) return fail("Give at least one metadata name to remove.");
  const ex = existingMetadata(index, element);
  const edits: TextEdit[] = [];
  const done = new Set<Existing>();
  for (const raw of [...new Map(names.map((x) => [x.trim().replace(/^[#@]/, ""), x] as const)).values()]) {
    const n = raw.trim().replace(/^[#@]/, "");
    const def = n === "" ? undefined : index.resolve(n, element) ?? index.findByQualifiedName(n)[0];
    const hits = ex.list.filter((e) => (def !== undefined ? sameDef(index, element, e.text, def) : e.text === n) && !done.has(e));
    if (!hits.length) return fail(`${describeElement(element)} has no metadata '${raw}'${ex.list.length ? ` (it has ${ex.list.map((e) => (e.kind === "hash" ? "#" : "@") + e.text).join(", ")})` : ""}.`);
    for (const h of hits) {
      done.add(h);
      if (h.range) edits.push({ uri: element.uri, range: h.range, newText: "" });
      else {
        const d = deleteEdit(index, h.member!);
        if (!d.ok) return d;
        edits.push(d.edit);
      }
    }
  }
  return validatePlan(index, { ok: true, edits, description: `Remove ${names.join(", ")} from ${describeElement(element)}` });
}
