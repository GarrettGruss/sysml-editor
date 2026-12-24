/**
 * Whether a diagram selection may update the SysML Model tree selection (#170). Selecting only follows into a tree
 * that is already showing: revealing in a hidden tree would open its sidebar view, which a click, double click or
 * drag in a diagram must never do. Only Go to Definition opens a pane.
 */
export function shouldFollowInTree(o: { enabled: boolean; treeVisible: boolean; selectedNodeId: string | undefined; nodeId: string }): boolean {
  return o.enabled && o.treeVisible && o.selectedNodeId !== o.nodeId;
}

/**
 * The tree selection follows into the diagrams that are already open (D118): the node ids to select, by diagram URI.
 * `hits` are the diagrams showing the selected elements; a diagram that is not open is left alone (the tree never opens one),
 * and one whose selection already is exactly those nodes needs no message. Selection only: nothing here changes a diagram file.
 */
export function selectionForOpenDiagrams(
  hits: readonly { uri: string; itemId: string }[],
  open: ReadonlyMap<string, readonly string[]>,
): Map<string, string[]> {
  const out = new Map<string, string[]>();
  for (const h of hits) {
    if (!open.has(h.uri)) continue;
    const ids = out.get(h.uri) ?? [];
    if (!ids.includes(h.itemId)) ids.push(h.itemId);
    out.set(h.uri, ids);
  }
  for (const [uri, ids] of out) {
    const current = open.get(uri) ?? [];
    if (current.length === ids.length && ids.every((i) => current.includes(i))) out.delete(uri);
  }
  return out;
}

/** Why the extension reveals a tree node: a diagram (or the requirements editor) selected it, a refresh dropped it, or anything else (a command, the text cursor, an agent). */
export type RevealBy = "diagram" | "restore" | "other";

interface Shown<N> {
  nodes: readonly N[];
  /** Its place in the order of selections. */
  at: number;
  by: "user" | "diagram" | "other";
  /** The open diagrams selected it. */
  followed: boolean;
}

export interface Reveal {
  readonly id: string;
  readonly at: number;
}

interface Pending<N> extends Reveal {
  by: "diagram" | "other";
  /** For a restore: the selection it brings back. */
  of?: Shown<N>;
  seen: boolean;
}

/**
 * The order of the selections in the Model tree and in the diagrams (#1075): the newest one wins, whatever order the events arrive in.
 *
 * VS Code reports a tree selection without saying who made it. It delivers the event of a reveal before the reveal's answer, so an event for a
 * node whose reveal is still running is that reveal's echo, however long it takes, and any other event is the user's. An echo stands for the
 * moment its reveal was asked for, not for the moment it arrives: a selection made since, in a diagram or in the tree, is newer and stays.
 * Reveals may also be carried out in another order than they were asked for.
 */
export class SelectionOrder<N extends { id: string }> {
  private clock = 0;
  private diagramAt = 0;
  private shown: Shown<N> | undefined;
  private readonly pending = new Set<Pending<N>>();

  /** Something was selected in a diagram: by the user, in its outline, or by a command. Not when it only follows the tree. */
  diagramSelected(): void {
    this.diagramAt = ++this.clock;
  }

  /** A reveal starts; `at` for one that is tried again (it is no newer than the first try). Give the result to `settled` when it has been answered. */
  reveal(id: string, by: RevealBy, at?: number): Reveal {
    const of = by === "restore" && this.shown?.nodes.some((n) => n.id === id) ? this.shown : undefined;
    const p: Pending<N> = { id, at: of?.at ?? at ?? ++this.clock, by: of ? (of.by === "diagram" ? "diagram" : "other") : by === "diagram" ? "diagram" : "other", ...(of ? { of } : {}), seen: false };
    this.pending.add(p);
    return p;
  }

  settled(r: Reveal): void {
    const p = r as Pending<N>;
    this.pending.delete(p);
    // Two reveals of one node: the event came for this one, so the other's is still to come.
    if (!p.seen) for (const o of this.pending) if (o.id === p.id && o.seen) { o.seen = false; break; }
  }

  /** The node the tree shows once the running reveals are done; `now`: the one it shows. */
  target(now: string | undefined): string | undefined {
    const p = this.newest();
    // One older than what the tree shows changes nothing in the end, also when VS Code never answers it.
    return p && !(this.shown && this.shown.at > p.at) ? p.id : now;
  }

  /** The newest reveal (of node `id`) whose event has not come. */
  private newest(id?: string): Pending<N> | undefined {
    let r: Pending<N> | undefined;
    for (const p of this.pending) if (!p.seen && (id === undefined || p.id === id) && (!r || p.at >= r.at)) r = p;
    return r;
  }

  /**
   * The tree reports a selection. `user`: it is no echo of a reveal. `follow`: the open diagrams select it too. `putBack`: the reveal was asked
   * for before that of this node, or before the user selected it in the tree, so the tree goes back to it.
   */
  treeSelected(nodes: readonly N[]): { user: boolean; follow: boolean; putBack?: N } {
    if (!nodes.length) return { user: false, follow: false };
    const r = nodes.length === 1 ? this.newest(nodes[0]!.id) : undefined;
    if (!r) {
      this.shown = { nodes, at: ++this.clock, by: "user", followed: false };
      return { user: true, follow: true };
    }
    r.seen = true;
    if (this.shown && this.shown.at > r.at) {
      const last = this.shown.nodes[this.shown.nodes.length - 1]!;
      return { user: false, follow: false, ...(last.id === r.id ? {} : { putBack: last }) };
    }
    this.shown = r.of ?? { nodes, at: r.at, by: r.by, followed: false };
    return { user: false, follow: this.shown.by !== "diagram" && !this.shown.followed && r.at >= this.diagramAt };
  }

  /** The open diagrams found the tree's selection: bringing it back after a refresh is no reason to select it there again. */
  followed(): void {
    if (this.shown) this.shown.followed = true;
  }
}

/**
 * A tree selection the open diagrams could not follow yet (their model had not caught up). It may be followed again only
 * within a fixed window from that tree selection and a few times; later retries do not extend it.
 */
export class PendingFollow {
  private id: string | undefined;
  private until = 0;
  private tries = 0;
  constructor(private readonly now: () => number = Date.now, private readonly windowMs = 2000, private readonly maxTries = 5) {}

  /** The follow of `id` found nothing. A new id starts the window; the same id keeps the window it has. */
  missed(id: string): void {
    if (this.id !== id) {
      this.id = id;
      this.until = this.now() + this.windowMs;
      this.tries = 0;
    }
  }

  /** The node still waiting to be followed, if its window is open. */
  get pending(): string | undefined {
    if (this.id !== undefined && this.now() >= this.until) this.clear();
    return this.id;
  }

  /** Uses up one retry for `id`; false when it is no longer pending or the retries are spent (which ends it). */
  retry(id: string): boolean {
    if (this.pending !== id) return false;
    if (this.tries >= this.maxTries) { this.clear(); return false; }
    this.tries++;
    return true;
  }

  clear(): void {
    this.id = undefined;
    this.tries = 0;
  }
}
