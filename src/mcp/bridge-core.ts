/**
 * The stdio-to-HTTP forwarding logic of the MCP bridge, separated from the transports so it can be unit
 * tested. When the upstream server goes away, the bridge keeps running; the next client message re-resolves
 * the live server (resolveServer), opens a fresh upstream, replays the client's `initialize` and
 * `notifications/initialized` to it (the new server has no session), and then sends the message. No `vscode`.
 */
import type { ResolveResult, ServerInfo } from "./discovery.js";

export type Msg = Record<string, unknown> & { id?: string | number; method?: string };

export interface Upstream {
  onmessage?: (m: Msg) => void;
  onclose?: () => void;
  onerror?: (e: Error) => void;
  start(): Promise<void>;
  send(m: Msg): Promise<void>;
  close(): Promise<void>;
}

export interface BridgeOptions {
  resolve: () => ResolveResult;
  connect: (info: ServerInfo) => Upstream;
  /** Sends a message to the client. */
  reply: (m: Msg) => Promise<void>;
  log: (s: string) => void;
  /** How long to wait for the replayed initialize response. */
  initTimeoutMs?: number;
}

export const NO_SERVER_MESSAGE = "VS Code must be open on this workspace";
export const STALE_SERVER_MESSAGE = "Stale server entry for this workspace; reopen it in VS Code";

const noServer = (r: Exclude<ResolveResult, { server: ServerInfo }>): string =>
  r.error === "none" ? NO_SERVER_MESSAGE : `${NO_SERVER_MESSAGE}. Several editors are running; pass --workspace <dir> to pick one of: ${r.workspaces.join(", ")}`;

export class Bridge {
  private up: Upstream | undefined;
  private initMsg: Msg | undefined;
  private initializedMsg: Msg | undefined;
  private waiters = new Map<string | number, (m: Msg) => void>();
  private seq = 0;
  /** Method of each forwarded client list request, by id, so its response can be recorded. */
  private listReqs = new Map<string | number, "tools/list" | "prompts/list">();
  /** The last tools/prompts lists the client was served, as JSON; absent until the client listed them. */
  private served = new Map<"tools/list" | "prompts/list", string>();

  constructor(private readonly o: BridgeOptions) {}

  /** Connects for the first time. Returns an error message when no server can be chosen. */
  async open(): Promise<string | undefined> {
    return this.connect(false);
  }

  async close(): Promise<void> {
    const up = this.up;
    this.up = undefined;
    await up?.close().catch(() => undefined);
  }

  /** Forwards one client message, reconnecting once if the upstream is gone. */
  async fromClient(m: Msg): Promise<void> {
    if (m.method === "initialize") this.initMsg = m;
    if (m.method === "notifications/initialized") this.initializedMsg = m;
    if (m.id !== undefined && (m.method === "tools/list" || m.method === "prompts/list")) this.listReqs.set(m.id, m.method);
    let lastError = NO_SERVER_MESSAGE;
    for (let attempt = 0; attempt < 2; attempt++) {
      if (!this.up) {
        const err = await this.connect(m.method !== "initialize");
        if (err) {
          lastError = err;
          break;
        }
      }
      try {
        const up = this.up!;
        await up.send(m);
        if (this.refreshAfterSend) {
          this.refreshAfterSend = false;
          void this.notifyListChanges(up);
        }
        return;
      } catch (e) {
        lastError = `${STALE_SERVER_MESSAGE} (${e instanceof Error ? e.message : String(e)})`;
        await this.drop();
      }
    }
    if (m.id !== undefined) this.listReqs.delete(m.id);
    this.o.log(lastError);
    if (m.id !== undefined && m.method !== undefined) {
      await this.o.reply({ jsonrpc: "2.0", id: m.id, error: { code: -32000, message: lastError } }).catch(() => undefined);
    }
  }

  private async drop(): Promise<void> {
    const up = this.up;
    this.up = undefined;
    await up?.close().catch(() => undefined);
  }

  private connecting: Promise<string | undefined> | undefined;
  /** Set when a reconnect replayed initialization; the list refresh runs after the triggering message is sent. */
  private refreshAfterSend = false;

