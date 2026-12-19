import { readFileSync, writeFileSync } from "node:fs";
import { contractTools, lmToolManifest } from "../src/mcp/tool-contract.js";

// `schemas/mcp-tools.schema.json` is the source of truth; this derives the package.json section from it.
const file = new URL("../package.json", import.meta.url);
const pkg = JSON.parse(readFileSync(file, "utf8"));
const contract = JSON.parse(readFileSync(new URL("../schemas/mcp-tools.schema.json", import.meta.url), "utf8"));
pkg.contributes.languageModelTools = lmToolManifest(contractTools(contract));
writeFileSync(file, JSON.stringify(pkg, null, 2) + "\n");
console.log(`wrote ${pkg.contributes.languageModelTools.length} languageModelTools to package.json`);
