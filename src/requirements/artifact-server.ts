// A page of the workspace for a browser on the user's computer when the workspace is on a remote machine (WSL, SSH, container,
// Codespaces). One server for the window, started by the first page: loopback only, a random token in the path of each page, only
// the bytes that were read at the click, no listing, a time limit. One server and not one for each page: VS Code keeps a forwarded
// port until the window closes. No `vscode` import: the extension has VS Code forward the port.
import { randomBytes } from "node:crypto";
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";

export const ARTIFACT_PAGE_TTL_MS = 5 * 60 * 1000;
export const ARTIFACT_MAX_BYTES = 8 * 1024 * 1024;

export interface ServedArtifact {
  /** `http://127.0.0.1:<port>/<token>/<name>` */
  readonly url: string;
  /** From now on the address answers like one that never was. */
  close(): void;
}

/** On every answer: not cached, not in a frame, no address passed on. */
const COMMON_HEADERS: Record<string, string> = {
  "Cache-Control": "no-store, max-age=0",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "Cross-Origin-Resource-Policy": "same-origin",
};

/**
 * The page may run its own inline script and style, and loads nothing. `sandbox` gives it an origin of its own: cookies of a
 * browser count for all ports of `localhost`, so without it the script of a mockup could read those of other local programs.
 */
export const ARTIFACT_CSP =
  "sandbox allow-scripts allow-forms allow-modals; default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data: blob:; font-src data:; media-src data: blob:; form-action 'none'; base-uri 'none'; frame-ancestors 'none'";

const GONE = `<!DOCTYPE html><html lang="en"><meta charset="utf-8"><title>Page closed</title><body><p>This page is not open any more. Click the path of the file in the requirements document again.</p></body></html>`;

const LOOPBACK = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i;

export class ArtifactServer {
  private readonly pages = new Map<string, { body: Buffer; timer: NodeJS.Timeout }>();
  /** Names other than loopback under which VS Code forwards the port (Codespaces in a browser). */
  private readonly hosts = new Set<string>();
  private listening: Promise<{ server: Server; port: number }> | undefined;
  private disposed = false;
  constructor(private readonly ttlMs: number = ARTIFACT_PAGE_TTL_MS) {}

  get count(): number {
    return this.pages.size;
  }

  async serve(html: Uint8Array, name: string): Promise<ServedArtifact> {
    if (html.byteLength > ARTIFACT_MAX_BYTES) throw new Error(`the file is larger than ${ARTIFACT_MAX_BYTES / 1024 / 1024} MB`);
    const body = Buffer.from(html);
    const { port } = await this.listen();
    if (this.disposed) throw new Error("the window is closing");
    const path = `/${randomBytes(24).toString("hex")}/${name.replace(/[^\w.-]/g, "_") || "page.html"}`;
    const close = () => {
      clearTimeout(this.pages.get(path)?.timer);
      this.pages.delete(path);
    };
    const timer = setTimeout(close, this.ttlMs);
    timer.unref();
    this.pages.set(path, { body, timer });
    return { url: `http://127.0.0.1:${port}${path}`, close };
  }

  /** `authority`: the host (and port) of the address that VS Code gives for the forwarded port. */
  allowHost(authority: string): void {
    this.hosts.add(authority.toLowerCase());
  }

  private listen(): Promise<{ server: Server; port: number }> {
    if (this.disposed) return Promise.reject(new Error("the window is closing"));
    return (this.listening ??= new Promise<{ server: Server; port: number }>((resolve, reject) => {
      const server = createServer((req, res) => this.answer(req, res));
      server.on("error", (e) => {
        this.listening = undefined; // the next click tries again
        reject(e);
      });
      server.listen(0, "127.0.0.1", () => resolve({ server, port: (server.address() as AddressInfo).port }));
    }));
  }

  private answer(req: IncomingMessage, res: ServerResponse): void {
    const send = (status: number, headers: Record<string, string>, body: Buffer) => {
      res.writeHead(status, { ...COMMON_HEADERS, "Content-Type": "text/html; charset=utf-8", ...headers, "Content-Length": String(body.byteLength) });
      res.end(req.method === "HEAD" ? undefined : body);
    };
    // A foreign name that points at this address is refused (DNS rebinding). The port is not compared: the forwarded port on the
    // user's computer is another one when this one is taken there.
    const host = (req.headers.host ?? "").toLowerCase();
    const page = (req.method === "GET" || req.method === "HEAD") && (LOOPBACK.test(host) || this.hosts.has(host)) ? this.pages.get(req.url ?? "") : undefined;
    if (page) send(200, { "Content-Security-Policy": ARTIFACT_CSP }, page.body);
    else send(404, { "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'" }, Buffer.from(GONE));
  }

  /** The window closes. */
  dispose(): void {
    this.disposed = true;
    for (const p of this.pages.values()) clearTimeout(p.timer);
    this.pages.clear();
    void this.listening?.then(({ server }) => {
      server.close();
      server.closeAllConnections();
    }, () => undefined);
  }
}
