import { closeSync, openSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

/**
 * The VS Code the integration tests run in, pinned so a new VS Code release cannot break CI without
 * a code change. It must be at least engines.vscode in package.json. Override locally with VSCODE_VERSION.
 * See "Bumping the pinned VS Code" in CONTRIBUTING.md. Shared with the acceptance host launcher.
 */
export const PINNED_VSCODE_VERSION = "1.106.0";

export const vscodeVersion = (): string => process.env.VSCODE_VERSION || PINNED_VSCODE_VERSION;

/**
 * One local VS Code run at a time on a machine: several at once can exhaust memory (a 7 GB WSL
 * machine crashed twice). The lock is a file in the temp directory holding the owner's pid; a lock
 * whose process is gone is taken over. Set SYSML_TEST_NO_LOCK=1 to skip it (CI runs one job per machine).
 */
export const lockFile = (): string => path.join(os.tmpdir(), "sysml-editor-vscode-tests.lock");

const alive = (pid: number) => { try { process.kill(pid, 0); return true; } catch { return false; } };

/** Pid holding the lock, or undefined when free or stale. */
export function lockOwner(): number | undefined {
  try {
    const owner = Number(readFileSync(lockFile(), "utf8"));
    return Number.isInteger(owner) && alive(owner) ? owner : undefined;
  } catch {
    return undefined;
  }
}

/** Takes the lock, waiting while another live process holds it; with `wait: false` throws instead. */
export async function acquireLock(opts: { wait?: boolean; releaseOnExit?: boolean } = {}): Promise<() => void> {
  const { wait = true, releaseOnExit = true } = opts;
  if (process.env.SYSML_TEST_NO_LOCK === "1") return () => undefined;
  const file = lockFile();
  let announced = false;
  for (;;) {
    try {
      const fd = openSync(file, "wx");
      writeFileSync(fd, String(process.pid));
      closeSync(fd);
      const release = () => releaseLock(process.pid);
      if (releaseOnExit) process.on("exit", release);
      return release;
    } catch {
      let owner = NaN;
      try { owner = Number(readFileSync(file, "utf8")); } catch { continue; }
      if (!Number.isInteger(owner) || !alive(owner)) { try { rmSync(file); } catch { /* raced */ } continue; }
      if (!wait) throw new Error(`Another VS Code run holds the lock (pid ${owner}); stop it first`);
      if (!announced) { console.log(`Waiting for another VS Code test run (pid ${owner}) to finish…`); announced = true; }
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
}

/** Removes the lock if `pid` owns it. */
export function releaseLock(pid: number): void {
  try { if (readFileSync(lockFile(), "utf8") === String(pid)) rmSync(lockFile()); } catch { /* already gone */ }
}

/** Hands the lock to another process (the launcher exits while the VS Code it started keeps running). */
export function transferLock(pid: number): void {
  writeFileSync(lockFile(), String(pid));
}
