/** OV-4 and OV-5a as indented trees (D78). No `vscode` import. */
import type { Element } from "../../shared/model/types.js";
import type { ModelReader } from "../../shared/model/reader.js";
import type { Gap, Table } from "../render.js";
import { annotated, descendants, doc, docOrDefinition, dodafNames, isElementLike, label } from "./common.js";

const INDENT = "  ";

/**
 * Walk containment from `tops`. `child` says which members belong in the tree. A usage's definition
 * is expanded once per path, so a definition that contains itself terminates.
 */
function walk(index: ModelReader, tops: Element[], child: (e: Element) => boolean, view: string, gaps: Gap[]): string[][] {
  const rows: string[][] = [];
  const emit = (e: Element, depth: number, path: Set<Element>): void => {
    // A usage typed by a tagged definition is shown as that definition, its own name in parentheses (#228).
    const def = view === "OV-5a" && e.isUsage ? e.typeNames.map((t) => index.resolve(t, e)).find((x) => x?.isDefinition && dodafNames(index, x).length > 0) : undefined;
    const d = doc(e) || (def ? doc(def) : "") || docOrDefinition(index, e);
    if (!d) gaps.push({ view, element: label(e), message: "element has no documentation" });
    const typed = view === "OV-4" && e.isUsage && e.name && e.typeNames.length > 0 ? `${e.name} : ${e.typeNames.join(", ")}` : undefined;
    const name = typed ?? (def && e.name && def.name !== e.name ? `${def.name} (${e.name})` : (def?.name ?? e.name ?? e.kind));
    rows.push([String(depth + 1), INDENT.repeat(depth) + name, d]);
    const next = new Set(path).add(e);
    const kids = [...e.members];
    for (const t of e.typeNames) {
      const def = index.resolve(t, e);
      if (def && !next.has(def)) kids.push(...def.members);
    }
    for (const k of kids) {
      if (!isElementLike(k) || !child(k) || next.has(k)) continue;
      emit(k, depth + 1, next);
    }
  };
  for (const t of tops) emit(t, 0, new Set());
  return rows;
}

function topsOf(index: ModelReader, root: Element, names: string[]): Element[] {
  const all = [...new Set(names.flatMap((n) => annotated(index, root, n)))];
  const set = new Set(all);
  const nested = (e: Element): boolean => {
    for (let o = e.owner; o; o = o.owner) if (set.has(o)) return true;
    return false;
  };
  return all.filter((e) => !nested(e));
}

const typeOf = (index: ModelReader, e: Element): Element[] => e.typeNames.map((t) => index.resolve(t, e)).filter((d): d is Element => !!d);

/** OV-4: `@Organization` elements and what they contain: nested organizations and performers (tagged, or typed by a tagged definition). */
export function buildOv4(index: ModelReader, root: Element): Table {
  const gaps: Gap[] = [];
  // Model order, not alphabetical (#259).
  const order = descendants(root);
  const tops = topsOf(index, root, ["Organization"]).sort((a, b) => order.indexOf(a) - order.indexOf(b));
  const rows = walk(index, tops, (e) => [e, ...typeOf(index, e)].some((x) => dodafNames(index, x).some((n) => n === "Organization" || n === "OperationalPerformer")), "OV-4", gaps);
  return { columns: ["Level", "Organization", "Description"], rows, gaps };
}

/** OV-5a: `@OperationalActivity` trees; nested actions are children. Capabilities belong to CV-1, not here. */
export function buildOv5a(index: ModelReader, root: Element): Table {
  const gaps: Gap[] = [];
  const rows = walk(index, topsOf(index, root, ["OperationalActivity"]), (e) => !dodafNames(index, e).includes("Capability") && (e.kind.includes("action") || dodafNames(index, e).length > 0), "OV-5a", gaps);
  return { columns: ["Level", "Activity", "Description"], rows, gaps };
}
