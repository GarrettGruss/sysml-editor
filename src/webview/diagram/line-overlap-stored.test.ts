/**
 * The rule of the bar on the stored routes of the repo's own diagrams (architecture/) and of the test fixtures: the bar finds exactly the pairs
 * that the independent function of the tests (test/support/line-overlap.ts) finds, so that a stored diagram that was fine is not reported (issue 1016).
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { nearStretches, overlappingStretches } from "../../../test/support/line-overlap.js";
import { parseDiagram } from "../../shared/diagram-format.js";
import { overlapsOf } from "./line-overlap.js";

const repo = join(__dirname, "../../..");
const walk = (d: string): string[] => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? (n === ".sysml" || n === "node_modules" ? [] : walk(p)) : p.endsWith(".sysmld") ? [p] : []; });
const files = [...walk(join(repo, "architecture")), ...walk(join(repo, "test/fixtures"))];

describe("stored routes", () => {
  it("there are diagrams to check", () => { expect(files.length).toBeGreaterThan(100); });
  it("the bar and the test function name the same pairs", () => {
    let withRoutes = 0, pairs = 0;
    for (const f of files) {
      const r = parseDiagram(readFileSync(f, "utf8"));
      if (!r.ok) continue;
      const routes = new Map((r.doc.edges ?? []).filter((e) => (e.points?.length ?? 0) >= 2).map((e) => [e.id, e.points!] as const));
      if (!routes.size) continue;
      withRoutes++;
      const ids = [...routes.keys()], list = ids.map((id) => routes.get(id)!);
      // A line drawn on the same points as another is a bundle drawn once, not a pair.
      const same = (i: number, j: number) => JSON.stringify(list[i]) === JSON.stringify(list[j]);
      const bar = overlapsOf(list, (i, j) => !same(i, j)).map((o) => [ids[o.a]!, ids[o.b]!].sort().join("/")).sort();
      const oracle = [...new Map([...overlappingStretches(routes), ...nearStretches(routes, 4, 24)].map((o) => [`${o.a}/${o.b}`, o])).values()].filter((o) => !same(ids.indexOf(o.a), ids.indexOf(o.b))).map((o) => [o.a, o.b].sort().join("/")).sort();
      expect(bar, f).toEqual(oracle);
      pairs += bar.length;
    }
    expect(withRoutes).toBeGreaterThan(50);
    console.log(`stored diagrams with routes: ${withRoutes}, pairs on one track: ${pairs}`);
  });
});
