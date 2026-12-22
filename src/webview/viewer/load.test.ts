import { describe, expect, it } from "vitest";
import { detailsUrl, diagramUrl, loadManifest, parseHash, type Fetcher } from "./load.js";

const ok = (body: unknown): Fetcher => async () => ({ ok: true, status: 200, json: async () => body });

describe("viewer data loading", () => {
  it("parses the address", () => {
    expect(parseHash("#/case-a/sub%2Fd%20x/n1")).toEqual({ case: "case-a", diagram: "sub/d x", item: "n1" });
    expect(parseHash("#/case-a")).toEqual({ case: "case-a" });
    expect(parseHash("")).toEqual({});
    expect(parseHash("#/%E0%A4%A")).toEqual({});
  });
  it("builds same-origin relative URLs with each path segment encoded", () => {
    expect(diagramUrl("c", "a/b c")).toBe("../c/viewer/diagrams/a/b%20c.json");
    expect(detailsUrl("c", "x")).toBe("../c/viewer/details/x.json");
  });
  it("refuses a case name that does not look like a gallery case before any request", async () => {
    let called = false;
    const f: Fetcher = async () => { called = true; return { ok: true, status: 200, json: async () => ({}) }; };
    await expect(loadManifest(f, "../../evil")).rejects.toThrow(/does not match/);
    await expect(loadManifest(f, "https://evil.example")).rejects.toThrow();
    expect(called).toBe(false);
  });
  it("reads only its own format version", async () => {
    await expect(loadManifest(ok({ formatVersion: 99, case: "c", diagrams: [] }), "c")).rejects.toThrow(/format/);
    await expect(loadManifest(ok({ formatVersion: 1, case: "c", diagrams: [] }), "c")).resolves.toMatchObject({ case: "c" });
  });
  it("reports a missing file", async () => {
    await expect(loadManifest(async () => ({ ok: false, status: 404, json: async () => ({}) }), "c")).rejects.toThrow(/404/);
  });
});
