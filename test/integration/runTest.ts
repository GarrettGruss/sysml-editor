import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { downloadAndUnzipVSCode, resolveCliArgsFromVSCodeExecutablePath, runTests } from "@vscode/test-electron";
import { acquireLock, vscodeVersion } from "./lock";

/**
 * Runs the integration tests in a downloaded VS Code. By default the extension loads from the
 * working tree (extensionDevelopmentPath). With SYSML_VSIX=<file> the packaged .vsix is installed
 * into a fresh extensions directory and the same tests run against the INSTALLED extension; the
 * development path then points at a stub that contributes nothing.
 */

/**
 * Tests create, rewrite and delete tmp-* files within milliseconds. Local history copies a file on every save and fails with
 * ENOENT when the file is gone by then (#158: a failed save left the document empty), so the test profile turns it off.
 */
function disableLocalHistory(userDataDir: string): void {
  mkdirSync(path.join(userDataDir, "User"), { recursive: true });
  writeFileSync(path.join(userDataDir, "User", "settings.json"), JSON.stringify({ "workbench.localHistory.enabled": false }, null, 2) + "\n");
}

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
  const version = vscodeVersion();
  const workspace = process.env.SYSML_TEST_WORKSPACE ? path.resolve(process.env.SYSML_TEST_WORKSPACE) : path.join(root, "test/fixtures/workspace-basic");
  const artifacts = process.env.SYSML_TEST_ARTIFACTS ? path.resolve(process.env.SYSML_TEST_ARTIFACTS) : path.join(root, "out/test-artifacts");
  // Scratch files (tmp-*) a crashed run left behind would leak into the next run's model.
  for (const f of readdirSync(workspace)) if (f.startsWith("tmp-")) rmSync(path.join(workspace, f), { recursive: true, force: true });
  // Real pointer input (D138) reaches the webview through the DevTools protocol. Port 0 lets Chromium pick a free port and
  // write it to DevToolsActivePort in the user-data dir (SYSML_CDP_DIR tells the tests where); SYSML_CDP_PORT forces a port.
  const cdpPort = process.env.SYSML_CDP_PORT || "0";
  const common = ["--disable-workspace-trust", "--no-sandbox", "--disable-gpu", `--remote-debugging-port=${cdpPort}`];
  const vsix = process.env.SYSML_VSIX ? path.resolve(process.env.SYSML_VSIX) : undefined;

  if (!vsix) {
    if (process.env.SYSML_RUST_ONLY) return runRustCore(version, root);
    // A fresh user-data dir per run: the UI-control tests write a user setting that must not outlive the run.
    const userData = mkdtempSync(path.join(os.tmpdir(), "sysml-user-data-"));
    disableLocalHistory(userData);
    await runTests({
      version,
      extensionDevelopmentPath: root,
      extensionTestsPath: path.resolve(__dirname, "index"),
      launchArgs: [workspace, "--disable-extensions", "--user-data-dir", userData, ...common],
      extensionTestsEnv: { SYSML_EXPECT_EXTENSION_PATH: root, SYSML_TEST_ARTIFACTS: artifacts, SYSML_USER_DATA: userData },
    });
    await runRustCore(version, root);
    await runMultiRoot(version, root);
    return;
  }

  const tmp = mkdtempSync(path.join(os.tmpdir(), "sysml-installed-"));
  const extensionsDir = path.join(tmp, "extensions");
  const userDataDir = path.join(tmp, "user-data");
  const stub = path.join(tmp, "stub");
  mkdirSync(stub, { recursive: true });
  writeFileSync(path.join(stub, "package.json"), JSON.stringify({ name: "sysml-test-stub", version: "0.0.0", publisher: "test", engines: { vscode: "*" } }));

  disableLocalHistory(userDataDir);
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
    extensionTestsEnv: { SYSML_EXPECT_EXTENSIONS_DIR: extensionsDir, SYSML_TEST_ARTIFACTS: artifacts, SYSML_USER_DATA: userDataDir },
    extensionTestsPath: path.resolve(__dirname, "index"),
    launchArgs: [workspace, "--extensions-dir", extensionsDir, "--user-data-dir", userDataDir, ...common],
  });
}

