import { describe, expect, it } from "vitest";
import { FakeHost } from "../model-service/fake-host.js";
import { ModelService } from "../model-service/service.js";
import { createDiagram } from "./create.js";
import { drillContext, insideOf, originOf, parentOf } from "./inside.js";
import { DiagramFileIndex } from "./diagram-index.js";
import { makeSourceMapper, resolveReference } from "./resolve.js";

const URI = "file:///w/m.sysml";
const MODEL = `package M {
  part def Port1;
  part def CallHandlingSystem {
    part queue;
    part recorder;
    connection audio connect queue to recorder;
  }
  part calls : CallHandlingSystem;
}
`;

async function setup() {
  const host = new FakeHost();
  await host.addDocument(URI, MODEL);
  const svc = new ModelService(host);
  const q = (qn: string) => host.index.findByQualifiedName(qn)[0]!;
  const sourceOf = makeSourceMapper("file:///w");
  const doc = createDiagram(host.index, q("M::calls"), "interconnection", { inherited: true, sourceOf });
  return { host, svc, q, doc, sourceOf };
}

describe("a diagram opened inside a usage (D183)", () => {
  it("has the usage as its root and the inherited members as children of its node", async () => {
    const { q, doc } = await setup();
    expect(doc.root).toBe("M::calls");
    const rootNode = doc.nodes.find((n) => n.ref === "M::calls")!;
    const queue = doc.nodes.find((n) => n.ref?.endsWith("::queue"))!;
    expect(queue.parent).toBe(rootNode.id);
    expect(q("M::calls").members).toHaveLength(0);
  });

  it("refuses a change of an inherited line and offers Go to Definition", async () => {
    const { svc, q } = await setup();
    // What `targetOf` of the diagram editor builds for a node inside the root's node: the element and the root as its context.
    const refusal = svc.refuseIfInherited({ element: q("M::CallHandlingSystem::queue"), context: q("M::calls") }, "renamed");
    expect(refusal?.reason).toMatch(/inherited from CallHandlingSystem/);
    expect(refusal?.goToDefinition).toMatchObject({ uri: URI, name: "M::CallHandlingSystem" });
  });

  it("a new member placed on the empty canvas goes into the usage and leaves the definition alone", async () => {
    const { host, svc, q, doc, sourceOf } = await setup();
    // The owner of an add without an owner node is the diagram's root, as in `onModelIntent`.
    const owner = resolveReference({ ref: doc.root }, doc, host.index, { sourceOf, diagramUri: "file:///w/calls.sysmld" })!;
    expect(owner).toBe(q("M::calls"));
    expect(svc.refuseIfInherited({ element: owner }, "extended")).toBeUndefined();
    const r = await svc.addElement(owner, { kind: "part", name: "logger" });
    expect(r.ok).toBe(true);
    const text = host.buffers.get(URI)!;
    expect(text).toMatch(/part calls : CallHandlingSystem \{\s*part logger;\s*\}/);
    expect(text).toContain(MODEL.slice(MODEL.indexOf("part def CallHandlingSystem"), MODEL.indexOf("part calls")));
  });

  it("looking inside writes nothing: no file is applied or created", async () => {
    const { host, q } = await setup();
    const files = new DiagramFileIndex();
    const ctx = drillContext(files, host.index, () => makeSourceMapper("file:///w"));
    const r = insideOf(host.index, q("M::calls"), ctx.rootedAt);
    expect(r).toMatchObject({ candidates: [], newKind: "interconnection" });
    const origin = originOf(ctx, "file:///w/none.sysmld", "n1");
    // The origin diagram does not exist: the parent is the diagram of the nearest owner (none here), never a file that was not written.
    expect(parentOf(ctx, q("M::calls"), origin)).toBeUndefined();
    expect(host.applied).toHaveLength(0);
    expect(files.allUris()).toHaveLength(0);
  });
});
