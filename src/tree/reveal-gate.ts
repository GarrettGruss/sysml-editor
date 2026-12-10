/**
 * Orders the Model view's programmatic reveals. A reveal waits for pending model refreshes and may try again when a
 * refresh drops its selection; by then the user or a newer reveal may have moved the selection on, and the older reveal
 * must not select its node again. Every reveal takes a ticket; a newer reveal or a user selection makes it stale.
 * Pure: no `vscode` import.
 */
export class RevealGate {
  private gen = 0;
  private inFlight = 0;

  /** Start a reveal: `current()` stays true until a newer reveal starts or `cancel` runs; call `end` when it is done. */
  begin(): { current: () => boolean; end: () => void } {
    const g = ++this.gen;
    this.inFlight++;
    let ended = false;
    return {
      current: () => g === this.gen,
      end: () => {
        if (!ended) (ended = true), this.inFlight--;
      },
    };
  }

  /** The user selected something: every reveal still running is stale. */
  cancel(): void {
    this.gen++;
  }

  /** Bumped by every reveal and cancel: a deferred selection taken at an older value is stale. */
  get generation(): number {
    return this.gen;
  }

  /** Whether a reveal is running (a selection restore must not compete with it). */
  get busy(): boolean {
    return this.inFlight > 0;
  }
}
