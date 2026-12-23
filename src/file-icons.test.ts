import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const root = new URL("../", import.meta.url);
const pkg = JSON.parse(readFileSync(new URL("package.json", root), "utf8")) as {
  activationEvents: string[];
  contributes: { languages: { id: string; extensions?: string[]; icon?: { light: string; dark: string } }[]; grammars: { language: string; path: string }[]; customEditors: { selector: { filenamePattern: string }[] }[] };
};
const ignore = readFileSync(new URL(".vscodeignore", root), "utf8");

describe("the icon of .sysmld files (#1038)", () => {
  const lang = pkg.contributes.languages.find((l) => l.id === "sysmld")!;
  it("names icon files that exist and are packaged, in the approved colours", () => {
    expect(lang.extensions).toEqual([".sysmld"]);
    for (const [theme, colour] of [["dark", "#58B2EC"], ["light", "#1B6FA8"]] as const) {
      const rel = lang.icon![theme];
      expect(existsSync(new URL(rel, root)), rel).toBe(true);
      expect(rel.startsWith("./media/")).toBe(true);
      expect(readFileSync(new URL(rel, root), "utf8")).toContain(colour);
    }
    expect(ignore).toContain("!media/**");
  });
  it("is coloured as JSON through a grammar that includes it, and starts nothing", () => {
    const g = pkg.contributes.grammars.find((x) => x.language === "sysmld")!;
    expect(JSON.parse(readFileSync(new URL(g.path, root), "utf8")).patterns).toEqual([{ include: "source.json" }]);
    expect(pkg.activationEvents.some((e) => e.includes("sysmld") || e === "onLanguage:sysmld")).toBe(false);
    expect(pkg.contributes.customEditors[0]!.selector).toEqual([{ filenamePattern: "*.sysmld" }]);
  });
});
