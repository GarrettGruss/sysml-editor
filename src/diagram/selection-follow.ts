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
  private readonly pending = new Map<string, number>();
  constructor(private readonly now: () => number = Date.now, private readonly windowMs = 1500) {}

  /** The diagram is revealing the tree node `id` (undefined: the element has no tree node, nothing to expect). */
  mark(id: string | undefined): void {
    if (id !== undefined) this.pending.set(id, this.now() + this.windowMs);
  }

  /** True when the tree selection is exactly one node the diagram asked to reveal and whose echo has not arrived yet. */
  isEcho(selection: readonly { id: string }[]): boolean {
    this.expire();
    return selection.length === 1 && this.pending.has(selection[0]!.id);
  }

  /** Like isEcho, and the echo is used up: a later selection of the same node is the user's. */
  consume(selection: readonly { id: string }[]): boolean {
    if (!this.isEcho(selection)) return false;
    this.pending.delete(selection[0]!.id);
    return true;
  }

  private expire(): void {
    const t = this.now();
    for (const [id, until] of this.pending) if (t >= until) this.pending.delete(id);
  }
}
