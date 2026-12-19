import { readFileSync, readdirSync } from "node:fs";
import * as path from "node:path";
import { describe, expect, it } from "vitest";
import { modelOf } from "../../test/support/model.js";
import { resolveLinkedDiagram, type LinkContext } from "./resolve.js";

/** Preview output (#622): the view model a Markdown link resolves to against the server's model mirror. */

const dir = path.resolve(import.meta.dirname, "../../test/fixtures/workspace-basic");
const file = (n: string) => path.join(dir, n);

describe("Markdown preview against the server's model", () => {
  it("resolves the linked diagrams of the fixtures from the server's model", async () => {
    const server = await modelOf(Object.fromEntries(readdirSync(dir).filter((n) => n.endsWith(".sysml")).map((f) => [`file://${file(f)}`, readFileSync(file(f), "utf8")])), { library: false });
    const ctx = (index: LinkContext["index"]): LinkContext => ({
      markdownPath: file("notes/readme.md"), index, modelReady: true, rootUri: `file://${dir}`, roots: [dir],
      readFile: (f) => { try { return readFileSync(f, "utf8"); } catch { return undefined; } }, toUri: (f) => `file://${f}`,
    });
    const diagrams = readdirSync(dir).filter((n) => n.endsWith(".sysmld"));
    let shown = 0;
    for (const d of diagrams) {
      const got = resolveLinkedDiagram(`../${d}`, ctx(server));
      if (got.ok) shown++;
    }
    expect(resolveLinkedDiagram("../ports-general.sysmld", ctx(server)).ok).toBe(true);
    expect(shown).toBeGreaterThan(0);
  });
});
