/**
 * Edit plans for behaviour (design D20): successions, transitions (with trigger, guard and effect as text),
 * messages, and deleting a node together with the statements that connect it. No `vscode`, no DOM.
 *
 * The one canonical text per statement, never rewriting existing statements:
 *   succession  `first a then b;`  (guarded: `first a if g then b;`)
 *   transition  `transition first a [accept T] [if g] [do e] then b;`
 *   message     `message [name] [of T] from a to b;`, written as `then message ...;` directly after the last
 *               message in time order when there is one, which orders it after that message
 */
import { type ModelIndex } from "../model/index.js";
import { analyze, virtualNode, stateActions, isStateKind, interactionOf, participantChain, isActionNode, isControlNode, isStateNode, isSynthetic, parseTransition } from "../shared/model/behavior.js";
import { inheritedMembers } from "../shared/model/inherited.js";
import { quoteName } from "../shared/model/names.js";
import { type Element } from "../shared/model/types.js";
import { type ModelReader } from "../shared/model/reader.js";
import { insertDecls } from "./body.js";
import { deleteEdit, planDeleteElement, refsAndImports } from "./delete.js";
import { checkElement, describeElement } from "./guard.js";
import { referenceText, type ImportNeed } from "./refs.js";
import { referenceFor } from "../diagram/resolve.js";
import { referenceKey } from "../shared/reference-key.js";
import { insertWithImports } from "./insert.js";
import { applyEdits, tokenize, isCode } from "./text.js";
import { fail, type PlanFailure, type PlanOk, type PlanResult, type TextEdit } from "./types.js";
import { checkResolutionPreserved, validatePlan } from "./validate.js";

/** The parts of a transition, as source text; absent or empty parts are not written. */
export interface TransitionParts {
  trigger?: string;
  guard?: string;
  effect?: string;
}

const same = (a: string | undefined, b: string | undefined): boolean => (a ?? "").replace(/\s+/g, " ").trim() === (b ?? "").replace(/\s+/g, " ").trim();

