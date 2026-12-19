import { describe, expect, it } from "vitest";
import { modelOf } from "../../test/support/model.js";
import { buildElementFilter, parseSearchQuery } from "./tree-model.js";
import { workspaceSymbols } from "./symbols.js";

const A = "file:///w/a.sysml";
const B = "file:///w/b.sysml";

const base = await modelOf({
  [A]: `package P {\n  part def Engine { doc /* drives the wheels */ }\n  part engine : Engine;\n  package Inner { part def Gear; }\n}\n`,
  [B]: `package Q { part def Engine; part def Brake; }\n`,
});
const withData = await modelOf({
  [A]: `package P {\n  part def Engine { doc /* drives the wheels */ }\n  part engine : Engine;\n  package Inner { part def Gear; }\n}\n`,
  [B]: `package Q { part def Engine; part def Brake; }\n`,
  "file:///w/data.sysml": "package D { part def Engine; }",
});
const setup = () => base;

describe("parseSearchQuery", () => {
  it("extracts kinds, scope and doc flag", () => {
    expect(parseSearchQuery('eng kind:"part def" kind:port in:P::Inner doc:')).toEqual({ text: "eng", kinds: ["part def", "port"], scope: "P::Inner", docs: true });
    expect(parseSearchQuery("kind:part_def")).toMatchObject({ text: "", kinds: ["part def"], docs: false });
  });
});

describe("filtered search", () => {
  it("limits to a package, a file and an element kind", () => {
    const ix = setup();
    expect(buildElementFilter(ix, "engine in:P").matches).toBe(2);
    expect(buildElementFilter(ix, "engine in:b.sysml").matches).toBe(1);
    expect(buildElementFilter(withData, "engine in:a.sysml").matches).toBe(2);
    expect([...buildElementFilter(withData, "engine kind:part_def").files].sort()).toEqual([A, B, "file:///w/data.sysml"]);
    expect(buildElementFilter(withData, "engine kind:part_def").matches).toBe(3);
    expect(buildElementFilter(ix, "kind:part in:P").matches).toBe(1);
  });

  it("searches documentation only with doc:", () => {
    const ix = setup();
    expect(buildElementFilter(ix, "wheels").matches).toBe(0);
    const f = buildElementFilter(ix, "wheels doc:");
    expect(f.matches).toBe(1);
    expect(f.order).toHaveLength(1);
  });

  it("lists matches in source order for next and previous", () => {
    const ix = setup();
    const f = buildElementFilter(ix, "engine");
    expect(f.order).toHaveLength(3);
    expect(f.order[0]!.startsWith(A)).toBe(true);
    expect(f.order[2]!.startsWith(B)).toBe(true);
  });
});

describe("workspaceSymbols", () => {
  it("filters named elements by query and reports container and position", () => {
    const ix = setup();
    const s = workspaceSymbols(ix, "gear");
    expect(s).toHaveLength(1);
    expect(s[0]).toMatchObject({ symbolKind: "Class", name: "Gear", container: "P::Inner", uri: A, line: 3 });
    expect(workspaceSymbols(ix, "").length).toBeGreaterThan(5);
    expect(workspaceSymbols(ix, "", 2)).toHaveLength(2);
  });
});

describe("under: scope", () => {
  it("parses and limits a search to an element and its contents", () => {
    expect(parseSearchQuery('gear under:P::Inner')).toMatchObject({ text: "gear", under: "P::Inner" });
    expect(parseSearchQuery('under:"P::\'Big Pkg\'"').under).toBe("P::'Big Pkg'");
    const ix = setup();
    expect(buildElementFilter(ix, "under:P::Inner").matches).toBe(2); // Inner and Gear
    expect(buildElementFilter(ix, "engine under:P").matches).toBe(2);
    expect(buildElementFilter(ix, "engine under:P::Inner").matches).toBe(0);
    expect(buildElementFilter(ix, "engine under:Q").matches).toBe(1);
    expect(buildElementFilter(ix, "engine under:p").matches).toBe(0); // qualified names are case-sensitive
  });
});
