import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";
import { cp, mkdir, mkdtemp, readdir, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import * as path from "node:path";
import { pathToFileURL } from "node:url";
import { idResolverFromSidecar } from "../src/diagram/allocation-lines.js";
import { KIND_LABELS } from "../src/diagram/new-diagram.js";
import { indexFromDocuments } from "../src/client/documents-index.js";
import type { DocumentsResult } from "../src/client/server-index.js";
import { DiagramFileIndex } from "../src/diagram/diagram-index.js";
import { drillContext, insideCandidates, originOf, parentOf, pathOf, type PathLevel } from "../src/diagram/inside.js";
import { makeSourceMapper } from "../src/diagram/resolve.js";
import { resolveLinkedDiagram, type LinkContext } from "../src/markdown/resolve.js";
import { FORMAT_VERSION, detailsOf, type Levels, type Manifest, type PathData } from "../src/webview/viewer/data.js";

// Usage: npx tsx scripts/viewer-data.ts <runDir> <caseDir>
// Writes <caseDir>/viewer/{manifest.json,diagrams/<id>.json,details/<id>.json} (D253) for the .sysmld files of a run:
// the view models the extension host would build. It computes no positions; the page lays out and draws.
// Needs the built `sysml` binary ($SYSML_BIN, else target/debug or target/release) and the run's `.sysml/ids.json`.

/** One diagram's view model plus details, and a case's data, at most (TBR; the first runs set the limits, D259). */
export const MAX_DIAGRAM_BYTES = 1_000_000;
export const MAX_CASE_BYTES = 20_000_000;

const repo = path.resolve(import.meta.dirname, "..");

function binary(): string {
  const exe = process.platform === "win32" ? "sysml.exe" : "sysml";
  const found = process.env["SYSML_BIN"] ?? ["debug", "release"].map((p) => path.join(repo, "target", p, exe)).find((p) => existsSync(p));
  if (!found) throw new Error("the sysml binary is missing: set SYSML_BIN or run cargo build -p sysml-cli");
  return found;
}

async function walkFiles(dir: string): Promise<string[]> {
  const out: string[] = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name !== ".sysml") out.push(...(await walkFiles(p)));
    } else out.push(p);
  }
  return out;
}

/** Same bytes for the same data: object keys sorted, two-space indent. */
export function stableJson(value: unknown): string {
  const sort = (v: unknown): unknown =>
    Array.isArray(v) ? v.map(sort) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v as object).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([k, x]) => [k, sort(x)])) : v;
  return JSON.stringify(sort(value), null, 1) + "\n";
}

export interface ViewerDataResult {
  diagrams: number;
  bytes: number;
}

