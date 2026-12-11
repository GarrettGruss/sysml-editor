import type { LogFields } from "../logger.js";

/** Milestones of a diagram open, in the order they normally happen. */
export type OpenMilestone = "model" | "resolved" | "posted";

/**
 * Splits the time from the open request to the webview's `ready` into phases (D104). Each milestone ends the phase that
 * led up to it; the rest, up to `ready`, is `webview_ms`. A milestone reached after `ready` is not counted, and the phases
 * always sum to `total_ms`. `vscode`-free so the line format can be unit tested.
 */
export class OpenPhases {
  private readonly marks = new Map<OpenMilestone, number>();
  private readonly t0: number;
  private lag = 0;
  private readonly notes: Record<string, number> = {};
  private timer?: ReturnType<typeof setInterval>;

  /** `monitor` samples the event loop while the open is pending: `lag_ms` is the longest delay of a 20 ms timer, so a host busy with other work shows up as lag, not as a slow open path. */
  constructor(private readonly now: () => number = () => performance.now(), monitor = false) {
    this.t0 = now();
    if (monitor) {
      let last = now();
      this.timer = setInterval(() => { const t = now(); this.lag = Math.max(this.lag, t - last - 20); last = t; }, 20);
      this.timer.unref?.();
    }
  }

  /** Records a milestone once; later calls are ignored. */
  mark(m: OpenMilestone): void { if (!this.marks.has(m)) this.marks.set(m, this.now()); }
  /** A figure measured elsewhere (the server's time for the diagram) that goes into the line as it is. */
  note(key: string, value: number): void { this.notes[key] = value; }
  has(m: OpenMilestone): boolean { return this.marks.has(m); }
  /** Milliseconds since the open request. */
  elapsed(): number { return Math.round(this.now() - this.t0); }

  /** The fields of the `webview-ready` line. */
  fields(): LogFields {
    // Called once, at `ready`: it also stops the sampling.
    const end = this.now();
    let prev = this.t0;
    const out: Record<string, number> = {};
    const names: [OpenMilestone, string][] = [["model", "model_ms"], ["resolved", "resolve_ms"], ["posted", "post_ms"]];
    for (const [m, key] of names) {
      const t = this.marks.get(m);
      out[key] = t !== undefined && t <= end ? Math.round(t - prev) : 0;
      if (t !== undefined && t <= end) prev = t;
    }
    // Rounded from the exact total so the parts add up to it.
    const total = Math.round(end - this.t0);
    const parts = out.model_ms! + out.resolve_ms! + out.post_ms!;
    out.webview_ms = total - parts;
    out.total_ms = total;
    Object.assign(out, this.notes);
    if (this.timer) { clearInterval(this.timer); this.timer = undefined; out.lag_ms = Math.max(0, Math.round(this.lag)); }
    return out;
  }
}
