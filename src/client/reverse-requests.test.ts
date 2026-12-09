import { describe, expect, it } from "vitest";
import { applyRustPlan, byteToUtf16, runUiTool, type ApplyPlanHost } from "./reverse-requests.js";
import { sourceOf } from "../edit/hash.js";
import type { PlanSource, TextEdit } from "../edit/index.js";

function host(docs: Record<string, string>): ApplyPlanHost & { applied: TextEdit[][]; created: unknown[]; written: [string, string][] } {
  const h = {
    applied: [] as TextEdit[][],
    created: [] as unknown[],
    written: [] as [string, string][],
    currentText: (u: string) => Promise.resolve(docs[u]),
    applyAndSave: (edits: readonly TextEdit[], sources: readonly PlanSource[]) => {
      for (const s of sources) if (docs[s.uri] !== undefined && sourceOf(s.uri, docs[s.uri]!).hash !== s.hash) return Promise.resolve({ ok: false as const, stale: true as const });
      h.applied.push([...edits]);
      return Promise.resolve({ ok: true as const });
    },
    createFiles: (files: readonly { uri: string; text: string; createOnly?: boolean }[]) => {
      for (const f of files) if (f.createOnly && docs[f.uri] !== undefined) return Promise.reject(new Error("b.sysml already exists"));
      h.created.push(...files);
      return Promise.resolve();
    },
    writeFile: (u: string, t: string) => {
      h.written.push([u, t]);
      return Promise.resolve();
    },
  };
  return h;
}

describe("byteToUtf16", () => {
  it("maps UTF-8 byte offsets past multi-byte characters", () => {
    const t = "aé€😀b";
    expect(byteToUtf16(t, 0)).toBe(0);
    expect(byteToUtf16(t, 1)).toBe(1);
    expect(byteToUtf16(t, 3)).toBe(2);
    expect(byteToUtf16(t, 6)).toBe(3);
    expect(byteToUtf16(t, 10)).toBe(5);
    expect(byteToUtf16(t, 11)).toBe(6);
  });
});

describe("applyRustPlan", () => {
  const uri = "file:///w/a.sysml";
  const text = "package P { // é\n  part def A;\n}\n";
  it("converts offsets and applies through applyAndSave", async () => {
    const h = host({ [uri]: text });
    const start = Buffer.byteLength(text.slice(0, text.indexOf("A;")));
    const r = await applyRustPlan({ edits: [{ uri, start, end: start + 1, newText: "Body" }], sources: [sourceOf(uri, text)] }, h);
    expect(r).toEqual({ ok: true });
    expect(h.applied[0]![0]!.range).toEqual({ start: text.indexOf("A;"), end: text.indexOf("A;") + 1 });
  });
  it("reports a stale plan", async () => {
    const h = host({ [uri]: text });
    const r = await applyRustPlan({ edits: [{ uri, start: 0, end: 0, newText: "x" }], sources: [sourceOf(uri, "other")] }, h);
    expect(r).toEqual({ ok: false, stale: true });
  });
  it("honours createOnly and writes diagram updates", async () => {
    const b = "file:///w/b.sysml";
    const h = host({ [uri]: text, [b]: "keep" });
    const r = await applyRustPlan({ edits: [], newFiles: [{ uri: b, text: "new", createOnly: true }] }, h);
    expect(r).toEqual({ ok: false, reason: "b.sysml already exists" });
    const ok = await applyRustPlan({ edits: [], newFiles: [{ uri: "file:///w/c.sysml", text: "c", createOnly: true }], diagramUpdates: [{ uri: "file:///w/d.sysmld", text: "{}" }] }, h);
    expect(ok).toEqual({ ok: true });
    expect(h.created).toHaveLength(1);
    expect(h.written).toEqual([["file:///w/d.sysmld", "{}"]]);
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
    const r = await runUiTool({ name: "sysml_ui_state" }, () => Promise.reject(new Error("boom")));
    expect(r).toEqual({ text: "sysml_ui_state failed: boom", isError: true });
  });
});
