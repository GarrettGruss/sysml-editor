import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { modelOf } from "../../test/support/model.js";
import { type ModelReader } from "../shared/model/reader.js";
import { callTool, toolDefinitions, validateSchema, type DodafFiles, type ToolContext } from "../agent-tools/index.js";
import { FakeDiagrams } from "../agent-tools/test-support.js";
import { lmToolManifest } from "../mcp/tool-contract.js";
import { runGenerateCommand, rootCandidates } from "./command-flow.js";

const LIB = readFileSync(join(__dirname, "../../resources/dodaf/DoDAF.sysml"), "utf8");
const MODEL = `package M {
  private import DoDAF::*;
  doc /* The mission. */
  #OperationalPerformer part p;
  #OperationalActivity action a1;
  #System part s;
  #OV1Graphic part pic { attribute path = "art/ov1.png"; }
}`;

async function setup(over: { trusted?: boolean; model?: string; noLib?: boolean } = {}) {
  const index = await modelOf({ ...(over.noLib ? {} : { "file:///w/DoDAF.sysml": LIB }), "file:///w/m.sysml": over.model ?? MODEL });
  const diagrams = new FakeDiagrams();
  const out = new Map<string, string | Uint8Array>();
  const existing = new Map<string, string>();
  const files: DodafFiles = {
    isTrusted: () => over.trusted ?? true,
    exists: async (p) => out.has(p) || existing.has(p) || diagrams.files.has(p),
    writeText: async (p, t) => void out.set(p, t),
    writeBytes: async (p, b) => void out.set(p, b),
    readBytes: async (p) => {
      if (existing.has(p)) return new TextEncoder().encode(existing.get(p)!);
      if (out.has(p) && typeof out.get(p) === "string") return new TextEncoder().encode(out.get(p) as string);
      if (p === "art/ov1.png") return new Uint8Array([1, 2, 3]);
      throw new Error("missing");
    },
  };
  const ctx: ToolContext = { index: index as never, reader: index, uriToPath: (u) => (u.startsWith("file:///w/") ? u.slice(10) : undefined), pathToUri: () => undefined, diagrams, dodaf: files };
  return { ctx, diagrams, out, index, existing };
}
const call = async (ctx: ToolContext, input: unknown) => {
  const r = await callTool("sysml_dodaf_generate", input, ctx);
  return { r, json: r.isError ? undefined : JSON.parse(r.text) };
};

const bind = (o: ModelReader, k: string | symbol): unknown => {
  const v = (o as unknown as Record<string | symbol, unknown>)[k];
  return typeof v === "function" ? (v as (...a: unknown[]) => unknown).bind(o) : v;
};

