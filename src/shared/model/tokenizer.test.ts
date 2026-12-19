import { describe, expect, it } from "vitest";
import { isCode, isName, tokenize } from "./tokenizer.js";

const kinds = (s: string) => tokenize(s).map((t) => `${t.type}:${t.text}`);

describe("tokenize", () => {
  it("separates names, keywords, punctuation and hidden tokens", () => {
    expect(kinds("part x : 'A b';")).toEqual(["keyword:part", "ws: ", "ident:x", "ws: ", "punct::", "ws: ", "quoted:'A b'", "punct:;"]);
  });
  it("keeps block comments visible and line comments hidden", () => {
    const t = tokenize("/* a */ // b\n//* c */");
    expect(t.filter((x) => x.type === "block").length).toBe(2);
    expect(t.find((x) => x.type === "line")!.hidden).toBe(true);
    expect(t.filter(isCode)).toEqual([]);
  });
  it("uses longest match for numbers and operators", () => {
    expect(kinds("1..5 1.5e3 ::> :>>")).toEqual(["number:1", "punct:..", "number:5", "ws: ", "number:1.5e3", "ws: ", "punct:::>", "ws: ", "punct::>>"]);
  });
  it("reports UTF-16 offsets and skips unrecognised characters", () => {
    const t = tokenize("\ud83d\ude00 'x' !");
    expect(t.map((x) => [x.type, x.start, x.end])).toEqual([["ws", 2, 3], ["quoted", 3, 6], ["ws", 6, 7]]);
    expect(t.filter(isName).length).toBe(1);
  });
  it("swallows the rest of the text in an unterminated quoted literal", () => {
    expect(kinds("a 'b c;")).toEqual(["ident:a", "ws: "]);
  });
});
