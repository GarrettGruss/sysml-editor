/** SV-5a traceability matrix (D78). No `vscode` import. */
import type { Element, ModelIndex } from "../../model/index.js";
import type { Gap, Table } from "../render.js";
import { functionHomes } from "../allocation.js";
import { isActionLike } from "../../model/index.js";
import { annotated, cmp, descendants, doc, label } from "./common.js";

export const MARK = "X";

/** Rows are operational activities, columns system functions; a cell is marked per `allocate` or `satisfy`. */
export function buildSv5a(index: ModelIndex, root: Element): Table {
  const acts = annotated(index, root, "OperationalActivity");
  const fns = annotated(index, root, "SystemFunction");
  const marks = new Set<string>();
  for (const e of descendants(root)) {
    if (!["allocation", "allocate", "satisfy", "satisfaction"].includes(e.kind)) continue;
    const ends = e.ends.map((n) => index.resolve(n, e)).filter((r): r is Element => !!r);
    for (const a of ends) for (const b of ends) if (acts.includes(a) && fns.includes(b)) marks.add(`${label(a)}\0${label(b)}`);
  }
  // A container (it owns another tagged element of its kind) is exempt: its children carry the allocation.
  const nested = (a: Element, b: Element): boolean => { for (let o = b.owner; o; o = o.owner) if (o === a) return true; return false; };
  const gaps: Gap[] = [];
  const rows = acts.map((a) => {
    const cells = fns.map((f) => (marks.has(`${label(a)}\0${label(f)}`) ? MARK : ""));
    if (!cells.includes(MARK) && !acts.some((k) => k !== a && nested(a, k))) gaps.push({ view: "SV-5a", element: label(a), message: "operational activity is not allocated to any system function" });
    return [a.name ?? "", ...cells];
  });
  fns.forEach((f, i) => {
    if (!rows.some((r) => r[i + 1] === MARK) && !fns.some((k) => k !== f && nested(f, k))) gaps.push({ view: "SV-5a", element: label(f), message: "system function is not allocated to any operational activity" });
  });
  return { columns: ["Activity \\ Function", ...fns.map((f) => f.name ?? "")], rows, gaps };
}

/** SV-4 companion: the system functions listed per system (owner or `allocate fn to sys`); functions with no system are a gap (#199). */
export function buildSv4Functions(index: ModelIndex, root: Element): Table {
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
  const rows = [...bySystem].sort((a, b) => cmp(a[0], b[0])).map(([sys, names]) => [sys, names.sort(cmp).join(", ")]);
  return { columns: ["System", "Functions"], rows, gaps };
}

/** Requirements and the elements that satisfy them (`satisfy req by x`). */
export function buildRequirementTrace(index: ModelIndex, root: Element): Table {
  const reqs = descendants(root).filter((e) => e.kind === "requirement" || e.kind === "requirement def");
  const by = new Map<Element, string[]>();
  for (const e of descendants(root)) {
    if (e.kind !== "satisfy" && e.kind !== "satisfaction") continue;
    const ends = e.ends.map((n) => index.resolve(n, e));
    const req = ends.find((r): r is Element => r !== undefined && reqs.includes(r));
    if (!req) continue;
    for (const o of ends) if (o && o !== req) by.set(req, [...(by.get(req) ?? []), label(o)]);
  }
  const gaps: Gap[] = [];
  const rows = reqs.sort((a, b) => cmp(label(a), label(b))).map((r) => {
    const sat = [...new Set(by.get(r) ?? [])].sort(cmp);
    if (sat.length === 0) gaps.push({ view: "SV-5a", element: label(r), message: "requirement is not satisfied by any element" });
    return [r.shortName ?? "", r.name ?? "", doc(r), sat.join(", ")];
  });
  return { columns: ["Id", "Requirement", "Text", "Satisfied by"], rows, gaps };
}
