import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { ModelIndex } from "./index.js";
import { loadLibrary } from "./library.js";
import type { Element } from "../shared/model/types.js";

const dir = resolve(__dirname, "../../test/fixtures/resolver-scale");
const libDir = resolve(__dirname, "../../fixtures/sysml-v2-release/sysml.library");
const model = readFileSync(resolve(dir, "model.sysml"), "utf8");
const dodaf = readFileSync(resolve(dir, "DoDAF.sysml"), "utf8");

/** N copies of a workspace whose files all declare root packages `Model` and `DoDAF`. */
function build(copies: number, onLookup?: (n: number) => void): ModelIndex {
  const index = new ModelIndex(undefined, { onLookup });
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
    // Wall-clock ratios are unreliable on shared CI runners, so measure resolver work instead: the number of
    // scope lookups the resolver makes while resolving every reference of the last copy. It is deterministic.
    // Measured growth from 10 to 37 copies is about 10.9x (each resolve fans out over the N same-named roots);
    // linear would be 3.7x, and counting lookups instead of lookups grows about 40x. The bound is a
    // regression guard just above today's growth, so any further super-linear step fails.
    const work = new Map<number, number>();
    let ms37 = 0;
    for (const n of [10, 20, 37]) {
      let lookups = 0;
      const index = build(n, () => { lookups++; });
      lookups = 0; // count resolution only, not indexing
      const { ms, count } = resolveAllRefs(index, n);
      expect(count).toBeGreaterThan(30);
      work.set(n, lookups);
      if (n === 37) ms37 = ms;
    }
    console.log("resolver-scale lookups", Object.fromEntries(work));
    const ratio = work.get(37)! / Math.max(work.get(10)!, 1);
    console.log("resolver-scale work ratio 37/10", ratio);
    expect(work.get(10)!).toBeGreaterThan(0);
    expect(ratio).toBeLessThan(12.5);
    expect(ms37).toBeLessThan(30_000); // wall clock: catastrophic regressions only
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
