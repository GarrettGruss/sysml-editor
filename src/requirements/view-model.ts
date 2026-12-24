/** Builds the view models of the requirements editor from the model. No `vscode`, no DOM. */
import type { Element } from "../shared/model/types.js";
import type { ModelReader } from "../shared/model/reader.js";
import { isLibraryUri } from "../shared/model/library-uri.js";
import { buildDocumentModel, isAppendix, type RequirementItem, type Section, type SectionBlock } from "./document-model.js";
import { shownStatus, type ArtifactInfo } from "./planning.js";
import type { ArtifactVM, BlockVM, DocumentVM, PlanningVM, ItemVM, RelationVM, RequirementPartVM, RequirementRowVM, RequirementsScope, RequirementsState, SectionVM } from "./protocol.js";
import { hasSubject } from "../model-service/kinds.js";
import { isRequirement } from "../shared/requirement-kind.js";
import { buildMatrix, traceLine, type MatrixRow } from "./matrix.js";
import { buildConfigurations, hasConfigurations } from "./configurations.js";
import { buildRelations, listRequirements, type RequirementInfo, type Relations } from "./queries.js";

export const statementKey = (e: Element): string => `${e.uri}#${e.range.start.offset}`;
/**
 * The key of a paragraph (`doc` or `comment`): file, owner's qualified name (or, for an unnamed owner, its offset),
 * kind, and the index among the owner's doc/comment members. It does not change when text is inserted above it.
 */
export function paragraphKey(el: Element): string {
  const o = el.owner;
  const idx = o ? o.members.filter((m) => m.kind === "doc" || m.kind === "comment").indexOf(el) : 0;
  const owner = o ? (o.qualifiedName ?? `@${o.range.start.offset}`) : "";
  return `${el.uri}|${owner}|${el.kind}|${idx}`;
}

const isPkg = (e: Element) => e.kind === "package" || e.kind === "library package";
const label = (e: Element | undefined, fallback: string) => (e ? [e.shortName, e.name].filter(Boolean).join(" ") || fallback : fallback);

export type Editable = (uri: string) => boolean;

function rowOf(i: RequirementInfo, editable: Editable): RequirementRowVM {
  const rel = (list: { statement?: Element; connection?: Element; label: string; derivedQn?: string; removeBlocked?: string }[]): RelationVM[] =>
    list.map((r) => ({ key: statementKey((r.statement ?? r.connection)!), label: r.label, ...(r.connection ? { connectionKey: statementKey(r.connection) } : {}), ...(r.derivedQn ? { derivedQn: r.derivedQn } : {}), ...(r.removeBlocked ? { removeBlocked: r.removeBlocked } : {}) }));
  return {
    qn: i.qualifiedName,
    kind: i.kind,
    id: i.shortName ?? "",
    name: i.name ?? "",
    text: i.text,
    owner: i.owner ?? "",
    satisfy: i.satisfiedBy.length,
    verify: i.verifiedBy.length,
    satisfiedBy: rel(i.satisfiedBy.map((s) => ({ statement: s.statement, label: label(s.byElement, s.by) }))),
    notSatisfiedBy: rel(i.notSatisfiedBy.map((s) => ({ statement: s.statement, label: label(s.byElement, s.by) }))),
    verifiedBy: rel(i.verifiedBy.map((v) => ({ statement: v.statement, label: v.verifier.qualifiedName ?? v.verifier.name ?? "verification" }))),
    derivedFrom: rel(i.derivedFrom.map((d) => ({ connection: d.connection, label: label(d.other, d.otherRef), derivedQn: i.qualifiedName, ...(d.removeBlocked ? { removeBlocked: d.removeBlocked } : {}) }))),
    derives: rel(i.derives.map((d) => ({ connection: d.connection, label: label(d.other, d.otherRef), ...(d.other?.qualifiedName ? { derivedQn: d.other.qualifiedName } : {}), ...(d.removeBlocked ? { removeBlocked: d.removeBlocked } : {}) }))),
    editable: editable(i.uri),
  };
}

const planningVM = (x: { status?: string; planned: { rationale: string[]; issue: string[] } }): { planning?: PlanningVM } => {
  const { rationale, issue } = x.planned;
  return x.status === undefined && !rationale.length && !issue.length ? {} : { planning: { ...(x.status !== undefined ? { status: x.status } : {}), ...(rationale.length ? { rationale } : {}), ...(issue.length ? { issue } : {}) } };
};

