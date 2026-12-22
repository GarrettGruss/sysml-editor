import { diagramToolDefinitions } from "../diagram/agent/diagram-tools.js";
import { dodafToolDefinitions } from "../dodaf/dodaf-tools.js";
import { contractTools } from "../mcp/tool-contract.js";
import { uiToolDefinitions } from "./ui-tools.js";
import { ToolError, type PublishedTool, type ToolDefinition } from "./types.js";

/**
 * The tool definitions: the published contract (`schemas/mcp-tools.schema.json`) is the source of the name, description,
 * schemas and read-only flag. Only the tools the extension serves itself carry a handler here (the UI driver, the diagram
 * tools, DoDAF generation); every other tool is answered by the language server's `sysml/tool` request.
 */
/** The tools the extension serves itself. */
export const LOCAL_TOOL_NAMES: ReadonlySet<string> = new Set([...diagramToolDefinitions, ...dodafToolDefinitions, ...uiToolDefinitions].map((t) => t.name));
const local = new Map<string, ToolDefinition>([...diagramToolDefinitions, ...dodafToolDefinitions, ...uiToolDefinitions].map((t) => [t.name, t]));

const serverOnly = (name: string): ToolDefinition["handler"] => () => {
  throw new ToolError(`${name} is served by the language server (sysml/tool); start the server to run it.`);
};

export const toolDefinitions: readonly PublishedTool[] = contractTools().map((c) => {
  const handler = local.get(c.name)?.handler ?? serverOnly(c.name);
  local.delete(c.name);
  return { name: c.name, description: c.description, readOnly: c.readOnly, inputSchema: c.inputSchema as PublishedTool["inputSchema"], outputSchema: c.outputSchema as PublishedTool["outputSchema"], handler };
});
if (local.size) throw new Error(`Tools without a contract entry: ${[...local.keys()].join(", ")}`);
