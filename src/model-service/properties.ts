/**
 * The state of the Properties panel (design D98, D99): what one selected element shows, built from the index.
 * `vscode`-free. The host owns this state and sends it by postMessage; the webview only renders it.
 */
import { inheritedMembers } from "../shared/model/inherited.js";
import { isLibraryUri } from "../shared/model/library-uri.js";
import { quoteName } from "../shared/model/names.js";
import { type Element } from "../shared/model/types.js";
import { readerFor, type ModelReader } from "../shared/model/reader.js";
import { redefineProblem } from "../shared/edit/redefine.js";
import { canHaveDirection } from "../shared/edit/direction.js";
import { nodeForElement, resolveNode, type ModelNode } from "../tree/tree-model.js";
import { unescapeTerminator } from "../shared/terminator.js";
import { satisfiedRequirements, shownName } from "../diagram/connections.js";
import type { ShownIn } from "../diagram/shown-in.js";
import { expressionSpan } from "../shared/edit/expression.js";

/** A handle the webview echoes back; the host resolves it again, so a stale panel cannot edit the wrong element. */
export interface ElementRef {
  id: string;
  uri: string;
  /** Fingerprint of the element the panel showed (kind, name, declaration offset): a positional id can mean another element after an edit. */
  fp?: string;
}

/** Identifies the declaration, so an edit aimed at a stale id is refused. */
export const fingerprint = (el: Element): string => `${el.kind}|${el.name ?? ""}|${el.range.start.offset}`;

export type FieldName = "name" | "shortName" | "type" | "multiplicity" | "direction" | "visibility" | "documentation";
export const FIELD_NAMES: readonly FieldName[] = ["name", "shortName", "type", "multiplicity", "direction", "visibility", "documentation"];
/** The values of the direction field; the empty string is no direction. */
export const DIRECTIONS: readonly string[] = ["", "in", "out", "inout"];
/** The values of the visibility field; the empty string is no keyword. */
export const VISIBILITIES: readonly string[] = ["", "public", "private", "protected"];

/** `null` removes a value; the name cannot be removed. */
export type FieldChanges = { name?: string; visibility?: "public" | "private" | "protected" | null; direction?: "in" | "out" | "inout" | null; /** The expression text (D110); applied with Update or Ctrl+Enter. */ expression?: string } & Partial<Record<Exclude<FieldName, "name" | "visibility" | "direction">, string | null>>;

export interface PanelField {
  value: string;
  /** Why the input is disabled. */
  disabled?: string;
}

export interface PanelRelationship {
  kind: string;
  /** The other end as written (or the ends joined by an arrow). */
  label: string;
  /** Where a click goes; absent when the other end is not an element of the tree. */
  target?: ElementRef;
  /** A "shown in" row: the diagram file or the package of the requirements table that a click opens. */
  place?: string;
}

export interface PanelInherited {
  name: string;
  kind: string;
  type?: string;
  declaredIn: string;
  member?: ElementRef;
  /** True when Redefine is offered. */
  canRedefine: boolean;
  /** Why Redefine is not offered. */
  redefineReason?: string;
}

export type PropertiesState =
  | { kind: "none" }
  | { kind: "removed" }
  | {
      kind: "element";
      ref: ElementRef;
      elementKind: string;
      qualifiedName?: string;
      fields: Record<FieldName, PanelField>;
      /** Only on an element that has an expression (an attribute value, a constraint, a succession or transition guard). */
      expression?: { label: string; value: string; exists: boolean; disabled?: string };
      relationships: PanelRelationship[];
      /** Only on a usage: features it inherits (read-only), with a Redefine button where D100 allows it. */
      inherited: PanelInherited[];
    };

export type PropertiesToWeb = { type: "state"; state: PropertiesState };
export type PropertiesToHost =
  | { type: "ready" }
  | { type: "setProperties"; ref: ElementRef; changes: FieldChanges }
  | { type: "navigate"; ref: ElementRef }
  /** A "shown in" row: `place` is the `place` of the row. */
  | { type: "openShown"; ref: ElementRef; place: string }
  | { type: "redefine"; ref: ElementRef; member: ElementRef };

const MAX_LIST = 200;

const refOf = (index: ModelReader, el: Element): ElementRef | undefined => {
  const n = nodeForElement(index, el);
  return n ? { id: n.id, uri: n.uri, fp: fingerprint(el) } : undefined;
};

