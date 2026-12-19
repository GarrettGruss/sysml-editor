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
import { type ModelIndex } from "../src/model/index.js";
import { inheritedMembers } from "../src/shared/model/inherited.js";
import { type Element } from "../src/shared/model/types.js";
import { statementFingerprint } from "../src/diagram/resolve.js";
import { invokeTool, type ToolContext } from "../src/agent-tools/index.js";
import { parseDiagram, serializeDiagram, type DiagramDocument } from "../src/shared/diagram-format.js";
import { makeSourceMapper } from "../src/diagram/resolve.js";
import { applyDiagramStyle } from "../src/diagram/edits.js";
import { withoutLayout } from "../src/diagram/visibility.js";
import { memberChoices } from "../src/diagram/related.js";
import { defaultDiagramFileName, uniqueFileName } from "../src/diagram/new-diagram.js";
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
  /** Only sysml_dodaf_generate runs: a DoDAF fixture with the DoDAF library beside it. */
  dodafRoot?: string;
  /** Only sysml_read_verification_matrix runs: attribute columns from requirement definitions. */
  attrMatrix?: boolean;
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
workspaces.push({ name: "test/fixtures/structure-basic", files: ["usecases", "ports", "requirements"].map((n) => join(root, `test/fixtures/workspace-basic/${n}.sysml`)) });

workspaces.push({ name: "crates/sysml-core/tests/golden/tools/attr-matrix", files: [join(root, "crates/sysml-core/tests/golden/tools/attr-matrix/spec.sysml"), join(root, "resources/nasa-se/NasaSE.sysml")], attrMatrix: true });

// Workspaces that have diagram files: the .sysmld files next to the models (the workspace-basic fixture is added
// whole, with its models, so every diagram kind is covered).
const diagramPaths: Record<string, string[]> = {};
function sysmldFiles(dir: string): string[] {
  return readdirSync(dir).filter((e) => e.endsWith(".sysmld") && e !== "invalid.sysmld").sort().map((e) => join(dir, e));
}
for (const w of workspaces) {
  if (w.name.startsWith("test/fixtures/") && !/(behavior|structure)-basic/.test(w.name)) {
    const d = sysmldFiles(join(root, w.name)).slice(0, 6);
    if (d.length) diagramPaths[w.name] = d.map((f) => relative(root, f));
  }
}
// DoDAF generation: the fixture models with the DoDAF library, and their diagrams.
for (const [d, r] of [["dodaf-example", "Rescue"], ["run12", "Model"], ["run13", "Model"]] as const) {
  const name = `test/fixtures/${d}+DoDAF`;
  workspaces.push({ name, files: [...sysmlFiles(join(root, "test/fixtures", d)), join(root, "resources/dodaf/DoDAF.sysml")], dodafRoot: r });
  const dd = sysmldFiles(join(root, "test/fixtures", d));
  if (dd.length) diagramPaths[name] = dd.map((f) => relative(root, f));
}
{
  const dir = join(root, "test/fixtures/workspace-basic");
  const models = ["ports", "vehicle", "actions", "states", "interaction", "requirements", "usecases"].map((n) => join(dir, `${n}.sysml`));
  workspaces.push({ name: "test/fixtures/workspace-basic", files: models, diagramOnly: true });
  diagramPaths["test/fixtures/workspace-basic"] = sysmldFiles(dir).map((f) => relative(root, f));
}

