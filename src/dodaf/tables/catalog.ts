/** StdV-1 and DIV-2 (D78). No `vscode` import. */
import type { Element } from "../../shared/model/types.js";
import type { ModelReader } from "../../shared/model/reader.js";
import type { Gap, Table } from "../render.js";
import { isRefUsage } from "../library.js";
import { annotated, attributeValue, cmp, descendants, doc, dodafNames, label, sortByName } from "./common.js";

function refs(e: Element): string[] {
  return [...e.typeNames, ...e.specializes, ...e.subsets, ...e.redefines, ...e.references, ...e.ends];
}

const short = (e: Element): string => e.name ?? e.kind;

/** StdV-1: each `@Standard` with identifier, title and the elements that cite it. */
export function buildStdV1(index: ModelReader, root: Element): Table {
  const gaps: Gap[] = [];
  const all = descendants(root);
  const rows = annotated(index, root, "Standard").map((s) => {
    const citing = all.filter((e) => e !== s && refs(e).some((n) => index.resolve(n, e) === s));
    const names = [...new Set(citing.map((c) => (isRefUsage(index, c) && c.owner ? short(c.owner) : short(c))))].sort(cmp);
    if (names.length === 0) gaps.push({ view: "StdV-1", element: label(s), message: "standard is not cited by any element" });
    const id = attributeValue(index, s, "id") ?? attributeValue(index, s, "identifier") ?? s.shortName ?? "";
    if (!id) gaps.push({ view: "StdV-1", element: label(s), message: 'standard has no identifier: add `attribute id = "...";` to it' });
    const title = attributeValue(index, s, "title") ?? (doc(s) || (s.name ?? ""));
    return [s.name ?? "", id, title, names.join(", ")];
  });
  return { columns: ["Standard", "Identifier", "Title", "Cited by"], rows, gaps };
}

/** DIV-2: entity, attribute, type and multiplicity for every `item def` and `attribute def` under `root`. */
export function buildDiv2(index: ModelReader, root: Element): Table {
  const gaps: Gap[] = [];
  const rows: string[][] = [];
  const entities = sortByName(descendants(root).filter((e) => e.isDefinition && (e.kind === "item def" || e.kind === "attribute def") && !dodafNames(index, e).includes("Standard")));
  for (const ent of entities) {
    const attrs = ent.members.filter((m) => m.kind === "attribute" && m.name);
    if (attrs.length === 0) continue;
    for (const a of attrs) {
      if (a.types.length === 0) gaps.push({ view: "DIV-2", element: label(a), message: "attribute has no type" });
      rows.push([ent.name ?? "", a.name ?? "", a.types.join(", "), a.multiplicity || "[1]"]);
    }
  }
  if (rows.length === 0 && entities.length > 0) {
    const names = entities.map((e) => e.name ?? e.kind).join(", ");
    gaps.push({ view: "DIV-2", message: `No logical data model is shown: the data items ${names} have no attributes` });
  }
  return { columns: ["Entity", "Attribute", "Type", "Multiplicity"], rows, gaps };
}
