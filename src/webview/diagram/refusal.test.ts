import { describe, expect, it } from "vitest";
import type { VmNode } from "../../diagram/view-model.js";
import { refusal } from "./tools.js";

const node = (props: object, o: object = {}) => ({ id: "n2", label: "queue", shape: "part", resolved: true, props: { name: "queue", ...props }, ...o }) as unknown as VmNode;

describe("refused edits", () => {
  it("renaming an inherited element offers its definition", () => {
    const r = refusal(node({ locked: "inherited" }, { inherited: { from: "M::CallHandlingSystem" } }), "renamed", "none");
    expect(r.definitionOf).toBe("n2");
    expect(r.text).toContain("inherited from M::CallHandlingSystem and cannot be renamed here");
  });
  it("other refusals offer nothing", () => {
    for (const n of [undefined, node({ locked: "library" }), node({ locked: "readonly" }), node({})]) expect(refusal(n, "renamed", "none").definitionOf).toBeUndefined();
  });
});
