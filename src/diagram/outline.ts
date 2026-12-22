/**
 * The text version of a diagram (D197): its nodes nested as drawn, each with the lines that end at it, in the words of `spoken.ts`.
 * Pure: no `vscode` import, no positions and no locale, so the extension's Diagram Outline view and the web viewer's HTML outline build
 * the same list, and equal input gives equal text.
 */
import { laneNameOf } from "./lane-plan.js";
import { contextName, nodeName } from "./spoken.js";
import type { ViewModel, VmEdge, VmNode } from "./view-model.js";

export interface OutlineItem {
  /** Unique within the outline; a line that ends at two nodes is listed under both, with a different key. */
  key: string;
  /** The diagram id of the node or line, to select it. */
  id: string;
  kind: "node" | "line";
  /** What a screen reader says for the row. */
  label: string;
  /** False for a node or line the model cannot resolve. */
  resolved: boolean;
  /** Why it does not resolve, when that is known: its element belongs to a project that is not a dependency. */
  reason?: string;
  /** Lines come first, then the nodes nested in it. */
  children: OutlineItem[];
}

/** How a line reads from the node it leaves and from the node it reaches, where "<kind> to" and "<kind> from" would not say what it means. */
const VERBS: Partial<Record<VmEdge["style"], readonly [out: string, into: string]>> = {
  satisfy: ["satisfies", "satisfied by"], verify: ["verifies", "verified by"], derivation: ["derived from", "has derived requirement"],
  typing: ["typed by", "type of"], specialization: ["specializes", "specialized by"], subsetting: ["subsets", "subset by"],
  redefinition: ["redefines", "redefined by"], include: ["includes", "included by"], allocation: ["allocated to", "allocated from"],
};
/** Lines drawn without a direction: the same words from both ends. */
const UNDIRECTED: ReadonlySet<VmEdge["style"]> = new Set(["connection", "interface", "binding", "association"]);

const listed = (parts: readonly (string | undefined)[]): string => parts.filter((p) => p).join(", ");

/** The kind and label of a line, and what is said after its other end: a guard, a trigger, an effect. */
function lineWords(e: VmEdge): { head: string; name: string; tail: string } {
  const kind = e.style === "generic" ? e.elementKind ?? "relationship" : e.reply ? "reply" : e.style === "succession-flow" ? "succession flow" : e.style;
  let name = e.label ?? e.name ?? "", tail = "";
  if (e.style === "transition" && e.transition) {
    const { trigger, guard, effect } = e.transition;
    const body = Boolean(trigger || guard || effect);
    // The label is `name: trigger [guard] / effect`; only the name is not among the parts.
    name = body ? /^('[^']*'|[^\s:]+): /.exec(name)?.[1] ?? "" : name;
    tail = listed([trigger && `on ${trigger}`, guard && `if ${guard}`, effect && `do ${effect}`]);
  } else if (e.style === "succession") {
    const guard = /^\[(.*)\]$/s.exec(name)?.[1];
    if (guard !== undefined) { name = ""; tail = guard === "else" ? "else" : `if ${guard}`; }
  } else if (name === "=" || (VERBS[e.style] && /^«.*»$/.test(name))) name = ""; // the drawing's keyword repeats the kind
  else name = name.replace(/[«»]/g, "");
  return { head: `${kind}${name ? ` ${name}` : ""}`, name, tail };
}

/** A port as an end of a line: "port p1", or "input order" for a parameter pin. */
function portName(p: VmNode): string {
  const name = p.props?.name || p.label;
  const d = p.pin?.direction;
  return `${d === "in" ? "input" : d === "out" ? "output" : d === "inout" ? "input and output" : "port"} ${name}`.trim();
}

class Builder {
  private readonly nodes: ReadonlyMap<string, VmNode>;
  private readonly seen = new Map<string, number>();
  /** Message id to the guard of its alternative. */
  private readonly branch = new Map<string, string>();
  readonly messages: VmEdge[];