/** Why a piece of text cannot be a trigger, guard or effect, or undefined. It is parsed with the whole plan; this stops text that would end the statement. */
export function partProblem(what: string, text: string): string | undefined {
  const t = text.trim();
  if (t === "") return undefined;
  if (/[\r\n]/.test(t)) return `The ${what} must be on one line.`;
  const toks = tokenize(t).filter(isCode);
  const bad = toks.find((k) => k.text === ";" || k.text === "{" || k.text === "}");
  if (bad) return `The ${what} must be a single expression: '${bad.text}' is not allowed in it.`;
  if (/\/\*|\*\//.test(t)) return `The ${what} must not contain a comment.`;
  return undefined;
}

/** The elements from `owner` (exclusive) down to `el` (inclusive), or undefined when `el` is not inside `owner`. */
function chainBelow(owner: Element, el: Element): Element[] | undefined {
  const chain: Element[] = [];
  for (let e: Element | undefined = el; e; e = e.owner) {
    if (e === owner) return chain.reverse();
    chain.push(e);
  }
  return undefined;
}

/**
 * The end as written in a statement of `owner`: `start`/`done`, a member's name, or a dotted path to a node nested below
 * (`operating.high`). A failure says why the end cannot be written there.
 */
const nodeName = (e: Element, what: string, owner?: Element, newName?: string): string | PlanFailure => {
  if (isSynthetic(e) && (e.kind === "start" || e.kind === "done")) return e.kind;
  const chain = owner ? chainBelow(owner, e) : [e];
  if (!chain) return fail(`The ${what} ${describeElement(e)} is not inside ${describeElement(owner!)}, so it cannot be reached from there.`);
  const names: string[] = [];
  for (const [i, x] of chain.entries()) {
    if (x.name === undefined && x === e && newName !== undefined) {
      names.push(newName);
      continue;
    }
    if (x.name === undefined && x.shortName !== undefined) {
      names.push(quoteName(x.shortName));
      continue;
    }
    if (x.name === undefined) {
      return fail(i === chain.length - 1
        ? `The ${what} is an unnamed ${e.kind}; give it a name before connecting it (a statement can only refer to a node by name).`
        : `The ${what} ${describeElement(e)} lies in an unnamed ${x.kind}, so it cannot be named from ${owner ? describeElement(owner) : "here"}; give that ${x.kind} a name first.`);
    }
    names.push(quoteName(x.name));
  }
  return names.join(".");
};

interface Naming { name: string; edit: TextEdit }

/**
 * An unnamed fork, join, decide or merge cannot be referred to, so a statement that ends at one first gives it the next
 * free name of its kind in its owner (`fork;` becomes `fork fork1;`). The naming edit joins the statement's edits.
 */
function nameEnds(index: ModelIndex, ends: readonly Element[]): Map<Element, Naming> | PlanFailure {
  const out = new Map<Element, Naming>();
  const used = new Map<Element, Set<string>>();
  for (const e of ends) {
    // A node with a short name (`fork <f1>;`) is referred to by it and needs no new name.
    if (isSynthetic(e) || !isControlNode(e) || e.name !== undefined || e.shortName !== undefined || out.has(e)) continue;
    if (!e.owner) return fail(`The unnamed ${e.kind} has no owner, so it cannot be named; give it a name by hand.`);
    if (e.owner.qualifiedName === undefined) return fail(`The unnamed ${e.kind} lies in an unnamed ${e.owner.kind}, so a diagram could not follow its new name; give the ${e.owner.kind} a name first.`);
    const taken = used.get(e.owner) ?? new Set([...e.owner.members, ...inheritedMembers(index, e.owner).map((i) => i.member)].flatMap((m) => [m.name, m.shortName].filter((x): x is string => x !== undefined)));
    let n = 1;
    while (taken.has(`${e.kind}${n}`)) n++;
    const name = `${e.kind}${n}`;
    taken.add(name);
    used.set(e.owner, taken);
    const text = index.getDocument(e.uri)?.text;
    const tok = text === undefined ? undefined : tokenize(text).find((t) => isCode(t) && t.text === e.kind && t.start >= e.range.start.offset && t.end <= e.range.end.offset);
    if (!tok) return fail(`The unnamed ${e.kind} could not be named automatically (its declaration was not recognised); give it a name by hand.`);
    out.set(e, { name, edit: { uri: e.uri, range: { start: tok.end, end: tok.end }, newText: ` ${name}` } });
  }
  return out;
}

/** What the diagram needs to know of the naming: the old reference key of each node and its new reference. */
function namedNodes(index: ModelIndex, naming: Map<Element, Naming>): PlanOk["namedNodes"] {
  return [...naming].map(([el, n]) => {
    const old = referenceFor(el, index);
    return { oldKey: old ? referenceKey(old) : undefined, ref: `${el.owner!.qualifiedName ?? ""}::${quoteName(n.name)}` };
  });
}

/** Whether `el` is a node a statement of `owner` can name: its start or done node, or an action, state or control node below it. */
const flowOwner = (index: ModelIndex, owner: Element, el: Element): boolean => isSynthetic(el) ? el.owner === owner : chainBelow(owner, el) !== undefined && (isActionNode(el) || isStateNode(el) || isControlNode(el));

/** Why `el` cannot be an end of a statement in `owner`, in words; undefined when it can. */
function endProblem(index: ModelIndex, owner: Element, el: Element, role: string, want: string): string | undefined {
  if (flowOwner(index, owner, el)) return undefined;
  if (isSynthetic(el)) return `The ${el.kind} node belongs to ${describeElement(el.owner!)}, not to ${describeElement(owner)}, so it cannot be the ${role} here.`;
  if (!chainBelow(owner, el)) return `${describeElement(el)} is not reachable from ${describeElement(owner)} (it is not inside it), so it cannot be the ${role} of a ${want} there.`;
  return `${describeElement(el)} is not an action, state or control node, so it cannot be the ${role} of a ${want}.`;
}

/** The member of `owner` that holds `el` (the element itself when it is a direct member). */
function memberOf(owner: Element, el: Element): Element {
  const chain = chainBelow(owner, el);
  return chain?.[0] ?? el;
}

type Position = Parameters<typeof insertDecls>[3];

/**
 * Positions to try for a statement: right after the later of the two declarations, then the end of the body. The grammar
 * does not accept `then done;` straight after some statements (`first a then b;`, `flow ...;`), so the first position can
 * be refused by the parse check, in which case the end of the body is used.
 */
function positionsAfter(anchors: readonly Element[]): Position[] {
  const real = anchors.filter((a) => !isSynthetic(a)).sort((a, b) => b.range.end.offset - a.range.end.offset);
  return real[0] ? [{ after: real[0] }, "end"] : ["end"];
}

function insertAt(index: ModelIndex, owner: Element, decl: string, positions: readonly Position[], build: (edits: TextEdit[]) => PlanResult): PlanResult {
  let first: PlanResult | undefined;
  for (const pos of positions) {
    const r = insertDecls(index, owner, [decl], pos);
    if (!r.ok) return r;
    const p = build(r.edits);
    if (p.ok) return p;
    first ??= p;
  }
  return first ?? fail("Nothing to insert.");
}

function checked(index: ModelIndex, owner: Element, plan: PlanOk): PlanResult {
  return checkResolutionPreserved(index, validatePlan(index, plan), { within: owner });
}

/** Rebuild the analysis of `owner` as it would be after `edits`; undefined when it cannot be found. */
function after(index: ModelIndex, owner: Element, edits: readonly TextEdit[]): { index: ModelIndex; owner: Element } | undefined {
  const texts = new Map<string, string>();
  const state = index.getDocument(owner.uri);
  if (!state) return undefined;
  texts.set(owner.uri, applyEdits(state.text, edits.filter((e) => e.uri === owner.uri)));
  const scratch = index.withTexts(texts);
  const o = owner.qualifiedName !== undefined ? scratch.findByQualifiedName(owner.qualifiedName).find((x) => x.uri === owner.uri && x.kind === owner.kind) : undefined;
  return o ? { index: scratch, owner: o } : undefined;
}

// ------------------------------------------------------------------------------ succession

/** `first a then b;` in `owner`, after the two declarations; refused when the succession already exists. */
export function planAddSuccession(index: ModelIndex, owner: Element, source: Element, target: Element, guard?: string): PlanResult {
  const c = checkElement(index, owner);
  if (!c.ok) return c;
  const sp = endProblem(index, owner, source, "source", "succession");
  if (sp) return fail(sp);
  const tp = endProblem(index, owner, target, "target", "succession");
  if (tp) return fail(tp);
  if (source === target) return fail("A succession needs two different nodes.");
  const nm = nameEnds(index, [source, target]);
  if (!(nm instanceof Map)) return nm;
  const a = nodeName(source, "source", owner, nm.get(source)?.name);
  if (typeof a !== "string") return a;
  const b = nodeName(target, "target", owner, nm.get(target)?.name);
  if (typeof b !== "string") return b;
  const named = nm.size ? namedNodes(index, nm) : undefined;
  const key = (e: Element): string => { const n = nm.get(e); return n ? `${e.owner!.qualifiedName ?? ""}::${quoteName(n.name)}` : nodeKey(e); };
  if (source.kind === "done") return fail("Nothing can follow the done node.");
  if (target.kind === "start") return fail("Nothing can lead to the start node.");
  const g = guard?.trim() ?? "";
  if (g !== "") {
    const p = partProblem("guard", g);
    if (p) return fail(p);
  }
  const dup = analyze(index, owner).successions.find((s) => s.source === source && s.target === target && same(s.guard, g));
  if (dup) return fail(`There is already a succession from ${a} to ${b}${g ? ` with the guard [${g}]` : ""} in ${describeElement(owner)}.`);
  const decl = `first ${a}${g !== "" ? ` if ${g}` : ""} then ${b};`;
  return insertAt(index, owner, decl, positionsAfter([source, target].map((e) => (isSynthetic(e) ? e : memberOf(owner, e)))), (ins) => {
    const edits = [...[...nm.values()].map((n) => n.edit), ...ins];
    const v = checked(index, owner, { ok: true, edits, ...(named ? { namedNodes: named } : {}), description: `Add succession ${a} then ${b} to ${describeElement(owner)}` });
    if (!v.ok) return v;
    const now = after(index, owner, edits);
    const found = now && analyze(now.index, now.owner).successions.some((s) => !s.implied && nodeKey(s.source) === key(source) && nodeKey(s.target) === key(target) && same(s.guard, g));
    return found ? v : fail("The succession would not be read back as written (it conflicts with what is already in the action); nothing was changed.");
  });
}

/** The identity of a node across a re-parse: the qualified name (the kind for start and done). */
const nodeKey = (e: Element): string => (isSynthetic(e) ? e.kind : e.qualifiedName ?? e.kind);
const state0 = (index: ModelIndex, el: Element): string => index.getDocument(el.uri)?.text ?? "";
const nodeLabel = (e: Element): string => (e.name !== undefined ? quoteName(e.name) : e.kind);

// ------------------------------------------------------------------------------ transitions

/** The text of a transition: `transition [name] first a [accept T] [if g] [do e] then b;`. */
export function transitionText(source: string, target: string, parts: TransitionParts, name?: string): string {
  const t = (s: string | undefined) => (s ?? "").replace(/\s+/g, " ").trim();
  return [
    "transition", ...(name !== undefined ? [quoteName(name)] : []), "first", source,
    ...(t(parts.trigger) ? ["accept", t(parts.trigger)] : []),
    ...(t(parts.guard) ? ["if", t(parts.guard)] : []),
    ...(t(parts.effect) ? ["do", t(parts.effect)] : []),
    "then", target + ";",
  ].join(" ");
}

function checkParts(parts: TransitionParts): string | undefined {
  return partProblem("trigger", parts.trigger ?? "") ?? partProblem("guard", parts.guard ?? "") ?? partProblem("effect", parts.effect ?? "");
}

/** Does the transition read back with these ends and parts? */
function readsBack(index: ModelIndex, owner: Element, source: Element, target: Element, parts: TransitionParts, name?: string): boolean {
  return analyze(index, owner).transitions.some(
    (t) => nodeKey(t.source) === nodeKey(source) && nodeKey(t.target) === nodeKey(target) && same(t.trigger, parts.trigger) && same(t.guard, parts.guard) && same(t.effect, parts.effect) && (name === undefined || t.statement.name === name),
  );
}

/** `transition first a [accept T] [if g] [do e] then b;` in `owner`, after the two states. */
export function planAddTransition(index: ModelIndex, owner: Element, source: Element, target: Element, parts: TransitionParts = {}): PlanResult {
  const c = checkElement(index, owner);
  if (!c.ok) return c;
  const sp = endProblem(index, owner, source, "source", "transition");
  if (sp) return fail(sp);
  const tp = endProblem(index, owner, target, "target", "transition");
  if (tp) return fail(tp);
  if (!(isStateNode(source) || source.kind === "start")) return fail(`${describeElement(source)} is not a state, so a transition cannot start there.`);
  if (!(isStateNode(target) || target.kind === "done")) return fail(`${describeElement(target)} is not a state, so a transition cannot end there.`);
  const bad = checkParts(parts);
  if (bad) return fail(bad);
  const nm = nameEnds(index, [source, target]);
  if (!(nm instanceof Map)) return nm;
  const a = nodeName(source, "source", owner, nm.get(source)?.name);
  if (typeof a !== "string") return a;
  const b = nodeName(target, "target", owner, nm.get(target)?.name);
  if (typeof b !== "string") return b;
  const named = nm.size ? namedNodes(index, nm) : undefined;
  if (analyze(index, owner).transitions.some((t) => t.source === source && t.target === target && same(t.trigger, parts.trigger) && same(t.guard, parts.guard) && same(t.effect, parts.effect)))
    return fail(`There is already a transition from ${a} to ${b} with the same trigger, guard and effect in ${describeElement(owner)}.`);
  return insertAt(index, owner, transitionText(a, b, parts), positionsAfter([source, target].map((e) => (isSynthetic(e) ? e : memberOf(owner, e)))), (ins) => {
    const edits = [...[...nm.values()].map((n) => n.edit), ...ins];
    const v = checked(index, owner, { ok: true, edits, ...(named ? { namedNodes: named } : {}), description: `Add transition ${a} to ${b} in ${describeElement(owner)}` });
    if (!v.ok) return v;
    const now = after(index, owner, edits);
    return now && readsBack(now.index, now.owner, source, target, parts) ? v : fail("The transition would not be read back as written (the trigger, guard or effect text is read as something else); nothing was changed.");
  });
}

/**
 * Re-plan a whole transition statement from its parts: the name and the source and target are kept, the
 * statement is written in the explicit `first ... then ...` form. The text is parsed with the plan (and read
 * back) before anything is applied.
 */
export function planSetTransition(index: ModelIndex, transition: Element, parts: TransitionParts): PlanResult {
  const c = checkElement(index, transition);
  if (!c.ok) return c;
  const owner = transition.owner;
  if (transition.kind !== "transition" || !owner) return fail(`${describeElement(transition)} is not a transition.`);
  if (transition.bodyRange) return fail("This transition has a body; edit its text directly.");
  const bad = checkParts(parts);
  if (bad) return fail(bad);
  const info = analyze(index, owner).transitions.find((t) => t.statement === transition);
  if (!info) return fail("This transition's source or target is not a state of its owner, so it cannot be edited here.");
  const a = nodeName(info.source, "source", owner);
  if (typeof a !== "string") return a;
  const b = nodeName(info.target, "target", owner);
  if (typeof b !== "string") return b;
  // A dotted end (`first s1.sub`) is written back exactly as it was.
  const written = parseTransition(state0(index, transition), transition);
  const a2 = written.first !== undefined ? written.first.trim() : a;
  const b2 = written.then !== undefined ? written.then.trim() : b;
  const now = { trigger: parts.trigger ?? info.trigger, guard: parts.guard ?? info.guard, effect: parts.effect ?? info.effect };
  const text = transitionText(a2, b2, now, transition.name);
  const state = index.getDocument(transition.uri)!;
  const oldText = state.text.slice(transition.range.start.offset, transition.range.end.offset);
  if (same(oldText, text)) return fail("Nothing to change: the transition already has these values.");
  const edits: TextEdit[] = [{ uri: transition.uri, range: { start: transition.range.start.offset, end: transition.range.end.offset }, newText: text }];
  const v = checked(index, owner, { ok: true, edits, description: `Change the transition ${a} to ${b} in ${describeElement(owner)}` });
  if (!v.ok) return v;
  const scratch = after(index, owner, edits);
  return scratch && readsBack(scratch.index, scratch.owner, info.source, info.target, now, transition.name) ? v : fail("The text would be read back as something else than a trigger, guard and effect (for example a keyword such as then or do inside it); nothing was changed.");
}

/** The parts of a transition as they are written now (for the properties panel and for tests). */
export function transitionParts(index: ModelIndex, transition: Element): TransitionParts {
  const text = index.getDocument(transition.uri)?.text ?? "";
  const p = parseTransition(text, transition);
  return { trigger: p.accept ?? "", guard: p.if ?? "", effect: p.do ?? "" };
}

// ------------------------------------------------------------------------------ messages

const quoteChain = (s: string): string => s.split(".").map(quoteName).join(".");

const QUALIFIED = /^(?:[A-Za-z_]\w*|'[^'\r\n]*')(?:(?:::|\.)(?:[A-Za-z_]\w*|'[^'\r\n]*'))*$/;

