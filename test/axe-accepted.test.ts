import { readFileSync } from "node:fs";
import axe from "axe-core";
import { describe, expect, it } from "vitest";
import { parseAccepted, SURFACES, unaccepted } from "./integration/axe-accepted.js";

const md = "# A\n\n## Accepted axe findings\n\n| Rule | Surfaces | Reason |\n|---|---|---|\n| `region` | all | Panel in VS Code |\n| `color-contrast` | diagram, properties | Drawn text |\n\n## Next\n| `other` | all | no |\n";

describe("accepted axe findings", () => {
  it("reads the rows of the table and stops at the next heading", () => {
    expect(parseAccepted(md)).toEqual([
      { rule: "region", surfaces: ["all"], reason: "Panel in VS Code" },
      { rule: "color-contrast", surfaces: ["diagram", "properties"], reason: "Drawn text" },
    ]);
  });
  it("lets a listed rule through on its surfaces only, and fails any other", () => {
    const acc = parseAccepted(md);
    const v = [{ id: "region" }, { id: "color-contrast" }, { id: "button-name" }];
    expect(unaccepted(v, "diagram", acc).map((x) => x.id)).toEqual(["button-name"]);
    expect(unaccepted(v, "requirements", acc).map((x) => x.id)).toEqual(["color-contrast", "button-name"]);
  });
  it("docs/accessibility.md lists each rule once per surface, on known surfaces, with a reason", () => {
    const rows = parseAccepted(readFileSync(new URL("../docs/accessibility.md", import.meta.url), "utf8"));
    expect(rows.length).toBeGreaterThan(0);
    const pairs = rows.flatMap((r) => r.surfaces.map((x) => `${r.rule}/${x}`));
    expect(new Set(pairs).size).toBe(pairs.length);
    // A rule of WCAG is a defect to fix, never an accepted finding (#881): only best practices may be listed.
    const best = new Set(axe.getRules(["best-practice"]).map((r) => r.ruleId));
    for (const r of rows) expect(best.has(r.rule), `${r.rule} is a WCAG rule`).toBe(true);
    for (const r of rows) {
      expect(r.reason.length, r.rule).toBeGreaterThan(10);
      for (const s of r.surfaces) expect(["all", ...SURFACES], `${r.rule}: ${s}`).toContain(s);
    }
  });
});
