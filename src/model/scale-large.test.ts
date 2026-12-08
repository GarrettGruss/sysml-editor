/**
 * The large-model scale test (SR-PERF-01): about 10 MB of SysML and 150,000 elements over 50 files, parsed and indexed,
 * then an edit, a name lookup and a tree search timed. The times are printed (see docs/performance.md for a recorded run).
 * Budgets: parse and index once under 20 s, an edit (re-parse of one file) under 1 s.
 */
import { describe, expect, it } from "vitest";
import { ModelIndex } from "./index.js";
import { buildElementFilter } from "../tree/tree-model.js";

const FILES = 50;
const DEFS_PER_FILE = 750;
const pad = "generated element with some documentation text so that the file is a realistic size " + "x".repeat(100);
const fileText = (f: number) =>
  `package G${f} {\n` +
  Array.from({ length: DEFS_PER_FILE }, (_, i) => `  part def P${f}_${i} { doc /* ${pad} ${i} */ part sub${i} : P${f}_${Math.max(0, i - 1)} [0..3]; attribute a${i} = ${i}; }`).join("\n") +
  `\n}\n`;

describe("large model", () => {
  it("parses and indexes about 10 MB and 150,000 elements, and edits, finds and searches it quickly", () => {
    const index = new ModelIndex();
    const entries: [string, string][] = Array.from({ length: FILES }, (_, f) => [`file:///w/g${f}.sysml`, fileText(f)]);
    const bytes = entries.reduce((n, [, t]) => n + t.length, 0);
    let t = performance.now();
    index.setDocuments(entries);
    const parseMs = performance.now() - t;
    let count = 0;
    const walk = (e: { members: readonly unknown[] }) => { count++; for (const m of e.members as { members: readonly unknown[] }[]) walk(m); };
    for (const u of index.uris()) for (const r of index.getDocument(u)!.model.roots) walk(r);
    t = performance.now();
    const found = index.findByQualifiedName(`G${FILES - 1}::P${FILES - 1}_${DEFS_PER_FILE - 1}`);
    const lookupMs = performance.now() - t;
    t = performance.now();
    index.setDocument("file:///w/g7.sysml", fileText(7).replace("P7_5 {", "P7_5x {"));
    const editMs = performance.now() - t;
    t = performance.now();
    const hits = buildElementFilter(index, "P3_99").matches;
    const searchMs = performance.now() - t;
    console.log(`scale: ${(bytes / 1e6).toFixed(1)} MB, ${count} elements; parse+index ${parseMs.toFixed(0)} ms, lookup ${lookupMs.toFixed(2)} ms, edit (one file) ${editMs.toFixed(0)} ms, search ${searchMs.toFixed(0)} ms (${hits} hits)`);
    expect(bytes).toBeGreaterThan(8_000_000);
    expect(count).toBeGreaterThan(140_000);
    expect(found).toHaveLength(1);
    expect(hits).toBeGreaterThan(0);
    expect(parseMs).toBeLessThan(20_000);
    expect(editMs).toBeLessThan(1000);
  }, 180_000);
});
