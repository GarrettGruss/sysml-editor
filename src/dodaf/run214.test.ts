import { describe, expect, it } from "vitest";
import { ModelIndex } from "../model/index.js";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { dropDanglingImages } from "./document.js";
import { generateDocument } from "./generate.js";
import { FakeDiagrams } from "../agent-tools/test-support.js";

const dir = join(__dirname, "../../test/fixtures/dodaf-run9");
const lib = readFileSync(join(__dirname, "../../resources/dodaf/DoDAF.sysml"), "utf8");
const model = readFileSync(join(dir, "Model.sysml"), "utf8");

type Disk = Map<string, string | Uint8Array>;

/** Runs the generator over an in-memory workspace: `disk` holds the files, `diagrams` the (possibly stale) diagram index. */
async function go(opts: { refresh?: boolean; diagrams?: FakeDiagrams; disk?: Disk; failWrite?: (p: string) => boolean; views?: string[]; model?: string } = {}) {
  const index = new ModelIndex();
  index.setDocument("file:///w/DoDAF.sysml", lib);
  index.setDocument("file:///w/Model.sysml", opts.model ?? model);
  const diagrams = opts.diagrams ?? new FakeDiagrams();
  const out = opts.disk ?? new Map();
  const report = await generateDocument({
    index, root: index.findByQualifiedName("Model")[0]!, folder: "docs/dodaf", imageFormat: "svg", plan: false,
    ...(opts.refresh ? { refresh: true } : {}), ...(opts.views ? { views: opts.views } : {}),
    uriToPath: (u) => (u.startsWith("file:///w/") ? u.slice(10) : undefined),
    files: {
      isTrusted: () => true,
      exists: async (p) => out.has(p) || diagrams.files.has(p),
      writeText: async (p, t) => { if (opts.failWrite?.(p)) throw new Error("disk full"); out.set(p, t); },
      writeBytes: async (p, b) => void out.set(p, b),
      readBytes: async (p) => { const v = out.get(p); return typeof v === "string" ? new TextEncoder().encode(v) : (v ?? new Uint8Array()); },
      remove: async (p) => { out.delete(p); diagrams.files.delete(p); },
    },
    diagrams,
  });
  return { report, out, diagrams, md: out.get("docs/dodaf/Model.md") as string };
}

const links = (md: string) => [...md.matchAll(/!\[[^\]]*\]\(([^)\s]+)\)/g)].map((m) => decodeURIComponent(m[1]!));

