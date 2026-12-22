import { describe, expect, it } from "vitest";
import { buildOutline } from "../../diagram/outline.js";
import type { ViewModel } from "../../diagram/view-model.js";
import { outlineSummary } from "./outline.js";

const vm = { nodes: [{ id: "n1", label: "a", resolved: true, kind: "part" }, { id: "n2", label: "c", resolved: true, kind: "part" }], edges: [{ id: "e1", source: "n1", target: "n2", style: "flow", resolved: true }] } as unknown as ViewModel;

describe("outline summary", () => {
  it("counts elements and lines once", () => expect(outlineSummary(buildOutline(vm))).toBe("2 elements, 1 line"));
  it("says so for an empty diagram", () => expect(outlineSummary(buildOutline(undefined))).toBe("Nothing in this diagram."));
});