  constructor(private readonly vm: ViewModel) {
    this.nodes = new Map(vm.nodes.map((n) => [n.id, n]));
    for (const n of vm.nodes) this.seen.set(this.plain(n), (this.seen.get(this.plain(n)) ?? 0) + 1);
    for (const f of vm.fragments ?? []) for (const b of f.branches) for (const id of b.edges) this.branch.set(id, b.guard);
    this.messages = vm.kind === "sequence" ? vm.edges.filter((e) => e.order !== undefined).sort((a, b) => a.order! - b.order!) : [];
  }

  private plain(n: VmNode): string { return n.props?.name || n.label || nodeName(n); }

  /** The node a line end belongs to: a port's owner, else the node itself. */
  private host(n: VmNode): VmNode { return (n.attachedTo !== undefined && this.nodes.get(n.attachedTo)) || n; }

  /** The name of a line's end, with its container when another node of the diagram has the same name. */
  private endName(n: VmNode | undefined): string {
    if (!n) return "an element that is not shown";
    const host = this.host(n);
    if (host !== n) return `${portName(n)} of ${this.endName(host)}`;
    const parent = n.parent !== undefined ? this.nodes.get(n.parent) : undefined;
    return this.seen.get(this.plain(n))! > 1 && parent ? `${this.plain(n)} in ${this.plain(parent)}` : this.plain(n);
  }

  nodeLabel(n: VmNode): string {
    const lane = n.pin ? undefined : laneNameOf(this.vm, n.id);
    const text = n.pin ? `${portName(n)}${n.pin.type ? ` : ${n.pin.shownType ?? n.pin.type}` : ""}${n.props?.multiplicity ? ` ${n.props.multiplicity}` : ""}` : `${nodeName(n)}${lane ? ` in ${lane}` : ""}`;
    return n.faded ? `${text}, faded` : text;
  }

  /** What only a message has: its alternative, and that the model does not fix its place in the order. */
  private messageTail(e: VmEdge): string {
    const guard = this.branch.get(e.id);
    return listed([guard !== undefined ? (guard === "else" ? "else" : `if ${guard}`) : undefined, e.unordered ? "order not fixed" : undefined]);
  }

  /** A message in the list of all messages: "2. message pickGoods : Shipment from shop to warehouse". */
  messageLabel(e: VmEdge, index: number): string {
    return `${index + 1}. ${listed([`${lineWords(e).head} from ${this.endName(this.nodes.get(e.source))} to ${this.endName(this.nodes.get(e.target))}`, this.messageTail(e)])}`;
  }

  /** A line as said under `host`, which it leaves (`out`) or reaches: the other end, and the port at this end. */
  lineLabel(e: VmEdge, host: VmNode, out: boolean): string {
    const { head, name, tail } = lineWords(e);
    const near = this.nodes.get(out ? e.source : e.target), far = this.nodes.get(out ? e.target : e.source);
    const self = far !== undefined && this.host(far) === host;
    const other = self ? (far === host ? "itself" : `its own ${portName(far)}`) : this.endName(far);
    const verb = VERBS[e.style]?.[out ? 0 : 1];
    const text = `${verb ?? `${head} ${out || UNDIRECTED.has(e.style) ? "to" : "from"}`} ${other}${near && near !== host ? ` via ${portName(near)}` : ""}`;
    return listed([text, verb && name ? `named ${name}` : undefined, tail, this.messageTail(e)]);
  }

  /** The nodes a line is listed under: both ends, or one when both ends are at the same node. */
  hosts(e: VmEdge): { host: VmNode; out: boolean }[] {
    const s = this.nodes.get(e.source), t = this.nodes.get(e.target);
    const from = s && this.host(s), to = t && this.host(t);
    return [...(from ? [{ host: from, out: true }] : []), ...(to && to !== from ? [{ host: to, out: false }] : [])];
  }

