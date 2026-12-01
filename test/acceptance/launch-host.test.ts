import { describe, expect, it } from "vitest";
import type { LiveServer } from "../../src/mcp/discovery.js";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildArgs, writeProfileSettings, cleanEnv, hasModelFile, killGroup, matchServer, withDisplay } from "./launch-host.js";

const srv = (workspace: string, pid = 1): LiveServer => ({ port: 5, token: "t", pid, workspace, mtime: 0 });

describe("launch-host", () => {
  it("builds the VS Code arguments with the run folder last and no test path", () => {
    const a = buildArgs("/repo", "/run/1", "/tmp/u", "/tmp/e");
    expect(a).toEqual([
      "--extensionDevelopmentPath=/repo", "--new-window", "--user-data-dir=/tmp/u", "--extensions-dir=/tmp/e",
      "--disable-workspace-trust", "--no-sandbox", "--disable-gpu", "/run/1",
    ]);
    expect(a.some((x) => x.startsWith("--extensionTestsPath"))).toBe(false);
  });
  it("drops ELECTRON_RUN_AS_NODE", () => {
    expect(cleanEnv({ A: "1", ELECTRON_RUN_AS_NODE: "1" })).toEqual({ A: "1" });
  });
  it("uses xvfb-run only on Linux without a display", () => {
    expect(withDisplay("code", ["x"], {}, "linux")).toEqual(["xvfb-run", ["-a", "code", "x"]]);
    expect(withDisplay("code", ["x"], { DISPLAY: ":0" }, "linux")).toEqual(["code", ["x"]]);
    expect(withDisplay("code", ["x"], {}, "darwin")).toEqual(["code", ["x"]]);
    expect(withDisplay("code", ["x"], { DISPLAY: ":0" }, "linux", true)).toEqual(["xvfb-run", ["-a", "code", "x"]]);
  });
  it("matches the server by normalised workspace", () => {
    const norm = (d: string) => d.replace(/\/+$/, "");
    const list = [srv("/run/other", 2), srv("/run/1/", 3)];
    expect(matchServer(list, "/run/1", norm)?.pid).toBe(3);
    expect(matchServer(list, "/run/none", norm)).toBeUndefined();
  });

  it("kills the whole process group, then SIGKILLs survivors", async () => {
    const calls: [number, string | number][] = [];
    await killGroup(42, (p, s) => void calls.push([p, s]), 1);
    expect(calls).toEqual([[-42, "SIGTERM"], [-42, 0], [-42, "SIGKILL"]]);
  });
  it("does not SIGKILL when the group is gone after SIGTERM", async () => {
    const calls: [number, string | number][] = [];
    await killGroup(42, (p, s) => {
      calls.push([p, s]);
      if (s === 0) throw new Error("ESRCH");
    }, 1);
    expect(calls).toEqual([[-42, "SIGTERM"], [-42, 0]]);
  });
  it("falls back to the single pid when there is no group", async () => {
    const calls: [number, string | number][] = [];
    await killGroup(42, (p, s) => {
      calls.push([p, s]);
      if (p < 0) throw new Error("ESRCH");
    }, 1);
    expect(calls[0]).toEqual([-42, "SIGTERM"]);
    expect(calls[1]).toEqual([42, "SIGTERM"]);
  });
  it("requires a model file in the run folder", () => {
    expect(hasModelFile(["INPUT.md"])).toBe(false);
    expect(hasModelFile(["INPUT.md", "model.sysml"])).toBe(true);
  });

  it("writes exactly the uiControl and window title settings into the throwaway profile", () => {
    const d = mkdtempSync(join(tmpdir(), "prof-"));
    try {
      const f = writeProfileSettings(join(d, "user-data"));
      expect(f).toBe(join(d, "user-data", "User", "settings.json"));
      expect(JSON.parse(readFileSync(f, "utf8"))).toEqual({ "sysml.agent.uiControl": true, "window.title": "ACCEPTANCE HOST \u2014 ${rootName}" });
    } finally {
      rmSync(d, { recursive: true, force: true });
    }
  });
});
