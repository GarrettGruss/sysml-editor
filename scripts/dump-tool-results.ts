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
import { parseDiagram, serializeDiagram, type DiagramDocument } from "../src/diagram/format.js";
import { makeSourceMapper } from "../src/diagram/resolve.js";
import { applyDiagramStyle } from "../src/diagram/edits.js";
import { withoutLayout } from "../src/diagram/visibility.js";
import { ToolError, type DiagramService, type DodafFiles } from "../src/agent-tools/types.js";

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
  /** Only the diagram tools are recorded (the model tools are covered by the other workspaces). */
  diagramOnly?: boolean;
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

// Workspaces that have diagram files: the .sysmld files next to the models (the workspace-basic fixture is added
// whole, with its models, so every diagram kind is covered).
const diagramPaths: Record<string, string[]> = {};
function sysmldFiles(dir: string): string[] {
  return readdirSync(dir).filter((e) => e.endsWith(".sysmld") && e !== "invalid.sysmld").sort().map((e) => join(dir, e));
}
for (const w of workspaces) {
  if (w.name.startsWith("test/fixtures/") && !w.name.includes("behavior-basic")) {
    const d = sysmldFiles(join(root, w.name)).slice(0, 6);
    if (d.length) diagramPaths[w.name] = d.map((f) => relative(root, f));
  }
}
{
  const dir = join(root, "test/fixtures/workspace-basic");
  const models = ["ports", "vehicle", "actions", "states", "interaction", "requirements", "usecases"].map((n) => join(dir, `${n}.sysml`));
  workspaces.push({ name: "test/fixtures/workspace-basic", files: models, diagramOnly: true });
  diagramPaths["test/fixtures/workspace-basic"] = sysmldFiles(dir).map((f) => relative(root, f));
}

/** A file-mode diagram service like src/diagram/agent-service.ts for diagrams that are not open; `written` holds the changed texts. */
function makeDiagrams(initial: Map<string, string>) {
  const files = new Map(initial);
  const written = new Map<string, string>();
  const sourceOf = (path: string) => makeSourceMapper(ROOT, ROOT + path);
  const load = (path: string): DiagramDocument => {
    const text = files.get(path);
    if (text === undefined) throw new ToolError(`No diagram file "${path}". Use sysml_list_diagrams for the available paths.`);
    const r = parseDiagram(text);
    if (!r.ok) throw new ToolError(`"${path}" is not a valid diagram file: ${r.problems.slice(0, 5).map((p) => `${p.path} ${p.message}`.trim()).join("; ")}`);
    return r.doc;
  };
  const put = (path: string, doc: DiagramDocument) => {
    const t = serializeDiagram(doc);
    files.set(path, t);
    written.set(path, t);
  };
  const svc: DiagramService = {
    isTrusted: () => true,
    async list() {
      return [...files].map(([path, text]) => {
        const r = parseDiagram(text);
        return r.ok ? { path, open: false, doc: r.doc } : { path, open: false, problems: r.problems };
      });
    },
    async read(path) {
      return { path, open: false, unsaved: false, doc: load(path), sourceOf: sourceOf(path) };
    },
    async renderImage() {
      return { ok: false, reason: "not rendered in the dump" };
    },
    async create() {
      throw new ToolError("not dumped");
    },
    async edit(path, _label, change) {
      const cur = load(path);
      const next = change(cur, sourceOf(path));
      if (!next) return { applied: "none", doc: cur, sourceOf: sourceOf(path), path };
      put(path, next);
      return { applied: "file", doc: next, sourceOf: sourceOf(path), path };
    },
    editorState: () => ({ open: [] }),
    async layout(path, direction) {
      const cur = load(path);
      const dirDoc = (direction ? applyDiagramStyle(cur, { layoutDirection: direction }) : undefined) ?? cur;
      const cleared = withoutLayout(cur, dirDoc);
      if (JSON.stringify(cleared) === JSON.stringify(cur)) return { applied: "none", doc: cur, sourceOf: sourceOf(path), path };
      put(path, cleared);
      return { applied: "file", doc: cleared, sourceOf: sourceOf(path), path };
    },
  };
  const dodaf: DodafFiles = {
    isTrusted: () => true,
    exists: async (p) => files.has(p) || written.has(p) || initial.has(p),
    writeText: async (p, t) => void written.set(p, t),
    writeBytes: async () => undefined,
    readBytes: async () => new Uint8Array(),
    libraryText: async () => readFileSync(join(root, "resources/dodaf/DoDAF.sysml"), "utf8"),
  };
  return { svc, dodaf, written, reset: () => { files.clear(); for (const [k, v] of initial) files.set(k, v); written.clear(); } };
}

function walk(e: Element, f: (e: Element) => void) {
  f(e);
  e.members.forEach((m) => walk(m, f));
}
function pick<T>(xs: T[], n: number, rot = 0): T[] {
  if (xs.length <= n) return xs;
  const r = [...xs.slice(rot % xs.length), ...xs.slice(0, rot % xs.length)];
  return Array.from({ length: n }, (_, i) => r[Math.floor((i * r.length) / n)]!);
}

function makeCtx(texts: Map<string, string>, dg?: ReturnType<typeof makeDiagrams>) {
  const host = new FakeHost();
  loadLibrary(host.index, join(root, "fixtures/sysml-v2-release/sysml.library"));
  for (const [u, t] of texts) host.addDocument(u, t);
  const service = new ModelService(host);
  const ctx: ToolContext = {
    index: host.index,
    uriToPath: (u) => (u.startsWith(ROOT) ? u.slice(ROOT.length) : undefined),
    pathToUri: (p) => (host.index.getDocument(ROOT + p) ? ROOT + p : undefined),
    edits: { service, isTrusted: () => true, diagramUri: async (p) => ROOT + p },
    ...(dg ? { diagrams: dg.svc, dodaf: dg.dodaf } : {}),
  };
  return { host, ctx };
}