/** What identifies a place in a message: the diagram file or the package of the table. */
export const placeKey = (h: ShownIn): string => (h.kind === "diagram" ? h.key : h.scope);

/** Where an element is shown (the diagrams and the requirements table) and what a diagram file is called. */
export interface ShownPlaces { of(el: Element): readonly ShownIn[]; file(uri: string): string }

/** The state for a selected element, or `removed` when the node no longer resolves. */
export function buildProperties(index: ModelReader, node: ModelNode | undefined, blocker?: (uri: string) => string | undefined, shown?: ShownPlaces): PropertiesState {
  if (!node) return { kind: "none" };
  const el = resolveNode(index, node);
  if (!el) return { kind: "removed" };
  const locked = isLibraryUri(el.uri) ? "A standard library element is read-only." : index.isReadOnly(el.uri) ? "This file is read-only." : blocker?.(el.uri);
  const dis = (extra?: string): { disabled?: string } => {
    const r = locked ?? extra;
    return r ? { disabled: r } : {};
  };
  const isStatement = el.name === undefined && el.ends.length > 0;
  const typeReason = !el.isUsage ? "Only a usage has a type." : undefined;
  const fields: Record<FieldName, PanelField> = {
    name: { value: el.name ?? "", ...dis(el.name === undefined ? "This element has no name." : el.nameImplicit ? "The name comes from the redefined feature." : undefined) },
    shortName: { value: el.shortName ?? "", ...dis(el.name === undefined ? "This element has no name." : undefined) },
    type: { value: el.types.join(", "), ...dis(typeReason ?? (el.types.length > 1 ? "The element has several types; edit the text." : undefined)) },
    multiplicity: { value: el.multiplicity ?? "", ...dis(typeReason) },
    direction: { value: el.direction ?? "", ...dis(canHaveDirection(el, index.getDocument(el.uri)?.text) ? undefined : "Only a port, item or attribute usage that is not an end feature has a direction.") },
    visibility: { value: el.visibility ?? "", ...dis(el.owner === undefined ? "Only a member of another element has a visibility." : el.kind === "doc" || el.kind === "comment" ? "A comment has no visibility." : undefined) },
    documentation: { value: el.documentation !== undefined ? unescapeTerminator(el.documentation) : "", ...dis(isStatement ? "A statement has no documentation field." : undefined) },
  };

  const span = expressionSpan(index, el);
  const expression = typeof span === "string" || (span.kind === "value" && !span.exists && el.kind !== "attribute") ? undefined : { label: span.kind === "guard" ? "Guard" : span.kind === "constraint" ? "Constraint expression" : "Value expression", value: span.text, exists: span.exists, ...dis() };
  const relationships: PanelRelationship[] = [];
  const target = (text: string): ElementRef | undefined => {
    const t = index.resolve(text, el);
    return t && t !== el ? refOf(index, t) : undefined;
  };
  for (const [kind, list] of [["specializes", el.specializes], ["subsets", el.subsets], ["redefines", el.redefines], ["references", el.references]] as const) {
    for (const text of list) {
      const t = target(text);
      relationships.push({ kind, label: text, ...(t ? { target: t } : {}) });
    }
  }
  for (const text of el.typeNames) {
    const t = target(text);
    relationships.push({ kind: "typed by", label: text, ...(t ? { target: t } : {}) });
  }
  for (const { requirement, statement } of satisfiedRequirements(index, el)) {
    const t = requirement.qualifiedName !== undefined ? refOf(index, requirement) : undefined;
    relationships.push({ kind: "satisfies", label: requirement.qualifiedName ?? requirement.name ?? statement.kind, ...(t ? { target: t } : {}) });
  }
  for (const m of el.members) {
    if (m.ends.length === 0 || relationships.length >= MAX_LIST) continue;
    const other = m.ends.find((e) => index.resolve(e, m) !== el && index.resolve(e, el) !== el) ?? m.ends[m.ends.length - 1]!;
    const t = target(other);
    relationships.push({ kind: m.kind, label: m.ends.join(" → "), ...(t ? { target: t } : {}) });
  }
  shown?.of(el).forEach((h) => relationships.push({ kind: "shown in", label: shownName(h, shown.file), place: placeKey(h) }));

  const inherited: PanelInherited[] = [];
  if (el.isUsage) {
    for (const i of inheritedMembers(index, el).slice(0, MAX_LIST)) {
      const problem = redefineProblem(index, el, i.member) ?? locked;
      const member = refOf(index, i.member);
      inherited.push({
        name: i.member.name ?? i.member.kind,
        kind: i.member.kind,
        ...(i.member.types.length ? { type: i.member.types.join(", ") } : {}),
        declaredIn: i.declaredIn.qualifiedName ?? i.declaredIn.name ?? i.declaredIn.kind,
        ...(member ? { member } : {}),
        canRedefine: problem === undefined && member !== undefined,
        ...(problem !== undefined ? { redefineReason: problem } : member === undefined ? { redefineReason: "The feature is not shown in the model tree." } : {}),
      });
    }
  }
  return { kind: "element", ref: { id: node.id, uri: node.uri, fp: fingerprint(el) }, elementKind: el.kind, ...(el.qualifiedName !== undefined ? { qualifiedName: el.qualifiedName } : {}), fields, ...(expression ? { expression } : {}), relationships, inherited };
}

