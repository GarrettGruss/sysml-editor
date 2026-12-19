/** DEBUG (selection flakes): a ring buffer of selection-follow decisions, read by the integration tests on failure. */
const lines: string[] = [];
const t0 = Date.now();
export function traceSelection(msg: string): void {
  lines.push(`+${Date.now() - t0}ms ${msg}`);
  if (lines.length > 300) lines.shift();
}
export function selectionTrace(): string[] {
  return [...lines];
}
