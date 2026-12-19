import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ModelIndex } from "../model/index.js";
import type { DiagramDocument } from "../shared/diagram-format.js";
import { generateDocument } from "./generate.js";
import { FakeDiagrams } from "../agent-tools/test-support.js";

async function run(body: string) {
  const index = new ModelIndex();
  index.setDocument("file:///w/DoDAF.sysml", readFileSync(join(__dirname, "../../resources/dodaf/DoDAF.sysml"), "utf8"));
  index.setDocument("file:///w/Model.sysml", `package Model { private import DoDAF::*;\n${body}\n}`);
  const diagrams = new FakeDiagrams();
  await generateDocument({
    index, root: index.findByQualifiedName("Model")[0]!, folder: "docs/dodaf", imageFormat: "svg", plan: false,
    uriToPath: (u) => (u.startsWith("file:///w/") ? u.slice(10) : undefined),
    files: { isTrusted: () => true, exists: async () => false, writeText: async () => undefined, writeBytes: async () => undefined, readBytes: async () => new Uint8Array() } as never,
    diagrams,
  });
  const docs = new Map<string, DiagramDocument>();
  for (const [k, d] of diagrams.files) if (d !== "invalid") docs.set(k.replace(/^.*Model-/, "").replace(".sysmld", ""), d);
  return docs;
}

const model = (tag: string) => `package P { item def Msg; part def G {
#${tag} part a { }
#${tag} part b { }
#${tag} part c { }
connect a to b;
connect a to c;
flow of Msg from a to b;
} part g : G; }`;

describe("OV-2 connectors (#267)", () => {
  for (const [view, tag] of [["OV-2", "OperationalPerformer"]] as const) {
    it(`${view}: a pair with a flow loses its connector, a pair without keeps it`, async () => {
      const docs = await run(model(tag));
      const d = [...docs].find(([k]) => k.startsWith(view))?.[1];
      expect(d).toBeDefined();
      const name = (id: string) => d!.nodes.find((n) => n.id === id)?.ref?.split("::").pop();
      const pairs = d!.edges.map((e) => [name(e.source), name(e.target)].sort().join("-"));
      expect(d!.edges.map((e) => e.id).length).toBe(2);
      expect(pairs.filter((p) => p === "a-b")).toHaveLength(1);
      expect(pairs.filter((p) => p === "a-c")).toHaveLength(1);
    });
  }
});

describe("OV-2 connectors on ports (#267)", () => {
  const ports = (conn: string, flow: string) => `package P { item def Msg; port def Pt; part def G {
#OperationalPerformer part a { port p : Pt; }
#OperationalPerformer part b { port q : Pt; }
connect ${conn};
flow of Msg from ${flow};
} part g : G; }`;
  for (const [label, conn, flow] of [["connector on ports, flow on parts", "a.p to b.q", "a to b"], ["flow on ports, connector on parts", "a to b", "a.p to b.q"]]) {
    it(`${label}: only the flow is drawn`, async () => {
      const docs = await run(ports(conn!, flow!));
      const d = [...docs].find(([k]) => k.startsWith("OV-2"))?.[1];
      expect(d).toBeDefined();
      expect(d!.edges).toHaveLength(1);
    });
  }
});

describe("empty view reasons and OV-1 caption (#325)", () => {
  async function doc(body: string) {
    const index = new ModelIndex();
    index.setDocument("file:///w/DoDAF.sysml", readFileSync(join(__dirname, "../../resources/dodaf/DoDAF.sysml"), "utf8"));
    index.setDocument("file:///w/Model.sysml", `package Model { private import DoDAF::*;\n${body}\n}`);
    let text = "";
    await generateDocument({
      index, root: index.findByQualifiedName("Model")[0]!, folder: "docs/dodaf", imageFormat: "svg", plan: false,
      uriToPath: (u) => (u.startsWith("file:///w/") ? u.slice(10) : undefined),
      files: { isTrusted: () => true, exists: async () => false, writeText: async (p: string, t: string) => { if (p.endsWith(".md")) text = t; }, writeBytes: async () => undefined, readBytes: async () => new Uint8Array() } as never,
      diagrams: new FakeDiagrams(),
    });
    return text;
  }
  it("names the missing tag in an empty section and captions the OV-1 stand-in", async () => {
    const md = await doc("package P { part def G { #OperationalPerformer part a { } } }");
    expect(md).toMatch(/## OV-4[^]*?_No organizations are modelled\./);
    expect(md).not.toContain("@OV1Graphic");
    expect(md).toContain("This concept graphic is drawn from the model");
  });
});
