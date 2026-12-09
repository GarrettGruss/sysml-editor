import { execFileSync } from "node:child_process";
import { chmodSync, copyFileSync, mkdirSync, rmSync } from "node:fs";
import { resolve } from "node:path";

// Per-platform vsix packaging (D129). For each VS Code target, copies that target's sysml binary into bin/ and runs
// `vsce package --target <t>`, so each vsix holds exactly one binary.
//   tsx scripts/package-targets.ts [--binaries <dir>] [--no-build] <target>...
// <dir>/<target>/sysml[.exe] is the binary for a target (default: target/<rust-triple>/release/). With no target given, all six.
const root = resolve(__dirname, "..");
const TARGETS: Record<string, { triple: string; exe: string }> = {
  "linux-x64": { triple: "x86_64-unknown-linux-musl", exe: "" },
  "linux-arm64": { triple: "aarch64-unknown-linux-musl", exe: "" },
  "darwin-x64": { triple: "x86_64-apple-darwin", exe: "" },
  "darwin-arm64": { triple: "aarch64-apple-darwin", exe: "" },
  "win32-x64": { triple: "x86_64-pc-windows-msvc", exe: ".exe" },
  "win32-arm64": { triple: "aarch64-pc-windows-msvc", exe: ".exe" },
};

const args = process.argv.slice(2);
let binaries: string | undefined;
let build = true;
const wanted: string[] = [];
for (let i = 0; i < args.length; i++) {
  if (args[i] === "--binaries") binaries = resolve(args[++i] ?? "");
  else if (args[i] === "--no-build") build = false;
  else wanted.push(args[i]);
}
const targets = wanted.length ? wanted : Object.keys(TARGETS);
for (const t of targets) if (!TARGETS[t]) throw new Error(`unknown target ${t}; expected one of ${Object.keys(TARGETS).join(", ")}`);

if (build) execFileSync("npm", ["run", "build"], { cwd: root, stdio: "inherit", shell: process.platform === "win32" });
for (const t of targets) {
  const { triple, exe } = TARGETS[t];
  const src = binaries ? resolve(binaries, t, `sysml${exe}`) : resolve(root, "target", triple, "release", `sysml${exe}`);
  rmSync(resolve(root, "bin"), { recursive: true, force: true });
  mkdirSync(resolve(root, "bin"));
  copyFileSync(src, resolve(root, "bin", `sysml${exe}`));
  if (!exe) chmodSync(resolve(root, "bin", `sysml${exe}`), 0o755);
  execFileSync("npx", ["vsce", "package", "--no-dependencies", "--target", t], { cwd: root, stdio: "inherit", shell: process.platform === "win32" });
}
rmSync(resolve(root, "bin"), { recursive: true, force: true });
