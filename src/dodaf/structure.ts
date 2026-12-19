/** The SV-1 structure diagram: a general view of the #System definitions with composition, reference, specialisation and typing (#187). No `vscode` import. */
import { rootProblem } from "../diagram/create.js";
import { isLibraryUri } from "../shared/model/library-uri.js";
import { type Element } from "../shared/model/types.js";
import { type ModelReader } from "../shared/model/reader.js";
import type { DiagramBuild } from "./diagram-builds.js";
import { selectByMetadata } from "./library.js";

/** Elements per diagram, the root package included (the `sysml.diagram.maxElements` default is 20). */
export const STRUCTURE_LIMIT = 19;

export interface StructureDiagram {
  /** `<Model>-SV-1-Structure.sysmld`, or `<Model>-SV-1-Structure-<System>.sysmld` for one top-level system. */
  fileName: string;
  build: DiagramBuild;
}

const isDef = (e: Element) => e.isDefinition && e.qualifiedName !== undefined && !isLibraryUri(e.uri);
const inside = (root: Element) => (e: Element) => e.qualifiedName !== undefined && e.qualifiedName.startsWith(`${root.qualifiedName}::`);

/** `sys`, then what it specialises, then the definitions its owned parts and references are typed by, then those systems' own content (breadth first, up to `limit`). */
function closure(index: ModelReader, sys: Element, systems: Set<Element>, limit: number, under: (e: Element) => boolean, truncated?: Element[]): Element[] {
  const out: Element[] = [];
  const queue = [sys];
  while (queue.length && out.length < limit) {
    const el = queue.shift()!;
    if (out.includes(el)) continue;
    out.push(el);
    for (const s of el.specializes) {
      const t = index.resolve(s, el);
      if (t && isDef(t) && under(t)) queue.push(t);
    }
    for (const m of el.members) {
      if (!m.isUsage || !/(^|\s)(part|item)$/.test(m.kind)) continue;
      for (const ty of m.typeNames) {
        const t = index.resolve(ty, m);
        if (t && isDef(t) && under(t) && (systems.has(t) || t.kind === "part def")) queue.push(t);
      }
    }
  }
  if (queue.some((q) => !out.includes(q))) truncated?.push(sys);
  return out;
}

function allDefs(e: Element): Element[] {
  return [e, ...e.members.flatMap(allDefs)];
}

const owners = (e: Element): Element[] => {
  const out: Element[] = [];
  for (let o = e.owner; o; o = o.owner) out.push(o);
  return out;
};

/** The nearest package owning every element, or `fallback`. */
function commonPackage(els: Element[], fallback: Element): Element {
  const chain = owners(els[0]!).filter((o) => o.qualifiedName !== undefined);
  for (const o of chain) {
    if (o.kind === "package" && els.every((e) => owners(e).includes(o))) return o;
  }
  return fallback;
}

