/** Pure scheduling decisions for the diagram linter (#344); no `vscode` import. */

/** Files to lint when one `.sysmld` changed or was created. */
export function planFileChange(uri: string): string[] {
  return [uri];
}

/** Files to lint when the model index changed: open diagrams plus those that already carry diagnostics. */
export function planIndexChange(open: Iterable<string>, flagged: Iterable<string>): string[] {
  return [...new Set([...open, ...flagged])];
}

/**
 * Lints files in batches of `size`, yielding between batches. Stops when `cancelled()` turns true.
 * Returns the number of files linted.
 */
export async function runBatched(
  files: readonly string[],
  size: number,
  lint: (uri: string) => Promise<void>,
  yieldFn: () => Promise<void>,
  cancelled: () => boolean,
): Promise<number> {
  let n = 0;
  for (let i = 0; i < files.length; i += size) {
    for (const f of files.slice(i, i + size)) {
      if (cancelled()) return n;
      await lint(f);
      n++;
    }
    await yieldFn();
  }
  return n;
}
