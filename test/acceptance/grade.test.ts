import { afterEach, describe, expect, it } from "vitest";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync, cpSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { VIEW_IDS } from "../../src/dodaf/mapping.js";
import { gradeWorkspace, localLinks, summarize, viewsInDocument } from "./grade.js";

const dirs: string[] = [];
function ws(): string {
  const d = mkdtempSync(join(tmpdir(), "acc-"));
  dirs.push(d);
  return d;
}
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

const doc = (ids: readonly string[], extra = "") => ids.map((v) => `## ${v} Title\n\ntext\n`).join("\n") + extra;
const byId = (id: string) => (c: { id: string }) => c.id === id;

describe("summarize", () => {
  it("median, min, max", () => {
    expect(summarize([0.9, 0.5, 0.7])).toEqual({ n: 3, median: 0.7, min: 0.5, max: 0.9 });
    expect(summarize([1, 3]).median).toBe(2);
    expect(summarize([]).n).toBe(0);
  });
});

describe("document helpers", () => {
  it("finds views and local links", () => {
    expect(viewsInDocument("## OV-5a Tree\n## SV-10c X\n## Other")).toEqual(["OV-5a", "SV-10c"]);
    expect(localLinks("![a](images/a.svg) [b](https://x.y) [c](#top) [d](d%20e.md#s)")).toEqual(["images/a.svg", "d e.md"]);
  });
});

describe("gradeWorkspace", () => {
  it("passes a clean workspace with 17 views and live images", async () => {
    const d = ws();
    writeFileSync(join(d, "M.sysml"), "package M { part def A; part a : A; }");
    mkdirSync(join(d, "docs/dodaf/images"), { recursive: true });
    writeFileSync(join(d, "docs/dodaf/images/x.svg"), "<svg/>");
    writeFileSync(join(d, "docs/dodaf/M.md"), doc(VIEW_IDS, "![x](images/x.svg)\n"));
    const g = await gradeWorkspace(d);
    expect(g.checks.every((c) => c.ok), JSON.stringify(g.checks)).toBe(true);
  });

  it("reports syntax errors, unresolved names, missing views and broken links", async () => {
    const d = ws();
    writeFileSync(join(d, "Bad.sysml"), "package Bad { part a : Nope; }");
    writeFileSync(join(d, "Syn.sysml"), "package Syn { part def ; ;; }}");
    mkdirSync(join(d, "docs/dodaf/images"), { recursive: true });
    writeFileSync(join(d, "docs/dodaf/images/empty.svg"), "");
    writeFileSync(join(d, "docs/dodaf/M.md"), doc(["AV-1"], "![m](images/missing.svg) ![e](images/empty.svg)\n"));
    const g = await gradeWorkspace(d);
    expect(g.checks.find(byId("parses"))!.ok).toBe(false);
    expect(g.checks.find(byId("unresolved-zero"))!.details.join()).toContain("Nope");
    expect(g.checks.find(byId("views-17"))!.count).toBe(16);
    expect(g.checks.find(byId("links-resolve"))!.details).toEqual(["images/missing.svg: missing", "images/empty.svg: empty"]);
  });

  it("flags a missing document", async () => {
    const d = ws();
    writeFileSync(join(d, "M.sysml"), "package M { }");
    const g = await gradeWorkspace(d);
    expect(g.checks.find(byId("views-17"))!.ok).toBe(false);
  });

  it("parses the shipped DoDAF example", async () => {
    const d = ws();
    cpSync(join(__dirname, "../fixtures/dodaf-example/Rescue.sysml"), join(d, "Rescue.sysml"));
    const g = await gradeWorkspace(d);
    expect(g.checks.find(byId("parses"))!.ok).toBe(true);
  });
});
