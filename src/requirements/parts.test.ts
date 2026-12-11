import { describe, expect, test } from "vitest";
import { FakeHost } from "../model-service/fake-host.js";
import { ModelService } from "../model-service/service.js";
import { RequirementsController, type PickItem } from "./controller.js";
import { buildState } from "./view-model.js";
import type { ItemVM } from "./protocol.js";

const URI = "file:///w/spec.sysml";
const MODEL = `package Spec {
    part def Person;
    part owner : Person;
    attribute weight;
    requirement <'R1'> massLimit { doc /* Light. */ }
}
`;
function setup(pick?: string, expr: string | null = "mass < 5") {
  const host = new FakeHost();
  host.addDocument(URI, MODEL);
  const service = new ModelService(host);
  const offered: PickItem[][] = [];
  const ui = { confirm: async () => true, pickOne: async (items: PickItem[]) => { offered.push(items); return pick ?? items[0]?.id; }, pickMany: async () => undefined, pickVerification: async () => undefined, inputName: async () => expr ?? undefined, report: () => {} };
  const ctl = new RequirementsController(service, host.index, ui, { revealInTree: () => {}, goToText: () => {}, showInDiagram: () => {} }, () => "Spec");
  const item = (): ItemVM => buildState(host.index, { kind: "package", qualifiedName: "Spec" }).document!.blocks.find((b): b is ItemVM => b.kind === "item")!;
  return { host, ctl, offered, item };
}

describe("requirement parts in the requirements editor", () => {
  test("adds require and assume constraints (asking for the expression) and shows them as parts", async () => {
    const { host, ctl, item } = setup();
    expect((await ctl.handle({ type: "addRequirementPart", qn: "Spec::massLimit", part: "require" })).ok).toBe(true);
    expect(host.disk.get(URI)).toContain("require constraint required { mass < 5 }");
    expect((await ctl.handle({ type: "addRequirementPart", qn: "Spec::massLimit", part: "assume", expression: "true" })).ok).toBe(true);
    expect(item().parts!.map((p) => p.part)).toEqual(["require", "assume"]);
    expect(host.applied).toHaveLength(2);
  });
  test("a stakeholder is picked among part usages only; frame and remove work", async () => {
    const { host, ctl, offered, item } = setup("Spec::owner");
    expect((await ctl.handle({ type: "addRequirementPart", qn: "Spec::massLimit", part: "stakeholder" })).ok).toBe(true);
    expect(offered[0]!.map((i) => i.id)).toEqual(["Spec::owner"]);
    expect(host.disk.get(URI)).toContain("stakeholder ownerRole ::> owner;");
    expect((await ctl.handle({ type: "addRequirementPart", qn: "Spec::massLimit", part: "frame" })).ok).toBe(true);
    expect(item().parts!.map((p) => p.label)).toEqual(["ownerRole ::> owner", "framed"]);
    expect((await ctl.handle({ type: "removeRequirementPart", qn: "Spec::massLimit::framed" })).ok).toBe(true);
    expect(host.disk.get(URI)).not.toContain("framed");
  });
  test("adds a subject and an attribute to a requirement, asking for the name (D168)", async () => {
    const { host, ctl } = setup(undefined, "payload");
    expect((await ctl.handle({ type: "addRequirementMember", qn: "Spec::massLimit", member: "subject" })).ok).toBe(true);
    expect(host.disk.get(URI)).toMatch(/subject payload/);
    expect((await ctl.handle({ type: "addRequirementMember", qn: "Spec::massLimit", member: "attribute", name: "limit" })).ok).toBe(true);
    expect(host.disk.get(URI)).toMatch(/attribute limit/);
    expect((await ctl.handle({ type: "addRequirementMember", qn: "Spec::massLimit", member: "subject", name: "second" })).ok).toBe(false);
  });
  test("refuses an invalid reference and a part that is not a requirement part, changing nothing", async () => {
    const { host, ctl } = setup();
    expect((await ctl.handle({ type: "addRequirementPart", qn: "Spec::massLimit", part: "stakeholder", partUsage: "Spec::weight" })).ok).toBe(false);
    expect((await ctl.handle({ type: "addRequirementPart", qn: "Spec::massLimit", part: "stakeholder", partUsage: "Spec::Person" })).ok).toBe(false);
    expect((await ctl.handle({ type: "removeRequirementPart", qn: "Spec::owner" })).ok).toBe(false);
    expect(host.applied).toHaveLength(0);
    expect(host.disk.get(URI)).toBe(MODEL);
  });
  test("cancelling the question adds nothing", async () => {
    const { host, ctl } = setup(undefined, null);
    expect((await ctl.handle({ type: "addRequirementPart", qn: "Spec::massLimit", part: "require" })).message).toBe("cancelled");
    expect(host.applied).toHaveLength(0);
  });
});
