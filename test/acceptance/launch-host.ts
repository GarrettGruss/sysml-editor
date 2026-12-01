/**
 * Starts one VS Code with the extension from this working tree on a run folder, and waits until the
 * extension's MCP server is up. Usage:
 *   npx tsx test/acceptance/launch-host.ts [--headless] <runFolder>     (--headless forces xvfb-run) prints JSON {pid, serverPid, workspace, port}
 *   npx tsx test/acceptance/launch-host.ts --stop <pid>    kills the process tree and frees the lock
 * Holds the machine-wide VS Code lock (test/integration/lock.ts) for the life of the host.
 * Needs a prior `npm run build`. No `vscode` import.
 */
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, writeFileSync } from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { downloadAndUnzipVSCode } from "@vscode/test-electron";
import { clearAcceptanceTarget, listLiveServers, normaliseWorkspacePath, writeAcceptanceTarget, type LiveServer } from "../../src/mcp/discovery.js";
import { acquireLock, releaseLock, transferLock, vscodeVersion } from "../integration/lock.js";

export function buildArgs(repo: string, runFolder: string, userData: string, extensionsDir: string): string[] {
  return [
    `--extensionDevelopmentPath=${repo}`,
    "--new-window",
    `--user-data-dir=${userData}`,
    `--extensions-dir=${extensionsDir}`,
    "--disable-workspace-trust",
    "--no-sandbox",
    "--disable-gpu",
    runFolder,
  ];
}

/** User settings of the throwaway profile; the window title keeps the host from being mistaken for the maintainer's windows. UI control is on by maintainer decision (2026-11-30) so builders can run UI commands. */
export const PROFILE_SETTINGS = { "sysml.agent.uiControl": true, "window.title": "ACCEPTANCE HOST \u2014 ${rootName}" } as const;

/** Writes `<userData>/User/settings.json` in the isolated profile only. */
export function writeProfileSettings(userData: string): string {
  const dir = path.join(userData, "User");
  mkdirSync(dir, { recursive: true });
  const file = path.join(dir, "settings.json");
  writeFileSync(file, JSON.stringify(PROFILE_SETTINGS, null, 2) + "\n");
  return file;
}

/** Environment for the child: no ELECTRON_RUN_AS_NODE, which would make Electron run as plain Node. */
export function cleanEnv(env: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  const out = { ...env };
  delete out["ELECTRON_RUN_AS_NODE"];
  return out;
}

/** Wraps the command in `xvfb-run -a` when there is no display, or always with `headless` (--headless). */
export function withDisplay(cmd: string, args: string[], env: NodeJS.ProcessEnv, platform: NodeJS.Platform = process.platform, headless = false): [string, string[]] {
  return platform === "linux" && (headless || (!env["DISPLAY"] && !env["WAYLAND_DISPLAY"])) ? ["xvfb-run", ["-a", cmd, ...args]] : [cmd, args];
}

/** The live server whose workspace is the run folder (normalised), newest first. */
export function matchServer(servers: readonly LiveServer[], runFolder: string, normalise: (d: string) => string = normaliseWorkspacePath): LiveServer | undefined {
  const want = normalise(runFolder);
  return servers.find((s) => normalise(s.workspace) === want);
}

type KillFn = (pid: number, signal: NodeJS.Signals | 0) => void;

/**
 * Kills the whole process group of a detached host (negative pid): SIGTERM, then SIGKILL after
 * `graceMs` if any member is still alive. Falls back to the single pid if there is no such group.
 */
export async function killGroup(pid: number, kill: KillFn = (p, sig) => void process.kill(p, sig), graceMs = 3000): Promise<void> {
  const send = (sig: NodeJS.Signals): boolean => {
    try { kill(-pid, sig); return true; } catch { /* no such group */ }
    try { kill(pid, sig); return true; } catch { return false; }
  };
  if (!send("SIGTERM")) return;
  await new Promise((r) => setTimeout(r, graceMs));
  let alive = true;
  try { kill(-pid, 0); } catch { alive = false; }
  if (alive) send("SIGKILL");
}

/** Run folders need a .sysml or .kerml file, or the extension never activates (workspaceContains). */
export function hasModelFile(files: readonly string[]): boolean {
  return files.some((f) => /\.(sysml|kerml)$/i.test(f));
}

async function launch(runFolder: string, headless: boolean): Promise<void> {
  const repo = path.resolve(__dirname, "../..");
  if (!existsSync(path.join(repo, "dist/extension.js"))) throw new Error("dist/extension.js is missing: run npm run build first");
  const folder = path.resolve(runFolder);
  if (!existsSync(folder)) throw new Error(`run folder does not exist: ${folder}`);
  if (!hasModelFile(readdirSync(folder))) {
    throw new Error(`${folder} has no .sysml or .kerml file, so the extension would not activate; seed it with model.sysml containing "package Model;"`);
  }
  await acquireLock({ wait: false, releaseOnExit: false });
  let started: number | undefined;
  try {
    const exe = await downloadAndUnzipVSCode(vscodeVersion());
    const tmp = mkdtempSync(path.join(os.tmpdir(), "sysml-host-"));
    const userData = path.join(tmp, "user-data");
    writeProfileSettings(userData);
    const args = buildArgs(repo, folder, userData, path.join(tmp, "extensions"));
    const env = cleanEnv(process.env);
    const [cmd, cmdArgs] = withDisplay(exe, args, env, process.platform, headless);
    const child = spawn(cmd, cmdArgs, { env, detached: true, stdio: "ignore" });
    child.unref();
    if (!child.pid) throw new Error("VS Code did not start");
    started = child.pid;
    transferLock(started);
    const deadline = Date.now() + 120_000;
    for (;;) {
      const s = matchServer(listLiveServers(), folder);
      if (s) {
        writeAcceptanceTarget(s.workspace);
        console.log(JSON.stringify({ pid: started, serverPid: s.pid, workspace: s.workspace, port: s.port }));
        return;
      }
      if (Date.now() > deadline) throw new Error(`no MCP server for ${folder} within 120 s`);
      await new Promise((r) => setTimeout(r, 1000));
    }
  } catch (e) {
    if (started) await killGroup(started);
    clearAcceptanceTarget();
    releaseLock(started ?? process.pid);
    throw e;
  }
}

async function stop(pid: number): Promise<void> {
  await killGroup(pid);
  clearAcceptanceTarget();
  releaseLock(pid);
  console.log(JSON.stringify({ stopped: pid }));
}

async function main(): Promise<void> {
  const argv = process.argv.slice(2);
  const headless = argv.includes("--headless");
  const [a, b] = argv.filter((x) => x !== "--headless");
  if (a === "--stop" && b && Number.isInteger(Number(b))) return await stop(Number(b));
  if (!a || a.startsWith("--")) throw new Error("usage: launch-host.ts [--headless] <runFolder> | --stop <pid>");
  await launch(a, headless);
}

if (require.main === module) {
  main().catch((e) => {
    console.error(String(e instanceof Error ? e.message : e));
    process.exit(1);
  });
}
