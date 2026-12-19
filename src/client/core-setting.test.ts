import { describe, expect, it } from "vitest";
import { join } from "node:path";
import { coreSettingWarning, serverCandidates, serverEnv } from "./core-setting.js";

describe("core setting", () => {
  it("warns about a deprecated sysml.core value other than rust", () => {
    expect(coreSettingWarning(undefined)).toBeUndefined();
    expect(coreSettingWarning("rust")).toBeUndefined();
    expect(coreSettingWarning("typescript")).toMatch(/deprecated and ignored.*"typescript"/);
    expect(coreSettingWarning("compare")).toMatch(/v0\.14\.0/);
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

import { staleBinaryWarning } from "./core-setting.js";
describe("staleBinaryWarning", () => {
  it("warns when a source is newer than the binary", () => {
    expect(staleBinaryWarning("/x/sysml", 0, { path: "crates/a.rs", mtimeMs: 3 * 86_400_000 })).toMatch(/older than the sources.*3 day/);
  });
  it("is silent when the binary is current or no source is known", () => {
    expect(staleBinaryWarning("/x/sysml", 10, { path: "a", mtimeMs: 5 })).toBeUndefined();
    expect(staleBinaryWarning("/x/sysml", 10, undefined)).toBeUndefined();
  });
});
