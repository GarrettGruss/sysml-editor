import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import Ajv2020 from "ajv/dist/2020";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const root = resolve(__dirname, "../..");
const bin = join(root, "target/debug/sysml");
const hasCargo = spawnSync("cargo", ["--version"]).status === 0;

describe.skipIf(!hasCargo)("sysml Rust CLI against schemas/cli.schema.json", () => {
  const schema = JSON.parse(readFileSync(join(root, "schemas/cli.schema.json"), "utf8"));
  const ajv = new Ajv2020({ strict: false });
  ajv.addSchema(schema);
  const validate = ajv.getSchema(schema.$id)!;
  let ws: string;

  beforeAll(() => {
    const b = spawnSync("cargo", ["build", "-p", "sysml-cli"], { cwd: root, encoding: "utf8" });
    expect(b.status, b.stderr).toBe(0);
    ws = mkdtempSync(join(tmpdir(), "sysml-cli-schema-"));
    writeFileSync(join(ws, "a.sysml"), "part def A;\n");
  }, 300_000);
  afterAll(() => ws && rmSync(ws, { recursive: true, force: true }));

  const run = (...args: string[]) => spawnSync(bin, args, { encoding: "utf8" });

  it.each([
    ["parse", ["parse", "--tree"]],
    ["format", ["format", "--check"]],
    ["parse", ["parse", "missing.sysml"]],
    ["rename", ["rename", "--qualified-name", "A", "B"]],
  ])("%s envelope validates", (command, args) => {
    const r = run(...args, "--format", "json", "--workspace", ws);
    const env = JSON.parse(r.stdout);
    expect(validate(env), JSON.stringify(validate.errors)).toBe(true);
    expect(env.command).toBe(command);
    expect(env.exitCode).toBe(r.status);
  });

  describe("validate", () => {
    const fx = (d: string) => join(root, "test/cli-validate", d);
    const vr = () => ajv.getSchema(`${schema.$id}#/$defs/ValidateResult`)!;
    const go = (d: string, ...extra: string[]) => {
      const r = run("validate", "--format", "json", "--workspace", fx(d), ...extra);
      const env = JSON.parse(r.stdout);
      expect(validate(env), JSON.stringify(validate.errors)).toBe(true);
      expect(vr()(env.data), JSON.stringify(vr().errors)).toBe(true);
      expect(env.exitCode).toBe(r.status);
      return env;
    };
    it("clean fixture exits 0", () => expect(go("clean").exitCode).toBe(0));
    it("warning-only fixture exits 0, or 1 with --fail-on warning", () => {
      expect(go("warning").exitCode).toBe(0);
      expect(go("warning", "--fail-on", "warning").exitCode).toBe(1);
    });
    it("error fixture exits 1", () => expect(go("error").exitCode).toBe(1));
    it("--rule filters and --max-diagnostics flags truncation", () => {
      expect(go("warning", "--rule", "nope").diagnostics).toHaveLength(0);
      const env = go("warning", "--max-diagnostics", "1");
      expect(env.diagnostics).toHaveLength(1);
      expect(env.data.truncated).toBe(true);
    });
  });

  it("parse data matches ParseResult", () => {
    const env = JSON.parse(run("parse", "--format", "json", "--workspace", ws).stdout);
    const v = ajv.getSchema(`${schema.$id}#/$defs/ParseResult`)!;
    expect(v(env.data), JSON.stringify(v.errors)).toBe(true);
  });

  it("diagram migrate envelope and data validate, and help has examples", () => {
    writeFileSync(join(ws, "m.sysml"), "package P { part def A; }\n");
    writeFileSync(
      join(ws, "d.sysmld"),
      JSON.stringify({ version: 1, kind: "general", root: "P", sources: ["m.sysml"], nodes: [{ id: "n1", ref: "P::A" }, { id: "n2", ref: "P::Gone" }], edges: [] }),
    );
    const r = run("diagram", "migrate", "d.sysmld", "--format", "json", "--workspace", ws);
    const env = JSON.parse(r.stdout);
    expect(validate(env), JSON.stringify(validate.errors)).toBe(true);
    expect(env.command).toBe("diagram");
    expect(env.exitCode).toBe(r.status);
    const v = ajv.getSchema(`${schema.$id}#/$defs/DiagramResult`)!;
    expect(v(env.data), JSON.stringify(v.errors)).toBe(true);
    expect(env.data.files[0]).toMatchObject({ file: "d.sysmld", status: "unresolved", unresolvedRefs: 1 });
    const help = run("diagram", "migrate", "--help").stdout;
    expect(help).toContain("Examples:");
    expect(help).toContain("sysml diagram migrate diagrams/vehicle.sysmld");
  });

  it("server status validates when empty and with one live server", () => {
    const sws = mkdtempSync(join(tmpdir(), "sysml-cli-server-"));
    const status = () => JSON.parse(run("server", "status", "--format", "json", "--workspace", sws).stdout);
    const v = ajv.getSchema(`${schema.$id}#/$defs/ServerResult`)!;
    let env = status();
    expect(validate(env), JSON.stringify(validate.errors)).toBe(true);
    expect(env.command).toBe("server");
    expect(v(env.data), JSON.stringify(v.errors)).toBe(true);
    expect(env.data.servers).toHaveLength(0);
    const child = spawn(bin, ["server", "--stdio", "--workspace", sws], { stdio: ["pipe", "pipe", "ignore"] });
    // The record is written once a client initialized the server (it then knows its roots and socket).
    for (const m of [{ jsonrpc: "2.0", id: 1, method: "initialize", params: { capabilities: {} } }, { jsonrpc: "2.0", method: "initialized", params: {} }]) {
      const body = JSON.stringify(m);
      child.stdin.write(`Content-Length: ${Buffer.byteLength(body)}\r\n\r\n${body}`);
    }
    try {
      const rec = join(sws, ".sysml/server.json");
      for (let i = 0; i < 200 && !existsSync(rec); i++) spawnSync("sleep", ["0.05"]);
      env = status();
      expect(validate(env), JSON.stringify(validate.errors)).toBe(true);
      expect(v(env.data), JSON.stringify(v.errors)).toBe(true);
      expect(env.data.servers).toHaveLength(1);
      expect(env.data.servers[0].pid).toBe(child.pid);
    } finally {
      child.kill("SIGKILL");
      rmSync(sws, { recursive: true, force: true });
    }
  });

  it("usage error envelope validates", () => {
    const r = run("parse", "--bogus", "--format", "json");
    expect(r.status).toBe(2);
    const env = JSON.parse(r.stdout);
    expect(validate(env), JSON.stringify(validate.errors)).toBe(true);
    expect(env.exitCode).toBe(2);
    expect(typeof env.error).toBe("string");
  });

  it.each([
    [["parse", "--bogus"]],
    [["nonsense"]],
    [["rename", "x"]],
    [["set", "--id", "e_a1b2c3d4e5f6", "novalue"]],
    [["format", "--check", "--write"]],
  ])("usage error %j exits 2", (args) => {
    expect(run(...args).status).toBe(2);
  });
});
