import { readFileSync } from "node:fs";
import * as path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * `DiagramEditorProvider` imports `vscode` and cannot be constructed in a unit test, so this guards the source: the
 * `readIndex` getter reads the server's model (`this.reader.index`), and no getter may read itself (infinite recursion).
 */
describe("DiagramEditorProvider read getters", () => {
  const src = readFileSync(path.resolve(import.meta.dirname, "diagram-editor.ts"), "utf8");

  it("readIndex reads the server's model", () => {
    expect(src).toMatch(/private get readIndex\(\): ModelReader \{ return this\.reader\.index; \}/);
  });

  it("no getter refers to itself", () => {
    for (const m of src.matchAll(/get (\w+)\(\)[^{]*\{([^\n]*)\}/g)) expect(m[2], m[1]).not.toMatch(new RegExp(`this\\.${m[1]}\\b`));
  });
});
