import type { ModelChangeEvent } from "../../src/shared/model/reader.js";

/**
 * A reader that forwards to a model that can be replaced, for tests that used to call `setDocument` between steps. `set` swaps the
 * model, bumps `revision` and fires `onDidChange` with the given URIs, as the server's change notification does.
 */
export function switchable<T extends object>(initial: T): { reader: T; set(next: T, uris?: string[]): void } {
  let current = initial;
  let revision = 0;
  const listeners = new Set<(e: ModelChangeEvent) => void>();
  const reader = new Proxy({} as T, {
    get(_t, key) {
      if (key === "onDidChange") {
        return (l: (e: ModelChangeEvent) => void) => {
          listeners.add(l);
          return { dispose: () => void listeners.delete(l) };
        };
      }
      if (key === "revision") return revision;
      const v = Reflect.get(current, key, current);
      return typeof v === "function" ? (v as (...a: unknown[]) => unknown).bind(current) : v;
    },
    has: (_t, key) => key in current,
  });
  return {
    reader,
    set(next, uris = []) {
      current = next;
      revision++;
      for (const l of [...listeners]) l({ uris });
    },
  };
}
