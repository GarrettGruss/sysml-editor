import { mkdir, readFile, writeFile } from "node:fs/promises";
import * as path from "node:path";
import { build } from "esbuild";
import { GALLERY_ROOT } from "./gallery-lib";

// Usage: npx tsx scripts/gallery-viewer.ts <version>
// Builds the read-only diagram viewer (src/webview/viewer, D251) into docs/gallery/<version>/viewer/ (D258): index.html, viewer.js, viewer.css.
// Run in the PR that adds the version's gallery; the result is committed and never rebuilt. It is not part of `npm run build`: dist/ is packaged.

const repo = path.resolve(import.meta.dirname, "..");
const src = (...p: string[]): string => path.join(repo, "src", "webview", ...p);

/** Writes the viewer page into `outDir` (any folder, not dist/). */
export async function buildViewer(outDir: string): Promise<void> {
  await mkdir(outDir, { recursive: true });
  await build({
    bundle: true, platform: "browser", format: "iife", target: "es2022", minify: true,
    entryPoints: [src("viewer", "main.ts")], outfile: path.join(outDir, "viewer.js"), legalComments: "none",
    // The published page is a copy of elkjs outside the package, so it carries its licence note itself.
    banner: { js: "/* Includes elkjs, EPL-2.0: https://github.com/kieler/elkjs */" },
  });
  const css = [src("viewer", "viewer-vars.css"), src("diagram", "diagram.css"), src("viewer", "viewer.css")];
  await writeFile(path.join(outDir, "viewer.css"), (await Promise.all(css.map((f) => readFile(f, "utf8")))).join("\n"));
  await writeFile(path.join(outDir, "index.html"), await readFile(src("viewer", "index.html"), "utf8"));
}

if (process.argv[1]?.endsWith("gallery-viewer.ts")) {
  const version = process.argv[2];
  if (!version || !/^\d+\.\d+\.\d+$/.test(version)) {
    console.error("usage: gallery-viewer.ts <version>   (for example 0.14.0)");
    process.exit(2);
  }
  const out = path.join(GALLERY_ROOT, version, "viewer");
  buildViewer(out).then(() => console.log(`gallery: wrote ${out}`), (e: Error) => { console.error(`gallery-viewer: ${e.message}`); process.exit(1); });
}
