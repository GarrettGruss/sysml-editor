import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { KEYMAP, KEY_GROUPS } from "./keymap.js";
import { keymapMarkdown, POINTER_ACTIONS } from "./shortcuts.js";

const read = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");

describe("shortcut list (D201)", () => {
  const listed = KEY_GROUPS.flatMap((g) => g.rows.map((r) => r.keys)).join("\n") + KEY_GROUPS.flatMap((g) => g.rows.map((r) => r.does)).join("\n");
  it("has a row for each row of the key map, in its order", () => {
    const lines = keymapMarkdown().split("\n");
    const at = KEYMAP.map((r) => lines.indexOf(`| ${r.keys} | ${r.does} |`));
    expect(at.every((x, i) => x > (i ? at[i - 1]! : 0))).toBe(true);
  });
  it("names every key that a handler of the webviews or a keybinding of the extension uses", () => {
    const word: Record<string, string> = { ContextMenu: "Menu key", " ": "Space", ArrowUp: "Arrow", ArrowDown: "Arrow", ArrowLeft: "Arrow", ArrowRight: "Arrow", _: "-" };
    const files = ["renderer.ts", "interaction.ts", "view-input.ts", "key-modes.ts", "connect.ts", "find.ts", "menu.ts", "inline-input.ts", "tools.ts", "panels.ts", "keymap.ts", "../requirements/main.ts", "../properties/main.ts", "../shared/highlight.ts"];
    const used = new Set<string>();
    for (const f of files) for (const m of read(f).matchAll(/\b(?:key|k)(?:\.toLowerCase\(\))? === "([^"]+)"|^\s+case "([^"]+)":.*return/gm)) {
      const k = m[1] ?? m[2]!;
      if (/^([^A-Z]|[A-Z][A-Za-z0-9]+)$/.test(k)) used.add(k); // not the sides U, D, L, R
    }
    expect(used.size).toBeGreaterThan(15);
    const missing = [...used].filter((k) => !new RegExp(`(^|[^A-Za-z])${(word[k] ?? k).replace(/[+?]/g, "\\$&")}($|[^A-Za-z])`, "im").test(listed));
    expect(missing).toEqual([]);
    const pkg = JSON.parse(read("../../../package.json")) as { contributes: { keybindings: { key: string }[] } };
    for (const b of pkg.contributes.keybindings) expect(listed.toLowerCase(), b.key).toContain(b.key.replace("ctrl+", "ctrl/cmd+"));
  });
  it("gives a way without a pointer for each pointer action, and the menu items and commands it names exist", () => {
    const labels = ["renderer.ts", "../../../package.json"].map((f) => read(f)).join("\n").replace(/\\u2026/g, "…");
    for (const [pointer, without] of POINTER_ACTIONS) for (const m of without.matchAll(/\*\*(.+?)\*\*/g)) expect(labels, pointer).toContain(`"${m[1]}"`);
  });
  it("docs/diagram-keyboard.md holds the table of the key map, so a key added to the map and not to the page fails here", () => {
    const doc = read("../../../docs/diagram-keyboard.md");
    const m = /<!-- keymap:start -->\n([\s\S]*?)\n<!-- keymap:end -->/.exec(doc);
    expect(m, "markers").not.toBeNull();
    expect(m![1]).toBe(keymapMarkdown());
  });
  it("the key `?`, the command and a toolbar button show it", () => {
    expect(KEYMAP.some((r) => r.keys === "?" && r.action === "shortcuts")).toBe(true);
    const pkg = JSON.parse(read("../../../package.json")) as { contributes: { commands: { command: string; title: string }[] } };
    expect(pkg.contributes.commands.find((c) => c.command === "sysml.diagram.showShortcuts")?.title).toBe("Diagram: Keyboard Shortcuts");
    expect(read("main.ts")).toContain('keys.textContent = "Keys"');
  });
  it("the walkthrough links the page", () => {
    expect(read("../../../media/walkthroughs/palette.md")).toContain("docs/diagram-keyboard.md");
  });
});

describe("panels, targets and motion in the stylesheet (D199, D200)", () => {
  const css = read("diagram.css");
  it("a pressed toolbar button or palette tool shows it without colour, and with a border in the high contrast themes", () => {
    expect(css).toMatch(/\.toolbar button\[aria-pressed="true"\][^{]*\{[^}]*box-shadow: inset/);
    expect(css).toMatch(/\.vscode-high-contrast \.toolbar button\[aria-pressed="true"\][^{]*\{[^}]*outline: 2px solid/);
    expect(css).toMatch(/\.vscode-high-contrast \.palette-item\.active/);
  });
  it("buttons are at least 24 px", () => {
    const rule = /(\.toolbar button, [^{]*)\{([^}]*)\}/.exec(css);
    expect(rule?.[1]).toContain(".palette-item");
    expect(rule?.[1]).toContain(".ctx-menu button");
    expect(rule?.[2]).toContain("min-height: 24px");
    expect(rule?.[2]).toContain("min-width: 24px");
  });
  it("nothing animates when reduced motion is asked for", () => {
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)[^]*transition: none !important/);
  });
  it("the panels take their width from the variables and a hidden panel is not shown", () => {
    expect(css).toContain("width: var(--palette-w, 142px)");
    expect(css).toContain("width: var(--props-w, 250px)");
    expect(css).toMatch(/\.palette\[hidden\], \.props\[hidden\]/);
  });
});
