/**
 * Stdio MCP bridge: `node dist/mcp-bridge.js [--workspace <dir>]`. A transparent proxy that forwards JSON-RPC
 * messages between the client on stdio and the MCP server hosted by VS Code for that workspace. If that server
 * goes away the bridge stays up and reconnects to the live server on the next message (see mcp/bridge-core.ts).
 */
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { resolveServer } from "./mcp/discovery.js";
import { Bridge, NO_SERVER_MESSAGE, STALE_SERVER_MESSAGE, type Msg, type Upstream } from "./mcp/bridge-core.js";

export { NO_SERVER_MESSAGE, STALE_SERVER_MESSAGE };

function workspaceArg(argv: string[]): string | undefined {
  const i = argv.indexOf("--workspace");
  const v = i >= 0 ? argv[i + 1] : argv.find((a) => a.startsWith("--workspace="))?.slice("--workspace=".length);
  return v || undefined;
}

async function main(): Promise<void> {
  const workspace = workspaceArg(process.argv.slice(2));
  const stdio = new StdioServerTransport();
  const bridge = new Bridge({
    resolve: () => resolveServer({ workspace, cwd: process.cwd() }),
    connect: (info) =>
      new StreamableHTTPClientTransport(new URL(`http://127.0.0.1:${info.port}/mcp`), {
        requestInit: { headers: { Authorization: `Bearer ${info.token}` } },
      }) as unknown as Upstream,
    reply: (m) => stdio.send(m as Parameters<typeof stdio.send>[0]),
    log: (s) => console.error(s),
  });
  const first = await bridge.open();
  if (first) {
    console.error(first);
    process.exit(1);
  }
  stdio.onmessage = (m) => void bridge.fromClient(m as Msg);
  stdio.onclose = () => void bridge.close().finally(() => process.exit(0));
  stdio.onerror = (e) => console.error(e.message);
  await stdio.start();
}

void main();
