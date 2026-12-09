/** The `sysml.core` setting: which implementation answers the language features (D131). Pure, no `vscode` import. */
export type Core = "typescript" | "rust" | "compare";

export function parseCore(value: unknown): Core {
  return value === "rust" || value === "compare" ? value : "typescript";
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
