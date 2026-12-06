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
 * A tree selection that a diagram selection itself caused must not bounce back into the diagram. Only the one node the diagram
 * just revealed counts, and only for `windowMs`; any other tree selection (a click, a reveal from elsewhere) follows at once.
 */
export class DiagramDrivenGuard {
  private driven: { id: string; until: number } | undefined;
  constructor(private readonly now: () => number = Date.now, private readonly windowMs = 1500) {}

  /** The diagram is revealing the tree node `id` (undefined: the element has no tree node). */
  mark(id: string | undefined): void {
    this.driven = id === undefined ? undefined : { id, until: this.now() + this.windowMs };
  }

  /** True when the tree selection is exactly the node the diagram just revealed. */
  isEcho(selection: readonly { id: string }[]): boolean {
    const d = this.driven;
    return d !== undefined && this.now() < d.until && selection.length === 1 && selection[0]!.id === d.id;
  }
}
