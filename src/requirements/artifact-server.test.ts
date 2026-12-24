import { afterEach, describe, expect, it } from "vitest";
import { request } from "node:http";
import { ArtifactServer, ARTIFACT_MAX_BYTES } from "./artifact-server.js";

const get = (url: string, opts: { method?: string; host?: string; path?: string } = {}) =>
  new Promise<{ status: number; headers: Record<string, unknown>; body: string }>((resolve, reject) => {
    const u = new URL(url);
    const r = request({ host: u.hostname, port: u.port, path: opts.path ?? u.pathname, method: opts.method ?? "GET", headers: opts.host ? { host: opts.host } : {}, agent: false }, (res) => {
      let body = "";
      res.on("data", (d) => (body += d));
      res.on("end", () => resolve({ status: res.statusCode ?? 0, headers: res.headers, body }));
    });
    r.on("error", reject);
    r.end();
  });

describe("ArtifactServer", () => {
  const servers: ArtifactServer[] = [];
  const make = (ttl?: number) => { const s = new ArtifactServer(ttl); servers.push(s); return s; };
  afterEach(() => servers.splice(0).forEach((s) => s.dispose()));

  it("serves the page on loopback; it is not cached, loads nothing and has an origin of its own", async () => {
    const a = await make().serve(Buffer.from("<html>hé</html>"), "my mock.html");
    expect(a.url).toMatch(/^http:\/\/127\.0\.0\.1:\d+\/[0-9a-f]{48}\/my_mock\.html$/);
    const ok = await get(a.url);
    expect([ok.status, ok.body]).toEqual([200, "<html>hé</html>"]);
    expect(ok.headers).toMatchObject({ "content-type": "text/html; charset=utf-8", "x-content-type-options": "nosniff", "referrer-policy": "no-referrer" });
    expect(ok.headers["cache-control"]).toContain("no-store");
    expect(ok.headers["access-control-allow-origin"]).toBeUndefined();
    const csp = String(ok.headers["content-security-policy"]).split("; ");
    expect(csp).toEqual(expect.arrayContaining(["default-src 'none'", "frame-ancestors 'none'", "form-action 'none'", "sandbox allow-scripts allow-forms allow-modals"]));
    expect(csp.join()).not.toMatch(/https?:|\*|'self'|allow-same-origin/);
    const head = await get(a.url, { method: "HEAD" });
    expect([head.status, head.body, head.headers["content-length"]]).toEqual([200, "", "16"]);
  });

  it("answers 404 to a listing, another path, a wrong token and another method", async () => {
    const a = await make().serve(Buffer.from("secret"), "a.html");
    const u = new URL(a.url);
    for (const path of ["/", `/${u.pathname.split("/")[1]}/`, `/${"0".repeat(48)}/a.html`, `${u.pathname}/../b`, `${u.pathname}?x`]) {
      const r = await get(a.url, { path });
      expect([r.status, r.body.includes("secret")], path).toEqual([404, false]);
    }
    expect((await get(a.url, { method: "POST" })).status).toBe(404);
  });

  it("takes loopback names with any port (a forwarded port can differ) and the name VS Code forwards under, no other", async () => {
    const s = make();
    const a = await s.serve(Buffer.from("x"), "a.html");
    for (const host of ["localhost:1", "127.0.0.1:54321", "LOCALHOST", "[::1]:80"]) expect((await get(a.url, { host })).status, host).toBe(200);
    for (const host of ["evil.example", "localhost.evil.example", "127.0.0.1.evil.example:80", "evil.example:1", "x-1.app.github.dev"]) expect((await get(a.url, { host })).status, host).toBe(404);
    s.allowHost("x-1.app.github.dev");
    expect((await get(a.url, { host: "x-1.app.github.dev" })).status).toBe(200);
    expect((await get(a.url, { host: "x-2.app.github.dev" })).status).toBe(404);
  });

  it("several pages share one port; a page ends by itself or by hand, and its address then says what to do", async () => {
    const s = make(150);
    const [a, b] = await Promise.all([s.serve(Buffer.from("a"), "a.html"), s.serve(Buffer.from("b"), "a.html")]);
    expect(new URL(a.url).port).toBe(new URL(b.url).port);
    expect([(await get(a.url)).body, (await get(b.url)).body]).toEqual(["a", "b"]);
    b.close();
    expect((await get(b.url)).status).toBe(404);
    await new Promise((r) => setTimeout(r, 300));
    expect(s.count).toBe(0);
    const gone = await get(a.url);
    expect([gone.status, gone.body.includes("Click the path of the file")]).toEqual([404, true]);
    expect((await get((await s.serve(Buffer.from("c"), "c.html")).url)).body).toBe("c");
  });

  it("nothing answers after the window closed, also when it closes during the start", async () => {
    const s = make();
    const a = await s.serve(Buffer.from("a"), "a.html");
    s.dispose();
    await new Promise((r) => setTimeout(r, 20));
    await expect(get(a.url)).rejects.toThrow();
    await expect(s.serve(Buffer.from("b"), "b.html")).rejects.toThrow(/closing/);
    const t = make();
    const starting = t.serve(Buffer.from("a"), "a.html");
    t.dispose();
    await expect(starting).rejects.toThrow(/closing/);
  });

  it("refuses a file that is too large", async () => {
    await expect(make().serve(new Uint8Array(ARTIFACT_MAX_BYTES + 1), "big.html")).rejects.toThrow(/larger/);
  });
});
