import type { TextEdit } from "./types.js";

export { tokenize, isWs, isLineComment, isBlockComment, isName, isCode, type Tok } from "../model/tokenizer.js";

// ---------------------------------------------------------------------------- applying edits

/**
 * Apply non-overlapping edits (all for one document) to `text`. Edits at the same position keep
 * their given order. Throws on overlapping or out-of-range edits.
 */
export function applyEdits(text: string, edits: readonly Pick<TextEdit, "range" | "newText">[]): string {
  const sorted = edits.map((e, i) => ({ e, i })).sort((a, b) => a.e.range.start - b.e.range.start || a.e.range.end - b.e.range.end || a.i - b.i);
  let out = "";
  let pos = 0;
  for (const { e } of sorted) {
    const { start, end } = e.range;
    if (start < pos) throw new Error(`Overlapping edits at offset ${start}`);
    if (end < start || end > text.length || start < 0) throw new Error(`Edit range ${start}-${end} is outside the text`);
    out += text.slice(pos, start) + e.newText;
    pos = end;
  }
  return out + text.slice(pos);
}

/** Edits grouped by URI. */
export function groupByUri(edits: readonly TextEdit[]): Map<string, TextEdit[]> {
  const m = new Map<string, TextEdit[]>();
  for (const e of edits) {
    const a = m.get(e.uri);
    if (a) a.push(e);
    else m.set(e.uri, [e]);
  }
  return m;
}

// ---------------------------------------------------------------------------- layout helpers

