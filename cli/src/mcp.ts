import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { serversDir } from "../../src/mcp/discovery.js";

export const MCP_ENTRY = { command: "sysml", args: ["mcp"] };

export interface ClaudeCli {
  available(): boolean;
  /** Runs `claude mcp add --scope <scope> sysml -- sysml mcp`; returns the exit status. */
  add(scope: string): number;
}

export const realClaude: ClaudeCli = {
  available: () => spawnSync("claude", ["--version"], { stdio: "ignore" }).status === 0,
  add: (scope) => spawnSync("claude", ["mcp", "add", "--scope", scope, "sysml", "--", "sysml", "mcp"], { stdio: "inherit" }).status ?? 1,
};

/** Merge the sysml entry into the text of a .mcp.json (undefined = no file). Throws on invalid JSON. */
export function mergeMcpJson(existing: string | undefined): string {
  let doc: Record<string, unknown> = {};
  if (existing !== undefined && existing.trim() !== "") {
    const v = JSON.parse(existing) as unknown;
    if (typeof v !== "object" || v === null || Array.isArray(v)) throw new Error("not a JSON object");
    doc = v as Record<string, unknown>;
  }
  const s = doc.mcpServers;
  const servers = typeof s === "object" && s !== null && !Array.isArray(s) ? (s as Record<string, unknown>) : {};
  return JSON.stringify({ ...doc, mcpServers: { ...servers, sysml: MCP_ENTRY } }, null, 2) + "\n";
}

export function entryJson(): string {
  return JSON.stringify({ mcpServers: { sysml: MCP_ENTRY } }, null, 2) + "\n";
}

export interface ServerRow {
  workspace: string;
  pid: number;
  alive: boolean;
}

/** Reads ~/.sysml-editor/servers/ without modifying it. */
export function readServers(home: string): ServerRow[] {
  const dir = serversDir(home);
  if (!existsSync(dir)) return [];
  const rows: ServerRow[] = [];
  for (const n of readdirSync(dir).sort()) {
    if (!n.endsWith(".json")) continue;
    try {
      const v = JSON.parse(readFileSync(join(dir, n), "utf8")) as { pid?: unknown; workspace?: unknown };
      if (typeof v.pid !== "number") continue;
      let alive = true;
      try {
        process.kill(v.pid, 0);
      } catch (e) {
        alive = (e as NodeJS.ErrnoException).code === "EPERM";
      }
      rows.push({ workspace: String(v.workspace ?? ""), pid: v.pid, alive });
    } catch {
      /* skip malformed */
    }
  }
  return rows;
}
