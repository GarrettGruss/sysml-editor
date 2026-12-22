import { describe, expect, it } from "vitest";
import type { MatrixVM } from "../../requirements/matrix-shape.js";
import { filterAnnouncement } from "./matrix-view.js";

const row = (qn: string, status: string) => ({ kind: "requirement", qn, number: "1", name: qn, depth: 0, status, satisfiedBy: [], verifiedBy: [], methods: [], editable: true }) as never;
const m = { rows: [row("a", "covered"), row("b", "not satisfied"), row("c", "not satisfied")] } as unknown as MatrixVM;
const opts = { hidden: new Set<string>(), hierarchy: false };

describe("filterAnnouncement (4.1.3)", () => {
  it("says the filter and how many requirements it leaves", () => {
    expect(filterAnnouncement(m, "not satisfied", opts)).toBe("Not satisfied: 2 of 3 requirements shown");
    expect(filterAnnouncement(m, "all", opts)).toBe("All: 3 of 3 requirements shown");
  });
  it("says so when nothing matches", () => {
    expect(filterAnnouncement(m, "no verification", opts)).toBe("No verification: no requirement matches this filter");
  });
});
