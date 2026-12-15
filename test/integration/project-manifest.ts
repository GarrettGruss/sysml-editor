import * as assert from "node:assert";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import * as path from "node:path";
import * as vscode from "vscode";
import type { Ctx } from "./diagram-interaction.js";

type Test = [name: string, fn: () => Promise<void>];

/** `sysml.toml` in the editor (D161): editing the manifest changes the scope without a window reload. */
export function projectManifestTests(c: Ctx): Test[] {
  const { api } = c;
  return [
    [
      "editing sysml.toml changes which files the model holds",
      async () => {
        // Only the Rust server reads sysml.toml (D161). The installed .vsix of the CI build bundles no bin/sysml, so that window runs the TypeScript core.
        if (process.env.SYSML_EXPECT_CORE !== "rust") return;
        const root = vscode.workspace.workspaceFolders![0]!.uri.fsPath;
        const manifest = path.join(root, "sysml.toml");
        const dir = path.join(root, "tmp-manifest-scope");
        const header = '[project]\nname = "manifest-test"\nversion = "0.1.0"\n';
        mkdirSync(dir, { recursive: true });
        writeFileSync(path.join(dir, "m.sysml"), "package ManifestScopeProbe { part def Probe; }\n");
        const inModel = () => api.model.index.findByQualifiedName("ManifestScopeProbe").length > 0;
        try {
          await api.model.ready;
          await c.eventually(async () => assert.ok(inModel(), "the probe is in the model without a manifest"), "probe loaded");
          writeFileSync(manifest, `${header}[scope]\nexclude = ["tmp-manifest-scope/**"]\n`);
          await c.eventually(async () => assert.ok(!inModel(), "excluded by [scope] after sysml.toml appeared"), "probe leaves the scope", 20000);
          writeFileSync(manifest, header);
          await c.eventually(async () => assert.ok(inModel(), "back in scope after the exclude was removed"), "probe re-enters the scope", 20000);
        } finally {
          rmSync(manifest, { force: true });
          // The server reloads the project when sysml.toml is gone; the next suite must not start before that.
          await c.eventually(async () => assert.ok(inModel(), "probe in scope once sysml.toml is deleted"), "server reloaded after sysml.toml was deleted", 20000).catch(() => undefined);
          rmSync(dir, { recursive: true, force: true });
        }
      },
    ],
  ];
}
