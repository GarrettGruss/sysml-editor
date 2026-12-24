import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { toolDefinitions } from "../agent-tools/tools.js";

const root = __dirname;
const skills = readdirSync(root, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
const toolNames = new Set(toolDefinitions.map((t) => t.name));

describe("agent skills", () => {
  it("finds the skills", () => expect(skills.length).toBeGreaterThanOrEqual(3));
  for (const dir of skills) {
    const text = readFileSync(join(root, dir, "SKILL.md"), "utf8");
    it(`${dir} has name and description frontmatter`, () => {
      const m = /^---\n([\s\S]*?)\n---\n/.exec(text);
      expect(m).not.toBeNull();
      expect(m![1]).toMatch(new RegExp(`^name: ${dir}$`, "m"));
      expect(m![1]).toMatch(/^description: \S/m);
    });
    it(`${dir} mentions only existing tools`, () => {
      for (const m of text.matchAll(/`(sysml_[a-z_]+)`/g)) expect(toolNames.has(m[1]!), m[1]!).toBe(true);
    });
  }
});

describe("skill sysml-planning in this repository", () => {
  it("has the copy that `sysml planning init` writes, equal to the source", () => {
    const copy = join(root, "..", "..", ".claude", "skills", "sysml-planning", "SKILL.md");
    expect(readFileSync(copy, "utf8")).toBe(readFileSync(join(root, "sysml-planning", "SKILL.md"), "utf8"));
  });
  it("has a header that a strict YAML reader takes (no `: ` in the description)", () => {
    const line = /^description: (.*)$/m.exec(readFileSync(join(root, "sysml-planning", "SKILL.md"), "utf8"))![1]!;
    expect(line).not.toMatch(/: | #|^["'\[{]/);
  });
  it("has at most 900 words", () => {
    expect(readFileSync(join(root, "sysml-planning", "SKILL.md"), "utf8").split(/\s+/).filter(Boolean).length).toBeLessThanOrEqual(900);
  });
});
