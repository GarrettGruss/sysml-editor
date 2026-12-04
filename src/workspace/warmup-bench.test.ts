import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { twoStage } from "../parser/parse-core.js";

const libDir = resolve(__dirname, "../../fixtures/sysml-v2-release/sysml.library");

function files(dir: string, out: string[] = []): string[] {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) files(p, out);
    else if (e.name.endsWith(".sysml")) out.push(p);
  }
  return out;
}

function broken(text: string): string {
  const lines = text.split("\n");
  lines.splice(Math.floor(lines.length / 2), 0, "    attribute broken :> ;");
  return lines.join("\n");
}

describe.skipIf(!existsSync(libDir))("parse worker warm-up cost (#357)", () => {
  it("times the warm-up texts: library files, then error variants", () => {
    const texts = files(libDir).sort().map((f) => readFileSync(f, "utf8"));
    const t0 = performance.now();
    const per: { chars: number; ms: number; broken: boolean }[] = [];
    const run = (t: string, b: boolean) => {
      const s = performance.now();
      twoStage(t);
      per.push({ chars: t.length, ms: performance.now() - s, broken: b });
    };
    for (const t of texts) run(t, false);
    const clean = performance.now() - t0;
    for (const t of texts.filter((_, i) => i % 4 === 0)) run(broken(t), true);
    const total = performance.now() - t0;
    const slow = [...per].sort((a, b) => b.ms - a.ms).slice(0, 5).map((p) => `${p.broken ? "broken " : ""}${p.chars}ch ${Math.round(p.ms)}ms`);
    console.log("warmup-bench", { texts: per.length, cleanMs: Math.round(clean), totalMs: Math.round(total), slow });
    expect(total).toBeLessThan(50_000);
  }, 60_000);
});
