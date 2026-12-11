/** Plan checks beyond the tables: intentionally empty views (#583), a missing measurable requirement (#569), a missing Standard (#570) and weak SV-4 flows (#602). Mirrored in `crates/sysml-core/src/tools/dodaf_checks.rs`. No `vscode` import. */
import type { Element, ModelIndex } from "../model/index.js";
import type { Gap } from "./render.js";
import { annotated, attributeValue, descendants, label, metadataMembers, textOf } from "./tables/common.js";

/** Units that make a number a measurable target when it follows the number (lower case). */
const UNITS = new Set(["ms", "s", "sec", "secs", "second", "seconds", "min", "mins", "minute", "minutes", "h", "hr", "hrs", "hour", "hours", "hz", "khz", "mhz", "ghz", "kb", "mb", "gb", "tb", "m", "km", "cm", "mm", "kg", "mph", "kph", "db", "percent", "fps", "bps", "kbps", "mbps", "gbps"]);

const isDigit = (c: string | undefined): boolean => c !== undefined && c >= "0" && c <= "9";
const isWordChar = (c: string | undefined): boolean => c !== undefined && /[A-Za-z0-9_.]/.test(c);

/** Whether `text` holds a number with a unit (`5 [s]`, `500 ms`, `99%`) or a number compared with `<` or `>`. */
export function hasMeasurable(text: string): boolean {
  for (let i = 0; i < text.length; i++) {
    if (!isDigit(text[i]) || isWordChar(text[i - 1])) continue;
    let j = i;
    while (isDigit(text[j]) || (text[j] === "." && isDigit(text[j + 1]))) j++;
    let b = i - 1;
    while (b >= 0 && text[b] === " ") b--;
    if (text[b] === "<" || text[b] === ">") return true;
    while (text[j] === " ") j++;
    if (text[j] === "[" || text[j] === "%") return true;
    let k = j;
    while (k < text.length && /[A-Za-z]/.test(text[k]!)) k++;
    if (k > j && !/[A-Za-z0-9_]/.test(text[k] ?? " ") && UNITS.has(text.slice(j, k).toLowerCase())) return true;
    i = j;
  }
  return false;
}

/** #569: requirements exist under `root` but none states a measurable target. */
export function measurableGap(index: ModelIndex, root: Element): Gap | undefined {
  const reqs = descendants(root).filter((e) => e.kind === "requirement" || e.kind === "requirement def");
  if (reqs.length === 0 || reqs.some((r) => hasMeasurable(textOf(index, r)))) return undefined;
  return { view: "SV-5a", message: "No requirement states a measurable target (a number with a unit, such as `5 [s]` or `within 5 seconds`, or a comparison such as `< 5`): add the timing or performance requirement the architecture must meet" };
}

/** #570: no `@Standard` under `root`, so StdV-1 is empty. */
export function standardGap(index: ModelIndex, root: Element): Gap | undefined {
  if (annotated(index, root, "Standard").length > 0) return undefined;
  return { view: "StdV-1", message: "No @Standard is modelled, so StdV-1 is empty: tag the standards the architecture follows with @Standard, or mark the view intentionally empty with @IntentionallyEmpty { viewId = \"StdV-1\"; reason = \"...\"; }" };
}

/** #583: views the author marked intentionally empty with `@IntentionallyEmpty { viewId = "OV-4"; reason = "..."; }` anywhere under `root`: view id (several may be listed, separated by commas or spaces) to reason. The first reason given for a view wins. */
export function declaredEmpty(index: ModelIndex, root: Element): Map<string, string> {
  const out = new Map<string, string>();
  for (const el of descendants(root)) {
    for (const m of metadataMembers(index, el, "IntentionallyEmpty")) {
      const view = attributeValue(index, m, "viewId");
      const reason = attributeValue(index, m, "reason")?.trim();
      if (!view || !reason) continue;
      for (const v of view.split(/[,\s]+/)) if (v && !out.has(v)) out.set(v, reason);
    }
  }
  return out;
}

/** The item type named by `flow of X from ... to ...` (or `flow name of X ...`), or undefined. */
export function flowItem(text: string): string | undefined {
  const t = text.replace(/\/\*[^]*?\*\//g, " ").split(/\s+/).filter(Boolean);
  const from = t.indexOf("from");
  const of = t.indexOf("of");
  return of >= 0 && (from < 0 || of < from) && t[of + 1] !== undefined && t[of + 1] !== "from" ? t[of + 1]!.replace(/[;,]+$/, "") : undefined;
}

/** #602: SV-4 flows between two system functions that only connect them: no item, or an item that is not the type of the output or input it joins. One message listing them, or undefined. */
export function weakFlowGap(index: ModelIndex, root: Element): Gap | undefined {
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
