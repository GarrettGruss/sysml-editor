import { SKILLS } from "../skills/bundle.generated.js";
import { spawn } from "node:child_process";
import { request } from "node:http";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import * as path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { ModelIndex } from "../model/index.js";
import { callTool, toolDefinitions, validateSchema, type ToolContext, type UiDriver } from "../agent-tools/index.js";
import { FakeDiagrams, fixtureDiagram, fixtureText } from "../agent-tools/test-support.js";
import { FakeHost } from "../model-service/fake-host.js";
import { ModelService } from "../model-service/service.js";
import { discoveryFilePath, readLiveServer, removeDiscoveryFile, writeDiscoveryFile } from "./discovery.js";
import { startMcpServer, tokenMatches, type RunningMcpServer } from "./server.js";

const ROOT = "file:///w/";
const index = new ModelIndex();
const M_TEXT = "package P { part def Engine; part def Car { part engine : Engine; part gearbox; attribute n = 1; } requirement def Req; requirement def Req2; requirement ua; requirement ub; state def S { state off; state on; transition t1 first off then on; } action def Act { action a1; action a2; } part def Pt { part x; part y; } part pt1 : Pt; part def Fam { variation part gear : Engine { variant part low; variant part high; } } part cfg : Fam; use case def Drive; use case def Park; }";
index.setDocument(ROOT + "m.sysml", M_TEXT);
index.setDocument(ROOT + "DoDAF.sysml", readFileSync(path.join(__dirname, "../../resources/dodaf/DoDAF.sysml"), "utf8")); // sysml_dodaf_generate needs the library
index.setDocument(ROOT + "bad.sysml", "package Q { part x : Nope; }");
index.setDocument(ROOT + "ports.sysml", fixtureText("ports.sysml"));
const diagrams = new FakeDiagrams();
diagrams.files.set("ports-general.sysmld", fixtureDiagram("ports-general.sysmld"));
const host = new FakeHost(index);
host.buffers.set(ROOT + "m.sysml", M_TEXT);
host.disk.set(ROOT + "m.sysml", M_TEXT);
const PNG_B64 = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]).toString("base64");
/** A driver that is on and does nothing, so the UI-control tools run over MCP like any other. */
const uiDriver: UiDriver = {
  gate: () => ({ enabled: true, tutor: false, trusted: true }),
  workspaceRoots: () => ["/w"],
  ownCommands: () => [],
  audit: () => {},
  runCommand: async () => ({ ok: true, completed: true, prompts: [] }),
  prompts: () => [],
  answer: async () => ({ ok: true, remaining: [] }),
  state: async () => ({ selection: [], menus: [], undo: [], messages: [], prompts: [], navigation: [], clipboard: "none" }),
  diagramGesture: async (path) => ({ path, selected: [], menu: [], nodes: [], edgeCount: 0, descriptions: true, palette: [], paletteSearch: "", snap: true, helperLines: false, guides: 0, inlineEditor: false, quickBar: [], zoom: 1, clipboard: "none" }),
  requirements: async () => ({ view: "document", scopeName: "P", outline: [], items: [], matrixRows: [], pendingEdits: [], errors: [] }),
  treeList: async () => [],
  treeNode: async () => undefined,
  treeSelect: async () => ({ ok: true }),
  treeCollapseAll: async () => {},
  treeCommand: async () => ({ ok: true, completed: true, prompts: [] }),
  screenshot: async () => PNG_B64,
  highlight: async () => ({ ok: true, drawn: false }),
  waitForUser: async () => undefined,
};
const ctx: ToolContext = {
  ui: uiDriver,
  diagrams,
  edits: { service: new ModelService(host), isTrusted: () => true, diagramUri: async (p) => ROOT + p },
  dodaf: { isTrusted: () => true, exists: async () => false, writeText: async () => {}, writeBytes: async () => {}, readBytes: async () => new Uint8Array() },
  index,
  uriToPath: (u) => (u.startsWith(ROOT) ? u.slice(ROOT.length) : undefined),
  pathToUri: (p) => (index.getDocument(ROOT + p) ? ROOT + p : undefined),
};

