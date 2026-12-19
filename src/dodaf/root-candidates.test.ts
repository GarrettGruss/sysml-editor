import { describe, expect, it } from "vitest";
import { modelOf } from "../../test/support/model.js";
import { rootCandidates } from "./command-flow.js";

describe("DoDAF root picker reads the server's model", () => {
  it("lists the non-library packages, sorted", async () => {
    const server = await modelOf({ "file:///w/a.sysml": "package Zed {}\npackage Alpha {}", "file:///w/b.sysml": "package Mid {}" });
    expect(rootCandidates(server)).toEqual(["Alpha", "Mid", "Zed"]);
  });
});
