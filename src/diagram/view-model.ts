/**
 * What the diagram webview draws (design D7): a plain-JSON view model computed from a diagram
 * document, its resolution and the model. No `vscode` import and no DOM.
 */
import { elementOfRowAddress, rowAddress } from "./row-address.js";
import { analyze, interactionOf, isSynthetic, stateActions, isStateKind, type Interaction, type MessageInfo } from "../shared/model/behavior.js";
import { inheritedFrom, inheritedMembers } from "../shared/model/inherited.js";
import { isLibraryUri } from "../shared/model/library-uri.js";
import { isVariant, isVariation, portionOf, variantName } from "../shared/model/variability.js";
import { type Element } from "../shared/model/types.js";
import { type ModelReader } from "../shared/model/reader.js";
import { dodafTag, isRefUsage } from "../dodaf/library.js";
import { dodafNames } from "../dodaf/tables/common.js";
import type { DiagramDocument, DiagramKind, DiagramNode, EdgeSnaps, ElementReference, LabelLayout, Point } from "../shared/diagram-format.js";
import type { Resolution } from "./resolve.js";
import { endElement, relationOf } from "./relations.js";
import { allocationLines, type IdResolver } from "./allocation-lines.js";
import { nestFamily } from "../shared/nest-family.js";
import { unescapeTerminator } from "../shared/terminator.js";
import { DOC_SHAPES } from "./authoring.js";
import { markActionTypes, markTrigger, typeMark, typeNamer } from "./type-names.js";
import type { DiagramGroup } from "../shared/diagram-groups.js";
import { bannerOf, frameOf, nodeStyleOf, exposedPackage, hidesInherited, isFlagged, showsIcons, hiddenCompartments, layoutDirectionOf, showsContainment, showsQuickHandles, showsSequenceContext, showsSwimlanes, showsLegend, visibleDocument } from "./style.js";

export type ShapeKind =
  | "definition" | "usage" | "package" | "requirement" | "port" | "unresolved"
  /** Action Flow and State Transition views (design D15). */
  | "action" | "state" | "start" | "done" | "fork" | "decision"
  /** An oval (General View) and a lifeline column (Sequence View). */
  | "usecase" | "lifeline";
export type EdgeStyle = "composition" | "specialization" | "typing" | "connection" | "satisfy" | "verify" | "derivation" | "generic" | "succession" | "flow" | "succession-flow" | "transition" | "message" | "include" | "association" | "dependency"
  /** D113: an interface usage, a binding connector, an allocation, a subsetting and a redefinition each have their own line. */
  | "interface" | "binding" | "allocation" | "subsetting" | "redefinition"
  /** D227, D228: a variant to its variation, a time slice or snapshot to its occurrence. Derived, never stored. */
  | "variant" | "portion";

export interface Compartment {
  /** Empty: no title row (state actions). */
  title: string;
  lines: string[];
  /** Line index to the qualified name of the element that declares the inherited feature on that line. */
  inherited?: Record<number, string>;
  /** Line index to the element the row stands for (parts, attributes, ports, ...; issues 681, 1034). Each row is an object of its own: selectable, and for a part also the start of its composition line. */
  rows?: Record<number, { qualifiedName: string; props: NodeProps }>;
}

export interface VmNode {
  id: string;
  shape: ShapeKind;
  /** Keyword in guillemets, e.g. `«part def»`. */
  keyword?: string;
  label: string;
  compartments?: Compartment[];
  /** Titles of the compartments the node has (`doc` for its description) and those the diagram style hides (D49); hidden ones are not in `compartments`. */
  compartmentTitles?: string[];
  hiddenCompartments?: string[];
  /** Documentation text (requirements). */
  doc?: string;
  /** Containing node; absent for ports (they use `attachedTo`). */
  parent?: string;
  /** For ports: the owner node whose border they sit on. */
  attachedTo?: string;
  /** Stored geometry, relative to the parent node (or the canvas for top-level nodes). */
  geometry?: { x?: number; y?: number; w?: number; h?: number };
  resolved: boolean;
  /** For unresolved nodes: the stored reference text. */
  unresolvedRef?: string;
  /** The feature is shown inside a usage that inherits it; `from` is the qualified name of the declaring element. Read-only from that usage. */
  inherited?: { from: string };
  /** What the properties panel shows for a resolved node. `locked` explains why it cannot be edited. */
  props?: NodeProps;
  /** Nesting by dropping (D33): the family of declarations that nest into each other (`state`, `action`, `part`, or `package`), and whether this node can be dragged into another. */
  nest?: { family: string; movable: boolean };
  /** A parameter pin of an Action Flow action (D36): a directed feature drawn on its owner's border (shape `port`, `attachedTo` the action). `id` of a pin the diagram does not store starts with `pin:`. */
  pin?: { direction: string; qualifiedName?: string; type?: string; /** The type as the diagram shows it (its last name), when that differs from `type`. */ shownType?: string };
  /** Tooltip text (a pin's type). */
  tooltip?: string;
  /** An action of an Action Flow view: the part usage that owns its `perform action` (D223). Its `path` heads the lane, `type` follows the name. */
  performer?: { id: string; path: string; type?: string };
  /** The control node kind (`fork`, `join`, `decide`, `merge`) or pseudostate (`start`, `done`). */
  variant?: string;
  /** A timeslice or snapshot: drawn with a dashed border. */
  dashed?: boolean;
  /** A state: which of its entry, do and exit actions it has (the node menu offers to add, edit and remove them, D115). */
  stateActions?: string[];
  /** Drawn faded and pinned (D111): a pinned node keeps its place on auto layout. */
  faded?: boolean;
  pinned?: boolean;
  /** Placed by hand (D217): an agent layout keeps its box unless asked to replace it. */
  placed?: boolean;
  /** Fill, line and font the user set on the node (D112). */
  style?: { fill?: string; line?: string; fontColor?: string; bold?: boolean };
}

export interface NodeProps {
  kind: string;
  qualifiedName?: string;
  name?: string;
  shortName?: string;
  type?: string;
  multiplicity?: string;
  documentation?: string;
  /** The feature is inherited, the element is library content, or the element is a definition-less statement with no name. */
  locked?: "inherited" | "library" | "readonly";
  /** Why a `readonly` element cannot be edited (outside the workspace, excluded, not a file). */
  lockedReason?: string;
  /** Whether the element can have a type and a multiplicity (usages). */
  isUsage: boolean;
}

export interface VmEdge {
  id: string;
  source: string;
  target: string;
  style: EdgeStyle;
  label?: string;
  /** The declared name of a line that is drawn without one (`connection radioLink`): said by its accessible name and the outline (4.1.2). */
  name?: string;
  /** True for edges derived from the model; they are not stored in the file. */
  derived: boolean;
  resolved: boolean;
  unresolvedRef?: string;
  points?: Point[];
  /** Stored layout of the label (offset from the route's anchor, size, wrapping). */
  labelLayout?: LabelLayout;
  /** The snap points the ends were moved to (D145). */
  snap?: EdgeSnaps;
  /** The route in `points` was drawn by the user (#1073). */
  byHand?: boolean;
  /** Sequence views: the route is computed from time order and is never routed around nodes. */
  fixed?: boolean;
  /** Messages: position in time order, and whether the model leaves the order against another message open. */
  order?: number;
  unordered?: boolean;
  /** Messages: a reply to an earlier message in the opposite direction (drawn dashed). */
  reply?: boolean;
  /** What the properties panel edits for a selected transition, as source text. */
  transition?: TransitionProps;
  /** The edge's element cannot be edited (library, inherited, implied by the language, read-only file). */
  locked?: string;
  /** The statement is written as part of another declaration and has no statement of its own. */
  implied?: boolean;
  /** A composition or association drawn from a part listed in the owner's compartment: the qualified name of that part, whose row the line starts at (issue 681). */
  ownerRow?: string;
  /** The edge's element kind (`succession`, `transition`, `message`, `flow`, ...). */
  elementKind?: string;
}

