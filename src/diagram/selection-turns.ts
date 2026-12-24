import type { Turns } from "./protocol.js";
export type { Turns };

/**
 * Who selected last, a diagram's page or the extension (#1075). Both sides select in the same drawing and their messages cross: a
 * `select` of the extension that was sent before it knew of the user's newest click must not replace that click. Each side counts
 * its own selections and says with each message how many of the other side's it had seen, so the order is known without a clock.
 * No `vscode` and no DOM: one class for each end.
 */

/** The page's end. */
export class PageTurns {
  private chosen = 0;
  private asked = 0;
  private quiet = false;

  /** Run `fn`: selections reported meanwhile are not the user's (a redraw dropped a node, the extension selected a line). */
  notByUser<T>(fn: () => T): T {
    const was = this.quiet;
    this.quiet = true;
    try { return fn(); } finally { this.quiet = was; }
  }

  /** The numbers of a `selection` message sent now. */
  report(): Turns {
    if (!this.quiet) this.chosen++;
    return { chosen: this.chosen, asked: this.asked };
  }

  /** Whether a `select` of the extension is to be obeyed: not when the user selected something after what the extension had seen. */
  accept(m: Partial<Turns>): boolean {
    if (m.asked !== undefined) this.asked = m.asked;
    return m.chosen === undefined || m.chosen >= this.chosen;
  }
}

/** The extension's end, one for each open page: a split editor has two that count apart. */
export class HostTurns {
  private chosen = 0;
  private asked = 0;

  /** The page was loaded (again): it counts from the start. */
  reset(): void {
    this.chosen = 0;
    this.asked = 0;
  }

  /** The numbers of a `select` message sent now. */
  ask(): Turns {
    return { chosen: this.chosen, asked: ++this.asked };
  }

  /**
   * What a `selection` message is: `user`, a new choice; `page`, what a redraw or a `select` left of the selection; `stale`, the same but
   * sent before the page had the extension's newest `select`, which replaces it.
   */
  receive(m: Partial<Turns>): "user" | "page" | "stale" {
    if (m.chosen === undefined || m.chosen > this.chosen) {
      this.chosen = m.chosen ?? this.chosen;
      return "user";
    }
    return (m.asked ?? this.asked) < this.asked ? "stale" : "page";
  }
}
