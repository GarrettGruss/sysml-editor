import { existsSync } from "node:fs";
import { cp, mkdir, readdir, readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { esc, GALLERY_ROOT, parseScores, renderMarkdown, type Scores, walk, writeText } from "./gallery-lib";

// Usage: npx tsx scripts/gallery-build.ts <outDir> [galleryRoot]
// Builds a static site from docs/gallery/<version>/<case>/. Writes nothing when the gallery is empty.

const CSS = `body{font:16px/1.5 system-ui,sans-serif;max-width:60rem;margin:2rem auto;padding:0 1rem}table{border-collapse:collapse}td,th{border:1px solid #ccc;padding:.2rem .5rem}img{max-width:100%}pre{overflow:auto;background:#f4f4f4;padding:.5rem}`;
const page = (title: string, body: string, css: string) => `<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><title>${esc(title)}</title><link rel="stylesheet" href="${css}"></head><body>\n${body}\n</body></html>\n`;

const cmpVer = (a: string, b: string) => {
  const [x, y] = [a.split(".").map(Number), b.split(".").map(Number)];
  for (let i = 0; i < 3; i++) if (x[i]! !== y[i]!) return x[i]! - y[i]!;
  return 0;
};
/** What a case page needs of the manifest that viewer-data.ts writes (D253). */
interface ViewerManifest { case: string; diagrams?: { id: string; title: string; kindLabel: string }[] }

/** The "Diagrams" section of a case page that has viewer data: a link per diagram. Cases without viewer data get nothing, so their pages stay as they were. */
async function viewerSection(src: string, version: string, c: string, root: string): Promise<string> {
  const manifestFile = join(src, "viewer", "manifest.json");
  if (!existsSync(manifestFile)) return "";
  if (!existsSync(join(root, version, "viewer", "index.html"))) throw new Error(`gallery: ${version}/${c} has viewer data but ${version} has no viewer; run scripts/gallery-viewer.ts ${version}`);
  const m = JSON.parse(await readFile(manifestFile, "utf8")) as ViewerManifest;
  if (m.case !== c) throw new Error(`gallery: the viewer data of ${version}/${c} was made for the case ${m.case}; run scripts/viewer-data.ts again`);
  for (const d of m.diagrams ?? []) for (const part of ["diagrams", "details"]) {
    if (!existsSync(join(src, "viewer", part, `${d.id}.json`))) throw new Error(`gallery: ${version}/${c} has no viewer/${part}/${d.id}.json; run scripts/viewer-data.ts again and commit all of viewer/`);
  }
  const link = (id?: string) => `../viewer/index.html#/${encodeURIComponent(c)}${id === undefined ? "" : `/${encodeURIComponent(id)}`}`;
  const items = (m.diagrams ?? []).map((d) => `<li><a href="${esc(link(d.id))}">${esc(d.title)}</a> (${esc(d.kindLabel)})</li>`).join("");
  return `<h2>Diagrams</h2><p><a href="${esc(link())}">Open the diagram viewer</a></p><ul>${items}</ul>`;
}

const dirs = async (d: string) => (existsSync(d) ? (await readdir(d, { withFileTypes: true })).filter((e) => e.isDirectory()).map((e) => e.name) : []);

export async function galleryBuild(outDir: string, root = GALLERY_ROOT): Promise<boolean> {
  const versions = (await dirs(root)).filter((v) => /^\d+\.\d+\.\d+$/.test(v)).sort(cmpVer);
  const cases = new Map<string, Map<string, Scores>>();
  const verRows: string[] = [];
  for (const v of versions) {
    const items: string[] = [];
    for (const c of await dirs(join(root, v))) {
      const src = join(root, v, c);
      if (!existsSync(join(src, "report.md"))) continue;
      if (cases.size === 0 && items.length === 0) {
        await mkdir(outDir, { recursive: true });
        await writeText(join(outDir, "style.css"), CSS);
        await writeText(join(outDir, ".nojekyll"), "");
      }
      const report = await readFile(join(src, "report.md"), "utf8");
      if (!cases.has(c)) cases.set(c, new Map());
      cases.get(c)!.set(v, parseScores(report));
      const dest = join(outDir, v, c);
      const files = (await walk(src)).map((f) => f.slice(src.length + 1).split("\\").join("/")).filter((r) => r !== "report.md");
      for (const r of files) {
        await mkdir(dirname(join(dest, r)), { recursive: true });
        await cp(join(src, r), join(dest, r));
      }
      const docs = files.filter((r) => /^document\/[^/]+\.md$/.test(r));
      const docHtml = docs.length ? renderMarkdown(await readFile(join(src, docs[0]!), "utf8")).replace(/(src|href)="(?![a-z][a-z0-9+.-]*:|\/|#)([^"]+)"/gi, '$1="document/$2"') : "<p>No document.</p>";
      const dl = [...docs, ...files.filter((r) => /\.(sysml|sysmld)$/.test(r))].map((r) => `<li><a href="${esc(r)}">${esc(r)}</a></li>`).join("");
      const diagrams = await viewerSection(src, v, c, root);
      const body = `<p><a href="../../index.html">Index</a> / <a href="../../trend.html">Trend</a></p><h1>${esc(c)} ${esc(v)}</h1><h2>Report</h2>${renderMarkdown(report)}${diagrams}<h2>Downloads</h2><ul>${dl}</ul><h2>Generated document</h2>${docHtml}`;
      await writeText(join(dest, "index.html"), page(`${c} ${v}`, body, "../../style.css"));
      items.push(`<li><a href="${v}/${esc(c)}/index.html">${esc(c)}</a></li>`);
    }
    // The viewer the version was made with (D258): copied as it is, never rebuilt.
    if (items.length && existsSync(join(root, v, "viewer", "index.html"))) await cp(join(root, v, "viewer"), join(outDir, v, "viewer"), { recursive: true });
    if (items.length) verRows.push(`<h2>${esc(v)}</h2><ul>${items.join("")}</ul>`);
  }
  if (cases.size === 0) return false;
  await writeText(join(outDir, "index.html"), page("Acceptance gallery", `<h1>Acceptance gallery</h1><p><a href="trend.html">Score trend across releases</a></p>${verRows.reverse().join("")}`, "style.css"));
  const trend = [...cases].map(([c, byV]) => {
    const metrics = [...new Set([...byV.values()].flatMap((s) => Object.keys(s)))];
    const vs = versions.filter((v) => byV.has(v));
    const head = `<tr><th>Metric</th>${vs.map((v) => `<th>${esc(v)}</th>`).join("")}</tr>`;
    const rows = metrics.map((m) => `<tr><td>${esc(m)}</td>${vs.map((v) => `<td>${byV.get(v)![m] ?? ""}</td>`).join("")}</tr>`).join("");
    return `<h2>${esc(c)}</h2><table>${head}${rows}</table>`;
  });
  await writeText(join(outDir, "trend.html"), page("Score trend", `<p><a href="index.html">Index</a></p><h1>Score trend</h1>${trend.join("")}`, "style.css"));
  return true;
}

if (process.argv[1]?.endsWith("gallery-build.ts")) {
  const [outDir, root] = process.argv.slice(2);
  if (!outDir) {
    console.error("usage: gallery-build.ts <outDir> [galleryRoot]");
    process.exit(2);
  }
  galleryBuild(outDir, root).then((built) => console.log(built ? `gallery: built ${outDir}` : "gallery: docs/gallery is empty, nothing built"));
}
