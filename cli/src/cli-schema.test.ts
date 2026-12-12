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
    ["rename", ["rename", "--qualified-name", "A", "B", "--dry-run"]],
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

  describe("model verbs", () => {
    let mws: string;
    beforeAll(() => {
      mws = mkdtempSync(join(tmpdir(), "sysml-cli-verbs-"));
      writeFileSync(join(mws, "m.sysml"), "package P {\n  part def Vehicle;\n  part def Engine;\n}\n");
    });
    afterAll(() => mws && rmSync(mws, { recursive: true, force: true }));
    const go = (def: string | null, ...args: string[]) => {
      const r = run(...args, "--format", "json", "--workspace", mws);
      const env = JSON.parse(r.stdout);
      expect(validate(env), JSON.stringify(validate.errors)).toBe(true);
      expect(env.exitCode).toBe(r.status);
      if (def) {
        const v = ajv.getSchema(`${schema.$id}#/$defs/${def}`)!;
        expect(v(env.data), JSON.stringify(v.errors)).toBe(true);
      }
      return env;
    };
    it("index data matches IndexResult", () => {
      const env = go("IndexResult", "index");
      expect(env.command).toBe("index");
      expect(env.data.elements).toBe(3);
    });
    it("query data matches QueryResult", () => {
      const env = go("QueryResult", "query", "--name", "Eng*");
      expect(env.command).toBe("query");
      expect(env.data.matches[0].qualifiedName).toBe("P::Engine");
    });
    it("create data matches CreateResult, dry run and real", () => {
      const dry = go("CreateResult", "create", "part", "engine", "--in", "P::Vehicle", "--dry-run");
      expect(dry.data.dryRun).toBe(true);
      expect(readFileSync(join(mws, "m.sysml"), "utf8")).not.toContain("part engine");
      const env = go("CreateResult", "create", "part", "engine", "--in", "P::Vehicle");
      expect(env.command).toBe("create");
      expect(readFileSync(join(mws, "m.sysml"), "utf8")).toContain("part engine");
    });
    it("check data matches CheckResult and apply data matches CheckResult or ApplyFailure", () => {
      const c = go("CheckResult", "check");
      expect(c.command).toBe("check");
      expect(c.exitCode).toBe(0);
      const ops = join(mws, "ops.json");
      writeFileSync(ops, JSON.stringify([{ tool: "sysml_create_element", args: { owner: "P", kind: "part def", name: "Wheel" } }]));
      const ok = go("CheckResult", "apply", "--ops", ops);
      expect(ok.command).toBe("apply");
      expect(ok.data.written).toBe(true);
      writeFileSync(ops, JSON.stringify([{ tool: "sysml_create_element", args: { owner: "P::Nope", kind: "part", name: "x" } }]));
      const bad = go("ApplyFailure", "apply", "--ops", ops);
      expect(bad.exitCode).toBe(1);
      expect(bad.data.failed.index).toBe(1);
      rmSync(ops);
    });
    it("rename, set, relate, delete and tool envelopes validate", () => {
      expect(go("ToolResult", "rename", "--qualified-name", "P::Vehicle::engine", "motor").command).toBe("rename");
      expect(go("ToolResult", "set", "--qualified-name", "P::Vehicle::motor", "multiplicity=2").command).toBe("set");
      expect(go("ToolResult", "relate", "specialization", "--from", "P::Engine", "--to", "P::Vehicle", "--dry-run").command).toBe("relate");
      const refused = go(null, "delete", "--qualified-name", "P::Nope");
      expect(refused.exitCode).toBe(1);
      expect(refused.diagnostics[0].code).toBe("refused");
      expect(go("ToolResult", "delete", "--qualified-name", "P::Engine", "--dry-run").command).toBe("delete");
      const t = go("ToolResult", "tool", "sysml_get_element", "--args", '{"qualifiedName":"P::Vehicle"}');
      expect(t.command).toBe("tool");
      const ui = go(null, "tool", "sysml_ui_state");
      expect(ui.exitCode).toBe(2);
      expect(ui.error).toContain("sysml_get_element");
    });
    it.each(["check", "apply", "create", "index", "query", "rename", "delete", "set", "relate", "tool"])("%s help has examples", (cmd) => {
      const help = run(cmd, "--help").stdout;
      expect(help).toContain("Examples:");
      expect(help).toContain(`sysml ${cmd}`);
    });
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
