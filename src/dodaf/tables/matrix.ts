/** SV-5a traceability matrix (D78). No `vscode` import. */
import type { Element } from "../../shared/model/types.js";
import type { ModelReader } from "../../shared/model/reader.js";
import type { Gap, Table } from "../render.js";
import { functionHomes } from "../allocation.js";
import { isActionLike } from "../../shared/model/behavior.js";
import { annotated, attributeValue, cmp, descendants, doc, dodafNames, label } from "./common.js";

export const MARK = "X";

const nested = (a: Element, b: Element): boolean => { for (let o = b.owner; o; o = o.owner) if (o === a) return true; return false; };

/** The usages typed by `el` when it is a definition, or the definitions `el` is typed by. */
function peers(index: ModelReader, root: Element, el: Element): Element[] {
  if (el.isUsage) return el.typeNames.map((t) => index.resolve(t, el)).filter((d): d is Element => d !== undefined && d.isDefinition);
  return descendants(root).filter((u) => u.isUsage && u.typeNames.some((t) => index.resolve(t, u) === el));
}

/** Rows are operational activities, columns system functions; a cell is marked per `allocate` or `satisfy`. */
export function buildSv5a(index: ModelReader, root: Element): Table {
  const tagAct = annotated(index, root, "OperationalActivity");
  const allFns = annotated(index, root, "SystemFunction");
  // A container (it owns another tagged element of its kind) is left out: its children are listed and carry the allocation.
  const holdsOther = (list: Element[]) => (e: Element): boolean => list.some((k) => k !== e && nested(e, k));
  // A usage typed by a tagged definition stands for that definition, which allocations name (#228). A definition with several
  // listed usages keeps one row per usage, so each usage's allocation is checked. A usage whose definition is a container is left out.
  const tagged = (e: Element): Element | undefined => (e.isUsage ? e.typeNames.map((t) => index.resolve(t, e)).find((d) => d?.isDefinition && dodafNames(index, d).length > 0) : undefined);
  const byDef = (list: Element[]): Element[] => {
    const held = holdsOther(list);
    const items = list.filter((e) => !held(e) && !(tagged(e) && held(tagged(e)!)));
    const count = new Map<Element, number>();
    for (const e of items) { const d = tagged(e); if (d) count.set(d, (count.get(d) ?? 0) + 1); }
    return [...new Set(items.map((e) => { const d = tagged(e); return d && count.get(d) === 1 ? d : e; }))].sort((x, y) => cmp(show(x), show(y)));
  };
  const show = (e: Element): string => { const d = tagged(e); return d ? `${d.name} (${e.name})` : (e.name ?? ""); };
  const allocEnds = descendants(root).filter((e) => ["allocation", "allocate"].includes(e.kind)).map((e) => ({ e, ends: e.ends.map((n) => index.resolve(n, e)).filter((r): r is Element => !!r) }));
  // An allocation to an untagged step (child action) of a tagged activity counts as an allocation to that step: the step is listed, the container is left out (#264).
  const inTagged = (e: Element): boolean => tagAct.some((t) => t !== e && nested(t, e));
  const steps = [...new Set(allocEnds.flatMap((a) => a.ends).filter((x) => x.kind.includes("action") && !tagAct.includes(x) && dodafNames(index, x).length === 0 && inTagged(x)))];
  const allActs = [...tagAct, ...steps];
  const acts = byDef(allActs);
  const fns = byDef(allFns);
  const marks = new Set<string>();
  for (const e of descendants(root)) {
    if (!["allocation", "allocate", "satisfy", "satisfaction"].includes(e.kind)) continue;
    const ends = e.ends.map((n) => index.resolve(n, e)).filter((r): r is Element => !!r);
    // An allocation to a definition counts for the usages typed by it, and the reverse.
    const same = (x: Element): Element[] => [x, ...peers(index, root, x)];
    for (const a of ends.flatMap(same)) for (const b of ends.flatMap(same)) if (acts.includes(a) && fns.includes(b)) marks.add(`${label(a)}\0${label(b)}`);
  }
  const gaps: Gap[] = [];
  const reported = new Set<Element>();
  for (const a of allocEnds) {
    if (!a.ends.some((x) => fns.some((f) => f === x || peers(index, root, x).includes(f) || peers(index, root, f).includes(x)))) continue;
    for (const x of a.ends) {
      if (x.kind.includes("action") && dodafNames(index, x).length === 0 && !inTagged(x) && !tagged(x) && !reported.has(x)) {
        reported.add(x);
        gaps.push({ view: "SV-5a", element: label(x), message: "allocation target is not tagged #OperationalActivity and is not inside a tagged activity: tag it (or the activity that contains it) #OperationalActivity" });
      }
    }
  }
  const rows = acts.map((a) => {
    const cells = fns.map((f) => (marks.has(`${label(a)}\0${label(f)}`) ? MARK : ""));
    if (!cells.includes(MARK)) gaps.push({ view: "SV-5a", element: label(a), message: "operational activity is not allocated to any system function" });
    return [show(a), ...cells];
  });
  fns.forEach((f, i) => {
    if (!rows.some((r) => r[i + 1] === MARK)) gaps.push({ view: "SV-5a", element: label(f), message: "system function is not allocated to any operational activity" });
  });
  return { columns: ["Activity / Function", ...fns.map(show)], rows, gaps };
}

