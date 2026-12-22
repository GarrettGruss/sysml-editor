import { afterEach, describe, expect, it } from "vitest";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync, cpSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { VIEW_IDS } from "../../src/dodaf/mapping.js";
import { GENERATED_MARKER, gradeWorkspace, localLinks, summarize, viewsInDocument } from "./grade.js";

const dirs: string[] = [];
function ws(): string {
  const d = mkdtempSync(join(tmpdir(), "acc-"));
  dirs.push(d);
  return d;
}
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

const doc = (ids: readonly string[], extra = "") => GENERATED_MARKER + "\n# T\n\n" + ids.map((v) => `## ${v} Title\n\ntext\n`).join("\n") + extra;
const byId = (id: string) => (c: { id: string }) => c.id === id;

const STRUCT_MODEL = "package M { part def Car { part wheel : Wheel; } part def Wheel; }";
const structureDiagram = (nodes = ["M::Car", "M::Wheel"]) => JSON.stringify({ version: 1, kind: "general", root: "M", sources: ["M.sysml"], nodes: nodes.map((ref, i) => ({ id: `n${i + 1}`, ref })), edges: [] });

describe("summarize", () => {
  it("median, min, max", () => {
    expect(summarize([0.9, 0.5, 0.7])).toEqual({ n: 3, median: 0.7, min: 0.5, max: 0.9 });
    expect(summarize([1, 3]).median).toBe(2);
    expect(summarize([]).n).toBe(0);
  });
});

describe("document helpers", () => {
  it("finds views and local links", () => {
    expect(viewsInDocument("## OV-5a Tree\nx\n## SV-10c X\ny\n## Other\nz")).toEqual(["OV-5a", "SV-10c"]);
    expect(localLinks("![a](images/a.svg) [b](https://x.y) [c](#top) [d](d%20e.md#s)")).toEqual(["images/a.svg", "d e.md"]);
  });
});

describe("gradeWorkspace", () => {
  it("passes a clean workspace with 17 views and live images", async () => {
    const d = ws();
    writeFileSync(join(d, "M.sysml"), STRUCT_MODEL);
    writeFileSync(join(d, "M-SV-1-Structure.sysmld"), structureDiagram());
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

  it("resolves DoDAF names when the workspace has no copy of the DoDAF library", async () => {
    const d = ws();
    writeFileSync(join(d, "M.sysml"), "package M { private import DoDAF::*; #Capability part def Rescue; }");
    expect((await gradeWorkspace(d)).checks.find(byId("unresolved-zero"))!.details).toEqual([]);
  });

  it("fails links-resolve for image links to missing files and for image-not-exported notes (#214)", async () => {
    const d = ws();
    mkdirSync(join(d, "docs/dodaf/images"), { recursive: true });
    writeFileSync(join(d, "docs/dodaf/M.md"), doc(["AV-1"], "![a](images/OV-1.svg)\n\n_Image not exported: No diagram file_\n"));
    const g = await gradeWorkspace(d);
    expect(g.checks.find(byId("links-resolve"))!.details).toEqual(["images/OV-1.svg: missing", "No diagram file: image not exported"]);
  });

  it("checks that a linked .sysmld exists and parses as a diagram (#686)", async () => {
    const d = ws();
    mkdirSync(join(d, "docs/dodaf"), { recursive: true });
    writeFileSync(join(d, "M-OV-1.sysmld"), "not json");
    writeFileSync(join(d, "M-OV-2.sysmld"), structureDiagram());
    writeFileSync(join(d, "docs/dodaf/M.md"), doc(["AV-1"], "![a](../../M-OV-1.sysmld)\n\n![b](../../M-OV-2.sysmld)\n"));
    const g = await gradeWorkspace(d);
    expect(g.checks.find(byId("diagram-links-parse"))!.details).toEqual(["../../M-OV-1.sysmld: does not parse"]);
  });

  it("checks the SV-1 structure diagram for a composition edge (#187)", async () => {
    const d = ws();
    writeFileSync(join(d, "M.sysml"), STRUCT_MODEL);
    expect((await gradeWorkspace(d)).checks.find(byId("sv1-structure"))!.details).toEqual(["no *SV-1-Structure*.sysmld diagram"]);
    writeFileSync(join(d, "M-SV-1-Structure.sysmld"), structureDiagram(["M::Wheel"]));
    expect((await gradeWorkspace(d)).checks.find(byId("sv1-structure"))!.ok).toBe(false);
    writeFileSync(join(d, "M-SV-1-Structure.sysmld"), structureDiagram());
    expect((await gradeWorkspace(d)).checks.find(byId("sv1-structure"))!.ok).toBe(true);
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

  it("picks the generated document, not the first Markdown file", async () => {
    const d = ws();
    writeFileSync(join(d, "M.sysml"), "package M { }");
    mkdirSync(join(d, "docs/dodaf"), { recursive: true });
    writeFileSync(join(d, "docs/dodaf/A-notes.md"), "# notes\n");
    writeFileSync(join(d, "docs/dodaf/M.md"), doc(VIEW_IDS));
    const g = await gradeWorkspace(d);
    expect(g.checks.find(byId("views-17"))!.ok).toBe(true);
  });

  it("requires non-empty section content for a view", async () => {
    expect(viewsInDocument("## AV-1 A\n\n## AV-2 B\ntext\n")).toEqual(["AV-2"]);
    expect(viewsInDocument("## OV-6c Trace\n_Skipped: A Sequence View needs a message trace._\n\n## AV-2 B\ntext\n")).toEqual(["AV-2"]);
    const d = ws();
    writeFileSync(join(d, "M.sysml"), "package M { }");
    mkdirSync(join(d, "docs/dodaf"), { recursive: true });
    writeFileSync(join(d, "docs/dodaf/M.md"), doc(VIEW_IDS.slice(1)) + "## AV-1 Empty\n");
    const g = await gradeWorkspace(d);
    expect(g.checks.find(byId("views-17"))!.details).toEqual(["missing AV-1"]);
  });

  it("rejects a link to a directory", async () => {
    const d = ws();
    writeFileSync(join(d, "M.sysml"), "package M { }");
    mkdirSync(join(d, "docs/dodaf/images"), { recursive: true });
    writeFileSync(join(d, "docs/dodaf/M.md"), doc(VIEW_IDS, "[dir](images)\n"));
    const g = await gradeWorkspace(d);
    expect(g.checks.find(byId("links-resolve"))!.details).toEqual(["images: not a file"]);
  });
});
