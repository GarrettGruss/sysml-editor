import { mkdirSync, mkdtempSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import * as path from "node:path";
import { describe, expect, it } from "vitest";
import { applyRustPlan, byteToUtf16, isInside, runUiTool, type ApplyPlanHost } from "./reverse-requests.js";
import { sourceOf } from "../edit/hash.js";
import type { PlanSource, TextEdit } from "../edit/index.js";

type Fake = ApplyPlanHost & { docs: Record<string, string>; applied: TextEdit[][]; removed: string[]; open: Set<string>; followed: [string, string][]; failApply?: boolean; failDiagram?: string };

function host(docs: Record<string, string>): Fake {
  const h: Fake = {
    docs,
    applied: [],
    removed: [],
    open: new Set(),
    followed: [],
    contained: (u) => u.startsWith("file:///w/"),
    currentText: (u) => Promise.resolve(docs[u]),
    applyAndSave: (edits: readonly TextEdit[], sources: readonly PlanSource[]) => {
      for (const s of sources) if (docs[s.uri] !== undefined && sourceOf(s.uri, docs[s.uri]!).hash !== s.hash) return Promise.resolve({ ok: false as const, stale: true as const });
      if (h.failApply) return Promise.resolve({ ok: false as const, reason: "refused" });
      h.applied.push([...edits]);
      for (const e of edits) docs[e.uri] = docs[e.uri]!.slice(0, e.range.start) + e.newText + docs[e.uri]!.slice(e.range.end);
      return Promise.resolve({ ok: true as const });
    },
    createFiles: (files) => {
      for (const f of files) {
        if (f.createOnly && docs[f.uri] !== undefined) return Promise.reject(new Error(`${f.uri.split("/").pop()} already exists`));
        docs[f.uri] = f.text;
      }
      return Promise.resolve();
    },
    removeFiles: (uris) => {
      for (const u of uris) {
        delete docs[u];
        h.removed.push(u);
      }
      return Promise.resolve();
    },
    diagramOpen: (u) => h.open.has(u),
    followOpenDiagram: (u, t) => {
      h.followed.push([u, t]);
      return Promise.resolve();
    },
    writeDiagramFiles: (ds) => {
      for (const d of ds) {
        if (d.uri === h.failDiagram) return Promise.reject(new Error("disk full"));
        docs[d.uri] = d.text;
      }
      return Promise.resolve();
    },
    restoreText: (u, t) => {
      docs[u] = t;
      return Promise.resolve();
    },
  };
  return h;
}

describe("byteToUtf16", () => {
  it("maps UTF-8 byte offsets past multi-byte characters", () => {
    const t = "aé€😀b";
    expect([0, 1, 3, 6, 10, 11].map((b) => byteToUtf16(t, b))).toEqual([0, 1, 2, 3, 5, 6]);
  });
});

describe("applyRustPlan", () => {
  const uri = "file:///w/a.sysml";
  const text = "package P { // é\n  part def A;\n}\n";
  const at = Buffer.byteLength(text.slice(0, text.indexOf("A;")));
  const rename = { uri, start: at, end: at + 1, newText: "Body" };

  it("converts offsets and applies through applyAndSave", async () => {
    const h = host({ [uri]: text });
    expect(await applyRustPlan({ edits: [rename], sources: [sourceOf(uri, text)] }, h)).toEqual({ ok: true });
    expect(h.applied[0]![0]!.range).toEqual({ start: text.indexOf("A;"), end: text.indexOf("A;") + 1 });
  });

  it("checks staleness before creating any file", async () => {
    const h = host({ [uri]: text });
    const r = await applyRustPlan({ edits: [rename], sources: [sourceOf(uri, "other")], newFiles: [{ uri: "file:///w/n.sysml", text: "n", createOnly: true }] }, h);
    expect(r).toEqual({ ok: false, stale: true });
    expect(h.docs["file:///w/n.sysml"]).toBeUndefined();
  });

  it("refuses URIs outside the workspace before writing anything", async () => {
    const h = host({ [uri]: text });
    const r = await applyRustPlan({ edits: [rename], sources: [sourceOf(uri, text)], newFiles: [{ uri: "file:///etc/x.sysml", text: "x", createOnly: true }] }, h);
    expect(r.ok).toBe(false);
    expect(h.applied).toHaveLength(0);
  });

  it("honours createOnly and removes files it created when a later step fails", async () => {
    const b = "file:///w/b.sysml";
    const h = host({ [uri]: text, [b]: "keep" });
    expect(await applyRustPlan({ edits: [], newFiles: [{ uri: "file:///w/c.sysml", text: "c", createOnly: true }, { uri: b, text: "new", createOnly: true }] }, h)).toEqual({ ok: false, reason: "b.sysml already exists" });
    expect(h.docs[b]).toBe("keep");
    expect(h.docs["file:///w/c.sysml"]).toBeUndefined();
    h.failApply = true;
    const r = await applyRustPlan({ edits: [rename], sources: [sourceOf(uri, text)], newFiles: [{ uri: "file:///w/d.sysml", text: "d", createOnly: true }] }, h);
    expect(r).toEqual({ ok: false, reason: "refused" });
    expect(h.removed).toContain("file:///w/d.sysml");
  });

  it("writes closed diagrams, leaves open ones to the editor, and rolls everything back when a diagram write fails", async () => {
    const d1 = "file:///w/one.sysmld";
    const d2 = "file:///w/two.sysmld";
    const h = host({ [uri]: text, [d1]: "d1", [d2]: "d2" });
    h.open.add(d2);
    const plan = { edits: [rename], sources: [sourceOf(uri, text), sourceOf(d1, "d1"), sourceOf(d2, "d2")], diagramUpdates: [{ uri: d1, text: "D1" }, { uri: d2, text: "D2" }] };
    expect(await applyRustPlan(plan, h)).toEqual({ ok: true });
    expect(h.docs[d1]).toBe("D1");
    expect(h.docs[d2]).toBe("d2");
    expect(h.followed).toEqual([[d2, "D2"]]);

    const g = host({ [uri]: text, [d1]: "d1", [d2]: "d2" });
    g.failDiagram = d2;
    const r = await applyRustPlan(plan, g);
    expect(r.ok).toBe(false);
    expect(g.docs[uri]).toBe(text);
    expect(g.docs[d1]).toBe("d1");
  });
});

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
