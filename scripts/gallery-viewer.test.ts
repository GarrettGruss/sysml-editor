import { mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import * as path from "node:path";
import { gzipSync } from "node:zlib";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildViewer } from "./gallery-viewer.js";

const repo = path.resolve(import.meta.dirname, "..");
const out = mkdtempSync(path.join(tmpdir(), "viewer-page-"));
afterAll(() => rmSync(out, { recursive: true, force: true }));
beforeAll(async () => { await buildViewer(out); }, 60_000);
const read = (f: string): string => readFileSync(path.join(out, f), "utf8");

describe("viewer page", () => {
  it("writes the three files and nothing of the VS Code API", () => {
    const js = read("viewer.js");
    expect(js).not.toContain("acquireVsCodeApi");
    expect(js).not.toMatch(/require\(["']vscode["']\)/);
    expect(read("index.html")).toContain('src="viewer.js"');
  });
  it("stays within the size limits (D259)", () => {
    expect(statSync(path.join(out, "viewer.js")).size).toBeLessThanOrEqual(2_000_000);
    expect(gzipSync(readFileSync(path.join(out, "viewer.js"))).length).toBeLessThanOrEqual(600_000);
    expect(statSync(path.join(out, "viewer.css")).size).toBeLessThanOrEqual(60_000);
  });
  it("defines every --vscode-* variable that diagram.css reads", () => {
    const used = new Set(readFileSync(path.join(repo, "src/webview/diagram/diagram.css"), "utf8").match(/--vscode-[A-Za-z-]+/g));
    const defined = new Set([...read("viewer.css").matchAll(/(--vscode-[A-Za-z-]+)\s*:/g)].map((m) => m[1]));
    expect([...used].filter((v) => !defined.has(v))).toEqual([]);
  });
  it("leaves --vscode-contrastBorder unset outside forced colours, because diagram.css paints every line with it when it has a value", () => {
    const css = readFileSync(path.join(repo, "src/webview/viewer/viewer-vars.css"), "utf8");
    const values = [...css.slice(0, css.indexOf("forced-colors: active")).matchAll(/--vscode-contrastBorder\s*:\s*([^;]+);/g)].map((m) => m[1]);
    expect(values.length).toBeGreaterThan(0);
    expect(new Set(values)).toEqual(new Set(["initial"]));
  });
  it("defines them for light, dark and forced colours", () => {
    const css = read("viewer.css");
    expect(css).toContain("prefers-color-scheme: dark");
    expect(css).toContain('[data-theme="dark"]');
    expect(css).toContain("forced-colors: active");
  });
  it("has the content security policy and the static HTTP line, and no inline style or script", () => {
    const html = read("index.html");
    expect(html).toContain("default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'none'");
    expect(html).toContain('id="needs-http"');
    expect(html).not.toMatch(/<style|style="|<script(?![^>]*\ssrc=)/);
  });
  it("makes the same bytes twice", async () => {
    const again = mkdtempSync(path.join(tmpdir(), "viewer-page-"));
    try {
      await buildViewer(again);
      for (const f of ["viewer.js", "viewer.css", "index.html"]) expect(readFileSync(path.join(again, f), "utf8")).toBe(read(f));
    } finally { rmSync(again, { recursive: true, force: true }); }
  }, 60_000);
});
