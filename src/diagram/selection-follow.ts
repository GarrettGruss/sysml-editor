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
 * moment its reveal was asked for, not for the moment it arrives: a diagram selection made since is newer and stays.
 */
export class SelectionOrder<N extends { id: string }> {
  private clock = 0;
  private diagramAt = 0;
  private shown: Shown<N> | undefined;
  private user: Shown<N> | undefined;
  private readonly pending = new Set<Pending<N>>();

  /** Something was selected in a diagram: by the user, in its outline, or by a command. Not when it only follows the tree. */
  diagramSelected(): void {
    this.diagramAt = ++this.clock;
  }

  /** A reveal starts; `at` for one that is tried again. Give the result to `settled` when it has been answered. */
  reveal(id: string, by: RevealBy, at = this.clock): Reveal {
    const of = by === "restore" && this.shown?.nodes.some((n) => n.id === id) ? this.shown : undefined;
    const p: Pending<N> = { id, at: of?.at ?? at, by: of ? (of.by === "diagram" ? "diagram" : "other") : by === "diagram" ? "diagram" : "other", ...(of ? { of } : {}), seen: false };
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
    return [...this.pending].filter((p) => !p.seen).at(-1)?.id ?? now;
  }

  /**
   * The tree reports a selection. `follow`: the open diagrams select it too. `putBack`: the reveal was asked for before the user selected this
   * node in the tree, so the tree goes back to it.
   */
  treeSelected(nodes: readonly N[]): { follow: boolean; putBack?: N } {
    if (!nodes.length) return { follow: false };
    const r = nodes.length === 1 ? [...this.pending].find((p) => p.id === nodes[0]!.id && !p.seen) : undefined;
    if (!r) {
      this.shown = this.user = { nodes, at: ++this.clock, by: "user", followed: false };
      return { follow: true };
    }
    r.seen = true;
    if (this.user && this.user.at > r.at) {
      const last = this.user.nodes[this.user.nodes.length - 1]!;
      return last.id === r.id ? { follow: false } : { follow: false, putBack: last };
    }
    this.shown = r.of ?? { nodes, at: r.at, by: r.by, followed: false };
    return { follow: this.shown.by !== "diagram" && !this.shown.followed && r.at >= this.diagramAt };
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
