import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { ModelIndex } from "../model/index.js";
import { loadLibrary } from "../model/library.js";
import { computeFileProblems } from "./problems.js";

const release = resolve(__dirname, "../../fixtures/sysml-v2-release");
const libDir = join(release, "sysml.library");
const have = existsSync(libDir);

function sysmlFiles(dir: string, out: string[] = []): string[] {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) sysmlFiles(p, out);
    else if (n.endsWith(".sysml")) out.push(p);
  }
  return out;
}

describe.skipIf(!have)("expression name check on the release fixtures", () => {
  it("reports no unresolved names in expressions in the library or the examples", () => {
    const index = new ModelIndex();
    const lib = loadLibrary(index, libDir);
    const bad: string[] = [];
    for (const uri of lib.uris) {
      if (!uri.endsWith(".sysml")) continue;
      for (const p of computeFileProblems(index, uri).problems)
        if (p.message.includes("in expression")) bad.push(`${uri}:${p.line + 1}: ${p.message}`);
    }
    const examples = sysmlFiles(release).filter((f) => !f.startsWith(libDir));
    expect(examples.length).toBeGreaterThan(0);
    index.setDocuments(examples.map((f) => [`file://${f}`, readFileSync(f, "utf8")] as [string, string]));
    for (const f of examples)
      for (const p of computeFileProblems(index, `file://${f}`).problems)
        if (p.message.includes("in expression")) bad.push(`${f}:${p.line + 1}: ${p.message}`);
    expect(bad.slice(0, 40)).toEqual([]);
  }, 120_000);
});