  /** Concurrent callers share one in-flight connect, so a second message never opens a second upstream. */
  private connect(replay: boolean): Promise<string | undefined> {
    this.connecting ??= this.doConnect(replay).finally(() => (this.connecting = undefined));
    return this.connecting;
  }

  private async doConnect(replay: boolean): Promise<string | undefined> {
    const r = this.o.resolve();
    if ("error" in r) return noServer(r);
    const up = this.o.connect(r.server);
    up.onmessage = (m) => {
      if (this.up !== up && !this.pending(m)) {
        if (m.id !== undefined) this.listReqs.delete(m.id);
        return;
      }
      if (m.id !== undefined && m.method === undefined && this.waiters.has(m.id)) {
        this.waiters.get(m.id)!(m);
        return;
      }
      if (m.id !== undefined && m.method === undefined) {
        const method = this.listReqs.get(m.id);
        if (method) {
          this.listReqs.delete(m.id);
          const key = listKey(method, m);
          if (key !== undefined) this.served.set(method, key);
        }
      }
      void this.o.reply(m).catch(() => undefined);
    };
    up.onclose = () => {
      if (this.up === up) this.up = undefined;
    };
    up.onerror = (e) => {
      this.o.log(`${STALE_SERVER_MESSAGE} (${e.message})`);
      if (this.up === up) this.up = undefined;
    };
    try {
      await up.start();
      if (replay && this.initMsg) {
        await this.call(up, { ...this.initMsg, id: `bridge-init-${++this.seq}` });
        if (this.initializedMsg) {
          await up.send(this.initializedMsg);
          this.refreshAfterSend = true;
        }
      }
    } catch (e) {
      await up.close().catch(() => undefined);
      return `${STALE_SERVER_MESSAGE} (${e instanceof Error ? e.message : String(e)})`;
    }
    this.up = up;
    return undefined;
  }

  /** Sends a request upstream and resolves with its response (matched by id, not forwarded to the client). */
  private async call(up: Upstream, m: Msg): Promise<Msg> {
    const id = m.id!;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const answered = new Promise<Msg>((resolve, reject) => {
      timer = setTimeout(() => {
        this.waiters.delete(id);
        reject(new Error(`no ${m.method} response from the new server`));
      }, this.o.initTimeoutMs ?? 10_000);
      this.waiters.set(id, (r) => {
        clearTimeout(timer);
        this.waiters.delete(id);
        resolve(r);
      });
    });
    answered.catch(() => undefined);
    try {
      await up.send(m);
    } catch (e) {
      this.waiters.delete(id);
      clearTimeout(timer);
      throw e;
    }
    return answered;
  }

  /**
   * After a reconnect, re-lists tools and prompts from the new server and tells the client when either differs
   * from what it was last served. Best effort: a failure never fails the reconnect. Silent until the client has
   * initialized and has listed that kind at least once.
   */
  private async notifyListChanges(up: Upstream): Promise<void> {
    for (const method of ["tools/list", "prompts/list"] as const) {
      const before = this.served.get(method);
      if (before === undefined) continue;
      try {
        const r = await this.call(up, { jsonrpc: "2.0", id: `bridge-list-${++this.seq}`, method });
        const key = listKey(method, r);
        if (key === undefined) continue;
        this.served.set(method, key);
        if (key !== before) await this.o.reply({ jsonrpc: "2.0", method: `notifications/${method.split("/")[0]}/list_changed` }).catch(() => undefined);
      } catch (e) {
        this.o.log(`could not refresh ${method} after reconnect (${e instanceof Error ? e.message : String(e)})`);
      }
    }
  }

  /** True while a replayed initialize is awaited, so its response is accepted before `this.up` is set. */
  private pending(m: Msg): boolean {
    return m.id !== undefined && this.waiters.has(m.id);
  }
}

/** The JSON of a list response's items, or undefined for an error response. */
function listKey(method: "tools/list" | "prompts/list", m: Msg): string | undefined {
  const items = (m.result as Record<string, unknown> | undefined)?.[method.split("/")[0]!];
  return items === undefined ? undefined : JSON.stringify(items);
}
