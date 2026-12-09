// Run the TypeScript agent tools over fixtures workspaces and dump every call and result as the
// golden file the Rust tool handlers are compared with (crates/sysml-core/tests/golden/tools/corpus.json).
// Read tools run on a ModelIndex; write tools run through the ModelService on an in-memory host and the
// resulting texts of the changed files are recorded. Sources are only read.
// Usage: npx tsx scripts/dump-tool-results.ts [out.json]
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { FakeHost } from "../src/model-service/fake-host.js";
import { ModelService } from "../src/model-service/service.js";
import { loadLibrary } from "../src/model/library.js";
import type { Element, ModelIndex } from "../src/model/index.js";
import { invokeTool, type ToolContext } from "../src/agent-tools/index.js";

const root = join(import.meta.dirname, "..");
const out = process.argv[2] ?? join(root, "crates/sysml-core/tests/golden/tools/corpus.json");
const ROOT = "file:///ws/";

function sysmlFiles(dir: string): string[] {
  const r: string[] = [];
  for (const e of readdirSync(dir).sort()) {
    const p = join(dir, e);
    if (statSync(p).isDirectory()) r.push(...sysmlFiles(p));
    else if (e.endsWith(".sysml")) r.push(p);
  }
  return r;
}

interface Workspace {
  name: string;
  files: string[];
}
const workspaces: Workspace[] = [];
const examples = sysmlFiles(join(root, "fixtures/sysml-v2-release/sysml/src/examples")).filter((f) => {
  const lines = readFileSync(f, "utf8").split("\n").length;
  return lines >= 30 && lines <= 400;
});
const stride = Math.max(1, Math.floor(examples.length / 16));
for (let i = 0; i < examples.length && workspaces.length < 16; i += stride) workspaces.push({ name: relative(root, examples[i]!), files: [examples[i]!] });
for (const d of ["requirements", "dodaf-example", "run12", "run13", "plan-corpus", "plan-packages"]) {
  const files = sysmlFiles(join(root, "test/fixtures", d)).slice(0, 6);
  if (files.length) workspaces.push({ name: `test/fixtures/${d}`, files });
}
workspaces.push({ name: "test/fixtures/behavior-basic", files: ["actions", "states", "interaction"].map((n) => join(root, `test/fixtures/workspace-basic/${n}.sysml`)) });

function walk(e: Element, f: (e: Element) => void) {
  f(e);
  e.members.forEach((m) => walk(m, f));
}
function pick<T>(xs: T[], n: number, rot = 0): T[] {
  if (xs.length <= n) return xs;
  const r = [...xs.slice(rot % xs.length), ...xs.slice(0, rot % xs.length)];
  return Array.from({ length: n }, (_, i) => r[Math.floor((i * r.length) / n)]!);
}

function makeCtx(texts: Map<string, string>) {
  const host = new FakeHost();
  loadLibrary(host.index, join(root, "fixtures/sysml-v2-release/sysml.library"));
  for (const [u, t] of texts) host.addDocument(u, t);
  const service = new ModelService(host);
  const ctx: ToolContext = {
    index: host.index,
    uriToPath: (u) => (u.startsWith(ROOT) ? u.slice(ROOT.length) : undefined),
    pathToUri: (p) => (host.index.getDocument(ROOT + p) ? ROOT + p : undefined),
    edits: { service, isTrusted: () => true, diagramUri: async (p) => ROOT + p },
  };
  return { host, ctx };
}

