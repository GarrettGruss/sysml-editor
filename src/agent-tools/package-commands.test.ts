import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("package.json commands", () => {
  const pkg = JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8"));
  const defined = new Set<string>(pkg.contributes.commands.map((c: { command: string }) => c.command));
  it("defines every command referenced by menus", () => {
    const missing: string[] = [];
    for (const [menu, items] of Object.entries(pkg.contributes.menus as Record<string, { command?: string }[]>))
      for (const i of items) if (i.command && !defined.has(i.command)) missing.push(`${menu}: ${i.command}`);
    expect(missing).toEqual([]);
  });
  it("defines every command referenced by keybindings", () => {
    const missing = (pkg.contributes.keybindings as { command: string }[]).map((k) => k.command).filter((c) => !c.startsWith("-") && !defined.has(c));
    expect(missing).toEqual([]);
  });
});

describe("command ids named for agents", () => {
  const root = new URL("../../", import.meta.url);
  const pkg = JSON.parse(readFileSync(new URL("package.json", root), "utf8"));
  const known = new Set<string>([
    ...pkg.contributes.commands.map((c: { command: string }) => c.command),
    ...Object.keys(pkg.contributes.configuration.properties),
  ]);
  // Not command ids: project files and examples of ids from other extensions.
  const notCommands = new Set(["sysml.toml", "sysml.lock", "sysml.x", "sysml.otherExtension", "sysml.mcpServer"]);
  const files = (dir: string, keep: (f: string) => boolean): string[] =>
    readdirSync(new URL(dir, root), { withFileTypes: true }).flatMap((e) => {
      const p = `${dir}${e.name}`;
      return e.isDirectory() ? files(`${p}/`, keep) : keep(p) ? [p] : [];
    });
  const sources = [
    ...files("src/agent-tools/", (f) => f.endsWith(".ts") && !f.endsWith(".test.ts")),
    ...files("src/diagram/agent/", (f) => f.endsWith(".ts") && !f.endsWith(".test.ts")),
    ...files("src/skills/", (f) => f.endsWith(".md")),
    "schemas/mcp-tools.schema.json",
  ];
  it("names only commands and settings that package.json defines", () => {
    const wrong: string[] = [];
    for (const f of sources) {
      const text = readFileSync(new URL(f, root), "utf8");
      for (const m of text.matchAll(/(?<![\w./-])sysml\.[A-Za-z][\w]*(?:\.[A-Za-z][\w]*)*/g)) {
        let id = m[0];
        // A sentence-ending dot is not part of the id.
        if (!known.has(id) && !notCommands.has(id) && ![...known].some((k) => k.startsWith(`${id}.`))) wrong.push(`${f}: ${id}`);
      }
    }
    expect([...new Set(wrong)]).toEqual([]);
  });
});
