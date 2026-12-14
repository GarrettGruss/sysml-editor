import { describe, expect, it } from "vitest";
import { join } from "node:path";
import { parseCore, serverCandidates, serverEnv } from "./core-setting.js";

describe("core setting", () => {
  it("defaults to rust", () => {
    expect(parseCore(undefined)).toBe("rust");
    expect(parseCore("rust")).toBe("rust");
    expect(parseCore("typescript")).toBe("typescript");
    expect(parseCore("compare")).toBe("compare");
    expect(parseCore("other")).toBe("rust");
  });
  it("orders the setting before dev builds", () => {
    expect(serverCandidates(" /x/sysml ", "/ext", join)).toEqual(["/x/sysml", "/ext/bin/sysml", "/ext/target/release/sysml", "/ext/target/debug/sysml"]);
    expect(serverCandidates("", "/ext", join)).toHaveLength(3);
    expect(serverCandidates("", "/ext", join, ".exe", false)).toEqual(["/ext/bin/sysml.exe"]);
  });
  it("sets the discovery env", () => {
    expect(serverEnv({ A: "1" }, "0.9.0", true)).toMatchObject({ A: "1", SYSML_EXTENSION: "sysml-editor 0.9.0", SYSML_DEV_HOST: "1" });
  });
});
