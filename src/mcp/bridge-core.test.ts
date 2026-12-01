import { afterEach, describe, expect, it } from "vitest";
import { Bridge, type Msg, type Upstream } from "./bridge-core.js";
import type { ResolveResult } from "./discovery.js";

class FakeUp implements Upstream {
  onmessage?: (m: Msg) => void;
  onclose?: () => void;
  onerror?: (e: Error) => void;
  sent: Msg[] = [];
  dead = false;
  closed = false;
  static tools: unknown[] = [{ name: "a" }];
  constructor(readonly port: number) {}
  async start() {}
  async send(m: Msg) {
    if (this.dead) throw new Error("fetch failed");
    this.sent.push(m);
    if (m.method === "initialize") queueMicrotask(() => this.onmessage?.({ jsonrpc: "2.0", id: m.id!, result: { port: this.port } }));
    else if (m.method === "tools/list") queueMicrotask(() => this.onmessage?.({ jsonrpc: "2.0", id: m.id!, result: { tools: FakeUp.tools } }));
    else if (m.method === "prompts/list") queueMicrotask(() => this.onmessage?.({ jsonrpc: "2.0", id: m.id!, result: { prompts: [] } }));
    else if (m.id !== undefined) queueMicrotask(() => this.onmessage?.({ jsonrpc: "2.0", id: m.id!, result: { echo: m.method, port: this.port } }));
  }
  async close() {
    this.closed = true;
  }
}

function setup(initial: ResolveResult) {
  const ups: FakeUp[] = [];
  const replies: Msg[] = [];
  let resolved: ResolveResult = initial;
  const bridge = new Bridge({
    resolve: () => resolved,
    connect: (info) => {
      const u = new FakeUp(info.port);
      ups.push(u);
      return u;
    },
    reply: async (m) => void replies.push(m),
    log: () => undefined,
    initTimeoutMs: 500,
  });
  return { bridge, ups, replies, setResolved: (r: ResolveResult) => (resolved = r) };
}

afterEach(() => (FakeUp.tools = [{ name: "a" }]));
const server = (port: number): ResolveResult => ({ server: { port, token: "t", pid: 1, workspace: "/w" } });
const tick = () => new Promise((r) => setTimeout(r, 5));

