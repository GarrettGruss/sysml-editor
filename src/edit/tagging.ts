import { type ModelIndex } from "../model/index.js";
import { unquoteName } from "../shared/model/names.js";
import { type Element } from "../shared/model/types.js";
import { deleteEdit } from "./delete.js";
import { declarationTokens } from "./decl.js";
import { checkElement, describeElement } from "./guard.js";
import { insertWithImports } from "./insert.js";
import { importEdits, referenceText, type ImportNeed } from "./refs.js";
import { detectIndentUnit, isName, isCode, tokenize } from "./text.js";
import { fail, type PlanFailure, type PlanResult, type TextEdit } from "./types.js";
import { checkResolutionPreserved, validatePlan } from "./validate.js";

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

export function valueText(v: MetadataValue): string | undefined {
  if (typeof v === "string") {
    const esc: Record<string, string> = { "\\": "\\\\", '"': '\\"', "\n": "\\n", "\r": "\\r", "\t": "\\t", "\b": "\\b", "\f": "\\f" };
    return `"${v.replace(/[\\"\u0000-\u001f]/g, (c) => esc[c] ?? " ")}"`;
  }
  if (typeof v === "number") return Number.isFinite(v) ? String(v) : undefined;
  if (typeof v === "boolean") return String(v);
  const raw = typeof v?.raw === "string" ? v.raw.trim() : "";
  return raw === "" || /[;\n]/.test(raw) ? undefined : raw;
}

/** Every metadata definition (workspace and library) with this simple name. */
function metadataDefsNamed(index: ModelIndex, name: string): Element[] {
  const out: Element[] = [];
  const walk = (e: Element): void => {
    if (e.kind === "metadata def" && (e.name === name || e.shortName === name)) out.push(e);
    for (const m of e.members) walk(m);
  };
  for (const uri of index.uris()) for (const r of index.getDocument(uri)?.model.roots ?? []) walk(r);
  return out;
}

function metadataDef(index: ModelIndex, owner: Element, name: string): Element | PlanFailure {
  const t = name.trim();
  const def = (t.includes("::") ? index.findByQualifiedName(t)[0] : undefined) ?? index.resolve(t, owner) ?? index.findByQualifiedName(t)[0];
  if (!def && !t.includes("::")) {
    const named = metadataDefsNamed(index, unquoteName(t));
    if (named.length === 1) return named[0]!;
    if (named.length > 1) return fail(`'${t}' is ambiguous: ${named.map((d) => d.qualifiedName ?? d.name).join(", ")}. Give the qualified name.`);
  }
  if (!def) return fail(`No metadata definition '${t}' is visible from ${describeElement(owner)}. Use a name or qualified name of a metadata def (import its package first when it is in a library).`);
  if (def.kind !== "metadata def") return fail(`'${t}' is a ${def.kind}, not a metadata definition.`);
  return def;
}