const corpus: unknown[] = [];
const files: Record<string, string[]> = {};
const diagramsOut: Record<string, string[]> = {};
async function main() {
for (const ws of workspaces) {
  const texts = new Map<string, string>();
  for (const f of ws.files) texts.set(ROOT + relative(root, f), readFileSync(f, "utf8"));
  const dtexts = new Map<string, string>();
  for (const f of diagramPaths[ws.name] ?? []) dtexts.set(f, readFileSync(join(root, f), "utf8"));
  const dg = makeDiagrams(dtexts);
  const base = makeCtx(texts, dg);
  const ix: ModelIndex = base.host.index;
  if ([...texts.keys()].some((u) => ix.getDocument(u)!.errors.length > 0)) continue;
  files[ws.name] = [...texts.keys()].map((u) => u.slice(ROOT.length));
  if (dtexts.size) diagramsOut[ws.name] = [...dtexts.keys()];
  const named: Element[] = [];
  for (const u of texts.keys()) for (const r of ix.getDocument(u)!.model.roots) walk(r, (e) => { if (e.qualifiedName !== undefined && e.kind !== "import") named.push(e); });
  const qn = (e: Element) => e.qualifiedName!;
  const record = async (tool: string, args: Record<string, unknown>, writes = false) => {
    if (ws.diagramOnly && !/^sysml_(list_diagrams|read_diagram|layout_diagram|apply_diagram_aspect|remove_from_diagram|diagram_view|shown_in|dodaf_generate)$/.test(tool)) return;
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
        for (const [p, t] of dg.written) changed[p] = t;
        entry.texts = changed;
      }
    }
    corpus.push(entry);
    // Put the documents back (the library stays loaded): a write must not leak into the next case.
    if (writes) for (const [u, t] of texts) host.addDocument(u, t);
    dg.reset();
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
  // Diagram tools.
  await record("sysml_list_diagrams", {});
  for (const e of pick(named, 4, 6)) await record("sysml_shown_in", { element: qn(e) });
  await record("sysml_shown_in", { element: "Nope" });
  await record("sysml_read_diagram", { path: "nope.sysmld" });
  await record("sysml_read_diagram", { path: "../x.sysmld" });
  await record("sysml_read_diagram", { path: "a.sysml" });
  await record("sysml_dodaf_generate", { addLibrary: true }, true);
  await record("sysml_dodaf_generate", {}, true);
  await record("sysml_dodaf_generate", { root: "Nope::X", plan: true });
  await record("sysml_dodaf_generate", { root: qn(named[0]!), folder: "../x", plan: true });
  let di = 0;
  for (const [path, text] of dtexts) {
    const r = parseDiagram(text);
    if (!r.ok) continue;
    const d = r.doc;
    const nodes = d.nodes.map((n) => n.id);
    const edges = d.edges.map((e) => e.id);
    const w = true;
    di++;
    await record("sysml_read_diagram", { path });
    for (const n of d.nodes.filter((x) => x.ref !== undefined).slice(0, 2)) await record("sysml_shown_in", { element: n.ref });
    await record("sysml_layout_diagram", { path }, w);
    await record("sysml_layout_diagram", { path, full: true, direction: di % 2 ? "right" : "down" }, w);
    await record("sysml_layout_diagram", { path, direction: "sideways" }, w);
    await record("sysml_apply_diagram_aspect", { path, action: "clear" }, w);
    await record("sysml_apply_diagram_aspect", { path, action: "apply", name: "Nope" }, w);
    await record("sysml_apply_diagram_aspect", { path, action: "apply" }, w);
    await record("sysml_remove_from_diagram", { path, ids: [nodes[nodes.length - 1]!] }, w);
    await record("sysml_remove_from_diagram", { path, ids: [nodes[0]!], full: true }, w);
    if (edges.length) await record("sysml_remove_from_diagram", { path, ids: [edges[0]!, "zz"] }, w);
    const named0 = d.nodes.find((x) => x.ref !== undefined);
    if (named0) await record("sysml_remove_from_diagram", { path, ids: [named0.ref!] }, w);
    await record("sysml_remove_from_diagram", { path, ids: ["zz"] }, w);
    await record("sysml_diagram_view", { path, hide: nodes.slice(0, 2), fade: nodes.slice(2, 3), pin: nodes.slice(1, 3) }, w);
    await record("sysml_diagram_view", { path, show: nodes.slice(0, 1), showAllHidden: true }, w);
    await record("sysml_diagram_view", { path, icons: true, inheritedMembers: false, frame: { title: "Frame", kind: "bdd" }, banner: "SECRET" }, w);
    await record("sysml_diagram_view", { path, style: { nodes: nodes.slice(0, 2), fill: "#ff0000", fontColor: "white", bold: true }, full: true }, w);
    await record("sysml_diagram_view", { path, style: { nodes: nodes.slice(0, 2), reset: true } }, w);
    await record("sysml_diagram_view", { path, style: { nodes: nodes.slice(0, 1), fill: "not a colour!" } }, w);
    await record("sysml_diagram_view", { path, hide: ["zz"] }, w);
    await record("sysml_diagram_view", { path, stopExposing: true, frame: { title: "" }, banner: "" }, w);
    await record("sysml_diagram_view", { path }, w);
  }
}
}
void main().then(() => {
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify({ workspaces: files, diagrams: diagramsOut, cases: corpus }, null, 1) + "\n");
console.log(`${corpus.length} cases over ${Object.keys(files).length} workspaces -> ${out}`);
});
