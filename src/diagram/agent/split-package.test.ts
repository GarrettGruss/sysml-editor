import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { modelOf } from "../../../test/support/model.js";
import { callTool, type ToolContext } from "../../agent-tools/index.js";
import { FakeDiagrams } from "../../agent-tools/test-support.js";

/** The same cases as crates/sysml-core/tests/split_package_990.rs (#990). */
const table = JSON.parse(readFileSync(new URL("../../../test/shared/split-package-cases.json", import.meta.url), "utf8")) as {
  cases: { name: string; files: Record<string, string>; root: string; elements: string[]; edges: number; tsEdges?: number }[];
};

describe("lines to an element of a package declared in several files (#990)", () => {
  it.each(table.cases.map((c) => [c.name, c] as const))("%s", async (_name, c) => {
    const index = await modelOf(Object.fromEntries(Object.entries(c.files).map(([f, t]) => [`file:///w/${f}`, t])));
    const ctx: ToolContext = { index: index as unknown as ToolContext["index"], uriToPath: (u) => (u.startsWith("file:///w/") ? u.slice(10) : undefined), pathToUri: () => undefined, diagrams: new FakeDiagrams() };
    const r = await callTool("sysml_create_diagram", { root: c.root, kind: "general", path: "d.sysmld", elements: c.elements }, ctx);
    if (r.isError) throw new Error(r.text);
    const out = JSON.parse(r.text);
    expect(out.diagram.edgeCount).toBe(c.tsEdges ?? c.edges);
    expect(out.notPlaced).toBeUndefined();
  });
});
