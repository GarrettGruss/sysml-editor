import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { ModelIndex } from "./index.js";
import { loadLibrary } from "./library.js";
import type { Element } from "./types.js";

const dir = resolve(__dirname, "../../test/fixtures/resolver-scale");
const libDir = resolve(__dirname, "../../fixtures/sysml-v2-release/sysml.library");
const model = readFileSync(resolve(dir, "model.sysml"), "utf8");
const dodaf = readFileSync(resolve(dir, "DoDAF.sysml"), "utf8");

/** N copies of a workspace whose files all declare root packages `Model` and `DoDAF`. */
function build(copies: number): ModelIndex {
  const index = new ModelIndex();
  if (existsSync(libDir)) loadLibrary(index, libDir);
  const files: [string, string][] = [];
  for (let i = 0; i < copies; i++) {
    files.push([`file:///run${i}/model.sysml`, model], [`file:///run${i}/DoDAF.sysml`, dodaf]);
  }
  index.setDocuments(files);
  return index;
}

/** Cold-resolve every type, specialization and import reference of the last copy's model. */
function resolveAllRefs(index: ModelIndex, copies: number, everyCopy = false): { ms: number; count: number } {
  const docs = (everyCopy ? [...Array(copies).keys()] : [copies - 1]).map((i) => index.getDocument(`file:///run${i}/model.sysml`)!);
  const walk = (e: Element, out: Element[]) => {
    out.push(e);
    for (const m of e.members) walk(m, out);
  };
  const all: Element[] = [];
  for (const doc of docs) for (const r of doc.model.roots) walk(r, all);
  const start = performance.now();
  let count = 0;
  for (const e of all) {
    for (const t of [...e.typeNames, ...e.specializes, ...e.subsets, ...e.redefines, ...e.references, ...e.ends,
      ...(e.importInfo ? [e.importInfo.target] : [])]) {
      index.resolveAll(t, e);
      count++;
    }
  }
  return { ms: performance.now() - start, count };
}

describe("resolver scaling with same-named root packages", () => {
  it("stays fast and roughly linear as copies grow", () => {
    // Shared CI runners add large one-off pauses (GC, noisy neighbours, JIT warm-up) to any single timing.
    // Noise only ever adds time, so take the minimum of several runs per size, after a warm-up. Quadratic
    // growth raises every run, so the minimum still shows it (about 13x against the 8x bound).
    resolveAllRefs(build(10), 10);
    const timings = new Map<number, number>();
    for (const n of [10, 20, 37]) {
      const runs: number[] = [];
      for (let i = 0; i < 5; i++) {
        const { ms, count } = resolveAllRefs(build(n), n);
        expect(count).toBeGreaterThan(30);
        runs.push(ms);
      }
      timings.set(n, Math.min(...runs));
    }
    console.log("resolver-scale ms", Object.fromEntries(timings));
    expect(timings.get(37)!).toBeLessThan(1000);
    // linear would be 3.7x; allow generous slack, quadratic or worse would be 13x+
    expect(timings.get(37)! / Math.max(timings.get(10)!, 20)).toBeLessThan(8);
  }, 60_000); // building the copies dominates on slow CI runners; the assertions above time resolution only
});

describe("resolver memo across edits (#357)", () => {
  it("re-resolving after an edit in another file stays within a generous bound", () => {
    const copies = 37;
    const index = new ModelIndex();
    if (existsSync(libDir)) loadLibrary(index, libDir);
    const files: [string, string][] = [];
    // Distinct root package names per copy, like a real workspace.
    const rename = (t: string, i: number) => t.replace(/\b(Model|DoDAF)\b/g, (m) => `${m}${i}`);
    for (let i = 0; i < copies; i++) {
      files.push([`file:///run${i}/model.sysml`, rename(model, i)], [`file:///run${i}/DoDAF.sysml`, rename(dodaf, i)]);
    }
    index.setDocuments(files);
    const cold = resolveAllRefs(index, copies, true);
    expect(cold.count).toBeGreaterThan(30);
    const warm = resolveAllRefs(index, copies, true);
    index.setDocument("file:///run0/model.sysml", rename(model, 0) + "\n// edited\n");
    const afterEdit = resolveAllRefs(index, copies, true);
    console.log("resolver-memo-edit ms", { cold: cold.ms, warm: warm.ms, afterEdit: afterEdit.ms });
    expect(afterEdit.ms).toBeLessThan(Math.max(cold.ms * 3, 1000)); // generous bound; see the logged numbers
  }, 60_000);
});