/** Trigger, guard and effect of a transition, as source text. */
export interface TransitionProps {
  trigger: string;
  guard: string;
  effect: string;
}

export interface ViewModel {
  kind: DiagramKind;
  root: string;
  nodes: VmNode[];
  edges: VmEdge[];
  /** Whether nodes show their description (the diagram's style, D35; on unless the file says `"descriptions": false`). */
  descriptions?: boolean;
  /** Whether the diagram draws a legend of the kinds drawn (diagram style, D49). */
  legend?: boolean;
  /** Whether the Requirements View draws containment edges for owned requirements (D73). */
  containment?: boolean;
  /** Layout direction from the diagram style (D71); absent means the kind's default. */
  layoutDirection?: "down" | "right" | "left" | "up";
  /** The strategy an agent or user chose (`style.layoutStrategy`, D210); absent or `auto`: the layout chooses (D216). */
  layoutStrategy?: string;
  /** Set by the automatic layout (D216) when `groups` are the arrangement of a strategy and not the diagram's own: they are not stored. */
  autoGroups?: true;
  /** Action Flow view drawn with one lane per performer (`style.swimlanes`, D222). Off unless set. Lanes are computed from the nodes' `performer`; nothing about them is stored. */
  swimlanes?: true;
  /** Layout groups of the diagram file (D210), as stored; the layout resolves them (`resolveGroups`). View data: they change no node or line; the renderer draws their outline (`group-hulls.ts`). */
  groups?: DiagramGroup[];
  /** Sequence views: alternatives over message rows (D75). */
  fragments?: SeqFragment[];
  /** View options kept in the diagram file (D111): SysML icons on the nodes, the exposed package, how many nodes are hidden. */
  icons?: boolean;
  hideInherited?: boolean;
  expose?: { package: string; recursive: boolean };
  hiddenCount?: number;
  /** Quick handles are off for this diagram (style `quickHandles: false`, #680). Absent: on. */
  quickHandles?: false;
  /** Sequence views: the part, occurrence or interaction that owns the lifelines, drawn as the enclosing context (#788). */
  context?: { id: string; keyword: string; label: string; qualifiedName?: string; /** The owner's properties, shown when the box is selected (#833). */ props?: NodeProps };
  /** The frame and the banner of the diagram (D112). */
  frame?: { title?: string; kind?: string; legend?: string };
  banner?: string;
}

/**
 * The node a flow end is drawn at (`a.x` is the pin `x` of action `a`). A bare name (`flow from text to parse.text`) is a parameter of
 * the action that owns the flow: its pin on that action's frame (#728). Falls back to `dflt` when no pin is drawn for the name.
 */
export function flowPinEnd(text: string, dflt: string, ownerNode: string | undefined, endNodeOf: (path: string) => string | undefined, pinsOf: ReadonlyMap<string, ReadonlyMap<string, string>>, role?: "source" | "target"): string {
  const segs = text.replace(/\s+/g, "").split(".");
  const last = segs.pop();
  const action = segs.length ? endNodeOf(segs.join(".")) : ownerNode;
  if (action === undefined || last === undefined) return dflt;
  const name = last.replace(/^'|'$/g, ""), pins = pinsOf.get(action);
  // With an `in` and an `out` of one name, a flow's source is the `out` pin of a step (the `in` pin of the owner's own parameter) and its target the opposite (#956).
  const want = role === undefined ? undefined : (role === "source") === (segs.length > 0) ? "out" : "in";
  return (want !== undefined ? pins?.get(`${want}:${name}`) ?? pins?.get(`inout:${name}`) : undefined) ?? pins?.get(name) ?? dflt;
}

/** An `alt` frame: each branch is a guard and the ids of its message edges. */
export interface SeqFragment {
  kind: "alt";
  branches: { guard: string; edges: string[] }[];
}

/** Whether the diagram style shows descriptions. */
export const showsDescriptions = (doc: Pick<DiagramDocument, "style">): boolean => doc.style?.descriptions !== false;

