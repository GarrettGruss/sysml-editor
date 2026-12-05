import { describe, expect, it } from "vitest";
import { ModelIndex } from "../model/index.js";
import { invokeTool, type ToolContext, type ToolResult } from "./index.js";

const URI = "file:///w/m.sysml";
const MODEL = "package P { requirement r1; part sys; part def Ship; part def Frigate; }";
function setup(): ToolContext {
  const index = new ModelIndex();
  index.setDocument(URI, MODEL);
  return { index, uriToPath: (u) => u, pathToUri: (p) => p };
}
const run = (input: unknown) => invokeTool("sysml_relationship_kinds", input, setup()) as ToolResult;

describe("sysml_relationship_kinds", () => {
  it("lists satisfy as valid for a requirement and a part, and gives reasons for the others", () => {
    const r = run({ source: "P::r1", target: "P::sys" });
    expect(r.isError).toBeUndefined();
    const out = JSON.parse(r.text);
    expect(out.valid).toContain("satisfy");
    expect(out.valid).not.toContain("derivation");
    const derivation = out.kinds.find((k: { kind: string }) => k.kind === "derivation");
    expect(derivation.valid).toBe(false);
    expect(derivation.reason).toMatch(/^A derivation cannot go from P::r1 to P::sys: /);
  });
  it("offers specialization between two definitions of one kind", () => {
    expect(JSON.parse(run({ source: "P::Frigate", target: "P::Ship" }).text).valid).toContain("specialization");
  });
  it("does not change the model and is read-only", () => {
    const ctx = setup();
    invokeTool("sysml_relationship_kinds", { source: "P::r1", target: "P::sys" }, ctx);
    expect(ctx.index.getDocument(URI)?.text).toBe(MODEL);
  });
  it("names an unknown element in an error", () => {
    const r = run({ source: "P::nope", target: "P::sys" });
    expect(r.isError).toBe(true);
    expect(r.text).toContain("P::nope");
  });
});
