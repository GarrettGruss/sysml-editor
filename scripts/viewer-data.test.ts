import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import * as path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { binary } from "../test/support/model.js";
import { viewerData } from "./viewer-data.js";

process.env["SYSML_BIN"] ??= binary;

const tmp = mkdtempSync(path.join(tmpdir(), "viewer-data-"));
afterAll(() => rmSync(tmp, { recursive: true, force: true }));

const model = `package L { part def Fn; }
package Ph { part m1; }
package A { allocation a1 { @Allocation { source = "e_fn"; target = "e_m1"; } } }
`;
const sidecar = JSON.stringify({ version: 1, elements: { e_fn: { path: ["e_l", "Fn"] }, e_l: { path: ["L"] }, e_ph: { path: ["Ph"] }, e_m1: { path: ["e_ph", "m1"] } } });
const v1of = (nodes: object[]) => JSON.stringify({ version: 1, kind: "general", root: "L", sources: ["m.sysml"], nodes, edges: [] });

function run(name: string, diagrams: Record<string, string>): string {
  const dir = path.join(tmp, name);
  mkdirSync(path.join(dir, ".sysml"), { recursive: true });
  writeFileSync(path.join(dir, "m.sysml"), model);
  writeFileSync(path.join(dir, ".sysml", "ids.json"), sidecar);
  for (const [f, t] of Object.entries(diagrams)) {
    mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
    writeFileSync(path.join(dir, f), t);
  }
  return dir;
}
const tree = (d: string): Record<string, string> => {
  const out: Record<string, string> = {};
  const go = (p: string): void => { for (const e of readdirSync(p, { withFileTypes: true })) e.isDirectory() ? go(path.join(p, e.name)) : (out[path.relative(d, path.join(p, e.name))] = readFileSync(path.join(p, e.name), "utf8")); };
  go(d);
  return out;
};

const v1 = v1of([{ id: "n0", ref: "L::Fn", x: 0, y: 0 }]);
const diagrams = {
  "alloc.sysmld": v1of([{ id: "n0", ref: "L::Fn" }, { id: "n1", ref: "Ph::m1" }]),
  "old/v1.sysmld": v1,
};

