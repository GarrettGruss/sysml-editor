import { describe, expect, it } from "vitest";
import { canExportDocument } from "./view-model.js";

describe("canExportDocument (#817)", () => {
  it("needs the server and a package scope", () => {
    expect(canExportDocument({ kind: "package", qualifiedName: "P" }, true)).toBe(true);
    expect(canExportDocument({ kind: "package", qualifiedName: "P" }, false)).toBe(false);
    expect(canExportDocument({ kind: "file", uri: "file:///a.sysml" }, true)).toBe(false);
  });
});
