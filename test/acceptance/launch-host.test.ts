import { describe, expect, it } from "vitest";
import type { LiveServer } from "../../src/mcp/discovery.js";
import { buildArgs, cleanEnv, matchServer, withDisplay } from "./launch-host.js";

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
  });
  it("matches the server by normalised workspace", () => {
    const norm = (d: string) => d.replace(/\/+$/, "");
    const list = [srv("/run/other", 2), srv("/run/1/", 3)];
    expect(matchServer(list, "/run/1", norm)?.pid).toBe(3);
    expect(matchServer(list, "/run/none", norm)).toBeUndefined();
  });
});
