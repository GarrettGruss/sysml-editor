/** AV-1, AV-2 and CV-1 (D78). No `vscode` import. */
import type { Element } from "../../shared/model/types.js";
import type { ModelReader } from "../../shared/model/reader.js";
import type { Gap, Table } from "../render.js";
import { isRefUsage } from "../library.js";
import { supertypesOf } from "../../shared/model/inherited.js";
import { annotated, attributeValue, cmp, descendants, dodafKind, doc, docOrDefinition, dodafNames, isElementLike, label, metadataMember } from "./common.js";

/** AV-1: field/value rows from the root's `@ArchitectureDescription` and documentation. */
/** Reader terms for untagged elements; the SysML keyword is not shown to architecture readers (#336). */
const READER_KINDS: Record<string, string> = {
  "item def": "Data item", "item": "Data item", "part def": "Part", "part": "Part", "action def": "Action", "action": "Action",
  "attribute def": "Attribute", "attribute": "Attribute", "port def": "Port", "port": "Port", "requirement def": "Requirement", "requirement": "Requirement", "flow": "Flow",
};
function readerKind(kind: string): string { return READER_KINDS[kind] ?? kind; }

export function buildAv1(index: ModelReader, root: Element): Table {
  const gaps: Gap[] = [];
  const el = root.qualifiedName ?? root.name;
  const md = metadataMember(index, root, "ArchitectureDescription");
  const val = (attr: string): string => (md ? (attributeValue(index, md, attr) ?? "") : "");
  const fields: [string, string, boolean][] = [
    ["Architecture", root.name ?? "", false],
    ["Description", doc(root), false],
    ["Purpose", val("purpose"), true],
    ["Scope", val("scope"), true],
    ["Viewpoint", val("viewpointName"), false],
    ["Date created", val("dateCreated"), false],
    ["Date modified", val("dateModified"), false],
  ];
  if (!md) gaps.push({ view: "AV-1", element: el, message: "root has no @ArchitectureDescription" });
  else for (const [name, value, required] of fields) if (required && !value) gaps.push({ view: "AV-1", element: el, message: `@ArchitectureDescription has no ${name.toLowerCase()}` });
  return { columns: ["Field", "Value"], rows: fields.filter(([n, v]) => v || (n !== "Viewpoint" && n !== "Date created")).map(([n, v]) => [n, v]), gaps };
}

const AV2_COLLATOR = new Intl.Collator("en", { sensitivity: "base" });

/** AV-2: every DoDAF-annotated element under `root`, sorted by qualified name. */
/** A data item's own attributes, one `name : Type` per line (#578); empty for other elements. */
function attributesOf(e: Element): string {
  if (e.kind !== "item def" && e.kind !== "item") return "";
  return e.members.filter((m) => m.kind === "attribute" && m.name !== undefined).map((m) => (m.types.length > 0 ? `${m.name} : ${m.types.join(", ")}` : m.name!)).join("\n");
}

export function buildAv2(index: ModelReader, root: Element): Table {
  const all = descendants(root);
  const listedDefs = new Set(all.filter((e) => e.isDefinition && e.name !== undefined).map((e) => e));
  const typedByListed = (e: Element) => e.typeNames.some((t) => { const r = index.resolve(t, e); return r !== undefined && listedDefs.has(r); });
  // An untagged part def that only owns connects, flows, messages and parts of listed defs is scaffolding (#228), and untagged flows owned by a part or part def (system-level flows) are listed like the tagged operational ones (#584); flows between actions are not.
  const wireKinds = ["connect", "connection", "flow", "message", "interface"];
  const wiring = (e: Element): boolean => e.kind === "part def" && dodafNames(index, e).length === 0 && e.members.some((m) => wireKinds.includes(m.kind)) &&
    e.members.every((m) => wireKinds.includes(m.kind) || m.kind === "doc" || m.kind === "ref item" || (m.kind === "item" && isRefUsage(index, m)) || (m.isUsage && m.kind === "part" && m.typeNames.some((t) => { const r = index.resolve(t, m); return r !== undefined && r.isDefinition; }))) &&
    !all.some((u) => u.isUsage && dodafNames(index, u).length > 0 && u.typeNames.some((t) => index.resolve(t, u) === e));
  const systemFlow = (e: Element): boolean => e.kind === "flow" && e.name !== undefined && e.owner !== undefined && (e.owner.kind === "part def" || e.owner.kind === "part");
  const scaffold = new Set(all.filter(wiring));
  const els = all.filter((e) => isElementLike(e) && !scaffold.has(e) && (dodafNames(index, e).length > 0 || (e.name !== undefined && (
    e.kind === "requirement def" || e.kind === "item def" || e.kind === "part def" ||
    (e.kind === "requirement" && !typedByListed(e)) || systemFlow(e)))));
  // Short names like the other views; qualified only where two listed elements share a name (#259).
  const count = new Map<string, number>();
  for (const e of els) count.set(e.name ?? "", (count.get(e.name ?? "") ?? 0) + 1);
  const shown = (e: Element): string => (e.name !== undefined && count.get(e.name) === 1 ? e.name : label(e));
  // One order for every kind: by the name shown, then qualified name (#264).
  els.sort((a, b) => AV2_COLLATOR.compare(shown(a), shown(b)) || cmp(shown(a), shown(b)) || cmp(label(a), label(b)));
  const gaps: Gap[] = [];
  const rows = els.map((e) => {
    const d = docOrDefinition(index, e);
    if (!d && dodafNames(index, e).length > 0) gaps.push({ view: "AV-2", element: label(e), message: "annotated element has no documentation" });
    return [shown(e), dodafKind(index, e) || readerKind(e.kind), d, attributesOf(e)];
  });
  return { columns: ["Name", "Kind", "Definition", "Attributes"], rows, gaps };
}

/** CV-1: each `@Capability` with its documentation and `@Vision` text. */
export function buildCv1(index: ModelReader, root: Element): Table {
  const gaps: Gap[] = [];
  const caps = annotated(index, root, "Capability");
  // Parents before children (#239): each capability follows the capability it specialises.
  const parentOf = (c: Element): Element | undefined => supertypesOf(index, c).find((r) => caps.includes(r));
  const ordered: Element[] = [];
  const place = (c: Element, seen: Set<Element>): void => {
    if (ordered.includes(c) || seen.has(c)) return;
    seen.add(c);
    const p = parentOf(c);
    if (p) place(p, seen);
    ordered.push(c);
  };
  for (const c of caps) place(c, new Set());
  const rows = ordered.map((c) => {
    const d = docOrDefinition(index, c);
    const vm = metadataMember(index, c, "Vision");
    const vision = vm ? (attributeValue(index, vm, "text") ?? "") : "";
    if (!d) gaps.push({ view: "CV-1", element: label(c), message: "capability has no documentation" });
    if (!vision) gaps.push({ view: "CV-1", element: label(c), message: "capability has no @Vision text" });
    return [c.name ?? "", d, vision];
  });
  return { columns: ["Capability", "Description", "Vision"], rows, gaps };
}