const INPUTS: Record<string, unknown> = {
  sysml_list_files: {},
  sysml_get_element_tree: { depth: 1 },
  sysml_get_element: { qualifiedName: "P::Car" },
  sysml_validate: {},
  sysml_guide: { topic: "sysml-modeling" },
  sysml_list_diagrams: {},
  sysml_read_diagram: { path: "ports-general.sysmld" },
  sysml_create_diagram: { root: "P::Car", kind: "general", path: "car.sysmld" },
  sysml_add_to_diagram: { path: "ports-general.sysmld", elements: ["Ports::Power"] },
  sysml_remove_from_diagram: { path: "ports-general.sysmld", ids: ["n3"] },
  sysml_layout_diagram: { path: "ports-general.sysmld" },
  sysml_apply_diagram_aspect: { path: "ports-general.sysmld", action: "clear" },
  sysml_diagram_view: { path: "ports-general.sysmld", icons: true },
  sysml_show_hide_diagram_members: { path: "ports-general.sysmld", node: "n4", show: ["motor"] },
  sysml_get_editor_context: {},
  sysml_create_element: { owner: "P::Car", kind: "part", name: "wheel", type: "Engine" },
  sysml_delete_element: { element: "P::Car::engine" },
  sysml_rename_element: { element: "P::Engine", newName: "Motor" },
  sysml_requirement_part: { op: "add", requirement: "P::ua", part: "require", expression: "true" },
  sysml_add_case_member: { owner: "P::Drive", kind: "actor", name: "driver", type: "Engine" },
  sysml_duplicate_element: { element: "P::Car::engine" },
  sysml_export_package: { package: "P", file: "x.sysml" },
  sysml_state_action: { state: "P::S", kind: "entry", op: "add", action: "init" },
  sysml_create_variation: { owner: "P", name: "Choices", definition: true, variants: ["a", "b"] },
  sysml_set_variant: { usage: "P::cfg", point: "gear", variant: "low" },
  sysml_set_expression: { element: "P::Car::n", text: "2 + 3" },
  sysml_delete_impact: { element: "P::Car::engine" },
  sysml_related_elements: { element: "P::Car::engine" },
  sysml_shown_in: { element: "P::Car::engine" },
  sysml_set_visibility: { element: "P::Car::engine", visibility: "private" },
  sysml_find_replace: { find: "Engine", replace: "Motor" },
  sysml_set_element_properties: { element: "P::Car::engine", multiplicity: "2" },
  sysml_create_relationship: { kind: "connection", owner: "P::Car", source: "P::Car::engine", target: "P::Car::gearbox" },
  sysml_relationship_kinds: { source: "P::Car::engine", target: "P::Car::gearbox" },
  sysml_repair_element: { op: "convert", element: "P::Car::gearbox", kind: "item" },
  sysml_redefine_feature: { usage: "P::pt1", feature: "x", multiplicity: "2" },
  sysml_read_requirements_document: { package: "P" },
  sysml_read_verification_matrix: { package: "P" },
  sysml_set_transition: { element: "P::S::t1", trigger: "Go", guard: "ready" },
  sysml_dodaf_generate: { root: "P", plan: true },
  sysml_physical_extract: { check: true },
  sysml_physical_allocate: { logical: "P::Car", physical: ["src/x.rs"] },
  sysml_physical_check: {},
  sysml_diagram_check: {},
  sysml_create_requirement: { owner: "P", name: "massLimit", id: "R1", documentation: "The mass shall be low." },
  sysml_ui_command: { command: "undo" },
  sysml_ui_answer: { cancel: true },
  sysml_ui_state: {},
  sysml_ui_diagram: { path: "/w/a.sysmld", gesture: { kind: "flush" } },
  sysml_ui_requirements: { package: "P", action: "observe" },
  sysml_ui_tree: { op: "list" },
  sysml_ui_screenshot: { path: "/w/a.sysmld" },
  sysml_ui_highlight: { chrome: "modelTree", text: "Here is the tree." },
  sysml_ui_wait_for_user: { timeoutSeconds: 1 },
};
/** More inputs of tools above: the relationship kinds of the requirements editor, over both channels. */
const MORE: [string, unknown][] = [
  ["sysml_create_relationship", { kind: "satisfy", requirement: "P::Req", by: "P::Car" }],
  ["sysml_create_relationship", { kind: "verify", requirement: "P::Req", newVerificationCase: "check" }],
  ["sysml_create_relationship", { kind: "derivation", original: "P::ua", derived: ["P::ub"] }],
  // The behaviour statements: the same text over MCP and directly.
  ["sysml_create_relationship", { kind: "succession", owner: "P::Act", source: "a1", target: "a2", guard: "x > 1" }],
  ["sysml_create_relationship", { kind: "transition", owner: "P::S", source: "on", target: "off", trigger: "Stop", effect: "action log" }],
  ["sysml_create_relationship", { kind: "message", owner: "P::Pt", from: "x", to: "y", name: "hello" }],
];

