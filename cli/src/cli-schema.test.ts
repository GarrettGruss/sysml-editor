import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync, readFileSync } from "node:fs";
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

  it("parse data matches ParseResult", () => {
    const env = JSON.parse(run("parse", "--format", "json", "--workspace", ws).stdout);
    const v = ajv.getSchema(`${schema.$id}#/$defs/ParseResult`)!;
    expect(v(env.data), JSON.stringify(v.errors)).toBe(true);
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
