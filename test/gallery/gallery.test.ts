import { createHash } from "node:crypto";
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

describe("viewer in the gallery (D258)", () => {
  const withData = async (version: string, viewer: boolean) => {
    const root = await tmp();
    const dest = await galleryAdd(version, "one-liner", run, report, root);
    await mkdir(join(dest, "viewer"), { recursive: true });
    await writeFile(join(dest, "viewer", "manifest.json"), JSON.stringify({ formatVersion: 1, case: "one-liner", diagrams: [{ id: "diagrams/<b>ov1", title: "<b>OV-1</b>", kind: "actionFlow", kindLabel: "Action Flow View", root: "P" }] }));
    for (const part of ["diagrams", "details"]) {
      await mkdir(join(dest, "viewer", part, "diagrams"), { recursive: true });
      await writeFile(join(dest, "viewer", part, "diagrams", "<b>ov1.json"), "{}");
    }
    if (viewer) {
      await mkdir(join(root, version, "viewer"), { recursive: true });
      await writeFile(join(root, version, "viewer", "index.html"), "<!DOCTYPE html>viewer");
      await writeFile(join(root, version, "viewer", "viewer.js"), "x");
    }
    return root;
  };
  it("copies the version's viewer and links each diagram, with names as text", async () => {
    const root = await withData("0.14.0", true);
    const out = join(await tmp(), "site");
    await galleryBuild(out, root);
    expect(existsSync(join(out, "0.14.0/viewer/viewer.js"))).toBe(true);
    expect(existsSync(join(out, "0.14.0/one-liner/viewer/manifest.json"))).toBe(true);
    const page = await readFile(join(out, "0.14.0/one-liner/index.html"), "utf8");
    expect(page).toContain('href="../viewer/index.html#/one-liner/diagrams%2F%3Cb%3Eov1"');
    expect(page).toContain("&lt;b&gt;OV-1&lt;/b&gt;");
    expect(page).not.toContain("<b>OV-1");
    expect(page).toContain("(Action Flow View)");
  });
  it("stops when a case has viewer data and its version has no viewer", async () => {
    const root = await withData("0.14.0", false);
    await expect(galleryBuild(join(await tmp(), "site"), root)).rejects.toThrow(/has no viewer/);
  });
  it("stops when a file of the manifest was not committed, or the data is for another case", async () => {
    const root = await withData("0.14.0", true);
    const viewer = join(root, "0.14.0/one-liner/viewer");
    await rm(join(viewer, "details"), { recursive: true });
    await expect(galleryBuild(join(await tmp(), "site"), root)).rejects.toThrow(/no viewer\/details\/diagrams\/<b>ov1.json/);
    await writeFile(join(viewer, "manifest.json"), JSON.stringify({ formatVersion: 1, case: "other", diagrams: [] }));
    await expect(galleryBuild(join(await tmp(), "site"), root)).rejects.toThrow(/made for the case other/);
  });
  it("refuses a case called viewer, the folder of the viewer itself", async () => {
    await expect(galleryAdd("0.14.0", "viewer", run, report, await tmp())).rejects.toThrow(/cannot be called viewer/);
  });
  it("builds the same bytes twice", async () => {
    const root = await withData("0.14.0", true);
    const [a, b] = [join(await tmp(), "a"), join(await tmp(), "b")];
    await galleryBuild(a, root);
    await galleryBuild(b, root);
    for (const f of ["index.html", "0.14.0/one-liner/index.html", "0.14.0/viewer/index.html"]) expect(await readFile(join(a, f))).toEqual(await readFile(join(b, f)));
  });
  it("leaves the pages of versions without viewer data as they were (v0.9.0 to v0.13.0), with no viewer link", async () => {
    const before = JSON.parse(await readFile(join(__dirname, "pages-before-viewer.json"), "utf8")) as Record<string, string>;
    const out = join(await tmp(), "site");
    await galleryBuild(out, resolve(__dirname, "../../docs/gallery"));
    for (const [f, hash] of Object.entries(before)) {
      const bytes = await readFile(join(out, f));
      expect(createHash("sha256").update(bytes).digest("hex"), f).toBe(hash);
      expect(bytes.toString()).not.toContain("viewer");
      expect(existsSync(join(out, f, "../../viewer"))).toBe(false);
    }
  });
});