function artifactVM(a: ArtifactInfo): ArtifactVM {
  const status = shownStatus(a.status, undefined, true);
  return { qn: a.qualifiedName, name: a.name, role: a.role, ...(status !== undefined ? { status } : {}), path: a.path };
}

function itemVM(index: ModelReader, b: RequirementItem, editable: Editable, ownerQn: string, siblings: RequirementItem[]): ItemVM {
  const i = b.info;
  const at = siblings.indexOf(b);
  return {
    kind: "item",
    qn: i.qualifiedName,
    defKind: i.kind,
    id: i.shortName ?? "",
    name: i.name ?? "",
    text: i.text,
    summary: b.summary,
    ...planningVM(b),
    ...(b.attributes.length ? { attributes: b.attributes } : {}),
    ...(b.artifacts.length ? { artifacts: b.artifacts.map(artifactVM) } : {}),
    ...(b.scenarios.length ? { scenarios: b.scenarios.map((s) => ({ qn: s.qualifiedName, id: s.shortName ?? "", name: s.name ?? "", text: s.text, methods: s.methods, ...(s.test ? { test: s.test } : {}), ...planningVM(s), editable: s.qualifiedName !== "" && editable(s.element.uri) })) } : {}),
    editable: editable(i.uri),
    number: b.number,
    ownerQn,
    children: b.children.map((c) => itemVM(index, c, editable, i.qualifiedName, b.children)),
    canMoveUp: at > 0,
    canMoveDown: at >= 0 && at < siblings.length - 1,
    hasSubject: hasSubject(index, i.element),
  };
}

function blockVM(index: ModelReader, b: SectionBlock, editable: Editable, ownerQn: string, siblings: RequirementItem[]): BlockVM {
  if (b.kind === "paragraph") return { kind: "paragraph", key: paragraphKey(b.element), source: b.source, text: b.text, editable: editable(b.element.uri) };
  if (b.kind === "elements") return { kind: "elements", items: b.items.map((i) => ({ kind: i.kind, name: i.name })) };
  return itemVM(index, b, editable, ownerQn, siblings);
}
const blocksVM = (index: ModelReader, blocks: SectionBlock[], editable: Editable, ownerQn: string): BlockVM[] => {
  const items = blocks.filter((b): b is RequirementItem => b.kind === "item");
  return blocks.map((b) => blockVM(index, b, editable, ownerQn, items));
};

function count(s: Section): SectionVM["contains"] {
  const c = { paragraphs: 0, requirements: 0, sections: 0, elements: 0 };
  const walk = (x: Section) => {
    for (const b of x.blocks) {
      if (b.kind === "paragraph") c.paragraphs++;
      else if (b.kind === "item") {
        const n = (it: RequirementItem): number => 1 + it.children.reduce((a, x) => a + n(x), 0);
        c.requirements += n(b);
      }
      else c.elements += b.items.length;
    }
    for (const ch of x.children) {
      c.sections++;
      walk(ch);
    }
  };
  walk(s);
  return c;
}

function sectionVM(s: Section, parent: Element, index: ModelReader, editable: Editable, rel: Relations): SectionVM {
  // Reordering is among sibling packages of the same kind (sections, or appendices at the top level).
  const group = parent.members.filter((m) => isPkg(m) && (parent.owner === undefined && s.level === 1 ? isAppendix(index, m) === s.appendix : true));
  const at = group.findIndex((m) => m === s.element);
  return {
    qn: s.qualifiedName,
    heading: s.heading,
    level: s.level,
    number: s.number,
    appendix: s.appendix,
    blocks: blocksVM(index, s.blocks, editable, s.qualifiedName),
    children: s.children.map((c) => sectionVM(c, s.element, index, editable, rel)),
    canMoveUp: at > 0,
    canMoveDown: at >= 0 && at < group.length - 1,
    contains: count(s),
    editable: editable(s.element.uri),
  };
}

export function documentVM(index: ModelReader, root: Element, editable: Editable, rel: Relations): DocumentVM {
  const d = buildDocumentModel(index, root, rel);
  return {
    rootQn: d.qualifiedName,
    rootKind: isPkg(root) ? "package" : "requirement",
    title: d.title,
    ...(d.version !== undefined ? { version: d.version } : {}),
    annotated: d.annotated,
    blocks: blocksVM(index, d.blocks, editable, d.qualifiedName),
    sections: d.sections.map((s) => sectionVM(s, root, index, editable, rel)),
    appendices: d.appendices.map((s) => sectionVM(s, root, index, editable, rel)),
    toc: d.toc,
    editable: editable(root.uri),
  };
}