describe("Bridge reconnect", () => {
  it("re-resolves, replays initialize and sends the message after the server drops", async () => {
    const t = setup(server(1000));
    expect(await t.bridge.open()).toBeUndefined();
    await t.bridge.fromClient({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} });
    await t.bridge.fromClient({ jsonrpc: "2.0", method: "notifications/initialized" });
    await t.bridge.fromClient({ jsonrpc: "2.0", id: 2, method: "tools/list" });
    await tick();
    expect(t.replies.map((r) => r.id)).toEqual([1, 2]);

    t.ups[0]!.dead = true; // window closed
    t.setResolved(server(2000)); // a new host came up
    await t.bridge.fromClient({ jsonrpc: "2.0", id: 3, method: "tools/list" });
    await tick();

    expect(t.ups).toHaveLength(2);
    expect(t.ups[0]!.closed).toBe(true);
    const sent = t.ups[1]!.sent;
    expect(sent.map((m) => m.method)).toEqual(["initialize", "notifications/initialized", "tools/list", "tools/list"]);
    expect(String(sent[0]!.id)).toMatch(/^bridge-init-/);
    expect(t.replies.map((r) => r.id)).toEqual([1, 2, 3]); // the replayed initialize response is not forwarded
    expect((t.replies[2]!.result as { tools: unknown[] }).tools).toEqual([{ name: "a" }]);
  });

  async function reconnectNotifications(changed: boolean, initialized: boolean) {
    const t = setup(server(1000));
    await t.bridge.open();
    await t.bridge.fromClient({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} });
    if (initialized) await t.bridge.fromClient({ jsonrpc: "2.0", method: "notifications/initialized" });
    await t.bridge.fromClient({ jsonrpc: "2.0", id: 2, method: "tools/list" });
    await t.bridge.fromClient({ jsonrpc: "2.0", id: 3, method: "prompts/list" });
    await tick();
    t.ups[0]!.dead = true;
    t.setResolved(server(2000));
    if (changed) FakeUp.tools = [{ name: "a" }, { name: "b" }];
    await t.bridge.fromClient({ jsonrpc: "2.0", id: 4, method: "ping" });
    await tick();
    return t.replies.filter((r) => r.method).map((r) => r.method);
  }

  it("emits tools/list_changed after a reconnect when the tool list differs", async () => {
    expect(await reconnectNotifications(true, true)).toEqual(["notifications/tools/list_changed"]);
  });

  it("opens one upstream when the client sends tools/list right after the notification", async () => {
    const t = setup(server(1000));
    await t.bridge.open();
    await t.bridge.fromClient({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} });
    await t.bridge.fromClient({ jsonrpc: "2.0", method: "notifications/initialized" });
    await t.bridge.fromClient({ jsonrpc: "2.0", id: 2, method: "tools/list" });
    await tick();
    t.ups[0]!.dead = true;
    t.setResolved(server(2000));
    FakeUp.tools = [{ name: "b" }];
    const a = t.bridge.fromClient({ jsonrpc: "2.0", id: 3, method: "ping" });
    const b = t.bridge.fromClient({ jsonrpc: "2.0", id: 4, method: "tools/list" });
    await Promise.all([a, b]);
    await tick();
    expect(t.ups).toHaveLength(2);
    expect(t.replies.map((r) => r.id).filter((i) => i === 3 || i === 4).sort()).toEqual([3, 4]);
  });

  it("does not leak an unhandled rejection when the refresh send fails", async () => {
    const t = setup(server(1000));
    await t.bridge.open();
    await t.bridge.fromClient({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} });
    await t.bridge.fromClient({ jsonrpc: "2.0", method: "notifications/initialized" });
    await t.bridge.fromClient({ jsonrpc: "2.0", id: 2, method: "tools/list" });
    await tick();
    t.ups[0]!.dead = true;
    t.setResolved(server(2000));
    const unhandled: unknown[] = [];
    const h = (e: unknown) => void unhandled.push(e);
    process.on("unhandledRejection", h);
    await t.bridge.fromClient({ jsonrpc: "2.0", id: 3, method: "ping" });
    t.ups[1]!.dead = true; // refresh sends now throw
    await new Promise((r) => setTimeout(r, 700)); // past initTimeoutMs
    process.off("unhandledRejection", h);
    expect(unhandled).toEqual([]);
  });

  it("emits nothing after a reconnect when lists are unchanged", async () => {
    expect(await reconnectNotifications(false, true)).toEqual([]);
  });

  it("emits nothing when the client never initialized", async () => {
    expect(await reconnectNotifications(true, false)).toEqual([]);
  });

  it("answers a request with an error, and stays usable, while no server is live", async () => {
    const t = setup(server(1000));
    await t.bridge.open();
    await t.bridge.fromClient({ jsonrpc: "2.0", id: 1, method: "initialize" });
    t.ups[0]!.dead = true;
    t.setResolved({ error: "none" });
    await t.bridge.fromClient({ jsonrpc: "2.0", id: 2, method: "tools/call" });
    expect((t.replies.at(-1)!.error as { message: string }).message).toContain("VS Code must be open");

    t.setResolved(server(3000)); // host started later
    await t.bridge.fromClient({ jsonrpc: "2.0", id: 3, method: "tools/call" });
    await tick();
    expect((t.replies.at(-1)!.result as { port: number }).port).toBe(3000);
  });

  it("reports no server at open", async () => {
    const t = setup({ error: "none" });
    expect(await t.bridge.open()).toContain("VS Code must be open");
  });
});
