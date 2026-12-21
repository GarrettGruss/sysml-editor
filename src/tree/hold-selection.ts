/**
 * Keeps a reveal applied while the tree refreshes (#776). VS Code drops a reveal made during a refresh and reports
 * nothing, so an event-driven retry never fires. This polls instead: it reveals again, once the tree has been quiet
 * for `quietMs`, until the node is selected, the user selected something else, or `maxMs` has passed.
 * No `vscode` import, so it can be unit tested.
 */
export interface HoldSelectionDeps {
  /** True when the wanted node is the tree's selection. */
  isSelected(): boolean;
  /** True when the user selected anything else since (another tree node, a diagram, the requirements editor or a text editor); stop then. */
  moved(): boolean;
  /** True when this hold was cancelled: a newer reveal superseded it or the provider was disposed. Checked first. */
  cancelled(): boolean;
  /** True when the node can still be shown (not hidden by the filter). */
  canShow(): boolean;
  /** Time of the last tree refresh. */
  changedAt(): number;
  reveal(): Promise<void>;
  /**
   * Called once, after `recoverAfter` reveals that resolved without the node getting selected: VS Code answered from children it
   * fetched before the node existed (a dropped targeted refresh) and a reveal into them is a silent no-op for ever. Refresh the tree.
   */
  recover?(): void;
  recoverAfter?: number;
  now(): number;
  sleep(ms: number): Promise<void>;
  quietMs?: number;
  pollMs?: number;
  maxMs?: number;
}

/** Resolves true when the node ended up selected. */
export async function holdSelection(d: HoldSelectionDeps): Promise<boolean> {
  const quietMs = d.quietMs ?? 300;
  const pollMs = d.pollMs ?? 100;
  const end = d.now() + (d.maxMs ?? 10000);
  let revealedAt = -Infinity;
  let reveals = 0;
  let recovered = false;
  while (d.now() < end) {
    if (d.cancelled()) return false;
    if (d.isSelected()) {
      // A refresh after the selection can drop it again: confirm it held through a quiet period.
      if (d.now() - d.changedAt() >= quietMs) return true;
    } else if (d.moved() || !d.canShow()) {
      return false;
    } else if (d.now() - d.changedAt() >= quietMs && d.now() - revealedAt >= quietMs) {
      revealedAt = d.now();
      await d.reveal();
      reveals++;
      if (!recovered && d.recover && reveals >= (d.recoverAfter ?? 3) && !d.isSelected()) {
        recovered = true;
        d.recover();
      }
    }
    await d.sleep(pollMs);
  }
  return !d.cancelled() && d.isSelected();
}
