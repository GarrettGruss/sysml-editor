/**
 * Duplicate (design D108): copy the declaration text of one or more elements into an owner (the same one by default) under a
 * unique name, with or without owned contents and the copy's own outgoing references. Several elements make one plan.
 * Connections to elements outside the copy are not duplicated. Nothing here imports `vscode`.
 */
import { type ModelIndex } from "../model/index.js";
import { quoteName } from "../shared/model/names.js";
import { type Element } from "../shared/model/types.js";
import { declStart } from "./decl.js";
import { checkElement, describeElement } from "./guard.js";
import { insertDecls } from "./body.js";
import { nameClash } from "./insert.js";
import { nestFamily } from "../shared/nest-family.js";
import { walkReferences } from "./refscan.js";
import { lineIndent } from "./text.js";
import { fail, type PlanOk, type PlanResult, type TextEdit } from "./types.js";
import { validatePlan } from "./validate.js";

export interface DuplicateOptions {
  /** Where the copies go; each element's own owner when absent. */
  owner?: Element;
  /** Copy the owned members too (default true). Without them the copy is the declaration alone, ending in `;`. */
  withContents?: boolean;
  /** Keep the copy's own outgoing references: its types, specializations, subsettings, redefinitions and references (default true). Nested members keep theirs. */
  withReferences?: boolean;
  /** The name of the copy; only for a single element. Refused when it clashes. Default `<name>_copy`, `<name>_copy2`, ... */
  name?: string;
}

const isPackage = (e: Element) => e.kind === "package" || e.kind.endsWith(" package");
const inside = (e: Element, root: Element): boolean => {
  for (let x: Element | undefined = e; x; x = x.owner) if (x === root) return true;
  return false;
};

/** The reference clauses of a declaration header: `: T`, `:> A, B`, `:>> r`, `::> r` (with or without spaces, as in `part x:E;`) and the keyword forms `specializes`, `subsets`, `redefines`, `references`, `defined by`. */
const REF_NAME = "[^\\s;{[,]+(?:\\s*,\\s*[^\\s;{[,]+)*";
const REF_CLAUSE = new RegExp(`\\s*(?:::>|:>>|:>|:)\\s*${REF_NAME}|\\s+(?:specializes|subsets|redefines|references|defined\\s+by)\\s+${REF_NAME}`, "g");

/** Why `owner` cannot own a copy of `el`, or undefined. */
export function duplicateOwnerProblem(el: Element, owner: Element): string | undefined {
  if (inside(owner, el)) return `${describeElement(el)} cannot be copied into itself.`;
  if (owner === el.owner || isPackage(owner)) return undefined;
  const fam = nestFamily(el.kind);
  if ((fam !== undefined && nestFamily(owner.kind) === fam) || (el.owner && owner.kind === el.owner.kind)) return undefined;
  return `A ${owner.kind} cannot own a ${el.kind}.`;
}

function copyText(text: string, el: Element, name: string, withContents: boolean, withReferences: boolean): string | undefined {
  const ds = declStart(text, el);
  const end = el.range.end.offset;
  if (!el.nameRange) return undefined;
  const ops: { start: number; end: number; text: string }[] = [{ start: el.nameRange.start.offset, end: el.nameRange.end.offset, text: quoteName(name) }];
  if (el.shortNameRange) {
    let s = el.shortNameRange.start.offset;
    const e = el.shortNameRange.end.offset;
    if (text[s - 1] === "<") s--;
    let e2 = text[e] === ">" ? e + 1 : e;
    while (text[e2] === " ") e2++;
    ops.push({ start: s, end: e2, text: "" });
  }
  const body = el.bodyRange;
  const headerEnd = body ? body.start.offset : text.lastIndexOf(";", end) >= el.nameRange.end.offset ? text.lastIndexOf(";", end) : end;
  if (!withReferences) {
    const from = el.nameRange.end.offset;
    const header = text.slice(from, headerEnd);
    const stripped = header.replace(REF_CLAUSE, "");
    if (stripped !== header) ops.push({ start: from, end: headerEnd, text: stripped });
  }
  if (!withContents && body) {
    let s = body.start.offset;
    while (s > ds && (text[s - 1] === " " || text[s - 1] === "\t")) s--;
    ops.push({ start: s, end: body.end.offset, text: ";" });
  }
  ops.sort((a, b) => b.start - a.start);
  let out = text.slice(0, end);
  for (const o of ops) out = out.slice(0, o.start) + o.text + out.slice(o.end);
  out = out.slice(ds);
  // Continuation lines carry the original's indentation; the inserter adds the target's.
  const indent = lineIndent(text, ds);
  if (indent) out = out.split("\n").map((l, i) => (i > 0 && l.startsWith(indent) ? l.slice(indent.length) : l)).join("\n");
  return out.replace(/\r\n/g, "\n").replace(/\s+;$/, ";");
}

