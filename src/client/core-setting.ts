/** The deprecated `sysml.core` setting (D3): ignored, the Rust core is the only one. A warning for a value other than `rust`, else undefined. Pure, no `vscode` import. */
export function coreSettingWarning(value: unknown): string | undefined {
  return value === undefined || value === "rust" ? undefined : `sysml.core is deprecated and ignored (the value ${JSON.stringify(value)} has no effect): the Rust core is the only core. The setting is removed in v0.14.0.`;
}

/**
 * Candidate binary paths in order (D129): the `sysml.server.path` setting, the binary bundled in the per-platform vsix
 * (`bin/sysml[.exe]`), then, in a development host only, the cargo `target/{release,debug}` builds.
 */
export function serverCandidates(setting: string | undefined, extensionPath: string, join: (...p: string[]) => string, exe = "", dev = true): string[] {
  const out: string[] = [];
  if (setting && setting.trim()) out.push(setting.trim());
  out.push(join(extensionPath, "bin", `sysml${exe}`));
  if (dev) out.push(join(extensionPath, "target", "release", `sysml${exe}`), join(extensionPath, "target", "debug", `sysml${exe}`));
  return out;
}

/** Environment for the server so its discovery record names this extension (D137). */
export function serverEnv(base: NodeJS.ProcessEnv, version: string, devHost: boolean): NodeJS.ProcessEnv {
  return { ...base, SYSML_EXTENSION: `sysml-editor ${version}`, SYSML_DEV_HOST: devHost ? "1" : "0" };
}

/** A warning when the server binary is older than the newest source file (dev host only, #710); undefined when it is current. */
export function staleBinaryWarning(binary: string, binaryMtimeMs: number, newestSource: { path: string; mtimeMs: number } | undefined): string | undefined {
  if (!newestSource || newestSource.mtimeMs <= binaryMtimeMs) return undefined;
  const days = Math.max(0, Math.round((newestSource.mtimeMs - binaryMtimeMs) / 86_400_000));
  return `The server binary ${binary} is older than the sources (${newestSource.path} is newer${days ? ` by about ${days} day(s)` : ""}). Run \`cargo build --release -p sysml-cli\` or scripts/dev.sh.`;
}
