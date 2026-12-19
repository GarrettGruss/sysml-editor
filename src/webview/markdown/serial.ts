/**
 * One run at a time (D120, #402): `task` runs after a trigger; a trigger while it runs starts one more run after it ends, never a
 * second run beside it. No DOM, so it is unit tested.
 */
export function serialTrigger(task: () => Promise<void>, defer: (fn: () => void) => void = (fn) => void setTimeout(fn, 0)): () => void {
  let running = false;
  let queued = false;
  let again = false;
  const start = (): void => {
    running = true;
    void task().catch(() => {}).finally(() => {
      running = false;
      if (again) { again = false; trigger(); }
    });
  };
  const trigger = (): void => {
    if (running) { again = true; return; }
    if (queued) return;
    queued = true;
    defer(() => { queued = false; if (running) again = true; else start(); });
  };
  return trigger;
}
