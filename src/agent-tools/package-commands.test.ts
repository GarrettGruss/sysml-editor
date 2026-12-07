import { readFileSync } from "node:fs";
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
