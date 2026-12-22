import { readFileSync } from "node:fs";
import * as path from "node:path";
import { describe, expect, it } from "vitest";
import { modelOf } from "../../test/support/model.js";
import { DiagramCache, linkTarget, resolveLinkedDiagram, type LinkContext } from "./resolve.js";

const dir = path.resolve(import.meta.dirname, "../../test/fixtures/workspace-basic");
const file = (n: string) => path.join(dir, n);
const index = await modelOf({ "file:///ws/ports.sysml": readFileSync(file("ports.sysml"), "utf8") });
const broken = await modelOf({ "file:///ws/ports.sysml": "package P { part def A { " }, { library: false });
const ctx = (over: Partial<LinkContext> = {}): LinkContext => ({
  markdownPath: file("notes/readme.md"), index, modelReady: true, rootUri: `file://${dir}`, roots: [dir],
  readFile: (f) => { try { return readFileSync(f, "utf8"); } catch { return undefined; } },
  toUri: (f) => `file://${f}`, ...over,
});

describe("linked diagram resolution", () => {
  it("resolves relative links from the Markdown file's folder", () => {
    expect(linkTarget(file("notes/readme.md"), "../ports-general.sysmld#top")).toBe(file("ports-general.sysmld"));
    expect(linkTarget(file("notes/readme.md"), "other.md")).toBeUndefined();
  });

  it("resolves a leading slash against the workspace folder", () => {
    expect(linkTarget(file("notes/readme.md"), "/ports-general.sysmld", `file://${dir}`)).toBe(file("ports-general.sysmld"));
    expect(resolveLinkedDiagram("/ports-general.sysmld", ctx()).ok).toBe(true);
  });

  it("refuses targets outside the workspace folders and does not echo file contents", () => {
    for (const href of ["../../outside.sysmld", "/../outside.sysmld", `file://${path.dirname(dir)}/x.sysmld`]) {
      const r = resolveLinkedDiagram(href, ctx({ readFile: () => "SECRET" }));
      expect(r, href).toEqual({ ok: false, message: expect.stringContaining("outside the workspace folders") });
    }
    const bad = resolveLinkedDiagram("../x.sysmld", ctx({ readFile: () => "SECRET-TEXT {" }));
    expect(JSON.stringify(bad)).not.toContain("SECRET");
  });

  it("caches per file until the mtime or revision changes", () => {
    const c = new DiagramCache();
    let n = 0;
    const make = () => { n++; return { ok: false as const, message: "m" }; };
    c.get("f", 1, 1, make); c.get("f", 1, 1, make);
    expect(n).toBe(1);
    c.get("f", 2, 1, make); c.get("f", 2, 2, make);
    expect(n).toBe(3);
  });

  it("returns the view model of a valid diagram and writes nothing", () => {
    const r = resolveLinkedDiagram("../ports-general.sysmld", ctx());
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.viewModel.nodes.length).toBeGreaterThan(0);
  });

  it("says so for a missing file, an unreadable file and a model that is not loaded", () => {
    const missing = resolveLinkedDiagram("../nope.sysmld", ctx());
    expect(missing).toEqual({ ok: false, message: expect.stringContaining("nope.sysmld was not found") });
    const bad = resolveLinkedDiagram("../x.sysmld", ctx({ readFile: () => "{ not json" }));
    expect(bad.ok).toBe(false);
    const v2 = resolveLinkedDiagram("../x.sysmld", ctx({ readFile: () => '{"version":2,"nodes":[],"edges":[]}' }));
    expect(v2).toEqual({ ok: false, message: expect.stringContaining("migrate --to 1") });
    expect(resolveLinkedDiagram("../ports-general.sysmld", ctx({ modelReady: false })).ok).toBe(false);
  });

  it("says so when the model has errors", () => {
    const r = resolveLinkedDiagram("../ports-general.sysmld", ctx({ index: broken }));
    expect(r.ok).toBe(false);
  });
});