export interface MessageSpec {
  name?: string;
  /** The item type: an element (written through the reference writer) or text. */
  itemType?: Element | string;
  /** `to` names a part that does not exist yet: `part <to>;` is written in the same edit, after the message. */
  newPart?: boolean;
}

/**
 * `message [name] [of T] from a to b;` in the interaction `owner`. With existing messages the new one is written as
 * `then message ...;` directly after the last message in time order, which orders it after that message; the plan is
 * refused when the result would not read back as the last message.
 */
export function planAddMessage(index: ModelIndex, owner: Element, from: string, to: string, spec: MessageSpec = {}): PlanResult {
  const c = checkElement(index, owner);
  if (!c.ok) return c;
  const inter = interactionOf(index, owner);
  const known = new Set(inter.participants.map((p) => p.name));
  if (spec.newPart) {
    if (!/^[A-Za-z_]\w*$/.test(to)) return fail("The name of the new part must be a plain name.");
    if (known.has(to) || owner.members.some((m) => m.name === to || m.shortName === to)) return fail(`${describeElement(owner)} already has a member named '${to}'.`);
  }
  for (const [what, name] of [["sender", from], ["receiver", to]] as const) {
    if (spec.newPart && what === "receiver") continue;
    if (!known.has(name) && !(name.includes(".") && participantChain(index, owner, name))) return fail(`'${name}' is not a participant of ${describeElement(owner)} (${[...known].join(", ") || "it has no parts"}); the ${what} of a message must be one of its parts or a feature chain through one (\`a.b\`).`);
  }
  if (spec.name !== undefined && (spec.name === "" || /[\u0000-\u001f\u007f]/.test(spec.name))) return fail("The name must be a single line of text.");
  if (spec.name !== undefined && owner.members.some((m) => m.name === spec.name)) return fail(`${describeElement(owner)} already has a member named '${spec.name}'.`);
  let type: string | undefined;
  const needs: ImportNeed[] = [];
  if (spec.itemType !== undefined) {
    if (typeof spec.itemType === "string") type = spec.itemType.trim();
    else {
      const r = referenceText(index, spec.itemType, owner);
      if (!r.ok) return r;
      type = r.text;
      if (r.need) needs.push(r.need);
    }
    if (type === "" || partProblem("item type", type) || !QUALIFIED.test(type)) return fail("The item type is not a valid reference.");
  }
  const last = inter.messages[inter.messages.length - 1];
  const decl = [last ? "then" : "", "message", ...(spec.name !== undefined ? [quoteName(spec.name)] : []), ...(type !== undefined ? ["of", type] : []), "from", quoteChain(from), "to", quoteChain(to) + ";"].filter(Boolean).join(" ");
  // `then` binds to the member before it: put it right after the last message, and refuse when the next statement also starts with `then`.
  if (last) {
    const text = index.getDocument(owner.uri)!.text;
    const next = owner.members.find((m) => m.range.start.offset >= last.statement.range.end.offset);
    if (next) {
      const gap = text.slice(last.statement.range.end.offset, next.range.start.offset);
      if (/\bthen\s*$/.test(gap)) return fail(`The statement after '${last.name ?? "the last message"}' starts with then, so a new message cannot be put there without changing what it follows; add it by hand.`);
    }
  }
  // A new part follows the message: a `then message` binds to the member before it, and the order of declarations does not matter to a reference.
  const ins = insertWithImports(index, owner, [decl, ...(spec.newPart ? [`part ${quoteName(to)};`] : [])], needs, last ? { after: last.statement } : "end");
  if (!ins.ok) return ins;
  const edits = [...ins.edits];
  const v = checked(index, owner, { ok: true, edits, description: `Add message ${spec.name ?? ""} from ${from} to ${to} in ${describeElement(owner)}`.replace(/\s+/g, " ") });
  if (!v.ok) return v;
  const now = after(index, owner, edits);
  const i2 = now ? interactionOf(now.index, now.owner) : undefined;
  if (!now || !i2 || i2.messages.length !== inter.messages.length + 1) return fail("The new message would not be read back as written; nothing was changed.");
  // The new statement is the message member right after `last` (or the only one) in source order after the edit.
  const srcMsgs = (o: Element) => o.members.filter((m) => m.kind === "message" && m.ends.length >= 2);
  const pos = last ? srcMsgs(owner).indexOf(last.statement) + 1 : 0;
  const stmt = srcMsgs(now.owner)[pos];
  const mine = i2.messages.find((m) => m.statement === stmt);
  const prevNow = last ? i2.messages.find((m) => m.statement === srcMsgs(now.owner)[pos - 1]) : undefined;
  // Existing messages keep whether they are ordered against the others.
  const unchanged = (): boolean => srcMsgs(owner).every((om, k) => {
    const was = inter.messages.find((m) => m.statement === om);
    const nowMsg = i2.messages.find((m) => m.statement === srcMsgs(now.owner)[k < pos ? k : k + 1]);
    return !was || !nowMsg || was.unordered === nowMsg.unordered;
  });
  const ok = !!mine && mine.name === spec.name && mine.fromParticipant === from && mine.toParticipant === to
    && (type === undefined ? mine.itemType === undefined : mine.itemType === type.replace(/\s+/g, ""))
    && (!last || (!!prevNow && mine.order > prevNow.order && mine.order === i2.messages.length - 1 && unchanged()));
  return ok ? v : fail("The new message would not be read back as written (and as the last message in time order); nothing was changed.");
}

