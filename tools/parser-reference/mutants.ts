/** Seeded invalid variants of a text for the parser gate (dev only; copied from src/parser/exact-reference.ts). */
import { CharStream, CommonTokenStream } from "antlr4ng";
import { SysMLv2Lexer } from "./generated/SysMLv2Lexer.js";

/** A small seeded generator (LCG); the same seed always gives the same sequence. */
export function seededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
}

/** The default-channel tokens of `text` as source spans. */
function spans(text: string): { start: number; end: number; type: number }[] {
  const lexer = new SysMLv2Lexer(CharStream.fromString(text));
  lexer.removeErrorListeners();
  const tokens = new CommonTokenStream(lexer);
  tokens.fill();
  return tokens.getTokens().filter((t) => t.type !== -1 && t.channel === 0).map((t) => ({ start: t.start, end: t.stop + 1, type: t.type }));
}

export type MutationKind = "drop-last" | "delete" | "swap" | "duplicate" | "semi-to-brace";
export const mutationKinds: MutationKind[] = ["drop-last", "delete", "swap", "duplicate", "semi-to-brace"];
/** Deterministic invalid variants of `text`, one per mutation kind (kinds that do not apply are skipped). */
export function mutants(text: string, seed: number): { kind: MutationKind; text: string }[] {
  const sp = spans(text);
  if (sp.length < 2) return [];
  const rnd = seededRandom(seed);
  const pick = (n: number) => Math.floor(rnd() * n);
  const out: { kind: MutationKind; text: string }[] = [];
  const cut = (i: number) => text.slice(0, sp[i]!.start) + text.slice(sp[i]!.end);
  out.push({ kind: "drop-last", text: cut(sp.length - 1) });
  out.push({ kind: "delete", text: cut(pick(sp.length)) });
  const s = pick(sp.length - 1);
  const a = sp[s]!, b = sp[s + 1]!;
  out.push({ kind: "swap", text: text.slice(0, a.start) + text.slice(b.start, b.end) + text.slice(a.end, b.start) + text.slice(a.start, a.end) + text.slice(b.end) });
  const d = sp[pick(sp.length)]!;
  out.push({ kind: "duplicate", text: text.slice(0, d.end) + " " + text.slice(d.start, d.end) + text.slice(d.end) });
  const semis = sp.filter((t) => t.type === SysMLv2Lexer.SEMI);
  if (semis.length) {
    const m = semis[pick(semis.length)]!;
    out.push({ kind: "semi-to-brace", text: text.slice(0, m.start) + "}" + text.slice(m.end) });
  }
  return out;
}