/** The structure diagrams of the #System definitions under `root`: one, or one per top-level system when the whole set exceeds the lint limit. Empty when the model has no tagged system definition. */
export function structureDiagrams(index: ModelReader, root: Element, baseName: string, notes: string[] = []): StructureDiagram[] {
  const under = inside(root);
  const tagged = selectByMetadata(index, "System").filter(under);
  // A tagged usage stands for the definition that types it.
  const defs = new Set<Element>();
  for (const t of tagged) {
    if (isDef(t)) defs.add(t);
    else for (const ty of t.typeNames) { const d = index.resolve(ty, t); if (d && isDef(d) && under(d)) defs.add(d); }
  }
  if (defs.size === 0) return [];
  // An untagged composite that owns parts typed by tagged systems is drawn too, so the composition edges show (#199).
  const seeds = new Set<Element>(defs);
  for (const el of [...index.uris()].flatMap((u) => index.getDocument(u)?.model.roots ?? []).flatMap(allDefs)) {
    if (defs.has(el) || el.kind !== "part def" || !isDef(el) || !under(el)) continue;
    if (el.members.some((m) => m.isUsage && /(^|\s)part$/.test(m.kind) && m.typeNames.some((ty) => { const t = index.resolve(ty, m); return t !== undefined && defs.has(t); }))) seeds.add(el);
  }
  // Systems that are parts of an untyped container usage get no composition edges (#221).
  const typedSystem = (m: Element) => m.isUsage && /(^|\s)part$/.test(m.kind) && m.typeNames.some((ty) => { const t = index.resolve(ty, m); return t !== undefined && defs.has(t); });
  for (const el of [...index.uris()].flatMap((u) => index.getDocument(u)?.model.roots ?? []).flatMap(allDefs)) {
    if (!el.isUsage || !under(el) || !/(^|\s)part$/.test(el.kind) || el.typeNames.length > 0 || !el.members.some(typedSystem)) continue;
    notes.push(`SV-1 structure shows no composition for '${el.name ?? "container"}': its systems are parts of an untyped usage; add a system-of-systems \`part def\` that owns them (e.g. \`part def ${el.name ? el.name[0]!.toUpperCase() + el.name.slice(1) : "SystemOfSystems"} { part a : A; }\`) and type '${el.name ?? "the container"}' by it`);
  }
  const make = (els: Element[], fileName: string): StructureDiagram | undefined => {
    const pkg = commonPackage(els, root);
    const build: DiagramBuild = { root: pkg, kind: "general", extra: [], only: [], deep: els.filter((e) => e !== pkg), dropRefItems: true };
    return rootProblem("general", pkg) === undefined ? { fileName, build } : undefined;
  };
  const whole: Element[] = [];
  for (const d of seeds) for (const e of closure(index, d, defs, STRUCTURE_LIMIT, under)) if (!whole.includes(e)) whole.push(e);
  const base = `${baseName}-SV-1-Structure`;
  if (whole.length <= STRUCTURE_LIMIT) {
    const d = make(whole, `${base}.sysmld`);
    return d ? [d] : [];
  }
  // Top-level systems are those no other tagged system owns a part of.
  const used = new Set<Element>();
  for (const d of seeds) for (const m of d.members) for (const ty of m.isUsage ? m.typeNames : []) { const t = index.resolve(ty, m); if (t && t !== d && seeds.has(t)) used.add(t); }
  const top = [...seeds].filter((d) => !used.has(d));
  const names = new Set<string>();
  const cut: Element[] = [];
  const out: StructureDiagram[] = [];
  for (const d of top.length ? top : [...seeds]) {
    const raw = (d.name ?? "system").replace(/[^\w.-]+/g, "_") || "system";
    let stem = raw;
    for (let n = 2; names.has(stem); n++) stem = `${raw}-${n}`;
    names.add(stem);
    const x = make(closure(index, d, defs, STRUCTURE_LIMIT, under, cut), `${base}-${stem}.sysmld`);
    if (x) out.push(x);
    else notes.push(`SV-1 structure diagram for '${d.name ?? "system"}' not created: it cannot head a general view`);
  }
  if (cut.length) notes.push(`SV-1 structure diagram shows at most ${STRUCTURE_LIMIT} elements; more were left out for ${cut.map((c) => `'${c.name}'`).join(", ")}: hide or split by hand`);
  return out;
}

/** True when one shown element specialises another, or owns a part or item typed by another (#341). Read from the model, since derived lines are not stored in the diagram. */
export function structureHasRelations(index: ModelReader, shown: Element[]): boolean {
  const set = new Set(shown);
  return shown.some((el) =>
    el.specializes.some((s) => { const t = index.resolve(s, el); return t !== undefined && t !== el && set.has(t); }) ||
    el.members.some((m) => m.isUsage && /(^|\s)(part|item)$/.test(m.kind) && m.typeNames.some((ty) => { const t = index.resolve(ty, m); return t !== undefined && t !== el && set.has(t); })));
}
