import { describe, it, expect } from "vitest";
import { transitionLabel } from "./view-model";

describe("transitionLabel", () => {
  it("shows the name alone", () => expect(transitionLabel("fault", {})).toBe("fault"));
  it("builds name: trigger [guard] / effect", () => expect(transitionLabel("t1", { trigger: "go", guard: "x > 1", effect: "act()" })).toBe("t1: go [x > 1] / act()"));
  it("omits the name when anonymous", () => expect(transitionLabel(undefined, { trigger: "go", effect: "e" })).toBe("go / e"));
  it("is empty with nothing", () => expect(transitionLabel(undefined, {})).toBe(""));
});
