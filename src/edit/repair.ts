import { type ModelIndex } from "../model/index.js";
import { quoteName } from "../shared/model/names.js";
import { type Element } from "../shared/model/types.js";
import { declarationTokens, findRuns } from "./decl.js";
import { checkElement, describeElement } from "./guard.js";
import { importEdits, referenceText } from "./refs.js";
import { fail, type PlanResult, type TextEdit } from "./types.js";
import { validatePlan } from "./validate.js";

/** Keywords that SysML v2 lets one element switch between without changing its structure. */
const CONVERT_GROUPS: readonly (readonly string[])[] = [["part", "item"], ["action", "state"]];

const baseKind = (el: Element) => (el.isDefinition ? el.kind.replace(/ def$/, "") : el.kind);

/** The kinds `el` may be converted to (the other members of its keyword group), or an empty list. */
export function convertTargets(el: Element): string[] {
  const base = baseKind(el);
  const group = CONVERT_GROUPS.find((g) => g.includes(base));
  return group && (el.isDefinition || el.isUsage) ? group.filter((k) => k !== base) : [];
}

function everyElement(index: ModelIndex, visit: (e: Element) => void): void {
  const walk = (e: Element) => {
    visit(e);
    e.members.forEach(walk);
  };
  for (const uri of index.uris()) index.getDocument(uri)?.model.roots.forEach(walk);
}

/**
 * Change the kind keyword of an element (`part def` to `item def`, `part` to `item`). Allowed inside
 * a keyword group only; refused when a supertype, a type or a specializing definition has a kind that
 * would no longer fit.
 */
export function planConvert(index: ModelIndex, el: Element, newKind: string): PlanResult {
  const c = checkElement(index, el);
  if (!c.ok) return c;
  const base = baseKind(el);
  const targets = convertTargets(el);
  const want = newKind.replace(/ def$/, "");
  if (want === base) return fail(`${describeElement(el)} is already a ${el.kind}.`);
  if (!targets.includes(want)) {
    return fail(`A ${el.kind} cannot be converted to ${newKind}: conversions are limited to ${CONVERT_GROUPS.map((g) => g.join(" and ")).join(" and to ")}${targets.length ? `; ${describeElement(el)} can become ${targets.join(" or ")}` : `; there is none for a ${el.kind}`}.`);
  }
  const next = el.isDefinition ? `${want} def` : want;
  for (const s of el.isDefinition ? el.specializes : el.typeNames) {
    const t = index.resolve(s, el);
    if (t && t.isDefinition && t.kind !== `${want} def`) {
      return fail(`${describeElement(el)} ${el.isDefinition ? "specializes" : "is typed by"} ${describeElement(t)}, a ${t.kind}; the kinds would not match.`);
    }
  }
  if (base === "action" || base === "state") {
    const own = el.members.find((m) => ["succession", "transition", "entry", "exit", "do"].includes(m.kind) || m.kind.startsWith("entry") || m.kind.startsWith("exit"));
    if (own) return fail(`${describeElement(el)} owns a ${own.kind}, which has no equivalent in a ${want}; remove it before converting.`);
  }
  if (el.isUsage) {
    let dependent: Element | undefined;
    everyElement(index, (e) => {
      if (dependent || e === el) return;
      if ([...e.subsets, ...e.redefines].some((r) => index.resolve(r, e) === el)) dependent = e;
    });
    if (dependent) return fail(`${describeElement(dependent)} subsets or redefines ${describeElement(el)}; converting it to ${want} could make the kinds disagree. Convert or change that element first.`);
  }
  if (el.isDefinition) {
    let clash: Element | undefined;
    everyElement(index, (e) => {
      if (clash || e === el) return;
      const refs = e.isDefinition ? e.specializes : e.typeNames;
      if (!refs.some((r) => index.resolve(r, e) === el)) return;
      if (e.isDefinition ? e.kind !== next : e.kind !== want) clash = e;
    });
    if (clash) return fail(`${describeElement(clash)} (a ${clash.kind}) ${clash.isDefinition ? "specializes" : "is typed by"} ${describeElement(el)}; converting it to ${next} would make the kinds disagree. Convert that element first.`);
  }
  const toks = declarationTokens(c.state.text, el);
  const words = el.kind.split(" ");
  let start = -1;
  for (let i = 0; i + words.length <= toks.length; i++) {
    if (words.every((w, j) => toks[i + j]!.text === w)) { start = i; break; }
  }
  if (start < 0) return fail(`Could not find the keyword '${el.kind}' in the declaration of ${describeElement(el)}.`);
  const edit: TextEdit = { uri: el.uri, range: { start: toks[start]!.start, end: toks[start + words.length - 1]!.end }, newText: next };
  return validatePlan(index, { ok: true, edits: [edit], description: `Convert ${describeElement(el)} from ${el.kind} to ${next}` });
}

