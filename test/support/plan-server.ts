import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import * as path from "node:path";
import { ServerPlanner } from "../../src/client/plan-requests.js";
import { binary } from "./model.js";

/**
 * The Rust language server (`sysml server`, stdio) for unit tests of the edit path: the documents a test holds are sent as
 * `didOpen`/`didChange`, and `model/plan` and `model/preview` are answered by the real planner (the same code the extension
 * uses). One child per test worker; each host that binds to it replaces the documents of the previous one.
 */

interface Pending {
  resolve(v: unknown): void;
  reject(e: Error): void;
}

/** One `sysml server` child on the workspace folder `root` (a `file:` URI; the planner tests' does not exist on disk). */
export class Session {
  private proc: ChildProcessWithoutNullStreams;
  private buffer = Buffer.alloc(0);
  private next = 1;
  private readonly pending = new Map<number, Pending>();
  readonly ready: Promise<unknown>;
  /** Documents open on the server: text and version. */
  readonly docs = new Map<string, { text: string; version: number }>();
  private version = 0;
  owner: unknown;

  /** Called for each notification of the server, in order with its answers. */
  onNotification: ((method: string, params: unknown) => void) | undefined;

  /** `projects`: read the manifests of these workspace folders and divide the workspace into projects (D250). */
  constructor(root = "file:///w", projects?: readonly string[]) {
    this.proc = spawn(binary, ["server", "--stdio", ...(projects ? [] : ["--no-project"])], { stdio: ["pipe", "pipe", "pipe"], cwd: mkdtempSync(path.join(tmpdir(), "sysml-plan-")) });
    this.proc.stdout.on("data", (c: Buffer) => this.onData(c));
    this.proc.stderr.on("data", () => {});
    // A write after `dispose` ends in the exit handler below.
    this.proc.stdin.on("error", () => {});
    this.proc.on("exit", () => {
      for (const p of this.pending.values()) p.reject(new Error("sysml server exited"));
      this.pending.clear();
    });
    // A missing binary is an 'error' event, not an exit: fail the waiting requests at once instead of timing out.
    this.proc.on("error", (e) => {
      for (const p of this.pending.values()) p.reject(new Error(`${binary} could not be started: ${e.message} (npm test builds it first)`));
      this.pending.clear();
    });
    this.proc.unref();
    for (const s of [this.proc.stdout, this.proc.stderr, this.proc.stdin] as unknown as { unref?(): void }[]) s.unref?.();
    process.once("exit", () => this.proc.kill());
    this.ready = this.request("initialize", { processId: null, rootUri: root, capabilities: {}, workspaceFolders: (projects ?? [root]).map((uri) => ({ uri, name: uri.split("/").pop() || "w" })), ...(projects ? { initializationOptions: { projects: true } } : {}) }).then(() => this.notify("initialized", {}));
  }

  dispose(): void {
    this.proc.kill();
  }

  private readonly chunks: Buffer[] = [];
  private waiting = 0;
  /** Bytes the message being received needs in all: a large one is put together once, not at every chunk. */
  private need = 0;

  private onData(chunk: Buffer): void {
    this.chunks.push(chunk);
    this.waiting += chunk.length;
    if (this.buffer.length + this.waiting < this.need) return;
    this.buffer = Buffer.concat([this.buffer, ...this.chunks.splice(0)]);
    this.waiting = this.need = 0;
    for (;;) {
      const end = this.buffer.indexOf("\r\n\r\n");
      if (end < 0) return;
      const m = /Content-Length: (\d+)/i.exec(this.buffer.subarray(0, end).toString("ascii"));
      const len = Number(m?.[1] ?? 0);
      if (this.buffer.length < end + 4 + len) return void (this.need = end + 4 + len);
      const body = this.buffer.subarray(end + 4, end + 4 + len).toString("utf8");
      this.buffer = this.buffer.subarray(end + 4 + len);
      const msg = JSON.parse(body) as { id?: number | string; method?: string; params?: unknown; result?: unknown; error?: { message: string } };
      if (msg.method !== undefined && msg.id !== undefined) this.send({ jsonrpc: "2.0", id: msg.id, result: null }); // server-to-client requests
      else if (msg.method !== undefined) this.onNotification?.(msg.method, msg.params);
      else if (typeof msg.id === "number" && this.pending.has(msg.id)) {
        const p = this.pending.get(msg.id)!;
        this.pending.delete(msg.id);
        if (msg.error) p.reject(new Error(msg.error.message));
        else p.resolve(msg.result);
      }
    }
  }

  private send(msg: object): void {
    const body = Buffer.from(JSON.stringify(msg), "utf8");
    this.proc.stdin.write(Buffer.concat([Buffer.from(`Content-Length: ${body.length}\r\n\r\n`, "ascii"), body]));
  }

  request<T>(method: string, params: unknown): Promise<T> {
    const id = this.next++;
    return new Promise<T>((resolve, reject) => {
      this.pending.set(id, { resolve: resolve as (v: unknown) => void, reject });
      this.send({ jsonrpc: "2.0", id, method, params });
    });
  }

  notify(method: string, params: unknown): void {
    this.send({ jsonrpc: "2.0", method, params });
  }

  /** Makes the server's open documents equal `texts`. */
  async sync(texts: ReadonlyMap<string, string>): Promise<void> {
    await this.ready;
    for (const uri of [...this.docs.keys()]) {
      if (texts.has(uri)) continue;
      this.notify("textDocument/didClose", { textDocument: { uri } });
      this.docs.delete(uri);
    }
    for (const [uri, text] of texts) {
      const have = this.docs.get(uri);
      if (!have) {
        this.docs.set(uri, { text, version: ++this.version });
        this.notify("textDocument/didOpen", { textDocument: { uri, languageId: uri.endsWith(".kerml") ? "kerml" : "sysml", version: this.version, text } });
      } else if (have.text !== text) {
        have.text = text;
        have.version = ++this.version;
        this.notify("textDocument/didChange", { textDocument: { uri, version: have.version }, contentChanges: [{ text }] });
      }
    }
  }
}

let session: Session | undefined;

/** A planner for a test host: `texts` returns the documents the host holds now. */
export function testPlanner(owner: unknown, texts: () => ReadonlyMap<string, string>): { planner: ServerPlanner; sync(): Promise<void>; textOf(uri: string): string | undefined } {
  if (!session) session = new Session();
  const s = session;
  const sync = async (): Promise<void> => {
    if (s.owner !== owner) {
      s.owner = owner;
      await s.sync(new Map());
    }
    await s.sync(texts());
  };
  const planner = new ServerPlanner(
    async (method, params) => {
      await sync();
      return s.request(method, params);
    },
    () => Object.fromEntries([...s.docs].map(([u, d]) => [u, d.version])),
  );
  return { planner, sync, textOf: (uri) => s.docs.get(uri)?.text };
}
