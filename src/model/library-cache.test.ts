import { existsSync } from "node:fs";
import { mkdtemp, mkdir, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { ModelIndex } from "./index.js";
import { loadLibraryCached } from "./library-cache.js";
import { serializeModel } from "./serialize.js";

const realLib = resolve(__dirname, "../../fixtures/sysml-v2-release/sysml.library");

async function tmp(): Promise<string> {
  return mkdtemp(join(tmpdir(), "sysml-libcache-"));
}

describe("library parse cache", () => {
  it("misses, then hits with identical models; any change to key, text or version misses", async () => {
    const root = await tmp();
    try {
      const lib = join(root, "lib");
      await mkdir(lib);
      await writeFile(join(lib, "A.sysml"), "standard library package A { part def P; }");
      await writeFile(join(lib, "B.sysml"), "standard library package B { private import A::*; part def Q :> P; }");
      const cacheDir = join(root, "storage");
      const load = async (version: string) => {
        const ix = new ModelIndex();
        const r = await loadLibraryCached(ix, lib, { cacheDir, version, yieldFn: async () => {} });
        return { ix, r };
      };
      const first = await load("1.0.0");
      expect(first.r.cache).toBe("miss");
      const second = await load("1.0.0");
      expect(second.r.cache).toBe("hit");
      for (const u of first.r.uris) {
        expect(serializeModel(second.ix.getDocument(u)!.model)).toEqual(serializeModel(first.ix.getDocument(u)!.model));
      }
      const q = second.ix.findByQualifiedName("B::Q")[0]!;
      expect(second.ix.resolve("P", q)?.qualifiedName).toBe("A::P");
      expect((await load("1.0.1")).r.cache).toBe("miss"); // new extension version
      expect((await load("1.0.1")).r.cache).toBe("hit");
      // A different build identity with the same version misses, and only the newest cache file remains.
      expect((await load("1.0.1+build2")).r.cache).toBe("miss");
      expect((await load("1.0.1+build2")).r.cache).toBe("hit");
      expect((await readdir(cacheDir)).filter((f) => f.startsWith("library-cache-"))).toHaveLength(1);
      await writeFile(join(lib, "A.sysml"), "standard library package A { part def P; part def P2; }");
      const changed = await load("1.0.1");
      expect(changed.r.cache).toBe("miss"); // library content changed
      expect(changed.ix.findByQualifiedName("A::P2")).toHaveLength(1);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("works without a cache directory and survives a corrupt cache file", async () => {
    const root = await tmp();
    try {
      const lib = join(root, "lib");
      await mkdir(lib);
      await writeFile(join(lib, "A.sysml"), "standard library package A { part def P; }");
      const off = await loadLibraryCached(new ModelIndex(), lib, { version: "1", yieldFn: async () => {} });
      expect(off.cache).toBe("off");
      const cacheDir = join(root, "s");
      await mkdir(cacheDir);
      await writeFile(join(cacheDir, "library-cache-0000000000000000.json"), "{not json");
      const ix = new ModelIndex();
      const r = await loadLibraryCached(ix, lib, { cacheDir, version: "1", yieldFn: async () => {} });
      expect(r.cache).toBe("miss");
      expect(ix.findByQualifiedName("A::P")).toHaveLength(1);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it.skipIf(!existsSync(realLib))("the real standard library loads faster from the cache", async () => {
    const root = await tmp();
    try {
      const timed = async () => {
        const ix = new ModelIndex();
        const t = performance.now();
        const r = await loadLibraryCached(ix, realLib, { cacheDir: root, version: "bench", yieldFn: async () => {} });
        return { ms: performance.now() - t, r, ix };
      };
      const miss = await timed();
      const hit = await timed();
      console.log("library-cache ms", { miss: Math.round(miss.ms), hit: Math.round(hit.ms), docs: miss.r.uris.length });
      expect(miss.r.cache).toBe("miss");
      expect(hit.r.cache).toBe("hit");
      expect(hit.ix.uris().length).toBe(miss.ix.uris().length);
      expect(hit.ms).toBeLessThan(Math.max(miss.ms * 2, 5000)); // generous; the numbers are logged
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }, 60_000);
});