/** Human-readable form of a stored reference. */
/** Whether a usage is declared with the `ref` keyword (a reference, not an owned part). */
export function isReferenceUsage(index: ModelReader, e: Element): boolean {
  const doc = index.getDocument(e.uri);
  const text = doc && "text" in doc && typeof doc.text === "string" ? doc.text.slice(e.range.start.offset, e.range.end.offset) : "";
  return /^\s*(?:(?:#\s*\w+|private|protected|public|abstract|readonly|derived|end|in|out|inout)\s+)*ref\b/.test(text);
}

export function referenceText(r: ElementReference): string {
  if (r.ref !== undefined) return r.ref;
  const l = r.locator;
  return l ? `${l.owner}: ${l.kind} ${l.ends.join(" to ")}`.trim() : "(unknown)";
}

function isPackage(e: Element): boolean {
  return e.kind === "package" || e.kind.endsWith(" package");
}

const USE_CASE_KINDS = new Set(["use case", "use case def", "include use case"]);

export function shapeOf(e: Element, kind: DiagramKind): ShapeKind {
  if (isPackage(e)) return "package";
  if (kind === "actionFlow" || kind === "stateTransition") {
    if (e.kind === "start" || e.kind === "done") return e.kind;
    if (e.kind === "fork" || e.kind === "join") return "fork";
    if (e.kind === "decide" || e.kind === "merge") return "decision";
    if (kind === "stateTransition") return isStateKind(e.kind) ? "state" : "usage";
    return isStateKind(e.kind) ? "usage" : "action";
  }
  if (kind === "sequence" && e.isUsage && e.kind !== "message") return "lifeline";
  if (kind === "general" && USE_CASE_KINDS.has(e.kind)) return "usecase";
  if (e.kind.includes("requirement")) return "requirement";
  if (kind === "interconnection" && e.kind === "port") return "port";
  return e.isDefinition ? "definition" : "usage";
}

/** A name written in `from`, marked as a type (`type-names.ts`): the marks are gone when `buildViewModel` returns. */
const markIn = (index: ModelReader, from: Element, written: string, name = written): string => typeMark(written, index.resolve(name, from)?.qualifiedName);

function typed(e: Element, index: ModelReader): string {
  return typedOnly(e, index) + (e.multiplicity ? ` ${e.multiplicity}` : "");
}

/** The types alone, without the multiplicity. */
const typedOnly = (e: Element, index: ModelReader): string => (e.types.length ? ` : ${e.types.map((t, i) => markIn(index, e, t, e.typeNames[i])).join(", ")}` : "");

/** A lifeline for an unnamed part that redefines another (`ref part :>> driver`) is labelled with that name. */
function participantLabel(e: Element): string {
  const r = e.redefines[0] ?? e.subsets[0];
  return (r !== undefined ? r.split(/::|\./).pop() : undefined) ?? "(unnamed)";
}

function labelOf(e: Element, shape: ShapeKind, index: ModelReader): string {
  const name = e.name ?? "(unnamed)";
  if (shape === "requirement") return e.shortName ? `<${e.shortName}> ${name}` : name;
  if (shape === "usage" || shape === "port" || shape === "lifeline" || shape === "action") return name + typed(e, index);
  if (shape === "start" || shape === "done" || shape === "fork" || shape === "decision") return e.name ?? "";
  return name;
}

/** `in `, `out ` or `inout ` before a directed feature's name. */
function directed(e: Element): string {
  return e.direction ? `${e.direction} ` : "";
}

/** Direct members that are not shown as their own nodes, grouped by kind. */
function compartmentsOf(e: Element, shown: Set<Element>, index: ModelReader, withOwn: boolean, inheritedOwner?: string, dodaf = false, readOnly?: (uri: string) => string | undefined): Compartment[] {
  // A DoDAF view does not list the standards a system cites (`ref item nena : NenaI3`, #259).
  const cited = (m: Element): boolean => dodaf && isRefUsage(index, m) && m.typeNames.some((t) => { const r = index.resolve(t, m); return r !== undefined && dodafNames(index, r).includes("Standard"); });
  const groups = new Map<string, { lines: string[]; inherited: Record<number, string>; rows: Rows }>();
  const group = (kind: string) => groups.get(kind) ?? groups.set(kind, { lines: [], inherited: {}, rows: {} }).get(kind)!;
  const row = (g: { lines: string[]; rows: Rows }, m: Element, from?: string): void => {
    const r = rowFor(m, index, from !== undefined, readOnly);
    if (r) g.rows[g.lines.length] = r;
  };
  {
    for (const m of e.members) {
      // A usage lists only its variants, time slices and snapshots (D227, D228); its other own members are listed for a definition.
      const portion = portionOf(index, m);
      if (!withOwn && portion === undefined && !isVariant(index, m)) continue;
      // A variant that is not a node is listed under `variants` (D227); its name may be what a `variant a;` refers to.
      const variant = !shown.has(m) && isVariant(index, m);
      const name = variant ? variantName(m) : m.name;
      if (shown.has(m) || name === undefined || !(m.isUsage || variant) || (m.ends.length >= 2 && !variant) || cited(m)) continue;
      const g = group(variant ? "variant" : portion ?? (m.direction && m.kind !== "port" ? "parameter" : m.kind));
      // Lines of a node that is itself inherited (or lies beneath an inherited feature) are inherited too.
      if (inheritedOwner !== undefined) g.inherited[g.lines.length] = inheritedOwner;
      row(g, m, inheritedOwner);
      g.lines.push(directed(m) + name + typed(m, index));
    }
  }
  // Features inherited through typing and specialization, after the own ones.
  for (const { member, declaredIn } of inheritedMembers(index, e)) {
    if (shown.has(member) || cited(member)) continue;
    const g = group(portionOf(index, member) ?? (member.direction && member.kind !== "port" ? "parameter" : member.kind));
    g.inherited[g.lines.length] = declaredIn.qualifiedName ?? declaredIn.name ?? "";
    row(g, member, g.inherited[g.lines.length]);
    g.lines.push(directed(member) + member.name + typed(member, index));
  }
  return [...groups].map(([kind, g]) => ({ title: kind.endsWith("s") ? kind : kind + "s", lines: g.lines, ...(Object.keys(g.inherited).length ? { inherited: g.inherited } : {}), ...(Object.keys(g.rows).length ? { rows: g.rows } : {}) }));
}

type Rows = NonNullable<Compartment["rows"]>;

/**
 * The element a compartment line stands for (#1034), or undefined when a click on the line can only mean the node: an element without a name,
 * and one whose qualified name leads to another element (two features with one name), which Properties would show and change instead.
 */
function rowFor(m: Element, index: ModelReader, inherited: boolean, readOnly?: (uri: string) => string | undefined): Rows[number] | undefined {
  const address = rowAddress(index, m);
  if (address === undefined || elementOfRowAddress(index, address) !== m) return undefined;
  return { qualifiedName: address, props: propsOf(m, inherited, readOnly?.(m.uri)) };
}
const rowsField = (rows: readonly (Rows[number] | undefined)[]): { rows?: Rows } => (rows.some((r) => r) ? { rows: Object.fromEntries(rows.flatMap((r, i) => (r ? [[i, r] as const] : []))) } : {});

/** What the Properties panel shows of an element, and why it cannot be edited there, if so. */
function propsOf(el: Element, inherited: boolean, blocked: string | undefined): NodeProps {
  return {
    kind: el.kind,
    isUsage: el.isUsage,
    ...(el.qualifiedName !== undefined ? { qualifiedName: el.qualifiedName } : {}),
    ...(el.name !== undefined ? { name: el.name } : {}),
    ...(el.shortName !== undefined ? { shortName: el.shortName } : {}),
    ...(el.types.length ? { type: el.types.join(", ") } : {}),
    ...(el.multiplicity !== undefined ? { multiplicity: el.multiplicity } : {}),
    ...(el.documentation !== undefined ? { documentation: unescapeTerminator(el.documentation) } : {}),
    ...(isLibraryUri(el.uri) ? { locked: "library" as const } : inherited ? { locked: "inherited" as const } : isSynthetic(el) ? { locked: "readonly" as const, lockedReason: `The ${el.kind} node is implied by the language and has no declaration of its own.` } : blocked ? { locked: "readonly" as const, lockedReason: blocked } : {}),
  };
}

const REQUIREMENT_PARTS: readonly [kind: string, title: string][] = [["require constraint", "require"], ["assume constraint", "assume"], ["stakeholder", "stakeholders"], ["frame concern", "frames"]];

function requirementPartCompartments(e: Element, shown: Set<Element>, index: ModelReader, inherited: boolean, readOnly?: (uri: string) => string | undefined): Compartment[] {
  const out: Compartment[] = [];
  for (const [kind, title] of REQUIREMENT_PARTS) {
    const own = e.members.filter((m) => m.kind === kind && !shown.has(m));
    const lines = own.map((m) => `${m.name ?? kind}${m.references.length ? ` ::> ${m.references.map((r) => markIn(index, m, r)).join(", ")}` : ""}${typedOnly(m, index)}`);
    if (lines.length) out.push({ title, lines, ...rowsField(own.map((m) => rowFor(m, index, inherited, readOnly))) });
  }
  return out;
}

const EDGE_STYLES: Record<string, EdgeStyle> = {
  succession: "succession", transition: "transition", flow: "flow", "succession flow": "succession-flow", message: "message",
  connect: "connection", connection: "connection", satisfy: "satisfy", "satisfy requirement": "satisfy",
  verify: "verify", "verify requirement": "verify", dependency: "dependency", interface: "interface", bind: "binding", allocation: "allocation", allocate: "allocation",
};

export function edgeStyleOf(kind: string): EdgeStyle {
  return EDGE_STYLES[kind] ?? (kind.includes("connection") ? "connection" : "generic");
}

/** Standard SysML transition label: `name: trigger [guard] / effect`, each part only when present. */
export function transitionLabel(name: string | undefined, t: { trigger?: string; guard?: string; effect?: string }): string {
  const body = [t.trigger, t.guard !== undefined ? `[${t.guard}]` : undefined, t.effect !== undefined ? `/ ${t.effect}` : undefined].filter((x) => x !== undefined && x !== "").join(" ");
  const n = name?.trim() ?? "";
  return (n ? (body ? `${n}: ${body}` : n) : body).replace(/\s+/g, " ");
}

/** A transition whose trigger has its type marked, and the types after a colon in its effect; the guard is an expression and stays as it is. */
const triggerMarked = <T extends { trigger?: string; effect?: string }>(t: T, index: ModelReader, owner: Element): T => {
  const resolve = (n: string) => index.resolve(n, owner)?.qualifiedName;
  return { ...t, ...(t.trigger ? { trigger: markTrigger(t.trigger, resolve) } : {}), ...(t.effect ? { effect: markActionTypes(t.effect, resolve) } : {}) };
};

/** A message's label is its exact name, plus ` : PayloadType` when the message has an `of` type. */
export function messageLabel(name: string | undefined, itemType: string | undefined): string {
  return [name, itemType].filter((x) => x !== undefined).join(" : ");
}

/** Label and details of a succession, flow, transition or message edge, read from the statement's source text. */
function behaviorEdge(index: ModelReader, el: Element): Partial<VmEdge> {
  const owner = el.owner;
  if (!owner) return {};
  if (el.kind === "succession") {
    const s = analyze(index, owner).successions.find((x) => x.statement === el);
    if (!s) return {};
    return { ...(s.guard !== undefined ? { label: `[${s.guard}]` } : {}), ...(s.implied ? { implied: true } : {}) };
  }
  const f = el.kind === "flow" || el.kind === "succession flow" || el.kind === "message" ? analyze(index, owner).flows.find((x) => x.statement === el) : undefined;
  if (el.kind === "flow" || el.kind === "succession flow" || f) {
    if (!f) return {};
    const nm = f.statement.name;
    const item = f.item !== undefined ? typeMark(f.item, (index.resolve(f.item, el) ?? index.resolve(f.item, owner))?.qualifiedName) : undefined;
    const lbl = item !== undefined && nm !== undefined && nm !== f.item ? `${nm} : ${item}` : (item ?? `${f.sourceText} \u2192 ${f.targetText}`);
    return { label: lbl };
  }
  if (el.kind === "transition") {
    const t = analyze(index, owner).transitions.find((x) => x.statement === el);
    if (!t) return {};
    const text = transitionLabel(el.name, triggerMarked(t, index, owner));
    return { ...(text ? { label: text } : {}), transition: { trigger: t.trigger ?? "", guard: t.guard ?? "", effect: t.effect ?? "" } };
  }
  if (el.kind === "message") {
    const interaction = interactionOf(index, owner), m = interaction.messages.find((x) => x.statement === el);
    if (!m) return {};
    const name = messageLabel(m.name, m.itemType !== undefined ? typeMark(m.itemType, (index.resolve(m.itemType, el) ?? index.resolve(m.itemType, owner))?.qualifiedName) : undefined);
    const reply = repliesOf(interaction).has(m.statement);
    return { fixed: true, order: m.order, unordered: m.unordered, label: name || "message", ...(reply ? { reply: true } : {}) };
  }
  return {};
}

/**
 * The messages of an interaction that are replies (dashed): a message is a reply when a request the other way is still open; it closes the
 * newest such request. Any other message is a request and stays open; a reply never opens anything, and a message to oneself is never a
 * reply. An alternative to a reply (both follow the same message, and the model leaves them unordered) answers the same request and closes
 * no other. The one rule for the drawing, the outline and the spoken text.
 */
export function repliesOf({ owner, messages }: Pick<Interaction, "owner" | "messages">): ReadonlySet<Element> {
  const replies = new Set<Element>();
  const open: MessageInfo[] = [];
  const unq = (s: string): string => s.replace(/^'|'$/g, "");
  /** Per message name: the messages it follows by a succession. */
  const after = new Map<string, Set<string>>();
  for (const m of owner.members) {
    if (m.kind !== "succession" || m.ends.length !== 2) continue;
    const b = unq(m.ends[1]!);
    after.set(b, (after.get(b) ?? new Set<string>()).add(unq(m.ends[0]!)));
  }
  const names = new Set(messages.map((m) => m.name));
  const sameWay = (a: MessageInfo, b: MessageInfo): boolean => a.fromParticipant === b.fromParticipant && a.toParticipant === b.toParticipant;
  const alternatives = (a: MessageInfo, b: MessageInfo): boolean =>
    a.unorderedWith.includes(b.order) && a.name !== undefined && b.name !== undefined && [...after.get(a.name) ?? []].some((n) => names.has(n) && after.get(b.name!)?.has(n) === true);
  for (const m of [...messages].sort((a, b) => a.order - b.order)) {
    if (m.fromParticipant === m.toParticipant) continue;
    if (messages.some((o) => replies.has(o.statement) && sameWay(o, m) && alternatives(m, o))) { replies.add(m.statement); continue; }
    const i = open.findLastIndex((o) => o.fromParticipant === m.toParticipant && o.toParticipant === m.fromParticipant);
    if (i >= 0) { open.splice(i, 1); replies.add(m.statement); } else open.push(m);
  }
  return replies;
}

/**
 * Alternatives of a sequence view (D75): a message that is followed (`first m then a; first m then b;`) by two or more messages
 * the model leaves unordered against each other makes one `alt` frame, one branch per follower. Anything else is not a fragment.
 */
function sequenceFragments(edges: VmEdge[], resolution: Resolution, doc: DiagramDocument): SeqFragment[] {
  const root = doc.nodes.find((n) => n.ref === doc.root);
  const owner = root ? resolution.get(root.id) : undefined;
  if (!owner) return [];
  const byName = new Map<string, VmEdge>();
  for (const e of edges) {
    const el = resolution.get(e.id);
    if (el?.kind === "message" && el.name !== undefined && e.order !== undefined && el.owner === owner) byName.set(el.name, e);
  }
  const unq = (s: string): string => s.replace(/^'|'$/g, "");
  const followers = new Map<string, string[]>();
  for (const m of owner.members) {
    if (m.kind !== "succession" || m.ends.length !== 2) continue;
    const a = unq(m.ends[0]!), b = unq(m.ends[1]!);
    if (byName.has(a) && byName.has(b)) followers.set(a, [...(followers.get(a) ?? []), b]);
  }
  const used = new Set<string>();
  const out: SeqFragment[] = [];
  for (const next of followers.values()) {
    const names = next.filter((n, i) => next.indexOf(n) === i && !used.has(n) && byName.get(n)!.unordered);
    if (names.length < 2) continue;
    names.forEach((n) => used.add(n));
    out.push({ kind: "alt", branches: names.map((n, i) => ({ guard: i === 0 ? `[${n}]` : "[else]", edges: [byName.get(n)!.id] })) });
  }
  return out;
}

/** Records a pin of an action: under `<direction>:<name>`, and under the bare name when no pin of another direction has that name. */
function setPin(map: Map<string, string>, name: string, direction: string, id: string, dup: boolean): void {
  map.set(`${direction}:${name}`, id);
  if (!dup) map.set(name, id);
}

/**
 * Parameter pins (D36): the directed features of every action node, own and inherited. One the diagram stores (a node of the
 * feature under the action) becomes the pin; the others are drawn from the model with ids that start with `pin:`.
 */
function addPins(nodes: VmNode[], resolution: Resolution, index: ModelReader, readOnly?: (uri: string) => string | undefined): Map<string, Map<string, string>> {
  const out = new Map<string, Map<string, string>>();
  const byId = new Map(nodes.map((n) => [n.id, n] as const));
  for (const n of [...nodes]) {
    if (n.shape !== "action" || !n.resolved) continue;
    const el = resolution.get(n.id);
    if (!el) continue;
    const directed: { member: Element; from?: Element }[] = [
      ...el.members.filter((m) => m.direction && m.isUsage && m.name !== undefined).map((member) => ({ member })),
      ...inheritedMembers(index, el).filter((m) => m.member.direction && m.member.name !== undefined).map((m) => ({ member: m.member, from: m.declaredIn })),
    ];
    const directions = new Map<string, Set<string>>();
    for (const { member } of directed) directions.set(member.name!, (directions.get(member.name!) ?? new Set()).add(member.direction!));
    for (const { member, from } of directed) {
      const type = member.types.join(", ");
      const pin = { direction: member.direction!, ...(member.qualifiedName !== undefined ? { qualifiedName: member.qualifiedName } : {}), ...(type ? { type, shownType: typedOnly(member, index).slice(3) } : {}) };
      const tooltip = `${member.direction} ${member.name}${type ? ` : ${type}` : ""}${member.multiplicity ? ` ${member.multiplicity}` : ""}${from ? ` (inherited from ${from.name ?? from.kind})` : ""}`;
      // Pins belong to their action: two usages of one definition each get their own.
      const mine = out.get(n.id) ?? out.set(n.id, new Map()).get(n.id)!;
      const existing = nodes.find((x) => x.parent === n.id && resolution.get(x.id) === member);
      const dup = directions.get(member.name!)!.size > 1;
      if (existing) {
        setPin(mine, member.name!, member.direction!, existing.id, dup);
        existing.shape = "port";
        existing.attachedTo = n.id;
        delete existing.parent;
        existing.label = member.name!;
        existing.pin = pin;
        existing.tooltip = tooltip;
        delete existing.keyword;
        continue;
      }
      // A name with two directions (an `in` and an `out`) gets the direction in its id, so both pins exist; other names keep `pin:<node>:<name>` (#956).
      const id = dup ? `pin:${n.id}:${member.direction}:${member.name}` : `pin:${n.id}:${member.name}`;
      // Two supertypes that declare the same parameter give one pin.
      if (byId.has(id)) continue;
      const vm: VmNode = { id, shape: "port", label: member.name!, resolved: true, attachedTo: n.id, pin, tooltip, ...(from ? { inherited: { from: from.qualifiedName ?? from.name ?? "" } } : {}) };
      const blocked = readOnly?.(member.uri);
      vm.props = {
        kind: member.kind,
        isUsage: member.isUsage,
        ...(member.qualifiedName !== undefined ? { qualifiedName: member.qualifiedName } : {}),
        ...(member.name !== undefined ? { name: member.name } : {}),
        ...(member.shortName !== undefined ? { shortName: member.shortName } : {}),
        ...(member.types.length ? { type: member.types.join(", ") } : {}),
        ...(member.multiplicity !== undefined ? { multiplicity: member.multiplicity } : {}),
        ...(member.documentation !== undefined ? { documentation: unescapeTerminator(member.documentation) } : {}),
        ...(isLibraryUri(member.uri) ? { locked: "library" as const } : from ? { locked: "inherited" as const } : blocked ? { locked: "readonly" as const, lockedReason: blocked } : {}),
      };
      nodes.push(vm);
      byId.set(vm.id, vm);
      setPin(mine, member.name!, member.direction!, vm.id, dup);
    }
  }
  return out;
}

/**
 * The performer of an action (D223): the part usage that owns its `perform action`, with the path through the part usages that own it
 * (`part0.part1`) and its type. Undefined for an action nobody performs (owned by an action, a definition or a package).
 */
export function performerOf(el: Element, index: ModelReader): NodeVmPerformer | undefined {
  const owner = el.owner;
  if (!owner || !owner.isUsage || !/(^|\s)(part|item|actor|occurrence|individual)$/.test(owner.kind) || owner.name === undefined) return undefined;
  const names: string[] = [];
  for (let o: Element | undefined = owner; o?.isUsage && /(^|\s)(part|item|actor|occurrence|individual)$/.test(o.kind) && o.name !== undefined && names.length < 50; o = o.owner) names.unshift(o.name);
  const type = owner.types[0];
  return { id: owner.qualifiedName ?? names.join("."), path: names.join("."), ...(type ? { type: markIn(index, owner, type, owner.typeNames[0]) } : {}) };
}
type NodeVmPerformer = NonNullable<VmNode["performer"]>;

/** `readOnly` tells why an element's document must not be edited (see `ModelService.blockedReason`). */
export function buildViewModel(fullDoc: DiagramDocument, resolution: Resolution, index: ModelReader, readOnly?: (uri: string) => string | undefined, elementOfId?: IdResolver): ViewModel {
  // An applied aspect (D49) shows only the nodes it lists, and the lines among them.
  const doc = visibleDocument(fullDoc);
  const nodeOfElement = new Map<Element, string>();
  for (const n of doc.nodes) {
    const el = resolution.get(n.id);
    if (el && !nodeOfElement.has(el)) nodeOfElement.set(el, n.id);
  }
  const shown = new Set(nodeOfElement.keys());
  const general = doc.kind === "general";

  // What a use case (usage) inherits stands beside its oval, not in it: the oval's node is its container all the same.
  const oval = general ? doc.nodes.find((n) => n.ref === doc.root && resolution.get(n.id)?.kind === "use case") : undefined;
  const ovalEl = oval && resolution.get(oval.id);
  /** The node of the element that owns `el`, or of the use case at the root that inherits it. */
  const ownerNode = (el: Element): string | undefined => (el.owner && nodeOfElement.get(el.owner)) ?? (ovalEl && el.isUsage && inheritedFrom(index, el, ovalEl) ? oval!.id : undefined);
  /** Per node id: the declaring element when the node's feature is inherited by its container, or lies beneath such a node. */
  const inheritedBy = new Map<string, string | undefined>();
  const byNodeId = new Map(doc.nodes.map((x) => [x.id, x] as const));
  const inheritedOf = (n: DiagramNode, depth = 0): string | undefined => {
    if (inheritedBy.has(n.id)) return inheritedBy.get(n.id);
    inheritedBy.set(n.id, undefined);
    const el = resolution.get(n.id);
    if (!el || depth > 50) return undefined;
    const containerId = n.parent ?? ownerNode(el);
    const containerEl = containerId !== undefined ? resolution.get(containerId) : undefined;
    const direct = containerEl ? inheritedFrom(index, el, containerEl) : undefined;
    const container = containerId !== undefined ? byNodeId.get(containerId) : undefined;
    const from = direct ? (direct.qualifiedName ?? direct.name ?? "") : container ? inheritedOf(container, depth + 1) : undefined;
    inheritedBy.set(n.id, from);
    return from;
  };

  // Fading a container fades what is nested in it too (D111).
  const fadedWithAncestors = (n: DiagramNode): boolean => {
    for (let c: DiagramNode | undefined = n, i = 0; c && i < 100; c = c.parent !== undefined ? byNodeId.get(c.parent) : undefined, i++) if (isFlagged(c, "faded")) return true;
    return false;
  };

  const hiddenRoot = doc.kind === "sequence" ? doc.nodes.find((n) => n.ref === doc.root)?.id : undefined;
  const nodes: VmNode[] = doc.nodes.filter((n) => n.id !== hiddenRoot).map((n) => {
    const el = resolution.get(n.id);
    const geometry: NonNullable<VmNode["geometry"]> = {};
    for (const k of ["x", "y", "w", "h"] as const) if (typeof n[k] === "number") geometry[k] = n[k];
    const out: VmNode = { id: n.id, shape: "unresolved", label: "", resolved: !!el, ...(fadedWithAncestors(n) ? { faded: true } : {}), ...(isFlagged(n, "pinned") ? { pinned: true } : {}), ...(isFlagged(n, "placed") ? { placed: true } : {}) };
    const ns = nodeStyleOf(n);
    if (Object.keys(ns).length) out.style = ns;
    if (Object.keys(geometry).length) out.geometry = geometry;
    if (!el) {
      out.unresolvedRef = referenceText(n);
      const why = n.ref !== undefined ? index.explainMissing?.(n.ref) : undefined;
      if (why) out.tooltip = why;
      out.label = n.ref !== undefined ? (n.ref.split("::").pop() ?? n.ref) : (n.locator?.kind ?? "?");
      if (n.parent !== undefined) out.parent = n.parent;
      return out;
    }
    let shape = shapeOf(el, doc.kind);
    // A port whose owner is not on the diagram has nothing to sit on: draw a small labelled box instead.
    const portOwner = n.parent ?? (el.owner ? nodeOfElement.get(el.owner) : undefined);
    if (shape === "port" && (portOwner === undefined || !doc.nodes.some((x) => x.id === portOwner))) shape = "usage";
    out.shape = shape;
    out.label = labelOf(el, shape, index);
    if (shape === "lifeline" && out.label === "(unnamed)") out.label = participantLabel(el);
    const portion = portionOf(index, el);
    if (!isPackage(el)) out.keyword = `«${isVariation(index, el) ? "variation " : isVariant(index, el) && el.kind !== "variant" ? "variant " : ""}${portion !== undefined && portion !== el.kind ? `${portion} ` : ""}${el.kind}»`;
    // A timeslice or snapshot is drawn with a dashed border (D113).
    if (portion !== undefined) out.dashed = true;
    if (shape === "start" || shape === "done" || shape === "fork" || shape === "decision") { out.variant = el.kind; delete out.keyword; }
    if (shape === "lifeline") delete out.keyword;
    // A DoDAF diagram shows the DoDAF tag as the keyword; an untagged definition holding other nodes (scaffolding) shows none.
    if (doc.dodaf === true && out.keyword !== undefined) {
      const tag = dodafTag(index, el);
      if (tag) out.keyword = `«${tag}»`;
      else if (["part def", "item def", "port def"].includes(el.kind) && doc.nodes.some((x) => x.parent === n.id)) delete out.keyword;
    }
    if (shape === "state") {
      const acts = stateActions(index, el);
      const lines = acts.map((a) => `${a.kind} / ${markActionTypes(a.text, (n) => index.resolve(n, el)?.qualifiedName)}`);
      // A row selects its action (#1041); an action of an inherited state is inherited too.
      if (lines.length) out.compartments = [{ title: "", lines, ...rowsField(acts.map((a) => rowFor(a.element, index, inheritedOf(n) !== undefined, readOnly))) }];
    }
    // The first `doc` of the element (D35), shown unescaped; control nodes, pseudostates, pins and lifelines have no room for it.
    const docText = el.documentation !== undefined ? unescapeTerminator(el.documentation) : undefined;
    const hidden = hiddenCompartments(n);
    const titles: string[] = [];
    if (docText && showsDescriptions(doc) && DOC_SHAPES.has(shape)) {
      titles.push("doc");
      if (!hidden.includes("doc")) out.doc = docText;
    }
    const fromName = inheritedOf(n);
    // A state lists its entry, do and exit actions (kept for the menu) and its transitions in a transitions compartment (D115).
    if (shape === "state") {
      const acts = stateActions(index, el);
      out.stateActions = acts.map((a) => a.kind);
      const trs = analyze(index, el).transitions;
      // A transition drawn as a line of this diagram is not listed again; one without a line stays in the list.
      // The lines at inherited nodes are left out when the diagram hides those (`withoutInherited`).
      const gone = (id: string): boolean => { const x = byNodeId.get(id); return hidesInherited(doc) && x !== undefined && inheritedOf(x) !== undefined; };
      const undrawn = trs.filter((t) => !doc.edges.some((e) => resolution.get(e.id) === t.statement && !gone(e.source) && !gone(e.target)));
      if (undrawn.length) {
        titles.push("transitions");
        if (!hidden.includes("transitions")) {
          const lines = undrawn.map((t0) => triggerMarked(t0, index, el)).map((t) => `${t.source.name ?? t.source.kind} \u2192 ${t.target.name ?? t.target.kind}${transitionLabel(undefined, t) ? `: ${transitionLabel(undefined, t)}` : ""}`);
          out.compartments = [...(out.compartments ?? []), { title: "transitions", lines, ...rowsField(undrawn.map((t) => rowFor(t.statement, index, inheritedOf(n) !== undefined, readOnly))) }];
        }
      }
    }
    // An action lists its item usages (`in item parcel : Parcel`), own and inherited, in an items compartment (D113).
    if (shape === "action" && !general) {
      // A parameter is drawn as a pin of an Action Flow view (`addPins`): its pin is its entry, so the list does not repeat it.
      const pinned = doc.kind === "actionFlow";
      const own = el.members.filter((m) => m.isUsage && m.kind === "item" && m.name !== undefined && !(pinned && m.direction));
      const inh = inheritedMembers(index, el).filter((m) => m.member.kind === "item" && m.member.name !== undefined && !(pinned && m.member.direction));
      if (own.length || inh.length) {
        titles.push("items");
        if (!hidden.includes("items")) {
          const inherited: Record<number, string> = {};
          const lines = own.map((m) => directed(m) + "item " + m.name + typed(m, index));
          for (const { member, declaredIn } of inh) {
            inherited[lines.length] = declaredIn.qualifiedName ?? declaredIn.name ?? "";
            lines.push(directed(member) + "item " + member.name + typed(member, index));
          }
          out.compartments = [...(out.compartments ?? []), { title: "items", lines, ...(Object.keys(inherited).length ? { inherited } : {}), ...rowsField([...own.map((m) => rowFor(m, index, fromName !== undefined, readOnly)), ...inh.map((m) => rowFor(m.member, index, true, readOnly))]) }];
        }
      }
    }
    if (general && (shape === "definition" || shape === "usage")) {
      const c = compartmentsOf(el, shown, index, shape === "definition", fromName, doc.dodaf === true, readOnly);
      for (const x of c) titles.push(x.title);
      const kept = c.filter((x) => !hidden.includes(x.title));
      if (kept.length) out.compartments = kept;
    }
    // A requirement lists its parts (D117): `require`, `assume`, stakeholders and framed concerns, unless they are nodes of their own.
    if (shape === "requirement") {
      const c = requirementPartCompartments(el, shown, index, fromName !== undefined, readOnly);
      for (const x of c) titles.push(x.title);
      const kept = c.filter((x) => !hidden.includes(x.title));
      if (kept.length) out.compartments = [...(out.compartments ?? []), ...kept];
    }
    if (titles.length) {
      out.compartmentTitles = titles;
      const h = titles.filter((t) => hidden.includes(t));
      if (h.length) out.hiddenCompartments = h;
    }
    // A feature shown inside a usage that only inherits it (an Interconnection View of a usage shows its inherited parts and ports).
    const from = fromName;
    if (from !== undefined) out.inherited = { from };
    const blocked = readOnly?.(el.uri);
    {
      const fam = isPackage(el) ? "package" : nestFamily(el.kind);
      if (fam && (shape !== "port")) out.nest = { family: fam, movable: el.isUsage && fam !== "package" && !isLibraryUri(el.uri) && !isSynthetic(el) && !blocked && el.name !== undefined };
    }
    out.props = propsOf(el, from !== undefined, blocked);
    if (doc.kind === "actionFlow" && shape === "action") {
      const perf = performerOf(el, index);
      if (perf) out.performer = perf;
    }
    if (shape === "port") {
      if (portOwner !== undefined) out.attachedTo = portOwner;
    } else if (n.parent !== undefined && doc.kind !== "sequence") out.parent = n.parent;
    return out;
  });

  const pinsOf = doc.kind === "actionFlow" ? addPins(nodes, resolution, index, readOnly) : new Map<string, Map<string, string>>();

  const edges: VmEdge[] = [];
  const byId = new Map(doc.nodes.map((n) => [n.id, n] as const));
  /** The node for an end of a relationship: the nearest shown element along the end's name (or owners). */
  const endNode = (end: Parameters<typeof endElement>[1]): string | undefined => {
    const el = endElement(index, end, (x) => nodeOfElement.has(x));
    return el ? nodeOfElement.get(el) : undefined;
  };

  for (const e of doc.edges) {
    if (e.source === hiddenRoot || e.target === hiddenRoot) continue;
    const el = resolution.get(e.id);
    let source = e.source;
    let target = e.target;
    let style: EdgeStyle = el ? edgeStyleOf(el.kind) : "generic";
    let label: string | undefined;
    if (el) {
      const rel = relationOf(el, index);
      if (rel) {
        source = endNode(rel.source) ?? source;
        target = endNode(rel.target) ?? target;
        if (rel.kind === "flow" && el.owner) {
          // A flow runs from pin to pin: the ends are written as paths to features (`a.x`).
          const f = analyze(index, el.owner).flows.find((x) => x.statement === el);
          if (f) {
            const ownerNode = nodeOfElement.get(el.owner);
            const pinEnd = (text: string, dflt: string, role: "source" | "target"): string => flowPinEnd(text, dflt, ownerNode, (path) => endNode({ scope: el.owner!, text: path }), pinsOf, role);
            source = pinEnd(f.sourceText, source, "source");
            target = pinEnd(f.targetText, target, "target");
          }
        }
        if (rel.kind === "derivation") { style = "derivation"; label = "«derive»"; }
      }
      if (style === "satisfy" || style === "verify") label = `«${style}»`;
      else if (style === "allocation") label = "«allocate»";
      else if (style === "binding" && !el.name) label = "=";
      else if ((style === "generic" || el.kind === "interface") && el.name) label = el.name;
    }
    const out: VmEdge = { id: e.id, source, target, style, derived: false, resolved: !!el };
    if (el) {
      out.elementKind = el.kind;
      Object.assign(out, behaviorEdge(index, el));
      label = out.label ?? label;
      const blocked = isLibraryUri(el.uri) ? "Standard library content is read-only." : readOnly?.(el.uri);
      if (blocked) out.locked = blocked;
      else {
        // A line of the definition shown in a usage: changing it here would change every usage.
        for (let c = byId.get(e.source), i = 0; c && i < 50; c = c.parent !== undefined ? byId.get(c.parent) : undefined, i++) {
          const at = resolution.get(c.id);
          const from = at && inheritedFrom(index, el, at);
          if (!from) continue;
          out.locked = `This line is inherited from ${from.name ?? from.kind}; change it there, which changes every usage of ${from.name ?? from.kind}.`;
          break;
        }
      }
    }
    if (label) out.label = label;
    else if (el?.name) out.name = el.name;
    if (!el) {
      out.unresolvedRef = referenceText(e);
      out.label = out.unresolvedRef;
    }
    if (e.points?.length) out.points = e.points;
    if (e.label !== undefined) out.labelLayout = e.label;
    if (e.snap) out.snap = e.snap;
    if (e.byHand === true && out.points) out.byHand = true;
    edges.push(out);
  }

  const containment = doc.kind === "requirements" && showsContainment(doc);
  if (general || containment) {
    const have = new Set(edges.map((e) => `${e.style}\u0000${e.source}\u0000${e.target}`));
    const add = (style: EdgeStyle, source: string, target: string, label?: string, ownerRow?: string) => {
      const key = `${style}\u0000${source}\u0000${target}`;
      if (source === target || have.has(key)) return;
      have.add(key);
      edges.push({ id: `d:${style}:${source}:${target}`, source, target, style, derived: true, resolved: true, ...(label ? { label } : {}), ...(ownerRow ? { ownerRow } : {}) });
    };
    if (containment) {
      // D73: owned requirement usages drawn as separate nodes get a composition edge from their owner.
      for (const [el, id] of nodeOfElement) {
        const owner = el.owner ? nodeOfElement.get(el.owner) : undefined;
        if (el.isUsage && owner !== undefined && byId.get(id)?.parent !== owner && el.kind.includes("requirement") && el.owner!.kind.includes("requirement")) {
          add("composition", owner, id, el.name ? el.name + (el.multiplicity ? ` ${el.multiplicity}` : "") : undefined);
        }
      }
    }
    if (general) {
      // An `allocate a to b;` statement is drawn as an allocation line when both ends are nodes, wherever the statement sits (#449).
      const allocations: Element[] = [];
      const walk = (e: Element): void => {
        if (e.kind === "allocation") allocations.push(e);
        for (const m of e.members) walk(m);
      };
      for (const uri of index.uris()) if (!isLibraryUri(uri)) for (const r of index.getDocument(uri)?.model.roots ?? []) walk(r);
      const inside = (child: string, ancestor: string): boolean => {
        for (let p = byId.get(child)?.parent; p !== undefined; p = byId.get(p)?.parent) if (p === ancestor) return true;
        return false;
      };
      for (const m of allocations) {
        if (m.ends.length < 2) continue;
        const at = (t: string): string | undefined => {
          // White space inside a quoted name is part of the name (`allocate R to 'name with spaces'`).
          const c = t.replace(/('(?:[^'\\]|\\.)*')|\s+/g, (_, q: string | undefined) => q ?? "");
          const x = index.resolve(c, m) ?? (m.owner ? index.resolve(c, m.owner) : undefined);
          return x ? nodeOfElement.get(x) : undefined;
        };
        const a = at(m.ends[0]!);
        const b = at(m.ends[1]!);
        // A line into the container that already holds the source would run along its frame, so it is not drawn.
        if (a !== undefined && b !== undefined && !inside(a, b) && !inside(b, a)) add("allocation", a, b, "«allocate»");
      }
      // `@Allocation` records keyed by element ID (D176, #731): a line from the source to the target, or to each drawn part whose @CodeRef path matches the glob.
      if (elementOfId) for (const [a, b] of allocationLines(index, allocations, nodeOfElement, elementOfId)) add("allocation", a, b, "«allocate»");
    }
    for (const [el, id] of general ? nodeOfElement : []) {
      const nodeParent = byId.get(id)?.parent;
      // D227, D228: a variant is joined to its drawn variation, a time slice or snapshot to its drawn owner, instead of a composition.
      const portion = portionOf(index, el) !== undefined;
      const lineOwner = el.owner && (portion || isVariant(index, el)) ? nodeOfElement.get(el.owner) : undefined;
      if (lineOwner !== undefined && nodeParent !== lineOwner) add(portion ? "portion" : "variant", id, lineOwner);
      if (el.isUsage && el.owner?.isDefinition && lineOwner === undefined) {
        const owner = nodeOfElement.get(el.owner);
        const useCase = USE_CASE_KINDS.has(el.owner.kind) || el.owner.kind === "use case";
        if (owner !== undefined && nodeParent !== owner && el.kind !== "include use case") {
          if (useCase && (el.kind === "actor" || el.kind === "subject")) add("association", owner, id, el.kind === "subject" ? "«subject»" : undefined);
          else add("composition", owner, id, el.name ? el.name + (el.multiplicity ? ` ${el.multiplicity}` : "") : undefined);
        }
      }
      if (el.isUsage && el.owner && USE_CASE_KINDS.has(el.owner.kind) && (el.kind === "actor" || el.kind === "subject") && (!el.owner.isDefinition || !nodeOfElement.has(el.owner))) {
        const owner = ownerNode(el);
        if (owner !== undefined && nodeParent !== owner) add("association", owner, id, el.kind === "subject" ? "«subject»" : undefined);
      }
      if (USE_CASE_KINDS.has(el.kind) || el.kind === "use case") {
        // `include use case x : X;`, `include x;`: the included use case is the typed definition, or the usage named.
        // D72: an `actor` usage that is not a node stands for its definition, shared by every use case that has the actor.
        // The subject first: when an actor has the same type, the one line between the two keeps its label.
        for (const m of [...el.members.filter((x) => x.kind === "subject"), ...el.members.filter((x) => x.kind === "actor")]) {
          if (!m.isUsage || nodeOfElement.has(m)) continue;
          for (const ty of m.typeNames) {
            const t = index.resolve(ty, m);
            const tid = t ? nodeOfElement.get(t) : undefined;
            // The subject is joined to its use case with the «subject» label (issue 888), as a drawn subject usage is.
            if (tid !== undefined) add("association", id, tid, m.kind === "subject" ? "«subject»" : undefined);
          }
        }
        for (const inc of el.members.filter((m) => m.kind === "include use case" || m.kind === "include")) {
          const targets = [...inc.typeNames.map((t) => index.resolve(t, inc)), ...inc.ends.map((t) => index.resolve(t.replace(/\s+/g, "").split(".")[0]!, inc))];
          // One line per include: to the included use case when it is drawn, else to the include usage's own node (#896).
          const tid = [...targets, inc].map((t) => (t ? nodeOfElement.get(t) : undefined)).find((t) => t !== undefined);
          if (tid !== undefined) add("include", id, tid, "«include»");
        }
      }
      if (el.isDefinition) {
        // Parts a definition owns that are drawn in its compartment, not as nodes: a line to the definition they are typed by (composition for a part, plain for a reference).
        for (const m of el.members) {
          // A variant is a choice and a time slice a portion, not a part: they have their own compartments (D227, D228).
          if (!m.isUsage || nodeOfElement.has(m) || !/(^|\s)(part|item)$/.test(m.kind) || isVariant(index, m) || portionOf(index, m) !== undefined) continue;
          for (const ty of m.typeNames) {
            const t = index.resolve(ty, m);
            const tid = t ? nodeOfElement.get(t) : undefined;
            if (tid === undefined) continue;
            const label = m.name ? m.name + (m.multiplicity ? ` ${m.multiplicity}` : "") : undefined;
            add(isReferenceUsage(index, m) ? "association" : "composition", id, tid, label, m.kind === "part" ? m.qualifiedName : undefined);
          }
        }
        for (const s of el.specializes) {
          const t = index.resolve(s, el);
          const tid = t ? nodeOfElement.get(t) : undefined;
          if (tid !== undefined) add("specialization", id, tid);
        }
      } else if (el.isUsage) {
        // D113: subsetting and redefinition lines between usages that are both drawn.
        for (const [list, style, label] of [[el.subsets, "subsetting", "«subsets»"], [el.redefines, "redefinition", "«redefines»"]] as const) {
          for (const r of list) {
            const t = index.resolve(r, el) ?? (el.owner ? index.resolve(r, el.owner) : undefined);
            const tid = t && t !== el ? nodeOfElement.get(t) : undefined;
            if (tid !== undefined) add(style, id, tid, label);
          }
        }
        for (const ty of el.typeNames) {
          const t = index.resolve(ty, el);
          const tid = t ? nodeOfElement.get(t) : undefined;
          if (tid !== undefined) add("typing", id, tid);
        }
      }
    }
  }
  if (doc.kind === "interconnection") {
    // Subsetting between usages drawn on an interconnection diagram (#449).
    const have = new Set(edges.map((e) => `${e.style}\u0000${e.source}\u0000${e.target}`));
    for (const [el, id] of nodeOfElement) {
      if (!el.isUsage) continue;
      for (const r of el.subsets) {
        const t = index.resolve(r, el) ?? (el.owner ? index.resolve(r, el.owner) : undefined);
        const tid = t && t !== el ? nodeOfElement.get(t) : undefined;
        const key = `subsetting\u0000${id}\u0000${tid}`;
        if (tid === undefined || have.has(key)) continue;
        have.add(key);
        edges.push({ id: `d:subsetting:${id}:${tid}`, source: id, target: tid, style: "subsetting", derived: true, resolved: true, label: "«subsets»" });
      }
    }
  }
  // Hand-edited layout of derived edges, stored by derived id; an entry whose edge is gone is ignored here and dropped on the next edge edit.
  for (const e of edges) {
    const l = e.derived ? doc.derivedEdges?.[e.id] : undefined;
    if (!l) continue;
    if (l.points?.length) e.points = l.points;
    if (l.label !== undefined) e.labelLayout = l.label;
    if (l.snap) e.snap = l.snap;
    if (l.byHand === true && e.points) e.byHand = true;
  }
  const fragments = doc.kind === "sequence" ? sequenceFragments(edges, resolution, doc) : [];
  const hiddenCount = fullDoc.nodes.filter((n) => isFlagged(n, "hidden")).length;
  // A Sequence View draws the part, occurrence or interaction that owns the lifelines as the context they sit in (#788; SysML v2 §8.2.3.9).
  const ctxEl = hiddenRoot !== undefined && showsSequenceContext(doc) ? resolution.get(hiddenRoot) : undefined;
  const context = hiddenRoot !== undefined && ctxEl ? { id: hiddenRoot, keyword: `«${ctxEl.kind}»`, label: ctxEl.name ?? doc.root.split("::").pop() ?? doc.root, ...(ctxEl.qualifiedName !== undefined ? { qualifiedName: ctxEl.qualifiedName } : {}), props: propsOf(ctxEl, false, readOnly?.(ctxEl.uri)) } : undefined;
  const options = { ...(context ? { context } : {}), ...(showsQuickHandles(doc) ? {} : { quickHandles: false as const }), ...(showsIcons(doc) ? { icons: true } : {}), ...(hidesInherited(doc) ? { hideInherited: true } : {}), ...(exposedPackage(doc) ? { expose: exposedPackage(doc)! } : {}), ...(hiddenCount ? { hiddenCount } : {}) };
  const vm: ViewModel = { kind: doc.kind, root: doc.root, nodes, edges, descriptions: showsDescriptions(doc), ...(showsLegend(doc) ? { legend: true } : {}), ...(showsContainment(doc) ? { containment: true } : {}), ...(layoutDirectionOf(doc) ? { layoutDirection: layoutDirectionOf(doc)! } : {}), ...(typeof doc.style?.layoutStrategy === "string" ? { layoutStrategy: doc.style.layoutStrategy } : {}), ...(doc.groups?.length ? { groups: doc.groups } : {}), ...(showsSwimlanes(doc) ? { swimlanes: true as const } : {}), ...(fragments.length ? { fragments } : {}), ...(frameOf(doc) ? { frame: frameOf(doc)! } : {}), ...(bannerOf(doc) ? { banner: bannerOf(doc)! } : {}), ...options };
  shortenTypeNames(vm);
  return hidesInherited(doc) ? withoutInherited(vm) : vm;
}

/** Every type that a text of the diagram shows is written by its last name (see `type-names.ts`); the tooltip and `props` keep what is written. */
function shortenTypeNames(vm: ViewModel): void {
  const short = typeNamer([
    ...vm.nodes.flatMap((n) => [n.label, n.pin?.shownType ?? "", n.performer?.type ?? "", ...(n.compartments ?? []).flatMap((c) => c.lines)]),
    ...vm.edges.map((e) => e.label ?? ""),
  ]);
  for (const n of vm.nodes) {
    n.label = short(n.label);
    for (const c of n.compartments ?? []) c.lines = c.lines.map(short);
    if (n.performer?.type !== undefined) n.performer = { ...n.performer, type: short(n.performer.type) };
    if (n.pin?.shownType !== undefined) {
      const { shownType, ...pin } = n.pin, shown = short(shownType);
      n.pin = shown === pin.type ? pin : { ...pin, shownType: shown };
    }
  }
  for (const e of vm.edges) if (e.label !== undefined) e.label = short(e.label);
}

/** The diagram without inherited members (D111): inherited nodes, what lies inside them, the lines at them and the inherited lines of compartments. */
function withoutInherited(vm: ViewModel): ViewModel {
  const gone = new Set(vm.nodes.filter((n) => n.inherited !== undefined).map((n) => n.id));
  for (let grew = true; grew;) {
    grew = false;
    for (const n of vm.nodes) if (!gone.has(n.id) && ((n.parent !== undefined && gone.has(n.parent)) || (n.attachedTo !== undefined && gone.has(n.attachedTo)))) { gone.add(n.id); grew = true; }
  }
  const nodes = vm.nodes.filter((n) => !gone.has(n.id)).map((n): VmNode => {
    if (!n.compartments?.some((c) => c.inherited)) return n;
    const compartments = n.compartments.map((c) => {
      if (!c.inherited) return c;
      const own = c.lines.map((_, i) => i).filter((i) => c.inherited![i] === undefined);
      return { title: c.title, lines: own.map((i) => c.lines[i]!), ...rowsField(own.map((i) => c.rows?.[i])) };
    }).filter((c) => c.lines.length || c.title === "");
    const { compartments: _c, ...rest } = n;
    return compartments.length ? { ...rest, compartments } : rest;
  });
  return { ...vm, nodes, edges: vm.edges.filter((e) => !gone.has(e.source) && !gone.has(e.target)) };
}
