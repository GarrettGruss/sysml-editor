/** Plan checks beyond the tables: intentionally empty views (#583), a missing measurable requirement (#569), a missing Standard (#570) and weak SV-4 flows (#602). Mirrored in `crates/sysml-core/src/tools/dodaf_checks.rs`. No `vscode` import. */
import type { Element } from "../shared/model/types.js";
import type { ModelReader } from "../shared/model/reader.js";
import { VIEW_IDS } from "./mapping.js";
import type { Gap } from "./render.js";
import { annotated, attributeValue, descendants, label, metadataMembers, textOf } from "./tables/common.js";

/** Units that make a number a measurable target when it follows the number (lower case). */
const UNITS = new Set(["ms", "us", "µs", "μs", "s", "sec", "secs", "second", "seconds", "min", "mins", "minute", "minutes", "h", "hr", "hrs", "hour", "hours", "hz", "khz", "mhz", "ghz", "kb", "mb", "gb", "tb", "m", "km", "cm", "mm", "ft", "kg", "lb", "mph", "kph", "db", "percent", "fps", "bps", "kbps", "mbps", "gbps", "n", "w", "kw", "k", "°c"]);

const isDigit = (c: string | undefined): boolean => c !== undefined && c >= "0" && c <= "9";
const isWordChar = (c: string | undefined): boolean => c !== undefined && /[A-Za-z0-9_.]/.test(c);
const isSpace = (c: string | undefined): boolean => c === " " || c === "\t" || c === "\u00a0";
const isUnitChar = (c: string | undefined): boolean => c !== undefined && (/[A-Za-z]/.test(c) || c === "µ" || c === "μ" || c === "°");
const endsWord = (c: string | undefined): boolean => c === undefined || !/[A-Za-z0-9_]/.test(c);

/** Whether `text` holds a number (or TBR / TBD) with a unit (`5 [s]`, `500 ms`, `99%`, `TBD [ms]`, `10 calls/min`) or compared with `<` or `>` (`<= 5`, not the arrow `->`). */
export function hasMeasurable(text: string): boolean {
  for (let i = 0; i < text.length; i++) {
    let j = i;
    if (isDigit(text[i]) && !isWordChar(text[i - 1])) {
      while (isDigit(text[j]) || (text[j] === "." && isDigit(text[j + 1]))) j++;
    } else if ((text.startsWith("TBD", i) || text.startsWith("TBR", i)) && !isWordChar(text[i - 1]) && endsWord(text[i + 3])) j = i + 3;
    else continue;
    let b = i - 1;
    while (b >= 0 && isSpace(text[b])) b--;
    if (text[b] === "=") b--;
    if ((text[b] === "<" || text[b] === ">") && text[b - 1] !== "-") return true;
    while (isSpace(text[j])) j++;
    if (text[j] === "[" || text[j] === "%") return true;
    let k = j;
    while (k < text.length && isUnitChar(text[k])) k++;
    if (k > j && endsWord(text[k]) && UNITS.has(text.slice(j, k).toLowerCase())) return true;
    if (text[k] === "/") {
      let e = k + 1;
      while (e < text.length && isUnitChar(text[e])) e++;
      if (e > k + 1 && endsWord(text[e]) && UNITS.has(text.slice(k + 1, e).toLowerCase())) return true;
    }
    i = j;
  }
  return false;
}

/** #569: requirements exist under `root` but none states a measurable target. */
export function measurableGap(index: ModelReader, root: Element): Gap | undefined {
  const reqs = descendants(root).filter((e) => e.kind === "requirement" || e.kind === "requirement def");
  if (reqs.length === 0 || reqs.some((r) => hasMeasurable(textOf(index, r)))) return undefined;
  return { view: "SV-5a", message: "No requirement states a measurable target (a number with a unit, such as `5 [s]` or `within 5 seconds`, or a comparison such as `< 5`): state a target value, using TBR for an estimate or TBD when unknown, for the timing or performance the architecture must meet" };
}

/** #570: no `@Standard` under `root`, so StdV-1 is empty. */
export function standardGap(index: ModelReader, root: Element): Gap | undefined {
  if (annotated(index, root, "Standard").length > 0) return undefined;
  return { view: "StdV-1", message: "No @Standard is modelled, so StdV-1 is empty: tag the standards the architecture follows with @Standard, or mark the view intentionally empty with a comment: comment /* StdV-1 is intentionally left empty: <reason> */" };
}

