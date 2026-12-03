import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ModelIndex } from "../model/index.js";
import { generateDocument } from "./generate.js";
import { FakeDiagrams } from "../agent-tools/test-support.js";

describe("#328 reader-facing text for sparse system views", () => {
  it("a one-system model explains each sparse view in plain words", async () => {
    const index = new ModelIndex();
    index.setDocument("file:///w/DoDAF.sysml", readFileSync(join(__dirname, "../../resources/dodaf/DoDAF.sysml"), "utf8"));
    index.setDocument("file:///w/Model.sysml", `package Model { private import DoDAF::*;
      #System part def A { doc /* a */ }
      item def Pkt { doc /* i */ }
      part sos { part a : A; } }`);
    const out = new Map<string, string>();
    const report = await generateDocument({
      index, root: index.findByQualifiedName("Model")[0]!, folder: "docs/dodaf", imageFormat: "svg", plan: false,
      uriToPath: (u) => (u.startsWith("file:///w/") ? u.slice(10) : undefined),
      files: { isTrusted: () => true, exists: async (p: string) => out.has(p), writeText: async (p: string, t: string) => void out.set(p, t), writeBytes: async () => undefined, readBytes: async () => new Uint8Array() } as never,
      diagrams: new FakeDiagrams(),
    });
    const md = out.get("docs/dodaf/Model.md")!;
    expect(md).toContain("No systems exchange messages in this architecture, so no event trace is shown.");
    expect(md).toContain("No interfaces between systems are modelled.");
    expect(md).toContain("No resource flows between systems are modelled.");
    expect(md).toContain("No specialisation or composition between systems is modelled.");
    expect(md).toContain("No logical data model is shown: the data items Pkt have no attributes.");
    for (const bad of ["@System", "add ", "`message"]) expect(md).not.toContain(bad);
    // The instructions stay in the tool result.
    expect(report.gaps.some((g) => g.view === "SV-1" && g.message.includes("add `connect`"))).toBe(true);
    expect(report.gaps.some((g) => g.view === "SV-10c" && g.message.includes("add messages"))).toBe(true);
  });
  it("capabilities and a lone action are explained without instructions", async () => {
    const index = new ModelIndex();
    index.setDocument("file:///w/DoDAF.sysml", readFileSync(join(__dirname, "../../resources/dodaf/DoDAF.sysml"), "utf8"));
    index.setDocument("file:///w/Model.sysml", `package Model { private import DoDAF::*;
      #Capability part def C1 { doc /* a */ } #Capability part def C2 { doc /* b */ } #Capability part def C3 { doc /* c */ }
      #OperationalActivity action def Lone { doc /* l */ }
      #System part def A { doc /* a */ } }`);
    const out = new Map<string, string>();
    await generateDocument({
      index, root: index.findByQualifiedName("Model")[0]!, folder: "docs/dodaf", imageFormat: "svg", plan: false,
      uriToPath: (u) => (u.startsWith("file:///w/") ? u.slice(10) : undefined),
      files: { isTrusted: () => true, exists: async (p: string) => out.has(p), writeText: async (p: string, t: string) => void out.set(p, t), writeBytes: async () => undefined, readBytes: async () => new Uint8Array() } as never,
      diagrams: new FakeDiagrams(),
    });
    const md = out.get("docs/dodaf/Model.md")!;
    expect(md).toContain("No capability specialises another; the taxonomy is flat.");
    for (const bad of [":>", "add ", "@", "sysml-dodaf", "first a then b", "`"]) expect(md).not.toContain(bad);
  });
  it("#341 the structure caption comes from the model, not stored edges", async () => {
    const run = async (body: string) => {
      const index = new ModelIndex();
      index.setDocument("file:///w/DoDAF.sysml", readFileSync(join(__dirname, "../../resources/dodaf/DoDAF.sysml"), "utf8"));
      index.setDocument("file:///w/Model.sysml", `package Model { private import DoDAF::*; ${body} }`);
      const out = new Map<string, string>();
      await generateDocument({
        index, root: index.findByQualifiedName("Model")[0]!, folder: "docs/dodaf", imageFormat: "svg", plan: false,
        uriToPath: (u) => (u.startsWith("file:///w/") ? u.slice(10) : undefined),
        files: { isTrusted: () => true, exists: async (p: string) => out.has(p), writeText: async (p: string, t: string) => void out.set(p, t), writeBytes: async () => undefined, readBytes: async () => new Uint8Array() } as never,
        diagrams: new FakeDiagrams(),
      });
      return out.get("docs/dodaf/Model.md")!;
    };
    const two = await run(`#System part def Base { doc /* b */ } #System part def A :> Base { doc /* a */ } #System part def B :> Base { doc /* b */ }
      part def Whole { part a : A; part b : B; }`);
    expect(two).toContain("SV-1 structure: the system definitions and how they specialise");
    expect(two).not.toContain("No specialisation or composition between systems is modelled.");
    const one = await run(`#System part def A { doc /* a */ }`);
    expect(one).toContain("No specialisation or composition between systems is modelled.");
  });
});