// ------------------------------------------------------------------------------ delete

/** The statements that connect `el` to other nodes: they are deleted with it. */
export function dependentsOf(index: ModelIndex, el: Element): Element[] {
  const owner = el.owner;
  if (!owner) return [];
  const out: Element[] = [];
  const a = analyze(index, owner);
  for (const s of a.successions) if (!s.implied && (s.source === el || s.target === el)) out.push(s.statement);
  for (const t of a.transitions) if (t.source === el || t.target === el) out.push(t.statement);
  for (const f of a.flows) if (f.source === el || f.target === el) out.push(f.statement);
  if (el.kind === "message" && el.name !== undefined) {
    for (const m of owner.members) if (m.kind === "succession" && m.ends.some((e) => e.trim() === el.name)) out.push(m);
  }
  return [...new Set(out)].filter((d) => d !== el);
}

const isNodeKind = (e: Element) => isActionNode(e) || isStateNode(e) || isControlNode(e) || e.kind === "message";

/** What `planDeleteBehavior` removes besides the element itself, for the confirmation text. */
export function describeDependents(index: ModelIndex, el: Element): string[] {
  if (!isNodeKind(el)) return [];
  const text = (d: Element) => index.getDocument(d.uri)?.text.slice(d.range.start.offset, d.range.end.offset).replace(/\s+/g, " ").trim() ?? d.kind;
  return dependentsOf(index, el).map((d) => (text(d).length > 70 ? text(d).slice(0, 67) + "..." : text(d)));
}

/**
 * The statements after `el` whose leading `then` bound them to `el` and would bind to the node before it once `el` is gone:
 * `then action c;` after an action, `then message m2 ...;` after a message that was not itself ordered after a message.
 */
function thenFollowers(index: ModelIndex, el: Element): Element[] {
  const owner = el.owner;
  if (!owner || !isNodeKind(el)) return [];
  if (el.kind !== "message") {
    return analyze(index, owner).successions.filter((s) => s.implied && s.source === el && s.statement !== el).map((s) => s.statement);
  }
  const text = index.getDocument(el.uri)?.text ?? "";
  const ms = [...owner.members].sort((a, b) => a.range.start.offset - b.range.start.offset);
  const at = ms.indexOf(el);
  const next = ms[at + 1];
  if (at < 0 || !next || next.kind !== "message") return [];
  const hasThen = (m: Element) => tokenize(text).filter((k) => isCode(k) && k.end <= m.range.start.offset).pop()?.text === "then";
  if (!hasThen(next)) return [];
  const prevMember = ms[at - 1];
  // The follower may keep its `then` only when el was itself ordered after a message that stays in front of it.
  return prevMember?.kind === "message" && hasThen(el) ? [] : [next];
}