const EMPTY_PHRASE = "intentionally left empty";
const isIdChar = (c: string | undefined): boolean => c !== undefined && /[A-Za-z0-9_-]/.test(c);

/** #583: views the author marked intentionally empty with a standard SysML `comment` anywhere under `root`, whose text says a view id is "intentionally left empty" and why: view id (several may be named; case is ignored) to the comment's reason (the text after the phrase, or the whole text); only view ids before the phrase count. The first comment for a view wins. `comments` holds the comment element that gave each reason. */
export function declaredEmpty(_index: ModelReader, root: Element): { reasons: Map<string, string>; comments: Map<string, Element> } {
  const reasons = new Map<string, string>();
  const comments = new Map<string, Element>();
  for (const el of descendants(root)) {
    if (el.kind !== "comment") continue;
    const text = (el.documentation ?? "").trim();
    const lower = text.toLowerCase();
    const at = lower.indexOf(EMPTY_PHRASE);
    if (at < 0) continue;
    const reason = text.slice(at + EMPTY_PHRASE.length).replace(/^[\s:;,.\-]+/, "").trim() || text;
    for (const id of VIEW_IDS) {
      const l = id.toLowerCase();
      for (let i = lower.indexOf(l); i >= 0 && i < at; i = lower.indexOf(l, i + 1)) {
        if (!isIdChar(lower[i - 1]) && !isIdChar(lower[i + l.length])) { if (!reasons.has(id)) { reasons.set(id, reason); comments.set(id, el); } break; }
      }
    }
  }
  return { reasons, comments };
}

/** The item type named by `flow of X from ... to ...` (or `flow name of X ...`), or undefined. */
export function flowItem(text: string): string | undefined {
  const t = text.replace(/\/\*[^]*?\*\//g, " ").split(/\s+/).filter(Boolean);
  const from = t.indexOf("from");
  const of = t.indexOf("of");
  return of >= 0 && (from < 0 || of < from) && t[of + 1] !== undefined && t[of + 1] !== "from" ? t[of + 1]!.replace(/[;,]+$/, "") : undefined;
}

/** #602: SV-4 flows between two system functions that only connect them: no item, or an item that is not the type of the output or input it joins. One message listing them, or undefined. */
export function weakFlowGap(index: ModelReader, root: Element): Gap | undefined {
  const fns = annotated(index, root, "SystemFunction").filter((f) => f.kind.startsWith("action"));
  if (fns.length < 2) return undefined;
  const fnOf = (n: string, from: Element): Element | undefined => {
    const f = index.resolve(n.split(".")[0]!, from);
    return f && fns.includes(f) ? f : undefined;
  };
  const types = (e: Element): Element[] => e.typeNames.map((t) => index.resolve(t, e)).filter((t): t is Element => t !== undefined);
  const kin = (e: Element): Element[] => [e, ...e.specializes.map((s) => index.resolve(s, e)).filter((s): s is Element => s !== undefined)];
  const weak: string[] = [];
  for (const m of descendants(root)) {
    if (m.kind !== "flow" || m.ends.length < 2) continue;
    const [a, b] = [fnOf(m.ends[0]!, m), fnOf(m.ends[1]!, m)];
    if (!a || !b || a === b) continue;
    const name = `${a.name} to ${b.name}`;
    const item = flowItem(textOf(index, m));
    if (!item) { weak.push(`${name} carries no item`); continue; }
    const it = index.resolve(item, m);
    if (!it) continue;
    for (const end of [m.ends[0]!, m.ends[1]!]) {
      if (!end.includes(".")) continue;
      const f = index.resolve(end, m);
      const ft = f ? types(f) : [];
      if (ft.length > 0 && !ft.some((t) => kin(t).includes(it) || kin(it).includes(t))) { weak.push(`${name} carries ${item} but ${end} is typed ${ft.map((t) => t.name ?? label(t)).join(", ")}`); break; }
    }
  }
  if (weak.length === 0) return undefined;
  return { view: "SV-4", message: `SV-4 function chain is weak: ${weak.slice(0, 12).join("; ")}${weak.length > 12 ? "; ..." : ""}. Give each flow between functions the item that one function outputs and the next takes in (matching types)` };
}