/** The package that is the root of the scope: the package itself, or the first package of the file. */
export function scopeRoot(index: ModelReader, scope: RequirementsScope): Element | undefined {
  if (scope.kind === "configurations") return index.findByQualifiedName(scope.qualifiedName).find(hasConfigurations);
  if (scope.kind === "package") return index.findByQualifiedName(scope.qualifiedName).find((e) => isPkg(e) || isRequirement(e));
  return index.getDocument(scope.uri)?.model.roots.find(isPkg);
}

/** Export Document needs the server's Markdown and a package scope (a file scope has no document). */
export function canExportDocument(scope: RequirementsScope, serverAvailable: boolean): boolean {
  return serverAvailable && scope.kind !== "file";
}

export function scopeName(index: ModelReader, scope: RequirementsScope): string {
  if (scope.kind === "package" || scope.kind === "configurations") return scope.qualifiedName;
  return decodeURIComponent(scope.uri.split("/").pop() ?? scope.uri);
}

export function buildState(index: ModelReader, scope: RequirementsScope, editable: Editable = (u) => !isLibraryUri(u)): RequirementsState {
  const root = scopeRoot(index, scope);
  const name = scopeName(index, scope);
  if (scope.kind === "configurations") {
    if (!root) return { scopeName: name, table: { rows: [] }, problem: `The element ${name} no longer exists.` };
    return { scopeName: name, scopeQn: name, table: { rows: [] }, configurations: buildConfigurations(index, root, editable) };
  }
  if (scope.kind === "package" && !root) return { scopeName: name, table: { rows: [] }, problem: `The package ${name} no longer exists.` };
  const rel = buildRelations(index);
  const infos = scope.kind === "package" ? listRequirements(index, root!, rel) : listRequirements(index, scope.uri, rel);
  const matrix = buildMatrix(index, scope.kind === "package" ? root! : scope.uri, editable, rel);
  const textOf = new Map(infos.map((i) => [i.qualifiedName, i.text]));
  for (const r of matrix.rows) { const t = r.kind === "requirement" ? textOf.get(r.qn) : undefined; if (t) r.text = t; }
  const document = root ? documentVM(index, root, editable, rel) : undefined;
  if (document) {
    attachTraces(document, matrix.rows);
    attachParts(index, document);
  }
  return {
    scopeName: name,
    ...(root?.qualifiedName ? { scopeQn: root.qualifiedName } : {}),
    table: { rows: infos.map((i) => rowOf(i, editable)) },
    matrix,
    ...(document ? { document } : {}),
  };
}

const PART_OF: Record<string, RequirementPartVM["part"]> = { "require constraint": "require", "assume constraint": "assume", stakeholder: "stakeholder", "frame concern": "frame" };

/** Put the constraints, stakeholders and framed concerns of each requirement item (D117). */
function attachParts(index: ModelReader, d: DocumentVM): void {
  const items = (list: BlockVM[]) => {
    for (const b of list) {
      if (b.kind !== "item") continue;
      const el = index.findByQualifiedName(b.qn).find(isRequirement);
      const parts = (el?.members ?? []).filter((m) => PART_OF[m.kind] !== undefined && m.qualifiedName !== undefined).map((m) => ({
        qn: m.qualifiedName!,
        part: PART_OF[m.kind]!,
        label: `${m.name ?? m.kind}${m.references.length ? ` ::> ${m.references.join(", ")}` : ""}${m.types.length ? ` : ${m.types.join(", ")}` : ""}`,
      }));
      b.parts = parts;
      items(b.children);
    }
  };
  const section = (s: SectionVM) => {
    items(s.blocks);
    s.children.forEach(section);
  };
  items(d.blocks);
  d.sections.forEach(section);
  d.appendices.forEach(section);
}

/** Put the trace line (satisfied by, verified by) on every requirement item of the document. */
function attachTraces(d: DocumentVM, rows: readonly MatrixRow[]): void {
  const byQn = new Map(rows.filter((r) => r.kind === "requirement").map((r) => [r.qn, r]));
  const items = (list: BlockVM[]) => {
    for (const b of list) {
      if (b.kind !== "item") continue;
      const r = byQn.get(b.qn);
      if (r) {
        b.trace = traceLine(r);
        if (r.status) b.status = r.status;
      }
      items(b.children);
    }
  };
  const section = (s: SectionVM) => {
    items(s.blocks);
    s.children.forEach(section);
  };
  items(d.blocks);
  d.sections.forEach(section);
  d.appendices.forEach(section);
}