/** Tools with no TypeScript implementation: the Rust server answers them. */
const SERVER_ONLY = new Set(["sysml_physical_extract", "sysml_physical_allocate", "sysml_physical_check", "sysml_diagram_check"]);

let home: string;
let workspace: string;
let server: RunningMcpServer;

beforeAll(async () => {
  home = mkdtempSync(path.join(tmpdir(), "sysml-mcp-"));
  workspace = path.join(home, "ws");
  server = await startMcpServer({ context: () => ctx, workspaces: [workspace], home });
});
afterAll(async () => {
  await server.stop();
  rmSync(home, { recursive: true, force: true });
});

async function connect(token: string): Promise<Client> {
  const client = new Client({ name: "test", version: "1" });
  await client.connect(
    new StreamableHTTPClientTransport(new URL(server.url), { requestInit: { headers: { Authorization: `Bearer ${token}` } } }),
  );
  return client;
}

describe("tokenMatches", () => {
  it("accepts only the exact bearer token", () => {
    expect(tokenMatches("Bearer abc", "abc")).toBe(true);
    expect(tokenMatches("Bearer abd", "abc")).toBe(false);
    expect(tokenMatches("abc", "abc")).toBe(false);
    expect(tokenMatches(undefined, "abc")).toBe(false);
    expect(tokenMatches("Bearer ", "")).toBe(false);
  });
});

