/**
 * The line crossings the diagram webview last measured for each diagram (D148). The host routes nothing: the webview counts
 * crossings from its routed paths and posts them, and the lint and the agent tools read them here. No `vscode` import.
 */
import type { BarSummary, CrossingPair, IntentFailureReport } from "./protocol.js";

export interface CrossingMeasure {
  count: number;
  pairs: CrossingPair[];
  /** The routing intents the auto-routed lines fail (#682). */
  intents?: IntentFailureReport[];
  /** The bar problems of the drawing (D217). */
  bar?: BarSummary;
}

const MAX_PAIRS = 200;

class CrossingStore {
  private readonly byUri = new Map<string, CrossingMeasure>();
  private readonly listeners = new Set<(uri: string) => void>();

  set(uri: string, count: number, pairs: readonly CrossingPair[], intents: readonly IntentFailureReport[] = [], bar?: BarSummary): void {
    const next: CrossingMeasure & { intents: IntentFailureReport[] } = { count: Math.max(0, Math.floor(count)), pairs: pairs.slice(0, MAX_PAIRS), intents: intents.slice(0, MAX_PAIRS), ...(bar ? { bar } : {}) };
    const was = this.byUri.get(uri);
    this.byUri.set(uri, next);
    if (!was || was.count !== next.count || was.pairs.some((p, i) => p.aId !== next.pairs[i]?.aId || p.bId !== next.pairs[i]?.bId) || JSON.stringify(was.bar) !== JSON.stringify(next.bar) || (was.intents?.length ?? 0) !== next.intents.length || (was.intents ?? []).some((f, i) => f.edge !== next.intents[i]?.edge || f.failed.length !== next.intents[i]?.failed.length)) for (const l of this.listeners) l(uri);
  }

  get(uri: string): CrossingMeasure | undefined {
    return this.byUri.get(uri);
  }

  delete(uri: string): void {
    this.byUri.delete(uri);
  }

  onDidChange(listener: (uri: string) => void): () => void {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  }
}

export const crossingStore = new CrossingStore();
export type { CrossingStore };
