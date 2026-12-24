import type { BarSummary } from "./protocol.js";

const lines = (n: number): string => `${n} line${n === 1 ? "" : "s"}`;

/** What a layout did with the lines the user routed by hand (#1073); undefined when the diagram had none. Pure, no `vscode`. */
export function routesSaid(bar: Pick<BarSummary, "routesKept" | "routesRedrawn"> | undefined): string | undefined {
  const kept = bar?.routesKept ?? 0, redrawn = bar?.routesRedrawn ?? 0;
  if (kept + redrawn === 0) return undefined;
  if (redrawn === 0) return `Auto-layout kept ${lines(kept)} that you routed by hand.`;
  if (kept === 0) return `Auto-layout drew ${lines(redrawn)} again that you had routed by hand: their nodes moved too far from each other.`;
  return `Auto-layout kept ${lines(kept)} that you routed by hand and drew ${redrawn} again: their nodes moved too far from each other.`;
}
