import { describe, expect, it } from "vitest";
import { comparePass, type TsFile } from "./compare-runner.js";
import type { TreeNodeDto, ValidateResult } from "./model-requests.js";

const range = { start: { line: 0, character: 0 }, end: { line: 0, character: 3 } };
const node = (id: string, uri: string, qualifiedName: string, hasChildren = false): TreeNodeDto => ({ id, kind: "package", icon: "package", label: qualifiedName, description: null, qualifiedName, uri, isRoot: true, hasChildren, range, selectionRange: range });

function fake(validate: ValidateResult, nodes: TreeNodeDto[], children: Record<string, TreeNodeDto[]> = {}) {
  return {
    validate: async () => validate,
    tree: async (parent?: string) => ({ revision: 1, nodes: parent ? (children[parent] ?? []) : nodes }),
  };
}
const ok: TsFile = { uri: "file:///a.sysml", syntaxErrors: false, diagnostics: [], names: ["P", "P::A"] };

describe("comparePass", () => {
  it("reports zero differences when the cores agree", async () => {
    const r = await comparePass([ok], fake({ revision: 1, errors: 0, warnings: 0, files: [] }, [node("e_1", ok.uri, "P", true)], { e_1: [node("e_2", ok.uri, "P::A")] }));
    expect(r.differences).toEqual([]);
    expect(r.lines).toEqual(["compare: 1 files, 0 differences (diagnostics 0, tree 0)"]);
  });
  it("lists a diagnostic and a tree difference", async () => {
    const v: ValidateResult = { revision: 1, errors: 1, warnings: 0, files: [{ uri: ok.uri, diagnostics: [{ range, severity: "error", code: "unresolved-name", message: "x", element: null }] }] };
    const r = await comparePass([ok], fake(v, [node("e_1", ok.uri, "P")]));
    expect(r.stats.byArea).toEqual({ diagnostics: 1, tree: 1 });
    expect(r.lines[0]).toContain("Rust only at 1:1: x");
    expect(r.lines[1]).toContain("TypeScript only: P::A");
  });
  it("skips the tree of a file with syntax errors", async () => {
    const r = await comparePass([{ ...ok, syntaxErrors: true }], fake({ revision: 1, errors: 0, warnings: 0, files: [] }, []));
    expect(r.differences).toHaveLength(1);
    expect(r.differences[0]!.area).toBe("diagnostics");
  });
});
