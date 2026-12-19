import { SYSML_KEYWORDS } from "./keywords.js";

/**
 * Token kinds. Only the kinds the editing code distinguishes are separate: names (`ident`, `quoted`), comments and
 * whitespace; every other lexeme falls into `keyword`, `punct`, `string` or `number`.
 */
export type TokKind = "ident" | "quoted" | "ws" | "block" | "line" | "keyword" | "punct" | "string" | "number";

/** A lexer token with UTF-16 offsets (`end` exclusive). */
export interface Tok {
  type: TokKind;
  text: string;
  start: number;
  end: number;
  /** On the hidden channel (whitespace and line comments). Block comments are NOT hidden. */
  hidden: boolean;
}

const PUNCT3 = new Set(["!==", "::>", ":>>", "===", ]);
const PUNCT2 = new Set(["!=", "**", "->", "..", ".?", "::", ":=", ":>", "<=", "==", "=>", ">=", "??", "@@"]);
const PUNCT1 = new Set("#$%&()*+,-./:;<=>?@[]^{|}~");
const REAL = /[0-9]*\.[0-9]+(?:[eE][+-]?[0-9]+)?|[0-9]+[eE][+-]?[0-9]+/y;
const INTEGER = /[0-9]+/y;
const IDENT = /[a-zA-Z_][a-zA-Z0-9_]*/y;

const isWsChar = (c: number) => c === 0x20 || c === 0x09 || c === 0x0d || c === 0x0a;
const isIdentStart = (c: number) => (c >= 0x41 && c <= 0x5a) || (c >= 0x61 && c <= 0x7a) || c === 0x5f;
const isDigit = (c: number) => c >= 0x30 && c <= 0x39;

/** End of a quoted literal opened at `i` (exclusive), or -1 when it is not terminated. Backslash escapes any character. */
function quotedEnd(text: string, i: number): number {
  const q = text[i]!;
  let j = i + 1;
  while (j < text.length) {
    const ch = text[j]!;
    if (ch === "\\") j += 2;
    else if (ch === q) return j + 1;
    else j++;
  }
  return -1;
}

const cache = new Map<string, Tok[]>();

/**
 * Tokenise with a hand-written lexer that follows the SysML v2 lexer grammar (longest match, keywords before
 * identifiers), hidden tokens included. Unrecognised characters produce no token, an unterminated quoted literal
 * swallows the rest of the text, and offsets stay right either way.
 */
export function tokenize(text: string): Tok[] {
  const hit = cache.get(text);
  if (hit) return hit;
  const out: Tok[] = [];
  const n = text.length;
  const push = (type: TokKind, start: number, end: number, hidden = false) => out.push({ type, text: text.slice(start, end), start, end, hidden });
  let i = 0;
  while (i < n) {
    const c = text.charCodeAt(i);
    if (isWsChar(c)) {
      let j = i + 1;
      while (j < n && isWsChar(text.charCodeAt(j))) j++;
      push("ws", i, j, true);
      i = j;
    } else if (c === 0x2f && text[i + 1] === "/") {
      // `//* ... */` is a block comment; otherwise `//` and the rest of the line (`//` alone when a `*` follows without a closing `*/`).
      if (text[i + 2] === "*") {
        const close = text.indexOf("*/", i + 3);
        if (close >= 0) {
          push("block", i, close + 2);
          i = close + 2;
          continue;
        }
        push("line", i, i + 2, true);
        i += 2;
        continue;
      }
      let j = i + 2;
      while (j < n && text[j] !== "\n" && text[j] !== "\r") j++;
      push("line", i, j, true);
      i = j;
    } else if (c === 0x2f && text[i + 1] === "*" && text.indexOf("*/", i + 2) >= 0) {
      const close = text.indexOf("*/", i + 2);
      push("block", i, close + 2);
      i = close + 2;
    } else if (isIdentStart(c)) {
      IDENT.lastIndex = i;
      const w = IDENT.exec(text)![0];
      push(SYSML_KEYWORDS.has(w) ? "keyword" : "ident", i, i + w.length);
      i += w.length;
    } else if (c === 0x27 || c === 0x22) {
      const end = quotedEnd(text, i);
      if (end < 0) return remember(text, out); // the rest of the text is lost in an unterminated literal
      push(c === 0x27 ? "quoted" : "string", i, end);
      i = end;
    } else if (isDigit(c) || (c === 0x2e && isDigit(text.charCodeAt(i + 1)))) {
      REAL.lastIndex = i;
      INTEGER.lastIndex = i;
      const real = REAL.exec(text)?.[0].length ?? 0;
      const int = INTEGER.exec(text)?.[0].length ?? 0;
      const len = Math.max(real, int);
      push("number", i, i + len);
      i += len;
    } else {
      const len = text.slice(i, i + 3).length === 3 && PUNCT3.has(text.slice(i, i + 3)) ? 3 : PUNCT2.has(text.slice(i, i + 2)) ? 2 : PUNCT1.has(text[i]!) ? 1 : 0;
      if (len > 0) push("punct", i, i + len);
      // A lone `!` is the start of `!=`: the ANTLR lexer fails after consuming it and its error recovery drops the next character too.
      const skip = (at: number) => (text.charCodeAt(at) >= 0xd800 && text.charCodeAt(at) <= 0xdbff && at + 1 < n ? 2 : 1);
      i += len || (c === 0x21 && i + 1 < n ? 1 + skip(i + 1) : skip(i));
    }
  }
  return remember(text, out);
}

function remember(text: string, out: Tok[]): Tok[] {
  cache.set(text, out);
  if (cache.size > 12) cache.delete(cache.keys().next().value!);
  return out;
}

export const isWs = (t: Tok) => t.type === "ws";
export const isLineComment = (t: Tok) => t.type === "line";
export const isBlockComment = (t: Tok) => t.type === "block";
export const isName = (t: Tok) => t.type === "ident" || t.type === "quoted";
/** Tokens the parser sees, without block comments. */
export const isCode = (t: Tok) => !t.hidden && t.type !== "block";
