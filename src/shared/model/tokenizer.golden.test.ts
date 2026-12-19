// One-off golden test: the hand-written tokenizer must give the same tokens (kind, text, offsets, channel) as the
// ANTLR lexer over the official fixtures. It needs the generated ANTLR lexer, so it is deleted with src/parser (PR 9);
// tokenizer.test.ts keeps the behaviour pinned afterwards.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { CharStream } from "antlr4ng";
import { describe, expect, it } from "vitest";
import { SysMLv2Lexer } from "../../parser/generated/SysMLv2Lexer.js";
import { tokenize, type TokKind } from "./tokenizer.js";
import { SYSML_KEYWORDS } from "./keywords.js";

const KEYWORD_SYMBOLS = new Set(
  [...readFileSync(resolve(__dirname, "../../../vendor/sysml-v2-grammar/SysMLv2Lexer.g4"), "utf8").matchAll(/^([A-Z_]+)\s*:\s*'([a-z]+)'\s*;/gm)].map((m) => m[1]!),
);

function kindOf(symbolic: string): TokKind {
  switch (symbolic) {
    case "IDENTIFIER": return "ident";
    case "STRING": return "quoted";
    case "DOUBLE_STRING": return "string";
    case "WS": return "ws";
    case "REGULAR_COMMENT": return "block";
    case "SINGLE_LINE_NOTE":
    case "BARE_LINE_COMMENT": return "line";
    case "INTEGER":
    case "REAL": return "number";
    default: return KEYWORD_SYMBOLS.has(symbolic) ? "keyword" : "punct";
  }
}

/** The ANTLR lexer's tokens, with UTF-16 offsets (the lexer counts code points). */
function antlrTokens(text: string) {
  const lexer = new SysMLv2Lexer(CharStream.fromString(text));
  lexer.removeErrorListeners();
  const map: number[] = [];
  let u = 0;
  for (const ch of text) {
    map.push(u);
    u += ch.length;
  }
  map.push(u);
  return lexer.getAllTokens().map((t) => ({ type: kindOf(SysMLv2Lexer.symbolicNames[t.type] ?? ""), text: t.text ?? "", start: map[t.start] ?? text.length, end: map[t.stop + 1] ?? text.length, hidden: t.channel !== 0 }));
}

const same = (text: string) => expect(tokenize(text).map(({ type, text, start, end, hidden }) => ({ type, text, start, end, hidden }))).toEqual(antlrTokens(text));

const roots = ["fixtures/sysml-v2-release/sysml", "fixtures/sysml-v2-models", "fixtures/dodaf", "fixtures/uaf", "test/fixtures"].map((r) => resolve(__dirname, "../../..", r)).filter(existsSync);

function files(dir: string, out: string[] = []): string[] {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    const st = statSync(p);
    if (st.isDirectory()) files(p, out);
    else if (n.endsWith(".sysml") || n.endsWith(".kerml")) out.push(p);
  }
  return out;
}

describe("tokenizer against the ANTLR lexer", () => {
  it("keeps the keyword set in step with the lexer grammar", () => {
    expect([...SYSML_KEYWORDS].sort()).toEqual([...new Set([...readFileSync(resolve(__dirname, "../../../vendor/sysml-v2-grammar/SysMLv2Lexer.g4"), "utf8").matchAll(/^[A-Z_]+\s*:\s*'([a-z]+)'\s*;/gm)].map((m) => m[1]!))].sort());
  });

  it.each([
    ["numbers", "1 1.5 .5 1e5 1.5e-3 1..5 1.e5 12e 0x"],
    ["operators", "a::b ::> :>> :> := == === != !== => -> .. .? ?? @@ ** <= >= # $ % & ~ ^ | [ ] { }"],
    ["comments", "// line\n//\n//* block */ x /* y */ //* open\n/*/ / * /*"],
    ["unterminated block comment", "a /* b"],
    ["quoted names and strings", "'a b' 'it\\'s' \"s\\\"x\" 'line\nbreak'"],
    ["unterminated literals", "part x; 'abc\n def;"],
    ["unterminated double string", "a \"abc"],
    ["stray characters", "a ` b ! c \\ d \u00e9 e"],
    ["surrogate pairs", "'\ud83d\ude00' x \ud83d\ude00 y // \ud83d\ude00\nz"],
    ["CRLF", "a\r\nb // c\r\nd"],
    ["empty", ""],
  ])("matches on %s", (_name, text) => same(text));

  const all = roots.flatMap((r) => files(r));
  it.skipIf(all.length === 0)(`matches on ${all.length} fixture files`, () => {
    for (const f of all) {
      const text = readFileSync(f, "utf8");
      const mine = tokenize(text).map(({ type, text, start, end, hidden }) => ({ type, text, start, end, hidden }));
      const ref = antlrTokens(text);
      if (mine.length !== ref.length || mine.some((t, i) => JSON.stringify(t) !== JSON.stringify(ref[i]))) {
        const i = mine.findIndex((t, k) => JSON.stringify(t) !== JSON.stringify(ref[k]));
        throw new Error(`${f}: token ${i} differs: ${JSON.stringify(mine[i])} vs ${JSON.stringify(ref[i])}`);
      }
    }
  }, 300_000);
});
