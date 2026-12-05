/**
 * Stdio MCP bridge: `node dist/mcp-bridge.js [--workspace <dir>]`. A transparent proxy that forwards JSON-RPC
 * messages between the client on stdio and the MCP server hosted by VS Code for that workspace. If that server
 * goes away the bridge stays up and reconnects to the live server on the next message (see mcp/bridge-core.ts).
 * The implementation is in mcp/bridge-main.ts, which `sysml mcp` also runs.
 */
import { runBridge, NO_SERVER_MESSAGE, STALE_SERVER_MESSAGE } from "./mcp/bridge-main.js";

export { NO_SERVER_MESSAGE, STALE_SERVER_MESSAGE };

void runBridge();
