import { readFileSync } from "node:fs";
import * as path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * `DiagramEditorProvider` imports `vscode` and cannot be constructed in a unit test, so this guards the source: the
 * `readIndex` getter must fall back to the TypeScript index (`this.model.index`) and never to itself (infinite recursion
 * in typescript mode), and no getter may read itself.
 */
describe("DiagramEditorProvider read getters", () => {
  const src = readFileSync(path.resolve(import.meta.dirname, "diagram-editor.ts"), "utf8");

  it("readIndex falls back to the TypeScript index in typescript mode", () => {
    expect(src).toMatch(/private get readIndex\(\): ModelReader \{ return this\.reader\?\.index \?\? this\.model\.index; \}/);
  });

  it("no getter refers to itself", () => {
    for (const m of src.matchAll(/get (\w+)\(\)[^{]*\{([^\n]*)\}/g)) expect(m[2], m[1]).not.toMatch(new RegExp(`this\\.${m[1]}\\b`));
  });
});