/** Delete a node (or message) and, in the same plan, the successions, transitions, flows and message orderings that reference it. */
export function planDeleteBehavior(index: ModelIndex, el: Element): PlanResult {
  if (isSynthetic(el)) return fail(`The ${el.kind} ${el.kind === "succession" ? "" : "node "}is implied by the language (a \`then\` or the start and done nodes) and has no declaration of its own to delete.`.replace("  ", " "));
  const c = checkElement(index, el);
  if (!c.ok) return c;
  if (el.kind === "succession" && el.owner && analyze(index, el.owner).successions.some((s) => s.statement === el && s.implied)) return fail("This succession is written as part of a node declaration (`then ...`); delete the node, or edit the text.");
  const deps = isNodeKind(el) ? dependentsOf(index, el) : [];
  const targets = [el, ...deps];
  const raw: TextEdit[] = [];
  for (const t of targets) {
    const e = deleteEdit(index, t);
    if (!e.ok) return e;
    const edit = e.edit;
    // A `then` written in front of the declaration (`then action b;`) goes with it.
    const text = index.getDocument(t.uri)!.text;
    const toks = tokenize(text).filter((k) => isCode(k) && k.end <= t.range.start.offset);
    const prev = toks[toks.length - 1];
    if (t === el && prev?.text === "then") raw.push({ ...edit, range: { start: Math.min(edit.range.start, prev.start), end: edit.range.end } });
    else raw.push(edit);
  }
  // A statement written `then x ...;` right after the deleted node would silently bind to the node before it: drop its `then`.
  const gone0 = new Set<Element>(targets);
  for (const f of thenFollowers(index, el)) {
    if (gone0.has(f)) continue;
    const text = index.getDocument(f.uri)!.text;
    const prev = tokenize(text).filter((k) => isCode(k) && k.end <= f.range.start.offset).pop();
    if (prev?.text !== "then") continue;
    let end = prev.end;
    while (text[end] === " " || text[end] === "\t") end++;
    raw.push({ uri: f.uri, range: { start: prev.start, end }, newText: "" });
  }
  // Imports of the deleted element (outside it) go with it.
  const { remaining, imports } = refsAndImports(index, el);
  for (const imp of imports) {
    if (index.isReadOnly(imp.uri) || targets.some((t) => t === imp)) continue;
    const ie = deleteEdit(index, imp);
    if (ie.ok) raw.push(ie.edit);
  }
  // Merge edits that touch or overlap into one.
  raw.sort((a, b) => (a.uri < b.uri ? -1 : a.uri > b.uri ? 1 : a.range.start - b.range.start));
  const edits: TextEdit[] = [];
  for (const e of raw) {
    const last = edits[edits.length - 1];
    if (last && last.uri === e.uri && e.range.start <= last.range.end) last.range = { start: last.range.start, end: Math.max(last.range.end, e.range.end) };
    else edits.push({ ...e });
  }
  const plan: PlanOk = {
    ok: true, edits, description: deps.length ? `Delete ${describeElement(el)} and ${deps.length} statement${deps.length === 1 ? "" : "s"} that connected it` : `Delete ${describeElement(el)}`,
    reads: index.uris().filter((u) => !index.isReadOnly(u)),
  };
  const gone = new Set(deps);
  if (remaining.count > 0 || (remaining.unjudged ?? 0) > 0) {
    // References from the statements that are deleted too do not remain.
    const locs = remaining.locations.filter((l) => !([...gone].some((d) => l.uri === d.uri && (l.line > d.range.start.line || (l.line === d.range.start.line && l.column >= d.range.start.column)) && (l.line < d.range.end.line || (l.line === d.range.end.line && l.column <= d.range.end.column)))));
    const count = Math.max(0, remaining.count - (remaining.locations.length - locs.length));
    if (count > 0 || (remaining.unjudged ?? 0) > 0) plan.remainingReferences = { ...remaining, count, locations: locs };
  }
  return validatePlan(index, plan);
}



// ------------------------------------------------------------------------------ start and done nodes

/**
 * The start or done node of an action written on its own (design D113): `first start;` first in the body, `then done;` last.
 * Each exists once in an action. The result is read back, so a form the grammar would take for something else is refused.
 */
const isGuardedBranch = (index: ModelIndex, e: Element): boolean => {
  if (e.kind !== "first" && e.kind !== "succession" && e.kind !== "then") return false;
  const t = index.getDocument(e.uri)?.text.slice(e.range.start.offset, e.range.end.offset) ?? "";
  return /^\s*if\b/.test(t);
};

export function planAddPseudoNode(index: ModelIndex, owner: Element, kind: "start" | "done", target?: Element): PlanResult {
  const c = checkElement(index, owner);
  if (!c.ok) return c;
  if (isStateKind(owner.kind)) return planAddStatePseudo(index, owner, kind, target);
  if (owner.kind !== "action" && owner.kind !== "action def") return fail(`A ${kind} node belongs in an action, an action definition or a state, not in ${describeElement(owner)}.`);
  if (analyze(index, owner).nodes.some((n) => n.kind === kind)) return fail(`${describeElement(owner)} already has a ${kind} node.`);
  if (kind === "done" && !owner.members.some((m) => isActionNode(m) || isControlNode(m) || m.kind === "first")) return fail(`${describeElement(owner)} has no node for done to follow; add an action or the start node first.`);
  const decl = kind === "start" ? "first start;" : "then done;";
  // `then done;` is not accepted straight after a flow or a succession statement: the end of the body first, then right after the last node.
  const lastNode = [...owner.members].reverse().find((m) => isActionNode(m) || isControlNode(m));
  // `if g then x;` as the last statement is a guarded branch of a decide: a `then done;` after it would read as an unguarded succession from the decide.
  const last = owner.members[owner.members.length - 1];
  if (kind === "done" && last && isGuardedBranch(index, last)) return fail(`The last statement of ${describeElement(owner)} is a guarded branch (\`${last.kind}\`), so \`then done;\` after it would be an unguarded succession from the decision. Add the succession to done explicitly (kind succession, source the node that ends the flow, target done) instead.`);
  const positions: Position[] = kind === "start" ? ["start"] : lastNode && lastNode !== owner.members[owner.members.length - 1] ? ["end", { after: lastNode }] : ["end"];
  let first: PlanResult | undefined;
  for (const pos of positions) {
    const ins = insertDecls(index, owner, [decl], pos);
    if (!ins.ok) return ins;
    const v = checked(index, owner, { ok: true, edits: ins.edits, description: `Add the ${kind} node to ${describeElement(owner)}` });
    if (!v.ok) { first ??= v; continue; }
    const now = after(index, owner, ins.edits);
    if (now && analyze(now.index, now.owner).nodes.some((n) => n.kind === kind)) return v;
    first ??= fail(`The ${kind} node would not be read back as written; nothing was changed.`);
  }
  return first ?? fail("Nothing to insert.");
}

/** Whether the action has the node already (the palette hides nothing, the refusal says it). */
export const hasPseudoNode = (index: ModelIndex, owner: Element, kind: "start" | "done"): boolean => analyze(index, owner).nodes.includes(virtualNode(owner, kind));


