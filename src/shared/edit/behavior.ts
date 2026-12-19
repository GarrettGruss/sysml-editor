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
import type { ModelReader } from "../model/reader.js";
import { analyze, stateActions, } from "../model/behavior.js";
import { inheritedMembers } from "../model/inherited.js";
import { type Element } from "../model/types.js";

/** The parts of a transition, as source text; absent or empty parts are not written. */
export interface TransitionParts {
  trigger?: string;
  guard?: string;
  effect?: string;
}

export interface MessageSpec {
  name?: string;
  /** The item type: an element (written through the reference writer) or text. */
  itemType?: Element | string;
  /** `to` names a part that does not exist yet: `part <to>;` is written in the same edit, after the message. */
  newPart?: boolean;
}

/** The statements that connect `el` to other nodes: they are deleted with it. */
export function dependentsOf(index: ModelReader, el: Element): Element[] {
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

const STATE_ACTIONS = ["entry", "do", "exit"] as const;
export type StateActionKind = (typeof STATE_ACTIONS)[number];

/** The entry, do or exit action text of a state, or undefined. */
export function stateActionOf(index: ModelReader, state: Element, kind: StateActionKind): string | undefined {
  return stateActions(index, state).find((a) => a.kind === kind)?.text;
}

// ------------------------------------------------------------------------------ connecting from the diagram

/** The next free name of the kind in `owner` (`fork1`, `action2`), counting inherited members. */
export function freeNodeName(index: ModelReader, owner: Element, kind: string): string {
  const taken = new Set([...owner.members, ...inheritedMembers(index, owner).map((i) => i.member)].flatMap((m) => [m.name, m.shortName].filter((x): x is string => x !== undefined)));
  let n = 1;
  while (taken.has(`${kind}${n}`)) n++;
  return `${kind}${n}`;
}

