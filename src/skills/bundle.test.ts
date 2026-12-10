import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { SKILLS } from "./bundle.generated.js";
import { guideTool } from "../agent-tools/guide-tool.js";
import { SERVER_INSTRUCTIONS } from "./instructions.js";

describe("skill bundle", () => {
  it("matches src/skills/*/SKILL.md (run `npm run generate:skills`)", () => {
    for (const s of SKILLS) {
      const text = readFileSync(join(__dirname, s.name, "SKILL.md"), "utf8").replace(/\r\n/g, "\n");
      expect(text.endsWith(s.body)).toBe(true);
      expect(s.body.startsWith("---")).toBe(false);
      expect(text).toContain(`description: ${s.description}`);
    }
    expect(SKILLS.map((s) => s.name)).toEqual(["sysml-dodaf", "sysml-dodaf-reference", "sysml-modeling", "sysml-tutor", "sysml-ui-testing"]);
  });
  it("sysml_guide lists topics and returns a body", async () => {
    const ctx = {} as never;
    const list = (await guideTool.handler({}, ctx)).text;
    for (const s of SKILLS) expect(list).toContain(`${s.name}: ${s.description}`);
    expect((await guideTool.handler({ topic: "sysml-tutor" }, ctx)).text).toBe(SKILLS.find((s) => s.name === "sysml-tutor")!.body);
  });
  it("instructions are short and point to the guide", () => {
    expect(SERVER_INSTRUCTIONS.split("\n").length).toBeLessThanOrEqual(15);
    expect(SERVER_INSTRUCTIONS).toContain("sysml_guide");
  });
});