describe("sysml_dodaf_generate", () => {
  it("has a schema that rejects hostile input and is in the manifest", () => {
    const tool = toolDefinitions.find((t) => t.name === "sysml_dodaf_generate")!;
    expect(validateSchema({ root: "M", views: ["nope"] }, tool.inputSchema)).not.toEqual([]);
    expect(validateSchema({ root: "M", extra: 1 }, tool.inputSchema)).not.toEqual([]);
    expect(validateSchema({ root: "M", format: "png", plan: true, views: ["OV-1"], folder: "a/b" }, tool.inputSchema)).toEqual([]);
    expect(lmToolManifest().some((e) => e.name === "sysml_dodaf_generate" && !e.tags.includes("read-only"))).toBe(true);
  });

  it("reads the server's reader, never the TypeScript index (sysml.core rust)", async () => {
    const { ctx: base, index: ts } = await setup();
    // As `ServerIndex` offers it: only the `ModelReader` members. The context's `index` must not be read at all.
    const allowed = new Set(["uris", "getDocument", "onDidChange", "resolve", "resolveAll", "findByQualifiedName", "isReadOnly", "settled", "pendingDetails", "revision"]);
    const reader = new Proxy({}, {
      get: (_t, k) => {
        if (typeof k !== "string" || !allowed.has(k)) throw new Error(`the reader has no ${String(k)}`);
        const v = (ts as unknown as Record<string, unknown>)[k];
        return typeof v === "function" ? (v as (...a: unknown[]) => unknown).bind(ts) : v;
      },
    }) as ToolContext["reader"];
    let waited = 0;
    const strict: ToolContext = { ...base, reader, readerReady: async () => void waited++ };
    Object.defineProperty(strict, "index", { get: () => { throw new Error("the TypeScript index was read"); } });
    const viaTs = (await call(base, { root: "M", plan: true })).json;
    const { r, json } = await call(strict, { root: "M", plan: true });
    expect(r.isError).toBeFalsy();
    expect(waited).toBe(1);
    expect(json).toEqual(viaTs);
  });

  it("waits for the reader to settle, so a plan right after an edit sees the edited model", async () => {
    const { ctx: base, index: before } = await setup();
    const edited = await modelOf({ "file:///w/DoDAF.sysml": LIB, "file:///w/m.sysml": MODEL, "file:///w/n.sysml": "package N { private import DoDAF::*; #OperationalActivity action a1; }" });
    // The edit reaches the reader only when its `settled()` resolves (the server has not yet sent the new text).
    let current: ModelReader = before;
    const reader = new Proxy(before, {
      get: (_t, k) => (k === "settled" ? async () => { await new Promise((r) => setTimeout(r, 20)); current = edited; } : bind(current, k)),
    });
    expect(current.findByQualifiedName("N")).toEqual([]);
    const { r, json } = await call({ ...base, reader }, { root: "N", plan: true });
    expect(r.isError).toBeFalsy();
    expect(json.planOnly).toBe(true);
  });

  it("plan: true writes nothing and creates no diagram", async () => {
    const { ctx, diagrams, out } = await setup();
    const { json } = await call(ctx, { root: "M", plan: true });
    expect(out.size).toBe(0);
    expect(diagrams.files.size).toBe(0);
    expect(json.planOnly).toBe(true);
    expect(json.views.find((v: { id: string }) => v.id === "OV-2").status).toBe("planned");
    expect(json.missing["SV-1"]).toBeUndefined();
    expect(json.missing["CV-1"]).toContain("Capability");
  });

  it("creates diagrams, writes images and the document in docs/dodaf, linking only what exists", async () => {
    const { ctx, diagrams, out } = await setup();
    const { json } = await call(ctx, { root: "M" });
    expect(json.document).toBe("docs/dodaf/M.md");
    expect(diagrams.files.has("M-OV-2.sysmld")).toBe(true);
    expect(out.get("docs/dodaf/images/OV-2.svg")).toContain("<svg");
    const md = out.get("docs/dodaf/M.md") as string;
    expect(md).toContain("![OV-2");
    expect(md).toContain("(images/OV-2.svg)");
  });

  it("copies the author's OV-1 graphic into images/", async () => {
    const { ctx, out } = await setup();
    const { json } = await call(ctx, { root: "M", views: ["OV-1"] });
    expect(out.get("docs/dodaf/images/OV-1.png")).toEqual(new Uint8Array([1, 2, 3]));
    expect(out.get("docs/dodaf/M.md")).toContain("(images/OV-1.png)");
    expect(json.views[0].note).toContain("copied");
  });

  it("does not rewrite an existing diagram and skips sections without a diagram view", async () => {
    const { ctx, diagrams, index, out } = await setup();
    await call(ctx, { root: "M", views: ["OV-2"] });
    const first = diagrams.files.get("M-OV-2.sysmld");
    const { json } = await call(ctx, { root: "M", views: ["OV-2"] });
    expect(diagrams.files.get("M-OV-2.sysmld")).toBe(first);
    expect(json.views[0].diagramCreated).toBe(false);
    const bare: ToolContext = { ...ctx };
    delete bare.diagrams;
    const r = await call(bare, { root: "M", views: ["OV-2"] });
    expect(r.json.views[0].status).toBe("skipped");
    expect(out.get("docs/dodaf/M.md")).toContain("_Skipped:");
  });

  it("still writes tables when image export fails", async () => {
    const { ctx, diagrams, out } = await setup();
    diagrams.image = { ok: false, reason: "no webview" };
    const { json } = await call(ctx, { root: "M", views: ["AV-2", "OV-2"] });
    expect(json.views.find((v: { id: string }) => v.id === "OV-2").note).toContain("no webview");
    expect(out.get("docs/dodaf/M.md")).toContain("The image for this view could not be produced.");
    expect(out.has("docs/dodaf/images/OV-2.svg")).toBe(false);
  });

  it("refuses untrusted workspaces (plan still works), bad folders, unknown roots", async () => {
    const { ctx, out: out0, diagrams: d0 } = await setup({ trusted: false });
    expect((await call(ctx, { root: "M" })).r.isError).toBe(true);
    expect((await call(ctx, { root: "M", plan: true })).r.isError).toBeUndefined();
    expect(out0.size).toBe(0);
    expect(d0.files.size).toBe(0);
    const t = (await setup()).ctx;
    for (const folder of ["../x", "/abs", "a/../b", "C:/x", "a\\b", "a\0b"]) expect((await call(t, { root: "M", folder })).r.isError, folder).toBe(true);
    expect((await call(t, { root: "Nope" })).r.isError).toBe(true);
  });

  it("rejects an OV-1 graphic path that escapes the workspace", async () => {
    const { ctx, out } = await setup({ model: MODEL.replace("art/ov1.png", "../secret.png") });
    const { json } = await call(ctx, { root: "M", views: ["OV-1"] });
    expect(json.gaps.some((g: { message: string }) => g.message.includes("@OV1Graphic"))).toBe(true);
    expect([...out.keys()].some((k) => k.includes("secret"))).toBe(false);
  });
});

