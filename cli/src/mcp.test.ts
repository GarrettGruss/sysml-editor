import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { run, type Io } from "./main.js";
import { mergeMcpJson } from "./mcp.js";

let root: string;
let io: Io;
let out: string;
let err: string;
let added: string[];
let bridged: string[][];
let hasClaude: boolean;

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "sysml-mcp-"));
  mkdirSync(join(root, "home"));
  mkdirSync(join(root, "cwd"));
  out = err = "";
  added = [];
  bridged = [];
  hasClaude = true;
  io = {
    out: (s) => (out += s),
    err: (s) => (err += s),
    cwd: join(root, "cwd"),
    home: join(root, "home"),
    skillsSource: join(root, "none"),
    bridge: (a) => bridged.push(a),
    claude: { available: () => hasClaude, add: (s) => (added.push(s), 0) },
  };
});

describe("sysml mcp", () => {
  it("passes --workspace to the bridge", () => {
    expect(run(["mcp", "--workspace", "/x"], io)).toBe(0);
    expect(run(["mcp", "--workspace=/y"], io)).toBe(0);
    expect(run(["mcp"], io)).toBe(0);
    expect(bridged).toEqual([["--workspace", "/x"], ["--workspace", "/y"], []]);
  });

  it("rejects bad arguments with exit 2", () => {
    expect(run(["mcp", "--bogus"], io)).toBe(2);
    expect(run(["mcp", "install", "--scope", "global"], io)).toBe(2);
    expect(run(["mcp", "--workspace"], io)).toBe(2);
    expect(bridged).toEqual([]);
  });

  it("install registers through claude at user scope", () => {
    expect(run(["mcp", "install"], io)).toBe(0);
    expect(added).toEqual(["user"]);
  });

  it("install prints the config entry when claude is missing", () => {
    hasClaude = false;
    expect(run(["mcp", "install"], io)).toBe(0);
    expect(added).toEqual([]);
    expect(JSON.parse(out.slice(out.indexOf("{")))).toEqual({ mcpServers: { sysml: { command: "sysml", args: ["mcp"] } } });
  });

  it("install --scope project writes and merges .mcp.json", () => {
    const f = join(root, "cwd", ".mcp.json");
    expect(run(["mcp", "install", "--scope", "project"], io)).toBe(0);
    expect(JSON.parse(readFileSync(f, "utf8")).mcpServers.sysml.args).toEqual(["mcp"]);
    writeFileSync(f, JSON.stringify({ other: 1, mcpServers: { a: { command: "a" } } }));
    expect(run(["mcp", "install", "--scope=project"], io)).toBe(0);
    const doc = JSON.parse(readFileSync(f, "utf8"));
    expect(doc.other).toBe(1);
    expect(Object.keys(doc.mcpServers).sort()).toEqual(["a", "sysml"]);
    writeFileSync(f, "{ nope");
    expect(run(["mcp", "install", "--scope", "project"], io)).toBe(1);
    expect(readFileSync(f, "utf8")).toBe("{ nope");
  });

  it("mergeMcpJson replaces a stale sysml entry", () => {
    const m = JSON.parse(mergeMcpJson(JSON.stringify({ mcpServers: { sysml: { command: "old" } } })));
    expect(m.mcpServers.sysml).toEqual({ command: "sysml", args: ["mcp"] });
  });

  it("status reads the servers directory", () => {
    expect(run(["mcp", "status"], io)).toBe(0);
    expect(out).toContain("no VS Code servers");
    out = "";
    const dir = join(root, "home", ".sysml-editor", "servers");
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "a.json"), JSON.stringify({ port: 1, token: "t", pid: process.pid, workspace: "/w/a" }));
    writeFileSync(join(dir, "b.json"), JSON.stringify({ port: 1, token: "t", pid: 2 ** 22 + 12345, workspace: "/w/b" }));
    writeFileSync(join(dir, "c.json"), "garbage");
    expect(run(["mcp", "status"], io)).toBe(0);
    expect(out).toContain(`/w/a  pid ${process.pid}  alive`);
    expect(out).toContain("/w/b");
    expect(out).toContain("dead");
    expect(err).toBe("");
  });

  it("shows help", () => {
    expect(run(["help", "mcp"], io)).toBe(0);
    expect(out).toContain("sysml mcp install");
  });
});
