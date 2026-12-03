import { describe, expect, it } from "vitest";
import { keywordNameWarning } from "./edit-tools.js";

describe("keywordNameWarning", () => {
  it("warns for a keyword name and not for a plain one", () => {
    expect(keywordNameWarning("state")).toMatch(/keyword.*'state'/);
    expect(keywordNameWarning("engine")).toBeUndefined();
  });
});