export async function viewerData(runDir: string, caseDir: string): Promise<ViewerDataResult> {
  // `sysml model documents` refreshes `.sysml/ids.json` of the folder it reads, so it reads a copy; the run's own file is the one used for the IDs.
  const source = path.resolve(runDir);
  const ids = path.join(source, ".sysml", "ids.json");
  // `docs/dodaf` holds the generated document, which gallery-add does not publish as model files either.
  const sidecar = existsSync(ids) ? readFileSync(ids, "utf8") : undefined;
  const root = await mkdtemp(path.join(tmpdir(), "viewer-data-run-"));
  try {
    await cp(source, root, { recursive: true, filter: (f) => f === source || !([".vscode", "node_modules", ".git"].includes(path.basename(f)) || path.relative(source, f) === path.join("docs", "dodaf")) });
    return await build(root, caseDir, sidecar);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

async function build(root: string, caseDir: string, sidecar: string | undefined): Promise<ViewerDataResult> {
  root = await realpath(root);
  // In the order of the project's diagram list, which starts with the diagram to read first; what it does not name follows by path.
  const list = path.join(root, "diagrams.toml");
  const listed = existsSync(list) ? [...readFileSync(list, "utf8").matchAll(/^path\s*=\s*"([^"]+)"/gm)].map((m) => path.join(root, m[1]!)) : [];
  const place = (f: string): number => { const i = listed.indexOf(f); return i < 0 ? listed.length : i; };
  const files = (await walkFiles(root)).filter((f) => f.endsWith(".sysmld")).sort().sort((a, b) => place(a) - place(b));
  const out = execFileSync(binary(), ["model", "documents", "--no-project", "--workspace", root, "--format", "json", "--library"], { encoding: "utf8", maxBuffer: 1024 * 1024 * 1024, stdio: ["ignore", "pipe", "pipe"] });
  const index = await indexFromDocuments((JSON.parse(out) as { data: DocumentsResult }).data);
  const ctx: LinkContext = {
    markdownPath: path.join(root, "x.md"), index, modelReady: true, rootUri: pathToFileURL(root).href, roots: [root],
    readFile: (f) => { try { return readFileSync(f, "utf8"); } catch { return undefined; } },
    toUri: (f) => pathToFileURL(f).href,
    ...(sidecar !== undefined ? { elementOfId: idResolverFromSidecar(sidecar, index) } : {}),
  };
  const dest = path.join(caseDir, "viewer");
  await rm(dest, { recursive: true, force: true });
  const manifest: Manifest = { formatVersion: FORMAT_VERSION, case: path.basename(path.resolve(caseDir)), diagrams: [] };
  let total = 0;
  const write = async (rel: string, value: unknown): Promise<number> => {
    const text = stableJson(value);
    const file = path.join(dest, rel);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, text);
    return Buffer.byteLength(text);
  };
  for (const file of files) {
    const rel = path.relative(root, file).split(path.sep).join("/");
    const id = rel.replace(/\.sysmld$/, "");
    const got = resolveLinkedDiagram(rel.split("/").map(encodeURIComponent).join("/"), ctx);
    if (!got.ok) throw new Error(`${rel}: ${got.message}`);
    const vm = got.viewModel;
    const size = (await write(`diagrams/${id}.json`, vm)) + (await write(`details/${id}.json`, detailsOf(vm)));
    if (size > MAX_DIAGRAM_BYTES) throw new Error(`${rel}: view model and details are ${size} bytes, over ${MAX_DIAGRAM_BYTES}`);
    total += size;
    manifest.diagrams.push({ id, title: vm.frame?.title ?? path.basename(id), kind: vm.kind, kindLabel: KIND_LABELS[vm.kind].label, root: vm.root });
  }
  // What is inside which node, the owners of each root and the parent diagram (D255): the editor's own functions, run once here.
  const rootUri = pathToFileURL(root).href;
  const uriOf = (id: string): string => pathToFileURL(path.join(root, `${id}.sysmld`)).href;
  const fileIndex = new DiagramFileIndex();
  for (const d of manifest.diagrams) fileIndex.set(uriOf(d.id), readFileSync(path.join(root, `${d.id}.sysmld`), "utf8"));
  const idOf = new Map(manifest.diagrams.map((d) => [uriOf(d.id), d.id] as const));
  const ids = (uris: readonly string[]): string[] => uris.flatMap((u) => { const i = idOf.get(u); return i === undefined ? [] : [i]; });
  const drill = drillContext(fileIndex, index, (u) => makeSourceMapper(rootUri, u));
  for (const d of manifest.diagrams) {
    const uri = uriOf(d.id), got = drill.diagram(uri);
    const levels: Levels = { inside: {}, path: [], parent: [] };
    const levelsOf = (path: PathLevel[]): PathData[] => path.map((l) => ({ label: l.label, ...(l.title ? { title: true as const } : {}), ...(l.qualifiedName !== undefined ? { qualifiedName: l.qualifiedName } : {}), ...(l.uri || l.choose ? { to: ids(l.choose ? l.choose.map((c) => c.uri) : [l.uri!]) } : {}) }));
    const own = pathOf(drill, got?.root, undefined, uri);
    for (const n of got?.doc.nodes ?? []) {
      const el = got?.elementOf(n.id);
      const cand = el ? insideCandidates(index, el, drill.rootedAt).filter((c) => c.uri !== uri) : [];
      if (!cand.length) continue;
      // The editor's path with this node as the origin, without the part before it: that one depends on how the reader got to this diagram.
      const way = pathOf(drill, drill.diagram(cand[0]!.uri)?.root, originOf(drill, uri, n.id)).slice(Math.max(1, own.length));
      levels.inside[n.id] = { to: ids(cand.map((c) => c.uri)), ...(cand[0]!.viaDefinition ? { viaDefinition: true } : {}), path: levelsOf(way) };
    }
    levels.path = levelsOf(own);
    const up = parentOf(drill, got?.root);
    const list = !up ? [] : "choose" in up ? up.choose : [up];
    levels.parent = list.flatMap((p) => { const i = idOf.get(p.uri); return i === undefined ? [] : [{ diagram: i, ...(p.nodeId !== undefined ? { node: p.nodeId } : {}) }]; });
    d.levels = levels;
  }
  total += await write("manifest.json", manifest);
  if (total > MAX_CASE_BYTES) throw new Error(`the viewer data is ${total} bytes, over ${MAX_CASE_BYTES}`);
  console.log(`viewer-data: ${files.length} diagrams, ${total} bytes (largest ${Math.max(0, ...manifest.diagrams.map((d) => statSync(path.join(dest, "diagrams", `${d.id}.json`)).size))})`);
  return { diagrams: files.length, bytes: total };
}

if (process.argv[1]?.endsWith("viewer-data.ts")) {
  const [runDir, caseDir] = process.argv.slice(2);
  if (!runDir || !caseDir) {
    console.error("usage: viewer-data.ts <runDir> <caseDir>");
    process.exit(2);
  }
  viewerData(runDir, caseDir).catch((e: Error) => {
    console.error(`viewer-data: ${e.message}`);
    process.exit(1);
  });
}
