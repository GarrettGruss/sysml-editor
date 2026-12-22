/**
 * Which model elements are drawn as edges, and between which ends. No `vscode` import.
 * Edges run from the source end to the target end as they are drawn: a satisfy or verify edge
 * runs from the satisfying element to the requirement, a derivation edge from the derived
 * requirement to the original one.
 */
import { behaviorEnds, interactionOf, isActionLike } from "../shared/model/behavior.js";
import { type Element } from "../shared/model/types.js";
import { type ModelReader } from "../shared/model/reader.js";
import { quoteName, splitQualified } from "../shared/model/names.js";

/** One end of a relationship: a name as written (resolved from `scope`), or the nearest shown owner of `scope`. */
export interface RelationEnd {
  scope: Element;
  text?: string;
  /** An end that is already an element (behaviour statements: the source of `then x;` is the previous node). */
  element?: Element;
}

export interface Relation {
  kind: "derivation" | "satisfy" | "verify" | "succession" | "transition" | "flow" | "message" | "other";
  source: RelationEnd;
  target: RelationEnd;
}

function sourceText(index: ModelReader, e: Element): string {
  const doc = index.getDocument(e.uri);
  return doc && "text" in doc && typeof doc.text === "string" ? doc.text.slice(e.range.start.offset, e.range.end.offset) : "";
}

/** The ends of `#derivation connection { end #original ::> a; end #derive ::> b; }` (binary: first derived end only). */
function derivation(index: ModelReader, e: Element): Relation | undefined {
  if (e.kind !== "connection" || e.name !== undefined) return undefined;
  if (!/^\s*#\s*derivation\b/.test(sourceText(index, e))) return undefined;
  const ends = e.members.filter((m) => m.references.length > 0);
  const role = (m: Element) => (/#\s*original\b/.test(sourceText(index, m)) ? "original" : /#\s*derive\b/.test(sourceText(index, m)) ? "derive" : undefined);
  const original = ends.find((m) => role(m) === "original");
  const derived = ends.find((m) => role(m) === "derive");
  if (!original || !derived) return undefined;
  return { kind: "derivation", source: { scope: derived, text: derived.references[0]! }, target: { scope: original, text: original.references[0]! } };
}

/** The relationship an element expresses, or undefined when it is an ordinary node. */
export function relationOf(e: Element, index: ModelReader): Relation | undefined {
  const d = derivation(index, e);
  if (d) return d;
  const scope = e.owner ?? e;
  if (e.kind === "succession" || e.kind === "transition" || e.kind === "flow" || e.kind === "succession flow") {
    const b = behaviorEnds(index, e);
    // A flow a part or system owns names features of its parts (`from a.f to b.g`): draw it between the deepest shown features, not the parts the names start with.
    const chain = (e.kind === "flow" || e.kind === "succession flow") && e.ends.length >= 2 && !(e.owner && isActionLike(e.owner)) && e.ends.some((x) => x.includes("."));
    if (chain) return { kind: "flow", source: { scope, text: e.ends[0]! }, target: { scope, text: e.ends[e.ends.length - 1]! } };
    if (b) return { kind: e.kind === "succession flow" ? "flow" : e.kind, source: { scope, element: b.source }, target: { scope, element: b.target } };
    if (e.kind !== "flow" && e.kind !== "succession flow") return undefined;
  }
  if (e.kind === "message" && e.ends.length >= 2) {
    // A message between the steps of an action is a flow between them.
    const b = behaviorEnds(index, e);
    if (b) return { kind: "flow", source: { scope, element: b.source }, target: { scope, element: b.target } };
    // A message runs between the participants (lifelines) named at its ends, which may be unnamed redefinitions (`ref part :>> driver`).
    const i = e.owner ? interactionOf(index, e.owner) : undefined;
    const m = i?.messages.find((x) => x.statement === e);
    const from = i?.participants.find((p) => p.name === m?.fromParticipant)?.element;
    const to = i?.participants.find((p) => p.name === m?.toParticipant)?.element;
    if (from && to) return { kind: "message", source: { scope, element: from }, target: { scope, element: to } };
    return { kind: "message", source: { scope, text: e.ends[0]! }, target: { scope, text: e.ends[e.ends.length - 1]! } };
  }
  if (e.ends.length >= 2) {
    const first = { scope, text: e.ends[0]! };
    const last = { scope, text: e.ends[e.ends.length - 1]! };
    if (e.kind === "satisfy" || e.kind === "verify") return { kind: e.kind, source: last, target: first };
    return { kind: "other", source: first, target: last };
  }
  // `verify r;` or `verify requirement : R;` inside a verification case objective: the verifier is the owner.
  const verified = e.kind === "verify" && e.ends.length === 1 ? e.ends[0] : e.kind === "verify requirement" ? e.typeNames[0] : undefined;
  if (verified !== undefined && e.owner) return { kind: "verify", source: { scope: e.owner }, target: { scope, text: verified } };
  return undefined;
}

export const isRelationship = (e: Element, index: ModelReader): boolean => relationOf(e, index) !== undefined;

/** Resolve one end to the element it names, or (without text) to the nearest owner for which `has` is true. */
export function endElement(index: ModelReader, end: RelationEnd, has: (e: Element) => boolean): Element | undefined {
  if (end.element) return has(end.element) ? end.element : undefined;
  if (end.text === undefined) {
    for (let o: Element | undefined = end.scope; o; o = o.owner) if (has(o)) return o;
    return undefined;
  }
  const segs = splitQualified(end.text);
  // How many segments come before the first `.`: `X::A.p.q` has two.
  const qualified = splitQualified(/^(?:'(?:[^'\\]|\\.)*'|[^'.])*/s.exec(end.text)![0]).length;
  let el: Element | undefined;
  let hit: Element | undefined;
  let prefix = "";
  for (const [i, seg] of segs.entries()) {
    const before = el;
    el = undefined;
    if (i < qualified) {
      // The name up to here means what it means to `sysml check`: the server's resolver knows every declaration of a package, its
      // imports, aliases and private members. It lists prefixes with the quotes they need, and a whole name as written.
      if (i > 0) prefix += "::";
      if (i === 0 && seg === "$") { prefix = "$"; continue; }
      prefix += quoteName(seg);
      el = index.resolve(prefix, end.scope) ?? (i === segs.length - 1 ? index.resolve(end.text, end.scope) : undefined);
    }
    // A package has no members but those the resolver finds.
    if (!el && before && (i >= qualified || !(before.kind === "package" || before.kind.endsWith(" package")))) el = memberOf(index, before, seg);
    if (!el) break;
    if (has(el)) hit = el;
  }
  return hit;
}

function memberOf(index: ModelReader, el: Element, name: string, depth = 0): Element | undefined {
  const own = el.members.find((m) => m.name === name);
  if (own || depth > 5) return own;
  for (const t of [...el.typeNames, ...el.specializes]) {
    const def = index.resolve(t, el);
    const found = def && memberOf(index, def, name, depth + 1);
    if (found) return found;
  }
  return undefined;
}
