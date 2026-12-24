/**
 * Small text readers for metadata records such as `@CodeRef { path = "..."; symbol = "..."; }`. The core and the
 * requirements editor do not know the physical library; they read the record as text (the Rust twin is
 * `alloc_record.rs`).
 */

/** Value of `key = "..."` in a block, unescaped. */
export function field(block: string, key: string): string | undefined {
  const re = new RegExp(`(?<![A-Za-z0-9_])${key}\\s*=\\s*"((?:[^"\\\\]|\\\\.)*)"`);
  const m = re.exec(block);
  return m ? m[1]!.replace(/\\(.)/g, "$1") : undefined;
}

export function blockAfter(text: string, marker: string): string | undefined {
  const at = text.indexOf(marker);
  if (at < 0) return undefined;
  const open = text.indexOf("{", at + marker.length);
  if (open < 0 || text.slice(at + marker.length, open).trim() !== "") return undefined;
  let inStr = false;
  for (let i = open; i < text.length; i++) {
    const c = text[i]!;
    if (inStr) {
      if (c === "\\") i++;
      else if (c === '"') inStr = false;
    } else if (c === '"') inStr = true;
    else if (c === "}") return text.slice(open, i + 1);
  }
  return undefined;
}

/** The string field `name` of the first `@CodeRef { ... }` in `text`. */
export const codeRefField = (text: string, name: string): string | undefined => {
  const block = blockAfter(text, "@CodeRef");
  return block === undefined ? undefined : field(block, name);
};