describe("MCP server over HTTP", () => {
  it("sends instructions and serves the skills as prompts and through sysml_guide", async () => {
    const c = await connect(server.token);
    try {
      expect(c.getInstructions()).toContain("sysml_guide");
      expect(c.getInstructions()!.split("\n").length).toBeLessThanOrEqual(15);
      const { prompts } = await c.listPrompts();
      expect(prompts.map((p) => p.name)).toEqual(SKILLS.map((s) => s.name));
      const got = await c.getPrompt({ name: "sysml-dodaf" });
      expect((got.messages[0]!.content as { text: string }).text).toBe(SKILLS.find((s) => s.name === "sysml-dodaf")!.body);
      const guide = await c.callTool({ name: "sysml_guide", arguments: { topic: "sysml-dodaf" } });
      expect((guide.content as { text: string }[])[0]!.text).toBe(SKILLS.find((s) => s.name === "sysml-dodaf")!.body);
    } finally {
      await c.close();
    }
  });
  it("covers every tool definition in this test", () => {
    expect(Object.keys(INPUTS).sort()).toEqual(toolDefinitions.map((t) => t.name).sort());
  });
  it("the requirement relationship kinds give the same result and text over MCP and directly", async () => {
    const client = await connect(server.token);
    for (const [name, input] of MORE) {
      const reset = () => {
        host.buffers.set(ROOT + "m.sysml", M_TEXT);
        host.disk.set(ROOT + "m.sysml", M_TEXT);
        index.setDocument(ROOT + "m.sysml", M_TEXT);
      };
      reset();
      const r = await client.callTool({ name, arguments: input as Record<string, unknown> });
      const viaMcp = host.buffers.get(ROOT + "m.sysml");
      reset();
      const expected = await callTool(name, input, ctx);
      expect(r.content, JSON.stringify(input)).toEqual([{ type: "text", text: expected.text }]);
      expect(r.isError).toBeUndefined();
      expect(host.buffers.get(ROOT + "m.sysml")).toBe(viaMcp);
      expect(viaMcp).not.toBe(M_TEXT);
    }
    await client.close();
  });
  it("lists every definition with its schema", async () => {
    const client = await connect(server.token);
    const { tools } = await client.listTools();
    expect(tools.map((t) => t.name)).toEqual(toolDefinitions.map((t) => t.name));
    for (const t of tools) {
      const d = toolDefinitions.find((x) => x.name === t.name)!;
      expect(t.description).toBe(d.description);
      expect(t.inputSchema).toMatchObject(d.inputSchema as object);
      expect(t.outputSchema).toMatchObject(d.outputSchema as object);
    }
    await client.close();
  });
  it("calls each tool and returns the handler text", async () => {
    const client = await connect(server.token);
    for (const [name, input] of Object.entries(INPUTS)) {
      if (SERVER_ONLY.has(name)) continue; // implemented in Rust only (D179)
      const reset = () => {
        host.buffers.set(ROOT + "m.sysml", M_TEXT);
        host.disk.set(ROOT + "m.sysml", M_TEXT);
        index.setDocument(ROOT + "m.sysml", M_TEXT);
        diagrams.files.delete("car.sysmld");
        host.buffers.delete(ROOT + "x.sysml");
        host.disk.delete(ROOT + "x.sysml");
        index.removeDocument(ROOT + "x.sysml");
        diagrams.files.set("ports-general.sysmld", fixtureDiagram("ports-general.sysmld"));
        if (name === "sysml_layout_diagram") diagrams.open.add("ports-general.sysmld"); // layout runs only on an open diagram
        else diagrams.open.delete("ports-general.sysmld");
      };
      reset();
      const r = await client.callTool({ name, arguments: input as Record<string, unknown> });
      reset();
      const expected = await callTool(name, input, ctx);
      expect((r.content as unknown[])[0]).toEqual({ type: "text", text: expected.text });
      expect((r.content as unknown[]).length).toBe(expected.image ? 2 : 1);
      expect(r.structuredContent).toEqual(expected.structured);
      expect(validateSchema(r.structuredContent, toolDefinitions.find((t) => t.name === name)!.outputSchema)).toEqual([]);
      expect(r.isError).toBeUndefined();
    }
    await client.close();
  });
  it("marks the write tools in the annotations", async () => {
    const client = await connect(server.token);
    const { tools } = await client.listTools();
    for (const t of tools) {
      const def = toolDefinitions.find((d) => d.name === t.name)!;
      expect(t.annotations?.readOnlyHint, t.name).toBe(def.readOnly);
      if (!def.readOnly) expect(t.annotations?.destructiveHint, t.name).toBe(false);
    }
    await client.close();
  });
  it("returns the PNG of sysml_read_diagram as an image content item next to the text", async () => {
    const client = await connect(server.token);
    const r = await client.callTool({ name: "sysml_read_diagram", arguments: { path: "ports-general.sysmld", includeImage: true } });
    const content = r.content as Array<{ type: string; text?: string; data?: string; mimeType?: string }>;
    expect(content.map((c) => c.type)).toEqual(["text", "image"]);
    expect(content[1]).toEqual({ type: "image", mimeType: "image/png", data: Buffer.from([0x89, 0x50, 0x4e, 0x47]).toString("base64") });
    expect(JSON.parse(content[0]!.text!).kind).toBe("general");
    await client.close();
  });
  it("propagates isError", async () => {
    const client = await connect(server.token);
    const r = await client.callTool({ name: "sysml_get_element", arguments: { qualifiedName: "No::Such" } });
    expect(r.isError).toBe(true);
    const u = await client.callTool({ name: "nope", arguments: {} });
    expect(u.isError).toBe(true);
    await client.close();
  });
  it("rejects a wrong or missing token with 401", async () => {
    const post = (headers: Record<string, string>) =>
      fetch(server.url, {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json, text/event-stream", ...headers },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
      });
    expect((await post({})).status).toBe(401);
    expect((await post({ Authorization: "Bearer wrong" })).status).toBe(401);
    await expect(connect("wrong")).rejects.toThrow();
  });
  it("rejects any Origin and a foreign Host with 403, even with a valid token", async () => {
    const get = (headers: Record<string, string>) =>
      new Promise<{ status: number; body: string }>((resolve, reject) => {
        const req = request(
          { host: "127.0.0.1", port: server.port, path: "/mcp", method: "POST", headers: { "content-type": "application/json", ...headers } },
          (res) => {
            let body = "";
            res.on("data", (d: Buffer) => (body += d.toString()));
            res.on("end", () => resolve({ status: res.statusCode ?? 0, body }));
          },
        );
        req.on("error", reject);
        req.end("{}");
      });
    const auth = { Authorization: `Bearer ${server.token}` };
    expect((await get({ ...auth, Origin: "http://evil.example" })).status).toBe(403);
    expect((await get({ Origin: "http://evil.example" })).status).toBe(403); // no token result revealed
    expect((await get({ ...auth, Host: "evil.example" })).status).toBe(403);
    expect((await get({ ...auth, Host: `127.0.0.1:${server.port + 1}` })).status).toBe(403);
    expect((await get({ ...auth, Host: `localhost:${server.port}` })).status).not.toBe(403);
    expect((await get({})).status).toBe(401);
  });
  it("binds to loopback and writes the discovery file", () => {
    expect(server.url).toContain("127.0.0.1");
    expect(existsSync(discoveryFilePath(workspace, home))).toBe(true);
  });
});

