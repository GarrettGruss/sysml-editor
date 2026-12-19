import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// A small TextMate engine (match, begin/end, include of #repository rules) good enough for the
// SysML grammar, which uses no captures, backreferences or injections. It stands in for
// vscode-textmate, which is not a dependency.
type Rule = {
  name?: string;
  match?: string;
  begin?: string;
  end?: string;
  patterns?: Rule[];
  include?: string;
};
type Grammar = { patterns: Rule[]; repository: Record<string, Rule> };

const root = join(__dirname, "..", "..");
const grammar = JSON.parse(
  readFileSync(join(root, "syntaxes", "sysml.tmLanguage.json"), "utf8"),
) as Grammar;

function expand(rules: Rule[]): Rule[] {
  return rules.flatMap((r) => {
    if (r.include?.startsWith("#")) {
      const t = grammar.repository[r.include.slice(1)];
      if (!t) return [];
      return t.patterns && !t.match && !t.begin ? expand(t.patterns) : [t];
    }
    return [r];
  });
}

type Tok = [string, string];

/** Tokens `[text, scope]` of a document; plain text gets scope "". */
export function tokenize(src: string): Tok[] {
  const out: Tok[] = [];
  const push = (text: string, scope: string) => {
    if (text) out.push([text, scope]);
  };
  let pos = 0;
  let stack: { rule: Rule; end: RegExp }[] = [];
  while (pos < src.length) {
    const top = stack[stack.length - 1];
    const rules = expand(top ? (top.rule.patterns ?? []) : grammar.patterns);
    let best: { at: number; len: number; rule: Rule; begin: boolean } | undefined;
    for (const rule of rules) {
      const re = new RegExp(rule.match ?? rule.begin ?? "", "gm");
      re.lastIndex = pos;
      const m = re.exec(src);
      if (m && m[0].length > 0 && (!best || m.index < best.at)) {
        best = { at: m.index, len: m[0].length, rule, begin: !rule.match };
      }
    }
    let endAt = -1;
    let endLen = 0;
    if (top) {
      top.end.lastIndex = pos;
      const m = top.end.exec(src);
      if (m) {
        endAt = m.index;
        endLen = m[0].length;
      } else {
        endAt = src.length;
      }
    }
    if (top && endAt >= 0 && (!best || endAt <= best.at)) {
      push(src.slice(pos, endAt), top.rule.name ?? "");
      push(src.slice(endAt, endAt + endLen), top.rule.name ?? "");
      pos = endAt + endLen;
      stack.pop();
      continue;
    }
    if (!best) {
      push(src.slice(pos), top?.rule.name ?? "");
      break;
    }
    push(src.slice(pos, best.at), top?.rule.name ?? "");
    push(src.slice(best.at, best.at + best.len), best.rule.name ?? "");
    pos = best.at + best.len;
    if (best.begin) stack = [...stack, { rule: best.rule, end: new RegExp(best.rule.end ?? "$", "gm") }];
  }
  // Merge adjacent tokens of the same scope and drop whitespace-only plain text.
  const merged: Tok[] = [];
  for (const t of out) {
    const last = merged[merged.length - 1];
    if (last && last[1] === t[1] && t[1] !== "") last[0] += t[0];
    else merged.push([t[0], t[1]]);
  }
  return merged.filter((t) => t[1] !== "" || t[0].trim() !== "");
}

const scopes = (src: string) => tokenize(src).filter((t) => t[1] !== "");
const scopeOf = (src: string, text: string) => scopes(src).find((t) => t[0] === text)?.[1];

describe("SysML TextMate grammar", () => {
  it("scopes the main token classes", () => {
    const src = "part def 'My Car' :> Vehicle { // note\n  attribute mass = 1.5e3; doc /* hi */\n  \"s\\\"q\" true }";
    expect(scopeOf(src, "part")).toBe("keyword.other.sysml");
    expect(scopeOf(src, "def")).toBe("storage.type.sysml");
    expect(scopeOf(src, "'My Car'")).toBe("entity.name.quoted.sysml");
    expect(scopeOf(src, ":>")).toBe("keyword.operator.specialization.sysml");
    expect(scopeOf(src, "// note")).toBe("comment.line.double-slash.sysml");
    expect(scopeOf(src, "1.5e3")).toBe("constant.numeric.sysml");
    expect(scopeOf(src, "/* hi */")).toBe("comment.block.sysml");
    expect(scopeOf(src, '"s')).toBe("string.quoted.double.sysml");
    expect(scopeOf(src, '\\"')).toBe("constant.character.escape.sysml");
    expect(scopeOf(src, "true")).toBe("constant.language.sysml");
    expect(scopeOf(src, "Vehicle")).toBeUndefined();
  });

  it("does not colour keywords inside names or comments", () => {
    expect(scopes("partial parts_1")).toEqual([]);
    expect(scopes("// part def\n")).toEqual([["// part def", "comment.line.double-slash.sysml"]]);
    expect(scopes("//* part */ x")).toEqual([["//* part */", "comment.block.sysml"]]);
  });

  for (const file of [
    "test/parser-negative/missing-semicolon.sysml",
    "test/fixtures/plan-corpus/variability.sysml",
    "test/fixtures/plan-packages/plant.sysml",
  ]) {
    it(`snapshot of ${file}`, () => {

      const text = readFileSync(join(root, file), "utf8");
      expect(tokenize(text)).toMatchSnapshot();
    });
  }
});
