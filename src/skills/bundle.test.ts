import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { SKILLS } from "./bundle.generated.js";
import { SERVER_INSTRUCTIONS } from "./instructions.js";

describe("skill bundle", () => {
  it("matches src/skills/*/SKILL.md (run `npm run generate:skills`)", () => {
    for (const s of SKILLS) {
      const text = readFileSync(join(__dirname, s.name, "SKILL.md"), "utf8").replace(/\r\n/g, "\n");
      expect(text.endsWith(s.body)).toBe(true);
      expect(s.body.startsWith("---")).toBe(false);
      expect(text).toContain(`description: ${s.description}`);
    }
    expect(SKILLS.map((s) => s.name)).toEqual(["sysml-dodaf", "sysml-dodaf-reference", "sysml-modeling", "sysml-planning", "sysml-tutor", "sysml-ui-testing"]);
  });
  it("instructions are short and point to the guide", () => {
    expect(SERVER_INSTRUCTIONS.split("\n").length).toBeLessThanOrEqual(15);
    expect(SERVER_INSTRUCTIONS).toContain("sysml_guide");
  });
  it("instructions are the text of instructions.md, the source the Rust server embeds (run `npm run generate:skills`)", () => {
    const src = readFileSync(join(__dirname, "instructions.md"), "utf8").replace(/\r\n/g, "\n").trimEnd();
    expect(SERVER_INSTRUCTIONS).toBe(src.replace(/^@editor /gm, ""));
  });
});
