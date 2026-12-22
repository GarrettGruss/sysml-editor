import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { modelOf } from "../../../test/support/model.js";
import { callTool, type ToolContext } from "../../agent-tools/index.js";
import { FakeDiagrams } from "../../agent-tools/test-support.js";

/** The same cases as crates/sysml-core/tests/split_package_990.rs (#990). */
const table = JSON.parse(readFileSync(new URL("../../../test/shared/split-package-cases.json", import.meta.url), "utf8")) as {
  cases: { name: string; files: Record<string, string>; root: string; kind?: string; elements: string[]; add?: string[]; edges: number; notPlaced?: Record<string, string> }[];
};

describe("lines to an element of a package declared in several files (#990)", () => {
  it.each(table.cases.map((c) => [c.name, c] as const))("%s", async (_name, c) => {
    const index = await modelOf(Object.fromEntries(Object.entries(c.files).map(([f, t]) => [`file:///w/${f}`, t])));
    const ctx: ToolContext = { index: index as unknown as ToolContext["index"], uriToPath: (u) => (u.startsWith("file:///w/") ? u.slice(10) : undefined), pathToUri: () => undefined, diagrams: new FakeDiagrams() };
    const r = await callTool("sysml_create_diagram", { root: c.root, kind: c.kind ?? "general", path: "d.sysmld", elements: c.elements }, ctx);
    if (r.isError) throw new Error(r.text);
    const out = JSON.parse(r.text);
    let last = out;
    for (const q of c.add ?? []) {
      const a = await callTool("sysml_add_to_diagram", { path: "d.sysmld", elements: [q] }, ctx);
      if (a.isError) throw new Error(a.text);
      last = JSON.parse(a.text);
    }
    expect(last.diagram.edgeCount).toBe(c.edges);
    expect(Object.fromEntries((out.notPlaced ?? []).map((x: { element: string; reason: string }) => [x.element, x.reason]))).toEqual(c.notPlaced ?? {});
  });
});
