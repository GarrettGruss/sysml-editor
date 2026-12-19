import { existsSync } from "node:fs";
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { galleryBuild } from "../../scripts/gallery-build";
import { galleryAdd, parseScores, renderMarkdown } from "../../scripts/gallery-lib";

const run = resolve(__dirname, "fixture-run");
const report = resolve(__dirname, "report.md");
const tmps: string[] = [];
const tmp = async () => {
  const d = await mkdtemp(join(tmpdir(), "gallery-"));
  tmps.push(d);
  return d;
};
afterEach(async () => {
  while (tmps.length) await rm(tmps.pop()!, { recursive: true, force: true });
});

describe("gallery-add", () => {
  it("copies report, model, diagrams, document and images", async () => {
    const out = await galleryAdd("0.9.0", "one-liner", run, report, await tmp());
    for (const f of ["report.md", "model/model.sysml", "model/diagrams/ov1.sysmld", "document/dodaf.md", "document/images/ov1.svg"]) expect(existsSync(join(out, f)), f).toBe(true);
  });
  it("copies the linked .sysmld files and points the document at the copies (#686)", async () => {
    const d = await tmp();
    await cp(run, d, { recursive: true });
    await writeFile(join(d, "docs/dodaf/dodaf.md"), "# D\n\n![OV-1](../../diagrams/ov1.sysmld)\n\n[static image](images/ov1.svg)\n");
    const out = await galleryAdd("0.9.0", "c", d, report, await tmp());
    expect(existsSync(join(out, "document/diagrams/ov1.sysmld"))).toBe(true);
    const md = await readFile(join(out, "document/dodaf.md"), "utf8");
    expect(md).toContain("![OV-1](diagrams/ov1.sysmld)");
  });
  it("refuses a document without SVG images", async () => {
    const d = await tmp();
    await mkdir(join(d, "docs/dodaf"), { recursive: true });
    await writeFile(join(d, "docs/dodaf/dodaf.md"), "# D\n");
    await expect(galleryAdd("0.9.0", "c", d, report, await tmp())).rejects.toThrow(/no SVG images/);
  });
  it("refuses links to missing images", async () => {
    const d = await tmp();
    await cp(run, d, { recursive: true });
    await writeFile(join(d, "docs/dodaf/dodaf.md"), "# D\n\n![x](images/gone.svg)\n");
    await expect(galleryAdd("0.9.0", "c", d, report, await tmp())).rejects.toThrow(/missing: images\/gone.svg/);
  });
});

describe("gallery-build", () => {
  it("parses the scores table", async () => {
    expect(parseScores(await readFile(report, "utf8"))).toEqual({ Traceability: 4, Decomposition: 4 });
  });
  it("builds index, case page and trend page; an empty gallery builds nothing", async () => {
    const root = await tmp();
    const out = join(await tmp(), "site");
    expect(await galleryBuild(out, root)).toBe(false);
    expect(existsSync(out)).toBe(false);
    await galleryAdd("0.9.0", "one-liner", run, report, root);
    await galleryAdd("0.10.0", "one-liner", run, report, root);
    expect(await galleryBuild(out, root)).toBe(true);
    expect(await readFile(join(out, "index.html"), "utf8")).toContain("0.9.0/one-liner/index.html");
    const casePage = await readFile(join(out, "0.9.0/one-liner/index.html"), "utf8");
    expect(casePage).toContain('src="document/images/ov1.svg"');
    expect(casePage).toContain("model/model.sysml");
    expect(existsSync(join(out, "0.9.0/one-liner/document/images/ov1.svg"))).toBe(true);
    const trend = await readFile(join(out, "trend.html"), "utf8");
    expect(trend).toContain("<th>0.9.0</th><th>0.10.0</th>");
    expect(trend).toContain("<td>Traceability</td><td>4</td><td>4</td>");
  });
});

describe("renderMarkdown", () => {
  it("escapes HTML and drops unsafe links", () => {
    const h = renderMarkdown('<script>alert(1)</script> [a](javascript:x) [b](data:text/html,x) [c](vbscript:x) ![i](javascript:x) ![q"](ok.svg)');
    expect(h).not.toContain("<script>");
    expect(h).not.toMatch(/javascript:|data:|vbscript:/);
    expect(h).toContain("&lt;script&gt;");
    expect(h).not.toContain('alt="q"');
  });
});

describe("validation and link rewrite", () => {
  it("refuses invalid version and case names", async () => {
    await expect(galleryAdd("x", "c", run, report, await tmp())).rejects.toThrow(/version/);
    await expect(galleryAdd("0.9.0", "../c", run, report, await tmp())).rejects.toThrow(/case name/);
  });
  it("rewrites relative href and src only", async () => {
    const d = await tmp();
    await cp(run, d, { recursive: true });
    await writeFile(join(d, "docs/dodaf/dodaf.md"), "[r](a.md) [abs](/x) [h](#top) [u](https://e.com) ![i](images/ov1.svg)\n");
    const root = await tmp();
    const out = join(await tmp(), "site");
    await galleryAdd("0.9.0", "c", d, report, root);
    await galleryBuild(out, root);
    const p = await readFile(join(out, "0.9.0/c/index.html"), "utf8");
    expect(p).toContain('href="document/a.md"');
    expect(p).toContain('href="/x"');
    expect(p).toContain('href="#top"');
    expect(p).toContain('href="https://e.com"');
    expect(p).toContain('src="document/images/ov1.svg"');
  });
});