/** The `private import Pkg::*;` for the package of `def` (undefined when it is not in a package). */
function packageImport(def: Element, need: ImportNeed): ImportNeed | undefined {
  const pkgName = def.owner?.qualifiedName;
  if (pkgName === undefined || !def.owner || !(def.owner.kind === "package" || def.owner.kind === "library package")) return undefined;
  return { pkg: need.pkg, text: `private import ${pkgName}::*;` };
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
  const wide: (ImportNeed | undefined)[] = [];
  const defs: Element[] = [];
  for (const s of specs) {
    const def = metadataDef(index, owner, s.name);
    if (!("kind" in def)) return def;
    if (seen.has(def)) return fail(`'${s.name}' is given twice.`);
    seen.add(def);
    const r = referenceText(index, def, owner);
    if (!r.ok) return r;
    if (r.need) { out.needs.push(r.need); wide.push(packageImport(def, r.need)); defs.push(def); }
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
  // One wildcard import per package, kept only when the whole set leaves every existing name resolving as before.
  if (out.needs.length && wide.every((w) => w !== undefined)) {
    const e = importEdits(index, wide as ImportNeed[]);
    const pkgs = new Set(out.needs.map((n) => n.pkg));
    // The short names written must stay unambiguous across the imported packages.
    const clash = defs.some((d) => wide.some((w) => index.findByQualifiedName(w!.text.replace(/^private import |::\*;$/g, "")).some((p) => p.members.some((m) => m !== d && m.name !== undefined && m.name === d.name))));
    if (!clash && e.ok && [...pkgs].every((pkg) => checkResolutionPreserved(index, { ok: true, edits: e.edits, description: "import" }, { within: pkg }).ok)) out.needs = wide as ImportNeed[];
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
export function planAddMetadata(index: ModelIndex, element: Element, specs: readonly MetadataSpec[], leading: readonly string[] = []): PlanResult {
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
  let prefixEdit: TextEdit | undefined;
  if (parts.prefix !== "") {
    if (!ex.keyword) return fail(`The declaration of ${describeElement(element)} has no keyword to put a #Tag in front of; use an @annotation (hash: false).`);
    prefixEdit = { uri: element.uri, range: { start: ex.keyword.start, end: ex.keyword.start }, newText: parts.prefix };
  }
  if (parts.body.length || leading.length) {
    const r = insertWithImports(index, element, [...leading, ...parts.body], parts.needs, "start");
    if (!r.ok) return r;
    edits.push(...r.edits);
  } else {
    const imp = importEdits(index, parts.needs);
    if (!imp.ok) return imp;
    edits.push(...imp.edits);
  }
  // After any import inserted at the same offset, so the import does not land between `#Tag` and the keyword.
  if (prefixEdit) edits.push(prefixEdit);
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

/** Offset of the first `{` outside a string in `line`. */
function braceAt(line: string): number {
  let q = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i]!;
    if (c === "\\" && q) i++;
    else if (c === '"') q = !q;
    else if (c === "{" && !q) return i;
  }
  return line.indexOf("{");
}

/**
 * Write metadata usages on a statement a plan creates (`flow`, `allocate`, `connect`): `#Tag` before the keyword
 * and `@Tag { ... }` members in a body, in the same edit as the statement.
 */
export function planWithMetadata(index: ModelIndex, owner: Element, base: PlanResult, keyword: string, specs: readonly MetadataSpec[]): PlanResult {
  if (!base.ok || specs.length === 0) return base;
  const parts = metadataParts(index, owner, specs);
  if (!parts.ok) return parts;
  const imp = importEdits(index, parts.needs);
  if (!imp.ok) return imp;
  const re = new RegExp(`(^|\\n)([ \\t]*)(${keyword})\\b`);
  const unit = detectIndentUnit(index.getDocument(owner.uri)?.text ?? "");
  let done = false;
  const edits = base.edits.map((e) => {
    const m = done ? null : re.exec(e.newText);
    if (!m) return e;
    done = true;
    const kwAt = m.index + m[1]!.length + m[2]!.length;
    const indent = m[2]!;
    let t = e.newText;
    if (parts.body.length) {
      const lineEnd = t.indexOf("\n", kwAt) < 0 ? t.length : t.indexOf("\n", kwAt);
      const first = t.slice(kwAt, lineEnd);
      const lines = parts.body.map((b) => indent + unit + b.split("\n").join("\n" + indent + unit));
      if (/\{\s*$/.test(first)) t = t.slice(0, lineEnd) + "\n" + lines.join("\n") + t.slice(lineEnd);
      else if (braceAt(first) >= 0 && /\}\s*$/.test(first)) t = t.slice(0, kwAt) + first.slice(0, braceAt(first)) + `{ ${parts.body.join(" ")}` + first.slice(braceAt(first) + 1) + t.slice(lineEnd);
      else if (/;\s*$/.test(first)) t = t.slice(0, kwAt) + first.replace(/;(\s*)$/, ` {\n${lines.join("\n")}\n${indent}}$1`) + t.slice(lineEnd);
      else return { ...e, newText: "\u0000" };
    }
    t = t.slice(0, kwAt) + parts.prefix + t.slice(kwAt);
    return { ...e, newText: t };
  });
  if (!done || edits.some((e) => e.newText === "\u0000")) return fail(`Could not place the metadata on the new ${keyword} statement; nothing was changed.`);
  // An import at the same offset as the statement goes into the same edit, first.
  const merged = [...edits];
  const rest: TextEdit[] = [];
  for (const ie of imp.edits) {
    const host = merged.find((e) => e.uri === ie.uri && e.range.start === ie.range.start && e.range.end === ie.range.end);
    if (host) host.newText = ie.newText + (ie.newText.endsWith("\n") && host.newText.startsWith("\n") ? host.newText.slice(1) : host.newText);
    else rest.push(ie);
  }
  return validatePlan(index, { ...base, edits: [...merged, ...rest], description: `${base.description} with ${specs.map((s) => (s.hash ? "#" : "@") + s.name).join(", ")}` });
}

/** Set (or, with undefined, remove) the value of a feature: `attribute id = "x";`. */
export function planSetValue(index: ModelIndex, element: Element, value: MetadataValue | undefined): PlanResult {
  const c = checkElement(index, element);
  if (!c.ok) return c;
  if (!element.isUsage) return fail(`${describeElement(element)} is a ${element.kind}; only usages have a value.`);
  const text = valueText(value as MetadataValue);
  if (value !== undefined && text === undefined) return fail("The value is not valid (give a string, number, boolean or { raw: \"source text\" } without a semicolon).");
  const toks = declarationTokens(c.state.text, element);
  const eq = toks.findIndex((t) => t.text === "=" || t.text === ":=" || t.text === "default");
  const endTok = toks.length && toks[toks.length - 1]!.text === ";" ? toks[toks.length - 1]! : undefined;
  const label = describeElement(element);
  let edit: TextEdit;
  if (eq >= 0) {
    const last = toks[endTok ? toks.length - 2 : toks.length - 1]!;
    // `default = 5` and `default 5`: the keyword goes with the value.
    const vi = toks[eq]!.text === "default" && (toks[eq + 1]?.text === "=" || toks[eq + 1]?.text === ":=") ? eq + 1 : eq;
    if (value === undefined) edit = { uri: element.uri, range: { start: toks[eq - 1]?.end ?? toks[eq]!.start, end: last.end }, newText: "" };
    else edit = { uri: element.uri, range: { start: toks[vi + 1]?.start ?? toks[vi]!.end, end: last.end }, newText: text! };
  } else {
    if (value === undefined) return fail(`${label} has no value to remove.`);
    const last = toks[endTok ? toks.length - 2 : toks.length - 1];
    const at = element.bodyRange ? (last?.end ?? element.range.start.offset) : last?.end;
    if (at === undefined) return fail(`Could not locate the declaration of ${label}.`);
    edit = { uri: element.uri, range: { start: at, end: at }, newText: ` = ${text}` };
  }
  return validatePlan(index, { ok: true, edits: [edit], description: `Set the value of ${label}` });
}
