import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { KEYMAP } from "./keymap.js";
import { keymapMarkdown } from "./shortcuts.js";

const read = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");

describe("shortcut list (D201)", () => {
  it("has a row for each row of the key map, in its order", () => {
    const lines = keymapMarkdown().split("\n").slice(2);
    expect(lines).toHaveLength(KEYMAP.length);
    KEYMAP.forEach((r, i) => expect(lines[i]).toBe(`| ${r.keys} | ${r.does} |`));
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
    expect(css).toContain("width: var(--palette-w, 128px)");
    expect(css).toContain("width: var(--props-w, 250px)");
    expect(css).toMatch(/\.palette\[hidden\], \.props\[hidden\]/);
  });
});
