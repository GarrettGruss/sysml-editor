import { describe, expect, it } from "vitest";
import { modelOf } from "../../test/support/model.js";
import type { ModelReader } from "../shared/model/reader.js";
import { relationOf, endElement } from "./relations.js";

const setup = (text: string) => modelOf({ "file:///w/M.sysml": text });
const flowIn = (index: ModelReader, qn: string) => index.findByQualifiedName(qn)[0]!.members.find((m) => m.kind === "flow")!;

describe("flows owned by a part", () => {
  const src = "package P { item def T; part def D { action fa; action fb; } part sys { part a : D; part b : D; flow of T from a.fa to b.fb; } package Q { part x; part y; } part sys2 { flow of T from P::Q::x to P::Q::y; } }";
  it("a feature-chain flow stays kind flow and ends at the deepest shown feature", async () => {
    const index = await setup(src);
    const r = relationOf(flowIn(index, "P::sys"), index)!;
    expect(r.kind).toBe("flow");
    const shown = (names: string[]) => (el: { name?: string }) => names.includes(el.name ?? "");
    expect(endElement(index, r.source, shown(["a", "fa"]))?.name).toBe("fa");
    expect(endElement(index, r.target, shown(["b"]))?.name).toBe("b");
  });
  it("a qualified-name flow end resolves as before", async () => {
    const index = await setup(src);
    const r = relationOf(flowIn(index, "P::sys2"), index)!;
    expect(endElement(index, r.source, () => true)?.qualifiedName).toBe("P::Q::x");
    expect(endElement(index, r.target, () => true)?.qualifiedName).toBe("P::Q::y");
  });
});
