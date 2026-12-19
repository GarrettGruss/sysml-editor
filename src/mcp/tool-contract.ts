/**
 * The published tool contract: `schemas/mcp-tools.schema.json` is the source of truth for the name,
 * description, read-only flag and input and output schema of every `sysml_*` tool (the Rust core embeds
 * the same file). The MCP server lists tools from it and `npm run generate:manifest` derives the
 * `contributes.languageModelTools` section of `package.json` from it. Free of `vscode`.
 */
import contractJson from "../../schemas/mcp-tools.schema.json";

type ObjectSchema = { type: "object"; [k: string]: unknown };

/** One tool of the contract. */
export interface ContractTool {
  name: string;
  description: string;
  readOnly: boolean;
  inputSchema: ObjectSchema;
  outputSchema: ObjectSchema;
}

/** One `contributes.languageModelTools` entry. */
export interface LmToolManifestEntry {
  name: string;
  displayName: string;
  modelDescription: string;
  toolReferenceName: string;
  canBeReferencedInPrompt: boolean;
  /** Context-key expression; VS Code lists manifest tools even without an implementation, so this hides them in `mcp` mode. */
  when: string;
  /** `read-only`, `edits-diagram` or `edits-model`, so clients can tell the write tools. */
  tags: string[];
  inputSchema: unknown;
}

const MODEL_TOOLS = /^sysml_(create_element|delete_element|rename_element|set_element_properties|create_relationship|create_requirement|physical_extract)$/;
const UI_TOOLS = /^sysml_ui_/;
const words = (name: string) => name.replace(/^sysml_/, "").split("_");
const cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1);

/** The tools of the published contract, in contract order. */
export function contractTools(contract: unknown = contractJson): ContractTool[] {
  const tools = (contract as { tools: Record<string, Omit<ContractTool, "name">> }).tools;
  return Object.entries(tools).map(([name, t]) => ({ name, ...t }));
}

/** The manifest section derived from the contract; `npm run generate:manifest` writes it to package.json. */
export function lmToolManifest(tools: readonly ContractTool[] = contractTools()): LmToolManifestEntry[] {
  return tools.map((t) => ({
    name: t.name,
    displayName: "SysML: " + words(t.name).map(cap).join(" "),
    modelDescription: t.description,
    toolReferenceName: "sysml" + words(t.name).map(cap).join(""),
    canBeReferencedInPrompt: true,
    when: "config.sysml.agent.channels != 'mcp'",
    tags: ["sysml", ...(UI_TOOLS.test(t.name) ? ["ui-control"] : []), t.readOnly ? "read-only" : MODEL_TOOLS.test(t.name) ? "edits-model" : UI_TOOLS.test(t.name) ? "controls-ui" : "edits-diagram"],
    inputSchema: t.inputSchema,
  }));
}
