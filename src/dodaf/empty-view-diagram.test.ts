import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ModelIndex } from "../model/index.js";
import { generateDocument } from "./generate.js";
import { FakeDiagrams } from "../agent-tools/test-support.js";

describe("diagram of an intentionally empty view (#583)", () => {
  it("draws only the comment and shows the reason beside the image", async () => {
    const index = new ModelIndex();
    index.setDocument("file:///w/DoDAF.sysml", readFileSync(join(__dirname, "../../resources/dodaf/DoDAF.sysml"), "utf8"));
    index.setDocument("file:///w/Model.sysml", `package Model { private import DoDAF::*;\n#System part def A;\ncomment /* OV-1 is intentionally left empty: no operational concept is needed. */\n}`);
    const out = new Map<string, string | Uint8Array>();
    const diagrams = new FakeDiagrams();
    const r = await generateDocument({
      index, root: index.findByQualifiedName("Model")[0]!, folder: "docs/dodaf", imageFormat: "svg",
      uriToPath: (u) => (u.startsWith("file:///w/") ? u.slice(10) : undefined),
      files: { isTrusted: () => true, exists: async (p: string) => out.has(p), writeText: async (p: string, t: string) => void out.set(p, t), writeBytes: async (p: string, b: Uint8Array) => void out.set(p, b), readBytes: async () => new Uint8Array(), remove: async (p: string) => void out.delete(p) } as never,
      diagrams,
    });
    const v = r.views.find((x) => x.id === "OV-1")!;
    expect(v).toMatchObject({ status: "empty", reason: "no operational concept is needed." });
    expect(v.diagram).toBeDefined();
    const d = diagrams.files.get(v.diagram!);
    expect(d && d !== "invalid" ? d.nodes.length : -1).toBe(1);
    const md = [...out].find(([p]) => p.endsWith("Model.md"))![1] as string;
    expect(md).toContain("Intentionally empty: no operational concept is needed.");
    expect(md).toContain("images/OV-1");
  });
});
