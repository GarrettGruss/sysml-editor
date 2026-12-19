import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { toolDefinitions } from "../agent-tools/index.js";
import { contractTools, lmToolManifest } from "./tool-contract.js";

describe("tool contract (schemas/mcp-tools.schema.json)", () => {
  const pkg = JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8"));
  it("package.json is up to date (run `npm run generate:manifest`)", () => {
    expect(pkg.contributes.languageModelTools).toEqual(JSON.parse(JSON.stringify(lmToolManifest())));
  });
  it("names satisfy VS Code's rule and are unique", () => {
    const names = lmToolManifest().map((t) => t.name);
    for (const n of names) expect(n).toMatch(/^[\w-]+$/);
    expect(new Set(names).size).toBe(names.length);
  });
  it("declares the setting, the MCP provider and the minimum VS Code", () => {
    expect(pkg.contributes.configuration.properties["sysml.agent.channels"].default).toBe("both");
    expect(pkg.contributes.mcpServerDefinitionProviders).toEqual([{ id: "sysml.mcpServer", label: "SysML Editor" }]);
    expect(pkg.engines.vscode).toBe("^" + pkg.devDependencies["@types/vscode"].replace("~", ""));
  });
  // The handlers that still run in the extension must agree with the contract (until the TypeScript handlers are removed).
  it("the in-process tool definitions match the contract", () => {
    const published = contractTools();
    expect(toolDefinitions.map((t) => t.name)).toEqual(published.map((t) => t.name));
    for (const t of published) {
      const d = toolDefinitions.find((x) => x.name === t.name)!;
      expect({ description: d.description, readOnly: d.readOnly, inputSchema: d.inputSchema, outputSchema: d.outputSchema }).toEqual({ description: t.description, readOnly: t.readOnly, inputSchema: t.inputSchema, outputSchema: t.outputSchema });
    }
  });
});
