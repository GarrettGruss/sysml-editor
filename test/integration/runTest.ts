import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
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
    if (process.env.SYSML_PROJECTS_ONLY) return runProjects(version, root);
    if (process.env.SYSML_PROJECT_VIEWS_ONLY) return runProjectViews(version, root);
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
    await runProjects(version, root);
    await runProjectViews(version, root);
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

/** A window with several projects: `app` depends on `lib`; `other` is a copy of `lib`, element IDs included. */
async function runProjects(version: string, root: string): Promise<void> {
  const tmp = mkdtempSync(path.join(os.tmpdir(), "sysml-projects-"));
  const workspace = path.join(tmp, "ws");
  const userData = path.join(tmp, "user-data");
  const diagram = (rootName: string, source: string, refs: string[]) =>
    JSON.stringify({ version: 1, kind: "general", root: rootName, sources: [source], nodes: refs.map((ref, i) => ({ id: `n${i}`, ref, x: 40 + 260 * i, y: 40 })), edges: [] }, null, 2) + "\n";
  const manifest = (name: string, deps = "") => `[project]\nname = "${name}"\nversion = "0.1.0"\n${deps}`;
  for (const p of ["lib", "app"]) mkdirSync(path.join(workspace, p), { recursive: true });
  const write = (f: string, text: string) => writeFileSync(path.join(workspace, f), text);
  write("lib/sysml.toml", manifest("lib"));
  write("lib/lib.sysml", "package Vehicle {\n  part def Engin {\n    part piston;\n  }\n  part def Wheel;\n}\n");
  write("app/sysml.toml", manifest("app", '\n[dependencies]\nlib = { path = "../lib" }\n'));
  write("app/app.sysml", "package App {\n  private import Vehicle::*;\n  part def Car {\n    part engine : Engine;\n    part wheel : Wheel;\n  }\n  part spare : Engine;\n}\n");
  write("app/d.sysmld", diagram("App", "app/app.sysml", ["App::Car", "Vehicle::Engine"]));
  // A rename by the CLI writes the ID file that the copy then shares.
  const exe = ["release", "debug"].map((p) => path.join(root, "target", p, process.platform === "win32" ? "sysml.exe" : "sysml")).find((p) => existsSync(p));
  if (!exe) throw new Error("no sysml binary in target/ (npm run build)");
  const cli = spawnSync(exe, ["rename", "--qualified-name", "Vehicle::Engin", "Engine", "--workspace", path.join(workspace, "lib")], { encoding: "utf8" });
  if (cli.status !== 0) throw new Error(`the ID file could not be made: ${cli.stdout}${cli.stderr}`);
  cpSync(path.join(workspace, "lib"), path.join(workspace, "other"), { recursive: true });
  write("other/sysml.toml", manifest("other"));
  for (const p of ["lib", "other"]) write(`${p}/d.sysmld`, diagram("Vehicle", `${p}/lib.sysml`, ["Vehicle::Engine", "Vehicle::Wheel"]));
  disableLocalHistory(userData);
  await runTests({
    version,
    extensionDevelopmentPath: root,
    extensionTestsPath: path.resolve(__dirname, "projects"),
    launchArgs: [workspace, "--disable-extensions", "--user-data-dir", userData, "--disable-workspace-trust", "--no-sandbox", "--disable-gpu"],
  });
}

/** The views in a window with several projects: `app` depends on `lib`; `other` has a package of the same name with other content; `solo` stands alone. */
async function runProjectViews(version: string, root: string): Promise<void> {
  const tmp = mkdtempSync(path.join(os.tmpdir(), "sysml-project-views-"));
  const workspace = path.join(tmp, "ws");
  const userData = path.join(tmp, "user-data");
  const write = (f: string, text: string) => {
    mkdirSync(path.dirname(path.join(workspace, f)), { recursive: true });
    writeFileSync(path.join(workspace, f), text);
  };
  const diagram = (kind: string, rootName: string, source: string, refs: string[]) =>
    JSON.stringify({ version: 1, kind, root: rootName, sources: [source], nodes: refs.map((ref, i) => ({ id: `n${i}`, ref, x: 40 + 260 * i, y: 40 })), edges: [] }, null, 2) + "\n";
  const vehicle = (req: string, doc: string, more = "") =>
    `package Vehicle {\n  part def Engine {\n    doc /* ${doc} */\n    part ${doc.replace(" ", "_")};\n  }\n  part def Wheel;\n  part def Axle;\n${more}  requirement <'${req}'> speed {\n    doc /* It shall be fast. */\n  }\n}\n`;
  for (const p of ["lib", "app", "other", "solo"]) write(`${p}/sysml.toml`, `[project]\nname = "${p}"\nversion = "0.1.0"\n${p === "app" ? '\n[dependencies]\nlib = { path = "../lib" }\n' : ""}`);
  write("lib/lib.sysml", vehicle("L-1", "own piston"));
  write("other/lib.sysml", vehicle("O-1", "copied piston", "  part def Rudder;\n"));
  write("app/app.sysml", "package App {\n  private import Vehicle::*;\n  part def Car {\n    part engine : Engine;\n  }\n}\n");
  write("solo/solo.sysml", "package Solo {\n  part def Sail;\n}\n");
  for (const p of ["lib", "other"]) {
    write(`${p}/d.sysmld`, diagram("general", "Vehicle", `${p}/lib.sysml`, ["Vehicle::Engine", "Vehicle::Wheel"]));
    write(`${p}/engine.sysmld`, diagram("general", "Vehicle::Engine", `${p}/lib.sysml`, ["Vehicle::Engine"]));
  }
  write("app/d.sysmld", diagram("general", "App", "app/app.sysml", ["App::Car", "Vehicle::Wheel"]));
  write("app/car.sysmld", diagram("general", "App::Car", "app/app.sysml", ["App::Car", "App::Car::engine"]));
  disableLocalHistory(userData);
  await runTests({
    version,
    extensionDevelopmentPath: root,
    extensionTestsPath: path.resolve(__dirname, "projects-views"),
    launchArgs: [workspace, "--disable-extensions", "--user-data-dir", userData, "--disable-workspace-trust", "--no-sandbox", "--disable-gpu"],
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
