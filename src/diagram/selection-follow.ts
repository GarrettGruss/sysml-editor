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

/**
 * A tree selection that a diagram selection itself caused must not bounce back into the diagram. Each reveal the diagram asks
 * for is remembered until its echo arrives (or `windowMs` passes); any other tree selection (a click, a reveal from elsewhere)
 * follows at once. Several reveals can be in flight: Tab, Shift+Tab and Ctrl+A in quick succession each reveal a node, and the
 * echo of an earlier one can arrive after a later one was asked for. Remembering only the newest let that late echo through,
 * which re-selected one node in the diagram after Ctrl+A had selected all, or after Escape had cleared it.
 */
export class DiagramDrivenGuard {
  /**
   * Per tree node: the echoes still expected and the reveals still in flight. The same node can be revealed twice before
   * either echo arrives (Tab, Tab, Shift+Tab come back to it), and each reveal that changes the selection has its own echo:
   * one entry per id let the second echo through, which re-selected that one node after Ctrl+A had selected all.
   */
  private readonly pending = new Map<string, { echoes: number; inflight: number; until: number }>();
  constructor(private readonly now: () => number = Date.now, private readonly windowMs = 1500) {}

  /** The diagram is revealing the tree node `id` (undefined: the element has no tree node, nothing to expect). */
  mark(id: string | undefined): void {
    if (id === undefined) return;
    this.expire();
    const e = this.pending.get(id) ?? { echoes: 0, inflight: 0, until: 0 };
    e.echoes++;
    e.inflight++;
    e.until = this.now() + this.windowMs;
    this.pending.set(id, e);
  }

  /**
   * One reveal of `id` finished (resolved or failed). VS Code delivers the selection event before the reveal's answer, so its
   * echo has arrived by now. While another reveal of the same node is still in flight its echo is still expected, so the
   * entry stays. When the last one settles: if the tree shows `id` selected, every echo was delivered (and used up) or will
   * never come, so nothing is left to ignore; otherwise keep the entry only for a short grace. A slow reveal (longer than the
   * window) no longer lets its echo through, and a reveal whose echo never comes does not swallow a later user selection.
   */
  settled(id: string | undefined, graceMs = 200, selectedNow = false): void {
    this.expire();
    const e = id === undefined ? undefined : this.pending.get(id);
    if (!e) return;
    e.inflight = Math.max(0, e.inflight - 1);
    if (e.inflight > 0) return;
    if (selectedNow) this.pending.delete(id!);
    else e.until = this.now() + graceMs;
  }

  /** True when the tree selection is exactly one node the diagram asked to reveal and whose echo has not arrived yet. */
  isEcho(selection: readonly { id: string }[]): boolean {
    this.expire();
    return selection.length === 1 && (this.pending.get(selection[0]!.id)?.echoes ?? 0) > 0;
  }

  /** Like isEcho, and one echo is used up: once all are, a later selection of the same node is the user's. */
  consume(selection: readonly { id: string }[]): boolean {
    if (!this.isEcho(selection)) return false;
    const id = selection[0]!.id;
    const e = this.pending.get(id)!;
    e.echoes--;
    if (e.echoes === 0 && e.inflight === 0) this.pending.delete(id);
    return true;
  }

  private expire(): void {
    const t = this.now();
    for (const [id, e] of this.pending) if (t >= e.until) this.pending.delete(id);
  }
}

/**
 * A tree selection the tree itself restored after a refresh dropped it is ignored only when the open diagrams were already
 * following that node: then following it again could only undo a diagram selection made since. A node they never followed
 * (its selection was swallowed, found nothing yet, or came while a restore of it was in flight) follows, otherwise the user's
 * selection never reaches the open diagram and a reveal of the now selected node is a no-op that cannot repair it.
 */
export function ignoreRestoredSelection(o: { restoredEcho: boolean; selection: readonly { id: string }[]; followedId: string | undefined }): boolean {
  return o.restoredEcho && o.selection.length === 1 && o.selection[0]!.id === o.followedId;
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
