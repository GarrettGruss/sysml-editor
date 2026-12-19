/** Stable keys for diagram element references. No `vscode`, no model imports. */
import type { ElementReference } from "./diagram-format.js";

export function normalizeEnd(s: string): string {
  return s.replace(/\s+/g, "");
}

export function endsKey(ends: readonly string[]): string {
  return ends.map(normalizeEnd).join("\u0000");
}

/** Stable text key for a reference, for equality checks. */
export function referenceKey(r: ElementReference): string {
  if (r.ref !== undefined) return "ref:" + r.ref;
  const l = r.locator!;
  return `loc:${l.owner}\u0000${l.kind}\u0000${endsKey(l.ends)}\u0000${l.index ?? 0}`;
}