/** A message from the webview, checked; anything malformed is undefined. */
export function parsePropertiesMessage(m: unknown): PropertiesToHost | undefined {
  if (typeof m !== "object" || m === null) return undefined;
  const x = m as Record<string, unknown>;
  const ref = (v: unknown): ElementRef | undefined => {
    const r = v as { id?: unknown; uri?: unknown; fp?: unknown } | null;
    return r && typeof r.id === "string" && typeof r.uri === "string" ? { id: r.id, uri: r.uri, ...(typeof r.fp === "string" ? { fp: r.fp } : {}) } : undefined;
  };
  if (x.type === "ready") return { type: "ready" };
  const r = ref(x.ref);
  if (!r) return undefined;
  if (x.type === "navigate") return { type: "navigate", ref: r };
  if (x.type === "openShown") return typeof x.place === "string" ? { type: "openShown", ref: r, place: x.place } : undefined;
  if (x.type === "redefine") {
    const member = ref(x.member);
    return member ? { type: "redefine", ref: r, member } : undefined;
  }
  if (x.type === "setProperties" && typeof x.changes === "object" && x.changes !== null) {
    const changes: Record<string, string | null> = {};
    for (const f of FIELD_NAMES) {
      const v = (x.changes as Record<string, unknown>)[f];
      if (f === "visibility" && typeof v === "string" && !VISIBILITIES.includes(v)) continue;
      if (f === "direction" && typeof v === "string" && !DIRECTIONS.includes(v)) continue;
      if (typeof v === "string" || (v === null && f !== "name")) changes[f] = v;
    }
    const expr = (x.changes as Record<string, unknown>).expression;
    if (typeof expr === "string") changes.expression = expr;
    return Object.keys(changes).length ? { type: "setProperties", ref: r, changes: changes as FieldChanges } : undefined;
  }
  return undefined;
}

export interface PropertiesEdits {
  index: ModelReader;
  /** Runs the property planners (saved at once, one undo step) and reports a refusal to the user. */
  setProperties(element: Element, changes: FieldChanges): Promise<unknown>;
  /** The Redefine edit for an inherited feature of `usage`, reported to the user. */
  redefine(usage: Element, member: Element): Promise<unknown>;
  navigate(node: ModelNode): Promise<void> | void;
  /** Open the diagram or the requirements table that a "shown in" row names, with the element selected. */
  openShown(element: Element, place: string): Promise<void> | void;
  /** Tell the user the element is gone. */
  gone(): void;
  /** The element the panel showed changed under it: say so and show the current one. */
  stale(): void;
  /** Show this node (the element was renamed, so its id changed). */
  reselect(node: ModelNode): void;
}

/** Act on a message from the panel. The refs are resolved again against the current index; a stale one changes nothing. */
export async function handlePropertiesMessage(deps: PropertiesEdits, msg: PropertiesToHost): Promise<void> {
  if (msg.type === "ready") return;
  const el = resolveNode(deps.index, { id: msg.ref.id, uri: msg.ref.uri });
  if (!el) return deps.gone();
  if (msg.type !== "navigate" && msg.type !== "openShown" && msg.ref.fp !== fingerprint(el)) return deps.stale();
  if (msg.type === "navigate") return void (await deps.navigate({ id: msg.ref.id, uri: msg.ref.uri }));
  if (msg.type === "openShown") return void (await deps.openShown(el, msg.place));
  if (msg.type === "setProperties") {
    const qn = el.qualifiedName;
    await deps.setProperties(el, msg.changes);
    // The node id embeds the name: follow a rename so the panel stays on the element.
    const name = msg.changes.name;
    if (name !== undefined && qn !== undefined && name !== el.name) {
      const parts = qn.split("::");
      parts[parts.length - 1] = quoteName(name);
      const moved = readerFor(deps.index, el).findByQualifiedName(parts.join("::"))[0];
      const node = moved && nodeForElement(deps.index, moved);
      if (node) deps.reselect(node);
    }
    return;
  }
  const member = resolveNode(deps.index, { id: msg.member.id, uri: msg.member.uri });
  if (!member) return deps.gone();
  if (msg.member.fp !== fingerprint(member)) return deps.stale();
  await deps.redefine(el, member);
}

