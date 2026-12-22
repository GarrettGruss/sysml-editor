import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { detailRows, relationshipText } from "./details.js";

describe("details", () => {
  it("lists only what the item has, in a fixed order", () => {
    expect(detailRows({ name: "a", documentation: "d", kind: "part" })).toEqual([{ label: "Name", value: "a" }, { label: "Kind", value: "part" }, { label: "Documentation", value: "d" }]);
    expect(detailRows({})).toEqual([]);
  });
  it("shows the direction of a relationship", () => {
    expect(relationshipText({ kind: "satisfy", direction: "out", other: "R" })).toBe("satisfy \u2192 R");
    expect(relationshipText({ kind: "satisfy", direction: "in", other: "R" })).toBe("satisfy \u2190 R");
  });
  it("never puts model text in as markup", () => {
    for (const f of ["details.ts", "main.ts"]) {
      const src = readFileSync(new URL(f, import.meta.url), "utf8");
      const uses = src.split("\n").filter((l) => /innerHTML|insertAdjacentHTML/.test(l));
      // main.ts builds the drawing from buildSvg, which escapes; nothing else may use markup.
      expect(uses.length, f).toBeLessThanOrEqual(f === "main.ts" ? 1 : 0);
    }
  });
});
