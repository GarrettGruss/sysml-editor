import { spawnSync } from "node:child_process";
import { closeSync, mkdirSync, mkdtempSync, openSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { downloadAndUnzipVSCode, resolveCliArgsFromVSCodeExecutablePath, runTests } from "@vscode/test-electron";

/**
 * Runs the integration tests in a downloaded VS Code. By default the extension loads from the
 * working tree (extensionDevelopmentPath). With SYSML_VSIX=<file> the packaged .vsix is installed
 * into a fresh extensions directory and the same tests run against the INSTALLED extension; the
 * development path then points at a stub that contributes nothing.
 */

/**
 * One local VS Code test run at a time on a machine: several at once can exhaust memory (a 7 GB WSL
 * machine crashed twice). The lock is a file in the temp directory holding the owner's pid; a lock
 * whose process is gone is taken over. Set SYSML_TEST_NO_LOCK=1 to skip it (CI runs one job per machine).
 */
async function acquireLock(): Promise<() => void> {
  if (process.env.SYSML_TEST_NO_LOCK === "1") return () => undefined;
  const file = path.join(os.tmpdir(), "sysml-editor-vscode-tests.lock");
  const alive = (pid: number) => { try { process.kill(pid, 0); return true; } catch { return false; } };
  let announced = false;
  for (;;) {
    try {
      const fd = openSync(file, "wx");
      writeFileSync(fd, String(process.pid));
      closeSync(fd);
      const release = () => { try { if (readFileSync(file, "utf8") === String(process.pid)) rmSync(file); } catch { /* already gone */ } };
      process.on("exit", release);
      return release;
    } catch {
      let owner = NaN;
      try { owner = Number(readFileSync(file, "utf8")); } catch { continue; }
      if (!Number.isInteger(owner) || !alive(owner)) { try { rmSync(file); } catch { /* raced */ } continue; }
      if (!announced) { console.log(`Waiting for another VS Code test run (pid ${owner}) to finish…`); announced = true; }
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
}

/**
 * The VS Code the integration tests run in, pinned so a new VS Code release cannot break CI without
 * a code change. It must be at least engines.vscode in package.json. Override locally with VSCODE_VERSION.
 * See "Bumping the pinned VS Code" in CONTRIBUTING.md.
 */
const PINNED_VSCODE_VERSION = "1.106.0";

async function main(): Promise<void> {
  const release = await acquireLock();
  try {
    await run();
  } finally {
    release();
  }
}

async function run(): Promise<void> {
  const root = path.resolve(__dirname, "../../..");
  const version = process.env.VSCODE_VERSION || PINNED_VSCODE_VERSION;
  const workspace = path.join(root, "test/fixtures/workspace-basic");
  const artifacts = process.env.SYSML_TEST_ARTIFACTS ? path.resolve(process.env.SYSML_TEST_ARTIFACTS) : path.join(root, "out/test-artifacts");
  // Scratch files (tmp-*) a crashed run left behind would leak into the next run's model.
  for (const f of readdirSync(workspace)) if (f.startsWith("tmp-")) rmSync(path.join(workspace, f), { recursive: true, force: true });
  const common = ["--disable-workspace-trust", "--no-sandbox", "--disable-gpu"];
  const vsix = process.env.SYSML_VSIX ? path.resolve(process.env.SYSML_VSIX) : undefined;

  if (!vsix) {
    // A fresh user-data dir per run: the UI-control tests write a user setting that must not outlive the run.
    const userData = mkdtempSync(path.join(os.tmpdir(), "sysml-user-data-"));
    await runTests({
      version,
      extensionDevelopmentPath: root,
      extensionTestsPath: path.resolve(__dirname, "index"),
      launchArgs: [workspace, "--disable-extensions", "--user-data-dir", userData, ...common],
      extensionTestsEnv: { SYSML_EXPECT_EXTENSION_PATH: root, SYSML_TEST_ARTIFACTS: artifacts },
    });
    return;
  }

  const tmp = mkdtempSync(path.join(os.tmpdir(), "sysml-installed-"));
  const extensionsDir = path.join(tmp, "extensions");
  const userDataDir = path.join(tmp, "user-data");
  const stub = path.join(tmp, "stub");
  mkdirSync(stub, { recursive: true });
  writeFileSync(path.join(stub, "package.json"), JSON.stringify({ name: "sysml-test-stub", version: "0.0.0", publisher: "test", engines: { vscode: "*" } }));

  const vscodeExecutablePath = await downloadAndUnzipVSCode(version);
  const [cli, ...cliArgs] = resolveCliArgsFromVSCodeExecutablePath(vscodeExecutablePath);
  const install = spawnSync(cli!, [...cliArgs, "--extensions-dir", extensionsDir, "--user-data-dir", userDataDir, "--install-extension", vsix], {
    encoding: "utf8",
    shell: process.platform === "win32",
  });
  process.stdout.write(install.stdout ?? "");
  process.stderr.write(install.stderr ?? "");
  if (install.status !== 0) throw new Error(`installing ${vsix} failed with status ${install.status}`);

  await runTests({
    vscodeExecutablePath,
    extensionDevelopmentPath: stub,
    extensionTestsEnv: { SYSML_EXPECT_EXTENSIONS_DIR: extensionsDir, SYSML_TEST_ARTIFACTS: artifacts },
    extensionTestsPath: path.resolve(__dirname, "index"),
    launchArgs: [workspace, "--extensions-dir", extensionsDir, "--user-data-dir", userDataDir, ...common],
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
