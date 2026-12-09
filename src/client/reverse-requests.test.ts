import { mkdirSync, mkdtempSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import * as path from "node:path";
import { describe, expect, it } from "vitest";
import { isInside, runUiTool } from "./reverse-requests.js";

describe("isInside", () => {
  it("resolves .., absolute paths and symlinks", () => {
    const d = mkdtempSync(path.join(tmpdir(), "sysml-inside-"));
    try {
      mkdirSync(path.join(d, "ws", "sub"), { recursive: true });
      mkdirSync(path.join(d, "out"));
      const ws = [path.join(d, "ws")];
      expect(isInside(path.join(d, "ws", "a.sysml"), ws)).toBe(true);
      expect(isInside(path.join(d, "ws", "new", "b.sysml"), ws)).toBe(true);
      expect(isInside(path.join(d, "ws", "..", "out", "x.sysml"), ws)).toBe(false);
      expect(isInside(path.join(d, "ws", "new", "..", "..", "out", "x.sysml"), ws)).toBe(false);
      expect(isInside("/etc/passwd", ws)).toBe(false);
      symlinkSync(path.join(d, "out"), path.join(d, "ws", "link"));
      expect(isInside(path.join(d, "ws", "link", "x.sysml"), ws)).toBe(false);
    } finally {
      rmSync(d, { recursive: true, force: true });
    }
  });
});

describe("runUiTool", () => {
  it("passes the tool result through, image as base64", async () => {
    const r = await runUiTool({ name: "sysml_ui_screenshot", arguments: { a: 1 } }, (name, input) =>
      Promise.resolve({ text: `${name} ${JSON.stringify(input)}`, image: { data: new Uint8Array([1, 2, 3]), mimeType: "image/png" } }),
    );
    expect(r).toEqual({ text: 'sysml_ui_screenshot {"a":1}', isError: false, image: { data: "AQID", mimeType: "image/png" } });
  });
  it("turns a thrown error into a tool error", async () => {
    expect(await runUiTool({ name: "sysml_ui_state" }, () => Promise.reject(new Error("boom")))).toEqual({ text: "sysml_ui_state failed: boom", isError: true });
  });
});
