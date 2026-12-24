import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// docs/diagram-list.md names every key that crates/sysml-core/src/diagram_list.rs accepts.
const root = join(__dirname, "..", "..");
const rs = readFileSync(join(root, "crates/sysml-core/src/diagram_list.rs"), "utf8");
const doc = readFileSync(join(root, "docs/diagram-list.md"), "utf8");
const start = rs.indexOf("fn entry_of");
const parse = rs.slice(start, rs.indexOf("impl DiagramList"));
const keys = new Set([...parse.matchAll(/^\s*"([a-z-]+)"\s*=>/gm)].map((m) => m[1]!));

describe("docs/diagram-list.md", () => {
  it("finds the keys of the parser", () => expect(keys.size).toBeGreaterThanOrEqual(12));
  for (const k of keys) it(`documents \`${k}\``, () => expect(doc).toContain("`" + k + "`"));
});