// ------------------------------------------------------------------------------ states: start, done, entry, do and exit

/**
 * The start and done nodes of a state (D113, D115): start is the entry transition `entry; then s;` (first in the body, into `target`, or
 * the only or first state), done is `then done;` right after the last state. Each exists once; the result is read back.
 */
function planAddStatePseudo(index: ModelIndex, owner: Element, kind: "start" | "done", target?: Element): PlanResult {
  if (analyze(index, owner).nodes.some((n) => n.kind === kind)) return fail(`${describeElement(owner)} already has a ${kind} node.`);
  const states = owner.members.filter((m) => isStateNode(m) && m.name !== undefined);
  const edit = (decls: string[], positions: Position[]): PlanResult => {
    let first: PlanResult | undefined;
    for (const pos of positions) {
      const ins = insertDecls(index, owner, decls, pos);
      if (!ins.ok) return ins;
      const v = checked(index, owner, { ok: true, edits: ins.edits, description: `Add the ${kind} state to ${describeElement(owner)}` });
      if (!v.ok) { first ??= v; continue; }
      const now = after(index, owner, ins.edits);
      if (now && analyze(now.index, now.owner).nodes.some((n) => n.kind === kind)) return v;
      first ??= fail(`The ${kind} state would not be read back as written; nothing was changed.`);
    }
    return first ?? fail("Nothing to insert.");
  };
  if (kind === "start") {
    const to = target ?? states[0];
    if (!to) return fail(`${describeElement(owner)} has no state for the start to lead into; add a state first.`);
    if (!states.includes(to) && !(to.owner === owner && isStateNode(to) && to.name !== undefined)) return fail(`${describeElement(to)} is not a state of ${describeElement(owner)}, so the start cannot lead into it.`);
    // One entry per state: an entry that already exists (`entry;` or `entry action init;`) gets the `then s;` after it.
    const entry = owner.members.find((m) => m.kind === "entry");
    return entry ? edit([`then ${quoteName(to.name!)};`], [{ after: entry }]) : edit(["entry;", `then ${quoteName(to.name!)};`], ["start"]);
  }
  const last = states[states.length - 1];
  if (!last) return fail(`${describeElement(owner)} has no state for done to follow; add a state first.`);
  const lastMember = owner.members[owner.members.length - 1];
  return edit(["then done;"], lastMember && lastMember !== last ? ["end", { after: last }] : ["end"]);
}

/** The entry, do or exit action of a state (not the bare `entry;` that starts the state). */
function stateActionMember(index: ModelIndex, state: Element, kind: "entry" | "do" | "exit"): Element | undefined {
  const text = index.getDocument(state.uri)?.text ?? "";
  return state.members.find((m) => m.kind === kind && !new RegExp(`^${kind}\\s*;`).test(text.slice(m.range.start.offset, m.range.end.offset)));
}

/** The bare `entry;` of a state (the start marker), if it has one. */
function bareEntry(index: ModelIndex, state: Element): Element | undefined {
  const text = index.getDocument(state.uri)?.text ?? "";
  return state.members.find((m) => m.kind === "entry" && /^entry\s*;/.test(text.slice(m.range.start.offset, m.range.end.offset)));
}

/** Whether a `then s;` follows the member (it is the start's transition). */
function followedByThen(index: ModelIndex, m: Element): boolean {
  return /^\s*then\s+[^;{}\s][^;{}]*;/.test((index.getDocument(m.uri)?.text ?? "").slice(m.range.end.offset, m.range.end.offset + 400));
}

/** `action name` for a bare name, the text as typed when it starts with `action` or `perform`. */
function stateActionText(text: string): string | undefined {
  const t = text.trim().replace(/;$/, "").trim();
  if (t === "" || partProblem("action", t)) return undefined;
  return /^(action|perform)\b/.test(t) ? t : `action ${/^[A-Za-z_]\w*$/.test(t) ? t : quoteName(t)}`;
}

const STATE_ACTIONS = ["entry", "do", "exit"] as const;
export type StateActionKind = (typeof STATE_ACTIONS)[number];

function stateActionProblem(state: Element, kind: string): string | undefined {
  if (!isStateKind(state.kind) || !state.isUsage && !state.isDefinition) return `${describeElement(state)} is not a state, so it has no entry, do or exit action.`;
  if (!(STATE_ACTIONS as readonly string[]).includes(kind)) return "The kind must be entry, do or exit.";
  return undefined;
}

/** `entry action a;`, `do action a;` or `exit action a;` in a state (D115): once of each kind; the action is read back by the state's compartment. */
export function planAddStateAction(index: ModelIndex, state: Element, kind: StateActionKind, text: string): PlanResult {
  const c = checkElement(index, state);
  if (!c.ok) return c;
  const bad = stateActionProblem(state, kind);
  if (bad) return fail(bad);
  const body = stateActionText(text);
  if (body === undefined) return fail(`Give the ${kind} action as a name or as \`action name\`, on one line, without ';' or braces.`);
  if (stateActionMember(index, state, kind)) return fail(`${describeElement(state)} already has a ${kind} action; edit or remove it.`);
  const decl = `${kind} ${body};`;
  // One entry per state: an entry action takes the place of the bare `entry;` that starts the state (`entry action init; then s;`).
  const bare = kind === "entry" ? bareEntry(index, state) : undefined;
  if (bare) {
    const edit: TextEdit = { uri: state.uri, range: { start: bare.range.start.offset, end: bare.range.end.offset }, newText: decl };
    const v = checked(index, state, { ok: true, edits: [edit], description: `Add the entry action to ${describeElement(state)}` });
    if (!v.ok) return v;
    const now = after(index, state, [edit]);
    const keepsStart = !followedByThen(index, bare) || (now !== undefined && analyze(now.index, now.owner).nodes.some((n) => n.kind === "start"));
    return now && keepsStart && stateActions(now.index, now.owner).some((a) => a.kind === "entry") && now.owner.members.filter((m) => m.kind === "entry").length === 1 ? v : fail("The entry action would not be read back as written; nothing was changed.");
  }
  const existing = STATE_ACTIONS.map((k) => stateActionMember(index, state, k)).filter((m): m is Element => m !== undefined).sort((a, b) => b.range.end.offset - a.range.end.offset);
  const positions: Position[] = existing[0] ? [{ after: existing[0] }, "start"] : ["start"];
  let first: PlanResult | undefined;
  for (const pos of positions) {
    const ins = insertDecls(index, state, [decl], pos);
    if (!ins.ok) return ins;
    const v = checked(index, state, { ok: true, edits: ins.edits, description: `Add the ${kind} action to ${describeElement(state)}` });
    if (!v.ok) { first ??= v; continue; }
    const now = after(index, state, ins.edits);
    if (now && stateActions(now.index, now.owner).some((a) => a.kind === kind && a.text.replace(/\s+/g, " ").replace(/^action /, "") === body.replace(/^action /, ""))) return v;
    first ??= fail(`The ${kind} action would not be read back as written; nothing was changed.`);
  }
  return first ?? fail("Nothing to insert.");
}