/** A file-mode diagram service like src/diagram/agent-service.ts for diagrams that are not open; `written` holds the changed texts. */
function makeDiagrams(initial: Map<string, string>, modelPaths: string[] = []) {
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
      // Like the core server, which has no diagram view to draw with.
      return { ok: false, reason: "only the diagram view in VS Code draws diagram images" };
    },
    // Like DiagramAgentService.create: an explicit path must not exist; by default beside the root's file, numbered when taken.
    async create(req) {
      const exists = (p: string) => files.has(p) || modelPaths.includes(p);
      let path: string;
      if (req.path !== undefined) {
        if (exists(req.path)) throw new ToolError(`"${req.path}" already exists; existing diagrams are never overwritten. Choose another path, or omit path.`);
        path = req.path;
      } else {
        const rel = req.root.uri.startsWith(ROOT) ? req.root.uri.slice(ROOT.length) : "";
        const dir = rel.includes("/") ? rel.slice(0, rel.lastIndexOf("/") + 1) : "";
        path = dir + uniqueFileName(defaultDiagramFileName(req.root.name ?? "diagram"), (n) => exists(dir + n));
      }
      const doc = req.make(sourceOf(path));
      put(path, doc);
      return { applied: "file", doc, sourceOf: sourceOf(path), path };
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

const STRUCTURAL = new Set(["sysml_create_element", "sysml_set_element_properties", "sysml_create_relationship", "sysml_set_transition", "sysml_repair_element", "sysml_redefine_feature", "sysml_duplicate_element", "sysml_delete_element"]);
const corpus: unknown[] = [];
const files: Record<string, string[]> = {};
const diagramsOut: Record<string, string[]> = {};
async function main() {
for (const ws of workspaces) {
  const texts = new Map<string, string>();
  for (const f of ws.files) texts.set(ROOT + relative(root, f), readFileSync(f, "utf8"));
  const dtexts = new Map<string, string>();
  for (const f of diagramPaths[ws.name] ?? []) dtexts.set(f, readFileSync(join(root, f), "utf8"));
  const dg = makeDiagrams(dtexts, ws.files.map((f) => relative(root, f)));
  const base = makeCtx(texts, dg);
  const ix: ModelIndex = base.host.index;
  if ([...texts.keys()].some((u) => ix.getDocument(u)!.errors.length > 0)) continue;
  files[ws.name] = [...texts.keys()].map((u) => u.slice(ROOT.length));
  if (dtexts.size) diagramsOut[ws.name] = [...dtexts.keys()];
  const named: Element[] = [];
  for (const u of texts.keys()) for (const r of ix.getDocument(u)!.model.roots) walk(r, (e) => { if (e.qualifiedName !== undefined && e.kind !== "import") named.push(e); });
  const qn = (e: Element) => e.qualifiedName!;
  const record = async (tool: string, args: Record<string, unknown>, writes = false) => {
    // structure-basic exists for the structural write tools; its package names (Ports, Requirements) also name library packages, which the read tools resolve differently.
    if (ws.name === "test/fixtures/structure-basic" && !STRUCTURAL.has(tool)) return;
    if (ws.dodafRoot !== undefined && tool !== "sysml_dodaf_generate") return;
    if (ws.attrMatrix && tool !== "sysml_read_verification_matrix") return;
    if (ws.diagramOnly && !/^sysml_(list_diagrams|read_diagram|layout_diagram|apply_diagram_aspect|remove_from_diagram|diagram_view|show_hide_diagram_members|create_diagram|add_to_diagram|shown_in|dodaf_generate)$/.test(tool)) return;
    const { host, ctx } = base;
    const r = await invokeTool(tool, args, ctx);
    const entry: Record<string, unknown> = { workspace: ws.name, tool, args };
    if (r.isError) {
      entry.ok = false;
      entry.error = r.text;
    } else {
      entry.ok = true;
      try {
        entry.result = JSON.parse(r.text);
      } catch {
        entry.result = { text: r.text };
      }
      if (writes) {
        const changed: Record<string, string> = {};
        for (const [u, t] of host.buffers) if (t !== texts.get(u)) changed[u.slice(ROOT.length)] = t;
        for (const [p, t] of dg.written) changed[p] = t;
        entry.texts = changed;
      }
    }
    corpus.push(entry);
    // Put the documents back (the library stays loaded): a write must not leak into the next case.
    if (writes) {
      for (const u of [...host.buffers.keys()]) if (!texts.has(u)) await host.removeFiles([u]);
      for (const [u, t] of texts) host.addDocument(u, t);
    }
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
  // ---- structural write tools (create, properties, relationships, repair, redefine, duplicate)
  const defs = named.filter((x) => x.isDefinition || x.kind === "package");
  const partDefs = named.filter((x) => x.kind === "part def");
  const usages = named.filter((x) => x.isUsage && x.name !== undefined && x.owner !== undefined);
  for (const e of pick(defs, 4, 1)) await record("sysml_create_element", { owner: qn(e), kind: "part", name: "zzNew" }, true);
  for (const e of pick(defs.filter((x) => x.isDefinition), 2, 2)) await record("sysml_create_element", { owner: qn(e), kind: "attribute", name: "zzAttr", value: "hello", documentation: "A doc.", multiplicity: "0..1" }, true);
  if (partDefs[0]) for (const e of pick(defs, 2, 3)) await record("sysml_create_element", { owner: qn(e), kind: "part", name: "zzTyped", type: qn(partDefs[0]), multiplicity: "2" }, true);
  if (partDefs[0]) await record("sysml_create_element", { owner: qn(defs[0]!), kind: "part", name: "zzRef", type: qn(partDefs[0]), ref: true, shortName: "zr" }, true);
  await record("sysml_create_element", { owner: qn(defs[0]!), kind: "attribute", name: "zzReal", type: "Real" }, true);
  await record("sysml_create_element", { owner: qn(defs[0]!), kind: "part" }, true);
  await record("sysml_create_element", { owner: "Nope::X", kind: "part", name: "x" }, true);
  await record("sysml_create_element", { owner: qn(defs[0]!), kind: "part", name: "part" }, true);
  await record("sysml_create_element", { owner: qn(defs[0]!), kind: "part", name: "zzV", value: "1" }, true);
  await record("sysml_create_element", { owner: qn(defs[0]!), kind: "part def", name: "zzD", ref: true }, true);
  await record("sysml_create_element", { owner: qn(defs[0]!), kind: "fork", name: "zzFork" }, true);
  await record("sysml_create_element", { owner: qn(defs[0]!), kind: "part", name: "zzMissingType", type: "NoSuchType" }, true);
  await record("sysml_create_element", { owner: "ScalarValues::Real", kind: "part", name: "x" }, true);
  if (members[0]) await record("sysml_create_element", { owner: qn(defs[0]!), kind: "part", name: members[0].name! }, true);
  await record("sysml_create_element", { owner: qn(defs[0]!), kind: "start" }, true);
  for (const e of pick(members, 4, 6)) await record("sysml_set_element_properties", { element: qn(e), shortName: "zsn" }, true);
  for (const e of pick(usages, 3, 7)) await record("sysml_set_element_properties", { element: qn(e), multiplicity: "0..1" }, true);
  for (const e of pick(members, 3, 8)) await record("sysml_set_element_properties", { element: qn(e), documentation: "Doc text." }, true);
  for (const e of pick(members, 3, 9)) await record("sysml_set_element_properties", { element: qn(e), name: "zzRen", documentation: "Both." }, true);
  if (partDefs[0]) for (const e of pick(usages.filter((x) => x.kind === "part"), 3, 1)) await record("sysml_set_element_properties", { element: qn(e), type: qn(partDefs[0]), multiplicity: "3" }, true);
  for (const e of pick(usages, 2, 4)) await record("sysml_set_element_properties", { element: qn(e), type: "" , multiplicity: "" }, true);
  for (const e of pick(usages.filter((x) => x.kind === "attribute"), 2, 2)) await record("sysml_set_element_properties", { element: qn(e), value: "v1", direction: "in" }, true);
  await record("sysml_set_element_properties", { element: qn(named[0]!) }, true);
  await record("sysml_set_element_properties", { element: "Nope::x", name: "y" }, true);
  await record("sysml_set_element_properties", { element: qn(members[0] ?? named[0]!), type: "NoSuchType" }, true);
  await record("sysml_set_element_properties", { element: "ScalarValues::Real", shortName: "q" }, true);
  const mp = pick(named, 8, 5);
  for (let i = 0; i + 1 < mp.length; i++) {
    const [a, b] = [mp[i]!, mp[i + 1]!];
    await record("sysml_create_relationship", { kind: "dependency", source: qn(a), target: qn(b) }, true);
    await record("sysml_create_relationship", { kind: "allocate", source: qn(a), target: qn(b) }, true);
    await record("sysml_create_relationship", { kind: "specialization", source: qn(a), target: qn(b) }, true);
    await record("sysml_create_relationship", { kind: "subsetting", source: qn(a), target: qn(b) }, true);
    await record("sysml_create_relationship", { kind: "satisfy", requirement: qn(a), by: qn(b) }, true);
    await record("sysml_create_relationship", { kind: "include", source: qn(a), target: qn(b) }, true);
    await record("sysml_create_relationship", { kind: "verify", requirement: qn(a), newVerificationCase: "zzCase" }, true);
    await record("sysml_create_relationship", { kind: "derivation", original: qn(a), derived: [qn(b)] }, true);
    if (a.owner) {
      await record("sysml_create_relationship", { kind: "connection", owner: qn(a.owner), source: qn(a), target: qn(b) }, true);
      await record("sysml_create_relationship", { kind: "interface", owner: qn(a.owner), source: qn(a), target: qn(b) }, true);
      await record("sysml_create_relationship", { kind: "binding", owner: qn(a.owner), source: qn(a), target: qn(b) }, true);
      await record("sysml_create_relationship", { kind: "flow", owner: qn(a.owner), from: a.name!, to: b.name! }, true);
    }
  }
  const sameKind = named.filter((x) => x.isDefinition && x.kind === "part def");
  if (sameKind.length >= 2) await record("sysml_create_relationship", { kind: "specialization", source: qn(sameKind[0]!), target: qn(sameKind[1]!) }, true);
  const subsetPairs = usages.filter((x) => x.kind === "part");
  if (subsetPairs.length >= 2) await record("sysml_create_relationship", { kind: "subsetting", source: qn(subsetPairs[0]!), target: qn(subsetPairs[1]!) }, true);
  await record("sysml_create_relationship", { kind: "dependency", source: qn(named[0]!) }, true);
  await record("sysml_create_relationship", { kind: "connection", source: qn(named[0]!), target: qn(named[0]!) }, true);
  await record("sysml_create_relationship", { kind: "dependency", source: "Nope::a", target: qn(named[0]!) }, true);
  await record("sysml_create_relationship", { kind: "verify", requirement: qn(named[0]!) }, true);
  await record("sysml_create_relationship", { kind: "derivation", original: qn(named[0]!), derived: [] }, true);
  await record("sysml_create_relationship", { kind: "dependency", source: qn(named[0]!), target: qn(named[0]!), metadata: [{ name: "X" }] }, true);
  for (const e of pick(partDefs, 2, 0)) await record("sysml_repair_element", { op: "convert", element: qn(e), kind: "item def" }, true);
  for (const e of pick(usages.filter((x) => x.kind === "part"), 2, 1)) await record("sysml_repair_element", { op: "convert", element: qn(e), kind: "item" }, true);
  await record("sysml_repair_element", { op: "convert", element: qn(named[0]!), kind: "action" }, true);
  await record("sysml_repair_element", { op: "convert", element: qn(named[0]!) }, true);
  await record("sysml_repair_element", { op: "reverse", element: qn(named[0]!) }, true);
  await record("sysml_repair_element", { op: "replace", element: qn(named[0]!), from: qn(named[0]!) }, true);
  await record("sysml_repair_element", { op: "convert" }, true);
  await record("sysml_repair_element", { op: "convert", element: "Nope", kind: "item" }, true);
  if (partDefs.length >= 2) for (const e of usages.filter((x) => x.kind === "part" && x.typeNames.length === 1).slice(0, 2)) await record("sysml_repair_element", { op: "replace", element: qn(e), from: qn(partDefs.find((d) => ix.resolve(e.typeNames[0]!, e) === d) ?? partDefs[0]!), with: qn(partDefs[partDefs.length - 1]!) }, true);
  for (const e of pick(usages.filter((x) => x.kind === "part" || x.kind === "item"), 5, 2)) {
    const inh = inheritedMembers(ix, e).filter((i) => i.member.name !== undefined);
    if (inh[0]) {
      await record("sysml_redefine_feature", { usage: qn(e), feature: inh[0].member.name! }, true);
      await record("sysml_redefine_feature", { usage: qn(e), feature: qn(inh[0].member), multiplicity: "1", value: "5" }, true);
    }
  }
  await record("sysml_redefine_feature", { usage: qn(named[0]!), feature: "nothingHere" }, true);
  await record("sysml_redefine_feature", { usage: "Nope", feature: "x" }, true);
  for (const e of pick(members, 4, 10)) await record("sysml_duplicate_element", { element: qn(e) }, true);
  for (const e of pick(members, 2, 11)) await record("sysml_duplicate_element", { element: qn(e), withContents: false, withReferences: false, name: "zzCopy" }, true);
  if (members.length >= 2) await record("sysml_duplicate_element", { elements: [qn(members[0]!), qn(members[1]!)] }, true);
  if (defs.length >= 2) await record("sysml_duplicate_element", { element: qn(members[0] ?? named[0]!), owner: qn(defs[defs.length - 1]!) }, true);
  await record("sysml_duplicate_element", {}, true);
  await record("sysml_duplicate_element", { element: "Nope" }, true);
  await record("sysml_delete_element", { statement: { owner: qn(named[0]!), kind: "dependency", ends: ["a", "b"] } }, true);
  await record("sysml_delete_element", { statement: { owner: qn(named[0]!), kind: "dependency", ends: ["a", "b"] }, element: qn(named[0]!) }, true);
  // Unnamed statements of the workspace: delete, reverse and stale checks by locator.
  const stmts: Element[] = [];
  const stmtKinds = new Set(["dependency", "satisfy", "allocation", "connect", "bind", "succession", "transition", "message", "import", "interface", "verify", "derivation"]);
  for (const u of texts.keys()) for (const r of ix.getDocument(u)!.model.roots) walk(r, (e) => { if (e.qualifiedName === undefined && stmtKinds.has(e.kind) && e.owner?.qualifiedName !== undefined) stmts.push(e); });
  for (const st of pick(stmts, 5, 1)) {
    const loc = { owner: qn(st.owner!), kind: st.kind, ends: [...st.ends] };
    await record("sysml_delete_element", { statement: loc }, true);
    await record("sysml_delete_element", { statement: { ...loc, fingerprint: statementFingerprint(ix, st, 0) } }, true);
    await record("sysml_delete_element", { statement: { ...loc, fingerprint: "deadbeef0000" } }, true);
    await record("sysml_repair_element", { op: "reverse", statement: { ...loc, fingerprint: statementFingerprint(ix, st, 0) } }, true);
    await record("sysml_repair_element", { op: "reverse", statement: loc }, true);
    await record("sysml_repair_element", { op: "reverse", statement: { ...loc, fingerprint: "deadbeef0000" } }, true);
    await record("sysml_repair_element", { op: "reverse", statement: { ...loc, ends: ["zz"] } }, true);
  }
  if (ws.name === "test/fixtures/structure-basic") {
    const PT = "Mobility::'Provide Transportation'";
    const EV = "Mobility::'Enter Vehicle'";
    await record("sysml_create_relationship", { kind: "include", source: PT, target: EV }, true);
    await record("sysml_create_relationship", { kind: "include", source: EV, target: PT }, true);
    await record("sysml_create_relationship", { kind: "include", source: "Mobility::Vehicle", target: EV }, true);
    await record("sysml_create_element", { owner: "Mobility", kind: "use case def", name: "Park" }, true);
    await record("sysml_create_relationship", { kind: "include", source: EV, target: "Mobility::Park" }, true);
    await record("sysml_create_element", { owner: PT, kind: "actor", name: "passenger", type: "Mobility::Driver" }, true);
    await record("sysml_create_element", { owner: EV, kind: "subject", name: "other", type: "Vehicle" }, true);
    await record("sysml_create_element", { owner: PT, kind: "subject", name: "other", type: "Vehicle" }, true);
    await record("sysml_create_relationship", { kind: "interface", owner: "Ports::Drivetrain", source: "battery.output", target: "motor.input" }, true);
    await record("sysml_create_relationship", { kind: "interface", owner: "Ports::Drivetrain", source: "battery", target: "motor" }, true);
    await record("sysml_create_relationship", { kind: "interface", owner: "Ports::Drivetrain", source: "Ports::Drivetrain::battery::output", target: "Ports::Drivetrain::supply" }, true);
    await record("sysml_create_relationship", { kind: "binding", owner: "Ports::Drivetrain", source: "supply", target: "battery.output" }, true);
    await record("sysml_create_relationship", { kind: "connection", owner: "Ports::Drivetrain", source: "battery.output", target: "supply" }, true);
    await record("sysml_create_relationship", { kind: "connection", owner: "Ports::Drivetrain", source: "Ports::Drivetrain::motor::input", target: "Ports::Drivetrain::supply" }, true);
    await record("sysml_create_relationship", { kind: "connection", owner: "Ports::Drivetrain", source: "battery", target: "motor", metadata: [{ name: "NoSuchMeta" }] }, true);
    await record("sysml_create_relationship", { kind: "satisfy", requirement: "Requirements::EngineMass", by: "Design::Engine" }, true);
    await record("sysml_create_relationship", { kind: "satisfy", requirement: "Requirements::EngineMass", by: "Design::vehicle", owner: "Design" }, true);
    await record("sysml_create_relationship", { kind: "verify", requirement: "Requirements::EngineMass", verificationCase: "Design::MassTest" }, true);
    await record("sysml_create_relationship", { kind: "verify", requirement: "Requirements::EngineMass", newVerificationCase: "EngineTest" }, true);
    await record("sysml_create_relationship", { kind: "verify", requirement: "Requirements::EngineMass", newVerificationCase: "EngineTest", verificationCase: "Design::MassTest" }, true);
    await record("sysml_create_relationship", { kind: "derivation", original: "Requirements::VehicleMass", derived: ["Requirements::EngineMass"] }, true);
    await record("sysml_create_relationship", { kind: "dependency", source: "Design::vehicle", target: "Requirements::VehicleMass", owner: "Design" }, true);
    await record("sysml_create_relationship", { kind: "allocate", source: "Design::vehicle", target: "Design::vehicle::engine", owner: "Design" }, true);
    await record("sysml_create_relationship", { kind: "specialization", source: "Ports::Battery", target: "Ports::Motor" }, true);
    await record("sysml_create_relationship", { kind: "specialization", source: "Design::Engine", target: "Design::Vehicle" }, true);
    await record("sysml_create_relationship", { kind: "specialization", source: "Design::Engine", target: "Design::Engine" }, true);
    await record("sysml_create_relationship", { kind: "subsetting", source: "Ports::Drivetrain::motor", target: "Ports::Drivetrain::battery" }, true);
    await record("sysml_create_element", { owner: "Ports::Drivetrain", kind: "port", name: "zzIn", type: "Power", direction: "in" }, true);
    await record("sysml_create_element", { owner: "Ports::Drivetrain", kind: "attribute", name: "zzRaw", value: { raw: "5" }, type: "Real" }, true);
    await record("sysml_create_element", { owner: "Ports::Drivetrain", kind: "attribute", name: "zzBool", value: true, type: "Boolean", shortName: "zb" }, true);
    await record("sysml_create_element", { owner: "Ports::Drivetrain", kind: "attribute", name: "zzMulti", type: "Integer", multiplicity: "1..*", documentation: "line one\nline two" }, true);
    await record("sysml_create_element", { owner: "Design", kind: "part", name: "zzPart", type: "Mobility::Vehicle" }, true);
    await record("sysml_create_element", { owner: "Design", kind: "part", name: "zzPart2", type: "Ports::Battery", ref: true }, true);
    await record("sysml_create_element", { owner: "Design", kind: "part def", name: "Vehicle" }, true);
    await record("sysml_create_element", { owner: "Design::vehicle", kind: "part", name: "zzNested", type: "Engine" }, true);
    await record("sysml_create_element", { owner: "Requirements::VehicleMass", kind: "require constraint" }, true);
    await record("sysml_create_element", { owner: "Requirements::VehicleMass", kind: "require constraint", name: "zzReq" }, true);
    await record("sysml_create_element", { owner: "Requirements::VehicleMass", kind: "frame concern", name: "zzFrame" }, true);
    await record("sysml_create_element", { owner: "Design", kind: "timeslice", name: "zz" }, true);
    await record("sysml_create_element", { owner: "Design::Vehicle", kind: "timeslice", name: "zz" }, true);
    await record("sysml_create_element", { owner: "Design::Vehicle", kind: "exhibit state", name: "zzState" }, true);
    await record("sysml_set_element_properties", { element: "Design::vehicle", type: "Design::Engine", multiplicity: "2" }, true);
    await record("sysml_set_element_properties", { element: "Ports::Drivetrain::battery", type: "Ports::Motor" }, true);
    await record("sysml_set_element_properties", { element: "Design::Vehicle", name: "Auto", shortName: "au", documentation: "An auto." }, true);
    await record("sysml_set_element_properties", { element: "Design::Vehicle", name: "Vehicle" }, true);
    await record("sysml_set_element_properties", { element: "Design::Vehicle", shortName: "" }, true);
    await record("sysml_set_element_properties", { element: "Requirements::VehicleMass", documentation: "" }, true);
    await record("sysml_set_element_properties", { element: "Requirements::VehicleMass", documentation: "New text." }, true);
    await record("sysml_set_element_properties", { element: "Design::Vehicle", documentation: "   " }, true);
    await record("sysml_set_element_properties", { element: "Design::Vehicle", documentation: "Fresh doc.", addMetadata: [{ name: "NoSuch" }] }, true);
    await record("sysml_set_element_properties", { element: "Design::Vehicle", multiplicity: "2" }, true);
    await record("sysml_set_element_properties", { element: "Ports::Drivetrain::battery", direction: "in" }, true);
    await record("sysml_set_element_properties", { element: "Ports::Drivetrain::supply", direction: "in", multiplicity: "[2]" }, true);
    await record("sysml_set_element_properties", { element: "Ports::Drivetrain::supply", type: "Ports::Power" }, true);
    await record("sysml_set_element_properties", { element: "Ports::Drivetrain::supply", type: "Power" }, true);
    await record("sysml_set_element_properties", { element: "Ports::Drivetrain::supply", type: "Nonsense" }, true);
    await record("sysml_set_element_properties", { element: "Design::vehicle::engine", name: "motor", documentation: "x" }, true);
    await record("sysml_repair_element", { op: "replace", element: "Ports::Drivetrain::battery", from: "Ports::Battery", with: "Ports::Motor" }, true);
    await record("sysml_repair_element", { op: "replace", element: "Ports::Drivetrain::battery", from: "Ports::Motor", with: "Ports::Battery" }, true);
    await record("sysml_repair_element", { op: "convert", element: "Design::Engine", kind: "item def" }, true);
    await record("sysml_repair_element", { op: "convert", element: "Design::vehicle", kind: "item" }, true);
    await record("sysml_repair_element", { op: "convert", element: "Design::vehicle", kind: "part" }, true);
    await record("sysml_repair_element", { op: "convert", element: "Design::Engine", kind: "bogus" }, true);
    await record("sysml_repair_element", { op: "reverse", element: "Design::Engine" }, true);
    await record("sysml_repair_element", { op: "reverse", element: "Design::vehicle::engine" }, true);
    await record("sysml_redefine_feature", { usage: "Design::vehicle", feature: "engine" }, true);
    await record("sysml_redefine_feature", { usage: "Design::vehicle::engine", feature: "engine", type: "Design::Engine", multiplicity: "2" }, true);
    await record("sysml_duplicate_element", { element: "Ports::Drivetrain" }, true);
    await record("sysml_duplicate_element", { element: "Ports::Drivetrain", withContents: false }, true);
    await record("sysml_duplicate_element", { elements: ["Ports::Battery", "Ports::Motor"] }, true);
    await record("sysml_duplicate_element", { elements: ["Ports::Drivetrain", "Ports::Drivetrain::battery"] }, true);
    await record("sysml_duplicate_element", { element: "Ports::Battery", owner: "Design" }, true);
    await record("sysml_duplicate_element", { element: "Ports::Battery", owner: "Ports::Power" }, true);
    await record("sysml_duplicate_element", { element: "Ports" }, true);
    await record("sysml_duplicate_element", { element: "Ports", owner: "Design" }, true);
  }
  if (ws.name === "test/fixtures/behavior-basic") {
    await record("sysml_create_relationship", { kind: "succession", owner: "Delivery::deliverOrder", source: "retry", target: "ship" }, true);
    await record("sysml_create_relationship", { kind: "succession", owner: "Delivery::deliverOrder", source: "start", target: "ship", guard: "x > 1" }, true);
    await record("sysml_create_relationship", { kind: "succession", owner: "Delivery::deliverOrder", source: "ship", target: "pack" }, true);
    await record("sysml_create_relationship", { kind: "succession", owner: "Delivery::deliverOrder", source: "ship", target: "done" }, true);
    await record("sysml_create_relationship", { kind: "succession", owner: "Delivery::deliverOrder", source: "done", target: "ship" }, true);
    await record("sysml_create_relationship", { kind: "succession", owner: "Delivery::deliverOrder", source: "ship", target: "NoSuch" }, true);
    await record("sysml_create_relationship", { kind: "succession", source: "ship", target: "pack" }, true);
    await record("sysml_create_relationship", { kind: "flow", owner: "Delivery::deliverOrder", from: "retry", to: "ship", name: "f1", itemType: "Delivery::Parcel", documentation: "d" }, true);
    await record("sysml_create_relationship", { kind: "flow", owner: "Delivery::deliverOrder", from: "retry", to: "ship", metadata: [{ name: "X" }] }, true);
    await record("sysml_create_relationship", { kind: "flow", from: "a", to: "b" }, true);
    await record("sysml_create_relationship", { kind: "message", owner: "Ordering::OrderInteraction", from: "customer", to: "warehouse", name: "ping", itemType: "Order" }, true);
    await record("sysml_create_relationship", { kind: "message", owner: "Ordering::OrderInteraction", from: "customer" }, true);
    await record("sysml_create_relationship", { kind: "transition", owner: "Lamp::lamp", source: "low_nope", target: "off" }, true);
    await record("sysml_create_relationship", { kind: "transition", owner: "Lamp::lamp", source: "off", target: "operating", trigger: "Overheat", guard: "powerAvailable", effect: "action logEvent" }, true);
    await record("sysml_create_relationship", { kind: "transition", owner: "Lamp::lamp", source: "operating.low", target: "operating.high" }, true);
    await record("sysml_create_relationship", { kind: "transition", owner: "Lamp::lamp", source: "off", target: "operating", trigger: "a b c ;" }, true);
    await record("sysml_set_transition", { element: "Lamp::lamp::off_to_on", guard: "" }, true);
    await record("sysml_set_transition", { element: "Lamp::lamp::off_to_on", trigger: "TurnOff", effect: "" }, true);
    await record("sysml_set_transition", { element: "Lamp::lamp::off_to_on" }, true);
    await record("sysml_set_transition", { element: "Lamp::lamp::off" , guard: "x"}, true);
    await record("sysml_set_transition", { element: "Nope", guard: "x" }, true);
    await record("sysml_set_transition", { guard: "x" }, true);
    await record("sysml_set_transition", { element: "Lamp::lamp::off_to_on", guard: "a b ;" }, true);
    for (const st of stmts.filter((x) => x.kind === "transition")) {
      const loc = { owner: qn(st.owner!), kind: "transition", ends: [...st.ends] };
      await record("sysml_set_transition", { statement: loc, trigger: "TurnOn" }, true);
      await record("sysml_set_transition", { statement: { ...loc, fingerprint: statementFingerprint(ix, st, 0) }, guard: "ok" }, true);
      await record("sysml_set_transition", { statement: { ...loc, fingerprint: "deadbeef0000" }, guard: "ok" }, true);
    }
    await record("sysml_create_element", { owner: "Delivery::deliverOrder", kind: "fork", name: "zzFork" }, true);
    await record("sysml_create_element", { owner: "Delivery::deliverOrder", kind: "merge" }, true);
    await record("sysml_create_element", { owner: "Delivery::deliverOrder", kind: "done" }, true);
    await record("sysml_create_element", { owner: "Delivery::deliverOrder", kind: "start" }, true);
    await record("sysml_create_element", { owner: "Lamp::lamp", kind: "start", target: "operating" }, true);
    await record("sysml_create_element", { owner: "Lamp::lamp", kind: "start", target: "nope" }, true);
    await record("sysml_create_element", { owner: "Lamp::lamp", kind: "state", name: "zzState" }, true);
    await record("sysml_create_element", { owner: "Lamp::LampStates", kind: "exhibit state", name: "zz" }, true);
    await record("sysml_create_element", { owner: "Delivery::deliverOrder", kind: "action", name: "zzAct", type: "Delivery::Pack", direction: "in" }, true);
    await record("sysml_create_element", { owner: "Delivery::deliverOrder", kind: "item", name: "zzItem", type: "Parcel", direction: "in" }, true);
    await record("sysml_create_element", { owner: "Delivery::Pack", kind: "item", name: "zzItem2", type: "Parcel", metadata: [{ name: "NoSuchMeta" }] }, true);
    await record("sysml_set_element_properties", { element: "Delivery::deliverOrder::pack", name: "pack2", shortName: "pk", documentation: "Packs.", multiplicity: "1" }, true);
    await record("sysml_set_element_properties", { element: "Delivery::deliverOrder::pack::parcel", direction: "inout" }, true);
    await record("sysml_set_element_properties", { element: "Delivery::deliverOrder::pack", type: "Delivery::Ship" }, true);
    await record("sysml_set_element_properties", { element: "Delivery::deliverOrder::pack", removeMetadata: ["Nope"] }, true);
    await record("sysml_set_element_properties", { element: "Delivery::deliverOrder::pack", addMetadata: [{ name: "Nope" }] }, true);
    await record("sysml_repair_element", { op: "convert", element: "Delivery::deliverOrder::retry", kind: "state" }, true);
    await record("sysml_duplicate_element", { element: "Delivery::deliverOrder" }, true);
    await record("sysml_duplicate_element", { element: "Delivery::deliverOrder::pack::parcel" }, true);
    await record("sysml_duplicate_element", { element: "Delivery::Pack", owner: "Lamp::lamp" }, true);
    await record("sysml_duplicate_element", { element: "Delivery::Pack", name: "Pack2" }, true);
    await record("sysml_duplicate_element", { element: "Delivery::Pack", name: "Ship" }, true);
    await record("sysml_redefine_feature", { usage: "Delivery::deliverOrder::pack", feature: "parcel" }, true);
  }
  // ---- port batch B: behavior, variability, requirements, package and guide tools ----
  const ofKind = (...ks: string[]) => named.filter((e) => ks.includes(e.kind));
  if (Object.keys(files).length === 1) {
    await record("sysml_guide", {});
    for (const t of ["sysml-dodaf", "sysml-dodaf-reference", "sysml-modeling", "sysml-tutor", "sysml-ui-testing"]) await record("sysml_guide", { topic: t });
    await record("sysml_guide", { topic: "nope" });
  }
  for (const e of pick(ofKind("state", "state def"), 3)) {
    await record("sysml_state_action", { state: qn(e), kind: "entry", op: "add", action: "initialize" }, true);
    await record("sysml_state_action", { state: qn(e), kind: "do", op: "add", action: "action work" }, true);
    await record("sysml_state_action", { state: qn(e), kind: "exit", op: "set", action: "cleanup" }, true);
    await record("sysml_state_action", { state: qn(e), kind: "entry", op: "remove" }, true);
    await record("sysml_state_action", { state: qn(e), kind: "entry", op: "add" }, true);
  }
  await record("sysml_state_action", { state: "Nope::s", kind: "entry", op: "add", action: "a" }, true);
  for (const e of pick(ofKind("use case", "use case def"), 3)) {
    await record("sysml_add_case_member", { owner: qn(e), kind: "actor", name: "newActor" }, true);
    await record("sysml_add_case_member", { owner: qn(e), kind: "subject", name: "newSubject" }, true);
    const defs = named.filter((x) => x.kind === "part def");
    if (defs[0]) await record("sysml_add_case_member", { owner: qn(e), kind: "actor", name: "typedActor", type: qn(defs[0]) }, true);
    const pu = named.find((x) => x.kind === "part");
    if (pu) await record("sysml_add_case_member", { owner: qn(e), kind: "actor", name: "badActor", type: qn(pu) }, true);
  }
  if (named[0]) await record("sysml_add_case_member", { owner: qn(named[0]), kind: "actor", name: "x" }, true);
  const pkgs = ofKind("package");
  for (const e of pick(pkgs, 2)) {
    await record("sysml_create_variation", { owner: qn(e), name: "NewVar", variants: ["a", "b"] }, true);
    await record("sysml_create_variation", { owner: qn(e), name: "NewVarDef", kind: "item", definition: true, variants: ["x"] }, true);
    await record("sysml_create_requirement", { owner: qn(e), name: "NewReq", id: "R-1", documentation: "The system shall work.\nSecond line." }, true);
    await record("sysml_create_requirement", { owner: qn(e), name: "NewReqDef", definition: true }, true);
    await record("sysml_create_requirement", { owner: qn(e), name: "NewReq", documentation: "star */ end" }, true);
  }
  for (const e of pick(pkgs.filter((x) => x.owner !== undefined), 2)) {
    await record("sysml_export_package", { package: qn(e), file: "Exported.sysml" }, true);
    await record("sysml_export_package", { package: qn(e), file: "Copied.sysml", mode: "copy" }, true);
    await record("sysml_export_package", { package: qn(e), file: "sub/Moved.sysml" }, true);
  }
  for (const e of pick(pkgs.filter((x) => x.owner === undefined), 1)) {
    await record("sysml_export_package", { package: qn(e), file: "Top.sysml" }, true);
    await record("sysml_export_package", { package: qn(e), file: "Top.sysml", mode: "copy" }, true);
    await record("sysml_export_package", { package: qn(e), file: "../x.sysml" }, true);
    await record("sysml_export_package", { package: qn(e), file: "x.txt" }, true);
  }
  await record("sysml_export_package", { package: "Nope", file: "x.sysml" }, true);
  // The library carries no documentation text in the core, so a preview that matches library names or documentation
  // counts `skippedReadOnly` differently: the previews here use names the library does not contain.
  for (const e of pick(members.filter((x) => x.name!.length >= 6), 6, 6)) {
    const nm = e.name!;
    const pre = await base.ctx.edits!.service.previewFindReplace({ find: nm, replace: `${nm}X`, scope: "both" });
    if (!pre.ok || pre.skippedReadOnly > 0) continue;
    await record("sysml_find_replace", { find: nm, replace: `${nm}X` });
    await record("sysml_find_replace", { find: nm, replace: `${nm}X`, apply: true }, true);
    await record("sysml_find_replace", { find: nm, replace: "Z", scope: "documentation", wholeWord: true, apply: true }, true);
  }
  await record("sysml_find_replace", { find: "zzzqqq", replace: "y", apply: true }, true);
  await record("sysml_find_replace", { find: "zzzqqq", replace: "y" });
  await record("sysml_find_replace", { find: "zzzqqq", replace: "y", scope: "documentation" });
  await record("sysml_find_replace", { find: "", replace: "y" });
  await record("sysml_set_expression", { element: "Nope", text: "1" }, true);
  for (const e of pick(ofKind("attribute"), 3)) await record("sysml_set_expression", { element: qn(e), text: "42" }, true);
  for (const e of pick(ofKind("constraint", "assert constraint"), 2)) await record("sysml_set_expression", { element: qn(e), text: "1 > 0" }, true);
  for (const e of pick(ofKind("part def", "part"), 1)) await record("sysml_set_expression", { element: qn(e), text: "1" }, true);
  await record("sysml_set_expression", { text: "1" }, true);
  for (const e of pick(ofKind("requirement", "requirement def"), 3)) {
    await record("sysml_requirement_part", { op: "add", requirement: qn(e), part: "require", expression: "true" }, true);
    await record("sysml_requirement_part", { op: "add", requirement: qn(e), part: "assume", name: "assumed" }, true);
    await record("sysml_requirement_part", { op: "add", requirement: qn(e), part: "concern" }, true);
    const pu = named.find((x) => x.kind === "part");
    if (pu) await record("sysml_requirement_part", { op: "add", requirement: qn(e), part: "stakeholder", partUsage: qn(pu) }, true);
    await record("sysml_requirement_part", { op: "add", requirement: qn(e), part: "stakeholder" }, true);
  }
  for (const e of pick(ofKind("require constraint", "assume constraint", "frame concern", "stakeholder"), 3)) await record("sysml_requirement_part", { op: "remove", element: qn(e) }, true);
  for (const e of pick(ofKind("part def"), 1)) await record("sysml_requirement_part", { op: "remove", element: qn(e) }, true);
  await record("sysml_requirement_part", { op: "add", requirement: "Nope", part: "require" }, true);
  for (const e of pick(ofKind("part def", "item def"), 2)) {
    await record("sysml_create_variation", { element: qn(e), asVariation: true }, true);
    await record("sysml_create_variation", { element: qn(e), asVariant: true }, true);
    await record("sysml_create_variation", { variation: qn(e), variants: ["v"] }, true);
    await record("sysml_create_variation", { element: qn(e) }, true);
  }
  for (const e of pick(ofKind("part"), 2)) await record("sysml_set_variant", { usage: qn(e), point: "engine", variant: "four" }, true);
  await record("sysml_create_variation", {}, true);
  for (const e of pick(pkgs, 3)) {
    await record("sysml_read_requirements_document", { package: qn(e) });
    await record("sysml_read_verification_matrix", { package: qn(e) });
    await record("sysml_read_verification_matrix", { package: qn(e), format: "markdown" });
    await record("sysml_read_verification_matrix", { package: qn(e), format: "csv" });
  }
  if (ws.attrMatrix) for (const extra of [{}, { attributes: ["facility", "successCriteria"] }, { attributes: [] }, { attributes: ["nope"] }, { format: "csv", attributes: ["phase", "margin"] }, { format: "markdown" }]) await record("sysml_read_verification_matrix", { package: "Spec", ...extra });
  await record("sysml_read_requirements_document", { package: "Nope" });
  await record("sysml_read_verification_matrix", { package: "Nope" });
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
  if (ws.dodafRoot !== undefined) {
    const r = ws.dodafRoot;
    await record("sysml_dodaf_generate", { root: r }, true);
    await record("sysml_dodaf_generate", { root: r, plan: true });
    await record("sysml_dodaf_generate", { root: r, views: ["AV-1", "OV-5b", "SV-1", "SV-4", "DIV-2"], format: "png", folder: "out/arch/" }, true);
    await record("sysml_dodaf_generate", { root: `${r}::Nope` }, true);
  }
  // Create a diagram of every kind whose root fits, and refusals.
  const roots: [string, Element | undefined][] = [
    ["general", named.find((e) => e.kind === "package")],
    ["general", named.find((e) => e.kind === "part def")],
    ["interconnection", named.find((e) => e.kind === "part def" || e.kind === "part")],
    ["requirements", named.find((e) => e.kind === "package")],
    ["actionFlow", named.find((e) => e.kind === "action def" || e.kind === "action")],
    ["stateTransition", named.find((e) => e.kind === "state def" || e.kind === "state")],
    ["sequence", named.find((e) => e.members.some((m) => m.kind === "message"))],
  ];
  for (const [kind, e] of roots) if (e) await record("sysml_create_diagram", { root: qn(e), kind, full: true }, true);
  const anyRoot = named.find((e) => e.kind === "package") ?? named[0];
  if (anyRoot) {
    await record("sysml_create_diagram", { root: qn(anyRoot), kind: "general", path: "new/one.sysmld" }, true);
    await record("sysml_create_diagram", { root: qn(anyRoot), kind: "general", elements: [...pick(named, 3).map(qn), "Nope::X"] }, true);
    await record("sysml_create_diagram", { root: qn(anyRoot), kind: "stateTransition" }, true);
    await record("sysml_create_diagram", { root: qn(anyRoot), kind: "general", path: "../x.sysmld" }, true);
    const taken = [...dtexts.keys()][0];
    if (taken) await record("sysml_create_diagram", { root: qn(anyRoot), kind: "general", path: taken }, true);
  }
  await record("sysml_create_diagram", { root: "Nope::X", kind: "general" }, true);
  await record("sysml_create_diagram", { root: "ScalarValues::Real", kind: "general" }, true);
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
    const pkg = named.find((e) => e.kind === "package");
    if (pkg) await record("sysml_diagram_view", { path, expose: qn(pkg) }, w);
    if (pkg && di % 2) await record("sysml_diagram_view", { path, expose: qn(pkg), recursive: true, full: true }, w);
    await record("sysml_diagram_view", { path, expose: "Nope::Pkg" }, w);
    for (const n of d.nodes.slice(0, 4)) {
      const choices = memberChoices(d, ix, n.id, { sourceOf: makeSourceMapper(ROOT, ROOT + path) });
      if (!choices.length) continue;
      const off = choices.find((c) => !c.drawn), on = choices.find((c) => c.drawn);
      if (off) await record("sysml_show_hide_diagram_members", { path, node: n.id, show: [off.label] }, w);
      if (on) await record("sysml_show_hide_diagram_members", { path, node: n.id, hide: [on.label], full: true }, w);
    }
    await record("sysml_show_hide_diagram_members", { path, node: nodes[0]!, show: ["zz"] }, w);
    await record("sysml_show_hide_diagram_members", { path, node: "zz", hide: ["a"] }, w);
    await record("sysml_show_hide_diagram_members", { path, node: nodes[0]! }, w);
    const shown = new Set(d.nodes.map((n) => n.ref));
    const fresh = named.filter((e) => !shown.has(e.qualifiedName));
    await record("sysml_add_to_diagram", { path, elements: pick(fresh, 3, di).map(qn) }, w);
    await record("sysml_add_to_diagram", { path, elements: [...pick(fresh, 2, di + 3).map(qn), "Nope::X"], full: true }, w);
    const drawn = d.nodes.find((n) => n.ref !== undefined)?.ref;
    if (drawn) await record("sysml_add_to_diagram", { path, elements: [drawn] }, w);
    await record("sysml_add_to_diagram", { path, elements: ["Nope::X"] }, w);
    await record("sysml_add_to_diagram", { path, elements: ["ScalarValues::Real"] }, w);
  }
}
}
void main().then(() => {
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify({ workspaces: files, diagrams: diagramsOut, cases: corpus }, null, 1) + "\n");
console.log(`${corpus.length} cases over ${Object.keys(files).length} workspaces -> ${out}`);
});