/** Reference texts of `holder` that the replace planner can rewrite. */
function referenceTexts(holder: Element): string[] {
  return [...holder.typeNames, ...holder.specializes, ...holder.subsets, ...holder.redefines, ...holder.references, ...holder.ends];
}

/**
 * Replace the reference to `from` in the declaration of `holder` (a type, a supertype, a connection
 * end, a dependency or satisfy end) with a reference to `to`. `to` must be the same kind of element;
 * an import is added when the new name needs one. Refused when `holder` does not refer to `from`.
 */
export function planReplaceReference(index: ModelIndex, holder: Element, from: Element, to: Element): PlanResult {
  const c = checkElement(index, holder);
  if (!c.ok) return c;
  if (from === to) return fail(`${describeElement(from)} is already the referenced element.`);
  if (from.kind !== to.kind) return fail(`${describeElement(to)} is a ${to.kind} and cannot replace ${describeElement(from)}, a ${from.kind}.`);
  const scopes = [holder, ...(holder.owner ? [holder.owner] : [])];
  const texts = referenceTexts(holder).filter((t) => scopes.some((s) => index.resolve(t, s) === from));
  if (!texts.length) return fail(`${describeElement(holder)} does not refer to ${describeElement(from)} in its own declaration.`);
  const r = referenceText(index, to, holder.owner ?? holder);
  if (!r.ok) return r;
  const toks = declarationTokens(c.state.text, holder);
  const edits: TextEdit[] = [];
  for (const t of new Set(texts)) {
    for (const run of findRuns(toks, t)) {
      if (run.toks.some((k) => k.text === ".")) {
        // A feature chain (`a.p`): keep the prefix, change only the last name; the new feature must sit in the same owner.
        if (to.owner !== from.owner || to.name === undefined) return fail(`${describeElement(to)} is not a member of the same element as ${describeElement(from)}, so it cannot replace the end of the chain '${t}'.`);
        const last = run.toks[run.toks.length - 1]!;
        edits.push({ uri: holder.uri, range: { start: last.start, end: last.end }, newText: quoteName(to.name) });
      } else edits.push({ uri: holder.uri, range: { start: run.toks[0]!.start, end: run.toks[run.toks.length - 1]!.end }, newText: r.text });
    }
  }
  if (!edits.length) return fail(`Could not find the reference to ${describeElement(from)} in the declaration of ${describeElement(holder)}.`);
  const imp = importEdits(index, r.need ? [r.need] : []);
  if (!imp.ok) return imp;
  return validatePlan(index, { ok: true, edits: [...imp.edits, ...edits], description: `Replace ${describeElement(from)} with ${describeElement(to)} in ${describeElement(holder)}` });
}

const REVERSIBLE = new Set(["connect", "bind", "dependency", "succession"]);

/** Swap the two ends of a connection, binding, flow, dependency or succession statement. */
export function planReverse(index: ModelIndex, rel: Element): PlanResult {
  const c = checkElement(index, rel);
  if (!c.ok) return c;
  if (!REVERSIBLE.has(rel.kind)) return fail(`${describeElement(rel)} is a ${rel.kind}; only ${[...REVERSIBLE].join(", ")} relationships have two ends that can be swapped (a satisfy, verify or specialization has a fixed direction).`);
  if (rel.ends.length !== 2) return fail(`${describeElement(rel)} has ${rel.ends.length} ends; only a relationship with exactly two can be reversed.`);
  const [a, b] = rel.ends as [string, string];
  if (a === b) return fail("Both ends are the same, so reversing changes nothing.");
  const toks = declarationTokens(c.state.text, rel);
  const ra = findRuns(toks, a).pop();
  const rb = findRuns(toks, b).pop();
  if (!ra || !rb) return fail(`Could not find both ends in the declaration of ${describeElement(rel)}.`);
  const span = (r: typeof ra) => ({ start: r.toks[0]!.start, end: r.toks[r.toks.length - 1]!.end });
  const sa = span(ra), sb = span(rb);
  if (sa.start < sb.end && sb.start < sa.end) return fail("The two ends overlap in the text and cannot be swapped.");
  const text = c.state.text;
  const edits: TextEdit[] = [
    { uri: rel.uri, range: sa, newText: text.slice(sb.start, sb.end) },
    { uri: rel.uri, range: sb, newText: text.slice(sa.start, sa.end) },
  ];
  return validatePlan(index, { ok: true, edits, description: `Reverse ${rel.kind} ${a} and ${b} in ${describeElement(rel)}` });
}