export function planDuplicate(index: ModelIndex, elements: readonly Element[], opts: DuplicateOptions = {}): PlanResult {
  if (elements.length === 0) return fail("Select at least one element to duplicate.");
  const withContents = opts.withContents !== false;
  const withReferences = opts.withReferences !== false;
  // An element inside another selected one is copied with it.
  const unique = elements.filter((e, i) => elements.indexOf(e) === i);
  const chosen = withContents ? unique.filter((e) => !unique.some((o) => o !== e && inside(e, o))) : unique;
  if (opts.name !== undefined && chosen.length > 1) return fail("A name can only be given when one element is duplicated.");
  const taken = new Map<Element, Set<string>>();
  const byOwner = new Map<Element, { el: Element; name: string; text: string }[]>();
  const copyOf = new Map<Element, { owner: Element; name: string }>();
  for (const el of chosen) {
    const c = checkElement(index, el);
    if (!c.ok) return c;
    if (el.name === undefined || el.nameImplicit) return fail(`${describeElement(el)} has no name of its own, so it cannot be duplicated.`);
    if (el.kind === "import" || el.kind === "expose") return fail(`An ${el.kind} cannot be duplicated.`);
    const owner = opts.owner ?? el.owner;
    if (!owner) return fail(`${describeElement(el)} is a top-level element; choose an owner to copy it into.`);
    const problem = duplicateOwnerProblem(el, owner);
    if (problem) return fail(problem);
    const used = taken.get(owner) ?? new Set<string>();
    taken.set(owner, used);
    let name: string;
    if (opts.name !== undefined) {
      name = opts.name;
      const clash = nameClash(index, owner, [name]);
      if (clash) return fail(clash);
    } else {
      let n = 1;
      for (;;) {
        name = n === 1 ? `${el.name}_copy` : `${el.name}_copy${n}`;
        if (!used.has(name) && nameClash(index, owner, [name]) === undefined) break;
        if (++n > 1000) return fail(`No free name was found for a copy of ${describeElement(el)}.`);
      }
    }
    used.add(name);
    const text = copyText(c.state.text, el, name, withContents, withReferences);
    if (text === undefined) return fail(`${describeElement(el)} could not be copied.`);
    byOwner.set(owner, [...(byOwner.get(owner) ?? []), { el, name, text }]);
    copyOf.set(el, { owner, name });
  }
  const edits: TextEdit[] = [];
  for (const [owner, items] of byOwner) {
    const r = insertDecls(index, owner, items.map((i) => i.text), "end");
    if (!r.ok) return r;
    edits.push(...r.edits);
  }
  const what = chosen.length === 1 ? describeElement(chosen[0]!) : `${chosen.length} elements`;
  const plan: PlanOk = { ok: true, edits, description: `Duplicate ${what}` };
  const valid = validatePlan(index, plan);
  if (!valid.ok) return valid;
  const created = chosen.map((el) => ({ el, owner: copyOf.get(el)!.owner, name: copyOf.get(el)!.name }));
  const qnOf = (c: { owner: Element; name: string }) => (c.owner.qualifiedName !== undefined ? `${c.owner.qualifiedName}::${quoteName(c.name)}` : undefined);
  const names = created.map(qnOf);
  // A copy in another owner must keep the meaning of the names it uses.
  const moved = created.filter((c) => c.owner !== c.el.owner);
  if (moved.length) {
    if (created.some((c, i) => names[i] === undefined && c.owner !== c.el.owner)) return fail("The target has no name, so the copy could not be checked; nothing was changed.");
    const after = new Map<string, string>();
    const perUri = new Map<string, TextEdit[]>();
    for (const e of valid.edits) perUri.set(e.uri, [...(perUri.get(e.uri) ?? []), e]);
    for (const [uri, es] of perUri) {
      let t = index.getDocument(uri)!.text;
      for (const e of [...es].sort((a, b) => b.range.start - a.range.start)) t = t.slice(0, e.range.start) + e.newText + t.slice(e.range.end);
      after.set(uri, t);
    }
    const scratch = index.withTexts(after);
    for (let i = 0; i < created.length; i++) {
      const c = created[i]!;
      if (c.owner === c.el.owner) continue;
      const copy = scratch.findByQualifiedName(names[i]!)[0];
      const origQn = c.el.qualifiedName;
      if (!copy || origQn === undefined) return fail("The copy could not be checked; nothing was changed.");
      // A reference to something inside the original must reach the matching element inside the copy.
      const expect = (q: string | undefined) => (q !== undefined && (q === origQn || q.startsWith(origQn + "::")) ? names[i]! + q.slice(origQn.length) : q);
      const before: (string | undefined)[][] = [];
      walkReferences(index, (v) => { if (inside(v.holder, c.el)) before.push(v.resolved.map((x) => expect(x?.qualifiedName))); });
      const now: (string | undefined)[][] = [];
      walkReferences(scratch, (v) => { if (inside(v.holder, copy)) now.push(v.resolved.map((x) => x?.qualifiedName)); });
      const same = before.length === now.length && before.every((b, k) => b.length === now[k]!.length && b.every((q, j) => q === now[k]![j]));
      if (!same) return fail(`The copy of ${describeElement(c.el)} would refer to different elements from ${describeElement(c.owner)}; nothing was changed. Use qualified names or choose another owner.`);
    }
  }
  if (names.some((n) => n === undefined)) return valid;
  // One entry per requested element: the copy's qualified name, or null for an element that was copied inside another selected one.
  const createdFor = elements.map((e) => {
    const i = created.findIndex((x) => x.el === e);
    return i >= 0 ? names[i]! : null;
  });
  return { ...valid, created: names as string[], createdFor };
}
