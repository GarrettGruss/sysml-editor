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
        await this.up!.send(m);
        return;
      } catch (e) {
        lastError = `${STALE_SERVER_MESSAGE} (${e instanceof Error ? e.message : String(e)})`;
        await this.drop();
      }
    }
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

  private async connect(replay: boolean): Promise<string | undefined> {
    const r = this.o.resolve();
    if ("error" in r) return noServer(r);
    const up = this.o.connect(r.server);
    up.onmessage = (m) => {
      if (this.up !== up && !this.pending(m)) return;
      if (m.id !== undefined && m.method === undefined && this.waiters.has(m.id)) {
        this.waiters.get(m.id)!(m);
        return;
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
        const id = `bridge-init-${++this.seq}`;
        const answered = new Promise<Msg>((resolve, reject) => {
          const t = setTimeout(() => {
            this.waiters.delete(id);
            reject(new Error("no initialize response from the new server"));
          }, this.o.initTimeoutMs ?? 10_000);
          this.waiters.set(id, (m) => {
            clearTimeout(t);
            this.waiters.delete(id);
            resolve(m);
          });
        });
        await up.send({ ...this.initMsg, id });
        await answered;
        if (this.initializedMsg) await up.send(this.initializedMsg);
      }
    } catch (e) {
      await up.close().catch(() => undefined);
      return `${STALE_SERVER_MESSAGE} (${e instanceof Error ? e.message : String(e)})`;
    }
    this.up = up;
    return undefined;
  }

  /** True while a replayed initialize is awaited, so its response is accepted before `this.up` is set. */
  private pending(m: Msg): boolean {
    return m.id !== undefined && this.waiters.has(m.id);
  }
}
