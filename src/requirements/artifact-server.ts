// A page of the workspace for a browser on the user's computer when the workspace is on a remote machine (WSL, SSH, container,
// Codespaces). One server per opened page: loopback only, a random token in the path, only that one file, no listing, a time limit.
// No `vscode` import: the extension passes the address through `vscode.env.asExternalUri`, which forwards the port.
import { randomBytes } from "node:crypto";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";

export const ARTIFACT_SERVER_TTL_MS = 5 * 60 * 1000;
export const ARTIFACT_MAX_BYTES = 8 * 1024 * 1024;

export interface ServedArtifact {
  /** `http://127.0.0.1:<port>/<token>/<name>` */
  readonly url: string;
  close(): void;
}

/** Headers that keep the page from being cached or from reaching other places. */
export const ARTIFACT_HEADERS: Record<string, string> = {
  "Content-Type": "text/html; charset=utf-8",
  "Cache-Control": "no-store, max-age=0",
  Pragma: "no-cache",
  Expires: "0",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "Cross-Origin-Resource-Policy": "same-origin",
  "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src 'none'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'",
};

export class ArtifactServers {
  private readonly open = new Set<ServedArtifact>();
  constructor(private readonly ttlMs: number = ARTIFACT_SERVER_TTL_MS) {}

  get count(): number {
    return this.open.size;
  }

  async serve(html: Uint8Array, name: string): Promise<ServedArtifact> {
    if (html.byteLength > ARTIFACT_MAX_BYTES) throw new Error(`The file is larger than ${ARTIFACT_MAX_BYTES / 1024 / 1024} MB.`);
    const token = randomBytes(24).toString("hex");
    const safeName = encodeURIComponent(name.replace(/[^\w.-]/g, "_") || "page.html");
    const expected = `/${token}/${safeName}`;
    let port = 0;
    const server: Server = createServer((req, res) => {
      // Host must be this loopback address (a name that points at it from elsewhere is refused: DNS rebinding).
      const host = req.headers.host ?? "";
      const okHost = host === `127.0.0.1:${port}` || host === `localhost:${port}`;
      if ((req.method !== "GET" && req.method !== "HEAD") || !okHost || req.url !== expected) {
        res.writeHead(404, { "Cache-Control": "no-store", "Content-Type": "text/plain; charset=utf-8" });
        res.end("Not found");
        return;
      }
      res.writeHead(200, { ...ARTIFACT_HEADERS, "Content-Length": String(html.byteLength) });
      res.end(req.method === "HEAD" ? undefined : Buffer.from(html));
    });
    await new Promise<void>((resolve, reject) => {
      server.once("error", reject);
      server.listen(0, "127.0.0.1", resolve);
    });
    port = (server.address() as AddressInfo).port;
    let timer: NodeJS.Timeout | undefined;
    const served: ServedArtifact = {
      url: `http://127.0.0.1:${port}${expected}`,
      close: () => {
        if (timer) clearTimeout(timer);
        if (!this.open.delete(served)) return;
        server.close();
        server.closeAllConnections();
      },
    };
    this.open.add(served);
    timer = setTimeout(served.close, this.ttlMs);
    timer.unref();
    return served;
  }

  /** On deactivation. */
  dispose(): void {
    for (const s of [...this.open]) s.close();
  }
}
