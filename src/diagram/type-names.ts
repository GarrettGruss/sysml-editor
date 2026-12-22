/**
 * The names of types as a diagram writes them (openspec diagram-editor, "A diagram shows the last name of a type"): the last name of
 * a qualified name (`A::B::C` is `C`), with the owner before it when two different types in one diagram end in the same name
 * (`B::C` and `D::C`). A quoted name keeps its `::` (`'a::b'` is one name). The tooltip, Properties and the model text keep what is
 * written; only text drawn on the diagram goes through here. No DOM, no vscode.
 */
const NAME = String.raw`(?:'(?:[^'\\]|\\.)*'|[A-Za-z_][A-Za-z0-9_]*)`;
const QUALIFIED = new RegExp(`${NAME}(?:::${NAME})+|'(?:[^'\\\\]|\\\\.)*'`, "g");
const SEGMENT = new RegExp(NAME, "g");

/** The names of a qualified name, a quoted name whole. */
export const segmentsOf = (qualified: string): string[] => qualified.match(SEGMENT) ?? [qualified];

/** A match of QUALIFIED that is a qualified name, not a quoted name alone. */
const isQualified = (m: string): boolean => segmentsOf(m).length > 1;

/** The qualified names that `text` writes. */
export function qualifiedNamesIn(text: string): string[] {
  return text.includes("::") ? (text.match(QUALIFIED) ?? []).filter(isQualified) : [];
}

/**
 * A function that shortens the qualified names in any text to the last name, given every text of one diagram: where two different
 * names share a last name, each is written with the fewest owners that tell them apart.
 */
export function typeNamer(texts: Iterable<string>): (text: string) => string {
  const byLast = new Map<string, Set<string>>();
  for (const t of texts) {
    for (const q of qualifiedNamesIn(t)) {
      const last = segmentsOf(q).at(-1)!;
      byLast.set(last, (byLast.get(last) ?? new Set()).add(q));
    }
  }
  const memo = new Map<string, string>();
  const short = (q: string): string => {
    const known = memo.get(q);
    if (known !== undefined) return known;
    const segs = segmentsOf(q), same = [...byLast.get(segs.at(-1)!) ?? []].filter((x) => x !== q).map(segmentsOf);
    let n = 1;
    while (n < segs.length && same.some((o) => o.slice(-n).join("::") === segs.slice(-n).join("::"))) n++;
    const out = segs.slice(-n).join("::");
    memo.set(q, out);
    return out;
  };
  return (text) => (text.includes("::") ? text.replace(QUALIFIED, (m) => (isQualified(m) ? short(m) : m)) : text);
}