/** Replace the entry, do or exit action of a state with `text`; an action with a body is refused (edit the text). */
export function planSetStateAction(index: ModelIndex, state: Element, kind: StateActionKind, text: string): PlanResult {
  const c = checkElement(index, state);
  if (!c.ok) return c;
  const bad = stateActionProblem(state, kind);
  if (bad) return fail(bad);
  const member = stateActionMember(index, state, kind);
  if (!member) return fail(`${describeElement(state)} has no ${kind} action to change.`);
  const body = stateActionText(text);
  if (body === undefined) return fail(`Give the ${kind} action as a name or as \`action name\`, on one line, without ';' or braces.`);
  const old = c.state.text.slice(member.range.start.offset, member.range.end.offset);
  if (member.bodyRange || !old.trimEnd().endsWith(";")) return fail(`The ${kind} action of ${describeElement(state)} has a body; edit the text.`);
  const edit: TextEdit = { uri: state.uri, range: { start: member.range.start.offset, end: member.range.end.offset }, newText: `${kind} ${body};` };
  const v = checked(index, state, { ok: true, edits: [edit], description: `Change the ${kind} action of ${describeElement(state)}` });
  if (!v.ok) return v;
  const now = after(index, state, [edit]);
  return now && stateActions(now.index, now.owner).some((a) => a.kind === kind && a.text.replace(/\s+/g, " ").replace(/^action /, "") === body.replace(/\s+/g, " ").replace(/^action /, "")) ? v : fail(`The ${kind} action would not be read back as written; nothing was changed.`);
}

/** Remove the entry, do or exit action of a state. */
export function planRemoveStateAction(index: ModelIndex, state: Element, kind: StateActionKind): PlanResult {
  const c = checkElement(index, state);
  if (!c.ok) return c;
  const bad = stateActionProblem(state, kind);
  if (bad) return fail(bad);
  const member = stateActionMember(index, state, kind);
  if (!member) return fail(`${describeElement(state)} has no ${kind} action to remove.`);
  // The start of the state is written after its entry action: the action goes, the `entry;` stays (`entry action init; then s;` becomes `entry; then s;`).
  if (kind === "entry" && followedByThen(index, member)) {
    const edit: TextEdit = { uri: state.uri, range: { start: member.range.start.offset, end: member.range.end.offset }, newText: "entry;" };
    const v = checked(index, state, { ok: true, edits: [edit], description: `Remove the entry action of ${describeElement(state)}` });
    if (!v.ok) return v;
    const now = after(index, state, [edit]);
    return now && analyze(now.index, now.owner).nodes.some((n) => n.kind === "start") && stateActions(now.index, now.owner).every((a) => a.kind !== "entry") ? v : fail("Removing the entry action would not be read back as written; nothing was changed.");
  }
  const p = planDeleteElement(index, member);
  return p.ok ? { ...p, description: `Remove the ${kind} action of ${describeElement(state)}` } : p;
}

/** The entry, do or exit action text of a state, or undefined. */
export function stateActionOf(index: ModelReader, state: Element, kind: StateActionKind): string | undefined {
  return stateActions(index, state).find((a) => a.kind === kind)?.text;
}

// ------------------------------------------------------------------------------ connecting from the diagram

/** The next free name of the kind in `owner` (`fork1`, `action2`), counting inherited members. */
export function freeNodeName(index: ModelIndex, owner: Element, kind: string): string {
  const taken = new Set([...owner.members, ...inheritedMembers(index, owner).map((i) => i.member)].flatMap((m) => [m.name, m.shortName].filter((x): x is string => x !== undefined)));
  let n = 1;
  while (taken.has(`${kind}${n}`)) n++;
  return `${kind}${n}`;
}

const NEW_NODE_KINDS: Record<"succession" | "transition", readonly string[]> = { succession: ["action", "fork", "join", "decide", "merge", "done"], transition: ["state"] };

/**
 * A new node and the line from `source` to it, written together: `fork fork1;` and `first a then fork1;` (or
 * `state state1;` and `transition first a then state1;`), after the source. One plan, so one edit and one undo step.
 */
export function planAddConnectedNode(index: ModelIndex, owner: Element, source: Element, kind: string, relation: "succession" | "transition", name: string): PlanResult {
  const c = checkElement(index, owner);
  if (!c.ok) return c;
  if (!NEW_NODE_KINDS[relation].includes(kind)) return fail(`A ${kind} cannot end a ${relation}.`);
  const sp = endProblem(index, owner, source, "source", relation);
  if (sp) return fail(sp);
  if (relation === "transition" && !(isStateNode(source) || source.kind === "start")) return fail(`${describeElement(source)} is not a state, so a transition cannot start there.`);
  if (relation === "succession" && source.kind === "done") return fail("Nothing can follow the done node.");
  // `done` is the one final node of the action: no node is declared, the succession ends at it.
  const isDone = kind === "done";
  if (!isDone && owner.members.some((m) => m.name === name || m.shortName === name)) return fail(`${describeElement(owner)} already has a member named '${name}'.`);
  const nm = nameEnds(index, [source]);
  if (!(nm instanceof Map)) return nm;
  const a = nodeName(source, "source", owner, nm.get(source)?.name);
  if (typeof a !== "string") return a;
  const named = nm.size ? namedNodes(index, nm) : undefined;
  const key = (e: Element): string => { const n = nm.get(e); return n ? `${e.owner!.qualifiedName ?? ""}::${quoteName(n.name)}` : nodeKey(e); };
  const qn = isDone ? "done" : quoteName(name);
  const decls = [...(isDone ? [] : [`${kind} ${qn};`]), relation === "succession" ? `first ${a} then ${qn};` : transitionText(a, qn, {})];
  let first: PlanResult | undefined;
  for (const pos of positionsAfter([isSynthetic(source) ? source : memberOf(owner, source)])) {
    const r = insertDecls(index, owner, decls, pos);
    if (!r.ok) return r;
    const edits = [...[...nm.values()].map((n) => n.edit), ...r.edits];
    const v = checked(index, owner, { ok: true, edits, ...(named ? { namedNodes: named } : {}), description: isDone ? `Add done and a ${relation} to it in ${describeElement(owner)}` : `Add ${kind} ${name} and a ${relation} to it in ${describeElement(owner)}` });
    if (!v.ok) { first ??= v; continue; }
    const now = after(index, owner, edits);
    const an = now ? analyze(now.index, now.owner) : undefined;
    const found = relation === "succession"
      ? an?.successions.some((s) => !s.implied && nodeKey(s.source) === key(source) && (isDone ? s.target.kind === "done" : s.target.name === name || s.target.name === qn))
      : an?.transitions.some((t) => nodeKey(t.source) === key(source) && (t.target.name === name || t.target.name === qn));
    if (found) return v;
    first ??= fail(`The new ${relation} would not be read back as written; nothing was changed.`);
  }
  return first ?? fail("Nothing to insert.");
}

