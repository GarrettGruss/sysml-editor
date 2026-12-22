import { describe, expect, it } from "vitest";
import { formatDeleteImpact, type DeleteImpactReport } from "./delete-impact.js";

const report = (dependents?: DeleteImpactReport["dependents"]): DeleteImpactReport => ({
  ...(dependents ? { dependents } : {}),
  target: "Core::Frame",
  direct: { ownedMembers: [], danglingReferences: 0, unjudged: 0 },
  indirect: { diagramNodes: [], relationships: [], satisfied: [] },
} as unknown as DeleteImpactReport);

describe("delete impact wording with other projects (#996)", () => {
  it("does not say that nothing dangles when another project uses the element", () => {
    const text = formatDeleteImpact(report([{ name: "app", root: "/w/app", uses: 2 } as never]));
    expect(text).not.toContain("no reference elsewhere will dangle");
    expect(text).toContain("no other reference in this project will dangle");
  });
  it("keeps the wording with one project", () => {
    expect(formatDeleteImpact(report())).toContain("no reference elsewhere will dangle");
  });
});
