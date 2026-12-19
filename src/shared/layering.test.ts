import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve, dirname } from "node:path";
import { describe, expect, it } from "vitest";

const SRC = resolve(__dirname, "..");
const CORE = ["agent-tools"];

function files(dir: string, out: string[] = []): string[] {
  for (const n of readdirSync(dir)) {
    if (n === "generated" || n === "node_modules") continue;
    const p = join(dir, n);
    if (statSync(p).isDirectory()) files(p, out);
    else if (/\.ts$/.test(n)) out.push(p);
  }
  return out;
}

/** Module specifiers of every import/export-from/dynamic import in a file. */
function specifiers(file: string): string[] {
  const text = readFileSync(file, "utf8");
  const out: string[] = [];
  for (const m of text.matchAll(/(?:from|import)\s*\(?\s*["']([^"']+)["']/g)) out.push(m[1]!);
  return out;
}

/** Top-level src directory a relative specifier lands in (or the bare module name). */
function target(file: string, spec: string): string | undefined {
  if (!spec.startsWith(".")) return undefined;
  const rel = relative(SRC, resolve(dirname(file), spec));
  return rel.split(/[\\/]/)[0];
}

describe("layering", () => {
  it("webview code does not import the extension-side model folders", () => {
    const bad = files(join(SRC, "webview")).filter((f) => !f.endsWith(".test.ts")).flatMap((f) => specifiers(f).filter((s) => { const t = target(f, s); return t !== undefined && CORE.includes(t); }).map((s) => `${relative(SRC, f)} -> ${s}`));
    expect(bad).toEqual([]);
  });

  it("shared code imports neither the core, the extension host nor vscode", () => {
    const bad = files(join(SRC, "shared")).filter((f) => !f.endsWith(".test.ts")).flatMap((f) => specifiers(f).filter((s) => {
      if (s === "vscode" || s.startsWith("node:")) return true;
      const t = target(f, s);
      return t !== undefined && t !== "shared";
    }).map((s) => `${relative(SRC, f)} -> ${s}`));
    expect(bad).toEqual([]);
  });
});
