import { describe, expect, test } from "vitest";
import { inheritedMembers } from "../shared/model/inherited.js";
import { FakeHost } from "./fake-host.js";
import { ModelService } from "./service.js";

const U = "file:///w/m.sysml";
const MODEL = "package P { part def Vehicle { attribute mass; part engine; } part v : Vehicle; part def Car :> Vehicle; }";

async function setup(model = MODEL) {
  const host = new FakeHost();
  await host.addDocument(U, model);
  return { host, svc: new ModelService(host), q: (qn: string) => host.index.findByQualifiedName(qn)[0]! };
}

describe("ModelService.redefine", () => {
  test("is saved at once as one edit and hides the inherited feature", async () => {
    const { host, svc, q } = await setup();
    const v = q("P::v");
    const mass = inheritedMembers(host.index, v).find((i) => i.member.name === "mass")!.member;
    const r = await svc.redefine(v, mass);
    expect(r.ok, JSON.stringify(r)).toBe(true);
    expect(host.applied).toHaveLength(1);
    expect(host.disk.get(U)).toContain("part v : Vehicle {");
    expect(host.disk.get(U)).toContain("attribute :>> mass;");
    expect(inheritedMembers(host.index, q("P::v")).map((i) => i.member.name)).toEqual(["engine"]);
    // The tree shows the redefinition as an own member of the usage.
    expect(q("P::v").members.map((m) => m.name)).toContain("mass");
  });

  test("refuses a definition and changes nothing", async () => {
    const { host, svc, q } = await setup();
    const r = await svc.redefine(q("P::Car"), q("P::Vehicle::mass"));
    expect(r.ok).toBe(false);
    expect(host.applied).toHaveLength(0);
    expect(host.disk.get(U)).toBe(MODEL);
  });
});
