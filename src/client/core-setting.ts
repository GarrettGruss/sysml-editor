/** The `sysml.core` setting: which implementation answers the language features (D131). Pure, no `vscode` import. */
export type Core = "typescript" | "rust";

export function parseCore(value: unknown): Core {
  return value === "rust" ? "rust" : "typescript";
}

/** Candidate binary paths in order: the `sysml.server.path` setting, then the dev-path build. */
export function serverCandidates(setting: string | undefined, extensionPath: string, join: (...p: string[]) => string, exe = ""): string[] {
  const out: string[] = [];
  if (setting && setting.trim()) out.push(setting.trim());
  // TODO(task 2.4): resolve the bundled per-platform binary (D129) before these development paths.
  out.push(join(extensionPath, "target", "release", `sysml${exe}`), join(extensionPath, "target", "debug", `sysml${exe}`));
  return out;
}

/** Environment for the server so its discovery record names this extension (D137). */
export function serverEnv(base: NodeJS.ProcessEnv, version: string, devHost: boolean): NodeJS.ProcessEnv {
  return { ...base, SYSML_EXTENSION: `sysml-editor ${version}`, SYSML_DEV_HOST: devHost ? "1" : "0" };
}
