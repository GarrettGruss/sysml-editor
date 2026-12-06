import { cpSync, existsSync, rmSync, statSync } from "node:fs";
import { build } from "esbuild";

const common = { bundle: true, platform: "node", format: "cjs", sourcemap: true, target: "node22" };

await build({ ...common, entryPoints: ["src/extension.ts"], outfile: "dist/extension.js", external: ["vscode"] });
await build({ ...common, entryPoints: ["src/mcp-bridge.ts"], outfile: "dist/mcp-bridge.js" });
// The parse worker must build its prediction cache normally: the DFA snapshot must not be in it.
const worker = await build({ ...common, entryPoints: ["src/parse-worker.ts"], outfile: "dist/parse-worker.js", metafile: true });
if (Object.keys(worker.metafile.inputs).some((f) => f.includes("dfa-snapshot"))) throw new Error("dist/parse-worker.js must not include the DFA snapshot");

// Bundle the standard library (EPL-2.0) next to the extension; the loader reads it from a directory.
const release = "fixtures/sysml-v2-release";
if (existsSync(`${release}/sysml.library`)) {
  rmSync("dist/sysml.library", { recursive: true, force: true });
  cpSync(`${release}/sysml.library`, "dist/sysml.library", {
    recursive: true,
    filter: (src) => !statSync(src).isFile() || /\.(sysml|kerml)$/.test(src),
  });
  cpSync(`${release}/LICENSE`, "dist/sysml.library/LICENSE");
  // The metadata library of the requirements document view (ours, not part of the standard library), indexed read-only with it.
  cpSync("src/requirements/DocumentAnnotations.sysml", "dist/sysml.library/DocumentAnnotations.sysml");
} else {
  console.warn(`${release} is missing (submodule not initialised): standard library not bundled`);
}

// The diagram webview: a browser bundle (design D7), loaded under a strict CSP, so no eval and no remote code.
await build({
  bundle: true, platform: "browser", format: "iife", target: "es2022", minify: true,
  entryPoints: ["src/webview/diagram/main.ts"], outfile: "dist/webview/diagram.js",
});
cpSync("src/webview/diagram/diagram.css", "dist/webview/diagram.css");

// The requirements editor webview, under the same strict CSP.
await build({
  bundle: true, platform: "browser", format: "iife", target: "es2022", minify: true,
  entryPoints: ["src/webview/requirements/main.ts"], outfile: "dist/webview/requirements.js",
});
cpSync("src/webview/requirements/requirements.css", "dist/webview/requirements.css");

// The search box above the tree, a small webview under the same strict CSP.
await build({
  bundle: true, platform: "browser", format: "iife", target: "es2022", minify: true,
  entryPoints: ["src/webview/search/main.ts"], outfile: "dist/webview/search.js",
});
cpSync("src/webview/search/search.css", "dist/webview/search.css");

// The Properties view of the SysML sidebar (D98).
await build({
  bundle: true, platform: "browser", format: "iife", target: "es2022", minify: true,
  entryPoints: ["src/webview/properties/main.ts"], outfile: "dist/webview/properties.js",
});
cpSync("src/webview/properties/properties.css", "dist/webview/properties.css");

// The Markdown preview script and style (D120): a browser bundle that draws linked diagrams read-only.
await build({
  bundle: true, platform: "browser", format: "iife", target: "es2022", minify: true,
  entryPoints: ["src/webview/markdown/preview.ts"], outfile: "dist/webview/markdown-preview.js",
});
cpSync("src/webview/markdown/preview.css", "dist/webview/markdown-preview.css");

// Agent skills ship in the VSIX under dist/skills (src/ is never packaged).
cpSync("src/skills", "dist/skills", { recursive: true, filter: (p) => !p.endsWith(".test.ts") });

// The DoDAF annotation library ships under dist/resources (copied by "SysML: Add DoDAF Library").
cpSync("resources", "dist/resources", { recursive: true });
