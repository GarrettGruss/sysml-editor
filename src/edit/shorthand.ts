import type { ModelIndex } from "../model/index.js";
import type { Element } from "../shared/model/types.js";
import { declarationTokens } from "./decl.js";
import { checkElement, describeElement } from "./guard.js";
import { isName, type Tok } from "./text.js";
import { fail, type PlanResult, type TextEdit } from "./types.js";
import { validatePlan } from "./validate.js";

export { parseShorthand, looksLikeShorthand, type Shorthand, type ShorthandResult } from "../shared/shorthand-parse.js";

const STOP = new Set(["=", ":=", "default", "{", ";"]);

/** The edit that sets (replaces, or adds) `:> list` / `:>> list` in the header of `el`. */
function headerRefs(index: ModelIndex, el: Element, intro: ":>" | ":>>", words: readonly string[], refs: readonly string[], what: string): PlanResult {
  const c = checkElement(index, el);
  if (!c.ok) return c;
  if (!el.isUsage) return fail(`${describeElement(el)} is a ${el.kind}; only a usage has ${what}.`);
  if (refs.length === 0) return fail(`Give at least one feature for ${what}.`);
  const toks = declarationTokens(c.state.text, el);
  const stop = toks.findIndex((t) => STOP.has(t.text));
  const header: Tok[] = stop >= 0 ? toks.slice(0, stop) : toks.filter((t, k) => !(k === toks.length - 1 && (t.text === ";" || t.text === "{")));
  const start = header.findIndex((t) => t.text === intro || words.includes(t.text));
  const newText = refs.join(", ");
  let edit: TextEdit;
  if (start >= 0) {
    let k = start + 1;
    let last = start;
    for (;;) {
      const first = k;
      while (k < header.length && (isName(header[k]!) || header[k]!.text === "::" || header[k]!.text === ".")) k++;
      if (k === first) return fail(`Could not read the current ${what} in the declaration of ${describeElement(el)}.`);
      last = k - 1;
      if (header[k]?.text === ",") k++;
      else break;
    }
    edit = { uri: el.uri, range: { start: header[start + 1]!.start, end: header[last]!.end }, newText };
  } else {
    const last = header[header.length - 1];
    if (!last) return fail(`Could not find the declaration of ${describeElement(el)}.`);
    edit = { uri: el.uri, range: { start: last.end, end: last.end }, newText: ` ${intro} ${newText}` };
  }
  return validatePlan(index, { ok: true, edits: [edit], description: `Set ${what} of ${describeElement(el)} to ${newText}` });
}

/** `:> a, b` on a usage (replaces the current subsetting). Not a redefinition: `planSetRedefinition` writes `:>>`. */
export function planSetSubsetting(index: ModelIndex, el: Element, refs: readonly string[]): PlanResult {
  return headerRefs(index, el, ":>", ["subsets"], refs, "subsetting");
}

/** `:>> a, b` on a usage (replaces the current redefinition). */
export function planSetRedefinition(index: ModelIndex, el: Element, refs: readonly string[]): PlanResult {
  return headerRefs(index, el, ":>>", ["redefines"], refs, "redefinition");
}