  /**
   * Siblings of an Action Flow or State Transition view in the order the flow reaches them: a node comes after those that lead to it,
   * and a loop is entered at the first node already reached. Other views keep the order of the diagram.
   */
  inFlowOrder(list: readonly VmNode[]): VmNode[] {
    const left = new Map(list.map((n) => [n.id, 0])), next = new Map<string, Set<string>>();
    for (const e of this.vm.edges) {
      if ((e.style !== "succession" && e.style !== "succession-flow" && e.style !== "transition") || e.source === e.target || !left.has(e.source) || !left.has(e.target)) continue;
      const to = next.get(e.source) ?? next.set(e.source, new Set()).get(e.source)!;
      if (!to.has(e.target)) { to.add(e.target); left.set(e.target, left.get(e.target)! + 1); }
    }
    const waiting = [...list], reached = new Set<string>(), out: VmNode[] = [];
    while (waiting.length) {
      const pick = [
        waiting.findIndex((n) => n.shape === "start"),
        waiting.findIndex((n) => reached.has(n.id) && left.get(n.id) === 0),
        waiting.findIndex((n) => reached.has(n.id)),
        waiting.findIndex((n) => left.get(n.id) === 0),
        0,
      ].find((i) => i >= 0)!;
      const [n] = waiting.splice(pick, 1);
      out.push(n!);
      for (const id of next.get(n!.id) ?? []) { reached.add(id); left.set(id, left.get(id)! - 1); }
    }
    return out;
  }
}

/**
 * The outline of a diagram: top-level nodes, each with its lines and the nodes nested in it. A Sequence View starts with all its messages
 * in time order, inside the row of the element that owns the lifelines when the diagram draws it.
 */
export function buildOutline(vm: ViewModel | undefined): OutlineItem[] {
  if (!vm) return [];
  const b = new Builder(vm);
  const items = new Map<string, OutlineItem>();
  for (const n of vm.nodes) items.set(n.id, { key: n.id, id: n.id, kind: "node", label: b.nodeLabel(n), resolved: n.resolved, ...(!n.resolved && n.tooltip ? { reason: n.tooltip } : {}), children: [] });
  const line = (e: VmEdge, key: string, label: string): OutlineItem => ({ key, id: e.id, kind: "line", label, resolved: e.resolved, children: [] });
  const numbered = new Set(b.messages);
  for (const e of [...b.messages, ...vm.edges.filter((x) => !numbered.has(x))])
    for (const { host, out } of b.hosts(e)) items.get(host.id)!.children.push(line(e, `${e.id}@${host.id}`, b.lineLabel(e, host, out)));
  // A port belongs to its owner; a node whose container is not drawn stands at the top.
  const nested = new Map<string | undefined, VmNode[]>();
  for (const n of vm.nodes) {
    const owner = n.attachedTo ?? n.parent;
    const at = owner !== undefined && owner !== n.id && items.has(owner) ? owner : undefined;
    const list = nested.get(at);
    if (list) list.push(n); else nested.set(at, [n]);
  }
  const flows = vm.kind === "actionFlow" || vm.kind === "stateTransition";
  const rows = (list: readonly VmNode[]): OutlineItem[] => (flows ? b.inFlowOrder(list) : list).map((n) => items.get(n.id)!);
  for (const [owner, list] of nested) if (owner !== undefined) items.get(owner)!.children.push(...rows(list));
  const roots = [...b.messages.map((e, i) => line(e, e.id, b.messageLabel(e, i))), ...rows(nested.get(undefined) ?? [])];
  return vm.context ? [{ key: vm.context.id, id: vm.context.id, kind: "node", label: contextName(vm.context), resolved: true, children: roots }] : roots;
}

/** Number of different elements and lines, for a summary ("12 elements, 9 lines"). */
export function outlineCounts(items: readonly OutlineItem[]): { nodes: number; lines: number } {
  const seen = new Set<string>();
  let nodes = 0;
  const walk = (list: readonly OutlineItem[]): void => {
    for (const i of list) {
      if (i.kind === "node") nodes++; else seen.add(i.id);
      walk(i.children);
    }
  };
  walk(items);
  return { nodes, lines: seen.size };
}