describe("DoDAF export robustness (#214)", () => {
  it("never links an image that was not written, and reports a gap", async () => {
    const r = await go({ failWrite: (p) => p.endsWith("OV-2.svg") });
    expect(r.md).toContain("_Image not exported: images/OV-2.svg was not written_");
    for (const l of links(r.md).filter((x) => !x.endsWith(".sysmld"))) expect(r.out.has(`docs/dodaf/${l}`), l).toBe(true);
    expect(r.report.gaps.some((g) => g.message.includes("OV-2") && g.message.includes("not written"))).toBe(true);
  });

  it("gives no notice when only one image fails and others are linked", async () => {
    const diagrams = new FakeDiagrams();
    const real = diagrams.renderImage.bind(diagrams);
    diagrams.renderImage = (async (path: string, f?: "png" | "svg") =>
      path.includes("OV-1") ? { ok: false, reason: "boom" } : real(path, f)) as typeof diagrams.renderImage;
    const r = await go({ diagrams });
    expect(r.report.gaps.some((g) => g.message.includes("OV-1 image not exported"))).toBe(true);
    expect(links(r.md).length).toBeGreaterThan(0);
    expect((r.report as { notice?: string }).notice).toBeUndefined();
  });

  it("reports a failed render in the document, the view note and the gaps", async () => {
    const diagrams = new FakeDiagrams();
    diagrams.image = { ok: false, reason: "No diagram file" };
    const r = await go({ diagrams });
    expect(r.md).toContain("_The image for this view could not be produced._");
    expect(r.report.views.find((v) => v.id === "OV-1")!.note).toContain("image not exported");
    expect((r.report as { notice?: string }).notice).toContain("MCP in VS Code");
    expect(r.report.gaps.some((g) => g.message.includes("OV-1 image not exported: No diagram file"))).toBe(true);
    // No image link, but the live diagram still links (#817).
    expect(links(r.md).every((l) => l.endsWith(".sysmld"))).toBe(true);
    expect(links(r.md).length).toBeGreaterThan(0);
  });

  it("captions the live OV-5b and SV-4 links like a drawn view when the image failed (#817)", async () => {
    const diagrams = new FakeDiagrams();
    diagrams.image = { ok: false, reason: "No diagram file" };
    const r = await go({ diagrams });
    for (const id of ["OV-5b", "SV-4"]) {
      const m = r.md.match(new RegExp(`!\\[${id}\\]\\([^)]+\\.sysmld\\)\\n\\n_${id}[ :]`));
      expect(m, `${id}:\n${r.md}`).not.toBeNull();
    }
  });

  it("replaces links kept from an earlier run when their image is gone", async () => {
    const first = await go();
    const disk: Disk = new Map(first.out);
    disk.delete("docs/dodaf/images/OV-1.svg");
    const second = await go({ disk, diagrams: first.diagrams, views: ["AV-1"] });
    expect(second.md).toContain("images/OV-1.svg was not written");
    expect(second.report.gaps.some((g) => g.message.includes("images/OV-1.svg"))).toBe(true);
  });

  it("dropDanglingImages keeps links to existing files", async () => {
    const r = await dropDanglingImages("![a](images/a%20b.svg) ![c](images/c.svg)", async (t) => t === "images/a b.svg");
    expect(r.text).toBe("![a](images/a%20b.svg) _Image not exported: images/c.svg was not written_");
    expect(r.missing).toEqual(["images/c.svg"]);
  });

  it("ignores a stale diagram index entry whose file is gone (recreates the diagram)", async () => {
    const seed = await go();
    const doc = seed.diagrams.files.get("Model-OV-1.sysmld")!;
    const stale = new FakeDiagrams();
    stale.files.set("Model-OV-1.sysmld", doc);
    // The index lists the diagram but the file system no longer has it.
    const index = new ModelIndex();
    index.setDocument("file:///w/DoDAF.sysml", lib);
    index.setDocument("file:///w/Model.sysml", model);
    const out: Disk = new Map();
    const report = await generateDocument({
      index, root: index.findByQualifiedName("Model")[0]!, folder: "docs/dodaf", imageFormat: "svg", plan: false,
      uriToPath: (u) => u.slice(10),
      files: { isTrusted: () => true, exists: async (p) => out.has(p), writeText: async (p, t) => void out.set(p, t), writeBytes: async (p, b) => void out.set(p, b), readBytes: async () => new Uint8Array() },
      diagrams: { ...stale, list: () => stale.list(), create: (r: Parameters<FakeDiagrams["create"]>[0]) => { stale.files.delete("Model-OV-1.sysmld"); return stale.create(r); }, renderImage: (p: string, f?: "png" | "svg") => stale.renderImage(p, f) } as unknown as FakeDiagrams,
    });
    expect(report.views.find((v) => v.id === "OV-1")!.diagramCreated).toBe(true);
  });

  it("refresh recreates existing diagrams from the model; without it they are kept; an open one is kept", async () => {
    const diagrams = new FakeDiagrams();
    const disk: Disk = new Map();
    await go({ diagrams, disk });
    const kept = await go({ diagrams, disk });
    expect(kept.report.views.find((v) => v.id === "CV-2")!.diagramCreated).toBe(false);
    const re = await go({ diagrams, disk, refresh: true });
    expect(re.report.views.find((v) => v.id === "CV-2")!.diagramCreated).toBe(true);
    diagrams.open.add("Model-CV-2.sysmld");
    diagrams.unsaved.add("Model-CV-2.sysmld");
    const open = await go({ diagrams, disk, refresh: true });
    expect(open.report.views.find((v) => v.id === "CV-2")!.diagramCreated).toBe(false);
    expect(open.report.views.find((v) => v.id === "CV-2")!.kept).toBe(true);
    const gap = JSON.stringify(open.report).match(/\{[^{}]*refresh kept Model-CV-2[^{}]*\}/);
    expect(gap?.[0]).toContain('"view":"CV-2"');
  });

  it("refresh recreates an open diagram without unsaved changes and reloads its editor (#309)", async () => {
    const diagrams = new FakeDiagrams();
    const disk: Disk = new Map();
    await go({ diagrams, disk });
    diagrams.open.add("Model-CV-2.sysmld");
    const r = await go({ diagrams, disk, refresh: true });
    expect(r.report.views.find((v) => v.id === "CV-2")!.diagramCreated).toBe(true);
    expect(diagrams.reloaded).toEqual(["Model-CV-2.sysmld"]);
    expect(r.report.views.find((v) => v.id === "CV-2")!.reloaded).toBe(true);
    expect(JSON.stringify(r.report.gaps)).not.toContain("refresh kept");
  });

  it("SV-5a says when no requirements are traced (#314)", async () => {
    const noReqs = model.replace(/requirement <.R\d.> \w+ \{[^}]*\}/g, "");
    expect(noReqs).not.toContain("requirement <");
    const r = await go({ views: ["SV-5a"], model: noReqs });
    expect(r.md).toContain("The model has no requirements to trace.");
  });

  it("refresh puts a diagram back when it cannot be recreated", async () => {
    const diagrams = new FakeDiagrams();
    const disk: Disk = new Map();
    await go({ diagrams, disk });
    const before = diagrams.files.get("Model-CV-2.sysmld");
    disk.set("Model-CV-2.sysmld", "saved");
    const create = diagrams.create.bind(diagrams);
    diagrams.create = async (r) => { if (r.path === "Model-CV-2.sysmld") throw new Error("boom"); return create(r); };
    const re = await go({ diagrams, disk, refresh: true });
    expect(re.report.views.find((v) => v.id === "CV-2")!.status).toBe("skipped");
    expect(disk.get("Model-CV-2.sysmld")).toBeDefined();
    expect(before).toBeDefined();
  });

  it("SV-1 draws no `ref item` nodes", async () => {
    const r = await go();
    const sv1 = r.diagrams.files.get("Model-SV-1.sysmld");
    if (!sv1 || sv1 === "invalid") throw new Error("missing");
    expect(sv1.nodes.some((n) => /callStandard|alertStandard|radioStandard/.test(n.ref ?? ""))).toBe(false);
    expect(sv1.nodes.length).toBeGreaterThan(1);
  });
});

describe("live diagram links (#686)", () => {
  it("links the .sysmld next to the static image by default, and only one of them on request", async () => {
    const { linkDiagrams } = await import("./generate.js");
    const map = new Map([["images/OV-2.svg", "Model-OV-2.sysmld"]]);
    const md = "![OV-2 Operational](images/OV-2.svg)\n";
    expect(linkDiagrams(md, map, "docs/dodaf", "both")).toBe("![OV-2 Operational](../../Model-OV-2.sysmld)\n\n[static image](images/OV-2.svg)\n");
    expect(linkDiagrams(md, map, "docs/dodaf", "sysmld")).toBe("![OV-2 Operational](../../Model-OV-2.sysmld)\n");
    expect(linkDiagrams(md, map, "docs/dodaf", "svg")).toBe(md);
  });
});