describe("sysml_dodaf_generate safety", () => {
  it("refuses to replace files it did not write unless overwrite is given", async () => {
    const { ctx, out, existing } = await setup();
    existing.set("docs/dodaf/M.md", "my own notes");
    const r = await call(ctx, { root: "M", views: ["AV-2"] });
    expect(r.r.isError).toBe(true);
    expect(out.size).toBe(0);
    expect((await call(ctx, { root: "M", views: ["AV-2"], plan: true })).json.overwriteRefused).toEqual(["docs/dodaf/M.md"]);
    expect((await call(ctx, { root: "M", views: ["AV-2"], overwrite: true })).r.isError).toBeUndefined();
    expect(out.get("docs/dodaf/M.md")).toContain("<!-- generated by sysml_dodaf_generate -->");
  });

  it("replaces its own document and images on a rerun", async () => {
    const { ctx, out } = await setup();
    await call(ctx, { root: "M", views: ["OV-2"] });
    expect((await call(ctx, { root: "M", views: ["OV-2"] })).r.isError).toBeUndefined();
  });

  it("refuses a foreign image even when no document exists", async () => {
    const { ctx, existing } = await setup();
    existing.set("docs/dodaf/images/OV-2.svg", "mine");
    expect((await call(ctx, { root: "M", views: ["OV-2"] })).r.isError).toBe(true);
  });

  it("escapes HTML, links and the title in the document", async () => {
    const m = MODEL.replace("doc /* The mission. */", "doc /* <script>x</script> [a](http://e) ![i](u) */").replace("package M", "package M");
    const { ctx, out } = await setup({ model: m });
    await call(ctx, { root: "M", views: ["OV-1"] });
    const md = out.get("docs/dodaf/M.md") as string;
    expect(md).not.toContain("<script>");
    expect(md).toContain("&lt;script&gt;");
    expect(md).not.toContain("[a](");
  });

  it("gives same-named OV-5b activities distinct files", async () => {
    const m = `package M { private import DoDAF::*; #OperationalActivity action a { action x; } #OperationalActivity action b { action a2; } }`;
    const { ctx } = await setup({ model: m.replace("action b", "action a") });
    const { json } = await call(ctx, { root: "M", plan: true, views: ["OV-5b"] });
    const files = json.views.map((v: { diagram?: string }) => v.diagram);
    expect(new Set(files).size).toBe(files.length);
  });
});

