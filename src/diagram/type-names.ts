/**
 * The names of types as a diagram writes them (openspec diagram-editor, "A diagram shows the last name of a type"): the last name of
 * a qualified name (`A::B::C` is `C`), with the owner before it when two different types in one diagram end in the same name
 * (`B::C` and `D::C`), but never more than what is written. A quoted name keeps its `::` (`'a::b'` is one name). The tooltip, Properties and the model text keep what is
 * written. No DOM, no vscode.
 *
 * `buildViewModel` marks each type where it writes it into a text (`typeMark`) and replaces the marks when it knows all of them
 * (`typeNamer`). Text without a mark is never changed: a name that holds `::`, a guard, a string or another expression.
 */
const NAME = String.raw`(?:'(?:[^'\\]|\\.)*'|[A-Za-z_$][A-Za-z0-9_]*)`;
const SEGMENT = new RegExp(NAME, "g");
/** A type in the text of a trigger: all of it (`Pkg::Sig`), or what stands after the colon (`s : Pkg::Sig`). */
const TRIGGER = new RegExp(`^((?:${NAME}\\s*:\\s*)?)(${NAME}(?:::${NAME})+)(?=\\s*(?:via\\b|$))`);

const OPEN = "\u0001", MID = "\u0002", CLOSE = "\u0003";
const MARK = new RegExp(`${OPEN}([^${MID}]*)${MID}([^${CLOSE}]*)${CLOSE}`, "g");

/** The names of a qualified name, a quoted name whole. */
export const segmentsOf = (qualified: string): string[] => qualified.match(SEGMENT) ?? [qualified];

/**
 * A type for a text of the diagram: as written (`~A::P` keeps its `~`), and the qualified name of the element it stands for when that is
 * known, so that `C` and `A::C` are one type, or two.
 */
export function typeMark(written: string, resolved?: string): string {
  const tilde = /^~\s*/.exec(written)?.[0] ?? "";
  return `${tilde && "~"}${OPEN}${written.slice(tilde.length)}${MID}${resolved ?? ""}${CLOSE}`;
}

/** The text of a trigger with its type marked; a change, time or other expression stays as it is. */
export const markTrigger = (trigger: string, resolve: (name: string) => string | undefined): string =>
  (/^(?:when|at|after)\b/.test(trigger) ? trigger : trigger.replace(TRIGGER, (_, before: string, type: string) => before + typeMark(type, resolve(type))));

/** A string or a quoted name, which stay whole, or a qualified type after a single colon (not the `::` of a path). */
const TYPED = new RegExp(`"(?:[^"\\\\]|\\\\.)*"|(?<!:)(:\\s*)(${NAME}(?:::${NAME})+)(?![\\w:(])|'(?:[^'\\\\]|\\\\.)*'`, "g");

/** The text of an action of a state or of an effect (`locate : Pkg::Locate`): each qualified type after a colon marked. */
export const markActionTypes = (text: string, resolve: (name: string) => string | undefined): string =>
  text.replace(TYPED, (all, before?: string, type?: string) => (type === undefined ? all : before + typeMark(type, resolve(type))));

/** The names of the path in a type or a feature chain (`A::B.c`: the path is `A::B`), and what follows the path. */
function pathOf(written: string): { segs: string[]; rest: string } {
  const m = new RegExp(`^${NAME}(?:\\s*::\\s*${NAME})*`).exec(written)?.[0] ?? "";
  return m ? { segs: segmentsOf(m), rest: written.slice(m.length) } : { segs: [written], rest: "" };
}

const bare = (s: string): string => s.replace(/^'(.*)'$/s, "$1");

/** A function that replaces the marks of a text, given every text of one diagram: the last name, and as many of the written owners as tell two types apart. */
export function typeNamer(texts: Iterable<string>): (text: string) => string {
  /** Per last name: the types that end in it, by their full names. */
  const byLast = new Map<string, Map<string, string[]>>();
  const memo = new Map<string, string>();
  /**
   * The full names of a type: of the element it stands for, unless it is written with another name (an alias). One whose element is not
   * known is taken for the one known type that ends as it does.
   */
  const full = (written: string[], resolved: string): string[] => {
    if (!resolved) {
      const like = [...byLast.get(written.at(-1)!)?.values() ?? []].filter((o) => o.slice(-written.length).join("::") === written.join("::"));
      return like.length === 1 ? like[0]! : written;
    }
    const r = segmentsOf(resolved);
    return bare(r.at(-1)!) === bare(written.at(-1)!) ? [...r.slice(0, -1), written.at(-1)!] : written;
  };
  const marks = [...texts].flatMap((t) => (t.includes(OPEN) ? [...t.matchAll(MARK)] : []));
  for (const known of [true, false]) for (const [, written, resolved] of marks) {
    if ((resolved !== "") !== known) continue;
    const segs = full(pathOf(written!).segs, resolved!), last = segs.at(-1)!;
    byLast.set(last, (byLast.get(last) ?? new Map<string, string[]>()).set(segs.join("::"), segs));
  }
  const short = (mark: string, written: string, resolved: string): string => {
    const known = memo.get(mark);
    if (known !== undefined) return known;
    const { segs: w, rest } = pathOf(written), segs = full(w, resolved), key = segs.join("::");
    const others = [...byLast.get(segs.at(-1)!) ?? []].filter(([k]) => k !== key).map(([, o]) => o);
    let n = 1;
    while (n < w.length && others.some((o) => o.slice(-n).join("::") === segs.slice(-n).join("::"))) n++;
    // Never longer than what is written: a bare `C` stays `C`, and the other type gets its owner. So no stored box has to grow.
    const out = segs.slice(-n).join("::") + rest;
    memo.set(mark, out);
    return out;
  };
  return (text) => (text.includes(OPEN) ? text.replace(MARK, short) : text);
}
