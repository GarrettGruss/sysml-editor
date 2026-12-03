/** Run a driven gesture and fail if the editor dropped its model edit for a stale generation (never report success for a drop). */
export async function runGestureReportingDrops<R extends { error?: string }>(kind: string, dropped: () => number, run: () => Promise<R>): Promise<R> {
  const before = dropped();
  const r = await run();
  if (r.error) throw new Error(`gesture ${kind} failed in the webview: ${r.error}`);
  // The webview posts the model edit before it answers, so a drop is already counted here.
  if (dropped() > before) throw new Error(`gesture ${kind} was not applied: the diagram was reloaded after the webview drew it. Try it again.`);
  return r;
}
