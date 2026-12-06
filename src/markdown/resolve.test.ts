import { readFileSync } from "node:fs";
import * as path from "node:path";
import { describe, expect, it } from "vitest";
import { ModelIndex } from "../model/index.js";
import { linkTarget, resolveLinkedDiagram, type LinkContext } from "./resolve.js";

const dir = path.resolve(import.meta.dirname, "../../test/fixtures/workspace-basic");
const file = (n: string) => path.join(dir, n);
const index = new ModelIndex();
index.setDocument("file:///ws/ports.sysml", readFileSync(file("ports.sysml"), "utf8"));
const ctx = (over: Partial<LinkContext> = {}): LinkContext => ({
  markdownPath: file("notes/readme.md"), index, modelReady: true, rootUri: "file:///ws",
  readFile: (f) => { try { return readFileSync(f, "utf8"); } catch { return undefined; } },
  toUri: (f) => `file://${f}`, ...over,
});

describe("linked diagram resolution", () => {
  it("resolves relative links from the Markdown file's folder", () => {
    expect(linkTarget(file("notes/readme.md"), "../ports-general.sysmld#top")).toBe(file("ports-general.sysmld"));
    expect(linkTarget(file("notes/readme.md"), "other.md")).toBeUndefined();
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
    expect(resolveLinkedDiagram("../ports-general.sysmld", ctx({ modelReady: false })).ok).toBe(false);
  });

  it("says so when the model has errors", () => {
    const broken = new ModelIndex();
    broken.setDocument("file:///ws/ports.sysml", "package P { part def A { ");
    const r = resolveLinkedDiagram("../ports-general.sysmld", ctx({ index: broken }));
    expect(r.ok).toBe(false);
  });
});