/** SV-4 companion: the system functions listed per system (owner or `allocate fn to sys`); functions with no system are a gap (#199). */
export function buildSv4Functions(index: ModelReader, root: Element): Table {
  const fns = annotated(index, root, "SystemFunction").filter(isActionLike);
  const homes = functionHomes(index, root, fns);
  const bySystem = new Map<string, string[]>();
  for (const f of fns) {
    const h = homes.get(f);
    if (!h) continue;
    const k = label(h);
    bySystem.set(k, [...(bySystem.get(k) ?? []), f.name ?? ""]);
  }
  const gaps: Gap[] = [];
  const loose = fns.filter((f) => !homes.has(f));
  if (loose.length > 0 && fns.length > 0) gaps.push({ view: "SV-4", message: `${loose.length === 1 ? "a system function is" : "system functions are"} not performed by any system (${loose.slice(0, 12).map((f) => f.name).join(", ")}${loose.length > 12 ? ", ..." : ""}): add \`allocate <function> to <system>;\` so each is drawn inside its system` });
  const short = new Map<string, number>();
  for (const k of bySystem.keys()) { const n = k.split("::").pop()!; short.set(n, (short.get(n) ?? 0) + 1); }
  const rows = [...bySystem].sort((a, b) => cmp(a[0], b[0])).map(([sys, names]) => [short.get(sys.split("::").pop()!)! > 1 ? sys : sys.split("::").pop()!, names.sort(cmp).join(", ")]);
  return { columns: ["System", "Functions"], rows, gaps };
}

/** The value of the requirement's own `attribute id` member (not one of a nested requirement). */
function ownId(index: ModelReader, r: Element): string {
  const m = r.members.find((x) => x.kind === "attribute" && x.name === "id");
  return m ? (attributeValue(index, m, "id") ?? "") : "";
}

/** Requirements and the elements that satisfy them (`satisfy req by x`). */
export function buildRequirementTrace(index: ModelReader, root: Element): Table {
  const reqs = descendants(root).filter((e) => e.kind === "requirement" || e.kind === "requirement def");
  const by = new Map<Element, string[]>();
  for (const e of descendants(root)) {
    if (e.kind !== "satisfy" && e.kind !== "satisfaction") continue;
    const ends = e.ends.map((n) => index.resolve(n, e));
    const req = ends.find((r): r is Element => r !== undefined && reqs.includes(r));
    if (!req) continue;
    for (const o of ends) if (o && o !== req) by.set(req, [...(by.get(req) ?? []), o.name ?? label(o)]);
  }
  const gaps: Gap[] = [];
  const rows = reqs.sort((a, b) => cmp(label(a), label(b))).map((r) => {
    const sat = [...new Set(by.get(r) ?? [])].sort(cmp);
    if (sat.length === 0) gaps.push({ view: "SV-5a", element: label(r), message: "requirement is not satisfied by any element" });
    return [r.shortName ?? ownId(index, r), r.name ?? "", doc(r), sat.join(", ")];
  });
  return { columns: ["Id", "Requirement", "Text", "Satisfied by"], rows, gaps };
}