const corpus: unknown[] = [];
const files: Record<string, string[]> = {};
async function main() {
for (const ws of workspaces) {
  const texts = new Map<string, string>();
  for (const f of ws.files) texts.set(ROOT + relative(root, f), readFileSync(f, "utf8"));
  const base = makeCtx(texts);
  const ix: ModelIndex = base.host.index;
  if ([...texts.keys()].some((u) => ix.getDocument(u)!.errors.length > 0)) continue;
  files[ws.name] = [...texts.keys()].map((u) => u.slice(ROOT.length));
  const named: Element[] = [];
  for (const u of texts.keys()) for (const r of ix.getDocument(u)!.model.roots) walk(r, (e) => { if (e.qualifiedName !== undefined && e.kind !== "import") named.push(e); });
  const qn = (e: Element) => e.qualifiedName!;
  const record = async (tool: string, args: Record<string, unknown>, writes = false) => {
    const { host, ctx } = base;
    const r = await invokeTool(tool, args, ctx);
    const entry: Record<string, unknown> = { workspace: ws.name, tool, args };
    if (r.isError) {
      entry.ok = false;
      entry.error = r.text;
    } else {
      entry.ok = true;
      entry.result = JSON.parse(r.text);
      if (writes) {
        const changed: Record<string, string> = {};
        for (const [u, t] of host.buffers) if (t !== texts.get(u)) changed[u.slice(ROOT.length)] = t;
        entry.texts = changed;
      }
    }
    corpus.push(entry);
    // Put the documents back (the library stays loaded): a write must not leak into the next case.
    if (writes) for (const [u, t] of texts) host.addDocument(u, t);
  };
  await record("sysml_list_files", {});
  await record("sysml_get_element_tree", {});
  await record("sysml_get_element_tree", { depth: 1 });
  await record("sysml_get_element_tree", { depth: 4 });
  await record("sysml_get_element_tree", { root: "NoSuch::Thing" });
  await record("sysml_get_element_tree", { depth: 0 });
  if (Object.keys(files).length === 1) await record("sysml_get_element_tree", { bogus: 1 });
  await record("sysml_validate", {});
  for (const f of files[ws.name]!) await record("sysml_validate", { file: f });
  await record("sysml_validate", { file: "nope.sysml" });
  for (const e of pick(named.filter((x) => x.members.length > 0), 4)) await record("sysml_get_element_tree", { root: qn(e), depth: 2 });
  for (const e of pick(named, 14)) await record("sysml_get_element", { qualifiedName: qn(e) });
  await record("sysml_get_element", { qualifiedName: "Nope::X" });
  await record("sysml_get_element", { qualifiedName: "ScalarValues::Real" });
  await record("sysml_get_element", { qualifiedName: `${qn(named[0]!)}::nothing` });
  for (const e of pick(named, 8, 1)) await record("sysml_related_elements", { element: qn(e) });
  await record("sysml_related_elements", { element: "Nope" });
  for (const e of pick(named, 8, 2)) await record("sysml_delete_impact", { element: qn(e) });
  const pairs = pick(named, 6, 3);
  for (let i = 0; i + 1 < pairs.length; i++) await record("sysml_relationship_kinds", { source: qn(pairs[i]!), target: qn(pairs[i + 1]!) });
  await record("sysml_relationship_kinds", { source: qn(named[0]!), target: "Nope" });
  const members = named.filter((x) => x.owner !== undefined && x.name !== undefined);
  for (const e of pick(members, 5, 1)) await record("sysml_set_visibility", { element: qn(e), visibility: "private" }, true);
  for (const e of pick(members, 2, 2)) await record("sysml_set_visibility", { element: qn(e), visibility: "none" }, true);
  await record("sysml_set_visibility", { element: "ScalarValues::Real", visibility: "private" }, true);
  await record("sysml_set_visibility", { element: "Nope::x", visibility: "private" }, true);
  for (const e of pick(members, 5, 3)) await record("sysml_rename_element", { element: qn(e), newName: `${e.name}Renamed` }, true);
  for (const e of pick(members, 2, 4)) await record("sysml_rename_element", { element: qn(e), name: "New Name" }, true);
  await record("sysml_rename_element", { element: qn(members[0] ?? named[0]!), newName: "part" }, true);
  await record("sysml_rename_element", { element: qn(named[0]!), newName: "a", name: "b" }, true);
  for (const e of pick(members, 6, 5)) await record("sysml_delete_element", { element: qn(e) }, true);
  await record("sysml_delete_element", { element: "Nope::x" }, true);
  await record("sysml_delete_element", {}, true);
}
}
void main().then(() => {
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify({ workspaces: files, cases: corpus }, null, 1) + "\n");
console.log(`${corpus.length} cases over ${Object.keys(files).length} workspaces -> ${out}`);
});
