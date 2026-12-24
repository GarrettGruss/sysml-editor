import { afterEach, describe, expect, it } from "vitest";
import { request } from "node:http";
import { ArtifactServers, ARTIFACT_MAX_BYTES } from "./artifact-server.js";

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

describe("ArtifactServers", () => {
  const servers: ArtifactServers[] = [];
  const make = (ttl?: number) => { const s = new ArtifactServers(ttl); servers.push(s); return s; };
  afterEach(() => servers.splice(0).forEach((s) => s.dispose()));

  it("serves only that file on loopback, with headers that stop caching", async () => {
    const s = make();
    const a = await s.serve(Buffer.from("<html>hi</html>"), "my mock.html");
    expect(a.url).toMatch(/^http:\/\/127\.0\.0\.1:\d+\/[0-9a-f]{48}\/my_mock\.html$/);
    const ok = await get(a.url);
    expect(ok.status).toBe(200);
    expect(ok.body).toBe("<html>hi</html>");
    expect(String(ok.headers["cache-control"])).toContain("no-store");
    expect(String(ok.headers["content-type"])).toContain("text/html");
    expect(ok.headers["x-content-type-options"]).toBe("nosniff");
    expect(String(ok.headers["content-security-policy"])).toContain("connect-src 'none'");
  });

  it("answers 404 to a listing, another path, a wrong token, another method and a foreign host", async () => {
    const s = make();
    const a = await s.serve(Buffer.from("x"), "a.html");
    const u = new URL(a.url);
    for (const path of ["/", `/${u.pathname.split("/")[1]}/`, `/${"0".repeat(48)}/a.html`, `${u.pathname}/../b`]) expect((await get(a.url, { path })).status).toBe(404);
    expect((await get(a.url, { method: "POST" })).status).toBe(404);
    expect((await get(a.url, { host: "evil.example" })).status).toBe(404);
  });

  it("gives each page its own address, and closes on time, by hand and on dispose", async () => {
    const s = make(40);
    const a = await s.serve(Buffer.from("a"), "a.html");
    const b = await s.serve(Buffer.from("b"), "a.html");
    expect(a.url).not.toBe(b.url);
    expect(s.count).toBe(2);
    b.close();
    expect(s.count).toBe(1);
    await new Promise((r) => setTimeout(r, 120));
    expect(s.count).toBe(0);
    await expect(get(a.url)).rejects.toThrow();
    const c = await s.serve(Buffer.from("c"), "c.html");
    s.dispose();
    expect(s.count).toBe(0);
    await expect(get(c.url)).rejects.toThrow();
  });

  it("refuses a file that is too large", async () => {
    await expect(make().serve(new Uint8Array(ARTIFACT_MAX_BYTES + 1), "big.html")).rejects.toThrow(/larger/);
  });
});