describe("stdio bridge", () => {
  const bridge = path.resolve(import.meta.dirname, "../mcp-bridge.ts");
  const env = (h: string = home) => ({ ...process.env, HOME: h, USERPROFILE: h }) as Record<string, string>;
  const args = (ws: string) => ["--import", "tsx", bridge, "--workspace", ws];

  it("lists and calls tools through stdio", async () => {
    const client = new Client({ name: "test", version: "1" });
    await client.connect(new StdioClientTransport({ command: process.execPath, args: args(workspace), env: env(), stderr: "pipe" }));
    const { tools } = await client.listTools();
    expect(tools.map((t) => t.name)).toEqual(toolDefinitions.map((t) => t.name));
    const r = await client.callTool({ name: "sysml_list_files", arguments: {} });
    expect(r.content).toEqual([{ type: "text", text: (await callTool("sysml_list_files", {}, ctx)).text }]);
    await client.close();
  }, 30_000);

  it("reports that VS Code must be open when there is no server", async () => {
    const child = spawn(process.execPath, args(path.join(home, "no-such-workspace")), { env: env(path.join(home, "empty-home")) });
    let err = "";
    child.stderr.on("data", (d: Buffer) => (err += d.toString()));
    const code = await new Promise<number | null>((r) => child.on("close", r));
    expect(code).toBe(1);
    expect(err.trim()).toBe("VS Code must be open on this workspace");
  }, 30_000);

  it("answers with an error and keeps running when the recorded server is not reachable", async () => {
    const ws = path.join(home, "stale");
    writeDiscoveryFile({ port: 1, token: "x", pid: process.pid, workspace: ws }, home);
    const child = spawn(process.execPath, args(ws), { env: env(), stdio: ["pipe", "pipe", "pipe"] });
    let out = "";
    let err = "";
    child.stdout.on("data", (d: Buffer) => (out += d.toString()));
    child.stderr.on("data", (d: Buffer) => (err += d.toString()));
    child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }) + "\n");
    for (let i = 0; i < 100 && !out.includes("\n"); i++) await new Promise((r) => setTimeout(r, 100));
    expect(child.exitCode).toBeNull(); // still running: it will reconnect on the next message
    expect(JSON.parse(out.split("\n")[0]!).error.message).toContain("Stale server entry for this workspace; reopen it in VS Code");
    expect(err).toContain("Stale server entry");
    child.kill();
    removeDiscoveryFile(ws, home);
  }, 30_000);

  it("exits 1 after the server stops", async () => {
    const ws = path.join(home, "stopped");
    const s = await startMcpServer({ context: () => ctx, workspaces: [ws], home });
    await s.stop();
    const child = spawn(process.execPath, args(ws), { env: env(path.join(home, "empty-home")) });
    const code = await new Promise<number | null>((r) => child.on("close", r));
    expect(code).toBe(1);
  }, 30_000);
});

describe("two windows on one workspace", () => {
  it("keeps the other server's discovery entry when either stops", async () => {
    const ws = path.join(home, "shared");
    // A foreign live process (our parent) owns the primary file.
    writeDiscoveryFile({ port: 1, token: "foreign", pid: process.ppid, workspace: ws }, home);
    const mine = await startMcpServer({ context: () => ctx, workspaces: [ws], home });
    expect(readLiveServer(ws, home)?.token).toBeDefined();
    await mine.stop();
    expect(readLiveServer(ws, home)?.token).toBe("foreign");
    const again = await startMcpServer({ context: () => ctx, workspaces: [ws], home });
    removeDiscoveryFile(ws, home, { pid: process.ppid, token: "foreign" });
    expect(readLiveServer(ws, home)?.token).toBe(again.token);
    await again.stop();
    expect(readLiveServer(ws, home)).toBeUndefined();
  });
  it("writes one entry per workspace folder", async () => {
    const a = path.join(home, "ra");
    const b = path.join(home, "rb");
    const s = await startMcpServer({ context: () => ctx, workspaces: [a, b], home });
    expect(readLiveServer(a, home)?.token).toBe(s.token);
    expect(readLiveServer(b, home)?.token).toBe(s.token);
    await s.stop();
    expect(readLiveServer(b, home)).toBeUndefined();
  });
  it("returns a generic 500 body and logs the detail", async () => {
    const logs: string[] = [];
    const s = await startMcpServer({
      context: () => {
        throw new Error("secret detail");
      },
      log: (m) => logs.push(m),
      home,
    });
    try {
      const r = await fetch(s.url, {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json, text/event-stream", Authorization: `Bearer ${s.token}` },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "sysml_list_files", arguments: {} } }),
      });
      const text = await r.text();
      expect(text).not.toContain("secret detail");
      expect(text).toContain("Internal error");
      expect(logs.join("\n")).toContain("secret detail");
    } finally {
      await s.stop();
    }
  });
});
