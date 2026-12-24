import { describe, expect, test } from "vitest";
import { MAX_NAME, MAX_TEXT, parseIntent } from "./intent-guard.js";

const good: unknown[] = [
  { type: "setCell", qn: "P::r", field: "text", value: "v", expected: "e" },
  { type: "addRequirement", kind: "requirement def", id: "", name: "n" },
  { type: "addRequirement", kind: "requirement", id: "R1", name: "n", ownerQn: "P", afterQn: "P::a" },
  { type: "deleteRequirement", qn: "P::r" },
  { type: "addSatisfy", qn: "P::r" },
  { type: "removeSatisfy", key: "k" },
  { type: "removeDerivation", connectionKey: "k", derivedQn: "P::r" },
  { type: "navigate", qn: "P", to: "diagram" },
  { type: "openArtifact", qn: "P::r", artifact: "P::f" },
  { type: "setHeading", qn: "P", value: "v", expected: "e" },
  { type: "setParagraph", key: "k", value: "v", expected: "e" },
  { type: "addSection", parentQn: "P", name: "n", appendix: true, afterQn: "P::a" },
  { type: "addParagraph", pkgQn: "P", text: "t" },
  { type: "moveSection", qn: "P", how: "up" },
  { type: "moveSection", qn: "P", how: { beforeQn: "P::a" } },
  { type: "deleteSection", qn: "P" },
  { type: "exportMatrix", format: "csv" },
  { type: "exportMatrix", format: "markdown" },
  { type: "exportDocument", format: "markdown" },
  { type: "exportMatrix", format: "csv", attributes: ["a", "b"] },
];
const bad: unknown[] = [
  null, "x", [], {}, { type: "nope" }, { type: 5 },
  { type: "setCell", qn: "P", field: "owner", value: "v", expected: "e" },
  { type: "setCell", qn: "P", field: "text", value: "v" },
  { type: "setCell", qn: 5, field: "text", value: "v", expected: "e" },
  { type: "setCell", qn: "P", field: "text", value: "x".repeat(MAX_TEXT + 1), expected: "e" },
  { type: "setCell", qn: "x".repeat(MAX_NAME + 1), field: "text", value: "v", expected: "e" },
  { type: "addRequirement", kind: "part", id: "", name: "n" },
  { type: "addRequirement", kind: "requirement", id: 1, name: "n" },
  { type: "addRequirement", kind: "requirement", id: "", name: "n", ownerQn: 7 },
  { type: "removeSatisfy" },
  { type: "removeDerivation", connectionKey: "k", derivedQn: {} },
  { type: "navigate", qn: "P", to: "browser" },
  { type: "openArtifact", qn: "P::r", path: "../x" },
  { type: "addSection", parentQn: "P", name: "n", appendix: "yes" },
  { type: "addParagraph", pkgQn: "P" },
  { type: "moveSection", qn: "P", how: "sideways" },
  { type: "moveSection", qn: "P", how: { beforeQn: 1 } },
  { type: "moveSection", qn: "P", how: { beforeQn: "a", afterQn: "b" } },
  { type: "setParagraph", key: "k", value: "v" },
  { type: "exportMatrix", format: "xml" },
  { type: "exportMatrix", format: "csv", attributes: "a" },
  { type: "exportMatrix", format: "csv", attributes: [1] },
  { type: "exportMatrix" },
  { type: "exportDocument", format: "csv" },
];

describe("intent shape guard", () => {
  test("accepts well-formed intents", () => {
    for (const g of good) expect(parseIntent(g), JSON.stringify(g)).toMatchObject({ ok: true });
  });
  test("rejects malformed ones with a reason", () => {
    for (const b of bad) {
      const r = parseIntent(b);
      expect(r.ok, JSON.stringify(b)?.slice(0, 80)).toBe(false);
      if (!r.ok) expect(r.reason.length).toBeGreaterThan(5);
    }
  });
  test("addSection with both afterQn and beforeQn is rejected", () => {
    expect(parseIntent({ type: "addSection", parentQn: "P", name: "n", afterQn: "a", beforeQn: "b" }).ok).toBe(false);
    expect(parseIntent({ type: "addSection", parentQn: "P", name: "n", beforeQn: "b" }).ok).toBe(true);
  });
});