/** A second window on the Rust server (D131): its diagnostic must appear. Needs target/release/sysml (cargo build --release). */
async function runRustCore(version: string, root: string): Promise<void> {
  const tmp = mkdtempSync(path.join(os.tmpdir(), "sysml-rust-core-"));
  const workspace = path.join(tmp, "ws");
  const userData = path.join(tmp, "user-data");
  mkdirSync(workspace, { recursive: true });
  writeFileSync(path.join(workspace, "unresolved.sysml"), "package P {\n  part def A :> Missing;\n}\n");
  writeFileSync(path.join(workspace, "vehicle.sysml"), "package Vehicle {\n  part def Car {\n    part wheel : Wheel[4];\n  }\n  part def Wheel;\n}\n");
  writeFileSync(
    path.join(workspace, "vehicle.sysmld"),
    JSON.stringify({ version: 1, kind: "general", root: "Vehicle", sources: ["vehicle.sysml"], nodes: [{ id: "n1", ref: "Vehicle::Car", x: 40, y: 40 }, { id: "n2", ref: "Vehicle::Wheel", x: 300, y: 40 }], edges: [] }, null, 2) + "\n",
  );
  writeFileSync(path.join(workspace, "edits.sysml"), "package Ed {\n  part def Car {\n    part wheel : Wheel;\n  }\n  part def Wheel;\n  requirement def Braking {\n    doc /* stop soon */\n  }\n}\n");
  writeFileSync(path.join(workspace, "edits.sysmld"), JSON.stringify({ version: 1, kind: "general", root: "Ed", sources: ["edits.sysml"], nodes: [{ id: "n1", ref: "Ed::Car", x: 40, y: 40 }, { id: "n2", ref: "Ed::Wheel", x: 300, y: 40 }], edges: [] }, null, 2) + "\n");
  // A sequence diagram with a lifeline that sends no message: the diagram linter warns (Problems),.
  writeFileSync(path.join(workspace, "seq.sysml"), "package Seq {\n  part def S {\n    part a;\n    part b;\n    part idle;\n    message m from a to b;\n  }\n}\n");
  writeFileSync(path.join(workspace, "seq.sysmld"), JSON.stringify({ version: 1, kind: "sequence", root: "Seq::S", sources: ["seq.sysml"], nodes: [{ id: "n1", ref: "Seq::S::a", x: 40, y: 40 }, { id: "n2", ref: "Seq::S::b", x: 240, y: 40 }, { id: "n3", ref: "Seq::S::idle", x: 440, y: 40 }], edges: [] }, null, 2) + "\n");
  writeFileSync(path.join(workspace, "types.sysml"), "package T {\n  part def Gear;\n}\n");
  writeFileSync(path.join(workspace, "groups.sysml"), "package G {\n  part def Vehicle { attribute mass; part engine; }\n  part def Car :> Vehicle;\n  part def Wheel;\n  part v : Vehicle;\n  part w : Vehicle;\n  requirement def R1 { doc /* x */ }\n  action def A { action a1; action a2; }\n  state def S { state s1; }\n}\n");
  mkdirSync(path.join(userData, "User"), { recursive: true });
  writeFileSync(path.join(userData, "User", "settings.json"), JSON.stringify({ "workbench.localHistory.enabled": false }, null, 2) + "\n");
  await runTests({
    version,
    extensionDevelopmentPath: root,
    extensionTestsPath: path.resolve(__dirname, "rust-core"),
    launchArgs: [workspace, "--disable-extensions", "--user-data-dir", userData, "--disable-workspace-trust", "--no-sandbox", "--disable-gpu"],
  });
}

/**
 * A third window, multi-root, for add-project-servers (11.1): three folders with a `sysml.toml`, two with equal package names, one
 * depending on another. Adds one VS Code start (about 30 s in CI) to the run.
 */
async function runMultiRoot(version: string, root: string): Promise<void> {
  const tmp = mkdtempSync(path.join(os.tmpdir(), "sysml-multi-root-"));
  const userData = path.join(tmp, "user-data");
  const project = (name: string, files: Record<string, string>, deps = ""): string => {
    const dir = path.join(tmp, name);
    mkdirSync(dir, { recursive: true });
    writeFileSync(path.join(dir, "sysml.toml"), `[project]\nname = "${name}"\nversion = "0.1.0"\n${deps}`);
    for (const [f, text] of Object.entries(files)) writeFileSync(path.join(dir, f), text);
    return dir;
  };
  const core = "package Core {\n  part def Engine;\n}\n";
  project("app", { "main.sysml": "package App {\n  part e : Core::Engine;\n}\n" }, '\n[dependencies]\nlib = { path = "../lib" }\n');
  project("lib", { "core.sysml": core });
  project("other", { "core.sysml": core });
  const file = path.join(tmp, "projects.code-workspace");
  writeFileSync(file, JSON.stringify({ folders: [{ path: "app" }, { path: "lib" }, { path: "other" }] }));
  mkdirSync(path.join(userData, "User"), { recursive: true });
  writeFileSync(path.join(userData, "User", "settings.json"), JSON.stringify({ "workbench.localHistory.enabled": false }, null, 2) + "\n");
  await runTests({
    version,
    extensionDevelopmentPath: root,
    extensionTestsPath: path.resolve(__dirname, "multi-project"),
    launchArgs: [file, "--disable-extensions", "--user-data-dir", userData, "--disable-workspace-trust", "--no-sandbox", "--disable-gpu"],
  });
}

main().then(
  // Exit explicitly: a VS Code download attempt that aborted and was retried leaves its tar extraction running (#658 CI hung
  // for hours after every suite passed), and that child keeps the event loop alive.
  () => process.exit(0),
  (err) => {
  // A suite that throws before or between its tests prints no `not ok` itself; the gate counts those lines.
  console.log(`not ok - integration suite failed: ${err instanceof Error ? err.message : String(err)}`);
  console.error(err);
  process.exit(1);
  },
);