/** The text between the keyword `kw` and the next stop (a section keyword at depth zero, or the end of the statement), as offsets. */
function endSpan(text: string, el: Element, kw: string, stops: ReadonlySet<string>): { start: number; end: number } | undefined {
  const from = el.range.start.offset;
  const to = el.bodyRange ? el.bodyRange.start.offset : el.range.end.offset;
  const toks = tokenize(text).filter((t) => t.start >= from && t.end <= to && isCode(t));
  const depths: number[] = [];
  let d = 0;
  for (const t of toks) {
    if (t.text === ")" || t.text === "]" || t.text === "}") d--;
    depths.push(d);
    if (t.text === "(" || t.text === "[" || t.text === "{") d++;
  }
  // The joining keywords are the last ones at depth zero: a guard or effect that contains the word is not touched.
  const joiner = kw === "then" || kw === "to";
  const at = (w: string) => toks.map((t, k) => (t.text === w && depths[k] === 0 ? k : -1)).filter((k) => k >= 0);
  const hits = at(kw);
  const i = joiner ? hits[hits.length - 1] ?? -1 : hits[0] ?? -1;
  if (i < 0) return undefined;
  const lastJoin = Math.max(-1, ...at(kw === "first" ? "then" : kw === "from" ? "to" : "\0"));
  let last = i;
  for (let j = i + 1; j < toks.length; j++) {
    const t = toks[j]!;
    if (depths[j] === 0 && (t.text === ";" || (j === lastJoin) || (stops.has(t.text) && !(t.text === "then" || t.text === "to")))) break;
    last = j;
  }
  return last === i ? undefined : { start: toks[i]!.end, end: toks[last]!.end };
}

/**
 * One end of a succession, transition or item flow moved to `node`: only the text of that end is replaced, so the guard,
 * trigger, effect, name and item type stay as written. Successions and transitions accept control nodes; flows connect
 * features, so a control node is refused.
 */
export function planReconnect(index: ModelIndex, statement: Element, end: "source" | "target", node: Element): PlanResult {
  const c = checkElement(index, statement);
  if (!c.ok) return c;
  const owner = statement.owner;
  if (!owner) return fail("This line has no owner, so it cannot be changed.");
  const an = analyze(index, owner);
  const succ = an.successions.find((x) => x.statement === statement && !x.implied);
  const tr = an.transitions.find((x) => x.statement === statement);
  const fl = an.flows.find((x) => x.statement === statement);
  if (!succ && !tr && !fl) return fail("This line is written as part of another declaration, or is not a succession, transition or flow, so its ends cannot be moved here; edit the text.");
  const what = succ ? "succession" : tr ? "transition" : "flow";
  const cur = (succ ?? tr ?? fl)!;
  const role = end;
  if (what === "flow") {
    if (isSynthetic(node) || isControlNode(node)) return fail("Flows connect features, not control nodes: an item flow cannot end at a " + (isSynthetic(node) ? node.kind : node.kind) + " node.");
  } else {
    const p = endProblem(index, owner, node, role, what);
    if (p) return fail(p);
    if (what === "succession" && end === "target" && node.kind === "start") return fail("Nothing can lead to the start node.");
    if (what === "succession" && end === "source" && node.kind === "done") return fail("Nothing can follow the done node.");
    if (what === "transition" && end === "source" && !(isStateNode(node) || node.kind === "start")) return fail(`${describeElement(node)} is not a state, so a transition cannot start there.`);
    if (what === "transition" && end === "target" && !(isStateNode(node) || node.kind === "done")) return fail(`${describeElement(node)} is not a state, so a transition cannot end there.`);
  }
  const newSource = end === "source" ? node : cur.source, newTarget = end === "target" ? node : cur.target;
  if (what === "succession" && newSource === newTarget) return fail("A succession needs two different nodes.");
  if ((end === "source" ? cur.source : cur.target) === node) return fail("Nothing to change: the line already ends there.");
  const nm = nameEnds(index, [node]);
  if (!(nm instanceof Map)) return nm;
  const name = nodeName(node, role, owner, nm.get(node)?.name);
  if (typeof name !== "string") return name;
  const named = nm.size ? namedNodes(index, nm) : undefined;
  const guard = succ?.guard ?? tr?.guard;
  if (succ && an.successions.some((s) => s !== succ && s.source === newSource && s.target === newTarget && same(s.guard, guard))) return fail(`There is already a succession from ${nodeLabel(newSource!)} to ${nodeLabel(newTarget!)} in ${describeElement(owner)}.`);
  if (tr && an.transitions.some((t) => t !== tr && t.source === newSource && t.target === newTarget && same(t.trigger, tr.trigger) && same(t.guard, tr.guard) && same(t.effect, tr.effect))) return fail(`There is already a transition from ${nodeLabel(newSource!)} to ${nodeLabel(newTarget!)} with the same trigger, guard and effect in ${describeElement(owner)}.`);
  const kw = what === "flow" ? (end === "source" ? "from" : "to") : end === "source" ? "first" : "then";
  const stops = new Set(end === "target" ? [] : what === "flow" ? ["to", "of", "from"] : ["accept", "if", "do", "then", "else", "first"]);
  const text = index.getDocument(statement.uri)?.text ?? "";
  const span = endSpan(text, statement, kw, stops);
  if (!span) return fail(`This ${what} is written in a form whose ${end} cannot be rewritten here (it has no '${kw}' part); edit the text.`);
  const edits: TextEdit[] = [...[...nm.values()].map((n) => n.edit), { uri: statement.uri, range: { start: span.start, end: span.end }, newText: ` ${name}` }];
  const v = checked(index, owner, { ok: true, edits, ...(named ? { namedNodes: named } : {}), description: `Move the ${end} of the ${what} to ${name} in ${describeElement(owner)}` });
  if (!v.ok) return v;
  const key = (e: Element): string => { const n = nm.get(e); return n ? `${e.owner!.qualifiedName ?? ""}::${quoteName(n.name)}` : nodeKey(e); };
  const now = after(index, owner, edits);
  const a2 = now ? analyze(now.index, now.owner) : undefined;
  const ends = (s: { source?: Element; target?: Element }) => !!s.source && !!s.target && newSource !== undefined && newTarget !== undefined && nodeKey(s.source) === (newSource === node ? key(node) : nodeKey(newSource)) && nodeKey(s.target) === (newTarget === node ? key(node) : nodeKey(newTarget));
  const ok = what === "succession" ? a2?.successions.some((s) => !s.implied && ends(s) && same(s.guard, guard))
    : what === "transition" ? a2?.transitions.some((t) => ends(t) && same(t.trigger, tr!.trigger) && same(t.guard, tr!.guard) && same(t.effect, tr!.effect))
    : a2?.flows.some((f) => ends(f) && (fl!.item === undefined || f.item === fl!.item));
  return ok ? v : fail(`The ${what} would not be read back with its ${end} moved; nothing was changed.`);
}
