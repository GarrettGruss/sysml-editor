/** The shorthand label grammar (design D109). Pure text, no imports, so the diagram webview can check a label as it is typed. */

/** The parts a shorthand label sets (design D109). A part that is absent leaves the element as it is. */
export interface Shorthand {
  name?: string;
  shortName?: string;
  type?: string;
  multiplicity?: string;
  /** `:> a, b` */
  subsets?: string[];
  /** `:>> a, b` */
  redefines?: string[];
}

export type ShorthandResult = { ok: true; value: Shorthand } | { ok: false; token: string; offset: number; reason: string };

const NAME = String.raw`(?:[A-Za-z_]\w*|'(?:[^'\\]|\\.)*')`;
const QUALIFIED = new RegExp(String.raw`${NAME}(?:::${NAME}|\.${NAME})*`, "y");
const NAME_RE = new RegExp(NAME, "y");

/**
 * Parse `name <short> :> sub : Type [0..*]` and `:>> redefined` (the parts in any order after the names).
 * Reports the first offending token and its offset; nothing else is decided here.
 */
export function parseShorthand(input: string): ShorthandResult {
  const s = input;
  let i = 0;
  const ws = () => {
    while (i < s.length && /\s/.test(s[i]!)) i++;
  };
  const bad = (token: string, reason: string, at = i): ShorthandResult => ({ ok: false, token, offset: at, reason });
  const rest = () => {
    const m = /^\S+/.exec(s.slice(i));
    return m ? m[0] : s.slice(i, i + 1);
  };
  const value: Shorthand = {};
  const read = (re: RegExp): string | undefined => {
    re.lastIndex = i;
    const m = re.exec(s);
    if (!m) return undefined;
    i += m[0].length;
    return m[0];
  };
  const unquote = (n: string) => (n.startsWith("'") ? n.slice(1, -1).replace(/\\(.)/g, "$1") : n);
  ws();
  if (i >= s.length) return bad("", "Enter a name, or a shorthand such as `name :> base : Type [0..*]`.", 0);
  for (let pass = 0; pass < 2; pass++) {
    if (s[i] === "<" && value.shortName === undefined) {
      const close = s.indexOf(">", i);
      if (close < 0) return bad(rest(), "The short name is not closed with `>`.");
      const inner = s.slice(i + 1, close).trim();
      const n = (NAME_RE.lastIndex = 0, NAME_RE.exec(inner));
      if (!n || n[0].length !== inner.length) return bad(`<${inner}>`, "A short name is a single name.");
      value.shortName = unquote(inner);
      i = close + 1;
      ws();
    } else if (value.name === undefined && s[i] !== ":" && s[i] !== "[" && s[i] !== "<") {
      const n = read(NAME_RE);
      if (n === undefined) return bad(rest(), "Expected a name.");
      value.name = unquote(n);
      ws();
    }
  }
  while (i < s.length) {
    const rem = s.slice(i);
    if (rem.startsWith(":>>")) {
      i += 3;
      const list = refList(s, i, bad);
      if (!("refs" in list)) return list;
      if (value.redefines) return bad(":>>", "Redefinition is given twice.", i - 3);
      value.redefines = list.refs;
      i = list.end;
    } else if (rem.startsWith(":>")) {
      i += 2;
      const list = refList(s, i, bad);
      if (!("refs" in list)) return list;
      if (value.subsets) return bad(":>", "Subsetting is given twice.", i - 2);
      value.subsets = list.refs;
      i = list.end;
    } else if (rem.startsWith(":")) {
      i += 1;
      ws();
      const t = read(QUALIFIED);
      if (t === undefined) return bad(rest(), "Expected a type after `:`.");
      if (value.type !== undefined) return bad(":", "A type is given twice.", i - t.length - 1);
      value.type = t.replace(/\s+/g, "");
    } else if (rem.startsWith("[")) {
      const close = s.indexOf("]", i);
      if (close < 0) return bad(rest(), "The multiplicity is not closed with `]`.");
      const m = s.slice(i, close + 1).replace(/\s+/g, "");
      if (!/^\[(?:\d+|\*)(?:\.\.(?:\d+|\*))?\]$/.test(m)) return bad(s.slice(i, close + 1), "Not a multiplicity such as [1], [0..1] or [0..*].");
      if (value.multiplicity !== undefined) return bad(m, "A multiplicity is given twice.");
      value.multiplicity = m;
      i = close + 1;
    } else return bad(rest(), `Unexpected \`${rest()}\`.`);
    ws();
  }
  return { ok: true, value };
}

function refList(s: string, from: number, bad: (t: string, r: string, at?: number) => ShorthandResult): { refs: string[]; end: number } | ShorthandResult {
  let i = from;
  const refs: string[] = [];
  for (;;) {
    while (i < s.length && /\s/.test(s[i]!)) i++;
    QUALIFIED.lastIndex = i;
    const m = QUALIFIED.exec(s);
    if (!m) return bad(/^\S*/.exec(s.slice(i))![0] || "end of text", "Expected a feature name.", i);
    refs.push(m[0]);
    i += m[0].length;
    let j = i;
    while (j < s.length && /\s/.test(s[j]!)) j++;
    if (s[j] === ",") i = j + 1;
    else return { refs, end: i };
  }
}

/** Whether a label uses shorthand syntax beyond a plain name (a `:`, `<` or `[`). */
export const looksLikeShorthand = (label: string): boolean => /[:<\[]/.test(label);
