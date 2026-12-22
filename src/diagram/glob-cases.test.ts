import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { specMatch } from "./allocation-lines.js";

/** The table of cases that crates/sysml-core/tests/glob_cases.rs runs too: the same globs on both sides (#1015). */
const cases: { pattern: string; path: string; match: boolean }[] = JSON.parse(readFileSync(new URL("../../test/fixtures/glob-cases.json", import.meta.url), "utf8"));

describe("allocation globs (#1015)", () => {
  it.each(cases.map((c) => [`${c.pattern} ~ ${c.path}`, c] as const))("%s", (_n, c) => {
    expect(specMatch(c.pattern, c.path)).toBe(c.match);
  });
});
