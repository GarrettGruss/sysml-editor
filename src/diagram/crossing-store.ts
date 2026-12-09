/**
 * The line crossings the diagram webview last measured for each diagram (D148). The host routes nothing: the webview counts
 * crossings from its routed paths and posts them, and the lint and the agent tools read them here. No `vscode` import.
 */
import type { CrossingPair } from "./protocol.js";

export interface CrossingMeasure {
  count: number;
  pairs: CrossingPair[];
}

const MAX_PAIRS = 200;

class CrossingStore {
  private readonly byUri = new Map<string, CrossingMeasure>();
  private readonly listeners = new Set<(uri: string) => void>();

  set(uri: string, count: number, pairs: readonly CrossingPair[]): void {
    const next = { count: Math.max(0, Math.floor(count)), pairs: pairs.slice(0, MAX_PAIRS) };
    const was = this.byUri.get(uri);
    this.byUri.set(uri, next);
    if (!was || was.count !== next.count || was.pairs.some((p, i) => p.aId !== next.pairs[i]?.aId || p.bId !== next.pairs[i]?.bId)) for (const l of this.listeners) l(uri);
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