/** Where the panel's selection comes from (D98). */
export type SelectionSource = "tree" | "diagram" | "cursor";

/**
 * Holds the selected node and decides what to send. It builds a state only when the index revision moved or the
 * selection changed, and posts only a state that differs from the last one, so an unrelated edit costs no re-render.
 */
export class PropertiesModel {
  private node: ModelNode | undefined;
  private lastRevision = -1;
  private lastKey = "";
  /** The declaration the panel last showed, to find it again when its path-based node id stops resolving. */
  private anchor: { uri: string; kind: string; name: string | undefined; offset: number } | undefined;
  private timer: ReturnType<typeof setTimeout> | undefined;
  /** False until the view is shown: nothing is built for a view nobody has opened. */
  visible = false;
  /** How many states were built (for tests and the log). */
  builds = 0;

  constructor(
    private readonly index: ModelReader,
    private readonly post: (state: PropertiesState) => void,
    private readonly opts: { blocker?: (uri: string) => string | undefined; shown?: ShownPlaces; debounceMs?: number; log?: (source: string, state: PropertiesState) => void } = {},
  ) {}

  get selected(): ModelNode | undefined {
    return this.node;
  }

  /** The selection changed: show it at once (no debounce; the user is waiting). */
  select(node: ModelNode | undefined, source: SelectionSource): void {
    if (node?.id === this.node?.id && node?.uri === this.node?.uri && this.lastRevision === this.index.revision) return;
    this.node = node;
    this.anchor = undefined;
    this.flush(source);
  }

  /** The index changed: rebuild once changes stop. */
  revisionChanged(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.timer = undefined;
      this.flush("revision");
    }, this.opts.debounceMs ?? 150);
  }

  /** A diagram file or an open diagram changed: where the element is shown may have changed. */
  shownChanged(): void {
    this.lastRevision = -1;
    this.revisionChanged();
  }

  /** Send the current state again (the webview just loaded). */
  resend(): void {
    this.lastKey = "";
    this.lastRevision = -1;
    this.flush("ready");
  }

  setVisible(v: boolean): void {
    this.visible = v;
    if (v) this.flush("visible");
  }

  dispose(): void {
    if (this.timer) clearTimeout(this.timer);
  }

  private flush(source: string): void {
    if (!this.visible) return;
    if (this.lastRevision === this.index.revision && source === "revision") return;
    this.refollow();
    this.builds++;
    const state = buildProperties(this.index, this.node, this.opts.blocker, this.opts.shown);
    this.lastRevision = this.index.revision;
    const key = JSON.stringify(state);
    if (key === this.lastKey) return;
    this.lastKey = key;
    this.opts.log?.(source, state);
    this.post(state);
  }

  /** The node id embeds the names on the path, so renaming an ancestor breaks it: find the declaration again and re-select it. */
  private refollow(): void {
    if (!this.node) return;
    const el = resolveNode(this.index, this.node);
    if (el) {
      this.anchor = { uri: el.uri, kind: el.kind, name: el.name, offset: el.range.start.offset };
      return;
    }
    const a = this.anchor;
    const doc = a && this.index.getDocument(a.uri);
    if (!a || !doc) return;
    let best: Element | undefined;
    const walk = (e: Element): void => {
      if (e.kind === a.kind && e.name === a.name && (!best || Math.abs(e.range.start.offset - a.offset) < Math.abs(best.range.start.offset - a.offset))) best = e;
      for (const m of e.members) walk(m);
    };
    for (const r of doc.model.roots) walk(r);
    const node = best && nodeForElement(this.index, best);
    if (best && node) {
      this.node = node;
      this.anchor = { uri: best.uri, kind: best.kind, name: best.name, offset: best.range.start.offset };
    }
  }
}