describe("Generate DoDAF Document command flow", () => {
  it("asks for root and folder, then runs the tool", async () => {
    const { ctx, index } = await setup();
    expect(rootCandidates(index)).toContain("M");
    const calls: unknown[] = [];
    const msgs: string[] = [];
    await runGenerateCommand(index, {
      pickRoot: async (items) => items.find((i) => i.label === "M")?.label,
      inputFolder: async (initial) => (expect(initial).toBe("docs/dodaf"), "out/d"),
      run: async (input) => (calls.push(input), callTool("sysml_dodaf_generate", input, ctx)),
      info: (m) => msgs.push(m),
      warn: (m) => msgs.push("W " + m),
      offerAddLibrary: async () => false,
    });
    expect(calls).toEqual([{ root: "M", folder: "out/d" }]);
    expect(msgs[0]).toContain("out/d/M.md");
  });

  it("does nothing when a picker is cancelled", async () => {
    const { index } = await setup();
    let ran = false;
    await runGenerateCommand(index, { pickRoot: async () => undefined, inputFolder: async () => "x", run: async () => ((ran = true), { text: "{}" }), info: () => {}, warn: () => {}, offerAddLibrary: async () => false });
    expect(ran).toBe(false);
  });
});

describe("sysml_dodaf_generate addLibrary", () => {
  it("copies DoDAF.sysml once and never overwrites", async () => {
    const out = new Map<string, string | Uint8Array>();
    const files: DodafFiles = {
      isTrusted: () => true,
      exists: async (p) => out.has(p),
      writeText: async (p, t) => void out.set(p, t),
      writeBytes: async (p, b) => void out.set(p, b),
      readBytes: async () => new Uint8Array(),
      libraryText: async () => "LIB",
    };
    const ctx: ToolContext = { index: undefined as never, reader: await modelOf({}), uriToPath: () => undefined, pathToUri: () => undefined, dodaf: files };
    expect(JSON.parse((await callTool("sysml_dodaf_generate", { addLibrary: true }, ctx)).text).library).toBe("copied");
    expect(out.get("DoDAF.sysml")).toBe("LIB");
    expect(JSON.parse((await callTool("sysml_dodaf_generate", { addLibrary: true }, ctx)).text).library).toBe("exists");
  });
});

describe("bundled DoDAF library path", () => {
  it("the build copies resources to dist/resources, where libraryText reads beside dist/extension.js", () => {
    const build = readFileSync(join(__dirname, "../../esbuild.mjs"), "utf8");
    expect(build).toContain('outfile: "dist/extension.js"');
    expect(build).toContain('cpSync("resources", "dist/resources"');
    expect(readFileSync(join(__dirname, "../dodaf/workspace-files.ts"), "utf8")).toContain('path.join(__dirname, "resources", "dodaf", "DoDAF.sysml")');
    expect(readFileSync(join(__dirname, "../../resources/dodaf/DoDAF.sysml"), "utf8")).toContain("package DoDAF");
  });

  it("fails before writing when the DoDAF library is not in the model", async () => {
    const { ctx, out } = await setup({ noLib: true });
    for (const plan of [false, true]) {
      const { r } = await call(ctx, { root: "M", plan });
      expect(r.isError).toBe(true);
      expect(r.text).toContain("SysML: Add DoDAF Library");
      expect(r.text).toContain("addLibrary: true");
    }
    expect(out.size).toBe(0);
  });

  it("offers to add the library from the command and generates again", async () => {
    const { ctx: base, index: bare } = await setup({ noLib: true });
    const full = await modelOf({ "file:///w/DoDAF.sysml": LIB, "file:///w/m.sysml": MODEL });
    let current: ModelReader = bare;
    const index = new Proxy(bare, { get: (_t, k) => bind(current, k) });
    const ctx: ToolContext = { ...base, reader: index };
    let offered = 0;
    const msgs: string[] = [];
    await runGenerateCommand(index, {
      pickRoot: async () => "M",
      inputFolder: async () => "out",
      run: (input) => callTool("sysml_dodaf_generate", input, ctx),
      info: (m) => msgs.push(m),
      warn: (m) => msgs.push("W " + m),
      offerAddLibrary: async () => (offered++, (current = full), true),
    });
    expect(offered).toBe(1);
    expect(msgs[0]).toContain("out/M.md");
  });

  it("reports an unresolved tag in gaps", async () => {
    const { ctx } = await setup({ model: MODEL.replace("#System part s;", "#Sytem part s;") });
    const { json } = await call(ctx, { root: "M", plan: true });
    expect(json.gaps.some((g: { message: string }) => g.message.includes('"Sytem"'))).toBe(true);
  });
});