describe("viewer-data", () => {
  it("writes manifest, view models and details, with the allocation line and a file with stored positions in a subfolder", async () => {
    const case1 = path.join(tmp, "case1");
    const run1 = run("run1", diagrams);
    await viewerData(run1, case1);
    expect(readFileSync(path.join(run1, ".sysml", "ids.json"), "utf8")).toBe(sidecar);
    const files = tree(path.join(case1, "viewer"));
    expect(Object.keys(files).sort()).toEqual(["details/alloc.json", "details/old/v1.json", "diagrams/alloc.json", "diagrams/old/v1.json", "manifest.json"]);
    const manifest = JSON.parse(files["manifest.json"]!);
    expect(manifest).toMatchObject({ formatVersion: 1, case: "case1" });
    expect(manifest.diagrams.map((d: { id: string }) => d.id)).toEqual(["alloc", "old/v1"]);
    expect(manifest.diagrams[0]).toMatchObject({ kind: "general", kindLabel: "General View" });
    const vm = JSON.parse(files["diagrams/alloc.json"]!);
    expect(vm.edges.filter((e: { style: string }) => e.style === "allocation")).toHaveLength(1);
    const details = JSON.parse(files["details/alloc.json"]!);
    expect(details["n0"]).toMatchObject({ name: "Fn", qualifiedName: "L::Fn", owner: "L" });
    expect(details["n0"].relationships.length).toBeGreaterThan(0);
    expect(JSON.parse(files["diagrams/old/v1.json"]!).nodes).toHaveLength(1);
  });

  it("reads a file whose name holds percent, hash and quote characters, and keeps markup in names as plain JSON text", async () => {
    const name = "it's 100%25 #1 <b>";
    const dir = run("run7", { [`${name}.sysmld`]: v1of([{ id: "n0", ref: "L::'<script>alert(1)</script>\"'" }]) });
    writeFileSync(path.join(dir, "m.sysml"), `package L { part def '<script>alert(1)</script>"'; }\n`);
    await viewerData(dir, path.join(tmp, "case7"));
    const files = tree(path.join(tmp, "case7", "viewer"));
    expect(Object.keys(files).sort()).toEqual([`details/${name}.json`, `diagrams/${name}.json`, "manifest.json"].sort());
    expect(JSON.parse(files["manifest.json"]!).diagrams[0].id).toBe(name);
    expect(JSON.parse(files[`diagrams/${name}.json`]!).nodes[0].label).toBe('<script>alert(1)</script>"');
  });

  it("reads the same files as gallery-add: everything but docs/dodaf", async () => {
    const dir = run("run8", { "docs/dodaf/diagrams/copy.sysmld": v1, "docs/own.sysmld": v1 });
    await viewerData(dir, path.join(tmp, "case8"));
    expect(Object.keys(tree(path.join(tmp, "case8", "viewer"))).sort()).toEqual(["details/docs/own.json", "diagrams/docs/own.json", "manifest.json"]);
  });

  it("lists the diagrams in the order of diagrams.toml, the others after them by path", async () => {
    const dir = run("ordered", { "b.sysmld": v1, "a.sysmld": v1, "z/first.sysmld": v1, "c.sysmld": v1 });
    writeFileSync(path.join(dir, "diagrams.toml"), '[[diagram]]\npath = "z/first.sysmld"\nroot = "L"\n\n[[diagram]]\npath = "c.sysmld"\nroot = "L"\n');
    const to = path.join(tmp, "case-ordered");
    await viewerData(dir, to);
    const m = JSON.parse(readFileSync(path.join(to, "viewer", "manifest.json"), "utf8")) as { diagrams: { id: string }[] };
    expect(m.diagrams.map((d) => d.id)).toEqual(["z/first", "c", "a", "b"]);
  });
  it("two diagrams of one root: each path ends with its own title, and the same title shows the file name (#1032)", async () => {
    const titled = (t?: string) => JSON.stringify({ version: 1, kind: "general", root: "L", sources: ["m.sysml"], nodes: [{ id: "n0", ref: "L::Fn" }], edges: [], ...(t ? { frame: { title: t } } : {}) });
    const dir = run("titles", { "a.sysmld": titled("Map: one"), "b.sysmld": titled("Map: two"), "c.sysmld": titled("Same"), "d.sysmld": titled("Same") });
    const to = path.join(tmp, "case-titles");
    await viewerData(dir, to);
    const m = JSON.parse(readFileSync(path.join(to, "viewer", "manifest.json"), "utf8")) as { diagrams: { id: string; levels: { path: { label: string; to?: string[] }[] } }[] };
    const last = (id: string) => m.diagrams.find((d) => d.id === id)!.levels.path.at(-1)!.label;
    expect([last("a"), last("b"), last("c"), last("d")]).toEqual(["Map: one", "Map: two", "c", "d"]);
    expect(m.diagrams.find((d) => d.id === "a")!.levels.path.at(-2)).toMatchObject({ label: "L", to: ["a", "b", "c", "d"] });
  });
  it("gives the same files for two equal runs", async () => {
    const a = path.join(tmp, "case-a"), b = path.join(tmp, "case-a2");
    await viewerData(run("run2", diagrams), a);
    cpSync(run("run3", diagrams), path.join(tmp, "copy"), { recursive: true });
    await viewerData(path.join(tmp, "copy"), a);
    await viewerData(run("run4", diagrams), b);
    const x = tree(path.join(a, "viewer")), y = tree(path.join(b, "viewer"));
    expect(Object.keys(x)).toEqual(Object.keys(y));
    expect(JSON.parse(x["manifest.json"]!).diagrams).toEqual(JSON.parse(y["manifest.json"]!).diagrams);
    for (const k of Object.keys(x).filter((k) => k !== "manifest.json")) expect(x[k]).toBe(y[k]);
  });

  it("stops and names a version 2 file, which the TypeScript reader does not read yet", async () => {
    const v2 = JSON.stringify({ version: 2, kind: "general", root: { hint: "L" }, sources: [], nodes: [{ key: "n1", hint: "L" }], edges: [] });
    await expect(viewerData(run("run6", { "v2.sysmld": v2 }), path.join(tmp, "case6"))).rejects.toThrow(/v2\.sysmld/);
  });

  it("stops and names a diagram that cannot be built", async () => {
    const dir = run("run5", { ...diagrams, "bad.sysmld": "{ not json" });
    await expect(viewerData(dir, path.join(tmp, "case5"))).rejects.toThrow(/bad\.sysmld/);
  });

  it("stores what is inside each node, the owners of the root and the parent diagram (D255)", async () => {
    const root = (r: string, nodes: object[]) => JSON.stringify({ version: 1, kind: "general", root: r, sources: ["m.sysml"], nodes, edges: [] });
    const dir = run("run9", {
      "top.sysmld": root("L", [{ id: "n0", ref: "L::Fn" }, { id: "n1", ref: "Ph::m1" }]),
      "fn1.sysmld": root("L::Fn", [{ id: "n0", ref: "L::Fn" }]),
      "fn2.sysmld": root("L::Fn", []),
    });
    await viewerData(dir, path.join(tmp, "case9"));
    const m = JSON.parse(readFileSync(path.join(tmp, "case9", "viewer", "manifest.json"), "utf8")).diagrams as { id: string; levels: { inside: Record<string, unknown>; path: { label: string; to?: string[] }[]; parent: unknown[] } }[];
    const by = (id: string) => m.find((d) => d.id === id)!.levels;
    // Two diagrams inside Fn: a chooser; m1 has none; a node never leads to the diagram it is on.
    expect(by("top").inside).toEqual({ n0: { to: ["fn1", "fn2"], path: [{ label: "Fn", qualifiedName: "L::Fn" }] } });
    expect(by("fn1").inside).toEqual({ n0: { to: ["fn2"], path: [{ label: "Fn", qualifiedName: "L::Fn" }] } });
    expect(by("top").path).toEqual([{ label: "L", qualifiedName: "L" }]);
    expect(by("fn1").path).toEqual([{ label: "L", qualifiedName: "L", to: ["top"] }, { label: "Fn", qualifiedName: "L::Fn", to: ["fn1", "fn2"] }, { label: "fn1", title: true }]);
    expect(by("fn1").parent).toEqual([{ diagram: "top", node: "n0" }]);
    expect(by("top").parent).toEqual([]);
  });

  it("stores the path the editor shows for a node inside others, and for a usage shown by its definition (D185)", async () => {
    const root = (r: string, nodes: object[]) => JSON.stringify({ version: 1, kind: "general", root: r, sources: ["m.sysml"], nodes, edges: [] });
    const dir = run("run10", {
      "top.sysmld": root("S", [{ id: "n0", ref: "S::car" }, { id: "n1", ref: "S::car::axle", parent: "n0" }, { id: "n2", ref: "S::car::axle::left", parent: "n1" }]),
      "wheel.sysmld": root("S::Wheel", []),
      "axle.sysmld": root("S::car::axle", []),
    });
    writeFileSync(path.join(dir, "m.sysml"), "package S { part def Wheel { part hub; } part car { part axle { part left : Wheel; } } }\n");
    await viewerData(dir, path.join(tmp, "case10"));
    const m = JSON.parse(readFileSync(path.join(tmp, "case10", "viewer", "manifest.json"), "utf8")).diagrams as { id: string; levels: { inside: Record<string, unknown> } }[];
    expect(m.find((d) => d.id === "top")!.levels.inside).toEqual({
      n1: { to: ["axle"], path: [{ label: "car", qualifiedName: "S::car" }, { label: "axle", qualifiedName: "S::car::axle" }] },
      n2: { to: ["wheel"], viaDefinition: true, path: [{ label: "car", qualifiedName: "S::car" }, { label: "axle", qualifiedName: "S::car::axle", to: ["axle"] }, { label: "left : Wheel", qualifiedName: "S::car::axle::left" }] },
    });
  });
});
